/**
 * 工作流运行器（前端 → /api/run-node → 本地 bl 子进程）
 * 数据流：
 *   1. 前端拓扑排序节点
 *   2. 逐节点：collectInput 聚合上游产物 → POST /api/run-node → 写回 store
 *   3. 失败时停在出错节点
 *
 * v0.2 上 Vercel 时：API 路由内部把 spawn bl 换成 fetch DashScope
 */
import { useStudio, type CanvasNode } from './store'

interface ApiResult {
  ok: boolean
  output?: Record<string, unknown>
  error?: { code: string; message: string }
}

export async function runWorkflow() {
  const { resetAll } = useStudio.getState()
  resetAll()
  await sleep(120)

  const { nodes, edges } = useStudio.getState()
  const order = topoSort(
    nodes.map((n) => n.id),
    edges.map((e) => [e.source, e.target] as [string, string]),
  )

  for (const id of order) {
    const node = useStudio.getState().nodes.find((n) => n.id === id)
    if (!node || node.data.locked) continue

    useStudio.getState().updateNodeStatus(id, 'running')

    const input = collectInput(id)
    const result = await callApi(node, input)

    if (result.ok && result.output) {
      useStudio.getState().updateNodeStatus(id, 'done', result.output)
      await sleep(80)
    } else if (result.error?.code === 'AWAITING_REVIEW') {
      const upstreamPayload = collectInput(id)
      useStudio.getState().updateNodeStatus(id, 'awaiting_review', { data: upstreamPayload })
      console.info('[runner] paused at review node:', node.data.kind, id)
      break
    } else {
      const errInfo = result.error ?? { code: 'UNKNOWN', message: '未知错误' }
      useStudio.getState().updateNodeError(id, errInfo)
      console.error(
        `[runner] ${node.data.kind} (${id}) failed:`,
        errInfo.code,
        '-',
        errInfo.message,
      )
      break
    }
  }
}

async function callApi(node: CanvasNode, input: Record<string, unknown>): Promise<ApiResult> {
  try {
    const res = await fetch('/api/run-node', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: node.data.kind,
        input,
        config: node.data.config,
      }),
    })
    if (!res.ok) {
      return {
        ok: false,
        error: { code: `HTTP_${res.status}`, message: await res.text() },
      }
    }
    return (await res.json()) as ApiResult
  } catch (err) {
    return {
      ok: false,
      error: {
        code: 'NETWORK',
        message: err instanceof Error ? err.message : String(err),
      },
    }
  }
}

/**
 * 收集上游节点输出 → 当前节点 input
 *
 * 语义：
 *   - sourceHandle 决定从上游 output 的哪个键取值
 *   - targetHandle 决定写入下游 input 的哪个键
 *
 * 示例：
 *   PromptTemplate.output = { prompt: "..." }
 *   边 source=prompt, target=input  →  TopicSearch.input.input = "..."
 */
function collectInput(nodeId: string): Record<string, unknown> {
  const { nodes, edges } = useStudio.getState()
  const incoming = edges.filter((e) => e.target === nodeId)
  const input: Record<string, unknown> = {}

  for (const edge of incoming) {
    const source = nodes.find((n) => n.id === edge.source)
    if (!source?.data.output) continue
    const out = source.data.output as Record<string, unknown>
    const sourceKey = edge.sourceHandle
    const targetKey = edge.targetHandle ?? edge.sourceHandle

    let value: unknown
    if (sourceKey && out[sourceKey] !== undefined) {
      value = out[sourceKey]
    } else if (Object.keys(out).length === 1) {
      // 上游只有一个产物字段：直接拿它
      value = out[Object.keys(out)[0]!]
    } else {
      // 找不到匹配端口：合并所有字段
      Object.assign(input, out)
      continue
    }

    if (targetKey) {
      input[targetKey] = value
    } else {
      Object.assign(input, out)
    }
  }
  return input
}

function topoSort(nodeIds: string[], edges: [string, string][]): string[] {
  const inDeg = new Map<string, number>(nodeIds.map((id) => [id, 0]))
  const adj = new Map<string, string[]>(nodeIds.map((id) => [id, []]))
  for (const [s, t] of edges) {
    adj.get(s)?.push(t)
    inDeg.set(t, (inDeg.get(t) ?? 0) + 1)
  }
  const queue: string[] = []
  inDeg.forEach((d, id) => d === 0 && queue.push(id))
  const order: string[] = []
  while (queue.length) {
    const id = queue.shift()!
    order.push(id)
    for (const next of adj.get(id) ?? []) {
      inDeg.set(next, (inDeg.get(next) ?? 0) - 1)
      if (inDeg.get(next) === 0) queue.push(next)
    }
  }
  return order
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
