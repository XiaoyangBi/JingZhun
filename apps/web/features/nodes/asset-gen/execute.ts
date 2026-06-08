/**
 * AssetGen 服务端执行器
 * Omi Step 1：IP 图 + 风格 → 视觉资产看板
 */
import type { AssetGenOutput } from '@maidan/types'
import { blImageEdit } from '@/lib/server/bl'
import { getSkillContent } from '@/features/skills/server'
import type { NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ input, config }) => {
  // 优先级：上游对象 → 上游字符串 → 节点 config 预填
  // 上游可能传 ImageInput.image = { url, path, name, ... }，优先用 path（bl 直接读本地）
  const upstreamImage = input.ip_image ?? input.image ?? input.asset
  let ipImage = ''
  if (typeof upstreamImage === 'string') {
    ipImage = upstreamImage.trim()
  } else if (upstreamImage && typeof upstreamImage === 'object') {
    const obj = upstreamImage as { path?: string; url?: string }
    ipImage = (obj.path || obj.url || '').trim()
  }
  if (!ipImage) ipImage = String(config.ip_image ?? '').trim()
  if (!ipImage) throw new Error('请提供 IP 形象参考图（拖入图片节点或填路径）')

  const need = String(input.need ?? config.need ?? '').trim()
  if (!need) throw new Error('请提供风格需求（need）')

  const skillId = (config.skillId as string) ?? 'omi-asset'
  const skill = await getSkillContent(skillId)
  const promptBody = skill?.content
    ? skill.content.replace(/\{\{\s*need\s*\}\}/g, need)
    : `生成「全景式社交媒体视觉资产看板」，风格：${need}`

  const result = await blImageEdit({
    prompt: promptBody,
    images: [ipImage],
    size: (config.size as string) ?? '16:9',
    count: 1,
    model: (config.model as string) ?? 'qwen-image-2.0',
    watermark: (config.watermark as boolean) ?? false,
    outPrefix: `omi_asset_${Date.now()}`,
  })

  const out: AssetGenOutput = {
    asset: { url: result.urls[0]!, prompt: promptBody.slice(0, 200) },
    generatedAt: new Date().toISOString(),
  }
  return out as unknown as Record<string, unknown>
}
