/**
 * NotebookDirector 节点本体
 * 视觉：紫罗兰 Clapperboard，完成后展示 cover 主标题 + 分镜页数
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  Clapperboard,
  CheckCircle2,
  Circle,
  Loader2,
  AlertCircle,
  Lock,
  Eye,
  Layers,
} from 'lucide-react'
import type { NodeData, NodeStatus, NotebookDirectorOutput } from '@maidan/types'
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

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const output = data.output as NotebookDirectorOutput | undefined
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--director group',
        props.selected && 'ring-2 ring-violet-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      <Handle
        id="material"
        type="target"
        position={Position.Left}
        style={{ top: 22, background: '#0ea5e9', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="need"
        type="target"
        position={Position.Left}
        style={{ top: 42, background: '#0ea5e9', width: 10, height: 10, border: '2px solid white' }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100">
            <Clapperboard className="h-3.5 w-3.5 text-violet-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">笔记导演</div>
            <div className="text-[10px] text-stone-400">分镜 JSON 输出</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      {output ? (
        <div className="mt-2.5 rounded bg-violet-50/60 p-2">
          {output.cover?.content_layer?.main_title && (
            <div className="line-clamp-1 text-[11px] font-semibold leading-tight text-stone-800">
              📌 {output.cover.content_layer.main_title}
            </div>
          )}
          {output.cover?.content_layer?.sub_title && (
            <div className="mt-0.5 line-clamp-1 text-[10px] text-stone-500">
              {output.cover.content_layer.sub_title}
            </div>
          )}
          <div className="mt-1.5 flex items-center gap-1 text-[10px] text-violet-700">
            <Layers className="h-2.5 w-2.5" />
            <span>1 封面 + {output.contents.length} 内页</span>
          </div>
          {output.meta?.keywords && output.meta.keywords.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-0.5">
              {output.meta.keywords.slice(0, 4).map((k) => (
                <span
                  key={k}
                  className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] text-violet-700"
                >
                  #{k}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : status === 'running' ? (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-violet-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          编排分镜中…
        </div>
      ) : (
        <div className="mt-2.5 text-[10px] text-stone-400">
          连接素材后运行可输出 cover + 多个 content 页
        </div>
      )}

      <Handle
        id="cover"
        type="source"
        position={Position.Right}
        style={{ top: 18, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="contents"
        type="source"
        position={Position.Right}
        style={{ top: 36, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="full"
        type="source"
        position={Position.Right}
        style={{ top: 54, background: '#94a3b8', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
