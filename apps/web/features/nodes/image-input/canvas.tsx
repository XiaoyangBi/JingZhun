/**
 * ImageInput 节点本体
 * 直接展示图片缩略图 + 文件名
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import { Image as ImageIcon, AlertCircle, Trash2 } from 'lucide-react'
import type { NodeData } from '@maidan/types'
import { useStudio } from '@/lib/store'
import { cn } from '@/lib/utils'

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as {
    url?: string
    name?: string
    width?: number
    height?: number
    size?: number
  }

  const removeNode = (e: React.MouseEvent) => {
    e.stopPropagation()
    useStudio.setState((s) => ({
      nodes: s.nodes.filter((n) => n.id !== props.id),
      edges: s.edges.filter((e) => e.source !== props.id && e.target !== props.id),
    }))
  }

  return (
    <div
      className={cn(
        'maidan-node maidan-node--image-input group relative',
        props.selected && 'ring-2 ring-pink-400 ring-offset-2',
      )}
      style={{ width: 200, padding: 8 }}
    >
      <div className="flex items-center justify-between gap-2 pb-1.5">
        <div className="flex items-center gap-1.5">
          <div className="flex h-5 w-5 items-center justify-center rounded bg-pink-100">
            <ImageIcon className="h-3 w-3 text-pink-600" />
          </div>
          <span className="text-xs font-semibold text-stone-800">图片</span>
        </div>
        <button
          onClick={removeNode}
          className="rounded p-0.5 text-stone-300 opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-500"
          title="删除"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>

      {config.url ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={config.url}
          alt={config.name ?? 'image'}
          className="w-full rounded border border-stone-200 object-cover"
          style={{ maxHeight: 160 }}
        />
      ) : (
        <div className="flex h-24 items-center justify-center rounded border-2 border-dashed border-stone-300 bg-stone-50">
          <AlertCircle className="h-4 w-4 text-stone-400" />
        </div>
      )}

      {config.name && (
        <div className="mt-1.5 line-clamp-1 text-[10px] text-stone-500" title={config.name}>
          {config.name}
        </div>
      )}
      {(config.width ?? 0) > 0 && (
        <div className="mt-0.5 text-[9px] tabular-nums text-stone-400">
          {config.width} × {config.height}
        </div>
      )}

      <Handle
        id="image"
        type="source"
        position={Position.Right}
        style={{
          top: 80,
          background: '#ec4899',
          width: 12,
          height: 12,
          border: '2px solid white',
        }}
      />
    </div>
  )
}
