/**
 * TopicSelect 详情抽屉
 *  - 策略选择（人工 / 自动 Top1）
 *  - 列出上游 ranked，点击单选
 *  - 点击「确认选定」按钮 → 写 output 触发下游
 */
'use client'

import { Hand, Trophy, Zap, Check } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { ScoredTopic, TopicScoreOutput, TopicSelectOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

export function Drawer({ node }: Props) {
  const { updateNodeConfig, updateNodeStatus, nodes, edges } = useStudio()
  const config = node.data.config as { strategy?: 'pick_one' | 'auto_top1'; selectedIndex?: number }
  const output = node.data.output as TopicSelectOutput | undefined

  // 找上游 TopicScore 的产物
  const incoming = edges.find((e) => e.target === node.id)
  const upstream = incoming ? nodes.find((n) => n.id === incoming.source) : undefined
  const upstreamOutput = upstream?.data.output as TopicScoreOutput | undefined
  const ranked = upstreamOutput?.ranked ?? []

  const strategy = config.strategy ?? 'pick_one'
  const selectedIdx = config.selectedIndex ?? -1

  const confirmSelection = (idx: number) => {
    const topic = ranked[idx]
    if (!topic) return
    const out: TopicSelectOutput = {
      selected: topic,
      pickedAt: new Date().toISOString(),
    }
    updateNodeConfig(node.id, { selectedIndex: idx })
    updateNodeStatus(node.id, 'done', out as unknown as Record<string, unknown>)
  }

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-amber-100 bg-amber-50/50 p-3">
        <div className="flex items-center gap-2 text-amber-700">
          <Hand className="h-4 w-4" />
          <span className="text-xs font-semibold">选题筛选 · 关卡节点</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          工作流暂停在这里等你拍板。可以人工选 1 条，也可以让流程自动取 Top 1 直接进下游。
        </p>
      </div>

      <Section title="策略">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => updateNodeConfig(node.id, { strategy: 'pick_one' })}
            className={cn(
              'rounded border px-2 py-1.5 text-left transition',
              strategy === 'pick_one'
                ? 'border-amber-400 bg-amber-50'
                : 'border-stone-200 hover:bg-stone-50',
            )}
          >
            <div className="flex items-center gap-1">
              <Hand className="h-3 w-3 text-amber-600" />
              <span className="text-[11px] font-medium text-stone-800">人工筛选</span>
            </div>
            <div className="text-[9px] text-stone-500">推荐：质量最高</div>
          </button>
          <button
            onClick={() => updateNodeConfig(node.id, { strategy: 'auto_top1' })}
            className={cn(
              'rounded border px-2 py-1.5 text-left transition',
              strategy === 'auto_top1'
                ? 'border-amber-400 bg-amber-50'
                : 'border-stone-200 hover:bg-stone-50',
            )}
          >
            <div className="flex items-center gap-1">
              <Zap className="h-3 w-3 text-amber-600" />
              <span className="text-[11px] font-medium text-stone-800">自动 Top 1</span>
            </div>
            <div className="text-[9px] text-stone-500">无人值守批量跑</div>
          </button>
        </div>
      </Section>

      <Section title={`候选选题 ${ranked.length ? `· ${ranked.length} 条` : ''}`}>
        {ranked.length > 0 ? (
          <div className="space-y-1.5">
            {ranked.map((t, i) => (
              <CandidateRow
                key={i}
                rank={i + 1}
                topic={t}
                selected={selectedIdx === i}
                onSelect={() => confirmSelection(i)}
              />
            ))}
          </div>
        ) : (
          <Empty hint="先运行上游 TopicScore 节点产出排名后选题" />
        )}
      </Section>

      {output?.selected && (
        <Section title="已选定">
          <div className="rounded-md border-2 border-amber-300 bg-amber-50 p-2.5">
            <div className="flex items-center gap-1">
              <Check className="h-3 w-3 text-amber-600" />
              <span className="text-[10px] font-semibold uppercase text-amber-700">通过</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-stone-800">
              {output.selected.title}
            </div>
            {output.selected.reason && (
              <div className="mt-1 text-[10px] italic text-stone-600">"{output.selected.reason}"</div>
            )}
            <div className="mt-1 text-[10px] tabular-nums text-amber-700">
              总分 {output.selected.totalScore}
            </div>
          </div>
        </Section>
      )}
    </div>
  )
}

function CandidateRow({
  rank,
  topic,
  selected,
  onSelect,
}: {
  rank: number
  topic: ScoredTopic
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        'flex w-full items-start gap-2 rounded-md border p-2 text-left transition',
        selected
          ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-200'
          : 'border-stone-200 bg-white hover:border-amber-300 hover:bg-amber-50/50',
      )}
    >
      <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-700">
        {rank === 1 ? <Trophy className="h-3 w-3 text-amber-600" /> : rank}
      </div>
      <div className="flex-1 min-w-0">
        <div className="line-clamp-1 text-[11px] font-semibold text-stone-800">{topic.title}</div>
        {topic.reason && (
          <div className="mt-0.5 line-clamp-1 text-[10px] text-stone-500">{topic.reason}</div>
        )}
      </div>
      <div className="text-right">
        <div className="text-xs font-bold tabular-nums text-amber-700">{topic.totalScore}</div>
      </div>
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
        {title}
      </div>
      {children}
    </div>
  )
}

function Empty({ hint }: { hint: string }) {
  return (
    <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-4 text-center">
      <div className="text-[11px] text-stone-500">无候选数据</div>
      <div className="mt-0.5 text-[10px] text-stone-400">{hint}</div>
    </div>
  )
}
