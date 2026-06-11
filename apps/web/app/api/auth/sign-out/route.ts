/**
 * POST /api/auth/sign-out
 * 清除 supabase auth cookies 后重定向到 /login
 */
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { isSupabaseEnabled } from '@/lib/supabase/is-enabled'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  if (!isSupabaseEnabled()) return NextResponse.json({ ok: true, demo: true })
  const res = NextResponse.json({ ok: true })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) =>
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
      },
    },
  )
  await supabase.auth.signOut()
  return res
}
