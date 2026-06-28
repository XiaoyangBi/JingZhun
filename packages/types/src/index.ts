/**
 * JingZhun 共享类型定义
 * 前后端都依赖此包
 */

// ============================================================
// 节点端口
// ============================================================
export type PortType = 'text' | 'image' | 'video' | 'audio' | 'json' | 'any'

export interface Port {
  name: string
  label?: string
  type: PortType
  required?: boolean
  many?: boolean
}

// ============================================================
// 节点类型与配置
// ============================================================
export type NodeKind =
  | 'PromptTemplate'
  | 'BrandContext'
  | 'TopicSearch'
  | 'TopicScore'
  | 'TopicSelect'
  | 'ScriptGen'
  | 'PlatformAdapt'
  | 'CoverGen'
  | 'XHSNineGrid'
  | 'Review'
  | 'LocalSave'
  /* ----- Omi 小红书图文流水线 ----- */
  | 'AssetGen'         // Omi Step 1：资产生成器（图生图）
  | 'NotebookDirector' // Omi Step 2：笔记导演（LLM）
  | 'XHSCoverGen'      // Omi Step 3：封面生成大师（图生图）
  | 'XHSContentGen'    // Omi Step 4：内容生成大师（多页图生图）
  /* ----- 媒体输入 ----- */
  | 'ImageInput'       // 用户拖入图片自动创建

export interface NodeDefinition {
  kind: NodeKind
  label: string
  category: 'input' | 'topic' | 'content' | 'visual' | 'control' | 'output'
  description: string
  inputs: Port[]
  outputs: Port[]
  defaultConfig: Record<string, unknown>
}

// ============================================================
// 节点运行状态
// ============================================================
export type NodeStatus =
  | 'pending'
  | 'running'
  | 'awaiting_review'
  | 'done'
  | 'error'
  | 'skipped'
  | 'locked'

export interface NodeData extends Record<string, unknown> {
  kind: NodeKind
  label?: string
  config: Record<string, unknown>
  status: NodeStatus
  output?: Record<string, unknown>
  error?: { code: string; message: string }
  humanEdited?: boolean
  locked?: boolean
}

// ============================================================
// 画布 / 模板
// ============================================================
export interface CanvasNode {
  id: string
  type: NodeKind
  position: { x: number; y: number }
  data: NodeData
}

export interface CanvasEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string
  targetHandle?: string
}

export interface CanvasGraph {
  nodes: CanvasNode[]
  edges: CanvasEdge[]
  viewport?: { x: number; y: number; zoom: number }
}

export interface Template {
  id: string
  name: string
  description?: string
  graph: CanvasGraph
  version: number
}

// ============================================================
// 运行记录
// ============================================================
export type RunStatus = 'pending' | 'running' | 'awaiting_review' | 'done' | 'error' | 'cancelled'

export interface Run {
  id: string
  templateId?: string
  status: RunStatus
  graphSnapshot: CanvasGraph
  inputs: Record<string, unknown>
  currentNodeId?: string
  startedAt: string
  finishedAt?: string
}

// ============================================================
// SSE 事件（节点状态推送）
// ============================================================
export type StreamEvent =
  | { type: 'node:start'; runId: string; nodeId: string }
  | { type: 'node:done'; runId: string; nodeId: string; output: Record<string, unknown> }
  | { type: 'node:error'; runId: string; nodeId: string; error: { code: string; message: string } }
  | { type: 'node:awaiting_review'; runId: string; nodeId: string; output: Record<string, unknown> }
  | { type: 'run:done'; runId: string }
  | { type: 'run:error'; runId: string; error: { code: string; message: string } }

// ============================================================
// 节点专属 IO Schema：每个节点单独定义，前后端共享
// ============================================================

/* ----- TopicCandidate（共用类型） ----- */
export interface TopicCandidate {
  title: string
  summary: string
  source?: string
  hotness?: number
  tags?: string[]
}

/* ----- KeywordInput（已废弃，保留类型避免脏数据报错） ----- */
export interface KeywordInputConfig {
  keyword: string
  intent?: 'daily' | 'deep' | 'reverse'
  audience?: string
}

export interface KeywordInputOutput {
  keyword: string
  intent?: string
  audience?: string
}

