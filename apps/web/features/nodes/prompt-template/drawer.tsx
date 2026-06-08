/**
 * PromptTemplate 详情抽屉
 *  - 模板编辑器（textarea，{{变量}} 高亮在预览区体现）
 *  - 预设快选
 *  - 自动扫描 {{变量}} 渲染输入框（每变量一个）
 *  - 实时预览拼接结果
 *  - 字符数统计
 */
'use client'

import type { ChangeEvent } from 'react'
import { ScrollText, Sparkles, Eye, Hash, Wand2 } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'
import { extractVariables, renderTemplate } from './template'
import { cn } from '@/lib/utils'

interface Props {
  node: CanvasNode
}

export function Drawer({ node }: Props) {
  const { updateNodeConfig } = useStudio()
  const config = node.data.config as {
    template?: string
    variables?: Record<string, string>
    presets?: { label: string; template: string }[]
  }
  const template = config.template ?? ''
  const values = config.variables ?? {}
  const presets = config.presets ?? []

  const variables = extractVariables(template)
  const filledCount = variables.filter((v) => (values[v] ?? '').trim() !== '').length
  const previewText = renderTemplate(template, values)

  const setVar = (name: string, val: string) => {
    updateNodeConfig(node.id, { variables: { ...values, [name]: val } })
  }

  const setTemplate = (tpl: string) => {
    // 切模板时保留同名变量值
    const newVars = extractVariables(tpl)
    const nextValues: Record<string, string> = {}
    for (const v of newVars) nextValues[v] = values[v] ?? ''
    updateNodeConfig(node.id, { template: tpl, variables: nextValues })
  }

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-3">
        <div className="flex items-center gap-2 text-indigo-700">
          <ScrollText className="h-4 w-4" />
          <span className="text-xs font-semibold">起点 · Prompt 模板</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          模板里写 <code className="rounded bg-indigo-100 px-1 font-mono">{`{{变量名}}`}</code>{' '}
          作为占位，下方会自动出现对应的输入框。运行时拼接成完整 prompt 文本输出给下游。
        </p>
      </div>

      {presets.length > 0 && (
        <Section title="预设" icon={<Wand2 className="h-3 w-3" />}>
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p.label}
                onClick={() => setTemplate(p.template)}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-[11px] transition',
                  template === p.template
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                    : 'border-stone-200 text-stone-600 hover:border-indigo-300 hover:bg-indigo-50',
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </Section>
      )}

      <Section
        title="模板"
        right={
          <span className="text-[10px] tabular-nums text-stone-400">
            {template.length} 字符
          </span>
        }
      >
        <textarea
          value={template}
          onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setTemplate(e.target.value)}
          rows={6}
          placeholder={'例如：\n围绕主题「{{主题}}」给我 {{数量}} 个爆款选题'}
          className="w-full rounded border border-stone-200 px-2 py-1.5 font-mono text-xs leading-relaxed focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </Section>

      <Section
        title={
          variables.length > 0
            ? `变量 · ${filledCount}/${variables.length}`
            : '变量'
        }
        icon={<Hash className="h-3 w-3" />}
      >
        {variables.length === 0 ? (
          <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-3 text-center text-[10px] text-stone-400">
            模板里还没有 <code className="font-mono">{`{{变量}}`}</code>
          </div>
        ) : (
          <div className="space-y-2">
            {variables.map((v) => {
              const val = values[v] ?? ''
              const filled = val.trim() !== ''
              return (
                <div key={v}>
                  <label className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-stone-700">{v}</span>
                    <span
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        filled ? 'bg-emerald-500' : 'bg-amber-400',
                      )}
                    />
                  </label>
                  <input
                    type="text"
                    value={val}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setVar(v, e.target.value)}
                    placeholder="填入值"
                    className="mt-1 w-full rounded border border-stone-200 px-2 py-1 text-xs focus:border-indigo-400 focus:outline-none"
                  />
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section
        title="预览"
        icon={<Eye className="h-3 w-3" />}
        right={
          <span className="text-[10px] tabular-nums text-indigo-600">
            {previewText.length} 字符
          </span>
        }
      >
        {template ? (
          <div className="rounded border border-indigo-100 bg-indigo-50/40 p-2.5">
            <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-stone-800">
              {previewText}
            </pre>
          </div>
        ) : (
          <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-3 text-center text-[10px] text-stone-400">
            填写模板后这里实时拼接预览
          </div>
        )}
      </Section>

      {node.data.output && (
        <Section title="上次产物" icon={<Sparkles className="h-3 w-3" />}>
          <div className="max-h-40 overflow-auto rounded bg-stone-50 p-2 text-[10px] text-stone-600">
            {(node.data.output as { prompt?: string }).prompt}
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
      <div className="mb-1.5 flex items-center justify-between">
        <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
          {icon}
          {title}
        </span>
        {right}
      </div>
      {children}
    </div>
  )
}
