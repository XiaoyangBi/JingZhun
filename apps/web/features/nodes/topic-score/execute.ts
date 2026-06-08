import type { ScoreDimensionKey, ScoredTopic, TopicCandidate, TopicScoreOutput } from '@maidan/types'
import { blChatJSON } from '@/lib/server/bl'
import type { NodeExecuteFn } from '../types'

const DIM_LABEL: Record<ScoreDimensionKey, string> = {
  viral: '爆款潜力',
  tone: '调性匹配',
  difficulty: '生产难度（高分=越简单越优）',
  differentiation: '差异化',
}

export const execute: NodeExecuteFn = async ({ input, config }) => {
  const topics = (input.topics as TopicCandidate[]) ?? []
  if (!Array.isArray(topics) || topics.length === 0) {
    throw new Error('上游未传入 topics（请先运行 TopicSearch）')
  }
  const persona = (input.persona as { tone?: string; persona?: string } | undefined) ?? {}
  const dimensions =
    (config.dimensions as ScoreDimensionKey[]) ?? ['viral', 'tone', 'difficulty', 'differentiation']
  const topK = clamp((config.topK as number) ?? 3, 1, 5)
  const model = (config.model as string) ?? 'qwen3.7-max'

  const prompt = buildPrompt({ topics, persona, dimensions, topK })
  const ranked = await blChatJSON<ScoredTopic[]>(prompt, { model, maxTokens: 4096 })

  if (!Array.isArray(ranked) || ranked.length === 0) {
    throw new Error('LLM 未返回可解析的评分结果')
  }

  const out: TopicScoreOutput = {
    ranked: ranked.slice(0, topK).map(normalize),
    scoredAt: new Date().toISOString(),
  }
  return out as unknown as Record<string, unknown>
}

function buildPrompt(opts: {
  topics: TopicCandidate[]
  persona: { tone?: string; persona?: string }
  dimensions: ScoreDimensionKey[]
  topK: number
}): string {
  const dimList = opts.dimensions.map((k) => `- ${k}: ${DIM_LABEL[k]}`).join('\n')
  const topicList = opts.topics
    .map((t, i) => `${i + 1}. ${t.title}${t.summary ? `（${t.summary}）` : ''}`)
    .join('\n')
  const personaLine =
    opts.persona.tone || opts.persona.persona
      ? `品牌调性：${[opts.persona.tone, opts.persona.persona].filter(Boolean).join(' · ')}`
      : '品牌调性：未指定，按通用偏好评估'

  return `你是麦当工作室的资深选题评估专家。${personaLine}

请对以下 ${opts.topics.length} 个选题候选做多维度打分（0-100）并按 totalScore 降序，返回 Top ${opts.topK} 名。

【评分维度】
${dimList}

【候选选题】
${topicList}

严格返回 JSON 数组，**只输出 JSON，不要解释，不要 Markdown 代码块**：

[
  {
    "title": "选题原标题",
    "summary": "对该选题的一句话补充（如有）",
    "totalScore": 数字 0-100,
    "dimensions": {
${opts.dimensions.map((k) => `      "${k}": 数字 0-100`).join(',\n')}
    },
    "reason": "一句话评语（≤30 字）",
    "tags": ["标签", "标签"]
  }
]

要求：
1. 必须返回正好 ${opts.topK} 条
2. totalScore 之间要有差异化，不要全是 90+
3. dimensions 仅包含上面列出的 ${opts.dimensions.length} 个 key
4. reason 要具体，避免说大话`
}

function normalize(raw: Partial<ScoredTopic>): ScoredTopic {
  const dims = (raw.dimensions ?? {}) as Record<string, unknown>
  return {
    title: String(raw.title ?? '未命名'),
    summary: raw.summary ? String(raw.summary) : undefined,
    totalScore: clampScore(raw.totalScore),
    dimensions: {
      viral: clampScore(dims.viral),
      tone: clampScore(dims.tone),
      difficulty: clampScore(dims.difficulty),
      differentiation: clampScore(dims.differentiation),
    },
    reason: String(raw.reason ?? ''),
    tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 6) : undefined,
  }
}

function clampScore(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(v ?? 0)
  if (Number.isNaN(n)) return 0
  return clamp(Math.round(n), 0, 100)
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}
