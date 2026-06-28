import 'server-only'

import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type {
  VisualQcFinding,
  VisualQcDecision,
  VisualQcInput,
  VisualQcRemakeResult,
  VisualQcReport,
  VisualQcStoryboardItem,
} from '@jingzhun/types'
import { clamp, escapeXml, makeFileSafe } from './utils'

const GENERATED_DIR = resolve(process.cwd(), 'public', 'generated', 'visual-qc')

function makeFinding(
  title: string,
  score: number,
  evidence: string[],
  whyItMatters: string,
  action: string,
): VisualQcFinding {
  const severity = score >= 70 ? 'high' : score >= 45 ? 'medium' : 'low'
  return {
    title,
    severity,
    evidence,
    whyItMatters,
    action,
  }
}

export function createFallbackReport(input: VisualQcInput): VisualQcReport {
  const titleLength = input.title.trim().length
  const highlightCount = input.highlights.length
  const subtitleDensity = input.asset.type === 'video' ? 68 : 28
  const openingWeakness = input.asset.type === 'video' ? 72 : 48
  const sellingPointUnclear = clamp(70 - highlightCount * 8 + Math.max(titleLength - 14, 0) * 2, 22, 88)
  const styleMismatch = ['douyin', 'xiaohongshu'].includes(input.platform) ? 61 : 46

  const topFindings = [
    makeFinding(
      '第一眼还没被主卖点抓住',
      sellingPointUnclear,
      [
      `当前标题长度为 ${titleLength} 个字，首要卖点容易被稀释。`,
      `核心卖点数量为 ${highlightCount} 个，建议优先突出 1 个主收益。`,
      ],
      '用户第一眼无法快速读懂商品的核心收益，会直接拉低停留和点击意愿。',
      '把首屏只保留一个结果型利益点，再补一个数字或强证据。',
    ),
    makeFinding(
      '画面信息层级有点散',
      subtitleDensity,
      [
      input.asset.type === 'video'
        ? '短视频通常需要在前 3 秒内完成认知建立，当前字幕预计需要进一步压缩。'
        : '主图不建议承载过多文案，避免卖点视觉层级被打散。',
      ],
      '信息层级一散，用户会先感到吵而不是先感到值，转化理由很难被记住。',
      '删掉重复修饰词，把文字控制到更短，先让主体和主标题建立主次关系。',
    ),
    makeFinding(
      '开场钩子还不够强',
      openingWeakness,
      [
      input.asset.type === 'video'
        ? '短视频首屏缺少结果型信息时，容易在划走场景下损失停留。'
        : '主图第一眼未必能聚焦到商品收益，建议重做主标题和辅助信息位置。',
      ],
      '没有钩子时，用户不会继续往下理解后续卖点，素材的后半段价值也会被浪费。',
      '把首屏换成“结果前置 + 一条证据 + 商品亮相”的结构。',
    ),
    makeFinding(
      '当前表达还不够贴平台',
      styleMismatch,
      [
      `目标平台为 ${input.platform}，建议进一步贴合该平台的节奏和表达语气。`,
      ],
      '平台语境不对会让素材像通用稿，缺少原生内容感，影响点击和停留。',
      '按目标平台重写文案节奏与语气，减少通用电商海报感。',
    ),
  ]

  const averagePenalty = [sellingPointUnclear, subtitleDensity, openingWeakness, styleMismatch].reduce(
    (sum, score) => sum + score,
    0,
  ) / 4
  const overallScore = clamp(Math.round(100 - averagePenalty * 0.62), 32, 89)
  const decision: VisualQcDecision = overallScore >= 78 ? 'pass' : overallScore >= 60 ? 'optimize' : 'rebuild'

  return {
    overallScore,
    decision,
    summary: '这份素材不是完全不能用，但第一眼转化理由还不够锋利，建议先重做首屏表达和信息层级。',
    visualObservation:
      input.asset.type === 'video'
        ? '当前短视频更像把卖点顺着讲完，但前 3 秒还没有形成足够强的停留理由。'
        : '当前主图已经有商品和信息，但第一眼焦点不够集中，用户未必会马上记住最强卖点。',
    strongestAssetSignal: input.highlights[0] || input.title,
    topFindings: topFindings.slice(0, 3),
    quickWins: [
      '把首屏标题压缩成一句结果型表达。',
      '补一个数字或强证据，不要堆多个卖点。',
      '让商品主体与标题形成明确主次关系。',
    ],
    remakeStrategy: {
      headlineDirection: `用“${input.highlights[0] || input.title}”作为首屏最大信息，先讲结果再补参数。`,
      firstScreenPlan: [
        '第 1 层只保留一句结果型大标题。',
        '第 2 层补充 1 个数字或强证据。',
        '第 3 层再出现商品名与平台行动提示。',
      ],
      subtitlePlan: ['每屏最多 2 行字幕。', '删掉重复形容词，只保留结果、对比与数据。'],
      platformTone:
        input.platform === 'xiaohongshu'
          ? '更像真实体验分享，强调质感与场景感。'
          : input.platform === 'douyin'
            ? '更短、更冲突、更结果前置。'
            : '以效率、参数与价格理由为核心表达。',
      shotPlan:
        input.asset.type === 'video'
          ? ['开场先给结果或对比。', '中段补商品细节和证据。', '结尾给行动召唤与适用场景。']
          : [],
      copyFocus: [input.highlights[0] || input.title, '结果型表达', '数字化证据'],
    },
  }
}

