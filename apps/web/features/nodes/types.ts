/**
 * 节点插件统一接口
 *
 * 每个节点都是一个 NodeModule，包含：
 *  - definition: 元数据（label/inputs/outputs/category/默认配置）
 *  - canvas:     画布上的节点 UI 组件（client）
 *  - drawer:     详情抽屉 UI 组件（client）
 *  - execute:    服务端执行器（server only，可选）
 *
 * 客户端 registry / 服务端 registry 各自只 import 对应字段，
 * 这样 server-only 的代码不会带进客户端 bundle。
 */
import type { ComponentType } from 'react'
import type { NodeProps } from '@xyflow/react'
import type { NodeDefinition, NodeKind } from '@maidan/types'
import type { CanvasNode } from '@/lib/store'

/* ------------------------------------------------------------------ */
/* 客户端：画布节点 + 抽屉                                               */
/* ------------------------------------------------------------------ */
export interface NodeClientModule {
  definition: NodeDefinition
  Canvas: ComponentType<NodeProps>
  Drawer: ComponentType<{ node: CanvasNode }>
}

/* ------------------------------------------------------------------ */
/* 服务端：执行器                                                       */
/* ------------------------------------------------------------------ */
export interface NodeExecuteContext {
  input: Record<string, unknown>
  config: Record<string, unknown>
}

export type NodeExecuteFn = (ctx: NodeExecuteContext) => Promise<Record<string, unknown>>

export interface NodeServerModule {
  kind: NodeKind
  execute: NodeExecuteFn
}

/* ------------------------------------------------------------------ */
/* 工具：保留特殊错误码（让 runner 识别 awaiting_review 等）             */
/* ------------------------------------------------------------------ */
export class NodeAwaitingReviewError extends Error {
  code = 'AWAITING_REVIEW'
  constructor(message = '等待人工审核') {
    super(message)
  }
}
