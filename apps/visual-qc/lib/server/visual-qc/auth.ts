import 'server-only'

import { getCurrentUser } from '@/lib/supabase/server'
import { isSupabaseEnabled } from '@/lib/supabase/is-enabled'

export async function getVisualQcUserId() {
  if (!isSupabaseEnabled()) return 'demo-user'
  const user = await getCurrentUser()
  return user?.id ?? 'anonymous-user'
}
