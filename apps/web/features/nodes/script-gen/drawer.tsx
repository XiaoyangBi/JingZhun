/**
 * ScriptGen 详情抽屉
 *  - 长度三选一 + 风格四选一
 *  - 期望时长滑杆
 *  - 输入预览
 *  - 产物：标题 / 钩子 / 分镜列表 / CTA
 */
'use client'

import { FileText, Film, Clock, Megaphone, Sparkles } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import type { ScriptGenOutput, ScriptScene, ScriptLength, ScriptStyle } from '@maidan/types'
import { SkillSelector } from '@/features/skills/skill-selector'
import { usePreview } from '@/components/preview-modal'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

const LENGTH_OPTS: { v: ScriptLength; label: string; sec: string }[] = [
  { v: 'short', label: '短', sec: '15-60s' },
  { v: 'medium', label: '中', sec: '1-3 分钟' },
  { v: 'long', label: '长', sec: '3 分钟以上' },
]

const STYLE_OPTS: { v: ScriptStyle; label: string }[] = [
  { v: 'casual', label: '口语化' },
  { v: 'professional', label: '专业向' },
  { v: 'humor', label: '幽默' },
  { v: 'storytelling', label: '故事化' },
]

export function Drawer({ node }: Props) {
  const { updateNodeConfig } = useStudio()
  const openPreview = usePreview((s) => s.open)
  const config = node.data.config as {
    length?: ScriptLength
    style?: ScriptStyle
    duration?: number
    enableThinking?: boolean
    skillId?: string
  }
  const output = node.data.output as ScriptGenOutput | undefined

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-pink-100 bg-pink-50/50 p-3">
        <div className="flex items-center gap-2 text-pink-700">
          <FileText className="h-4 w-4" />
          <span className="text-xs font-semibold">脚本生成</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          基于上游选定的 topic + 品牌人格生成视频脚本，输出包含开场钩子、分镜列表、行动召唤的结构化内容。
        </p>
      </div>

      <Section title="Skill 模板" right={<Sparkles className="h-3 w-3 text-violet-400" />}>
        <SkillSelector
          nodeKind="ScriptGen"
          value={config.skillId}
          onChange={(id) => updateNodeConfig(node.id, { skillId: id })}
        />
      </Section>

      <Section title="长度">
        <div className="flex gap-1">
          {LENGTH_OPTS.map((o) => (
            <button
              key={o.v}
              onClick={() => updateNodeConfig(node.id, { length: o.v })}
              className={cn(
                'flex-1 rounded border px-2 py-1.5 transition',
                (config.length ?? 'medium') === o.v
                  ? 'border-pink-400 bg-pink-50'
                  : 'border-stone-200 hover:bg-stone-50',
              )}
            >
              <div
                className={cn(
                  'text-xs font-medium',
                  (config.length ?? 'medium') === o.v ? 'text-pink-700' : 'text-stone-700',
                )}
              >
                {o.label}
              </div>
              <div className="text-[9px] text-stone-500">{o.sec}</div>
            </button>
          ))}
        </div>
      </Section>

      <Section title="风格">
        <div className="grid grid-cols-2 gap-1">
          {STYLE_OPTS.map((o) => (
            <button
              key={o.v}
              onClick={() => updateNodeConfig(node.id, { style: o.v })}
              className={cn(
                'rounded border px-2 py-1.5 text-[11px] transition',
                (config.style ?? 'casual') === o.v
                  ? 'border-pink-400 bg-pink-50 text-pink-700'
                  : 'border-stone-200 text-stone-600 hover:bg-stone-50',
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="思考模式">
        <button
          onClick={() => updateNodeConfig(node.id, { enableThinking: !config.enableThinking })}
          className={cn(
            'w-full rounded border px-2 py-1.5 text-left text-[11px] transition',
            config.enableThinking
              ? 'border-pink-400 bg-pink-50 text-pink-700'
              : 'border-stone-200 text-stone-600',
          )}
        >
          <div className="flex items-center justify-between">
            <span className="font-medium">深度思考链</span>
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                config.enableThinking ? 'bg-pink-500' : 'bg-stone-300',
              )}
            />
          </div>
          <div className="text-[9px] text-stone-500">开启后慢但更有深度（qwq-plus）</div>
        </button>
      </Section>

      <Section title="产物" right={output?.totalDuration ? <Clock className="h-3 w-3 text-stone-400" /> : null}>
        {output ? (
          <div className="space-y-3">
            <div className="rounded-md border border-stone-200 bg-white p-2.5">
              <div className="text-[9px] font-semibold uppercase text-pink-500">标题</div>
              <div className="mt-0.5 text-xs font-semibold text-stone-800">{output.title}</div>
            </div>
            {output.hook && (
              <div className="rounded-md bg-pink-50 p-2.5">
                <div className="text-[9px] font-semibold uppercase text-pink-500">开场钩子</div>
                <div className="mt-0.5 text-xs italic text-stone-700">"{output.hook}"</div>
              </div>
            )}
            <div>
              <div className="mb-1 flex items-center gap-1 text-[9px] font-semibold uppercase text-pink-500">
                <Film className="h-3 w-3" />
                分镜 ({output.scenes.length})
              </div>
              <div className="space-y-1.5">
                {output.scenes.map((s) => (
                  <button
                    key={s.idx}
                    onClick={() =>
                      openPreview({
                        title: `分镜 #${s.idx} · ${s.duration}s`,
                        content: <SceneDetail scene={s} />,
                      })
                    }
                    className="w-full rounded border border-stone-200 bg-white p-2 text-left transition hover:border-pink-300 hover:bg-pink-50/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-stone-500">
                        #{s.idx} · {s.duration}s
                      </span>
                      <span className="text-[11px] text-pink-500">查看详情 →</span>
                    </div>
                    {s.visual && (
                      <div className="mt-1 line-clamp-1 text-[11px] text-stone-500">📷 {s.visual}</div>
                    )}
                    <div className="mt-0.5 line-clamp-2 text-[12px] text-stone-700">
                      {s.narration}
                    </div>
                  </button>
                ))}
              </div>
            </div>
            {output.cta && (
              <div className="rounded-md border border-pink-200 bg-white p-2.5">
                <div className="flex items-center gap-1 text-[9px] font-semibold uppercase text-pink-500">
                  <Megaphone className="h-3 w-3" />
                  CTA
                </div>
                <div className="mt-0.5 text-xs text-stone-700">{output.cta}</div>
              </div>
            )}
          </div>
        ) : (
          <Empty hint="点击运行后这里会出现完整脚本" />
        )}
      </Section>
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

function Empty({ hint }: { hint: string }) {
  return (
    <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-4 text-center">
      <div className="text-[11px] text-stone-500">尚未运行</div>
      <div className="mt-0.5 text-[10px] text-stone-400">{hint}</div>
    </div>
  )
}

function SceneDetail({ scene }: { scene: ScriptScene }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-pink-100 px-2 py-0.5 font-mono text-xs font-bold text-pink-700">
          #{scene.idx}
        </span>
        <span className="text-stone-500">时长 {scene.duration}s</span>
      </div>

      {scene.visual && (
        <Field label="画面提示">
          <div className="rounded-md bg-stone-50 p-3 text-stone-700">📷 {scene.visual}</div>
        </Field>
      )}

      <Field label="旁白">
        <div className="rounded-md border border-pink-200 bg-pink-50/40 p-3 leading-relaxed text-stone-800">
          {scene.narration}
        </div>
      </Field>

      {scene.caption && (
        <Field label="字幕（精炼版）">
          <div className="rounded-md bg-stone-50 p-3 italic text-stone-700">
            "{scene.caption}"
          </div>
        </Field>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">
        {label}
      </div>
      {children}
    </div>
  )
}
