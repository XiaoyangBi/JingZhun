import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import type { VisualQcInput, VisualQcTask } from '@jingzhun/types'
import { analyzeVisualQc } from '@/lib/server/visual-qc/service'
import { createVisualQcTask, saveTaskAnalysis } from '@/lib/server/visual-qc/repository'
import { getVisualQcUserId } from '@/lib/server/visual-qc/auth'
import { createTaskId, nowIso } from '@/lib/server/visual-qc/utils'

export const runtime = 'nodejs'
export const maxDuration = 120

function reportDebug(hypothesisId: string, location: string, msg: string, data?: Record<string, unknown>) {
  // #region debug-point C:server-analyze-report
  fetch('http://127.0.0.1:7777/event', {
    method: 'POST',
    body: JSON.stringify({
      sessionId: 'visual-qc-fetch',
      runId: 'pre-fix',
      hypothesisId,
      location,
      msg: `[DEBUG] ${msg}`,
      data: data ?? {},
      ts: Date.now(),
    }),
  }).catch(() => {})
  // #endregion
}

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
  title: z.string().min(2, '请填写商品标题'),
  category: z.string().min(1, '请填写商品类目'),
  highlights: z.array(z.string().min(1)).min(1, '至少填写一个核心卖点'),
  audience: z.string().optional(),
  platform: z.enum(['taobao', 'tmall', 'jd', 'douyin', 'xiaohongshu', 'pdd']),
  priceBand: z.string().optional(),
  notes: z.string().optional(),
  asset: assetSchema,
  coverAsset: assetSchema.optional(),
})

export async function POST(req: NextRequest) {
  try {
    // #region debug-point C:analyze-enter
    reportDebug('C', 'analyze/route.ts:POST', 'analyze route entered')
    // #endregion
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

    const input = parsed.data as VisualQcInput
    // #region debug-point C:analyze-validated
    reportDebug('C', 'analyze/route.ts:POST', 'analyze payload validated', {
      title: input.title,
      platform: input.platform,
      assetType: input.asset.type,
      assetUrl: input.asset.url,
    })
    // #endregion
    const userId = await getVisualQcUserId()
    const now = nowIso()
    const task: VisualQcTask = {
      id: createTaskId(),
      userId,
      input,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
    }

    // #region debug-point C:analyze-task-create
    reportDebug('C', 'analyze/route.ts:POST', 'creating task record', { taskId: task.id, userId })
    // #endregion
    await createVisualQcTask(task)
    // #region debug-point C:analyze-service-start
    reportDebug('C', 'analyze/route.ts:POST', 'start analyzeVisualQc service', { taskId: task.id })
    // #endregion
    const report = await analyzeVisualQc(input)
    // #region debug-point C:analyze-service-done
    reportDebug('C', 'analyze/route.ts:POST', 'analyzeVisualQc service done', {
      taskId: task.id,
      overallScore: report.overallScore,
      decision: report.decision,
    })
    // #endregion
    const saved = await saveTaskAnalysis(task.id, userId, report)

    return NextResponse.json({
      task: saved ?? { ...task, report, status: 'analyzed' },
      report,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : '视觉质检失败'
    reportDebug('C', 'analyze/route.ts:POST', 'analyze route failed', { error: message })
    return NextResponse.json({ error: message || '视觉质检失败' }, { status: 500 })
  }
}
