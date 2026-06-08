'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import { Layers, CheckCircle2, Circle, Loader2, AlertCircle, Lock, Eye } from 'lucide-react'
import type { NodeData, NodeStatus, XHSImagesOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-rose-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const output = data.output as XHSImagesOutput | undefined
  const images = output?.images ?? []
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--xhs-content group',
        props.selected && 'ring-2 ring-rose-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      <Handle id="contents" type="target" position={Position.Left}
        style={{ top: 22, background: '#f97316', width: 10, height: 10, border: '2px solid white' }} />
      <Handle id="asset" type="target" position={Position.Left}
        style={{ top: 42, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }} />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-100">
            <Layers className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">内容生成大师</div>
            <div className="text-[10px] text-stone-400">Omi Step 4 · 多页</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1">
        {images.length > 0 ? (
          images.slice(0, 6).map((img, i) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img key={i} src={img.url} alt={`p${i + 1}`} className="aspect-[3/4] w-full rounded object-cover shadow-sm" />
          ))
        ) : status === 'running' ? (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex aspect-[3/4] animate-pulse items-center justify-center rounded bg-rose-100">
                <Loader2 className="h-3 w-3 animate-spin text-rose-500" />
              </div>
            ))}
          </>
        ) : (
          <>
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="aspect-[3/4] rounded border-2 border-dashed border-stone-300" />
            ))}
          </>
        )}
      </div>
      {images.length > 6 && (
        <div className="mt-1 text-center text-[10px] text-stone-400">+{images.length - 6} 张</div>
      )}

      <Handle id="images" type="source" position={Position.Right}
        style={{ top: 24, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }} />
    </div>
  )
}
