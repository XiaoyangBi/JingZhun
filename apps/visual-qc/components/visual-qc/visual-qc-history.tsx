'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { VisualQcTask } from '@jingzhun/types'
import { CalendarClock, ChevronRight, History, Layers3 } from 'lucide-react'

function statusLabel(status: VisualQcTask['status']) {
  if (status === 'remade') return '已改稿'
  if (status === 'analyzed') return '已质检'
  if (status === 'error') return '失败'
  return '草稿'
}

export function VisualQcHistory() {
  const [tasks, setTasks] = useState<VisualQcTask[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch('/api/visual-qc/tasks')
      .then(async (res) => {
        const json = await res.json()
        if (!res.ok) throw new Error(json.error ?? '加载历史失败')
        if (!cancelled) setTasks(json.tasks ?? [])
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : '加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="min-h-screen bg-[#08111f] px-6 py-6 text-white">
      <div className="mx-auto max-w-[1280px]">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[32px] border border-white/10 bg-white/5 px-6 py-5 backdrop-blur">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-200/70">Batch Ops</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">批量运营</h1>
            <p className="mt-2 text-sm text-slate-300">保留每一次质检与改稿结果，方便继续生成和复盘。</p>
          </div>
          <div className="flex gap-3">
            <Link href="/" className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-300 transition hover:border-cyan-300/35 hover:text-white">
              首页
            </Link>
            <Link href="/single" className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200">
              新建任务
            </Link>
          </div>
        </header>

        {error ? (
          <div className="rounded-[28px] border border-rose-400/20 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">{error}</div>
        ) : tasks.length === 0 ? (
          <div className="rounded-[28px] border border-dashed border-white/10 bg-white/5 px-5 py-14 text-center text-sm text-slate-400">
            还没有历史记录，先去上传一张主图或短视频试试。
          </div>
        ) : (
          <div className="grid gap-4">
            {tasks.map((task) => (
              <article key={task.id} className="rounded-[28px] border border-white/10 bg-white/5 p-5 backdrop-blur">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-cyan-200/70">
                      <History className="h-4 w-4" />
                      {task.input.asset.type === 'video' ? '短视频任务' : '主图任务'}
                    </div>
                    <h2 className="mt-3 text-xl font-semibold">{task.input.title}</h2>
                    <p className="mt-2 text-sm text-slate-300">{task.report?.summary ?? '等待视觉质检结果生成。'}</p>
                  </div>
                  <div className="rounded-full border border-white/10 px-4 py-2 text-sm text-cyan-100">{statusLabel(task.status)}</div>
                </div>

                <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_0.9fr_0.9fr]">
                  <div className="rounded-[22px] border border-white/8 bg-slate-950/30 p-4">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-slate-400">
                      <Layers3 className="h-4 w-4" />
                      基础信息
                    </div>
                    <div className="mt-3 space-y-2 text-sm text-slate-200">
                      <div>平台：{task.input.platform}</div>
                      <div>类目：{task.input.category}</div>
                      <div>综合分：{task.report?.overallScore ?? '--'}</div>
                      <div>卖点：{task.input.highlights.join(' / ')}</div>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-white/8 bg-slate-950/30 p-4">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-slate-400">
                      <CalendarClock className="h-4 w-4" />
                      时间
                    </div>
                    <div className="mt-3 space-y-2 text-sm text-slate-200">
                      <div>创建：{new Date(task.createdAt).toLocaleString()}</div>
                      <div>更新：{new Date(task.updatedAt).toLocaleString()}</div>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-white/8 bg-slate-950/30 p-4">
                    <div className="text-xs uppercase tracking-[0.25em] text-slate-400">结果预览</div>
                    {task.result?.imageUrl || task.result?.firstFrameUrl ? (
                      <img
                        src={task.result.imageUrl || task.result.firstFrameUrl}
                        alt={`${task.input.title} 结果预览`}
                        className="mt-3 h-40 w-full rounded-[18px] object-cover"
                      />
                    ) : (
                      <div className="mt-3 flex h-40 items-center justify-center rounded-[18px] border border-dashed border-white/10 text-sm text-slate-500">
                        尚未生成可视化结果
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <Link href="/single" className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/35 hover:text-white">
                    继续生成
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                  {task.result?.imageUrl || task.result?.firstFrameUrl ? (
                    <a href={task.result.imageUrl || task.result.firstFrameUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200">
                      打开结果
                    </a>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
