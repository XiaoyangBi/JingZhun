import type { CoverGenOutput, CoverImage, CoverSize, CoverStyle } from '@maidan/types'
import { blImageGenerate } from '@/lib/server/bl'
import type { NodeExecuteFn } from '../types'

const STYLE_PROMPT: Record<CoverStyle, string> = {
  handdrawn: '手绘风插画，自然笔触，柔和暖色调，主体明显居中',
  minimal: '极简设计，大量留白，单色或低饱和，几何元素',
  cinematic: '电影海报感，戏剧性光影，景深与对比强烈',
  pop: '波普艺术风格，高饱和撞色，粗线条，强对比',
}

export const execute: NodeExecuteFn = async ({ input, config }) => {
  // 兼容多种上游：
  //   - edge.targetHandle='title'  → input.title（字符串）
  //   - edge.targetHandle='data'   → input.data（Review.data 透传）
  //   - input.script.title         → 直连 ScriptGen
  //   - input.selected.title       → 直连 TopicSelect
  const fromTitle = typeof input.title === 'string' ? input.title : undefined
  const fromData = (input.data as { title?: string } | undefined)?.title
  const fromScript = (input.script as { title?: string } | undefined)?.title
  const fromSelected = (input as { selected?: { title?: string } }).selected?.title

  const title = fromTitle ?? fromData ?? fromScript ?? fromSelected ?? ''
  if (!title) throw new Error('上游未传入标题')

  const size = (config.size as CoverSize) ?? '9:16'
  const style = (config.style as CoverStyle) ?? 'handdrawn'
  const count = clamp((config.count as number) ?? 1, 1, 4)
  const model = (config.model as string) ?? 'qwen-image-2.0'
  const watermark = (config.watermark as boolean | undefined) ?? false

  const prompt = buildPrompt({ title, style })
  const result = await blImageGenerate({ prompt, size, count, model, watermark })

  const out: CoverGenOutput = {
    covers: result.urls.map<CoverImage>((url) => ({ url, width: 0, height: 0, prompt })),
    generatedAt: new Date().toISOString(),
  }
  return out as unknown as Record<string, unknown>
}

function buildPrompt(opts: { title: string; style: CoverStyle }): string {
  const styleLine = STYLE_PROMPT[opts.style] ?? STYLE_PROMPT.handdrawn
  return `${styleLine}。视频封面，主标题文字「${opts.title}」醒目排版，符合中文短视频平台审美，构图饱满，有视觉记忆点。`
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}
