import { NextRequest, NextResponse } from 'next/server'
import { getVisualQcTask, listVisualQcTasks } from '@/lib/server/visual-qc/repository'
import { getVisualQcUserId } from '@/lib/server/visual-qc/auth'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const userId = await getVisualQcUserId()
  const taskId = req.nextUrl.searchParams.get('id')

  if (taskId) {
    const task = await getVisualQcTask(taskId, userId)
    if (!task) {
      return NextResponse.json({ error: '任务不存在' }, { status: 404 })
    }
    return NextResponse.json({ task })
  }

  const tasks = await listVisualQcTasks(userId)
  return NextResponse.json({ tasks })
}
