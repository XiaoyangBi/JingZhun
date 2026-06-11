/**
 * 顶栏「我的模板」下拉
 *  - 列出当前用户保存的模板
 *  - 点击 → 加载到画布
 *  - 悬停每条 → 显示重命名 / 删除按钮
 *  - 顶部「+ 保存当前画布」入口（触发 SaveTemplateDialog）
 */
'use client'

import { useEffect, useState } from 'react'
import { Library, Save, Trash2, Loader2, ChevronDown, Plus, Cloud } from 'lucide-react'
import { useStudio } from '@/lib/store'
import { cn } from '@/lib/utils'
import { isSupabaseEnabled } from '@/lib/supabase/is-enabled'
import { SaveTemplateDialog } from './save-template-dialog'

interface SavedTemplate {
  id: string
  name: string
  description: string | null
  tags: string[] | null
  updated_at: string
}

export function MyTemplatesMenu() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<SavedTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [showSave, setShowSave] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(null)
  const { setNodes, setEdges, setSelected } = useStudio()
  const enabled = isSupabaseEnabled()

  async function refresh() {
    setLoading(true)
    try {
      const res = await fetch('/api/templates')
      if (!res.ok) return
      const json = (await res.json()) as { templates: SavedTemplate[] }
      setItems(json.templates)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) void refresh()
  }, [open])

  async function handleLoad(id: string) {
    const res = await fetch(`/api/templates/${id}`)
    if (!res.ok) return
    const json = (await res.json()) as {
      template: { graph: { nodes: unknown; edges: unknown } }
    }
    const graph = json.template.graph
    setNodes(JSON.parse(JSON.stringify(graph.nodes)) as never)
    setEdges(JSON.parse(JSON.stringify(graph.edges)) as never)
    setSelected(null)
    setActiveId(id)
    setOpen(false)
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`确定删除「${name}」？此操作不可撤销`)) return
    const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setItems((arr) => arr.filter((t) => t.id !== id))
      if (activeId === id) setActiveId(null)
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        disabled={!enabled}
        title={enabled ? '我的模板' : '未配置 Supabase，云端模板已禁用'}
        className={cn(
          'flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-stone-50',
          enabled ? 'text-stone-700' : 'cursor-not-allowed text-stone-300',
        )}
      >
        <Library className="h-3.5 w-3.5" />
        我的模板
        {!enabled && <Cloud className="h-3 w-3 opacity-40" />}
        {enabled && <ChevronDown className={cn('h-3 w-3 transition', open && 'rotate-180')} />}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-1 w-80 rounded-md border border-stone-200 bg-white shadow-lg">
            <div className="border-b border-stone-200 p-2">
              <button
                onClick={() => {
                  setOpen(false)
                  setShowSave(true)
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
              >
                <Plus className="h-3.5 w-3.5" />
                保存当前画布为新模板
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto overscroll-contain p-1">
              {loading ? (
                <div className="flex items-center justify-center py-8 text-stone-400">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
              ) : items.length === 0 ? (
                <div className="py-8 text-center text-xs text-stone-400">
                  还没有保存的模板，先点上方按钮
                </div>
              ) : (
                items.map((t) => (
                  <div
                    key={t.id}
                    className={cn(
                      'group/item flex items-start gap-2 rounded px-2 py-2 transition hover:bg-stone-50',
                      activeId === t.id && 'bg-orange-50',
                    )}
                  >
                    <button
                      onClick={() => handleLoad(t.id)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="line-clamp-1 text-xs font-semibold text-stone-800">
                        {t.name}
                      </div>
                      {t.description && (
                        <div className="line-clamp-1 text-[10px] text-stone-500">
                          {t.description}
                        </div>
                      )}
                      <div className="mt-0.5 text-[10px] text-stone-400">
                        {new Date(t.updated_at).toLocaleString('zh-CN')}
                      </div>
                    </button>
                    <button
                      onClick={() => handleDelete(t.id, t.name)}
                      className="opacity-0 transition group-hover/item:opacity-100 rounded p-1 text-stone-400 hover:bg-red-50 hover:text-red-600"
                      title="删除"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      <SaveTemplateDialog
        open={showSave}
        onClose={() => setShowSave(false)}
        onSaved={() => {
          void refresh()
          setOpen(true)
        }}
      />
    </div>
  )
}

export function SaveTemplateButton() {
  const [show, setShow] = useState(false)
  const enabled = isSupabaseEnabled()

  return (
    <>
      <button
        onClick={() => setShow(true)}
        disabled={!enabled}
        title={enabled ? '保存当前画布为模板' : '未配置 Supabase，云端保存已禁用'}
        className={cn(
          'flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium',
          enabled ? 'text-stone-700 hover:bg-stone-50' : 'cursor-not-allowed text-stone-300',
        )}
      >
        <Save className="h-3.5 w-3.5" />
        保存模板
      </button>
      {enabled && (
        <SaveTemplateDialog
          open={show}
          onClose={() => setShow(false)}
          onSaved={() => {
            window.dispatchEvent(new CustomEvent('template-saved'))
          }}
        />
      )}
    </>
  )
}
