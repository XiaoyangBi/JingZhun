'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { VisualQcFinding, VisualQcReport, VisualQcTask } from '@jingzhun/types'
import { AlertTriangle, Loader2, Radar, Sparkles } from 'lucide-react'
import { clearWizardDraft, patchWizardDraft, readWizardDraft, type VisualQcWizardDraft } from '@/lib/visual-qc-session'
import { Panel, WizardShell } from './wizard-ui'

let inFlightAnalyzeKey: string | null = null
let inFlightAnalyzePromise: Promise<VisualQcTask> | null = null

async function readJsonSafely(res: Response) {
  const text = await res.text()
  if (!text.trim()) return null

  try {
    return JSON.parse(text) as Record<string, unknown>
  } catch {
    return null
  }
}

function normalizeReport(report: VisualQcReport): VisualQcReport {
  const legacyReport = report as VisualQcReport & {
    issues?: Array<{
      summary?: string
      severity?: 'low' | 'medium' | 'high'
      evidence?: string[]
      suggestion?: string
    }>
  }

  const topFindings: VisualQcFinding[] =
    Array.isArray(report.topFindings) && report.topFindings.length > 0
      ? report.topFindings.map((item) => ({
          ...item,
          evidence: Array.isArray(item.evidence) ? item.evidence : [],
        }))
      : Array.isArray(legacyReport.issues)
        ? legacyReport.issues.slice(0, 3).map((issue) => ({
            title: issue.summary || '需要继续优化的画面问题',
            severity: issue.severity || 'medium',
            evidence: Array.isArray(issue.evidence) ? issue.evidence : [],
            whyItMatters: issue.summary || '当前画面还没有把最关键的转化理由讲透。',
            action: issue.suggestion || '建议继续优化画面主次、卖点和信息层级。',
          }))
        : []

  return {
    ...report,
    visualObservation:
      typeof report.visualObservation === 'string' && report.visualObservation.trim()
        ? report.visualObservation
        : report.summary,
    strongestAssetSignal:
      typeof report.strongestAssetSignal === 'string' && report.strongestAssetSignal.trim()
        ? report.strongestAssetSignal
        : report.remakeStrategy?.headlineDirection || report.summary,
    topFindings,
    quickWins: Array.isArray(report.quickWins)
      ? report.quickWins
      : topFindings.slice(0, 2).map((item) => item.action),
    remakeStrategy: {
      ...report.remakeStrategy,
      firstScreenPlan: Array.isArray(report.remakeStrategy?.firstScreenPlan)
        ? report.remakeStrategy.firstScreenPlan
        : topFindings.slice(0, 3).map((item) => item.action),
      subtitlePlan: Array.isArray(report.remakeStrategy?.subtitlePlan)
        ? report.remakeStrategy.subtitlePlan
        : ['每屏只保留关键信息。'],
      shotPlan: Array.isArray(report.remakeStrategy?.shotPlan) ? report.remakeStrategy.shotPlan : [],
      copyFocus: Array.isArray(report.remakeStrategy?.copyFocus)
        ? report.remakeStrategy.copyFocus
        : [
            report.remakeStrategy?.headlineDirection || report.summary,
            ...(Array.isArray(report.remakeStrategy?.firstScreenPlan)
              ? report.remakeStrategy.firstScreenPlan.slice(0, 2)
              : []),
          ],
    },
  }
}

function normalizeTask(task: VisualQcTask): VisualQcTask {
  return task.report ? { ...task, report: normalizeReport(task.report) } : task
}

function buildAnalyzeRequestKey(draft: VisualQcWizardDraft) {
  return JSON.stringify({
    title: draft.title,
    category: draft.category,
    highlights: draft.highlights,
    audience: draft.audience,
    platform: draft.platform,
    priceBand: draft.priceBand,
    notes: draft.notes,
    asset: draft.asset,
    coverAsset: draft.coverAsset,
  })
}

async function requestAnalyzeTask(draft: VisualQcWizardDraft): Promise<VisualQcTask> {
  const res = await fetch('/api/visual-qc/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: draft.title,
      category: draft.category,
      highlights: draft.highlights,
      audience: draft.audience,
      platform: draft.platform,
      priceBand: draft.priceBand,
      notes: draft.notes,
      asset: draft.asset,
      coverAsset: draft.coverAsset,
    }),
  })

  const json = await readJsonSafely(res)
  if (!res.ok) {
    const message =
      typeof json?.error === 'string'
        ? json.error
        : `视觉质检失败（HTTP ${res.status}${res.statusText ? ` ${res.statusText}` : ''}）`
    throw new Error(message)
  }
  if (!json?.task) {
    throw new Error('视觉质检接口返回为空')
  }

  return json.task as VisualQcTask
}

function getOrCreateAnalyzeRequest(draft: VisualQcWizardDraft) {
  const requestKey = buildAnalyzeRequestKey(draft)
  if (inFlightAnalyzePromise && inFlightAnalyzeKey === requestKey) {
    return inFlightAnalyzePromise
  }

  inFlightAnalyzeKey = requestKey
  inFlightAnalyzePromise = requestAnalyzeTask(draft).finally(() => {
    if (inFlightAnalyzeKey === requestKey) {
      inFlightAnalyzeKey = null
      inFlightAnalyzePromise = null
    }
  })
  return inFlightAnalyzePromise
}

