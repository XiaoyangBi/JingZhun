/**
 * bl CLI 适配层（v0.1 本地子进程）
 * v0.2 上 Vercel 时整体替换为 dashscope HTTP 调用
 */
import { execa } from 'execa'
import { existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const BL_BIN = resolveBlBin()

function resolveBlBin() {
  const explicitBin = process.env.BL_BIN?.trim()
  if (explicitBin) return explicitBin

  const candidates = (process.env.PATH ?? '')
    .split(':')
    .filter(Boolean)
    .map((dir) => join(dir, 'bl'))

  const homeDir = process.env.HOME
  if (homeDir) {
    const nvmNodeRoot = join(homeDir, '.nvm', 'versions', 'node')
    try {
      const versions = readdirSync(nvmNodeRoot).sort().reverse()
      for (const version of versions) {
        candidates.push(join(nvmNodeRoot, version, 'bin', 'bl'))
      }
    } catch {}
  }

  candidates.push('/opt/homebrew/bin/bl', '/usr/local/bin/bl')
  return candidates.find((filePath) => existsSync(filePath)) ?? 'bl'
}

export interface BlError extends Error {
  code: string
  stderr?: string
}

export async function blExec(args: string[], opts?: { timeout?: number }): Promise<string> {
  try {
    const { stdout } = await execa(BL_BIN, args, {
      timeout: opts?.timeout ?? 120_000,
      env: {
        ...process.env,
        NO_COLOR: '1',
        PATH: `${dirname(BL_BIN)}:${process.env.PATH ?? ''}`,
      },
    })
    return stdout
  } catch (err) {
    const e = err as { exitCode?: number; stderr?: string; message?: string }
    const wrapped = new Error(
      `bl ${args[0]} ${args[1] ?? ''} failed (exit ${e.exitCode ?? '?'}): ${e.stderr ?? e.message ?? ''}`,
    ) as BlError
    wrapped.code = 'BL_EXEC_FAILED'
    wrapped.stderr = e.stderr
    throw wrapped
  }
}

/**
 * 让 qwen 返回严格 JSON。失败时返回 null。
 */
export async function blChatJSON<T>(
  prompt: string,
  opts?: { model?: string; system?: string; maxTokens?: number },
): Promise<T | null> {
  const args = [
    'text',
    'chat',
    '--model',
    opts?.model ?? 'qwen3.7-max',
    '--message',
    prompt,
    '--output',
    'json',
    '--non-interactive',
    '--quiet',
  ]
  if (opts?.system) {
    args.push('--system', opts.system)
  }
  if (opts?.maxTokens) {
    args.push('--max-tokens', String(opts.maxTokens))
  }

  const stdout = await blExec(args, { timeout: 120_000 })

  // bl --output json 在 chat 命令下直接输出业务 JSON（数组或对象），无包裹
  // 兼容两种返回：a) 直接是数组/对象  b) OpenAI 风格 {choices:[{message:{content}}]}
  const trimmed = stdout.trim()
  try {
    const parsed = JSON.parse(trimmed)
    // CLI 常见返回：{ content: "..." }
    const directContent = (parsed as { content?: unknown }).content
    if (typeof directContent === 'string') {
      const nested = safeParseJSON<T>(directContent)
      return nested ?? (directContent as T)
    }
    // 如果是 OpenAI chat.completion 结构，提取 message.content 再 parse
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as { choices?: unknown[] }).choices)
    ) {
      const content = (parsed as { choices: { message?: { content?: string } }[] }).choices[0]
        ?.message?.content
      if (typeof content === 'string') {
        return safeParseJSON<T>(content)
      }
    }
    return parsed as T
  } catch {
    // 不是 JSON，尝试从文本里挖
    return safeParseJSON<T>(trimmed)
  }
}

export interface VisionDescribeOpts {
  image?: string
  video?: string
  prompt?: string
  model?: string
  timeoutMs?: number
}

/**
 * 让视觉模型先阅读素材，返回可继续用于结构化诊断的文字观察。
 */
export async function blVisionDescribe(opts: VisionDescribeOpts): Promise<string> {
  if (!opts.image && !opts.video) {
    throw new Error('blVisionDescribe 需要提供 image 或 video')
  }

  const args = ['vision', 'describe', '--output', 'json', '--non-interactive', '--quiet']
  if (opts.image) args.push('--image', opts.image)
  if (opts.video) args.push('--video', opts.video)
  if (opts.prompt) args.push('--prompt', opts.prompt)
  if (opts.model) args.push('--model', opts.model)

  const stdout = await blExec(args, { timeout: opts.timeoutMs ?? 120_000 })
  return extractVisionText(stdout)
}