/* ----- PromptTemplate ----- */
export interface PromptTemplateConfig {
  template: string                          // 模板文本，含 {{变量}} 占位
  variables: Record<string, string>         // 各变量的当前值
  presets?: { label: string; template: string }[]  // 可选：内置示例
}

export interface PromptTemplateOutput {
  prompt: string                // 拼接后的完整 prompt 文本
  variables: Record<string, string>  // 实际使用的变量值
}

/* ----- TopicSearch ----- */
export type TopicSearchInputMode = 'manual' | 'url' | 'upstream'

export interface TopicSearchConfig {
  mode: TopicSearchInputMode
  manualKeyword?: string        // mode=manual 时使用
  url?: string                  // mode=url 时使用
  count: number
  freshness?: '24h' | '7d' | '30d' | 'all'
  language?: 'zh' | 'en'
}

export interface TopicSearchOutput {
  topics: TopicCandidate[]
  query: string                 // 实际用于搜索的查询语句
  searchedAt: string
  mode?: TopicSearchInputMode
}
export type ScoreDimensionKey = 'viral' | 'tone' | 'difficulty' | 'differentiation'

export interface TopicScoreConfig {
  model: string
  dimensions: ScoreDimensionKey[]
  topK?: number
}

export interface ScoredTopic {
  title: string
  summary?: string
  totalScore: number
  dimensions: Record<ScoreDimensionKey, number>
  reason: string
  tags?: string[]
}

export interface TopicScoreOutput {
  ranked: ScoredTopic[]
  scoredAt: string
}

/* ----- TopicSelect（人工节点） ----- */
export interface TopicSelectConfig {
  selectedIndex?: number   // 用户在 ranked 中选的索引
  strategy?: 'pick_one' | 'auto_top1'
}

export interface TopicSelectOutput {
  selected: ScoredTopic
  pickedAt: string
}

/* ----- ScriptGen ----- */
export type ScriptLength = 'short' | 'medium' | 'long'
export type ScriptStyle = 'casual' | 'professional' | 'humor' | 'storytelling'

export interface ScriptGenConfig {
  model: string
  length: ScriptLength
  style: ScriptStyle
  enableThinking?: boolean
  duration?: number  // 期望视频时长（秒）
  skillId?: string   // 挂载的 Skill 模板 ID（可选）
}

export interface ScriptScene {
  idx: number
  duration: number    // 秒
  visual: string      // 画面提示
  narration: string   // 旁白
  caption?: string    // 字幕
}

export interface ScriptGenOutput {
  title: string
  hook: string                  // 开场钩子
  scenes: ScriptScene[]
  cta: string                   // 行动召唤
  totalDuration: number         // 总时长
  generatedAt: string
}

/* ----- PlatformAdapt ----- */
export type PlatformKind = 'bilibili' | 'douyin' | 'xhs' | 'wechat'

export interface PlatformAdaptConfig {
  platforms: PlatformKind[]
  model?: string
}

export interface PlatformContent {
  platform: PlatformKind
  title: string
  body: string                  // 正文 / 简介
  tags: string[]
  hook?: string                 // 短钩子（抖音用）
}

export interface PlatformAdaptOutput {
  contents: PlatformContent[]
  adaptedAt: string
}

/* ----- CoverGen ----- */
export type CoverSize = '16:9' | '9:16' | '1:1' | '3:4'
export type CoverStyle = 'handdrawn' | 'minimal' | 'cinematic' | 'pop'

export interface CoverGenConfig {
  size: CoverSize
  style: CoverStyle
  count?: number               // 出几张候选
  model?: string               // qwen-image-2.0 / wan2.6-t2i
  watermark?: boolean
}

export interface CoverImage {
  url: string                  // Storage 路径或临时 URL
  width: number
  height: number
  prompt: string               // 实际使用的提示词
  seed?: number
}

export interface CoverGenOutput {
  covers: CoverImage[]
  generatedAt: string
}

/* ----- Review（人工审核节点，全流程暂停点） ----- */
export type ReviewAction = 'pass' | 'rerun' | 'lock' | 'fork'

export interface ReviewConfig {
  autoPass?: boolean
  notes?: string                // 用户审核备注
}

export interface ReviewOutput {
  passed: boolean
  data: Record<string, unknown> // 审核后的数据
  action?: ReviewAction
  reviewedAt: string
}

/* ----- Skill 模板库 ----- */
export type SkillCategory = 'course' | 'merchant' | 'script' | 'topic' | 'cover' | 'general'

