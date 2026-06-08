'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import { Palette, CheckCircle2, Circle, Loader2, AlertCircle, Lock, Eye } from 'lucide-react'
import type { AssetGenOutput, NodeData, NodeStatus } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-yellow-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const output = data.output as AssetGenOutput | undefined
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--asset group',
        props.selected && 'ring-2 ring-yellow-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 220 }}
    >
      <Handle
        id="ip_image"
        type="target"
        position={Position.Left}
        style={{ top: 22, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="need"
        type="target"
        position={Position.Left}
        style={{ top: 42, background: '#0ea5e9', width: 10, height: 10, border: '2px solid white' }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-yellow-100">
            <Palette className="h-3.5 w-3.5 text-yellow-700" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">资产生成器 🍌</div>
            <div className="text-[10px] text-stone-400">Omi Step 1 · 16:9</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      <div className="mt-2.5 flex items-center justify-center rounded bg-stone-50 p-2">
        {output?.asset?.url ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={output.asset.url}
            alt="asset"
            className="rounded object-cover shadow-sm"
            style={{ width: 160, height: 90 }}
          />
        ) : status === 'running' ? (
          <div
            className="flex animate-pulse items-center justify-center rounded bg-yellow-100"
            style={{ width: 160, height: 90 }}
          >
            <Loader2 className="h-4 w-4 animate-spin text-yellow-600" />
          </div>
        ) : (
          <div
            className="rounded border-2 border-dashed border-stone-300"
            style={{ width: 160, height: 90 }}
          />
        )}
      </div>

      <Handle
        id="asset"
        type="source"
        position={Position.Right}
        style={{ top: 24, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
