/**
 * 内置工作流模板库
 *
 * 设计：
 *  - 每个模板 = 一组 nodes + edges 的组合
 *  - 顶栏「模板切换器」可一键加载
 *  - 后续支持保存到 Supabase + 用户自建模板
 */
import type { Edge } from '@xyflow/react'
import type { CanvasNode } from './store'

export interface WorkflowTemplate {
  id: string
  name: string
  description: string
  category: 'daily' | 'omi' | 'custom'
  badge?: string
  nodes: CanvasNode[]
  edges: Edge[]
}

/* ------------------------------------------------------------------ */
/* 模板 1：小红书日更-轻量版（已有）                                    */
/* ------------------------------------------------------------------ */
const dailyTemplate: WorkflowTemplate = {
  id: 'daily-light',
  name: '小红书日更-轻量版',
  description: '关键词 → 选题搜索/评分 → 脚本 → 多平台改写 + 封面，30 秒出全套素材',
  category: 'daily',
  badge: '日更',
  nodes: [
    {
      id: 'prompt_1',
      type: 'PromptTemplate',
      position: { x: 60, y: 220 },
      data: {
        kind: 'PromptTemplate',
        config: {
          template:
            '围绕主题「{{主题}}」，目标受众是 {{受众}}，请给我 {{数量}} 个适合做小红书爆款的选题。',
          variables: { 主题: 'Claude Code 节点工作流', 受众: '产品经理', 数量: '5' },
        },
        status: 'pending',
      },
    },
    {
      id: 'search_1',
      type: 'TopicSearch',
      position: { x: 380, y: 220 },
      data: {
        kind: 'TopicSearch',
        config: { mode: 'upstream', count: 5, freshness: '7d', language: 'zh' },
        status: 'pending',
      },
    },
    {
      id: 'score_1',
      type: 'TopicScore',
      position: { x: 660, y: 220 },
      data: {
        kind: 'TopicScore',
        config: {
          model: 'qwen3.7-max',
          dimensions: ['viral', 'tone', 'difficulty', 'differentiation'],
          topK: 3,
        },
        status: 'pending',
      },
    },
    {
      id: 'select_1',
      type: 'TopicSelect',
      position: { x: 940, y: 220 },
      data: { kind: 'TopicSelect', config: { strategy: 'auto_top1' }, status: 'pending' },
    },
    {
      id: 'script_1',
      type: 'ScriptGen',
      position: { x: 1220, y: 220 },
      data: {
        kind: 'ScriptGen',
        config: { length: 'medium', style: 'casual', enableThinking: false },
        status: 'pending',
      },
    },
    {
      id: 'review_1',
      type: 'Review',
      position: { x: 1500, y: 220 },
      data: { kind: 'Review', config: { autoPass: true }, status: 'pending' },
    },
    {
      id: 'platform_1',
      type: 'PlatformAdapt',
      position: { x: 1760, y: 100 },
      data: {
        kind: 'PlatformAdapt',
        config: { platforms: ['bilibili', 'douyin', 'xhs'] },
        status: 'pending',
      },
    },
    {
      id: 'cover_1',
      type: 'CoverGen',
      position: { x: 1760, y: 360 },
      data: {
        kind: 'CoverGen',
        config: { size: '9:16', style: 'handdrawn', count: 1, model: 'qwen-image-2.0' },
        status: 'pending',
      },
    },
  ],
  edges: [
    { id: 'e1', source: 'prompt_1', sourceHandle: 'prompt', target: 'search_1', targetHandle: 'input' },
    { id: 'e2', source: 'search_1', sourceHandle: 'topics', target: 'score_1', targetHandle: 'topics' },
    { id: 'e3', source: 'score_1', sourceHandle: 'ranked', target: 'select_1', targetHandle: 'ranked' },
    { id: 'e4', source: 'select_1', sourceHandle: 'selected', target: 'script_1', targetHandle: 'topic' },
    { id: 'e5', source: 'script_1', sourceHandle: 'script', target: 'review_1', targetHandle: 'data' },
    { id: 'e6', source: 'review_1', sourceHandle: 'data', target: 'platform_1', targetHandle: 'script' },
    { id: 'e7', source: 'review_1', sourceHandle: 'data', target: 'cover_1', targetHandle: 'title' },
  ],
}