function safeParseJSON<T>(text: string): T | null {
  // 去掉 ```json ... ``` 包裹
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim()
  try {
    return JSON.parse(cleaned) as T
  } catch {
    // 尝试找第一个 [ 或 { 开始的子串
    const firstBracket = cleaned.search(/[\[{]/)
    if (firstBracket >= 0) {
      const slice = cleaned.slice(firstBracket)
      try {
        return JSON.parse(slice) as T
      } catch {
        return null
      }
    }
    return null
  }
}

function extractVisionText(text: string): string {
  const trimmed = text.trim()
  if (!trimmed) return ''

  try {
    const parsed = JSON.parse(trimmed)
    return stringifyVisionPayload(parsed)
  } catch {
    return trimmed
  }
}

function stringifyVisionPayload(payload: unknown): string {
  if (typeof payload === 'string') return payload.trim()
  if (!payload || typeof payload !== 'object') return String(payload ?? '')

  const record = payload as Record<string, unknown>
  for (const key of ['description', 'text', 'output_text', 'answer', 'content']) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) return value.trim()
  }

  const choices = record.choices
  if (Array.isArray(choices) && choices.length > 0) {
    const first = choices[0]
    if (first && typeof first === 'object') {
      const message = (first as { message?: { content?: unknown } }).message
      if (typeof message?.content === 'string' && message.content.trim()) {
        return message.content.trim()
      }
      if (Array.isArray(message?.content)) {
        const parts = message.content
          .map((item) => {
            if (!item || typeof item !== 'object') return null
            const textValue = (item as { text?: unknown }).text
            return typeof textValue === 'string' ? textValue.trim() : null
          })
          .filter(Boolean)
        if (parts.length > 0) return parts.join('\n')
      }
    }
  }

  return JSON.stringify(payload, null, 2)
}

/**
 * bl image generate 调用：返回图片 URL（前端可访问的路径）
 *
 * bl 行为：
 *  - 没有 --out-dir 时：图片落到 ~/bailian-output/images/，stdout 输出本地路径
 *  - 有 --out-dir 时：图片落到指定目录
 *
 * 我们指定到 apps/web/public/generated/，前端通过 /generated/<file> 访问
 */

const PUBLIC_GEN_DIR = resolve(process.cwd(), 'public', 'generated')
const PUBLIC_GEN_URL = '/generated'

export interface ImageGenOpts {
  prompt: string
  size?: string                 // "9:16" / "16:9" / "1024*1024"
  count?: number                // 1-6
  model?: string                // qwen-image-2.0 / wan2.6-t2i
  seed?: number
  watermark?: boolean
  outPrefix?: string            // 文件名前缀，便于追溯
  timeoutMs?: number
}

export interface ImageGenResult {
  urls: string[]                // 前端可访问的相对 URL（/generated/xxx.png）
  paths: string[]               // 服务器本地绝对路径
}

export async function blImageGenerate(opts: ImageGenOpts): Promise<ImageGenResult> {
  const args = [
    'image',
    'generate',
    '--prompt',
    opts.prompt,
    '--n',
    String(opts.count ?? 1),
    '--out-dir',
    PUBLIC_GEN_DIR,
    '--out-prefix',
    opts.outPrefix ?? `cover_${Date.now()}`,
    '--non-interactive',
    '--quiet',
  ]
  if (opts.size) args.push('--size', opts.size)
  if (opts.model) args.push('--model', opts.model)
  if (typeof opts.seed === 'number') args.push('--seed', String(opts.seed))
  if (opts.watermark === false) args.push('--watermark', 'false')

  const stdout = await blExec(args, { timeout: opts.timeoutMs ?? 240_000 })
  return parseImagePaths(stdout)
}

/**
 * bl image edit：图生图（基于参考图编辑）
 * 支持多图合成，Omi 用：资产图 + 文字指令 → 笔记封面/内容页
 */
export interface ImageEditOpts {
  prompt: string
  /** 参考图（本地路径或 URL）；可传多张做合成 */
  images: string[]
  size?: string
  count?: number
  model?: string
  seed?: number
  watermark?: boolean
  outPrefix?: string
  negativePrompt?: string
  timeoutMs?: number
}

export async function blImageEdit(opts: ImageEditOpts): Promise<ImageGenResult> {
  if (!opts.images || opts.images.length === 0) {
    throw new Error('blImageEdit 需要至少 1 张参考图')
  }
  const args: string[] = [
    'image',
    'edit',
    '--prompt',
    opts.prompt,
    '--n',
    String(opts.count ?? 1),
    '--out-dir',
    PUBLIC_GEN_DIR,
    '--out-prefix',
    opts.outPrefix ?? `edited_${Date.now()}`,
    '--non-interactive',
    '--quiet',
  ]
  for (const img of opts.images) {
    args.push('--image', img)
  }
  if (opts.size) args.push('--size', opts.size)
  if (opts.model) args.push('--model', opts.model)
  if (typeof opts.seed === 'number') args.push('--seed', String(opts.seed))
  if (opts.watermark === false) args.push('--watermark', 'false')
  if (opts.negativePrompt) args.push('--negative-prompt', opts.negativePrompt)

  const stdout = await blExec(args, { timeout: opts.timeoutMs ?? 240_000 })
  return parseImagePaths(stdout)
}

/**
 * 把 bl 输出的本地路径列表转成前端 URL
 */
function parseImagePaths(stdout: string): ImageGenResult {
  const localPaths = stdout
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter((s) => /\.(png|jpg|jpeg|webp)$/i.test(s))

  if (localPaths.length === 0) {
    throw new Error(`bl image 命令未返回图片路径: ${stdout.slice(0, 300)}`)
  }

  const urls = localPaths.map((p) => {
    const idx = p.indexOf('/public/generated/')
    if (idx >= 0) return PUBLIC_GEN_URL + p.slice(idx + '/public/generated'.length)
    const fname = p.split('/').pop() ?? ''
    return `${PUBLIC_GEN_URL}/${fname}`
  })

  return { urls, paths: localPaths }
}
