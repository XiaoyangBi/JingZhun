/**
 * 节点执行器（服务端薄分发层）
 * 真正的执行逻辑分散在 features/nodes/<kind>/execute.ts
 *
 * 这里只做：取节点 → 调 execute → 包装成统一返回结构
 */
import type { NodeKind } from '@maidan/types'
import { getExecuteFn } from '@/features/nodes/server-registry'

export interface ExecuteRequest {
  kind: NodeKind
  input: Record<string, unknown>
  config: Record<string, unknown>
}

export type ExecuteResult =
  | { ok: true; output: Record<string, unknown> }
  | { ok: false; error: { code: string; message: string } }

export async function executeNodeServer(req: ExecuteRequest): Promise<ExecuteResult> {
  const fn = getExecuteFn(req.kind)
  if (!fn) {
    return {
      ok: false,
      error: { code: 'NO_EXECUTOR', message: `节点 ${req.kind} 未实现执行器` },
    }
  }

  try {
    const output = await fn({ input: req.input ?? {}, config: req.config ?? {} })
    return { ok: true, output }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    const code = (err as { code?: string }).code ?? 'NODE_EXEC_FAILED'
    return { ok: false, error: { code, message } }
  }
}
