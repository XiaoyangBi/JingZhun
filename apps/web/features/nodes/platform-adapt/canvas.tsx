/**
 * PlatformAdapt 节点：多平台改写
 * 视觉：青绿 LayoutGrid，完成后展示 3 个平台 chip + 字数预览
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  LayoutGrid,
  CheckCircle2,
  Loader2,
  Circle,
  AlertCircle,
  Lock,
  Eye,
} from 'lucide-react'
import type { NodeData, NodeStatus, PlatformAdaptOutput, PlatformKind } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-teal-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

const PLATFORM_LABEL: Record<PlatformKind, { name: string; emoji: string; color: string }> = {
  bilibili: { name: 'B站', emoji: '📺', color: 'bg-pink-50 text-pink-700' },
  douyin: { name: '抖音', emoji: '🎵', color: 'bg-stone-100 text-stone-700' },
  xhs: { name: '小红书', emoji: '📕', color: 'bg-rose-50 text-rose-700' },
  wechat: { name: '公众号', emoji: '📰', color: 'bg-emerald-50 text-emerald-700' },
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { platforms?: PlatformKind[] }
  const output = data.output as PlatformAdaptOutput | undefined
  const status = data.status
  const platforms = config.platforms ?? ['bilibili', 'douyin', 'xhs']

  return (
    <div
      className={cn(
        'maidan-node maidan-node--platform group',
        props.selected && 'ring-2 ring-teal-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      <Handle
        id="script"
        type="target"
        position={Position.Left}
        style={{ top: 24, background: '#f97316', width: 10, height: 10, border: '2px solid white' }}
      />

      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100">
            <LayoutGrid className="h-3.5 w-3.5 text-teal-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">多平台改写</div>
            <div className="text-[10px] text-stone-400">一稿适配多端</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      <div className="mt-2 flex flex-wrap gap-1">
        {platforms.map((p) => (
          <span
            key={p}
            className={cn('rounded px-1.5 py-0.5 text-[10px]', PLATFORM_LABEL[p].color)}
          >
            {PLATFORM_LABEL[p].emoji} {PLATFORM_LABEL[p].name}
          </span>
        ))}
      </div>

      {(status === 'done' || status === 'awaiting_review') && output && (
        <div className="mt-2.5 space-y-1 border-t border-stone-100 pt-2">
          {output.contents.slice(0, 3).map((c) => (
            <div key={c.platform} className="flex items-center gap-1.5 text-[10px]">
              <span className="w-12 shrink-0 text-stone-500">
                {PLATFORM_LABEL[c.platform].emoji} {PLATFORM_LABEL[c.platform].name}
              </span>
              <span className="line-clamp-1 flex-1 font-medium text-stone-700">{c.title}</span>
            </div>
          ))}
        </div>
      )}

      {status === 'running' && (
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-teal-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          多平台改写中…
        </div>
      )}

      {/* 多输出端口 */}
      <Handle
        id="bilibili"
        type="source"
        position={Position.Right}
        style={{ top: 18, background: '#ec4899', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="douyin"
        type="source"
        position={Position.Right}
        style={{ top: 36, background: '#0f172a', width: 10, height: 10, border: '2px solid white' }}
      />
      <Handle
        id="xhs"
        type="source"
        position={Position.Right}
        style={{ top: 54, background: '#e11d48', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
