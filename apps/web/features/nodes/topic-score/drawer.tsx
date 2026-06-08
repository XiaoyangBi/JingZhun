/**
 * TopicScore 详情抽屉
 *  - 维度选择（4 个 chips）
 *  - 评分模型 + topK
 *  - 输入预览（上游 topics 数量 + persona）
 *  - 产物：每条选题一张评分卡（4 维度横条 + 总分 + 评语）
 */
'use client'

import type { ChangeEvent } from 'react'
import { BarChart3, Trophy, Sparkles } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { ScoreDimensionKey, ScoredTopic, TopicScoreOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

const DIMENSIONS: { key: ScoreDimensionKey; label: string; description: string; color: string }[] = [
  { key: 'viral', label: '爆款潜力', description: '基于热度/痛点匹配', color: '#f97316' },
  { key: 'tone', label: '调性匹配', description: '与品牌人格契合度', color: '#8b5cf6' },
  { key: 'difficulty', label: '生产难度', description: '低分=容易，高分=越简单越优', color: '#0ea5e9' },
  { key: 'differentiation', label: '差异化', description: '与已有内容的区隔度', color: '#10b981' },
]

const MODEL_OPTIONS = ['qwen3.7-max', 'qwen-max', 'qwq-plus'] as const

export function Drawer({ node }: Props) {
  const { updateNodeConfig } = useStudio()
  const config = node.data.config as {
    model?: string
    dimensions?: ScoreDimensionKey[]
    topK?: number
  }
  const output = node.data.output as TopicScoreOutput | undefined
  const enabled = new Set<ScoreDimensionKey>(
    (config.dimensions as ScoreDimensionKey[]) ?? DIMENSIONS.map((d) => d.key),
  )

  const toggleDim = (key: ScoreDimensionKey) => {
    const next = new Set(enabled)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    if (next.size === 0) return
    updateNodeConfig(node.id, { dimensions: Array.from(next) })
  }

  return (
    <div className="space-y-5 text-sm">
      {/* 简介 */}
      <div className="rounded-lg border border-violet-100 bg-violet-50/50 p-3">
        <div className="flex items-center gap-2 text-violet-700">
          <BarChart3 className="h-4 w-4" />
          <span className="text-xs font-semibold">选题评分</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          调用 <code className="rounded bg-violet-100 px-1 font-mono">bl text chat</code>{' '}
          让 LLM 对每条选题做多维度打分并排序，挑出最值得做的那条。
        </p>
      </div>

      {/* 评分维度 */}
      <Section title="评分维度">
        <div className="grid grid-cols-2 gap-1.5">
          {DIMENSIONS.map((d) => {
            const on = enabled.has(d.key)
            return (
              <button
                key={d.key}
                onClick={() => toggleDim(d.key)}
                className={cn(
                  'rounded border px-2 py-1.5 text-left transition',
                  on
                    ? 'border-violet-400 bg-violet-50'
                    : 'border-stone-200 bg-white hover:border-violet-300',
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ background: on ? d.color : '#d6d3d1' }}
                  />
                  <span
                    className={cn(
                      'text-[11px] font-medium',
                      on ? 'text-stone-800' : 'text-stone-400',
                    )}
                  >
                    {d.label}
                  </span>
                </div>
                <div className="mt-0.5 line-clamp-1 text-[9px] text-stone-500">{d.description}</div>
              </button>
            )
          })}
        </div>
      </Section>

      {/* 评分模型 */}
      <Section title="评分模型">
        <div className="flex gap-1">
          {MODEL_OPTIONS.map((m) => (
            <button
              key={m}
              onClick={() => updateNodeConfig(node.id, { model: m })}
              className={cn(
                'flex-1 rounded border px-2 py-1 font-mono text-[10px] transition',
                (config.model ?? 'qwen3.7-max') === m
                  ? 'border-violet-400 bg-violet-50 text-violet-700'
                  : 'border-stone-200 text-stone-600 hover:bg-stone-50',
              )}
            >
              {m}
            </button>
          ))}
        </div>
      </Section>

      {/* TopK */}
      <Section
        title="返回 Top K"
        right={
          <span className="text-xs font-mono tabular-nums text-violet-600">
            {config.topK ?? 3}
          </span>
        }
      >
        <input
          type="range"
          min={1}
          max={5}
          value={config.topK ?? 3}
          onChange={(e: ChangeEvent<HTMLInputElement>) =>
            updateNodeConfig(node.id, { topK: Number(e.target.value) })
          }
          className="w-full accent-violet-500"
        />
        <div className="flex justify-between text-[9px] text-stone-400">
          <span>1</span>
          <span>5</span>
        </div>
      </Section>

      {/* 输入预览 */}
      <Section title="输入">
        <InputPreview nodeId={node.id} />
      </Section>

      {/* 产物 */}
      <Section
        title={`产物 ${output?.ranked?.length ? `· Top ${output.ranked.length}` : ''}`}
        right={
          output?.scoredAt && (
            <span className="text-[10px] text-stone-400">
              {new Date(output.scoredAt).toLocaleTimeString('zh-CN')}
            </span>
          )
        }
      >
        {output?.ranked?.length ? (
          <div className="space-y-2">
            {output.ranked.map((t, i) => (
              <ScoreCard key={i} rank={i + 1} topic={t} />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </Section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function ScoreCard({ rank, topic }: { rank: number; topic: ScoredTopic }) {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-1">
            {rank === 1 ? (
              <Trophy className="h-3 w-3 text-amber-500" />
            ) : (
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-stone-100 text-[9px] font-bold text-stone-500">
                {rank}
              </span>
            )}
            <span className="text-xs font-semibold leading-snug text-stone-800">
              {topic.title}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-base font-bold tabular-nums text-violet-600">
            {topic.totalScore}
          </div>
          <div className="text-[8px] text-stone-400">总分</div>
        </div>
      </div>

      {/* 4 维度横条 */}
      <div className="mt-2 space-y-1">
        {DIMENSIONS.map((d) => {
          const score = topic.dimensions[d.key] ?? 0
          return (
            <div key={d.key} className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-[10px] text-stone-500">{d.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${score}%`, background: d.color }}
                />
              </div>
              <span className="w-6 text-right text-[10px] font-mono tabular-nums text-stone-600">
                {score}
              </span>
            </div>
          )
        })}
      </div>

      {topic.reason && (
        <div className="mt-2 flex gap-1 rounded bg-violet-50 px-2 py-1">
          <Sparkles className="h-3 w-3 shrink-0 text-violet-500" />
          <span className="text-[10px] leading-relaxed text-violet-800">{topic.reason}</span>
        </div>
      )}
    </div>
  )
}

function InputPreview({ nodeId }: { nodeId: string }) {
  const { nodes, edges } = useStudio()
  const incoming = edges.filter((e) => e.target === nodeId)
  if (incoming.length === 0) {
    return <div className="text-[11px] text-stone-400">尚未连接上游节点</div>
  }

  return (
    <div className="space-y-1.5">
      {incoming.map((edge) => {
        const source = nodes.find((n) => n.id === edge.source)
        if (!source) return null
        const portName = edge.targetHandle ?? edge.sourceHandle ?? ''
        const out = source.data.output as Record<string, unknown> | undefined
        const value = out?.[portName]
        return (
          <div
            key={edge.id}
            className={cn(
              'rounded border px-2.5 py-1.5',
              value !== undefined
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-stone-200 bg-stone-50',
            )}
          >
            <div className="text-[10px] text-stone-500">
              {portName} ← {source.data.kind}
              {value !== undefined ? (
                <span className="ml-1.5 text-emerald-600">已运行</span>
              ) : (
                <span className="ml-1.5 text-stone-400">未运行</span>
              )}
            </div>
            <div className="mt-0.5 text-xs font-medium text-stone-700">
              {summarizeValue(portName, value)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function summarizeValue(port: string, value: unknown): string {
  if (value === undefined || value === null) return '（待上游产出）'
  if (port === 'topics' && Array.isArray(value)) {
    return `${value.length} 条候选选题，将进入评分`
  }
  if (port === 'persona' && typeof value === 'object') {
    const v = value as { tone?: string; persona?: string }
    return [v.tone, v.persona].filter(Boolean).join(' · ') || '品牌调性'
  }
  return typeof value === 'string' ? value.slice(0, 80) : '复杂结构'
}

function EmptyState() {
  return (
    <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-4 text-center">
      <BarChart3 className="mx-auto h-5 w-5 text-stone-300" />
      <div className="mt-1.5 text-[11px] text-stone-500">尚未运行</div>
      <div className="mt-0.5 text-[10px] text-stone-400">点击顶栏「运行」开始评分</div>
    </div>
  )
}

function Section({
  title,
  right,
  children,
}: {
  title: string
  right?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
          {title}
        </span>
        {right}
      </div>
      {children}
    </div>
  )
}
