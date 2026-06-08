/**
 * NotebookDirector 详情抽屉
 *  - Skill 选择器（默认 omi-director）
 *  - 内容需求 textarea（可选）
 *  - 上游素材预览
 *  - 产物：cover 详情卡 + content 页折叠列表
 */
'use client'

import type { ChangeEvent } from 'react'
import { Clapperboard, Sparkles, Image as ImageIcon, FileText } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type {
  NotebookContentData,
  NotebookCoverData,
  NotebookDirectorOutput,
} from '@maidan/types'
import { SkillSelector } from '@/features/skills/skill-selector'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

export function Drawer({ node }: Props) {
  const { updateNodeConfig, nodes, edges } = useStudio()
  const config = node.data.config as {
    model?: string
    skillId?: string
    need?: string
    maxPages?: number
  }
  const output = node.data.output as NotebookDirectorOutput | undefined

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-violet-100 bg-violet-50/50 p-3">
        <div className="flex items-center gap-2 text-violet-700">
          <Clapperboard className="h-4 w-4" />
          <span className="text-xs font-semibold">笔记导演 · Omi Step 2</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          把原始素材拆解为结构化分镜 JSON：1 个封面 + 3-5 个内页。下游接 XHSCoverGen / XHSContentGen 出图。
        </p>
      </div>

      <Section title="Skill 模板" right={<Sparkles className="h-3 w-3 text-violet-400" />}>
        <SkillSelector
          nodeKind="NotebookDirector"
          value={config.skillId ?? 'omi-director'}
          onChange={(id) => updateNodeConfig(node.id, { skillId: id })}
        />
      </Section>

      <Section title="内容需求（可选）">
        <textarea
          value={config.need ?? ''}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
            updateNodeConfig(node.id, { need: e.target.value })
          }
          rows={3}
          placeholder="例如：面向小白，突出省时省力 / 科技感风格，重点对比数据"
          className="w-full rounded border border-stone-200 px-2 py-1.5 text-xs focus:border-violet-400 focus:outline-none"
        />
      </Section>

      <Section title="原始素材预览">
        <UpstreamPreview nodeId={node.id} portName="material" />
      </Section>

      {output && (
        <>
          <Section
            title="封面分镜"
            right={
              output.cover?.content_layer?.main_title && (
                <span className="text-[10px] text-stone-400">page 1</span>
              )
            }
          >
            {output.cover ? <CoverCard cover={output.cover} /> : null}
          </Section>

          <Section title={`内容页 · ${output.contents.length} 张`}>
            <div className="space-y-1.5">
              {output.contents.map((c) => (
                <ContentCard key={c.page_index} content={c} />
              ))}
            </div>
          </Section>
        </>
      )}
    </div>
  )
}

function CoverCard({ cover }: { cover: NotebookCoverData }) {
  return (
    <div className="rounded-md border border-pink-200 bg-pink-50/60 p-2.5">
      <div className="text-[10px] font-semibold uppercase text-pink-600">主标题</div>
      <div className="mt-0.5 text-sm font-bold text-stone-900">{cover.content_layer.main_title}</div>
      {cover.content_layer.sub_title && (
        <>
          <div className="mt-1.5 text-[10px] font-semibold uppercase text-pink-600">副标题</div>
          <div className="mt-0.5 text-xs text-stone-700">{cover.content_layer.sub_title}</div>
        </>
      )}
      <div className="mt-1.5 flex items-start gap-1.5 rounded bg-white p-1.5">
        <ImageIcon className="mt-0.5 h-3 w-3 shrink-0 text-pink-500" />
        <div className="text-[10px] leading-relaxed text-stone-600">
          <span className="font-medium">IP 动作：</span>
          {cover.visual_layer.ip_instruction}
        </div>
      </div>
    </div>
  )
}

function ContentCard({ content }: { content: NotebookContentData }) {
  return (
    <details className="rounded-md border border-stone-200 bg-white">
      <summary className="cursor-pointer list-none px-2.5 py-2 hover:bg-stone-50">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <span className="rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold text-violet-700">
              #{content.page_index}
            </span>
            <span className="line-clamp-1 text-xs font-semibold text-stone-800">
              {content.content_layer.heading}
            </span>
          </span>
          <FileText className="h-3 w-3 text-stone-400" />
        </div>
      </summary>
      <div className="border-t border-stone-100 px-2.5 py-2">
        <ul className="space-y-1 text-[10px] leading-relaxed text-stone-600">
          {content.content_layer.body_text_structured.map((line, i) => (
            <li key={i}>{line}</li>
          ))}
        </ul>
        {content.content_layer.key_highlight && (
          <div className="mt-2 rounded bg-amber-50 px-2 py-1 text-[10px] text-amber-800">
            ✨ {content.content_layer.key_highlight}
          </div>
        )}
        <div className="mt-1.5 text-[9px] italic text-stone-400">
          IP 引导：{content.visual_layer.ip_instruction}
        </div>
      </div>
    </details>
  )
}

function UpstreamPreview({ nodeId, portName }: { nodeId: string; portName: string }) {
  const { nodes, edges } = useStudio()
  const incoming = edges.find(
    (e) => e.target === nodeId && (e.targetHandle ?? '') === portName,
  )
  const fallback = edges.find((e) => e.target === nodeId)
  const edge = incoming ?? fallback
  if (!edge) {
    return (
      <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-3 text-center text-[10px] text-stone-400">
        请把上游节点（如 PromptTemplate）连到「{portName}」端口
      </div>
    )
  }
  const source = nodes.find((n) => n.id === edge.source)
  if (!source) return null
  const out = source.data.output as Record<string, unknown> | undefined
  const cfg = source.data.config
  const sourceKey = edge.sourceHandle ?? 'prompt'
  const live = (out?.[sourceKey] ?? out?.prompt) as string | undefined
  const fallbackVal =
    (cfg?.[sourceKey] as string | undefined) ?? (cfg?.template as string | undefined)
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
        {sourceKey} ← {source.data.kind}
        <span className="ml-1.5 text-stone-400">
          {hasOutput ? '已运行 · 实时值' : '未运行 · 预览'}
        </span>
      </div>
      <div className="mt-0.5 line-clamp-3 text-xs text-stone-800">
        {value ? String(value).slice(0, 240) : '（空）'}
      </div>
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
