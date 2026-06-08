/**
 * 通用兜底抽屉
 * 仅展示元信息 + JSON 产物，不做专属交互
 */
'use client'

import type { CanvasNode } from '@/lib/store'
import { getDefinition } from './registry'

export function GenericDrawer({ node }: { node: CanvasNode }) {
  const def = getDefinition(node.data.kind)

  return (
    <div className="space-y-4 text-sm">
      <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
        <div className="text-xs font-semibold text-stone-700">{def.label}</div>
        <p className="mt-1 text-xs leading-relaxed text-stone-600">{def.description}</p>
      </div>

      <Section title="端口">
        <div className="space-y-1.5 text-xs">
          {def.inputs.length > 0 && (
            <div>
              <div className="font-medium text-stone-500">输入</div>
              {def.inputs.map((p) => (
                <div key={p.name} className="flex items-center gap-2 pl-2">
                  <span className="font-mono text-stone-700">{p.name}</span>
                  <span className="text-stone-400">{p.type}</span>
                </div>
              ))}
            </div>
          )}
          {def.outputs.length > 0 && (
            <div>
              <div className="font-medium text-stone-500">输出</div>
              {def.outputs.map((p) => (
                <div key={p.name} className="flex items-center gap-2 pl-2">
                  <span className="font-mono text-stone-700">{p.name}</span>
                  <span className="text-stone-400">{p.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Section>

      {node.data.output && (
        <Section title="产物">
          <pre className="max-h-64 overflow-auto rounded-md bg-stone-50 p-2 text-[10px] leading-relaxed text-stone-700">
            {JSON.stringify(node.data.output, null, 2)}
          </pre>
        </Section>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-400">
        {title}
      </div>
      {children}
    </div>
  )
}
