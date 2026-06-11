/**
 * GET    /api/templates/[id]  获取完整模板（含 graph）
 * PATCH  /api/templates/[id]  更新名称/描述/graph
 * DELETE /api/templates/[id]  删除
 */
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'
import { isSupabaseEnabled } from '@/lib/supabase/is-enabled'

export const runtime = 'nodejs'

interface Ctx {
  params: Promise<{ id: string }>
}

const NOT_CONFIGURED = NextResponse.json(
  { error: 'Supabase 未配置（Demo 模式）' },
  { status: 503 },
)

export async function GET(_req: NextRequest, { params }: Ctx) {
  if (!isSupabaseEnabled()) return NOT_CONFIGURED
  const { id } = await params
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { data, error } = await supabase
    .from('templates')
    .select('*')
    .eq('id', id)
    .eq('owner_id', user.id)
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 404 })
  return NextResponse.json({ template: data })
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  if (!isSupabaseEnabled()) return NOT_CONFIGURED
  const { id } = await params
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  let body: { name?: string; description?: string; tags?: string[]; graph?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 })
  }

  const patch: Record<string, unknown> = {}
  if (typeof body.name === 'string' && body.name.trim()) patch.name = body.name.trim()
  if ('description' in body) patch.description = body.description?.trim() || null
  if (Array.isArray(body.tags)) patch.tags = body.tags
  if (body.graph) patch.graph = body.graph
  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: '无可更新字段' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('templates')
    .update(patch)
    .eq('id', id)
    .eq('owner_id', user.id)
    .select('id, name, description, tags, updated_at')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ template: data })
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  if (!isSupabaseEnabled()) return NOT_CONFIGURED
  const { id } = await params
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  const { error } = await supabase
    .from('templates')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
