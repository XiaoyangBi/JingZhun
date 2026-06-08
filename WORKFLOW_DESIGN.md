# Maidan-Studio 节点工作流编辑器设计 v0.2

> 设计日期：2026-06-05
> 替换原 PRD v0.1 的"产品形态"章节
> 核心调整：从 "CLI + 自由画布" 演进为 "节点式 AI 工作流编辑器"

---

## 一、产品定位

**Maidan-Studio = 自媒体内容生产的 ComfyUI**

把"选题→脚本→平台分发→封面→发布"的全链路，做成可视化、可拖拽、可保存为模板的节点工作流。

| 对标 | 借鉴点 |
|---|---|
| ComfyUI | 节点画布 + 端口连线 + 模板复用 |
| Dify Workflow | LLM 节点配置面板 + 变量传递 |
| n8n | 节点扩展生态 + 触发器 |
| 我们的差异化 | 自媒体场景专精 + bl 能力深度集成 + 麦当 IP |

---

## 二、核心概念

| 概念 | 定义 |
|---|---|
| **节点（Node）** | 一个原子能力封装，对应一个/多个 bl 命令 |
| **端口（Port）** | 节点的输入/输出接口，带类型（text/image/video/json） |
| **边（Edge）** | 端口间的数据流，类型必须匹配才能连接 |
| **画布（Canvas）** | 节点的有向无环图（DAG）布局 |
| **模板（Template）** | 一张完整画布 = 一个流程版本，可保存/加载/分享 |
| **运行（Run）** | 一次画布执行，产生 RunRecord（含每个节点的产物） |
| **审核（Review）** | 节点跑完后用户介入编辑产物的环节 |

---

## 三、节点类型清单（v0.1）

### 输入类
| 节点 | 用途 | 输入 | 输出 |
|---|---|---|---|
| `KeywordInput` | 关键词起点 | （用户填写） | `{ keyword: string }` |
| `BrandContext` | 品牌调性注入 | （读取本地配置） | `{ tone, persona, taboo }` |
| `URLInput` | 爆款链接逆向 | URL | `{ url, scraped_text }` |

### 选题类
| 节点 | 对应 bl 命令 | 输入 | 输出 |
|---|---|---|---|
| `TopicSearch` | `bl search web` | keyword | `{ topics: [...] }` |
| `TopicScore` | `bl text chat` | topics + brand | `{ ranked_topics: [{ topic, score, reason }] }` |
| `TopicSelect` ⭐ | （人工节点） | ranked_topics | `{ selected_topic }` |

### 内容类
| 节点 | 对应 bl 命令 | 输入 | 输出 |
|---|---|---|---|
| `ScriptGen` | `bl text chat --enable-thinking` | topic + brand | `{ script, scenes[] }` |
| `PlatformAdapt` | `bl text chat`（多次并发） | script | `{ bilibili, douyin, xhs, wechat }` |

### 视觉类
| 节点 | 对应 bl 命令 | 输入 | 输出 |
|---|---|---|---|
| `CoverGen` | `bl image generate` | title + style | `{ cover_url[] }` |
| `XHSNineGrid` | `bl image generate --n 6` | scenes | `{ images[9] }` |
| `VideoClip` (v0.2) | `bl video generate` | scene | `{ video_url }` |

### 配音类（v0.2）
| 节点 | 对应 bl 命令 |
|---|---|
| `VoiceOver` | `bl speech synthesize` |
| `VoiceTranscribe` | `bl speech recognize` |

### 控制类
| 节点 | 用途 |
|---|---|
| `Review` ⭐ | 暂停流程，等待用户编辑产物后继续 |
| `Branch` | 条件分支（A/B 测试） |
| `Merge` | 合并多个上游 |
| `Loop` (v0.2) | 批量循环（一次跑 7 天选题） |

### 落地类
| 节点 | 对应能力 |
|---|---|
| `LarkTask` | lark-task skill 创建任务 |
| `FlowUsSync` | flowus skill 写知识库 |
| `LocalSave` | 保存到本地目录 |

---

## 四、节点统一接口

每个节点必须实现：

```typescript
interface MaidanNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  inputs: Port[];        // 输入端口（带类型校验）
  outputs: Port[];       // 输出端口
  config: NodeConfig;    // 用户可调参数（prompt/model/temperature...）
  state: NodeState;      // pending | running | done | error | locked
  cache?: any;           // 上次产物（用于跳过重跑）
  customData?: object;   // 业务字段
}

interface Port {
  name: string;
  type: 'text' | 'image' | 'video' | 'audio' | 'json' | 'any';
  required: boolean;
  many?: boolean;        // 支持多连接（如 PlatformAdapt 输出 4 个平台）
}
```

---

## 五、人工参与的核心设计 ⭐

这是产品最关键的差异化。每个节点跑完后：

```
[节点 A 完成] → 自动弹出右侧审核抽屉
                ├─ 显示原始产物（可编辑）
                ├─ ✅ 通过 → 产物喂给下游
                ├─ 🔄 重跑 → 修改 prompt 重新生成
                ├─ 🔒 锁定 → 重跑整条流时跳过此节点
                └─ 🍴 分叉 → 复制此节点为下游平行分支
```

