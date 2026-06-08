/**
 * AssetGen 详情抽屉
 * - 上游接了 ImageInput 时，IP 图区显示「来自上游」预览，禁用手填输入
 * - 字号整体放大一档
 */
'use client'

import type { ChangeEvent } from 'react'
import { Palette, Upload, Sparkles, Plug, ImageIcon } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { AssetGenOutput } from '@maidan/types'
import { SkillSelector } from '@/features/skills/skill-selector'
import { usePreview } from '@/components/preview-modal'

interface Props {
  node: CanvasNode
}

export function Drawer({ node }: Props) {
  const { updateNodeConfig, nodes, edges } = useStudio()
  const openPreview = usePreview((s) => s.open)
  const config = node.data.config as {
    skillId?: string
    need?: string
    ip_image?: string
    size?: string
    model?: string
    watermark?: boolean
  }
  const output = node.data.output as AssetGenOutput | undefined

  // 找上游 ip_image 端口的连接
  const upstreamEdge = edges.find(
    (e) => e.target === node.id && (e.targetHandle ?? '') === 'ip_image',
  )
  const upstreamNode = upstreamEdge ? nodes.find((n) => n.id === upstreamEdge.source) : undefined
  const upstreamImage = upstreamNode
    ? (() => {
        const out = upstreamNode.data.output as Record<string, unknown> | undefined
        const cfg = upstreamNode.data.config as Record<string, unknown>
        const sourceKey = upstreamEdge!.sourceHandle ?? 'image'
        const live = out?.[sourceKey]
        if (live && typeof live === 'object') return live as { url?: string; path?: string; name?: string }
        // 上游未运行：用 config（ImageInput 直接保存在 config 里）
        if (cfg.url) return { url: cfg.url as string, path: cfg.path as string, name: cfg.name as string }
        return null
      })()
    : null
  const isUpstreamConnected = !!upstreamImage

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-yellow-100 bg-yellow-50/60 p-3">
        <div className="flex items-center gap-2 text-yellow-700">
          <Palette className="h-4 w-4" />
          <span className="text-sm font-semibold">资产生成器 🍌 · Omi Step 1</span>
        </div>
        <p className="mt-1.5 leading-relaxed text-stone-600">
          基于 IP 形象 + 风格描述生成「视觉资产看板」（16:9）。该图作为后续封面 / 内容页生成的统一视觉源。一般跑一次缓存即可。
        </p>
      </div>

      <Section title="Skill" right={<Sparkles className="h-3.5 w-3.5 text-violet-400" />}>
        <SkillSelector
          nodeKind="AssetGen"
          value={config.skillId ?? 'omi-asset'}
          onChange={(id) => updateNodeConfig(node.id, { skillId: id })}
        />
      </Section>

      <Section
        title="IP 形象图"
        icon={isUpstreamConnected ? <Plug className="h-3.5 w-3.5" /> : <Upload className="h-3.5 w-3.5" />}
        right={
          isUpstreamConnected && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700">
              来自上游
            </span>
          )
        }
      >
        {isUpstreamConnected ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50/40 p-2.5">
            <div className="flex gap-2.5">
              {upstreamImage?.url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={upstreamImage.url}
                  alt="ip"
                  className="h-16 w-16 shrink-0 rounded border border-stone-200 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded border border-stone-200 bg-stone-50">
                  <ImageIcon className="h-4 w-4 text-stone-400" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="text-xs text-emerald-700">
                  {upstreamEdge!.sourceHandle ?? 'image'} ← {upstreamNode!.data.kind}
                </div>
                {upstreamImage?.name && (
                  <div className="mt-1 line-clamp-1 font-medium text-stone-800">
                    {upstreamImage.name}
                  </div>
                )}
                {upstreamImage?.path && (
                  <div className="mt-0.5 line-clamp-1 break-all font-mono text-[11px] text-stone-500">
                    {upstreamImage.path}
                  </div>
                )}
                <div className="mt-1.5 text-[11px] text-stone-500">
                  上游已连接，将自动作为 IP 输入。如需更换，请直接修改上游图片节点。
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <input
              type="text"
              value={config.ip_image ?? ''}
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateNodeConfig(node.id, { ip_image: e.target.value })
              }
              placeholder="/Users/.../cat-aj.png 或 https://example.com/ip.png"
              className="w-full rounded border border-stone-200 px-2.5 py-2 font-mono text-xs focus:border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-100"
            />
            <div className="mt-1.5 text-[11px] text-stone-500">
              💡 推荐拖拽图片到画布，或连接 ImageInput 节点替代手填路径
            </div>
          </>
        )}
      </Section>

      <Section title="风格需求">
        <textarea
          value={config.need ?? ''}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
            updateNodeConfig(node.id, { need: e.target.value })
          }
          rows={3}
          placeholder="清新治愈风，主色橘+米白，圆润字体 / 多巴胺撞色 / 极简黑白"
          className="w-full rounded border border-stone-200 px-2.5 py-2 text-xs focus:border-yellow-400 focus:outline-none focus:ring-2 focus:ring-yellow-100"
        />
      </Section>

      {output?.asset?.url && (
        <Section title="产物">
          <button
            onClick={() => openPreview({ image: output.asset.url, alt: '资产看板' })}
            className="block w-full overflow-hidden rounded border border-stone-200 shadow-sm transition hover:shadow-md"
            title="点击查看大图"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={output.asset.url} alt="asset" className="w-full" />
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
  icon,
  right,
  children,
}: {
  title: string
  icon?: React.ReactNode
  right?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-stone-500">
          {icon}
          {title}
        </span>
        {right}
      </div>
      {children}
    </div>
  )
}
