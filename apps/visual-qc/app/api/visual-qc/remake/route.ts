import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getVisualQcTask, saveTaskRemake } from '@/lib/server/visual-qc/repository'
import { getVisualQcUserId } from '@/lib/server/visual-qc/auth'
import { remakeVisualQc } from '@/lib/server/visual-qc/service'

export const runtime = 'nodejs'
export const maxDuration = 240

const bodySchema = z.object({
  taskId: z.string().min(1),
})

export async function POST(req: NextRequest) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: '请求体必须是 JSON' }, { status: 400 })
  }

  const parsed = bodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: '缺少 taskId' }, { status: 400 })
  }

  const userId = await getVisualQcUserId()
  const task = await getVisualQcTask(parsed.data.taskId, userId)
  if (!task) {
    return NextResponse.json({ error: '任务不存在' }, { status: 404 })
  }
  if (!task.report) {
    return NextResponse.json({ error: '请先完成视觉质检' }, { status: 400 })
  }

  const result = await remakeVisualQc(task, task.report)
  const saved = await saveTaskRemake(task.id, userId, result)

  return NextResponse.json({
    task: saved ?? { ...task, result, status: 'remade' },
    result,
  })
}
