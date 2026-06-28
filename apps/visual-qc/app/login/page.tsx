/**
 * /login 页面
 * - 邮箱+密码 登录 / 注册（同一表单 toggle）
 * - 登录成功后跳转回 ?next= 或 /
 */
'use client'

import { useState, useEffect, type FormEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Sparkles, Loader2, LogIn, UserPlus, AlertTriangle } from 'lucide-react'
import { getSupabaseClient } from '@/lib/supabase/client'
import { isSupabaseEnabled } from '@/lib/supabase/is-enabled'

type Mode = 'login' | 'signup'

export default function LoginPage() {
  const router = useRouter()
  const params = useSearchParams()
  const next = params.get('next') ?? '/'
  const enabled = isSupabaseEnabled()

  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  // Demo 模式：直接跳转主画布
  useEffect(() => {
    if (!enabled) {
      router.replace(next)
    }
  }, [enabled, next, router])

  if (!enabled) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-stone-50 p-6">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          <AlertTriangle className="mx-auto mb-2 h-5 w-5" />
          Demo 模式启用中，正在跳转主画布…
        </div>
      </main>
    )
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setLoading(true)
    const supabase = getSupabaseClient()
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        router.push(next)
        router.refresh()
      } else {
        const { error, data } = await supabase.auth.signUp({ email, password })
        if (error) throw error
        if (data.user && !data.session) {
          setInfo('注册成功，请到邮箱点击验证链接后再登录。')
        } else if (data.session) {
          router.push(next)
          router.refresh()
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '请求失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-stone-50 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-7 shadow-xl">
        <div className="mb-5 flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-100">
            <Sparkles className="h-5 w-5 text-cyan-700" />
          </span>
          <div>
            <h1 className="text-base font-semibold text-stone-800">镜准</h1>
            <p className="text-[11px] text-stone-500">JINGZHUN · 电商视觉运营 Copilot</p>
          </div>
        </div>

        <h2 className="mb-1 text-lg font-semibold text-stone-800">
          {mode === 'login' ? '登录' : '注册'}
        </h2>
        <p className="mb-5 text-xs text-stone-500">
          {mode === 'login' ? '欢迎回来' : '开始配置你的镜准工作台'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-stone-600">邮箱</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              className="mt-1 w-full rounded-md border border-stone-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-stone-600">密码</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className="mt-1 w-full rounded-md border border-stone-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              placeholder={mode === 'signup' ? '至少 6 位' : ''}
            />
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
          {info && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              {info}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-orange-500 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === 'login' ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {mode === 'login' ? '登录' : '注册'}
          </button>
        </form>

        <button
          onClick={() => {
            setMode((m) => (m === 'login' ? 'signup' : 'login'))
            setError(null)
            setInfo(null)
          }}
          className="mt-4 w-full text-center text-xs text-stone-500 hover:text-orange-600"
        >
          {mode === 'login' ? '还没有账号？点此注册' : '已有账号？返回登录'}
        </button>
      </div>
    </main>
  )
}
