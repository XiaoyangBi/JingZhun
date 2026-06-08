'use client'

import type { ChangeEvent } from 'react'
import { Image as ImageIcon, Upload } from 'lucide-react'
import type { CanvasNode } from '@/lib/store'
import { useStudio } from '@/lib/store'

interface Props {
  node: CanvasNode
}

export function Drawer({ node }: Props) {
  const { updateNodeConfig } = useStudio()
  const config = node.data.config as {
    url?: string
    path?: string
    name?: string
    width?: number
    height?: number
    size?: number
  }

  const handleFile = async (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload-image', { method: 'POST', body: fd })
    if (!res.ok) {
      alert('上传失败')
      return
    }
    const data = (await res.json()) as {
      url: string
      path: string
      name: string
      size: number
    }
    updateNodeConfig(node.id, data)
  }

  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) void handleFile(f)
  }

  return (
    <div className="space-y-5 text-sm">
      <div className="rounded-lg border border-pink-100 bg-pink-50/50 p-3">
        <div className="flex items-center gap-2 text-pink-700">
          <ImageIcon className="h-4 w-4" />
          <span className="text-xs font-semibold">图片输入</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
          作为 IP 形象、参考图或素材图。支持画布拖入或这里手动选择。
        </p>
      </div>

      {config.url ? (
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={config.url}
            alt={config.name ?? 'image'}
            className="w-full rounded-md border border-stone-200 shadow-sm"
          />
          <div className="mt-1 flex items-center justify-between text-[10px] text-stone-500">
            <span className="line-clamp-1">{config.name}</span>
            <span className="tabular-nums text-stone-400">
              {(config.width ?? 0)}×{(config.height ?? 0)} · {((config.size ?? 0) / 1024).toFixed(0)} KB
            </span>
          </div>
        </div>
      ) : (
        <div className="rounded border border-dashed border-stone-300 p-4 text-center">
          <Upload className="mx-auto h-5 w-5 text-stone-400" />
          <div className="mt-1.5 text-[11px] text-stone-500">尚未上传图片</div>
        </div>
      )}

      <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 hover:border-pink-300 hover:bg-pink-50">
        <Upload className="h-3.5 w-3.5" />
        {config.url ? '换一张' : '选择图片'}
        <input type="file" accept="image/*" onChange={onChange} className="hidden" />
      </label>

      <div className="rounded bg-stone-50 p-2 text-[10px] leading-relaxed text-stone-500">
        <div>
          <span className="font-mono text-stone-700">url</span>：{config.url || '（空）'}
        </div>
        {config.path && config.path !== config.url && (
          <div className="mt-0.5">
            <span className="font-mono text-stone-700">path</span>：{config.path}
          </div>
        )}
      </div>
    </div>
  )
}