/* ------------------------------------------------------------------ */
/* 模板 2：Omi 小红书图文-精装版（新增）                                */
/* ------------------------------------------------------------------ */
const omiTemplate: WorkflowTemplate = {
  id: 'omi-xhs',
  name: 'Omi 小红书图文-精装版',
  description:
    '素材 → 笔记导演 → 资产看板 → 封面 + 多页内容图。完整还原 Omi3.0 流水线，含 4 个 skill 提示词',
  category: 'omi',
  badge: 'Omi',
  nodes: [
    /* 左路：素材输入 */
    {
      id: 'prompt_1',
      type: 'PromptTemplate',
      position: { x: 60, y: 200 },
      data: {
        kind: 'PromptTemplate',
        config: {
          template: `主题：{{主题}}

核心素材：
{{素材}}

期望风格 / 受众：
{{风格}}`,
          variables: {
            主题: 'Claude Code 完全指南',
            素材:
              'Claude Code 是 Anthropic 推出的命令行 AI 编程工具，支持 Skills、Agent SDK、MCP、本地运行、自动写代码、跑测试。最近 4.7 版本加了节点工作流支持。',
            风格: '面向产品经理，重点讲清楚能干什么，省时省力',
          },
        },
        status: 'pending',
      },
    },
    /* 中路：笔记导演 */
    {
      id: 'director_1',
      type: 'NotebookDirector',
      position: { x: 380, y: 200 },
      data: {
        kind: 'NotebookDirector',
        config: { model: 'qwen3.7-max', skillId: 'omi-director', maxPages: 5 },
        status: 'pending',
      },
    },
    /* 顶部：资产生成器（独立支线） */
    {
      id: 'asset_1',
      type: 'AssetGen',
      position: { x: 380, y: 480 },
      data: {
        kind: 'AssetGen',
        config: {
          skillId: 'omi-asset',
          ip_image: '/Users/caozijian/Desktop/bailian-cli/cat-aj.png',
          need: '清新治愈风，主色橘+米白，圆润字体，符合橘猫 IP',
          size: '16:9',
          watermark: false,
        },
        status: 'pending',
      },
    },
    /* 右上：封面 */
    {
      id: 'xhs_cover_1',
      type: 'XHSCoverGen',
      position: { x: 740, y: 80 },
      data: {
        kind: 'XHSCoverGen',
        config: { skillId: 'omi-cover', size: '3:4', watermark: false },
        status: 'pending',
      },
    },
    /* 右下：内容页 */
    {
      id: 'xhs_content_1',
      type: 'XHSContentGen',
      position: { x: 740, y: 380 },
      data: {
        kind: 'XHSContentGen',
        config: { skillId: 'omi-content', size: '3:4', watermark: false, concurrency: 2 },
        status: 'pending',
      },
    },
  ],
  edges: [
    { id: 'e1', source: 'prompt_1', sourceHandle: 'prompt', target: 'director_1', targetHandle: 'material' },
    { id: 'e2', source: 'director_1', sourceHandle: 'cover', target: 'xhs_cover_1', targetHandle: 'cover' },
    { id: 'e3', source: 'asset_1', sourceHandle: 'asset', target: 'xhs_cover_1', targetHandle: 'asset' },
    { id: 'e4', source: 'director_1', sourceHandle: 'contents', target: 'xhs_content_1', targetHandle: 'contents' },
    { id: 'e5', source: 'asset_1', sourceHandle: 'asset', target: 'xhs_content_1', targetHandle: 'asset' },
  ],
}

/* ------------------------------------------------------------------ */
/* 公共 API                                                            */
/* ------------------------------------------------------------------ */

export const TEMPLATES: WorkflowTemplate[] = [dailyTemplate, omiTemplate]

export const DEFAULT_TEMPLATE_ID = 'daily-light'

export function getTemplate(id: string): WorkflowTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id)
}

/** 默认初始化用 */
export const initialNodes = dailyTemplate.nodes
export const initialEdges = dailyTemplate.edges
