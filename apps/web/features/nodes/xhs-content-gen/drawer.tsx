'use client'

import type { ChangeEvent } from 'react'
import { Layers, Sparkles } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { XHSImagesOutput } from '@maidan/types'
import { SkillSelector } from '@/features/skills/skill-selector'
import { usePreview } from '@/components/preview-modal'

export function Drawer({ node }: { node: CanvasNode }) {
  const { updateNodeConfig } = useStudio()
  const openPreview = usePreview((s) => s.open)
  const config = node.data.config as { skillId?: string; concurrency?: number; size?: string }
  const output = node.data.output as XHSImagesOutput | undefined

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
        <div className="flex items-center gap-2 text-rose-700">
          <Layers className="h-4 w-4" />
          <span className="text-sm font-semibold">内容生成大师 · Omi Step 4</span>
        </div>
        <p className="mt-1.5 leading-relaxed text-stone-600">
          contents 数组（来自笔记导演）+ 资产图 → 每页一张内容图（3:4）。多页并行执行。
        </p>
      </div>

      <Section title="Skill" right={<Sparkles className="h-3.5 w-3.5 text-violet-400" />}>
        <SkillSelector
          nodeKind="XHSContentGen"
          value={config.skillId ?? 'omi-content'}
          onChange={(id) => updateNodeConfig(node.id, { skillId: id })}
        />
      </Section>

      <Section title="并发数">
        <div className="flex items-baseline justify-between">
          <input
            type="range"
            min={1}
            max={4}
            value={config.concurrency ?? 2}
            onChange={(e: ChangeEvent<HTMLInputElement>) =>
              updateNodeConfig(node.id, { concurrency: Number(e.target.value) })
            }
            className="flex-1 accent-rose-500"
          />
          <span className="ml-2 font-mono tabular-nums text-rose-600">
            {config.concurrency ?? 2}
          </span>
        </div>
        <div className="text-[11px] text-stone-500">建议 2-3，过高可能触发限流</div>
      </Section>

      {output && output.images.length > 0 && (
        <Section title={`产物 · ${output.images.length} 张`}>
          <div className="grid grid-cols-2 gap-2">
            {output.images.map((img, i) => (
              <button
                key={i}
                onClick={() => openPreview({ image: img.url, alt: img.prompt ?? `第 ${i + 1} 页` })}
                className="block overflow-hidden rounded border border-stone-200 bg-stone-50 text-left transition hover:border-rose-300 hover:shadow-md"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={`p${i + 1}`}
                  className="aspect-[3/4] w-full object-cover"
                />
                <div className="line-clamp-1 bg-white px-1.5 py-1 text-[11px] text-stone-500">
                  {img.prompt}
                </div>
              </button>
            ))}
          </div>
          <div className="mt-1.5 text-center text-[11px] text-stone-400">
            点击图片查看大图
          </div>
        </Section>
      )}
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
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          {title}
        </span>
        {right}
      </div>
      {children}
    </div>
  )
}
