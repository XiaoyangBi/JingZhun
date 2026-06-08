/**
 * Review 节点：通用人工审核暂停点
 * 视觉：紫色 ShieldCheck，4 个动作按钮（仅展示，逻辑在抽屉做）
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Circle,
  AlertCircle,
  Lock,
  Eye,
} from 'lucide-react'
import type { NodeData, NodeStatus } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 animate-pulse text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { autoPass?: boolean; notes?: string }
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--review group',
        props.selected && 'ring-2 ring-violet-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 200 }}
    >
      <Handle
        id="data"
        type="target"
        position={Position.Left}
        style={{
          top: 24,
          background: '#94a3b8',
          width: 10,
          height: 10,
          border: '2px solid white',
        }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100">
            <ShieldCheck className="h-3.5 w-3.5 text-violet-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">人工审核</div>
            <div className="text-[10px] text-stone-400">
              {config.autoPass ? '自动通过' : '需用户确认'}
            </div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      {status === 'awaiting_review' && (
        <div className="mt-2.5 rounded border border-dashed border-amber-300 bg-amber-50 p-2 text-center">
          <Eye className="mx-auto h-4 w-4 text-amber-500" />
          <div className="mt-1 text-[10px] font-medium text-amber-700">流程已暂停</div>
          <div className="text-[9px] text-amber-600">点击抽屉处理</div>
        </div>
      )}

      {status === 'done' && config.notes && (
        <div className="mt-2.5 line-clamp-2 rounded bg-violet-50/60 p-2 text-[10px] italic text-stone-600">
          "{config.notes}"
        </div>
      )}

      <Handle
        id="data"
        type="source"
        position={Position.Right}
        style={{
          top: 24,
          background: '#94a3b8',
          width: 10,
          height: 10,
          border: '2px solid white',
        }}
      />
    </div>
  )
}
