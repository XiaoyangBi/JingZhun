import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'XHSContentGen',
  label: 'Omi 内容生成大师',
  category: 'visual',
  description: 'contents 数组 + 资产图 → 多张内容页图片（每页一张，3:4 2K）',
  inputs: [
    { name: 'contents', type: 'json', required: true },      // 来自 NotebookDirector.contents（数组）
    { name: 'asset', type: 'image', required: true },        // 来自 AssetGen.asset
  ],
  outputs: [{ name: 'images', type: 'image', many: true }],
  defaultConfig: {
    skillId: 'omi-content',
    size: '3:4',
    model: 'qwen-image-2.0',
    watermark: false,
    concurrency: 2,                                          // 并发出几张
  },
}
