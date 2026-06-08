# 麦当 AI 自媒体助手 — 需求文档 v0.1

> 项目代号：**Maidan-Studio**
> 版本：v0.1（2026-06-05 初稿）
> 作者：麦当大王 × Claude Code

---

## 一、项目目标

把"人工选题 → 写稿 → 配图 → 拆分平台 → 出封面"的全链路自动化，压缩到一条命令完成。
让一个人当一个团队用，把一天的内容生产从 4 小时降到 30 分钟。

**输入**：一个领域 / 话题 / 关键词
**产出**：选题清单 + 评分报告 + 视频脚本 + 三平台文案 + 封面图（可选短视频）

---

## 二、用户场景

| 场景 | 描述 | 触发频率 |
|---|---|---|
| A. 早晨日更 | "给我今天 3 个 AI 编程方向的选题" → 直接拿到完整素材包 | 高 |
| B. 深度选题 | 围绕一个主题出长视频脚本 + 全平台素材 | 中 |
| C. 爆款逆向 | 给一条爆款链接 → 反推模板 → 生产相似内容 | 中 |
| D. 批量跑批 | "本周 7 天的内容一次出齐"，pipeline 跑批 | 低 |

---

## 三、核心功能模块

### 模块 1️⃣ 选题情报中心（Topic Radar）

| 子功能 | 百炼 CLI 直接实现？ | 命令 / 备注 |
|---|---|---|
| 联网搜实时热点 | ✅ | `bl search web --query "..."` |
| 行业垂类深挖 | ✅ | `bl mcp call`（金融/股市等垂类 MCP） |
| 历史爆款检索 | ⚠️ 部分 | 自家数据走 `mdldm-data`，再喂 bl |
| 竞品账号监控 | ❌ | 需第三方爬虫 |
| 个性化推荐 | ✅ | `bl knowledge retrieve` + `bl memory search` |

### 模块 2️⃣ 选题评分器（Topic Scorer）

| 子功能 | bl 实现？ | 命令 |
|---|---|---|
| 多维打分（爆款潜力/调性/难度/差异化） | ✅ | `bl text chat` + 结构化 JSON 输出 |
| 复用 `content-review` 评分体系 | ✅ | system prompt 注入规则 |
| 历史数据回测 | ⚠️ | 评分由 bl，数据由 mdldm-data |
| Top N 推荐 | ✅ | text chat 排序输出 |

### 模块 3️⃣ 脚本生成器（Script Studio）

| 子功能 | bl 实现？ | 备注 |
|---|---|---|
| 长视频脚本（2-10 分钟） | ✅ | `bl text chat --enable-thinking` |
| 分镜拆解（场景+台词+画面提示） | ✅ | 结构化 JSON 输出 |
| 风格化（麦当 IP 语气） | ✅ | system prompt + `bl memory` 存品牌调性 |
| 配音稿（含 SSML） | ✅ | text chat 输出 SSML |

### 模块 4️⃣ 多平台分发器（Multi-Platform Adapter）⭐ 核心差异化

| 平台 | 产出物 | bl 实现 |
|---|---|---|
| B站 | 标题（≤80字）+ 简介 + 标签 + 分P脚本 | ✅ text chat |
| 抖音 | 短钩子标题 + 文案 + 话题 + 同款脚本 | ✅ text chat |
| 小红书 | 标题（含 emoji）+ 正文 + 话题 + 9 宫格分镜 | ✅ text chat + `omi` skill |
| 公众号 | 长文版本 | ✅ text chat |
| 微博/知乎/视频号 | 短文案 + 话题 | ✅ text chat |

### 模块 5️⃣ 视觉素材生产（Visual Factory）

| 子功能 | bl 实现 |
|---|---|
| 封面图（横屏 16:9 / 竖屏 9:16） | ✅ `bl image generate --size` |
| 小红书 9 宫格 | ✅ `bl image generate --n 6 --concurrent 3` |
| 改图（换字/换色/换背景） | ✅ `bl image edit` |
| 视频片头/转场（5-10s） | ✅ `bl video generate` |
| 多角色短剧 | ✅ `bl video ref`（图1+图2 对戏） |
| IP 形象延展（橘猫各场景） | ✅ image edit + 参考图 |

