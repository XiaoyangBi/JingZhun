/**
 * POST /api/run-node
 * body: { kind, input, config }
 * 200:  { ok: true, output }
 * 200:  { ok: false, error: { code, message } }   （业务错误，不抛 500）
 */
import { NextRequest, NextResponse } from 'next/server'
import { executeNodeServer, type ExecuteRequest } from '@/lib/server/execute-node'

export const runtime = 'nodejs'
export const maxDuration = 180

export async function POST(req: NextRequest) {
  let body: ExecuteRequest
  try {
    body = (await req.json()) as ExecuteRequest
  } catch {
    return NextResponse.json(
      { ok: false, error: { code: 'BAD_JSON', message: '请求体不是合法 JSON' } },
      { status: 400 },
    )
  }

  if (!body?.kind) {
    return NextResponse.json(
      { ok: false, error: { code: 'MISSING_KIND', message: '缺少 kind 字段' } },
      { status: 400 },
    )
  }

  const result = await executeNodeServer({
    kind: body.kind,
    input: body.input ?? {},
    config: body.config ?? {},
  })

  return NextResponse.json(result)
}
