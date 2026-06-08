/**
 * TopicSelect 节点：人工筛选（关卡节点）
 * 视觉：琥珀色 Hand 图标，未选 = awaiting_review，已选 = done
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  Hand,
  CheckCircle2,
  Loader2,
  Circle,
  AlertCircle,
  Lock,
  Eye,
  Trophy,
} from 'lucide-react'
import type { NodeData, NodeStatus, TopicSelectOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 animate-pulse text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { strategy?: string; selectedIndex?: number }
  const output = data.output as TopicSelectOutput | undefined
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--select group',
        props.selected && 'ring-2 ring-amber-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 220 }}
    >
      <Handle
        id="ranked"
        type="target"
        position={Position.Left}
        style={{ top: 24, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100">
            <Hand className="h-3.5 w-3.5 text-amber-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">选题筛选</div>
            <div className="text-[10px] text-stone-400">
              {config.strategy === 'auto_top1' ? '自动取 Top 1' : '人工筛选'}
            </div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      {output?.selected ? (
        <div className="mt-2.5 rounded bg-amber-50/60 p-2">
          <div className="flex items-center gap-1">
            <Trophy className="h-3 w-3 text-amber-500" />
            <span className="text-[10px] font-medium text-amber-700">已选定</span>
          </div>
          <div className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-tight text-stone-800">
            {output.selected.title}
          </div>
          <div className="mt-1 text-[10px] tabular-nums text-amber-600">
            总分 {output.selected.totalScore}
          </div>
        </div>
      ) : status === 'awaiting_review' ? (
        <div className="mt-2.5 rounded border border-dashed border-amber-300 bg-amber-50 p-2 text-center">
          <Eye className="mx-auto h-4 w-4 text-amber-500" />
          <div className="mt-1 text-[10px] font-medium text-amber-700">点击我去筛选</div>
        </div>
      ) : (
        <div className="mt-2.5 text-[10px] text-stone-400">等待上游评分结果…</div>
      )}

      <Handle
        id="selected"
        type="source"
        position={Position.Right}
        style={{ top: 24, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
