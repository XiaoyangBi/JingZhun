import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: '镜准 · 商品视觉质检与自动改稿',
  description: '镜准，面向电商素材的视觉诊断与改稿应用',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
