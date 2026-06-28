import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { VisualQcAsset, VisualQcPlatformType } from '@jingzhun/types'
import { parseVisualQcDraftFromAsset } from '@/lib/server/visual-qc/service'

export const runtime = 'nodejs'
export const maxDuration = 120

const assetSchema = z.object({
  type: z.enum(['image', 'video']),
  url: z.string().min(1),
  path: z.string().min(1),
  name: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.number().nonnegative(),
  width: z.number().optional(),
  height: z.number().optional(),
  duration: z.number().optional(),
})

const bodySchema = z.object({
  asset: assetSchema,
  platformHint: z.enum(['taobao', 'tmall', 'jd', 'douyin', 'xiaohongshu', 'pdd']).optional(),
})

export async function POST(req: NextRequest) {
  try {
    let body: unknown
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: '请求体必须是 JSON' }, { status: 400 })
    }

    const parsed = bodySchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? '参数错误' }, { status: 400 })
    }

    const draft = await parseVisualQcDraftFromAsset({
      asset: parsed.data.asset as VisualQcAsset,
      platformHint: parsed.data.platformHint as VisualQcPlatformType | undefined,
    })

    return NextResponse.json({ draft })
  } catch (error) {
    const message = error instanceof Error ? error.message : '商品信息解析失败'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
