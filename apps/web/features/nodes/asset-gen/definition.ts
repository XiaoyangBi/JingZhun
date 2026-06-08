import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'AssetGen',
  label: 'Omi 资产生成器 🍌',
  category: 'visual',
  description: '把 IP 形象 + 风格关键词转化为「品牌视觉资产看板」（16:9）',
  inputs: [
    { name: 'ip_image', type: 'image', required: true },     // IP 形象参考图（本地路径或 URL）
    { name: 'need', type: 'text' },                          // 风格描述（可选，默认从 config 读）
  ],
  outputs: [{ name: 'asset', type: 'image' }],
  defaultConfig: {
    skillId: 'omi-asset',
    need: '清新治愈风，主色橘+米白，圆润字体',
    size: '16:9',
    model: 'qwen-image-2.0',
    watermark: false,
  },
}
