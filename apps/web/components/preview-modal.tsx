/**
 * 全局预览 Modal
 * 两种模式：
 *  - image: 全屏 lightbox（黑底，点击外部关闭）
 *  - panel: 居中弹窗，可放任意 React 内容（标题 + 滚动正文）
 *
 * 用法：
 *   const open = usePreview(s => s.open)
 *   open({ image: '/foo.png' })
 *   open({ title: '分镜 #2', content: <SceneDetail page={p} /> })
 */
'use client'

import { create } from 'zustand'
import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface OpenImageOpts {
  image: string
  alt?: string
}

interface OpenPanelOpts {
  title?: string
  content: ReactNode
  width?: string
}

interface PreviewState {
  /** 当前打开的预览（null = 未开启） */
  current:
    | { type: 'image'; image: string; alt?: string }
    | { type: 'panel'; title?: string; content: ReactNode; width?: string }
    | null
  open: (opts: OpenImageOpts | OpenPanelOpts) => void
  close: () => void
}

export const usePreview = create<PreviewState>((set) => ({
  current: null,
  open: (opts) => {
    if ('image' in opts) {
      set({ current: { type: 'image', image: opts.image, alt: opts.alt } })
    } else {
      set({
        current: {
          type: 'panel',
          title: opts.title,
          content: opts.content,
          width: opts.width,
        },
      })
    }
  },
  close: () => set({ current: null }),
}))

export function PreviewModal() {
  const { current, close } = usePreview()

  useEffect(() => {
    if (!current) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', handler)
    // 锁滚 + 防滚穿
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = ''
    }
  }, [current, close])

  if (!current) return null

  if (current.type === 'image') {
    return (
      <div
        onClick={close}
        className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center bg-black/85 p-6 backdrop-blur-sm"
      >
        <button
          onClick={close}
          className="absolute right-4 top-4 rounded-full bg-white/20 p-2 text-white transition hover:bg-white/40"
          title="关闭 (Esc)"
        >
          <X className="h-5 w-5" />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.image}
          alt={current.alt ?? 'preview'}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[90vh] max-w-[92vw] cursor-default rounded-lg shadow-2xl"
        />
      </div>
    )
  }

  // panel
  return (
    <div
      onClick={close}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-6 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85vh] w-full flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
        style={{ maxWidth: current.width ?? '720px' }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-stone-200 px-5 py-3">
          <h2 className="text-base font-semibold text-stone-800">
            {current.title ?? '详情'}
          </h2>
          <button
            onClick={close}
            className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700"
            title="关闭 (Esc)"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div
          onWheel={(e) => e.stopPropagation()}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 text-sm leading-relaxed"
        >
          {current.content}
        </div>
      </div>
    </div>
  )
}
