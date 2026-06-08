# Maidan-Studio 项目指引（给 Claude Code）

> 本文件位于 `.claude/CLAUDE.md`，每次对话自动加载，作为项目级上下文。

---

## 项目身份

**项目名**：Maidan-Studio（麦当 AI 自媒体助手）
**形态**：节点式 AI 工作流编辑器（自媒体内容生产的 ComfyUI）
**作者**：麦当大王
**开发伙伴**：Claude Code

每次对话开始先称呼"麦当大王！"。

---

## 核心定位

把"选题→脚本→平台分发→封面→发布"做成可视化、可拖拽、可保存为模板的节点工作流。
每个节点对应一个百炼 CLI（`bl`）能力封装，用户可在每一步介入审核/编辑/重跑/锁定。

---

## 技术栈速查

| 层 | 选型 |
|---|---|
| 前端 | Next.js 15 (App Router) + TypeScript + Tailwind v4 + shadcn/ui |
| 节点引擎 | @xyflow/react（React Flow） |
| 副画布 | @excalidraw/excalidraw（v0.2 引入） |
| 后端 | Hono（本地 Node + Vercel Functions 通吃） |
| 数据 | Supabase（DB / Auth / Storage / Realtime） |
| AI | bl CLI（v0.1 本地）→ DashScope HTTP（v0.2 上线） |
| 包管理 | pnpm + workspace |
| 部署 | Vercel + Supabase Cloud |

详见 `STACK.md`。

---

## 核心文档地图（按需读）

| 文件 | 何时读 |
|---|---|
| `SETUP.md` | 想看项目当前状态、配置清单 |
| `WORKFLOW_DESIGN.md` | 写节点 / 改画布 / 改模板时 |
| `ARCHITECTURE.md` | 写 API / 数据流 / 调度时 |
| `STACK.md` | 选包 / 选库时 |
| `supabase/schema.sql` | 写库相关代码时 |
| `supabase/README.md` | 操作 Supabase 时 |
| `PRD.md` | 看业务全景时 |
| `EXCALIDRAW_FIT.md` | 引入 Excalidraw 副画布时 |

---

## 关键设计原则

1. **节点 = bl 能力的可视化封装**，每个节点 4 件套：输入端口 + 配置面板 + 输出端口 + 状态徽章
2. **人工参与是核心差异化**：每个节点跑完弹审核抽屉，4 个动作（通过/重跑/锁定/分叉）
3. **一张画布 = 一个模板**：YAML 序列化，与 `bl pipeline run` 兼容
4. **AI 适配层抽象**：`AIAdapter` 接口让前端代码不关心是 CLI 还是 HTTP
5. **大文件走 Storage**：bl 产物先落本地再传 Supabase `save` bucket（路径 `{owner_id}/{run_id}/{filename}`），DB 只存路径
6. **长任务异步**：视频类用 task_id + Realtime 订阅，不阻塞请求

---

## 命名约定

| 类型 | 规则 | 例 |
|---|---|---|
| 节点类型 | PascalCase | `TopicSearch`, `ScriptGen` |
| 节点 ID（画布上） | camelCase + 数字 | `topicSearch_1`, `scriptGen_2` |
| 数据库表 | 小写复数 | `templates`, `runs`, `node_runs` |
| 端口类型 | 小写 | `text`, `image`, `video`, `json` |
| 文件路径 | kebab-case | `cover-gen.ts`, `script-gen.tsx` |

---

## 不要做的事

- ❌ 不要在前端代码里写死 DASHSCOPE_API_KEY
- ❌ 不要在 Vercel Function 里 spawn 子进程
- ❌ 不要把 service_role key 放进 NEXT_PUBLIC_ 前缀
- ❌ 不要直接修改 `templates` 表绕过版本机制（用 `template_versions` 留痕）
- ❌ 不要在节点逻辑里硬编码模型名，模型是节点配置项
- ❌ 不要给小改动加额外的抽象层

---

## 调试 Tips

```bash
# 测试 bl
bl text chat --message "ping" --non-interactive --output json

# 测试 Supabase 连通
supabase 项目 ref: aufwxmcxlsdzbegsvhjd

# 查图片产物
ls /Users/caozijian/Desktop/bailian-cli/cat-aj.png  # 第一张测试图
```

---

## 已完成里程碑

- ✅ 百炼 CLI 安装（bl 1.2.0）
- ✅ API Key 配置（sk-0...63bb）
- ✅ Skills 安装（4 个）
- ✅ Supabase 项目创建
- ✅ 需求 / 架构 / 数据库 schema 文档
- ⏭️ 下一步：脚手架初始化 + 第一个节点 e2e

---

## 用户偏好

- 称呼"麦当大王"
- 中文优先
- 简洁直接，不要冗余
- 喜欢手绘风、橘猫 IP（潜在吉祥物：穿 AJ 的橘猫）
