/**
 * CoverGen 详情抽屉
 *  - 尺寸 4 选 1（带比例预览）
 *  - 风格 4 选 1
 *  - 出图数量
 *  - 模型选择
 *  - 产物：图片网格预览，点击放大
 */
'use client'

import { Image as ImageIcon, Maximize2 } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { CoverGenOutput, CoverSize, CoverStyle } from '@maidan/types'
import { usePreview } from '@/components/preview-modal'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

const SIZES: { v: CoverSize; label: string; w: number; h: number }[] = [
  { v: '16:9', label: '横屏', w: 32, h: 18 },
  { v: '9:16', label: '竖屏', w: 18, h: 32 },
  { v: '1:1', label: '方形', w: 24, h: 24 },
  { v: '3:4', label: '小红书', w: 21, h: 28 },
]

const STYLES: { v: CoverStyle; label: string; sample: string }[] = [
  { v: 'handdrawn', label: '手绘风', sample: '🎨 自然笔触' },
  { v: 'minimal', label: '极简', sample: '⚪ 留白克制' },
  { v: 'cinematic', label: '电影感', sample: '🎬 戏剧光影' },
  { v: 'pop', label: '波普', sample: '💥 强对比色' },
]

const MODELS = ['qwen-image-2.0', 'qwen-image-2.0-pro', 'wan2.6-t2i'] as const

export function Drawer({ node }: Props) {
  const { updateNodeConfig } = useStudio()
  const config = node.data.config as {
    size?: CoverSize
    style?: CoverStyle
    count?: number
    model?: string
    watermark?: boolean
  }
  const output = node.data.output as CoverGenOutput | undefined

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-rose-100 bg-rose-50/50 p-3">
        <div className="flex items-center gap-2 text-rose-700">
          <ImageIcon className="h-4 w-4" />
          <span className="text-xs font-semibold">封面生成</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          调用 <code className="rounded bg-rose-100 px-1 font-mono">bl image generate</code>{' '}
          基于上游脚本/标题生成视觉封面。可一次出多张候选挑选。
        </p>
      </div>

      <Section title="尺寸">
        <div className="grid grid-cols-4 gap-1.5">
          {SIZES.map((s) => (
            <button
              key={s.v}
              onClick={() => updateNodeConfig(node.id, { size: s.v })}
              className={cn(
                'flex flex-col items-center rounded border p-1.5 transition',
                (config.size ?? '9:16') === s.v
                  ? 'border-rose-400 bg-rose-50'
                  : 'border-stone-200 hover:bg-stone-50',
              )}
            >
              <div
                className={cn(
                  'rounded',
                  (config.size ?? '9:16') === s.v ? 'bg-rose-300' : 'bg-stone-300',
                )}
                style={{ width: s.w, height: s.h }}
              />
              <div className="mt-1 text-[10px] text-stone-700">{s.v}</div>
              <div className="text-[9px] text-stone-400">{s.label}</div>
            </button>
          ))}
        </div>
      </Section>

      <Section title="风格">
        <div className="grid grid-cols-2 gap-1.5">
          {STYLES.map((s) => (
            <button
              key={s.v}
              onClick={() => updateNodeConfig(node.id, { style: s.v })}
              className={cn(
                'rounded border px-2 py-1.5 text-left transition',
                (config.style ?? 'handdrawn') === s.v
                  ? 'border-rose-400 bg-rose-50'
                  : 'border-stone-200 hover:bg-stone-50',
              )}
            >
              <div
                className={cn(
                  'text-[11px] font-medium',
                  (config.style ?? 'handdrawn') === s.v ? 'text-rose-700' : 'text-stone-700',
                )}
              >
                {s.label}
              </div>
              <div className="text-[9px] text-stone-500">{s.sample}</div>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="出图数量"
        right={
          <span className="text-xs font-mono tabular-nums text-rose-600">{config.count ?? 1}</span>
        }
      >
        <input
          type="range"
          min={1}
          max={4}
          value={config.count ?? 1}
          onChange={(e) => updateNodeConfig(node.id, { count: Number(e.target.value) })}
          className="w-full accent-rose-500"
        />
        <div className="flex justify-between text-[9px] text-stone-400">
          <span>1</span>
          <span>4</span>
        </div>
      </Section>

      <Section title="模型">
        <div className="flex gap-1">
          {MODELS.map((m) => (
            <button
              key={m}
              onClick={() => updateNodeConfig(node.id, { model: m })}
              className={cn(
                'flex-1 rounded border px-1.5 py-1 font-mono text-[9px] transition',
                (config.model ?? 'qwen-image-2.0') === m
                  ? 'border-rose-400 bg-rose-50 text-rose-700'
                  : 'border-stone-200 text-stone-600 hover:bg-stone-50',
              )}
            >
              {m.replace('qwen-image-2.0', 'qwen-img').replace('wan2.6-t2i', 'wan2.6')}
            </button>
          ))}
        </div>
      </Section>

      <Section title="水印">
        <button
          onClick={() => updateNodeConfig(node.id, { watermark: !config.watermark })}
          className={cn(
            'flex w-full items-center justify-between rounded border px-2 py-1.5 transition',
            config.watermark ? 'border-rose-400 bg-rose-50' : 'border-stone-200',
          )}
        >
          <span className="text-[11px] text-stone-700">添加百炼水印</span>
          <span
            className={cn(
              'h-1.5 w-1.5 rounded-full',
              config.watermark ? 'bg-rose-500' : 'bg-stone-300',
            )}
          />
        </button>
      </Section>

      <Section title={`产物 ${output?.covers?.length ? `· ${output.covers.length} 张` : ''}`}>
        {output?.covers?.length ? (
          <div className="grid grid-cols-2 gap-2">
            {output.covers.map((c, i) => (
              <CoverThumb key={i} url={c.url} prompt={c.prompt} />
            ))}
          </div>
        ) : (
          <Empty hint="点击运行后这里会出现候选封面" />
        )}
      </Section>
    </div>
  )
}

function CoverThumb({ url, prompt }: { url: string; prompt: string }) {
  const openPreview = usePreview((s) => s.open)
  return (
    <button
      onClick={() => openPreview({ image: url, alt: prompt })}
      className="group/thumb relative block overflow-hidden rounded-md border border-stone-200 bg-stone-50 transition hover:shadow-md"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="cover" className="aspect-[3/4] w-full object-cover" />
      <div className="absolute inset-0 hidden items-end bg-gradient-to-t from-black/70 to-transparent p-1.5 group-hover/thumb:flex">
        <div className="line-clamp-2 text-[10px] leading-snug text-white">{prompt}</div>
        <Maximize2 className="absolute right-1 top-1 h-3 w-3 text-white" />
      </div>
    </button>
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

function Empty({ hint }: { hint: string }) {
  return (
    <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-4 text-center">
      <div className="text-[11px] text-stone-500">尚未运行</div>
      <div className="mt-0.5 text-[10px] text-stone-400">{hint}</div>
    </div>
  )
}
