import type { Metadata } from 'next'
import './globals.css'
import { PreviewModal } from '@/components/preview-modal'

export const metadata: Metadata = {
  title: 'Maidan-Studio · 麦当 AI 自媒体助手',
  description: '节点式 AI 工作流编辑器',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <PreviewModal />
      </body>
    </html>
  )
}
