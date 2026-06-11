/**
 * Next.js 中间件：未登录用户访问受保护路由时重定向到 /login
 *
 * 受保护：/ （Studio 主画布）+ /api/run-node + /api/upload-image
 * 公开：/login、/api/auth/*、静态资源、_next 内部资源
 */
import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { isSupabaseEnabled } from './lib/supabase/is-enabled'

const PUBLIC_PATHS = ['/login', '/api/auth']

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  // Supabase 未配置：全部放行（Demo 模式 / 离线开箱即用）
  if (!isSupabaseEnabled()) {
    return NextResponse.next()
  }

  // 静态/Next 内部资源直接放行
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/uploads') ||
    pathname.startsWith('/generated') ||
    pathname.startsWith('/favicon') ||
    PUBLIC_PATHS.some((p) => pathname.startsWith(p))
  ) {
    return NextResponse.next()
  }

  // 同步 supabase auth cookies + 取当前 user
  const res = NextResponse.next()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) => res.cookies.set(name, value, options)),
      },
    },
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    // API 路由：返回 401 JSON，让前端处理
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    // 页面：重定向到 /login
    const url = req.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('next', pathname)
    return NextResponse.redirect(url)
  }

  return res
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|uploads/|generated/).*)'],
}
