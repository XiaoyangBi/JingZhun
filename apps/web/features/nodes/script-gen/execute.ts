import type { ScoredTopic, ScriptGenOutput, ScriptScene } from '@maidan/types'
import { blChatJSON } from '@/lib/server/bl'
import { getSkillContent } from '@/features/skills/server'
import type { NodeExecuteFn } from '../types'

const LENGTH_DESC: Record<string, { count: string; total: string }> = {
  short: { count: '2-3', total: '15-60 秒' },
  medium: { count: '4-6', total: '60-180 秒' },
  long: { count: '6-10', total: '180-300 秒' },
}

const STYLE_DESC: Record<string, string> = {
  casual: '口语化、轻快，像朋友聊天',
  professional: '专业向、干货密度高、有数据/案例',
  humor: '幽默自嘲、节奏感强、有梗',
  storytelling: '故事化叙事、起承转合、有冲突',
}

export const execute: NodeExecuteFn = async ({ input, config }) => {
  // 数据流兼容多种来源：
  //   - 标准：edge.targetHandle='topic' → input.topic = ScoredTopic
  //   - 直连 TopicSelect：input.selected = ScoredTopic
  //   - 直连 TopicScore：input.ranked = [ScoredTopic]
  //   - 用户手填：input.title 字符串
  const topicVal = input.topic as unknown
  const fromTopic =
    typeof topicVal === 'object' && topicVal !== null
      ? (topicVal as { title?: string })
      : null
  const upstreamSelected = input.selected as ScoredTopic | undefined
  const upstreamRanked = input.ranked as ScoredTopic[] | undefined

  const topicTitle =
    fromTopic?.title ??
    (typeof topicVal === 'string' ? topicVal : undefined) ??
    upstreamSelected?.title ??
    upstreamRanked?.[0]?.title ??
    (input.title as string | undefined) ??
    ''
  if (!topicTitle) {
    throw new Error(
      '上游未传入 topic（请连接 TopicSelect/TopicScore 节点，或手填 title）',
    )
  }
  const persona = (input.persona as { tone?: string; persona?: string } | undefined) ?? {}
  const length = (config.length as string) ?? 'medium'
  const style = (config.style as string) ?? 'casual'
  const skillId = config.skillId as string | undefined
  const model = config.enableThinking ? 'qwq-plus' : 'qwen3.7-max'

  // 加载 skill（如果挂载了）
  const skill = skillId ? await getSkillContent(skillId) : undefined

  const prompt = buildPrompt({ topicTitle, persona, length, style, skillContent: skill?.content })
  const raw = await blChatJSON<Partial<ScriptGenOutput>>(prompt, { model, maxTokens: 6000 })
  if (!raw) throw new Error('LLM 未返回脚本结构')
  return normalize(raw, topicTitle) as unknown as Record<string, unknown>
}

function buildPrompt(opts: {
  topicTitle: string
  persona: { tone?: string; persona?: string }
  length: string
  style: string
  skillContent?: string
}): string {
  const lenInfo = LENGTH_DESC[opts.length] ?? LENGTH_DESC.medium!
  const styleHint = STYLE_DESC[opts.style] ?? STYLE_DESC.casual
  const personaLine = [opts.persona.tone, opts.persona.persona].filter(Boolean).join(' · ')

  // 挂载了 skill：把 skill 内容作为"参考心法"塞到最前面
  const skillBlock = opts.skillContent
    ? `【参考心法 / Skill 模板】
请严格按以下框架的精神来创作（核心方法论，不必逐字照搬，但要体现其精神）：

${opts.skillContent}

---

`
    : ''

  return `${skillBlock}你是麦当工作室的资深短视频编剧。${personaLine ? `品牌调性：${personaLine}。` : ''}

围绕选题「${opts.topicTitle}」，写一份适合短视频拍摄的脚本。
- 风格：${styleHint}
- 时长：${lenInfo.total}
- 分镜：${lenInfo.count} 个

严格按以下 JSON 返回，**只输出 JSON，不要任何解释或代码块**：

{
  "title": "视频最终标题（不超过 25 字）",
  "hook": "开场 5 秒钩子（一句话）",
  "scenes": [
    {
      "idx": 1,
      "duration": 数字（秒）,
      "visual": "画面提示，例如：橘猫坐在电脑前敲键盘的特写",
      "narration": "旁白文案，口语化",
      "caption": "字幕（可与旁白略有出入，更精炼）"
    }
  ],
  "cta": "行动召唤（一句话，引导评论/收藏/关注）",
  "totalDuration": 总时长秒数
}`
}

function normalize(raw: Partial<ScriptGenOutput>, fallbackTitle: string): ScriptGenOutput {
  const scenes: ScriptScene[] = Array.isArray(raw.scenes)
    ? raw.scenes.map((s, i) => ({
        idx: typeof s.idx === 'number' ? s.idx : i + 1,
        duration: typeof s.duration === 'number' ? clamp(s.duration, 1, 120) : 10,
        visual: String(s.visual ?? ''),
        narration: String(s.narration ?? ''),
        caption: s.caption ? String(s.caption) : undefined,
      }))
    : []
  return {
    title: String(raw.title ?? fallbackTitle),
    hook: String(raw.hook ?? ''),
    scenes,
    cta: String(raw.cta ?? ''),
    totalDuration:
      typeof raw.totalDuration === 'number'
        ? raw.totalDuration
        : scenes.reduce((acc, s) => acc + s.duration, 0),
    generatedAt: new Date().toISOString(),
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}
