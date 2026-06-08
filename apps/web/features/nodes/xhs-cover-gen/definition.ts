import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'XHSCoverGen',
  label: 'Omi 封面生成大师',
  category: 'visual',
  description: 'cover_json + 资产图 → 小红书封面图（3:4，4K）',
  inputs: [
    { name: 'cover', type: 'json', required: true },         // 来自 NotebookDirector.cover
    { name: 'asset', type: 'image', required: true },        // 来自 AssetGen.asset
  ],
  outputs: [{ name: 'cover_image', type: 'image' }],
  defaultConfig: {
    skillId: 'omi-cover',
    size: '3:4',
    model: 'qwen-image-2.0',
    watermark: false,
  },
}
