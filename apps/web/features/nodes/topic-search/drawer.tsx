/**
 * TopicSearch 详情抽屉（v0.2）
 *  - 输入源：3 模式 tab（手动 / 链接 / 上游）
 *  - 配置：条数 / 时效 / 语言
 *  - 上游预览：仅 mode=upstream 时显示
 *  - 产物：选题卡片列表
 */
'use client'

import type { ChangeEvent } from 'react'
import { Search, Sparkles, ExternalLink, Star, Hand, Link as LinkIcon, Plug } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type {
  TopicSearchInputMode,
  TopicSearchOutput,
  TopicCandidate,
} from '@maidan/types'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

const FRESHNESS_OPTIONS = [
  { value: '24h', label: '24 小时' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'all', label: '全部' },
] as const

const MODES: {
  v: TopicSearchInputMode
  label: string
  icon: React.ReactNode
  hint: string
}[] = [
  { v: 'manual', label: '手动', icon: <Hand className="h-3 w-3" />, hint: '直接填关键词，最简单' },
  { v: 'url', label: '链接', icon: <LinkIcon className="h-3 w-3" />, hint: '从链接主题反推' },
  { v: 'upstream', label: '上游', icon: <Plug className="h-3 w-3" />, hint: '用上游 prompt 文本' },
]

