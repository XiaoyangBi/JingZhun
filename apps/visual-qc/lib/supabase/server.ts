/**
 * 服务端 Supabase（Route Handlers / Server Components 用）
 * 必须在请求作用域内创建（cookies() 是动态 API）
 */
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function getSupabaseServer() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // Server Component 调用 cookies().set 会抛错，忽略即可（此时只读）
          }
        },
      },
    },
  )
}

/**
 * 获取当前登录用户，未登录返回 null
 */
export async function getCurrentUser() {
  const supabase = await getSupabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}
