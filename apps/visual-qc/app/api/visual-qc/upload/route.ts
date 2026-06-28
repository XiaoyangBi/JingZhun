import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
import { randomBytes } from 'node:crypto'

export const runtime = 'nodejs'
export const maxDuration = 60

const UPLOAD_DIR = resolve(process.cwd(), 'public', 'uploads', 'visual-qc')
const ALLOWED_EXT = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.mov', '.webm']

function reportDebug(hypothesisId: string, location: string, msg: string, data?: Record<string, unknown>) {
  // #region debug-point C:server-upload-report
  fetch('http://127.0.0.1:7777/event', {
    method: 'POST',
    body: JSON.stringify({
      sessionId: 'visual-qc-fetch',
      runId: 'pre-fix',
      hypothesisId,
      location,
      msg: `[DEBUG] ${msg}`,
      data: data ?? {},
      ts: Date.now(),
    }),
  }).catch(() => {})
  // #endregion
}

function safeExt(filename: string, type: string) {
  const ext = extname(filename).toLowerCase()
  if (ALLOWED_EXT.includes(ext)) return ext
  return type.startsWith('video/') ? '.mp4' : '.png'
}

export async function POST(req: NextRequest) {
  // #region debug-point C:upload-enter
  reportDebug('C', 'upload/route.ts:POST', 'upload route entered')
  // #endregion
  const form = await req.formData().catch(() => null)
  if (!form) {
    return NextResponse.json({ error: '请使用 multipart/form-data 上传文件' }, { status: 400 })
  }

  const file = form.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: '缺少 file 文件字段' }, { status: 400 })
  }

  if (file.size > 120 * 1024 * 1024) {
    return NextResponse.json({ error: '文件超过 120MB 限制' }, { status: 413 })
  }

  // #region debug-point C:upload-file-ready
  reportDebug('C', 'upload/route.ts:POST', 'upload file parsed', {
    name: file.name,
    type: file.type,
    size: file.size,
  })
  // #endregion
  await mkdir(UPLOAD_DIR, { recursive: true })
  const ext = safeExt(file.name, file.type)
  const id = `${Date.now()}_${randomBytes(4).toString('hex')}`
  const fileName = `${id}${ext}`
  const absPath = resolve(UPLOAD_DIR, fileName)
  const buffer = Buffer.from(await file.arrayBuffer())

  // #region debug-point C:upload-write-start
  reportDebug('C', 'upload/route.ts:POST', 'start write uploaded file', { absPath })
  // #endregion
  await writeFile(absPath, buffer)
  // #region debug-point C:upload-write-done
  reportDebug('C', 'upload/route.ts:POST', 'uploaded file written', { absPath })
  // #endregion

  return NextResponse.json({
    asset: {
      url: `/uploads/visual-qc/${fileName}`,
      path: absPath,
      name: file.name,
      mimeType: file.type || 'application/octet-stream',
      size: file.size,
      type: file.type.startsWith('video/') ? 'video' : 'image',
    },
  })
}
