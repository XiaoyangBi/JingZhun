import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'NotebookDirector',
  label: '笔记导演',
  category: 'content',
  description: '小红书金牌内容架构师：把素材拆解成结构化分镜 JSON（cover + content[3-5 页]）',
  inputs: [
    { name: 'material', type: 'text', required: true },     // 原始素材
    { name: 'need', type: 'text' },                          // 用户内容需求（可选）
  ],
  outputs: [
    { name: 'cover', type: 'json' },          // 封面分镜数据
    { name: 'contents', type: 'json' },       // 内容页分镜数组
    { name: 'full', type: 'json' },           // 完整分镜
  ],
  defaultConfig: {
    model: 'qwen3.7-max',
    skillId: 'omi-director',                  // 默认挂载 Omi 笔记导演 skill
    maxPages: 5,
  },
}