export function StepAnalyzePage() {
  const router = useRouter()
  const [task, setTask] = useState<VisualQcTask | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const findings = Array.isArray(task?.report?.topFindings) ? task.report.topFindings : []
  const quickWins = Array.isArray(task?.report?.quickWins) ? task.report.quickWins : []
  const firstScreenPlan = Array.isArray(task?.report?.remakeStrategy?.firstScreenPlan)
    ? task.report.remakeStrategy.firstScreenPlan
    : []
  const copyFocus = Array.isArray(task?.report?.remakeStrategy?.copyFocus)
    ? task.report.remakeStrategy.copyFocus
    : []

  useEffect(() => {
    let cancelled = false
    const draft = readWizardDraft()
    if (!draft.asset) {
      router.replace('/single')
      return
    }

    if (draft.task?.report) {
      const normalizedTask = normalizeTask(draft.task)
      patchWizardDraft({ task: normalizedTask })
      setTask(normalizedTask)
      setLoading(false)
      return
    }

    getOrCreateAnalyzeRequest(draft)
      .then((nextTask) => {
        if (cancelled) return
        const normalizedTask = normalizeTask(nextTask)
        patchWizardDraft({ task: normalizedTask })
        setTask(normalizedTask)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : '视觉质检失败')
      })
      .finally(() => {
        if (cancelled) return
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [router])

  return (
    <WizardShell currentStep={2} title="步骤 2：视觉质检" description="根据当前素材给出诊断与改稿方向。">
      {loading ? (
        <Panel className="flex min-h-[360px] items-center justify-center gap-3 text-slate-300">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
          质检中
        </Panel>
      ) : error ? (
        <Panel className="flex items-center gap-3 text-rose-100">
          <AlertTriangle className="h-5 w-5 text-rose-300" />
          {error}
        </Panel>
      ) : task?.report ? (
        <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="space-y-5">
            <Panel className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Radar className="h-4 w-4 text-cyan-300" />
                诊断结果
              </div>
              <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-slate-400">综合分</div>
                <div className="mt-2 text-5xl font-semibold text-white">{task.report.overallScore}</div>
                <div className="mt-3 text-sm text-slate-300">{task.report.summary}</div>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-slate-400">建议动作</div>
                <div className="mt-2 text-lg font-medium text-white">{task.report.decision}</div>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                <div className="text-xs text-slate-400">值得保留</div>
                <div className="mt-2 text-base text-white">{task.report.strongestAssetSignal}</div>
              </div>

              <div className="flex gap-3">
                <Link
                  href="/single"
                  className="rounded-full border border-white/10 px-4 py-3 text-sm text-slate-200 transition hover:border-white/20 hover:text-white"
                >
                  上一步
                </Link>
                <button
                  type="button"
                  onClick={() => router.push('/single/remake')}
                  className="rounded-full bg-cyan-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200"
                >
                  下一步
                </button>
              </div>
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel className="space-y-4">
              <div className="text-sm font-medium text-white">视觉观察</div>
              <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4 text-sm leading-7 text-slate-300">
                {task.report.visualObservation}
              </div>
            </Panel>

            <Panel className="space-y-4">
              <div className="text-sm font-medium text-white">关键发现</div>
              <div className="grid gap-3">
                {findings.map((finding, index) => (
                  <div key={`${finding.title}-${index}`} className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-base font-medium text-white">{finding.title}</div>
                      <div className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                        {finding.severity}
                      </div>
                    </div>
                    <div className="mt-3 text-sm text-slate-200">{finding.whyItMatters}</div>
                    <div className="mt-3 space-y-2 text-sm text-slate-300">
                      {(Array.isArray(finding.evidence) ? finding.evidence : []).map((item) => (
                        <div key={item}>- {item}</div>
                      ))}
                    </div>
                    <div className="mt-3 text-sm text-cyan-100">{finding.action}</div>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                立刻能改
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
                <div className="space-y-2">
                  {quickWins.map((item) => (
                    <div key={item}>- {item}</div>
                  ))}
                </div>
              </div>
            </Panel>

            <Panel className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                步骤 3 续接方向
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300">
                <div className="text-white">{task.report.remakeStrategy.headlineDirection}</div>
                <div className="mt-4 space-y-2">
                  {firstScreenPlan.map((item) => (
                    <div key={item}>- {item}</div>
                  ))}
                </div>
                <div className="mt-4 space-y-2 text-slate-400">
                  {copyFocus.map((item) => (
                    <div key={item}>保留重点：{item}</div>
                  ))}
                </div>
                <div className="mt-4 text-cyan-100">{task.report.remakeStrategy.platformTone}</div>
              </div>
            </Panel>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  clearWizardDraft()
                  router.push('/single')
                }}
                className="text-sm text-slate-400 transition hover:text-white"
              >
                重新开始
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </WizardShell>
  )
}
