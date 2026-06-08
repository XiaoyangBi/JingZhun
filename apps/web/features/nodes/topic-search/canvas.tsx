/**
 * TopicSearch 节点：选题搜索
 * 视觉特点：
 *  - 头部一个搜索图标 + 标题 + 状态徽章
 *  - 中间显示当前关键词（截断）
 *  - 底部产物预览：done 后展示前 3 条选题（标题 + 热度小条）
 *  - 边框/图标颜色与"topic"分类色一致：橘色系
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import { Search, CheckCircle2, Loader2, Circle, AlertCircle, Lock, Eye, Hand, Link as LinkIcon, Plug } from 'lucide-react'
import type { NodeData, NodeStatus, TopicSearchOutput, TopicCandidate, TopicSearchInputMode } from '@maidan/types'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-orange-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

const MODE_META: Record<TopicSearchInputMode, { label: string; icon: React.ReactNode }> = {
  manual: { label: '手动', icon: <Hand className="h-2.5 w-2.5" /> },
  url: { label: '链接', icon: <LinkIcon className="h-2.5 w-2.5" /> },
  upstream: { label: '上游', icon: <Plug className="h-2.5 w-2.5" /> },
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as {
    mode?: TopicSearchInputMode
    manualKeyword?: string
    url?: string
    count?: number
    freshness?: string
  }
  const mode: TopicSearchInputMode = config.mode ?? 'manual'
  const meta = MODE_META[mode]
  const queryHint =
    mode === 'manual'
      ? config.manualKeyword || '未填关键词'
      : mode === 'url'
        ? config.url || '未填链接'
        : '从上游 input'
  const output = data.output as TopicSearchOutput | undefined
  const topics = output?.topics ?? []
  const status = data.status

  return (
    <div
      className={cn(
        'maidan-node maidan-node--topicsearch group',
        props.selected && 'ring-2 ring-orange-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      {/* 输入端口：input (text)，仅 mode=upstream 才使用 */}
      <Handle
        id="input"
        type="target"
        position={Position.Left}
        style={{
          top: 24,
          background: '#0ea5e9',
          width: 10,
          height: 10,
          border: '2px solid white',
          opacity: mode === 'upstream' ? 1 : 0.4,
        }}
      />

      {/* 头部 */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-orange-100">
            <Search className="h-3.5 w-3.5 text-orange-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">选题搜索</div>
            <div className="line-clamp-1 max-w-[150px] text-[10px] text-stone-400">{queryHint}</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      {/* 配置摘要 */}
      <div className="mt-2 flex items-center gap-1.5 text-[10px]">
        <span className="flex items-center gap-0.5 rounded bg-orange-50 px-1.5 py-0.5 text-orange-700">
          {meta.icon}
          {meta.label}
        </span>
        <span className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-stone-600">
          ×{config.count ?? 5}
        </span>
        {config.freshness && (
          <span className="rounded bg-stone-100 px-1.5 py-0.5 text-stone-600">
            {config.freshness}
          </span>
        )}
      </div>

      {/* 产物预览：仅 done/awaiting_review 时显示 */}
      {(status === 'done' || status === 'awaiting_review') && topics.length > 0 && (
        <div className="mt-2.5 space-y-1.5 border-t border-stone-100 pt-2">
          {topics.slice(0, 3).map((t, i) => (
            <TopicLine key={i} topic={t} />
          ))}
          {topics.length > 3 && (
            <div className="text-[10px] text-stone-400">+{topics.length - 3} 条…</div>
          )}
        </div>
      )}

      {status === 'running' && (
        <div className="mt-2.5 flex items-center gap-1.5 border-t border-stone-100 pt-2 text-[11px] text-orange-500">
          <Loader2 className="h-3 w-3 animate-spin" />
          搜索中…
        </div>
      )}

      {/* 输出端口：topics (json) */}
      <Handle
        id="topics"
        type="source"
        position={Position.Right}
        style={{
          top: 24,
          background: '#f97316',
          width: 10,
          height: 10,
          border: '2px solid white',
        }}
      />
    </div>
  )
}

function TopicLine({ topic }: { topic: TopicCandidate }) {
  const hotness = topic.hotness ?? 0
  return (
    <div className="rounded bg-orange-50/60 px-2 py-1">
      <div className="line-clamp-1 text-[11px] font-medium text-stone-800">{topic.title}</div>
      {hotness > 0 && (
        <div className="mt-1 flex items-center gap-1">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-orange-100">
            <div
              className="h-full rounded-full bg-orange-400"
              style={{ width: `${Math.min(hotness, 100)}%` }}
            />
          </div>
          <span className="text-[9px] tabular-nums text-orange-600">{hotness}</span>
        </div>
      )}
    </div>
  )
}
