'use client'

import { Image as ImageIcon, Sparkles } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { XHSImagesOutput } from '@maidan/types'
import { SkillSelector } from '@/features/skills/skill-selector'
import { usePreview } from '@/components/preview-modal'

export function Drawer({ node }: { node: CanvasNode }) {
  const { updateNodeConfig } = useStudio()
  const openPreview = usePreview((s) => s.open)
  const config = node.data.config as { skillId?: string; size?: string; model?: string }
  const output = node.data.output as XHSImagesOutput | undefined
  const cover = output?.images?.[0]

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-pink-100 bg-pink-50/50 p-3">
        <div className="flex items-center gap-2 text-pink-700">
          <ImageIcon className="h-4 w-4" />
          <span className="text-sm font-semibold">封面生成大师 · Omi Step 3</span>
        </div>
        <p className="mt-1.5 leading-relaxed text-stone-600">
          基于 cover_json + 资产图生成小红书 3:4 封面。文字极大化排版 + IP 与文字互动。
        </p>
      </div>

      <Section title="Skill" right={<Sparkles className="h-3.5 w-3.5 text-violet-400" />}>
        <SkillSelector
          nodeKind="XHSCoverGen"
          value={config.skillId ?? 'omi-cover'}
          onChange={(id) => updateNodeConfig(node.id, { skillId: id })}
        />
      </Section>

      {cover?.url && (
        <Section title="产物">
          <button
            onClick={() => openPreview({ image: cover.url, alt: '封面' })}
            className="block w-full overflow-hidden rounded border border-stone-200 shadow-sm transition hover:shadow-md"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover.url} alt="cover" className="w-full" />
          </button>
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
