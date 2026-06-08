/**
 * 通用兜底节点 UI
 * 还没做专属化的节点（BrandContext/XHSNineGrid/LocalSave）用这个
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import { CheckCircle2, Circle, Loader2, AlertCircle, Lock, Eye, Box } from 'lucide-react'
import type { NodeData, NodeStatus } from '@maidan/types'
import { getDefinition } from './registry'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-stone-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

export function GenericCanvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const def = getDefinition(data.kind)

  return (
    <div
      className={cn('maidan-node group', props.selected && 'ring-2 ring-stone-400 ring-offset-2')}
      data-status={data.status}
      style={{ width: 200 }}
    >
      {def.inputs.map((port, i) => (
        <Handle
          key={`in-${port.name}`}
          id={port.name}
          type="target"
          position={Position.Left}
          style={{ top: 16 + i * 18, background: '#94a3b8', width: 10, height: 10, border: '2px solid white' }}
        />
      ))}

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-stone-100">
            <Box className="h-3.5 w-3.5 text-stone-600" />
          </div>
          <span className="text-xs font-semibold text-stone-700">{def.label}</span>
        </div>
        {STATUS_ICON[data.status as NodeStatus]}
      </div>

      <div className="mt-1.5 line-clamp-2 text-[10px] text-stone-500">{def.description}</div>

      {def.outputs.map((port, i) => (
        <Handle
          key={`out-${port.name}`}
          id={port.name}
          type="source"
          position={Position.Right}
          style={{ top: 16 + i * 18, background: '#94a3b8', width: 10, height: 10, border: '2px solid white' }}
        />
      ))}
    </div>
  )
}
