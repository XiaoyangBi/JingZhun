/**
 * POST /api/upload-image
 * multipart/form-data, field: file
 * 把图片存到 apps/web/public/uploads/，返回前端 URL + 服务器绝对路径
 */
import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { randomBytes } from 'node:crypto'

export const runtime = 'nodejs'
export const maxDuration = 60

const UPLOAD_DIR = resolve(process.cwd(), 'public', 'uploads')

function safeExt(filename: string): string {
  const ext = extname(filename).toLowerCase()
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) return ext
  return '.png'
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null)
  if (!form) {
    return NextResponse.json({ error: '请用 multipart/form-data 提交' }, { status: 400 })
  }
  const file = form.get('file') as File | null
  if (!file) {
    return NextResponse.json({ error: '缺少 file 字段' }, { status: 400 })
  }
  if (file.size > 20 * 1024 * 1024) {
    return NextResponse.json({ error: '文件超过 20MB' }, { status: 413 })
  }

  await mkdir(UPLOAD_DIR, { recursive: true })

  const ext = safeExt(file.name)
  const id = `${Date.now()}_${randomBytes(4).toString('hex')}`
  const fname = `${id}${ext}`
  const absPath = resolve(UPLOAD_DIR, fname)
  const buf = Buffer.from(await file.arrayBuffer())
  await writeFile(absPath, buf)

  return NextResponse.json({
    url: `/uploads/${fname}`,
    path: absPath,
    name: file.name,
    size: file.size,
  })
}
