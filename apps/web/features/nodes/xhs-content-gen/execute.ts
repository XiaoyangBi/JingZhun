/**
 * XHSContentGen 服务端执行器
 * 输入：contents（NotebookContentData[]） + asset 图
 * 输出：每页一张图片（concurrency 控制并行度）
 */
import { resolve } from 'node:path'
import type {
  AssetGenOutput,
  NotebookContentData,
  XHSImagesOutput,
} from '@maidan/types'
import { blImageEdit } from '@/lib/server/bl'
import { getSkillContent } from '@/features/skills/server'
import type { NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ input, config }) => {
  const contents = input.contents as NotebookContentData[] | undefined
  if (!Array.isArray(contents) || contents.length === 0) {
    throw new Error('上游未传入 contents 分镜数组（需要 NotebookDirector.contents）')
  }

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
  if (!assetUrl) throw new Error('上游未传入 asset 资产图（需要 AssetGen.asset）')
  const assetPath = toAbsImagePath(assetUrl)

  const skillId = (config.skillId as string) ?? 'omi-content'
  const skill = await getSkillContent(skillId)
  const concurrency = clamp((config.concurrency as number) ?? 2, 1, 4)
  const size = (config.size as string) ?? '3:4'
  const model = (config.model as string) ?? 'qwen-image-2.0'
  const watermark = (config.watermark as boolean) ?? false

  // 简单分批并行
  const results: { url: string; prompt: string; pageIndex: number }[] = []
  for (let i = 0; i < contents.length; i += concurrency) {
    const batch = contents.slice(i, i + concurrency)
    const batchResults = await Promise.all(
      batch.map(async (page) => {
        const promptBody = skill?.content
          ? skill.content.replace(
              /\{\{\s*content_json\s*\}\}/g,
              JSON.stringify(page, null, 2),
            )
          : `生成小红书内容页（3:4），核心论点「${page.content_layer.heading}」`

        const r = await blImageEdit({
          prompt: promptBody,
          images: [assetPath],
          size,
          count: 1,
          model,
          watermark,
          outPrefix: `omi_content_p${page.page_index}_${Date.now()}`,
        })
        return {
          url: r.urls[0]!,
          prompt: `第 ${page.page_index} 页：${page.content_layer.heading}`,
          pageIndex: page.page_index,
        }
      }),
    )
    results.push(...batchResults)
  }

  const out: XHSImagesOutput = {
    images: results.sort((a, b) => a.pageIndex - b.pageIndex),
    generatedAt: new Date().toISOString(),
  }
  return out as unknown as Record<string, unknown>
}

function toAbsImagePath(url: string): string {
  if (url.startsWith('http')) return url
  if (url.startsWith('/generated/')) {
    return resolve(process.cwd(), 'public', url.slice(1))
  }
  if (url.startsWith('/')) return url
  return resolve(process.cwd(), url)
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}