export function Drawer({ node }: Props) {
  const { updateNodeConfig, nodes, edges } = useStudio()
  const config = node.data.config as {
    mode?: TopicSearchInputMode
    manualKeyword?: string
    url?: string
    count?: number
    freshness?: '24h' | '7d' | '30d' | 'all'
    language?: 'zh' | 'en'
  }
  const mode: TopicSearchInputMode = config.mode ?? 'manual'
  const output = node.data.output as TopicSearchOutput | undefined

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-orange-100 bg-orange-50/50 p-3">
        <div className="flex items-center gap-2 text-orange-700">
          <Search className="h-4 w-4" />
          <span className="text-xs font-semibold">选题搜索</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          调用 LLM 基于关键词 / 链接 / 上游 prompt 生成选题候选，作为下游打分与筛选的输入。
        </p>
      </div>

      <Section title="输入源">
        <div className="grid grid-cols-3 gap-1">
          {MODES.map((m) => (
            <button
              key={m.v}
              onClick={() => updateNodeConfig(node.id, { mode: m.v })}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded border px-2 py-1.5 transition',
                mode === m.v
                  ? 'border-orange-400 bg-orange-50'
                  : 'border-stone-200 hover:bg-stone-50',
              )}
            >
              <div className="flex items-center gap-1">
                {m.icon}
                <span
                  className={cn(
                    'text-[11px] font-medium',
                    mode === m.v ? 'text-orange-700' : 'text-stone-700',
                  )}
                >
                  {m.label}
                </span>
              </div>
              <span className="text-[9px] text-stone-400">{m.hint}</span>
            </button>
          ))}
        </div>

        <div className="mt-2.5">
          {mode === 'manual' && (
            <input
              type="text"
              value={config.manualKeyword ?? ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateNodeConfig(node.id, { manualKeyword: e.target.value })
              }
              placeholder="例如：减脂餐 / Claude Code"
              className="w-full rounded border border-stone-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          )}
          {mode === 'url' && (
            <input
              type="url"
              value={config.url ?? ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateNodeConfig(node.id, { url: e.target.value })
              }
              placeholder="https://www.xiaohongshu.com/explore/..."
              className="w-full rounded border border-stone-200 px-3 py-2 text-xs focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          )}
          {mode === 'upstream' && <UpstreamPreview nodeId={node.id} />}
        </div>
      </Section>

      <Section title="搜索配置">
        <div className="space-y-3">
          <div>
            <div className="flex items-baseline justify-between">
              <label className="text-[11px] font-medium text-stone-600">搜索条数</label>
              <span className="text-xs font-mono tabular-nums text-orange-600">
                {config.count ?? 5}
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={20}
              value={config.count ?? 5}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateNodeConfig(node.id, { count: Number(e.target.value) })
              }
              className="mt-1 w-full accent-orange-500"
            />
            <div className="flex justify-between text-[9px] text-stone-400">
              <span>3</span>
              <span>20</span>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-stone-600">时效筛选</label>
            <div className="mt-1.5 flex gap-1">
              {FRESHNESS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => updateNodeConfig(node.id, { freshness: opt.value })}
                  className={cn(
                    'flex-1 rounded border px-2 py-1 text-[11px] transition',
                    (config.freshness ?? '7d') === opt.value
                      ? 'border-orange-400 bg-orange-50 text-orange-700'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-medium text-stone-600">语言</label>
            <div className="mt-1.5 flex gap-1">
              {(['zh', 'en'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => updateNodeConfig(node.id, { language: lang })}
                  className={cn(
                    'flex-1 rounded border px-2 py-1 text-[11px] transition',
                    (config.language ?? 'zh') === lang
                      ? 'border-orange-400 bg-orange-50 text-orange-700'
                      : 'border-stone-200 text-stone-600 hover:bg-stone-50',
                  )}
                >
                  {lang === 'zh' ? '中文' : 'English'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section
        title={`产物 ${output?.topics?.length ? `· ${output.topics.length} 条` : ''}`}
        right={
          output?.searchedAt && (
            <span className="text-[10px] text-stone-400">
              {new Date(output.searchedAt).toLocaleTimeString('zh-CN')}
            </span>
          )
        }
      >
        {output?.topics?.length ? (
          <div className="space-y-2">
            {output.topics.map((t, i) => (
              <TopicCard key={i} topic={t} />
            ))}
          </div>
        ) : (
          <EmptyState />
        )}
      </Section>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function UpstreamPreview({ nodeId }: { nodeId: string }) {
  const { nodes, edges } = useStudio()
  const incoming = edges.find((e) => e.target === nodeId && (e.targetHandle ?? '') === 'input')
  const fallback = edges.find((e) => e.target === nodeId)
  const edge = incoming ?? fallback
  if (!edge) {
    return (
      <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-3 text-center text-[10px] text-stone-400">
        请先把上游节点连接到「input」端口
      </div>
    )
  }
  const source = nodes.find((n) => n.id === edge.source)
  if (!source) return null
  const out = source.data.output as Record<string, unknown> | undefined
  const cfg = source.data.config
  const portName = edge.sourceHandle ?? 'prompt'
  const live = (out?.[portName] ?? out?.prompt ?? out?.keyword) as string | undefined
  const fallbackVal =
    (cfg?.[portName] as string | undefined) ?? (cfg?.template as string | undefined)
  const value = live ?? fallbackVal

  const hasOutput = live !== undefined
  return (
    <div
      className={cn(
        'rounded border px-2.5 py-1.5',
        hasOutput ? 'border-emerald-200 bg-emerald-50' : 'border-sky-200 bg-sky-50',
      )}
    >
      <div className={cn('text-[10px]', hasOutput ? 'text-emerald-700' : 'text-sky-700')}>
        {portName} ← {source.data.kind}
        <span className="ml-1.5 text-stone-400">
          {hasOutput ? '已运行 · 实时值' : '未运行 · 预览'}
        </span>
      </div>
      <div className="mt-0.5 line-clamp-3 text-xs text-stone-800">
        {value ? String(value).slice(0, 200) : '（空）'}
      </div>
    </div>
  )
}

function TopicCard({ topic }: { topic: TopicCandidate }) {
  const hotness = topic.hotness ?? 0
  return (
    <div className="rounded-md border border-stone-200 bg-white p-2.5 hover:border-orange-300 hover:shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <h4 className="text-xs font-semibold leading-snug text-stone-800">{topic.title}</h4>
        <button
          className="shrink-0 text-stone-300 hover:text-amber-500"
          title="标记为优选（待 TopicSelect 节点支持）"
        >
          <Star className="h-3.5 w-3.5" />
        </button>
      </div>
      {topic.summary && (
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-stone-500">
          {topic.summary}
        </p>
      )}
      <div className="mt-2 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {topic.tags?.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-stone-100 px-1.5 py-0.5 text-[9px] text-stone-600"
            >
              #{tag}
            </span>
          ))}
        </div>
        {hotness > 0 && (
          <div className="flex items-center gap-1">
            <Sparkles className="h-3 w-3 text-orange-400" />
            <span className="text-[10px] font-mono tabular-nums text-orange-600">{hotness}</span>
          </div>
        )}
      </div>
      {topic.source && (
        <a
          href={topic.source.startsWith('http') ? topic.source : undefined}
          target="_blank"
          rel="noreferrer noopener"
          className="mt-1 flex items-center gap-1 text-[10px] text-stone-400 hover:text-orange-500"
        >
          <ExternalLink className="h-2.5 w-2.5" />
          {topic.source}
        </a>
      )}
    </div>
  )
}

function EmptyState() {
  return (
    <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-4 text-center">
      <Search className="mx-auto h-5 w-5 text-stone-300" />
      <div className="mt-1.5 text-[11px] text-stone-500">尚未运行</div>
      <div className="mt-0.5 text-[10px] text-stone-400">点击顶栏「运行」按钮开始搜索</div>
    </div>
  )
}

function Section({
  title,
  right,
  children,
}: {
  title: string
  right?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
          {title}
        </span>
        {right}
      </div>
      {children}
    </div>
  )
}
