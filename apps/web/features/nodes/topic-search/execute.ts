/**
 * TopicSearch 服务端执行器（v0.2 多源输入）
 *  - mode=manual:   用 config.manualKeyword
 *  - mode=url:      用 config.url，让 LLM 从链接主题反推
 *  - mode=upstream: 用 input.input（来自上游 prompt 文本）
 */
import type {
  TopicCandidate,
  TopicSearchInputMode,
  TopicSearchOutput,
} from '@maidan/types'
import { blChatJSON } from '@/lib/server/bl'
import type { NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ input, config }) => {
  const mode = ((config.mode as string) ?? 'manual') as TopicSearchInputMode
  const count = clamp((config.count as number) ?? 5, 1, 20)
  const freshness = (config.freshness as string) ?? '7d'
  const language = (config.language as string) ?? 'zh'

  let query = ''
  switch (mode) {
    case 'manual':
      query = String(config.manualKeyword ?? '').trim()
      if (!query) throw new Error('请填写关键词')
      break
    case 'url':
      query = String(config.url ?? '').trim()
      if (!query) throw new Error('请填写链接')
      if (!/^https?:\/\//.test(query)) throw new Error('链接需以 http(s):// 开头')
      break
    case 'upstream':
      query = String(input.input ?? input.prompt ?? input.keyword ?? '').trim()
      if (!query) throw new Error('上游未传入文本（input/prompt/keyword）')
      break
  }

  const prompt = buildPrompt({ mode, query, count, freshness, language })
  const topics = await blChatJSON<TopicCandidate[]>(prompt, {
    model: 'qwen3.7-max',
    maxTokens: 4096,
  })
  if (!Array.isArray(topics) || topics.length === 0) {
    throw new Error('LLM 未返回可解析的选题列表')
  }

  const out: TopicSearchOutput = {
    query,
    mode,
    searchedAt: new Date().toISOString(),
    topics: topics.slice(0, count).map(normalize),
  }
  return out as unknown as Record<string, unknown>
}

function buildPrompt(opts: {
  mode: TopicSearchInputMode
  query: string
  count: number
  freshness: string
  language: string
}): string {
  const langName = opts.language === 'en' ? '英文' : '中文'
  const freshnessLabel =
    {
      '24h': '最近 24 小时',
      '7d': '最近一周',
      '30d': '最近一个月',
    }[opts.freshness] ?? '近期'

  let intro = ''
  switch (opts.mode) {
    case 'manual':
      intro = `基于关键词「${opts.query}」`
      break
    case 'url':
      intro = `基于以下链接所代表的主题方向「${opts.query}」（请从链接路径与标题词推断主题）`
      break
    case 'upstream':
      intro = `根据上游传入的需求描述：\n---\n${opts.query}\n---\n请从中提炼核心主题`
      break
  }

  return `你是麦当工作室的资深选题策划。${intro}，给我 ${opts.count} 个适合做小红书 / B站爆款的${langName}选题。

参考${freshnessLabel}的内容趋势与流行度。

严格按照以下 JSON 数组格式返回，**只输出 JSON，不要任何解释、不要 Markdown 代码块**：

[
  {
    "title": "选题标题（吸引人，含具体数字或痛点）",
    "summary": "一句话摘要（讲清楚这条选题要解决什么问题）",
    "source": "信息源类型",
    "hotness": 数字 0-100,
    "tags": ["标签1", "标签2", "标签3"]
  }
]

要求：
1. 必须返回正好 ${opts.count} 条
2. 选题之间有差异化，覆盖不同切入角度
3. hotness 要分散，不要全是 90+
4. tags 至少 3 个`
}

function normalize(raw: Partial<TopicCandidate>): TopicCandidate {
  return {
    title: String(raw.title ?? '未命名选题'),
    summary: String(raw.summary ?? ''),
    source: raw.source ? String(raw.source) : undefined,
    hotness:
      typeof raw.hotness === 'number' ? clamp(Math.round(raw.hotness), 0, 100) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 6) : undefined,
  }
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}
