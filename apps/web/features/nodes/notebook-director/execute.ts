/**
 * NotebookDirector 服务端执行器
 * 流程：
 *   1. 拼装 system prompt = skill 内容
 *   2. user prompt = 原始素材 + 内容需求
 *   3. 让 LLM 输出严格 JSON（meta + storyboard 数组）
 *   4. 拆分成 cover_json / content_json[]
 */
import type {
  NotebookContentData,
  NotebookCoverData,
  NotebookDirectorOutput,
  NotebookPage,
} from '@maidan/types'
import { blChatJSON } from '@/lib/server/bl'
import { getSkillContent } from '@/features/skills/server'
import type { NodeExecuteFn } from '../types'

interface RawNotebook {
  meta?: { topic?: string; keywords?: string[] }
  storyboard?: NotebookPage[]
}

export const execute: NodeExecuteFn = async ({ input, config }) => {
  const material = String(input.material ?? input.prompt ?? input.input ?? '').trim()
  if (!material) throw new Error('请提供原始素材（material 或上游 prompt）')

  const need = String(input.need ?? config.need ?? '').trim()
  const model = (config.model as string) ?? 'qwen3.7-max'
  const skillId = (config.skillId as string) ?? 'omi-director'
  const skill = await getSkillContent(skillId)

  const prompt = buildPrompt({
    material,
    need,
    skillContent: skill?.content,
  })

  const raw = await blChatJSON<RawNotebook>(prompt, { model, maxTokens: 8000 })
  if (!raw || !Array.isArray(raw.storyboard) || raw.storyboard.length === 0) {
    throw new Error('LLM 未返回合法的 storyboard 结构')
  }

  // 拆分 cover 与 contents
  const cover = raw.storyboard.find((p) => p.type === 'cover') as NotebookCoverData | undefined
  const contents = raw.storyboard.filter((p) => p.type === 'content') as NotebookContentData[]
  if (!cover) throw new Error('storyboard 缺少 cover 页')
  if (contents.length === 0) throw new Error('storyboard 缺少 content 页')

  const meta = {
    topic: String(raw.meta?.topic ?? ''),
    keywords: Array.isArray(raw.meta?.keywords)
      ? raw.meta!.keywords!.map(String).slice(0, 8)
      : [],
  }

  const out: NotebookDirectorOutput = {
    meta,
    cover,
    contents,
    full: { meta, storyboard: raw.storyboard },
  }
  return out as unknown as Record<string, unknown>
}

function buildPrompt(opts: {
  material: string
  need: string
  skillContent?: string
}): string {
  // 如果挂载了 skill（默认 omi-director），整篇 prompt 都从 skill 读
  // 用户素材 + 需求作为 User Prompt 部分
  if (opts.skillContent) {
    return `${opts.skillContent}

---

# 当前任务输入

文件提取结果：${opts.material}
用户内容需求：${opts.need || '（未指定，按通用爆款策略输出）'}

请严格按 System Prompt 中的 JSON Schema 返回纯 JSON，不要任何 Markdown 代码块。`
  }

  // 兜底：没挂 skill 时给个最小 prompt
  return `你是小红书金牌内容架构师。把以下素材拆解为结构化分镜 JSON：
{
  "meta": { "topic": "...", "keywords": ["..."] },
  "storyboard": [
    { "page_index": 1, "type": "cover", "content_layer": {...}, "visual_layer": {...} },
    { "page_index": 2, "type": "content", "content_layer": {...}, "visual_layer": {...} }
  ]
}

素材：${opts.material}
需求：${opts.need || '通用爆款策略'}

仅输出纯 JSON，不要解释。`
}
