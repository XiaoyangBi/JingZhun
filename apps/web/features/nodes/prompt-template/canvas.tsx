/**
 * PromptTemplate 节点本体
 * 视觉：靛蓝色 ScrollText 图标
 *  - 中部展示模板前两行 / 占位
 *  - 底部 chips：变量数 + prompt 长度
 *  - 仅有输出端口
 */
'use client'

import type { NodeProps } from '@xyflow/react'
import { Handle, Position } from '@xyflow/react'
import {
  ScrollText,
  CheckCircle2,
  Circle,
  Loader2,
  AlertCircle,
  Lock,
  Eye,
  Hash,
} from 'lucide-react'
import type { NodeData, NodeStatus, PromptTemplateOutput } from '@maidan/types'
import { extractVariables } from './template'
import { cn } from '@/lib/utils'

const STATUS_ICON: Record<NodeStatus, React.ReactNode> = {
  pending: <Circle className="h-3.5 w-3.5 text-stone-400" />,
  running: <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />,
  awaiting_review: <Eye className="h-3.5 w-3.5 text-amber-500" />,
  done: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />,
  error: <AlertCircle className="h-3.5 w-3.5 text-red-500" />,
  skipped: <Circle className="h-3.5 w-3.5 text-stone-300" />,
  locked: <Lock className="h-3.5 w-3.5 text-violet-500" />,
}

export function Canvas(props: NodeProps) {
  const data = props.data as unknown as NodeData
  const config = data.config as { template?: string; variables?: Record<string, string> }
  const output = data.output as PromptTemplateOutput | undefined
  const status = data.status
  const tpl = config.template ?? ''
  const variables = extractVariables(tpl)
  const filled = config.variables ?? {}
  const filledCount = variables.filter((v) => (filled[v] ?? '').trim() !== '').length

  return (
    <div
      className={cn(
        'maidan-node maidan-node--prompt group',
        props.selected && 'ring-2 ring-indigo-400 ring-offset-2',
      )}
      data-status={status}
      style={{ width: 240 }}
    >
      <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-100">
            <ScrollText className="h-3.5 w-3.5 text-indigo-600" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-800">起点 · Prompt</div>
            <div className="text-[10px] text-stone-400">系统模板 → text</div>
          </div>
        </div>
        {STATUS_ICON[status]}
      </div>

      <div className="mt-2 min-h-[36px] rounded bg-stone-50 px-2 py-1.5 text-[10px] leading-snug text-stone-600">
        {tpl ? (
          <span className="line-clamp-2">{tpl}</span>
        ) : (
          <span className="text-stone-300">点击设置模板…</span>
        )}
      </div>

      <div className="mt-2 flex items-center gap-1 border-t border-stone-100 pt-2 text-[10px]">
        <span
          className={cn(
            'flex items-center gap-0.5 rounded px-1.5 py-0.5',
            variables.length === 0
              ? 'bg-stone-100 text-stone-500'
              : filledCount === variables.length
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-amber-50 text-amber-700',
          )}
        >
          <Hash className="h-2.5 w-2.5" />
          {filledCount}/{variables.length} 变量
        </span>
        {output?.prompt && (
          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-indigo-700">
            {output.prompt.length} 字符
          </span>
        )}
      </div>

      <Handle
        id="prompt"
        type="source"
        position={Position.Right}
        style={{ top: 24, background: '#0ea5e9', width: 10, height: 10, border: '2px solid white' }}
      />
    </div>
  )
}
