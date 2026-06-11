/**
 * Supabase 是否启用：环境变量未配置时整套登录/持久化都禁用
 * 客户端、middleware、API 路由都用同一函数判断
 */
export function isSupabaseEnabled(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  return !!(url && anon && url.startsWith('http') && anon.length > 10)
}
