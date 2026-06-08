/**
 * XHSCoverGen 服务端执行器
 * 输入：cover_json + asset 图片 URL
 * 输出：3:4 封面图
 */
import type { AssetGenOutput, NotebookCoverData, XHSImagesOutput } from '@maidan/types'
import { resolve } from 'node:path'
import { blImageEdit } from '@/lib/server/bl'
import { getSkillContent } from '@/features/skills/server'
import type { NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ input, config }) => {
  // cover_json：来自 NotebookDirector.cover，targetHandle='cover'
  const cover = (input.cover ?? input.cover_json) as NotebookCoverData | undefined
  if (!cover || !cover.content_layer) {
    throw new Error('上游未传入 cover 分镜数据（需要 NotebookDirector.cover）')
  }

  // 资产图：优先 path（bl 本地读），再 url
  const assetRaw = input.asset as
    | { path?: string; url?: string }
    | string
    | undefined
  let assetUrl: string | undefined
  if (typeof assetRaw === 'string') {
    assetUrl = assetRaw
  } else if (assetRaw && typeof assetRaw === 'object') {
    assetUrl = (assetRaw.path ?? assetRaw.url) as string | undefined
  }
  if (!assetUrl) throw new Error('上游未传入 asset 资产图')
  const assetPath = toAbsImagePath(assetUrl)

  const skillId = (config.skillId as string) ?? 'omi-cover'
  const skill = await getSkillContent(skillId)
  const promptBody = skill?.content
    ? skill.content.replace(/\{\{\s*cover_json\s*\}\}/g, JSON.stringify(cover, null, 2))
    : `生成小红书封面（3:4），主标题「${cover.content_layer.main_title}」，副标题「${cover.content_layer.sub_title}」`

  const result = await blImageEdit({
    prompt: promptBody,
    images: [assetPath],
    size: (config.size as string) ?? '3:4',
    count: 1,
    model: (config.model as string) ?? 'qwen-image-2.0',
    watermark: (config.watermark as boolean) ?? false,
    outPrefix: `omi_cover_${Date.now()}`,
  })

  const out: XHSImagesOutput = {
    images: [{ url: result.urls[0]!, prompt: '封面：' + cover.content_layer.main_title }],
    generatedAt: new Date().toISOString(),
  }
  return out as unknown as Record<string, unknown>
}

/**
 * /generated/xxx.png  →  apps/web/public/generated/xxx.png 绝对路径
 * 这样 bl image edit 能直接读本地文件
 */
function toAbsImagePath(url: string): string {
  if (url.startsWith('http')) return url
  if (url.startsWith('/generated/')) {
    return resolve(process.cwd(), 'public', url.slice(1))
  }
  // 已经是绝对路径
  if (url.startsWith('/')) return url
  return resolve(process.cwd(), url)
}
