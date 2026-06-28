import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { VisualQcAsset, VisualQcPlatformType } from '@jingzhun/types'
import { listSavedVisualQcExamples, saveVisualQcExample } from '@/lib/server/visual-qc/example-repository'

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
  title: z.string().min(2, '请先补全商品标题'),
  category: z.string().min(1, '请先补全商品类目'),
  highlights: z.array(z.string().min(1)).min(1, '请至少保留一个卖点'),
  audience: z.string().optional(),
  platform: z.enum(['taobao', 'tmall', 'jd', 'douyin', 'xiaohongshu', 'pdd']),
  priceBand: z.string().optional(),
  notes: z.string().optional(),
  imageHint: z.string().optional(),
  asset: assetSchema,
})

export async function GET() {
  try {
    const examples = await listSavedVisualQcExamples()
    return NextResponse.json({ examples })
  } catch (error) {
    const message = error instanceof Error ? error.message : '读取案例失败'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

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

    const example = await saveVisualQcExample({
      ...parsed.data,
      asset: parsed.data.asset as VisualQcAsset,
      platform: parsed.data.platform as VisualQcPlatformType,
    })

    return NextResponse.json({ example })
  } catch (error) {
    const message = error instanceof Error ? error.message : '保存案例失败'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
