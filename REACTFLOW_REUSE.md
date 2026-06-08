# React Flow 复用清单（来自官方 monorepo 实测）

> 实测仓库：`research/xyflow/` （已 clone + build + 跑通在 http://localhost:3002/）
> 时间：2026-06-05
> 结论：**核心引擎能力 100% 现成，节点 UI 自定义即可，预计能省 70% 工作量**

---

## 一、本地访问

```bash
# 已经在跑：http://localhost:3002/
# 重启：
cd /Users/caozijian/Desktop/bailian-cli/research/xyflow/examples/react
pnpm serve
```

打开后左侧菜单有 65 个 example 可以逐个点开看效果。

---

## 二、可直接复用的"开箱即用"能力 ✅

不需要造轮子，`@xyflow/react` 已经实现：

| 能力 | 我们怎么用 |
|---|---|
| 节点拖拽、缩放、平移 | 默认 `<ReactFlow>` 行为 |
| 端口连线（Handle） | `<Handle type="source/target" position={...} />` 一行搞定 |
| 连线类型校验 | `isValidConnection` 回调（**Validation example**） |
| 删除前确认 | `onBeforeDelete`（异步可弹弹窗） |
| 缩略图 / 控制器 / 背景 | `<MiniMap /> <Controls /> <Background />` 三个组件 |
| 选中、多选、复制粘贴 | 内置 |
| 触屏支持 | 内置 |
| 暗色模式 | `<ReactFlow colorMode="dark">` |
| Provider 模式 | `<ReactFlowProvider>` 包外层 |

---

## 三、可直接抄的高价值 example ⭐

按价值排序：

### 1. `Validation` ⭐⭐⭐⭐⭐ — 端口类型校验
对应我们的"端口类型必须匹配（文本→图片节点不通）"。
**抄走点**：`isValidConnection` + `Handle` 自定义 + 连接状态提示组件。

### 2. `UseNodesData` ⭐⭐⭐⭐⭐ — 节点间数据流
**这个就是工作流的核心**：父节点改 data，子节点自动响应（hello → uppercase → result 实时联动）。
**抄走点**：`useNodesData` hook 的用法，刚好对应我们"上游产物喂下游"。

### 3. `DragNDrop` ⭐⭐⭐⭐⭐ — 侧边栏拖拽创建节点
对应我们"从节点市场拖到画布"。
**抄走点**：`reactFlowInstance.screenToFlowPosition` + HTML5 drag API。

### 4. `Layouting` ⭐⭐⭐⭐ — dagre 自动布局
对应"加载模板时自动排版" / "一键整理画布"。
**抄走点**：dagre 库的接入方式，TB/LR 切换。

### 5. `SaveRestore` ⭐⭐⭐⭐ — 序列化/反序列化
对应"画布 ↔ YAML 模板"。
**抄走点**：`reactFlowInstance.toObject()` 一行就能拿到完整 graph JSON，`setNodes/setEdges` 还原。

### 6. `NodeToolbar` ⭐⭐⭐⭐ — 节点上方浮动工具条
**对应我们的核心交互**：节点完成后弹"通过/重跑/锁定/分叉"按钮。
直接 `<NodeToolbar position={Position.Top}>` 包按钮即可。

### 7. `NodeResizer` ⭐⭐⭐ — 节点可调大小
方便用户把"产物预览节点"拉大看图。

### 8. `EasyConnect` / `FloatingEdges` ⭐⭐⭐ — 高级连线交互
节点边缘任意位置可拖出连线，比固定端口体验好。

### 9. `Subflow` ⭐⭐⭐ — 节点分组容器
对应"把一组节点折叠成一个复合节点"。

### 10. `UseConnection` / `UseNodeConnections` ⭐⭐⭐ — 拿到连接信息
查询某节点的上游/下游节点，调度器需要。

---

## 四、节点工作流引擎所需 → React Flow 对应

