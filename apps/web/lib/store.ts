/**
 * 全局画布状态：节点 / 边 / 运行状态
 * 抄自 React Flow 官方 example，只做最小调整
 */
import { create } from 'zustand'
import {
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
} from '@xyflow/react'
import type { NodeData, NodeKind, NodeStatus } from '@maidan/types'
import { initialNodes, initialEdges, getTemplate, DEFAULT_TEMPLATE_ID } from './initial-graph'

export type CanvasNode = Node<NodeData>

interface StudioState {
  nodes: CanvasNode[]
  edges: Edge[]
  selectedNodeId: string | null
  currentTemplateId: string

  // mutators
  onNodesChange: (changes: NodeChange<CanvasNode>[]) => void
  onEdgesChange: (changes: EdgeChange[]) => void
  onConnect: (connection: Connection) => void
  setSelected: (id: string | null) => void
  setNodes: (nodes: CanvasNode[]) => void
  setEdges: (edges: Edge[]) => void
  updateNodeStatus: (id: string, status: NodeStatus, output?: Record<string, unknown>) => void
  updateNodeError: (id: string, error: { code: string; message: string }) => void
  updateNodeConfig: (id: string, config: Record<string, unknown>) => void
  addNode: (kind: NodeKind, position: { x: number; y: number }) => void
  loadTemplate: (templateId: string) => void
  resetAll: () => void
}

export const useStudio = create<StudioState>((set, get) => ({
  nodes: initialNodes,
  edges: initialEdges,
  selectedNodeId: null,
  currentTemplateId: DEFAULT_TEMPLATE_ID,

  onNodesChange: (changes) => set({ nodes: applyNodeChanges(changes, get().nodes) }),
  onEdgesChange: (changes) => set({ edges: applyEdgeChanges(changes, get().edges) }),
  onConnect: (connection) => set({ edges: addEdge(connection, get().edges) }),

  setSelected: (id) => set({ selectedNodeId: id }),

  setNodes: (nodes) => set({ nodes, selectedNodeId: null }),
  setEdges: (edges) => set({ edges }),

  updateNodeStatus: (id, status, output) =>
    set({
      nodes: get().nodes.map((n) =>
        n.id === id
          ? {
              ...n,
              data: {
                ...n.data,
                status,
                ...(output ? { output, error: undefined } : {}),
              },
            }
          : n,
      ),
    }),

  updateNodeError: (id, error) =>
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, status: 'error', error } } : n,
      ),
    }),

  updateNodeConfig: (id, config) =>
    set({
      nodes: get().nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, config: { ...n.data.config, ...config } } } : n,
      ),
    }),

  addNode: (kind, position) => {
    const id = `${kind.charAt(0).toLowerCase() + kind.slice(1)}_${Date.now().toString(36)}`
    const newNode: CanvasNode = {
      id,
      type: kind,
      position,
      data: { kind, config: {}, status: 'pending' },
    }
    set({ nodes: [...get().nodes, newNode] })
  },

  resetAll: () =>
    set({
      nodes: get().nodes.map((n) => ({
        ...n,
        data: { ...n.data, status: 'pending', output: undefined, error: undefined },
      })),
    }),

  loadTemplate: (templateId: string) => {
    const tpl = getTemplate(templateId)
    if (!tpl) return
    // 深拷贝避免后续修改污染原模板
    set({
      nodes: JSON.parse(JSON.stringify(tpl.nodes)) as CanvasNode[],
      edges: JSON.parse(JSON.stringify(tpl.edges)) as Edge[],
      currentTemplateId: templateId,
      selectedNodeId: null,
    })
  },
}))