**关键交互**：
- 节点状态用颜色标识（灰=待运行，蓝=运行中，绿=完成，黄=待审核，红=失败，紫=锁定）
- 整条流可以"跑到下一个 Review 节点暂停"
- 用户编辑过的产物记录 `human_edited: true`，下次重跑该节点会询问是否覆盖

---

## 六、模板（Template）系统

| 维度 | 设计 |
|---|---|
| 保存格式 | YAML（与 `bl pipeline run` 兼容） |
| 内容 | 节点拓扑 + 节点配置（prompt/model）+ 元信息（名称/作者/封面/标签） |
| 加载流程 | 选模板 → 画布渲染 → 改输入节点 → 一键跑 |
| 内置模板 | "小红书日更"/"B站长视频"/"爆款逆向"/"周计划批量" |
| 模板市场（v0.2） | 用户可分享、fork、收藏 |
| 版本控制 | 每次保存生成版本号，支持回滚 |

**示例模板**：

```yaml
name: 小红书日更-轻量版
version: 1.0
nodes:
  - id: kw
    type: KeywordInput
    config: { keyword: "{{user_input}}" }
  - id: search
    type: TopicSearch
    config: { count: 5 }
  - id: score
    type: TopicScore
    config: { dimensions: [爆款潜力, 调性, 难度] }
  - id: review_topic
    type: Review
    config: { strategy: pick_one }
  - id: script
    type: ScriptGen
    config: { length: 短, style: 麦当口语化 }
  - id: xhs
    type: PlatformAdapt
    config: { platforms: [xhs] }
  - id: cover
    type: CoverGen
    config: { size: "9:16", style: 手绘风 }
  - id: save
    type: LocalSave
edges:
  - { from: kw,           to: search }
  - { from: search,       to: score }
  - { from: score,        to: review_topic }
  - { from: review_topic, to: script }
  - { from: script,       to: xhs }
  - { from: xhs,          to: cover }
  - { from: cover,        to: save }
```

---

## 七、技术架构

```
┌─────────────────────────────────────────────┐
│       Web 前端（React + Vite）              │
│  ┌──────────────────────────────────────┐   │
│  │   React Flow 节点画布（主区）         │   │
│  ├──────────────────────────────────────┤   │
│  │   节点配置面板 / 审核抽屉（右侧）      │   │
│  ├──────────────────────────────────────┤   │
│  │   模板库 / 历史运行（左侧）           │   │
│  └──────────────────────────────────────┘   │
└─────────────────────┬───────────────────────┘
                      │ HTTP / WebSocket
                      ▼
┌─────────────────────────────────────────────┐
│   本地编排服务（Node.js / Hono / Express）   │
│   - 画布 → YAML 序列化                       │
│   - 节点调度（DAG 拓扑排序）                  │
│   - 调用 bl 命令（child_process）             │
│   - 审核暂停 / 状态推送（SSE）                │
│   - 模板存储（本地 JSON / SQLite）            │
└─────────────────────┬───────────────────────┘
                      │
                      ▼
            ┌───────────────────┐
            │  bl CLI (本机)     │
            │  text/image/video │
            │  speech/search... │
            └───────────────────┘
```

**关键设计点**：
- 节点执行用 `child_process.spawn('bl', [...])` 调本地 CLI
- 画布与 `bl pipeline run` YAML 双向兼容（高级用户可纯 CLI 跑）
- WebSocket / SSE 推送节点实时状态，画布动画反馈
- 审核机制走"暂停信号 + 用户提交 + 续跑"模式

---

## 八、MVP 范围（v0.1，3 周）

**目标**：单条链路可视化跑通，模板可保存

- [ ] React Flow 画布 + 5 个核心节点
- [ ] 节点拖拽 / 连线 / 端口类型校验
- [ ] 配置面板（prompt 模板编辑）
- [ ] 调本地 bl 命令并实时推送状态
- [ ] Review 节点：暂停、编辑、续跑
- [ ] 模板保存为 YAML（与 bl pipeline 兼容）
- [ ] 一键加载内置"小红书日更"模板

**不做**：协作、登录、Excalidraw 副画布、视频节点、模板市场

---

## 九、演进路线

| 版本 | 核心 | 周期 |
|---|---|---|
| v0.1 | 节点画布 + 5 节点 + 模板保存 | 3 周 |
| v0.2 | 视频/配音节点 + 模板市场 + Excalidraw 分镜板 | 3 周 |
| v0.3 | 协作 + 飞书双向 + 数据回流 + 复盘节点 | 4 周 |
| v0.4 | 橘猫 IP 化（loading/empty state/吉祥物）+ 桌面应用打包 | 2 周 |

---

## 十、待决策项（替换 v0.1 PRD 第七节）

1. **前端方案**：React Flow（推荐）vs Rete.js vs LiteGraph？
2. **后端方案**：本地 Node 服务 vs Tauri 桌面应用 vs 直接浏览器调（不可行）？
3. **存储**：本地 JSON 文件 vs SQLite vs 飞书多维表？
4. **Review 节点交互**：抽屉编辑 vs 弹窗 vs 直接在节点内编辑？
5. **首批模板**：除"小红书日更"外，还要哪 2-3 个？
