/**
 * Studio 主组件：画布 + 顶栏 + 配置抽屉
 * 节点类型从 features/nodes/registry 自动加载，新增节点不用改这里
 */
'use client'

import { useCallback, useState } from 'react'
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type IsValidConnection,
  type Node,
  type Edge,
} from '@xyflow/react'
import { Play, RotateCcw, Save, ImageIcon } from 'lucide-react'
import { getDefinition, getNodeTypes } from '@/features/nodes/registry'
import { useStudio, type CanvasNode } from '@/lib/store'
import { TEMPLATES } from '@/lib/initial-graph'
import { ConfigDrawer } from './config-drawer'
import { runWorkflow } from '@/lib/runner'

const nodeTypes = getNodeTypes()

function StudioInner() {
  const {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    onConnect,
    setSelected,
    resetAll,
    currentTemplateId,
    loadTemplate,
  } = useStudio()
  const { screenToFlowPosition } = useReactFlow()
  const [dragOver, setDragOver] = useState(false)

  /* ----- 画布拖入图片：自动创建 ImageInput 节点 ----- */
  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (Array.from(e.dataTransfer.types).includes('Files')) {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      setDragOver(true)
    }
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    if (e.target === e.currentTarget) setDragOver(false)
  }, [])

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault()
      setDragOver(false)
      const files = Array.from(e.dataTransfer.files).filter((f) =>
        f.type.startsWith('image/'),
      )
      if (files.length === 0) return

      const dropPosition = screenToFlowPosition({ x: e.clientX, y: e.clientY })

      // 多张图依次创建，水平铺开
      for (let i = 0; i < files.length; i++) {
        const file = files[i]!
        const fd = new FormData()
        fd.append('file', file)
        try {
          const res = await fetch('/api/upload-image', { method: 'POST', body: fd })
          if (!res.ok) {
            console.error('[upload]', file.name, await res.text())
            continue
          }
          const data = (await res.json()) as {
            url: string
            path: string
            name: string
            size: number
          }
          const id = `imageInput_${Date.now()}_${i}`
          const newNode: CanvasNode = {
            id,
            type: 'ImageInput',
            position: { x: dropPosition.x + i * 220, y: dropPosition.y },
            data: {
              kind: 'ImageInput',
              config: data,
              status: 'pending',
            },
          }
          useStudio.setState((s) => ({ nodes: [...s.nodes, newNode] }))
        } catch (err) {
          console.error('[upload]', file.name, err)
        }
      }
    },
    [screenToFlowPosition],
  )

  const isValidConnection: IsValidConnection = useCallback(
    (conn) => {
      if (!conn.source || !conn.target) return false
      const sourceNode = nodes.find((n: CanvasNode) => n.id === conn.source)
      const targetNode = nodes.find((n: CanvasNode) => n.id === conn.target)
      if (!sourceNode || !targetNode) return false
      const sourceDef = getDefinition(sourceNode.data.kind)
      const targetDef = getDefinition(targetNode.data.kind)
      const sourcePort = conn.sourceHandle
        ? sourceDef.outputs.find((p) => p.name === conn.sourceHandle)
        : sourceDef.outputs[0]
      const targetPort = conn.targetHandle
        ? targetDef.inputs.find((p) => p.name === conn.targetHandle)
        : targetDef.inputs[0]
      if (!sourcePort || !targetPort) {
        console.warn('[connect] port not found', {
          source: sourceNode.data.kind,
          sourceHandle: conn.sourceHandle,
          target: targetNode.data.kind,
          targetHandle: conn.targetHandle,
        })
        return false
      }
      if (targetPort.type === 'any' || sourcePort.type === 'any') return true
      const ok = sourcePort.type === targetPort.type
      if (!ok) {
        console.warn('[connect] type mismatch', {
          source: `${sourceNode.data.kind}.${sourcePort.name}(${sourcePort.type})`,
          target: `${targetNode.data.kind}.${targetPort.name}(${targetPort.type})`,
        })
      }
      return ok
    },
    [nodes],
  )

  const handleRun = useCallback(() => {
    void runWorkflow()
  }, [])

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-lg">🐱</span>
            <h1 className="text-sm font-semibold text-stone-800">Maidan-Studio</h1>
            <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-medium text-orange-700">
              v0.1
            </span>
          </div>
          <div className="ml-2 flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 p-0.5">
            {TEMPLATES.map((t) => (
              <button
                key={t.id}
                onClick={() => loadTemplate(t.id)}
                className={
                  'rounded px-2 py-0.5 text-[11px] font-medium transition ' +
                  (currentTemplateId === t.id
                    ? 'bg-white text-stone-800 shadow-sm'
                    : 'text-stone-500 hover:text-stone-700')
                }
                title={t.description}
              >
                {t.badge ?? t.name}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetAll}
            className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            重置
          </button>
          <button
            disabled
            className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-400"
            title="保存模板（待实现）"
          >
            <Save className="h-3.5 w-3.5" />
            保存模板
          </button>
          <button
            onClick={handleRun}
            className="flex items-center gap-1.5 rounded-md bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
          >
            <Play className="h-3.5 w-3.5" />
            运行
          </button>
        </div>
      </header>

      <div className="relative flex flex-1">
        <div
          className="relative flex-1"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {dragOver && (
            <div className="pointer-events-none absolute inset-2 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-pink-400 bg-pink-50/40">
              <div className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 shadow-md">
                <ImageIcon className="h-4 w-4 text-pink-500" />
                <span className="text-sm font-medium text-stone-700">松手创建图片节点</span>
              </div>
            </div>
          )}
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange as never}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            nodeTypes={nodeTypes}
            onNodeClick={(_, node) => setSelected(node.id)}
            onPaneClick={() => setSelected(null)}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            defaultEdgeOptions={{
              animated: true,
              style: { stroke: '#fb923c', strokeWidth: 2 },
            }}
          >
            <Background gap={16} size={1} color="#e7e5e4" />
            <Controls position="bottom-left" />
            <MiniMap
              position="bottom-right"
              nodeColor={(n) => {
                const status = (n.data as { status?: string })?.status
                if (status === 'done') return '#10b981'
                if (status === 'running') return '#3b82f6'
                if (status === 'error') return '#ef4444'
                return '#d6d3d1'
              }}
            />
          </ReactFlow>
        </div>
        <ConfigDrawer />
      </div>
    </div>
  )
}

export function Studio() {
  return (
    <ReactFlowProvider>
      <StudioInner />
    </ReactFlowProvider>
  )
}
