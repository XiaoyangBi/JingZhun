import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { VisualQcAsset, VisualQcPlatformType } from '@jingzhun/types'
import { deleteVisualQcExample, updateVisualQcExample } from '@/lib/server/visual-qc/example-repository'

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
  title: z.string().min(1).optional(),
  category: z.string().min(1).optional(),
  highlights: z.array(z.string().min(1)).min(1).optional(),
  audience: z.string().optional(),
  platform: z.enum(['taobao', 'tmall', 'jd', 'douyin', 'xiaohongshu', 'pdd']).optional(),
  priceBand: z.string().optional(),
  notes: z.string().optional(),
  imageHint: z.string().optional(),
  asset: assetSchema.optional(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ exampleId: string }> },
) {
  try {
    const { exampleId } = await params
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

    const example = await updateVisualQcExample(decodeURIComponent(exampleId), {
      ...parsed.data,
      asset: parsed.data.asset as VisualQcAsset | undefined,
      platform: parsed.data.platform as VisualQcPlatformType | undefined,
    })
    if (!example) {
      return NextResponse.json({ error: '案例不存在' }, { status: 404 })
    }

    return NextResponse.json({ example })
  } catch (error) {
    const message = error instanceof Error ? error.message : '更新案例失败'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ exampleId: string }> },
) {
  try {
    const { exampleId } = await params
    const deleted = await deleteVisualQcExample(decodeURIComponent(exampleId))
    if (!deleted) {
      return NextResponse.json({ error: '案例不存在' }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : '删除案例失败'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