| 需求 | React Flow API | 复用程度 |
|---|---|---|
| 节点 + 边渲染 | `<ReactFlow nodes edges>` | 100% |
| 自定义节点 UI | `nodeTypes` 注册任意 React 组件 | 100% |
| 多种端口（多输入/多输出） | `<Handle id="..." />` 多个 | 100% |
| 端口类型校验 | `isValidConnection` | 100% |
| 节点状态徽章 | 自定义节点内画即可 | 100% |
| 上游 → 下游数据流 | `useNodesData` + `useNodeConnections` | 100% |
| 画布序列化 | `rfi.toObject()` / `setNodes / setEdges` | 100% |
| 自动布局 | dagre + 几行代码 | 100% |
| 拖拽创建 | DragNDrop 模板 | 100% |
| 节点工具条（▶️🔄🔒🍴） | `<NodeToolbar>` | 100% |
| 选中/复制/删除 | 内置 | 100% |
| 缩略图/小地图 | `<MiniMap>` | 100% |
| **暂停/继续/调度** | ❌ 不在引擎职责内 | 0%（自己写） |
| **节点执行（调 bl）** | ❌ 不在引擎职责内 | 0%（自己写） |
| **审核抽屉 UI** | ❌ 业务逻辑 | 0%（用 shadcn 抽屉） |

---

## 五、我们要写的代码（≈ 项目工作量 30%）

| 文件/模块 | 用途 | 工作量 |
|---|---|---|
| `nodes/<NodeType>.tsx` | 自定义节点 UI（KeywordInput / TopicSearch / ScriptGen ...） | 中 |
| `pipeline/scheduler.ts` | DAG 拓扑排序 + 状态机调度 | 中 |
| `adapters/bl-cli.ts` | spawn `bl` 子进程 | 小 |
| `adapters/dashscope.ts` | v0.2 HTTP API | 小 |
| `review/Drawer.tsx` | 审核抽屉（编辑产物） | 中 |
| `template/yaml.ts` | graph ↔ YAML 互转 | 小 |
| `node-types/registry.ts` | 节点类型注册中心（schema/默认配置） | 小 |
| `panels/Sidebar.tsx` | 节点市场（拖拽源） | 小 |
| `state/run-store.ts` | Zustand 全局运行状态 | 小 |

---

## 六、Vite vs Next.js 决策建议

xyflow 自己用 Vite + React 18。我们之前决定 Next.js 15，需要注意：

| 注意点 | 处理 |
|---|---|
| React Flow 必须客户端渲染 | 顶层组件 `'use client'` |
| `import '@xyflow/react/dist/style.css'` | 在 root layout 引入 |
| Excalidraw 也是 client only | 同上，加上 `dynamic({ ssr: false })` |
| Provider 必须包在 client 组件 | `<ReactFlowProvider>` 放在 client 组件里 |

不影响选型，只是注意 `'use client'`。

---

## 七、版本选型

| 包 | 版本 | 备注 |
|---|---|---|
| `@xyflow/react` | 12.x（仓库当前 12.11.0） | 推荐 |
| `dagre` | 0.8.5 | 自动布局 |
| `@types/dagre` | 0.7.x | TS 支持 |
| `zustand` | 5.x | xyflow 内部就用 zustand |

避开 `reactflow` 11.x（旧包名，已重命名）。

---

## 八、立即行动建议

1. ✅ 留 `research/xyflow/` 作为查阅参考（gitignore 它即可，体积大）
2. ⏭️ 创建主项目 `apps/web/`（Next.js + @xyflow/react）
3. ⏭️ 第一个里程碑：把 `Validation` + `UseNodesData` + `NodeToolbar` 三个 example 的精华合到一个最小工作流 demo 里（无需调 bl，先验证交互）
4. ⏭️ 然后接入第一个 bl 节点（KeywordInput → TopicSearch）

---

## 九、参考目录速查

```
research/xyflow/
├── packages/react/src/         # 引擎源码（出问题时翻）
├── examples/react/src/examples/
│   ├── Validation/             # ⭐ 端口校验
│   ├── UseNodesData/           # ⭐ 数据流
│   ├── DragNDrop/              # ⭐ 拖拽创建
│   ├── Layouting/              # ⭐ 自动布局
│   ├── SaveRestore/            # ⭐ 序列化
│   ├── NodeToolbar/            # ⭐ 节点工具条
│   ├── NodeResizer/            # 调整大小
│   ├── EasyConnect/            # 任意位置连线
│   ├── Subflow/                # 节点分组
│   └── ...                     # 共 65 个
└── examples/react/src/App/index.tsx  # 总路由表
```
