/**
 * 节点配置抽屉：右侧弹出
 * - 抽屉内独立滚动（min-h-0 + overflow-y-auto + overscroll-contain）
 * - 字号整体提升一档（base text-[13px]，标题 text-sm）
 */
'use client'

import { X } from 'lucide-react'
import { getDefinition, getDrawer } from '@/features/nodes/registry'
import { useStudio, type CanvasNode } from '@/lib/store'

export function ConfigDrawer() {
  const { nodes, selectedNodeId, setSelected } = useStudio()
  const node = nodes.find((n: CanvasNode) => n.id === selectedNodeId)

  if (!node) return null
  const def = getDefinition(node.data.kind)
  const Drawer = getDrawer(node.data.kind)

  return (
    <aside className="flex h-full w-[26rem] min-h-0 shrink-0 flex-col border-l border-stone-200 bg-white shadow-sm">
      {/* 头部固定 */}
      <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-4 py-3">
        <div>
          <div className="text-xs text-stone-500">{def.category}</div>
          <h2 className="text-base font-semibold text-stone-800">{def.label}</h2>
        </div>
        <button
          onClick={() => setSelected(null)}
          className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* 内容滚动区：min-h-0 让 flex 子项允许 overflow，
          onWheel.stopPropagation 阻止滚轮冒泡到 ReactFlow（不缩放/不平移画布）
          overscroll-contain 在已到顶/底时也不会传染 body */}
      <div
        data-config-drawer
        onWheel={(e) => e.stopPropagation()}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 text-[13px] leading-relaxed"
      >
        <Drawer node={node} />
      </div>
    </aside>
  )
}
