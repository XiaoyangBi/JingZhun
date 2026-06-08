/**
 * CoverGen 节点：封面生成
 * 视觉：粉橙 Image 图标，完成后展示首张封面缩略图
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  Image as ImageIcon,
  CheckCircle2,
  Loader2,
  Circle,
  AlertCircle,
  Lock,
  Eye,
} from 'lucide-react'
import type { NodeData, NodeStatus, CoverGenOutput, CoverSize } from '@maidan/types'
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

const STYLE_LABEL: Record<string, string> = {
  handdrawn: '手绘',
  minimal: '极简',
  cinematic: '电影感',
  pop: '波普',
}

const SIZE_RATIO: Record<CoverSize, { w: number; h: number }> = {
  '16:9': { w: 64, h: 36 },
  '9:16': { w: 36, h: 64 },
  '1:1': { w: 50, h: 50 },
  '3:4': { w: 42, h: 56 },
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { size?: CoverSize; style?: string; count?: number }
  const output = data.output as CoverGenOutput | undefined
  const status = data.status
  const size = config.size ?? '9:16'
  const ratio = SIZE_RATIO[size]
  const firstCover = output?.covers?.[0]

  return (
    <div
      className={cn(
        'maidan-node maidan-node--cover group',
        props.selected && 'ring-2 ring-rose-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 220 }}
    >
      <Handle
        id="title"
        type="target"
        position={Position.Left}
        style={{ top: 24, background: '#0ea5e9', width: 10, height: 10, border: '2px solid white' }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-rose-100">
            <ImageIcon className="h-3.5 w-3.5 text-rose-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">封面生成</div>
            <div className="text-[10px] text-stone-400">bl image generate</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      <div className="mt-2 flex items-center gap-1 text-[10px]">
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">{size}</span>
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
          {STYLE_LABEL[config.style ?? 'handdrawn']}
        </span>
        {config.count && config.count > 1 && (
          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">×{config.count}</span>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-center rounded bg-stone-50 p-2">
        {firstCover ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={firstCover.url}
            alt="cover"
            className="rounded object-cover shadow-sm"
            style={{ width: ratio.w * 1.6, height: ratio.h * 1.6 }}
          />
        ) : status === 'running' ? (
          <div
            className="flex animate-pulse items-center justify-center rounded bg-rose-100"
            style={{ width: ratio.w * 1.6, height: ratio.h * 1.6 }}
          >
            <Loader2 className="h-4 w-4 animate-spin text-rose-500" />
          </div>
        ) : (
          <div
            className="rounded border-2 border-dashed border-stone-300"
            style={{ width: ratio.w * 1.6, height: ratio.h * 1.6 }}
          />
        )}
      </div>

      <Handle
        id="cover"
        type="source"
        position={Position.Right}
        style={{ top: 24, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
