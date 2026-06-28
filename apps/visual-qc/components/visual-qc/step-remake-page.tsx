'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { VisualQcTask } from '@jingzhun/types'
import { Clipboard, Loader2, Sparkles } from 'lucide-react'
import { patchWizardDraft, readWizardDraft, type VisualQcWizardDraft } from '@/lib/visual-qc-session'
import { Panel, WizardShell } from './wizard-ui'

type ResultTab = 'preview' | 'script' | 'subtitles' | 'storyboard'

export function StepRemakePage() {
  const router = useRouter()
  const [draft, setDraft] = useState<VisualQcWizardDraft | null>(null)
  const [task, setTask] = useState<VisualQcTask | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [resultTab, setResultTab] = useState<ResultTab>('preview')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  useEffect(() => {
    const stored = readWizardDraft()
    if (!stored.asset || !stored.task?.report) {
      router.replace('/single/analyze')
      return
    }
    setDraft(stored)
    setTask(stored.task)
  }, [router])

  async function handleRemake() {
    if (!task?.id) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/visual-qc/remake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task.id }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '自动改稿失败')
      const nextTask = json.task as VisualQcTask
      setTask(nextTask)
      patchWizardDraft({ task: nextTask })
      setResultTab(nextTask.result?.imageUrl || nextTask.result?.firstFrameUrl ? 'preview' : 'script')
    } catch (err) {
      setError(err instanceof Error ? err.message : '请求失败')
    } finally {
      setLoading(false)
    }
  }

  async function copyText(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedKey(key)
      window.setTimeout(() => setCopiedKey((current) => (current === key ? null : current)), 1500)
    } catch {
      setError('复制失败，请手动复制内容')
    }
  }

  const primaryResultUrl = task?.result?.imageUrl || task?.result?.firstFrameUrl
  const storyboard = task?.result?.storyboard ?? []

  return (
    <WizardShell
      currentStep={3}
      title="步骤 3：生成自动改稿结果"
      description="这是单素材入口的第 3 步。这一页只关注重制成品，可以预览重做主图或首屏稿，并切换查看脚本、字幕和分镜。"
    >
      {draft && task ? (
        <div className="grid gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
          <Panel className="space-y-4">
            <div className="flex items-center gap-3 text-sm text-slate-200">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              改稿输入摘要
            </div>
            <div className="overflow-hidden rounded-[24px] border border-white/10 bg-slate-950/40">
              {draft.asset?.type === 'video' ? (
                <video src={draft.asset.url} controls className="h-[260px] w-full object-cover" />
              ) : (
                <img src={draft.asset?.url} alt="原始素材预览" className="h-[260px] w-full object-contain bg-slate-950/50 p-3" />
              )}
            </div>
            <div className="space-y-2 text-sm text-slate-300">
              <div>标题：{draft.title}</div>
              <div>平台：{draft.platform}</div>
              <div>综合评分：{task.report?.overallScore ?? '-'}</div>
              <div>改稿判断：{task.report?.decision === 'rebuild' ? '建议重做' : task.report?.decision === 'optimize' ? '建议优化' : '基本可用'}</div>
              <div>保留信号：{task.report?.strongestAssetSignal ?? '-'}</div>
              <div>改稿主线：{task.report?.remakeStrategy.headlineDirection ?? '-'}</div>
            </div>
            <div className="flex gap-3">
              <Link href="/single/analyze" className="rounded-full border border-white/10 px-4 py-3 text-sm text-slate-200 transition hover:border-white/20 hover:text-white">
                返回质检页
              </Link>
              <button type="button" onClick={handleRemake} disabled={loading} className="flex-1 rounded-full bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-60">
                {loading ? <span className="inline-flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />正在生成改稿</span> : task.result ? '重新生成改稿' : '开始自动改稿'}
              </button>
            </div>
            {error ? <div className="rounded-2xl border border-rose-400/25 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">{error}</div> : null}
          </Panel>

          <Panel className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="text-sm font-medium text-white">自动改稿结果</div>
              {task.result ? (
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'preview', label: '预览' },
                    { key: 'script', label: '脚本' },
                    { key: 'subtitles', label: '字幕' },
                    { key: 'storyboard', label: '分镜' },
                  ].map((item) => (
                    <button key={item.key} type="button" onClick={() => setResultTab(item.key as ResultTab)} className={`rounded-full border px-3 py-1.5 text-xs transition ${resultTab === item.key ? 'border-cyan-300 bg-cyan-300 text-slate-950' : 'border-white/10 bg-white/4 text-slate-300 hover:border-white/25 hover:text-white'}`}>
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {task.result ? (
              <>
                {resultTab === 'preview' ? (
                  <div className="space-y-4">
                    <div className="overflow-hidden rounded-[24px] border border-white/10 bg-slate-950/40">
                      {task.result.imageUrl ? (
                        <img src={task.result.imageUrl} alt="重制主图" className="h-[460px] w-full object-contain bg-slate-950/50 p-3" />
                      ) : task.result.firstFrameUrl ? (
                        <img src={task.result.firstFrameUrl} alt="重制首屏" className="h-[460px] w-full object-contain bg-slate-950/50 p-3" />
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {primaryResultUrl ? (
                        <a href={primaryResultUrl} target="_blank" rel="noreferrer" className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200">
                          打开预览
                        </a>
                      ) : null}
                      <button type="button" onClick={() => copyText(task.result?.prompt ?? '', 'prompt')} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/35 hover:text-white">
                        <Clipboard className="h-4 w-4" />
                        {copiedKey === 'prompt' ? '已复制改稿提示' : '复制改稿提示'}
                      </button>
                    </div>
                  </div>
                ) : null}

                {resultTab === 'script' ? (
                  <div className="rounded-[24px] border border-white/8 bg-white/4 p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-400">改稿脚本</div>
                      <button type="button" onClick={() => copyText(task.result?.script ?? '', 'script')} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-300/35 hover:text-white">
                        <Clipboard className="h-3.5 w-3.5" />
                        {copiedKey === 'script' ? '已复制' : '复制脚本'}
                      </button>
                    </div>
                    <p className="mt-4 text-sm leading-7 text-slate-200">{task.result.script}</p>
                  </div>
                ) : null}

                {resultTab === 'subtitles' ? (
                  <div className="rounded-[24px] border border-white/8 bg-white/4 p-4">
                    <div className="flex items-center justify-between">
                      <div className="text-xs uppercase tracking-[0.25em] text-slate-400">字幕精简版</div>
                      <button type="button" onClick={() => copyText(task.result?.subtitleDraft.join('\n') ?? '', 'subtitles')} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-300/35 hover:text-white">
                        <Clipboard className="h-3.5 w-3.5" />
                        {copiedKey === 'subtitles' ? '已复制' : '复制字幕'}
                      </button>
                    </div>
                    <div className="mt-4 space-y-2">
                      {task.result.subtitleDraft.map((line) => <div key={line} className="rounded-2xl bg-slate-950/40 px-3 py-2 text-sm text-slate-200">{line}</div>)}
                    </div>
                  </div>
                ) : null}

                {resultTab === 'storyboard' ? (
                  <div className="space-y-3">
                    {storyboard.length > 0 ? storyboard.map((item, index) => (
                      <div key={`${item.scene}-${index}`} className="rounded-[24px] border border-white/8 bg-white/4 p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="text-sm font-semibold text-white">{item.scene}</div>
                          <div className="rounded-full border border-white/10 px-3 py-1 text-xs text-cyan-100">{item.duration}</div>
                        </div>
                        <div className="mt-3 text-sm leading-6 text-slate-300">{item.visual}</div>
                        <div className="mt-3 rounded-2xl bg-slate-950/40 px-3 py-2 text-sm text-slate-200">{item.subtitle}</div>
                      </div>
                    )) : (
                      <div className="rounded-[24px] border border-dashed border-white/10 bg-slate-950/20 px-4 py-10 text-center text-sm text-slate-500">当前结果没有分镜输出，建议先切换到脚本或字幕查看。</div>
                    )}
                  </div>
                ) : null}
              </>
            ) : (
              <div className="rounded-[24px] border border-dashed border-white/10 bg-slate-950/20 px-4 py-16 text-center text-sm text-slate-500">
                点击左侧“开始自动改稿”后，这一页只展示成品预览、脚本、字幕和分镜，不再混入上传或质检信息。
              </div>
            )}
          </Panel>
        </div>
      ) : null}
    </WizardShell>
  )
}