export interface Skill {
  id: string                    // 唯一 ID（kebab-case）
  name: string                  // 显示名
  category: SkillCategory
  description: string           // 一句话简介
  content: string               // markdown 全文，运行时塞进 system prompt
  source: 'builtin' | 'user'    // 内置 vs 用户自定义
  appliesTo?: string[]          // 推荐适用的节点 kind 列表
  tags?: string[]
  updatedAt?: string
}

/* ----- Omi 流水线相关 ----- */
export interface NotebookCoverData {
  page_index: 1
  type: 'cover'
  content_layer: {
    main_title: string
    sub_title: string
    text_layout_intent: string
  }
  visual_layer: {
    ip_role: 'Hero'
    ip_instruction: string
    scene_elements: string
  }
}

export interface NotebookContentData {
  page_index: number
  type: 'content'
  content_layer: {
    heading: string
    body_text_structured: string[]
    key_highlight: string
  }
  visual_layer: {
    ip_role: 'Guide'
    ip_instruction: string
    visual_focus: string
  }
}

export type NotebookPage = NotebookCoverData | NotebookContentData

export interface NotebookDirectorOutput {
  meta: {
    topic: string
    keywords: string[]
  }
  cover: NotebookCoverData
  contents: NotebookContentData[]
  full: { meta: { topic: string; keywords: string[] }; storyboard: NotebookPage[] }
}

export interface AssetGenOutput {
  asset: { url: string; prompt: string }
  generatedAt: string
}

export interface XHSImagesOutput {
  images: { url: string; prompt: string; pageIndex?: number }[]
  generatedAt: string
}

// ============================================================
// 镜准 / Visual QC
// ============================================================

export type VisualQcAssetType = 'image' | 'video'

export type VisualQcPlatformType =
  | 'taobao'
  | 'tmall'
  | 'jd'
  | 'douyin'
  | 'xiaohongshu'
  | 'pdd'

export interface VisualQcAsset {
  type: VisualQcAssetType
  url: string
  path: string
  name: string
  mimeType: string
  size: number
  width?: number
  height?: number
  duration?: number
}

export interface VisualQcInput {
  title: string
  category: string
  highlights: string[]
  audience?: string
  platform: VisualQcPlatformType
  priceBand?: string
  notes?: string
  asset: VisualQcAsset
  coverAsset?: VisualQcAsset
}

export interface VisualQcParseDraft {
  title: string
  category: string
  highlights: string[]
  audience?: string
  priceBand?: string
  notes?: string
  visualObservation?: string
}

export interface VisualQcExampleCase {
  id: string
  name: string
  category: string
  priceBand: string
  audience: string
  platform: VisualQcPlatformType
  highlights: string[]
  notes: string
  imageHint: string
  assetBasename: string
  createdAt?: string
  updatedAt?: string
}

export interface VisualQcFinding {
  title: string
  severity: 'low' | 'medium' | 'high'
  evidence: string[]
  whyItMatters: string
  action: string
}

export type VisualQcDecision = 'pass' | 'optimize' | 'rebuild'

export interface VisualQcRemakeStrategy {
  headlineDirection: string
  firstScreenPlan: string[]
  subtitlePlan: string[]
  platformTone: string
  shotPlan: string[]
  copyFocus: string[]
}

export interface VisualQcReport {
  overallScore: number
  decision: VisualQcDecision
  summary: string
  visualObservation: string
  strongestAssetSignal: string
  topFindings: VisualQcFinding[]
  quickWins: string[]
  remakeStrategy: VisualQcRemakeStrategy
}

export interface VisualQcStoryboardItem {
  scene: string
  duration: string
  visual: string
  subtitle: string
}

export interface VisualQcRemakeResult {
  imageUrl?: string
  firstFrameUrl?: string
  script: string
  subtitleDraft: string[]
  storyboard: VisualQcStoryboardItem[]
  fallbackPackage: string[]
  prompt: string
}

export type VisualQcTaskStatus = 'draft' | 'analyzed' | 'remade' | 'error'

export interface VisualQcTask {
  id: string
  userId: string
  input: VisualQcInput
  status: VisualQcTaskStatus
  createdAt: string
  updatedAt: string
  report?: VisualQcReport
  result?: VisualQcRemakeResult
}