export function createFallbackStoryboard(input: VisualQcInput, report: VisualQcReport): VisualQcStoryboardItem[] {
  const lead = input.highlights[0] || input.title
  return [
    {
      scene: '首屏钩子',
      duration: '0-2秒',
      visual: `先突出 ${lead} 的直接结果，用大标题压住画面中心。`,
      subtitle: `先看结果：${lead}`,
    },
    {
      scene: '证据补充',
      duration: '2-5秒',
      visual: '切换到细节或参数说明，补充数字证据与适用场景。',
      subtitle: `${input.highlights.slice(0, 2).join(' / ') || input.title}`,
    },
    {
      scene: '收尾转化',
      duration: '5-8秒',
      visual: '回到商品主体，收束利益点并给出行动提示。',
      subtitle: '适合想快速决策的人群',
    },
  ]
}

async function createPreviewSvg(kind: 'image' | 'video', input: VisualQcInput, report: VisualQcReport) {
  await mkdir(GENERATED_DIR, { recursive: true })

  const safeName = makeFileSafe(`${input.title}-${kind}-${Date.now()}`)
  const fileName = `${safeName}.svg`
  const filePath = resolve(GENERATED_DIR, fileName)
  const title = escapeXml(report.remakeStrategy.headlineDirection)
  const bullets = report.remakeStrategy.firstScreenPlan.slice(0, 3).map((item) => escapeXml(item))
  const accent = kind === 'image' ? '#2dd4bf' : '#fb7185'
  const label = kind === 'image' ? '主图重制预览' : '短视频首屏重制预览'
  const background = input.coverAsset?.url || input.asset.url

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
  <defs>
    <linearGradient id="panel" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
    <linearGradient id="glow" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#60a5fa" stop-opacity="0.8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="1500" fill="url(#panel)"/>
  <image href="${escapeXml(background)}" x="530" y="170" width="580" height="900" preserveAspectRatio="xMidYMid slice" opacity="0.48"/>
  <rect x="70" y="80" width="1060" height="1340" rx="48" fill="none" stroke="url(#glow)" stroke-width="3" opacity="0.55"/>
  <text x="110" y="150" fill="#94a3b8" font-size="28" font-family="Arial, PingFang SC, sans-serif">${escapeXml(label)}</text>
  <text x="110" y="260" fill="#f8fafc" font-size="92" font-weight="700" font-family="Arial, PingFang SC, sans-serif">${title}</text>
  <text x="110" y="360" fill="#cbd5e1" font-size="34" font-family="Arial, PingFang SC, sans-serif">目标平台：${escapeXml(input.platform)} · 综合评分 ${report.overallScore}</text>
  <rect x="110" y="430" width="350" height="190" rx="28" fill="${accent}" fill-opacity="0.14" stroke="${accent}" stroke-opacity="0.35"/>
  <text x="145" y="490" fill="#f8fafc" font-size="34" font-weight="600" font-family="Arial, PingFang SC, sans-serif">建议首屏结构</text>
  <text x="145" y="545" fill="#dbeafe" font-size="26" font-family="Arial, PingFang SC, sans-serif">1. ${bullets[0] ?? ''}</text>
  <text x="145" y="588" fill="#dbeafe" font-size="26" font-family="Arial, PingFang SC, sans-serif">2. ${bullets[1] ?? ''}</text>
  <text x="145" y="631" fill="#dbeafe" font-size="26" font-family="Arial, PingFang SC, sans-serif">3. ${bullets[2] ?? ''}</text>
  <text x="110" y="1280" fill="#f8fafc" font-size="54" font-weight="700" font-family="Arial, PingFang SC, sans-serif">${escapeXml(input.highlights[0] || input.title)}</text>
  <text x="110" y="1350" fill="#94a3b8" font-size="28" font-family="Arial, PingFang SC, sans-serif">${escapeXml((input.highlights.slice(1, 3).join(' · ') || input.category).slice(0, 48))}</text>
</svg>`

  await writeFile(filePath, svg, 'utf8')
  return `/generated/visual-qc/${fileName}`
}

export async function createFallbackRemake(input: VisualQcInput, report: VisualQcReport): Promise<VisualQcRemakeResult> {
  const storyboard = createFallbackStoryboard(input, report)
  const imageUrl = input.asset.type === 'image' ? await createPreviewSvg('image', input, report) : undefined
  const firstFrameUrl = input.asset.type === 'video' ? await createPreviewSvg('video', input, report) : undefined

  return {
    imageUrl,
    firstFrameUrl,
    script: [
      `先用一句结果型标题承接 ${input.highlights[0] || input.title}。`,
      '第二句补充最强证据或对比信息。',
      '第三句再引出商品细节、适用人群与行动提示。',
    ].join(''),
    subtitleDraft: storyboard.map((item) => item.subtitle),
    storyboard,
    fallbackPackage: [
      '已生成可预览的重制主图 / 首屏稿。',
      '已生成改稿脚本与字幕精简版本。',
      '后续接入视频生成命令后可继续输出成片。',
    ],
    prompt: `${report.remakeStrategy.headlineDirection}；${input.highlights.join('；')}`,
  }
}
