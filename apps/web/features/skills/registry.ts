/**
 * Skill 模板库
 *
 * 设计原则：
 *  - 客户端：仅读 metadata + 截断预览（不把整篇 md 打进 bundle）
 *  - 服务端：listSkillsForServer() 用 fs 读取完整 content（运行时拼到 system prompt）
 *  - 内置 skill 清单 = `manifest`，描述每个 skill 的元信息 + 文件路径
 *  - 用户自定义 skill：v0.2 走 Supabase Storage（同样接口）
 */
import type { Skill, SkillCategory } from '@maidan/types'

/* ------------------------------------------------------------------ */
/* 内置 skill 清单（仅元信息）                                           */
/* ------------------------------------------------------------------ */

interface SkillManifestEntry {
  id: string
  name: string
  category: SkillCategory
  description: string
  appliesTo?: string[]
  tags?: string[]
  /** 相对 features/skills/builtin/ 的文件名 */
  file: string
  /** 客户端预览用（实际 content 服务端读 file） */
  preview: string
}

export const SKILL_MANIFEST: SkillManifestEntry[] = [
  {
    id: 'maidan-course',
    name: '麦当 · AI 课程制作',
    category: 'course',
    description:
      '针对 AI 课程类内容（《我看谁不学 Coze》系列等），含选题5维评分、三线内容结构、付费内容边界检查',
    appliesTo: ['ScriptGen', 'TopicScore', 'PromptTemplate'],
    tags: ['课程', '深度内容', '麦当 IP'],
    file: 'maidan-course.md',
    preview:
      '# Skill：自媒体AI课程内容全套制作\n\n零、热点选题前置（每次必须执行，不可跳过）\n零点一 搜索当前热点 / 零点二 生成选题建议 / 零点三 用户确认 / 零点四 立即开始制作 ……',
  },
  {
    id: 'maidan-merchant',
    name: '麦当 · 商单写作技巧',
    category: 'merchant',
    description:
      '从实际商单项目沉淀的写作公式：结果前置 5 秒钩子、教程干货密度、三要素拆解',
    appliesTo: ['ScriptGen', 'PromptTemplate', 'PlatformAdapt'],
    tags: ['商单', '钩子开场', '麦当 IP'],
    file: 'maidan-merchant.md',
    preview:
      '# 麦当商单写作技巧 · 沉淀文档\n\n一、开头：结果前置，5秒钩子\n核心原则：永远从「已经发生的结果」开始，不从「产品介绍」开始 ……',
  },
  /* ----- Omi 小红书图文生产线（4 步专属 prompt） ----- */
  {
    id: 'omi-asset',
    name: 'Omi · 资产生成器 🍌',
    category: 'cover',
    description:
      '将 IP 形象 + 风格关键词转化为「品牌视觉资产看板」（16:9 图生图）。供后续封面/内容页统一参考',
    appliesTo: ['AssetGen'],
    tags: ['Omi', '资产看板', '品牌 VI'],
    file: 'omi-asset.md',
    preview:
      '# 资产生成器 Prompt\n\nRole：世界顶级品牌视觉识别（VI）架构师。\n生成「全景式社交媒体视觉资产看板」：核心IP + 配色方案 + 字体层级 + 封面/内页版式架构 + 装饰UI ……',
  },
  {
    id: 'omi-director',
    name: 'Omi · 笔记导演',
    category: 'script',
    description:
      '小红书金牌内容架构师。把杂乱素材拆解成结构化分镜 JSON（cover + content[3-5 页]），保留全部干货',
    appliesTo: ['NotebookDirector', 'PromptTemplate'],
    tags: ['Omi', '分镜', '小红书'],
    file: 'omi-director.md',
    preview:
      '# 笔记导演 Prompt\n\nRole：百万粉丝小红书金牌内容架构师 + 视觉分镜导演。\n核心：信息架构（金字塔原理）+ 视觉调度（封面 Hero / 内页 Guide）……',
  },
  {
    id: 'omi-cover',
    name: 'Omi · 封面生成大师',
    category: 'cover',
    description:
      '基于 cover_json + 资产图生成 3:4 4K 封面。文字极大化排版 + IP 与文字互动',
    appliesTo: ['XHSCoverGen', 'CoverGen'],
    tags: ['Omi', '封面', '小红书'],
    file: 'omi-cover.md',
    preview:
      '# 封面生成大师 Prompt\n\nRole：精通小红书爆款美学的封面视觉导演。\n构图：文字极大化（>40%），IP 与主题/文字互动。Bold typography / High impact ……',
  },
  {
    id: 'omi-content',
    name: 'Omi · 内容生成大师',
    category: 'cover',
    description:
      '基于单页 content_json + 资产图生成 3:4 2K 内容页。容器化排版 + 信息层级映射 + IP 作为阅读向导',
    appliesTo: ['XHSContentGen'],
    tags: ['Omi', '内容页', '小红书'],
    file: 'omi-content.md',
    preview:
      '# 内容生成大师 Prompt\n\nRole：精通信息可视化的小红书内容排版设计师。\n内容为王，留白为辅。容器化设计 + 高亮金句 + IP 占比 15-20% 作为向导 ……',
  },
]

/* ------------------------------------------------------------------ */
/* 客户端 API：仅返回 metadata + preview                                 */
/* ------------------------------------------------------------------ */

export interface SkillMeta {
  id: string
  name: string
  category: SkillCategory
  description: string
  appliesTo?: string[]
  tags?: string[]
  preview: string
  source: 'builtin' | 'user'
}

export function listSkillsMeta(): SkillMeta[] {
  return SKILL_MANIFEST.map(({ file, ...rest }) => ({ ...rest, source: 'builtin' as const }))
}

export function getSkillMeta(id: string): SkillMeta | undefined {
  return listSkillsMeta().find((s) => s.id === id)
}

/**
 * 推荐给某节点的 skill 列表（按 appliesTo 过滤）
 */
export function listSkillsForNode(nodeKind: string): SkillMeta[] {
  return listSkillsMeta().filter(
    (s) => !s.appliesTo || s.appliesTo.length === 0 || s.appliesTo.includes(nodeKind),
  )
}

export type { Skill, SkillCategory }
