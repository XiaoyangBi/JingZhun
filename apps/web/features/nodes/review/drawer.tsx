/**
 * Review 详情抽屉
 *  - 4 个核心动作：通过 / 重跑 / 锁定 / 分叉
 *  - 上游产物 JSON 查看
 *  - 备注输入
 */
'use client'

import type { ChangeEvent } from 'react'
import { ShieldCheck, Check, RotateCcw, Lock, GitFork } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { ReviewOutput } from '@maidan/types'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

export function Drawer({ node }: Props) {
  const { updateNodeConfig, updateNodeStatus, nodes, edges } = useStudio()
  const config = node.data.config as { autoPass?: boolean; notes?: string }
  const output = node.data.output as ReviewOutput | undefined

  // 上游数据
  const incoming = edges.find((e) => e.target === node.id)
  const upstream = incoming ? nodes.find((n) => n.id === incoming.source) : undefined
  const upstreamOutput = upstream?.data.output

  const handlePass = () => {
    const out: ReviewOutput = {
      passed: true,
      data: (upstreamOutput as Record<string, unknown>) ?? {},
      action: 'pass',
      reviewedAt: new Date().toISOString(),
    }
    updateNodeStatus(node.id, 'done', out as unknown as Record<string, unknown>)
  }

  const handleLock = () => {
    // 锁定：标记此节点重跑时跳过
    updateNodeStatus(node.id, 'locked', {
      data: upstreamOutput,
      action: 'lock',
      passed: true,
      reviewedAt: new Date().toISOString(),
    } as unknown as Record<string, unknown>)
  }

  const handleRerunUpstream = () => {
    if (!upstream) return
    updateNodeStatus(upstream.id, 'pending')
  }

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-violet-100 bg-violet-50/50 p-3">
        <div className="flex items-center gap-2 text-violet-700">
          <ShieldCheck className="h-4 w-4" />
          <span className="text-xs font-semibold">人工审核 · 关卡节点</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          工作流通用暂停点。可对上游产物进行确认、要求重跑、锁定不变或分叉测试。
        </p>
      </div>

      {/* 4 个动作按钮 */}
      <Section title="动作">
        <div className="grid grid-cols-2 gap-1.5">
          <ActionButton
            icon={<Check className="h-3.5 w-3.5" />}
            label="通过"
            description="确认无误，进入下游"
            color="emerald"
            onClick={handlePass}
            disabled={!upstreamOutput}
          />
          <ActionButton
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            label="重跑上游"
            description="让上游节点重新生成"
            color="orange"
            onClick={handleRerunUpstream}
            disabled={!upstream}
          />
          <ActionButton
            icon={<Lock className="h-3.5 w-3.5" />}
            label="锁定"
            description="重跑流程时跳过此节点"
            color="violet"
            onClick={handleLock}
            disabled={!upstreamOutput}
          />
          <ActionButton
            icon={<GitFork className="h-3.5 w-3.5" />}
            label="分叉"
            description="复制为 A/B 测试分支"
            color="sky"
            onClick={() => {}}
            disabled
            tooltip="即将上线"
          />
        </div>
      </Section>

      {/* 备注 */}
      <Section title="审核备注">
        <textarea
          value={config.notes ?? ''}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
            updateNodeConfig(node.id, { notes: e.target.value })
          }
          rows={3}
          placeholder="可选：记录这次审核的判断依据"
          className="w-full rounded border border-stone-200 px-2 py-1.5 text-xs focus:border-violet-400 focus:outline-none"
        />
      </Section>

      {/* 上游产物 */}
      <Section title={`上游产物 ${upstream ? `· ${upstream.data.kind}` : ''}`}>
        {upstreamOutput ? (
          <pre className="max-h-64 overflow-auto rounded-md bg-stone-50 p-2 text-[10px] leading-relaxed text-stone-700">
            {JSON.stringify(upstreamOutput, null, 2)}
          </pre>
        ) : (
          <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-3 text-center text-[10px] text-stone-400">
            尚未连接上游 / 上游未运行
          </div>
        )}
      </Section>

      {/* 已审记录 */}
      {output && (
        <Section title="审核记录">
          <div className="rounded-md border border-violet-200 bg-violet-50 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase text-violet-700">
                {output.action ?? '通过'}
              </span>
              <span className="text-[10px] tabular-nums text-stone-500">
                {new Date(output.reviewedAt).toLocaleString('zh-CN')}
              </span>
            </div>
            {config.notes && (
              <div className="mt-1 text-[10px] italic text-stone-600">"{config.notes}"</div>
            )}
          </div>
        </Section>
      )}
    </div>
  )
}

const COLOR_CLASSES: Record<string, { idle: string; hover: string; active: string }> = {
  emerald: {
    idle: 'border-emerald-200 text-emerald-700',
    hover: 'hover:border-emerald-400 hover:bg-emerald-50',
    active: 'bg-emerald-500 text-white border-emerald-500',
  },
  orange: {
    idle: 'border-orange-200 text-orange-700',
    hover: 'hover:border-orange-400 hover:bg-orange-50',
    active: '',
  },
  violet: {
    idle: 'border-violet-200 text-violet-700',
    hover: 'hover:border-violet-400 hover:bg-violet-50',
    active: '',
  },
  sky: { idle: 'border-sky-200 text-sky-700', hover: 'hover:border-sky-400 hover:bg-sky-50', active: '' },
}

function ActionButton({
  icon,
  label,
  description,
  color,
  onClick,
  disabled,
  tooltip,
}: {
  icon: React.ReactNode
  label: string
  description: string
  color: keyof typeof COLOR_CLASSES
  onClick: () => void
  disabled?: boolean
  tooltip?: string
}) {
  const classes = COLOR_CLASSES[color]!
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={tooltip}
      className={cn(
        'rounded border bg-white px-2 py-2 text-left transition',
        classes.idle,
        !disabled && classes.hover,
        disabled && 'cursor-not-allowed opacity-50',
      )}
    >
      <div className="flex items-center gap-1.5">
        {icon}
        <span className="text-[11px] font-semibold">{label}</span>
      </div>
      <div className="mt-0.5 text-[9px] leading-tight text-stone-500">{description}</div>
    </button>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
        {title}
      </div>
      {children}
    </div>
  )
}
