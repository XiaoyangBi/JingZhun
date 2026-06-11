/**
 * 顶栏右上角用户菜单：邮箱头像 + 退出
 * 不阻塞 Studio 渲染：未登录态什么都不显示（middleware 已经会重定向）
 */
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut, Loader2, UserCircle2 } from 'lucide-react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { isSupabaseEnabled } from '@/lib/supabase/is-enabled'

export function UserMenu() {
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Demo 模式（Supabase 未配置）
  const demoMode = !isSupabaseEnabled()

  useEffect(() => {
    if (demoMode) return
    const supabase = getSupabaseClient()
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user?.email ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [demoMode])

  // Demo 模式提示
  if (demoMode) {
    return (
      <div
        className="flex items-center gap-1.5 rounded-md bg-stone-50 px-2 py-1 text-[11px] text-stone-500"
        title="未配置 NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY，登录与云端模板已禁用"
      >
        <UserCircle2 className="h-3.5 w-3.5" />
        访客模式
      </div>
    )
  }

  if (!email) return null

  async function handleSignOut() {
    setBusy(true)
    await fetch('/api/auth/sign-out', { method: 'POST' })
    setBusy(false)
    router.push('/login')
    router.refresh()
  }

  const initial = email.charAt(0).toUpperCase()

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2 rounded-md bg-stone-50 px-2 py-1">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-orange-200 text-[10px] font-bold text-orange-700">
          {initial}
        </span>
        <span className="max-w-[160px] truncate text-[11px] text-stone-700">{email}</span>
      </div>
      <button
        onClick={handleSignOut}
        disabled={busy}
        className="flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
        title="退出登录"
      >
        {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <LogOut className="h-3.5 w-3.5" />}
        退出
      </button>
    </div>
  )
}
