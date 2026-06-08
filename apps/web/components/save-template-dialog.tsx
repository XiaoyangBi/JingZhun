/**
 * 保存模板对话框
 * 触发：顶栏「保存模板」按钮
 * 提交后写入 Supabase，刷新「我的模板」列表
 */
'use client'

import { useState, type FormEvent } from 'react'
import { X, Loader2, Save } from 'lucide-react'
import { useStudio } from '@/lib/store'

interface Props {
  open: boolean
  onClose: () => void
  onSaved: () => void
  defaultName?: string
  defaultDescription?: string
  templateId?: string         // 传入 = 更新模式；否则 = 新建
}

export function SaveTemplateDialog({
  open,
  onClose,
  onSaved,
  defaultName,
  defaultDescription,
  templateId,
}: Props) {
  const { nodes, edges } = useStudio()
  const [name, setName] = useState(defaultName ?? '')
  const [description, setDescription] = useState(defaultDescription ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) return null

  const isUpdate = !!templateId

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const url = isUpdate ? `/api/templates/${templateId}` : '/api/templates'
      const method = isUpdate ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          graph: { nodes, edges },
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? '保存失败')
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/45 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-xl border border-stone-200 bg-white p-5 shadow-2xl"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-stone-800">
            {isUpdate ? '更新模板' : '保存为模板'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-stone-600">名称 *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              autoFocus
              className="mt-1 w-full rounded-md border border-stone-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              placeholder="例如：减脂餐选题流"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600">描述</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={300}
              className="mt-1 w-full rounded-md border border-stone-200 px-3 py-2 text-xs focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              placeholder="可选：这条工作流是给谁用的、解决什么问题"
            />
          </div>

          <div className="rounded bg-stone-50 px-3 py-2 text-[11px] text-stone-500">
            将保存当前画布：<span className="font-mono text-stone-700">{nodes.length}</span> 个节点 ·{' '}
            <span className="font-mono text-stone-700">{edges.length}</span> 条连线
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            {isUpdate ? '更新' : '保存'}
          </button>
        </div>
      </form>
    </div>
  )
}