### 模块 6️⃣ 配音 / 旁白（Voice Lab）

| 子功能 | bl 实现 |
|---|---|
| 旁白配音 | ✅ `bl speech synthesize`（CosyVoice） |
| 情绪化朗读 | ✅ `--instruction "用兴奋的语气"` |
| 多角色配音 | ✅ 多次调用，不同 voice |
| 视频混音/拼接 | ❌ ffmpeg / video-use skill |

### 模块 7️⃣ 短视频自动出片（One-Shot Episode）

| 子功能 | bl 实现 |
|---|---|
| 文案 → 分镜 → 视频片段 → 拼接 | ✅ `bl pipeline run workflow.yaml` |
| 复用 `spark-video-episode` skill | ✅ |
| 自动加字幕/BGM | ⚠️ video-use skill 处理 |

### 模块 8️⃣ 发布与归档（Publish & Archive）

| 子功能 | bl 实现 |
|---|---|
| 写入飞书任务/文档/FlowUs | ❌ lark-task / lark-doc / flowus skill |
| 发布到小红书/B站 | ❌ 平台无开放 API，人工/三方工具 |
| 数据回流 | ❌ mdldm-data + 平台爬虫 |
| 复盘报告 | ✅ text chat + content-review |

---

## 四、技术架构

```
┌─────────────────────────────────────────────────────┐
│            CLI 入口：maidan <command>                │
│   topic / score / script / pack / publish / loop    │
└────────────────────┬────────────────────────────────┘
                     │
   ┌─────────────────▼──────────────────┐
   │     编排层（pipeline.yaml）         │
   │  bl pipeline run --concurrency 5    │
   └─────────────────┬──────────────────┘
                     │
       ┌─────────────┼──────────────┬───────────┐
       ▼             ▼              ▼           ▼
  ┌────────┐   ┌─────────┐   ┌──────────┐  ┌──────────┐
  │ bl 能力 │   │ skill   │   │ 飞书全家桶│  │ 自家数据 │
  │ (核心) │   │ (复用)   │   │ (落地)   │  │ (mdldm)  │
  └────────┘   └─────────┘   └──────────┘  └──────────┘
```

**bl 能力**：text / image / video / speech / search / memory / pipeline
**复用 skill**：omi / content-review / make-course / spark-video / video-use
**飞书全家桶**：lark-task / lark-doc / lark-base / flowus
**数据底座**：mdldm-data（MongoDB + OSS + CDN）

---

## 五、bl 能力覆盖度评估

| 模块 | bl 直接实现率 | 缺口 |
|---|---|---|
| 选题情报 | 80% | 自家数据接入 |
| 选题打分 | 100% ✅ | — |
| 脚本生成 | 100% ✅ | — |
| 多平台分发 | 100% ✅ | — |
| 视觉素材 | 95% | 视频拼接 |
| 配音 | 90% | 音视频合成 |
| 短视频出片 | 70% | 字幕 + BGM |
| 发布归档 | 30% | 飞书 / 平台 API |
| **加权平均** | **~85%** | — |

---

## 六、MVP 范围（v0.1，2 周内）

**目标**：单条选题全流程跑通

- ✅ 输入一个关键词 → 输出 3 个选题 + 评分
- ✅ 选 1 个 → 自动生成脚本 + 三平台文案 + 封面
- ✅ 全部产物存到指定目录 + 写入飞书任务

**保留下期**：
- v0.2：批量跑批 / pipeline 编排
- v0.3：视频自动出片
- v0.4：数据回流 / 复盘自动化
- v0.5：可视化画布（见 Excalidraw 适配分析）

---

## 七、待决策项

1. MVP 形态：CLI 工具 / 飞书机器人 / Web 控制台 / 可视化画布？
2. 选题来源：实时热点优先 / 自家爆款优先 / 两者结合？
3. 平台覆盖 v0.1：小红书+B站 还是三平台齐发？
4. IP 形象：把 AJ 橘猫定为麦当 AI 助手的人格化形象？
5. 运行方式：本机定时 / 飞书指令触发 / 云函数？
