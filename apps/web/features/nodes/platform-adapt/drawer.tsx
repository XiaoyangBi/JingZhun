/**
 * PlatformAdapt 详情抽屉
 *  - 平台多选
 *  - 产物：每个平台一张卡（标题/正文/标签），可复制
 */
'use client'

import { LayoutGrid, Copy, Hash } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { PlatformAdaptOutput, PlatformContent, PlatformKind } from '@maidan/types'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

const ALL_PLATFORMS: { v: PlatformKind; emoji: string; name: string; tip: string }[] = [
  { v: 'bilibili', emoji: '📺', name: 'B站', tip: '标题 ≤80 字，含简介、标签、分P' },
  { v: 'douyin', emoji: '🎵', name: '抖音', tip: '强钩子开场，话题 + 同款脚本' },
  { v: 'xhs', emoji: '📕', name: '小红书', tip: '标题含 emoji，正文分段 + 话题' },
  { v: 'wechat', emoji: '📰', name: '公众号', tip: '长文版本，结构化' },
]

export function Drawer({ node }: Props) {
  const { updateNodeConfig } = useStudio()
  const config = node.data.config as { platforms?: PlatformKind[] }
  const output = node.data.output as PlatformAdaptOutput | undefined
  const enabled = new Set<PlatformKind>(config.platforms ?? ['bilibili', 'douyin', 'xhs'])

  const togglePlatform = (p: PlatformKind) => {
    const next = new Set(enabled)
    if (next.has(p)) next.delete(p)
    else next.add(p)
    if (next.size === 0) return
    updateNodeConfig(node.id, { platforms: Array.from(next) })
  }

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-teal-100 bg-teal-50/50 p-3">
        <div className="flex items-center gap-2 text-teal-700">
          <LayoutGrid className="h-4 w-4" />
          <span className="text-xs font-semibold">多平台改写</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          基于上游脚本，按各平台的格式偏好分别改写：B站重简介、抖音重钩子、小红书重 emoji 标题。
        </p>
      </div>

      <Section title="目标平台">
        <div className="space-y-1.5">
          {ALL_PLATFORMS.map((p) => {
            const on = enabled.has(p.v)
            return (
              <button
                key={p.v}
                onClick={() => togglePlatform(p.v)}
                className={cn(
                  'flex w-full items-center justify-between rounded border px-2.5 py-1.5 transition',
                  on ? 'border-teal-400 bg-teal-50' : 'border-stone-200 hover:bg-stone-50',
                )}
              >
                <div className="flex items-center gap-2">
                  <span>{p.emoji}</span>
                  <div className="text-left">
                    <div
                      className={cn(
                        'text-xs font-medium',
                        on ? 'text-teal-700' : 'text-stone-700',
                      )}
                    >
                      {p.name}
                    </div>
                    <div className="text-[9px] text-stone-500">{p.tip}</div>
                  </div>
                </div>
                {on && <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />}
              </button>
            )
          })}
        </div>
      </Section>

      <Section
        title={`产物 ${output?.contents.length ? `· ${output.contents.length} 平台` : ''}`}
      >
        {output ? (
          <div className="space-y-3">
            {output.contents.map((c) => (
              <PlatformCard key={c.platform} content={c} />
            ))}
          </div>
        ) : (
          <Empty hint="点击运行后每个平台会生成专属文案" />
        )}
      </Section>
    </div>
  )
}

function PlatformCard({ content }: { content: PlatformContent }) {
  const meta = ALL_PLATFORMS.find((p) => p.v === content.platform)
  const fullText = `${content.title}\n\n${content.body}\n\n${content.tags.map((t) => `#${t}`).join(' ')}`

  const handleCopy = () => {
    navigator.clipboard?.writeText(fullText).catch(() => {})
  }

  return (
    <div className="rounded-md border border-stone-200 bg-white p-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span>{meta?.emoji}</span>
          <span className="text-xs font-semibold text-stone-800">{meta?.name}</span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 rounded border border-stone-200 px-1.5 py-0.5 text-[10px] text-stone-500 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
          title="复制全文"
        >
          <Copy className="h-2.5 w-2.5" />
          复制
        </button>
      </div>
      {content.hook && (
        <div className="mt-1.5 rounded bg-teal-50 px-2 py-1 text-[10px] italic text-teal-800">
          钩子：{content.hook}
        </div>
      )}
      <div className="mt-1.5 text-[11px] font-medium text-stone-800">{content.title}</div>
      <div className="mt-1 line-clamp-3 text-[10px] leading-relaxed text-stone-600">
        {content.body}
      </div>
      {content.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {content.tags.map((t) => (
            <span
              key={t}
              className="flex items-center gap-0.5 rounded-full bg-stone-100 px-1.5 py-0.5 text-[9px] text-stone-600"
            >
              <Hash className="h-2 w-2" />
              {t}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
        {title}
      </div>
      {children}
    </div>
  )
}

function Empty({ hint }: { hint: string }) {
  return (
    <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-4 text-center">
      <div className="text-[11px] text-stone-500">尚未运行</div>
      <div className="mt-0.5 text-[10px] text-stone-400">{hint}</div>
    </div>
  )
}
