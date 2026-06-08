import type {
  PlatformAdaptOutput,
  PlatformContent,
  PlatformKind,
  ScriptGenOutput,
} from '@maidan/types'
import { blChatJSON } from '@/lib/server/bl'
import type { NodeExecuteFn } from '../types'

const PLATFORM_BRIEF: Record<PlatformKind, string> = {
  bilibili: 'B站：标题 ≤80 字，正文是视频简介（含分点），话题 3-5 个',
  douyin: '抖音：标题极短（≤20 字）含强钩子，body 是脚本要点列表，话题以 # 开头 3-5 个',
  xhs: '小红书：标题含 1-2 个 emoji（≤22 字），body 用短段落 + 编号 emoji，话题 3-6 个',
  wechat: '公众号：标题 ≤25 字，body 是 200-400 字的导语，话题 3 个',
}

export const execute: NodeExecuteFn = async ({ input, config }) => {
  // 兼容多种上游形状：
  //   - edge.targetHandle='script' → input.script
  //   - edge.targetHandle='data'   → input.data（Review autoPass 透传）
  //   - 扁平结构（input 本身就是 ScriptGenOutput）
  const candidate =
    (input.script as ScriptGenOutput | undefined) ??
    (input.data as ScriptGenOutput | undefined) ??
    (input as unknown as ScriptGenOutput)
  if (!candidate || !candidate.title) {
    throw new Error('上游未传入脚本（需要 ScriptGen 或 Review 的产物）')
  }
  const script = candidate

  const platforms = (config.platforms as PlatformKind[]) ?? ['bilibili', 'douyin', 'xhs']
  const model = (config.model as string) ?? 'qwen3.7-max'

  const prompt = buildPrompt({ script, platforms })
  const raw = await blChatJSON<PlatformContent[]>(prompt, { model, maxTokens: 4096 })
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error('LLM 未返回平台改写结果')
  }
  const out: PlatformAdaptOutput = {
    contents: raw.map(normalize),
    adaptedAt: new Date().toISOString(),
  }
  return out as unknown as Record<string, unknown>
}

function buildPrompt(opts: { script: ScriptGenOutput; platforms: PlatformKind[] }): string {
  const platformLines = opts.platforms.map((p) => `- ${p}: ${PLATFORM_BRIEF[p]}`).join('\n')
  return `你是资深的多平台内容运营。基于下面的视频脚本，针对 ${opts.platforms.length} 个平台分别改写发布素材。

【源脚本】
标题：${opts.script.title}
钩子：${opts.script.hook}
分镜要点：${opts.script.scenes.map((s) => s.narration).join(' / ')}
CTA：${opts.script.cta}

【平台规范】
${platformLines}

严格按以下 JSON 数组返回，**只输出 JSON，不要解释，不要代码块**：

[
  {
    "platform": "${opts.platforms[0]}",
    "title": "平台专属标题",
    "body": "平台专属正文/简介",
    "hook": "若该平台需要短钩子（抖音）则填，否则空字符串",
    "tags": ["标签1", "标签2"]
  }
]

要求：
1. 每个平台都要有结果，platform 字段值必须从 ${JSON.stringify(opts.platforms)} 里选
2. 风格差异化：B站偏长偏稳；抖音偏短偏冲击；小红书偏视觉偏 emoji
3. tags 不带 # 号`
}

function normalize(raw: Partial<PlatformContent>): PlatformContent {
  return {
    platform: (raw.platform ?? 'bilibili') as PlatformKind,
    title: String(raw.title ?? ''),
    body: String(raw.body ?? ''),
    hook: raw.hook ? String(raw.hook) : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.map(String).slice(0, 8) : [],
  }
}
