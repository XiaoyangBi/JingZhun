/**
 * GET  /api/templates       列出当前用户的模板（id/name/description/tags/updated_at）
 * POST /api/templates       保存当前画布为新模板
 *   body: { name, description?, tags?, graph: { nodes, edges } }
 */
import { NextResponse, type NextRequest } from 'next/server'
import { getSupabaseServer } from '@/lib/supabase/server'

export const runtime = 'nodejs'

export async function GET() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { data, error } = await supabase
    .from('templates')
    .select('id, name, description, tags, updated_at, created_at')
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(100)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ templates: data ?? [] })
}

export async function POST(req: NextRequest) {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  let body: { name?: string; description?: string; tags?: string[]; graph?: unknown }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'bad json' }, { status: 400 })
  }
  if (!body.name?.trim()) {
    return NextResponse.json({ error: '请填写模板名' }, { status: 400 })
  }
  if (!body.graph || typeof body.graph !== 'object') {
    return NextResponse.json({ error: 'graph 必填' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('templates')
    .insert({
      owner_id: user.id,
      name: body.name.trim(),
      description: body.description?.trim() || null,
      tags: body.tags ?? [],
      graph: body.graph,
    })
    .select('id, name, description, tags, updated_at, created_at')
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ template: data })
}
