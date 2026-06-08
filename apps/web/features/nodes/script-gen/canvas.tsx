/**
 * ScriptGen 节点：脚本生成
 * 视觉：粉色 FileText 图标，完成后展示标题 + 钩子 + 分镜数
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  FileText,
  CheckCircle2,
  Loader2,
  Circle,
  AlertCircle,
  Lock,
  Eye,
  Clock,
  Film,
} from 'lucide-react'
import type { NodeData, NodeStatus, ScriptGenOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-pink-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

const LENGTH_LABEL: Record<string, string> = {
  short: '短',
  medium: '中',
  long: '长',
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { length?: string; style?: string; duration?: number }
  const output = data.output as ScriptGenOutput | undefined
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--script group',
        props.selected && 'ring-2 ring-pink-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      <Handle
        id="topic"
        type="target"
        position={Position.Left}
        style={{ top: 20, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="persona"
        type="target"
        position={Position.Left}
        style={{ top: 40, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-pink-100">
            <FileText className="h-3.5 w-3.5 text-pink-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">脚本生成</div>
            <div className="text-[10px] text-stone-400">含分镜与配音稿</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      <div className="mt-2 flex items-center gap-1 text-[10px]">
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
          {LENGTH_LABEL[config.length ?? 'medium']}
        </span>
        {config.duration && (
          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
            ~{config.duration}s
          </span>
        )}
      </div>

      {(status === 'done' || status === 'awaiting_review') && output && (
        <div className="mt-2.5 space-y-1.5 rounded bg-pink-50/60 p-2">
          <div className="line-clamp-2 text-[11px] font-semibold leading-tight text-stone-800">
            {output.title}
          </div>
          {output.hook && (
            <div className="line-clamp-1 text-[10px] italic text-stone-500">"{output.hook}"</div>
          )}
          <div className="flex items-center gap-2 text-[10px] text-pink-700">
            <span className="flex items-center gap-0.5">
              <Film className="h-2.5 w-2.5" />
              {output.scenes?.length ?? 0} 分镜
            </span>
            <span className="flex items-center gap-0.5">
              <Clock className="h-2.5 w-2.5" />
              {output.totalDuration ?? 0}s
            </span>
          </div>
        </div>
      )}

      {status === 'running' && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-pink-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          编排分镜中…
        </div>
      )}

      <Handle
        id="script"
        type="source"
        position={Position.Right}
        style={{ top: 24, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
