/**
 * TopicScore 节点：多维评分
 * 视觉：
 *  - 头部 BarChart 图标 + 标题
 *  - 状态徽章
 *  - 完成后展示 Top 1 选题 + 总分 + 4 维度小柱
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import { BarChart3, CheckCircle2, Loader2, Circle, AlertCircle, Lock, Eye, Trophy } from 'lucide-react'
import type { NodeData, NodeStatus, ScoredTopic, TopicScoreOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

const DIM_COLOR: Record<string, string> = {
  viral: '#f97316',
  tone: '#8b5cf6',
  difficulty: '#0ea5e9',
  differentiation: '#10b981',
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { model?: string; topK?: number }
  const output = data.output as TopicScoreOutput | undefined
  const top = output?.ranked?.[0]
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--topicscore group',
        props.selected && 'ring-2 ring-violet-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      {/* 输入端口：topics + persona */}
      <Handle
        id="topics"
        type="target"
        position={Position.Left}
        style={{
          top: 20,
          background: '#f97316',
          width: 10,
          height: 10,
          border: '2px solid white',
        }}
      />
      <Handle
        id="persona"
        type="target"
        position={Position.Left}
        style={{
          top: 40,
          background: '#f97316',
          width: 10,
          height: 10,
          border: '2px solid white',
        }}
      />

      {/* 头部 */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100">
            <BarChart3 className="h-3.5 w-3.5 text-violet-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">选题评分</div>
            <div className="text-[10px] text-stone-400">{config.model ?? 'qwen3.7-max'}</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      {/* 配置摘要 */}
      <div className="mt-2 flex items-center gap-1 text-[10px]">
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">4 维</span>
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
          Top {config.topK ?? 3}
        </span>
      </div>

      {/* Top1 预览 */}
      {(status === 'done' || status === 'awaiting_review') && top && (
        <div className="mt-2.5 rounded bg-violet-50/60 p-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1">
              <div className="flex items-center gap-1">
                <Trophy className="h-3 w-3 text-amber-500" />
                <span className="text-[10px] font-medium text-amber-700">Top 1</span>
              </div>
              <div className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-tight text-stone-800">
                {top.title}
              </div>
            </div>
            <div className="text-right">
              <div className="text-base font-bold tabular-nums text-violet-600">
                {top.totalScore}
              </div>
              <div className="text-[8px] text-stone-400">总分</div>
            </div>
          </div>
          {/* 4 维迷你条 */}
          <div className="mt-1.5 flex gap-1">
            {(['viral', 'tone', 'difficulty', 'differentiation'] as const).map((k) => (
              <div key={k} className="flex-1">
                <div className="h-1 overflow-hidden rounded-full bg-stone-200">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${top.dimensions[k] ?? 0}%`,
                      background: DIM_COLOR[k],
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          {output && output.ranked.length > 1 && (
            <div className="mt-1 text-[9px] text-stone-400">
              + {output.ranked.length - 1} 条已排序
            </div>
          )}
        </div>
      )}

      {status === 'running' && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-violet-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          多维评分中…
        </div>
      )}

      {/* 输出端口 */}
      <Handle
        id="ranked"
        type="source"
        position={Position.Right}
        style={{
          top: 24,
          background: '#f97316',
          width: 10,
          height: 10,
          border: '2px solid white',
        }}
      />
    </div>
  )
}
