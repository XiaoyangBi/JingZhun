import 'server-only'

import type { VisualQcAsset, VisualQcInput, VisualQcParseDraft, VisualQcRemakeResult, VisualQcReport, VisualQcTask } from '@jingzhun/types'
import { blChatJSON, blImageEdit, blVisionDescribe } from '@/lib/server/bl'
import { buildAnalyzePrompt, buildParseDraftPrompt, buildParseVisionPrompt, buildRemakePrompt, buildVisionDescribePrompt } from './prompts'
import { createFallbackRemake, createFallbackReport } from './fallback'

interface RemakeDraft {
  script: string
  subtitleDraft: string[]
  storyboard?: Array<{
    scene: string
    duration: string
    visual: string
    subtitle: string
  }>
  imagePrompt: string
  headline: string
  supportingBullets: string[]
}

function isValidReport(report: VisualQcReport | null): report is VisualQcReport {
  return (
    !!report &&
    typeof report.summary === 'string' &&
    typeof report.visualObservation === 'string' &&
    typeof report.strongestAssetSignal === 'string' &&
    Array.isArray(report.topFindings) &&
    Array.isArray(report.quickWins) &&
    !!report.remakeStrategy
  )
}

function isValidParseDraft(draft: VisualQcParseDraft | null): draft is VisualQcParseDraft {
  return (
    !!draft &&
    typeof draft.title === 'string' &&
    typeof draft.category === 'string' &&
    Array.isArray(draft.highlights) &&
    draft.highlights.length > 0
  )
}

async function describeAsset(asset: VisualQcAsset, prompt: string) {
  if (asset.type === 'video') {
    return blVisionDescribe({
      video: asset.path,
      prompt,
      model: process.env.VISUAL_QC_VISION_MODEL ?? 'qwen3-vl-plus',
      timeoutMs: 120_000,
    })
  }

  return blVisionDescribe({
    image: asset.path,
    prompt,
    model: process.env.VISUAL_QC_VISION_MODEL ?? 'qwen3-vl-plus',
    timeoutMs: 120_000,
  })
}

async function describeVisualAsset(input: VisualQcInput) {
  return describeAsset(input.asset, buildVisionDescribePrompt(input))
}

function guessTitleFromFilename(fileName: string) {
  const normalized = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return normalized || '待确认商品'
}

function createFallbackParseDraft(asset: VisualQcAsset): VisualQcParseDraft {
  return {
    title: guessTitleFromFilename(asset.name),
    category: asset.type === 'video' ? '待补充类目 / 商品短视频' : '待补充类目 / 商品主图',
    highlights: ['已识别到商品主体', '建议补充核心卖点', '建议核对品牌型号与价格带'],
    audience: '',
    priceBand: '',
    notes: 'AI 未稳定识别到足够商品信息，建议人工补齐品牌、型号、价格带和核心卖点。',
    visualObservation: `${asset.type === 'video' ? '视频' : '图片'}素材已上传，可继续人工补齐商品信息。`,
  }
}

export async function parseVisualQcDraftFromAsset(args: {
  asset: VisualQcAsset
  platformHint?: VisualQcInput['platform']
}): Promise<VisualQcParseDraft> {
  let visualObservation: string | null = null

  try {
    visualObservation = await describeAsset(args.asset, buildParseVisionPrompt(args.asset.type))
  } catch {
    visualObservation = null
  }

  try {
    const draft = await blChatJSON<VisualQcParseDraft>(
      buildParseDraftPrompt({
        assetType: args.asset.type,
        assetName: args.asset.name,
        platformHint: args.platformHint,
        visualObservation: visualObservation ?? undefined,
      }),
      {
        model: process.env.VISUAL_QC_PARSE_MODEL ?? process.env.VISUAL_QC_ANALYZE_MODEL ?? 'qwen3.7-max',
        maxTokens: 1200,
      },
    )
    if (isValidParseDraft(draft)) {
      return {
        ...draft,
        title: draft.title.trim(),
        category: draft.category.trim(),
        highlights: draft.highlights.map((item) => item.trim()).filter(Boolean).slice(0, 5),
        audience: draft.audience?.trim() ?? '',
        priceBand: draft.priceBand?.trim() ?? '',
        notes: draft.notes?.trim() ?? '',
        visualObservation: draft.visualObservation?.trim() || visualObservation || '',
      }
    }
  } catch {
    // 解析失败时降级为最小可用草稿
  }

  const fallback = createFallbackParseDraft(args.asset)
  return {
    ...fallback,
    visualObservation: visualObservation || fallback.visualObservation,
  }
}

export async function analyzeVisualQc(input: VisualQcInput) {
  let visualObservation: string | null = null

  try {
    visualObservation = await describeVisualAsset(input)
  } catch {
    visualObservation = null
  }

  try {
    const report = await blChatJSON<VisualQcReport>(buildAnalyzePrompt(input, visualObservation ?? undefined), {
      model: process.env.VISUAL_QC_ANALYZE_MODEL ?? 'qwen3.7-max',
      maxTokens: 2400,
    })
    if (isValidReport(report)) return report
  } catch {
    // 本地未安装 bl 或模型调用失败时走降级方案
  }

  return createFallbackReport(input)
}

async function createRealImageRemake(input: VisualQcInput, draft: RemakeDraft) {
  const result = await blImageEdit({
    prompt: [
      draft.imagePrompt,
      `主标题：${draft.headline}`,
      `辅助卖点：${draft.supportingBullets.join('；')}`,
      '整体要求：卖点清晰、信息留白、平台风格匹配、不要字幕拥挤。',
    ].join('\n'),
    images: [input.asset.path],
    model: process.env.VISUAL_QC_IMAGE_MODEL ?? 'qwen-image-2.0',
    size: input.platform === 'xiaohongshu' || input.platform === 'douyin' ? '3:4' : '1:1',
    count: 1,
    watermark: false,
    outPrefix: `visual_qc_${Date.now()}`,
    negativePrompt: '低清晰度、文字拥挤、主体过小、布局杂乱、画面发灰',
    timeoutMs: 240_000,
  })

  return result.urls[0]
}

export async function remakeVisualQc(
  task: VisualQcTask,
  report: VisualQcReport,
): Promise<VisualQcRemakeResult> {
  try {
    const draft = await blChatJSON<RemakeDraft>(buildRemakePrompt(task.input, report), {
      model: process.env.VISUAL_QC_REMAKE_MODEL ?? 'qwen3.7-max',
      maxTokens: 2400,
    })

    if (!draft) {
      return createFallbackRemake(task.input, report)
    }

    let imageUrl: string | undefined
    if (task.input.asset.type === 'image') {
      try {
        imageUrl = await createRealImageRemake(task.input, draft)
      } catch {
        imageUrl = undefined
      }
    }

    const fallback = await createFallbackRemake(task.input, report)
    return {
      imageUrl: imageUrl ?? fallback.imageUrl,
      firstFrameUrl: fallback.firstFrameUrl,
      script: draft.script,
      subtitleDraft: draft.subtitleDraft,
      storyboard: draft.storyboard ?? fallback.storyboard,
      fallbackPackage: imageUrl
        ? ['已生成重制图。', '已生成改稿脚本与字幕精简版本。', '视频成片生成仍保留为下一阶段扩展。']
        : fallback.fallbackPackage,
      prompt: draft.imagePrompt,
    }
  } catch {
    return createFallbackRemake(task.input, report)
  }
}
