/**
 * 客户端 Supabase（浏览器/Client Components 用）
 * 单例化避免每次 render 新建连接
 */
import { createBrowserClient } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

let _client: SupabaseClient | null = null

export function getSupabaseClient(): SupabaseClient {
  if (_client) return _client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !anon) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY 未配置')
  }
  _client = createBrowserClient(url, anon)
  return _client
}
