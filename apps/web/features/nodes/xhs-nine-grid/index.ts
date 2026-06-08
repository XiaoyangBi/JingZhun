import type { NodeDefinition } from '@maidan/types'
import type { NodeExecuteFn } from '../types'

export const definition: NodeDefinition = {
  kind: 'XHSNineGrid',
  label: '小红书九宫格',
  category: 'visual',
  description: '一次生成 9 张分镜图（待精装修）',
  inputs: [{ name: 'scenes', type: 'json', required: true }],
  outputs: [{ name: 'images', type: 'image', many: true }],
  defaultConfig: { size: '3:4', style: 'handdrawn' },
}

export const execute: NodeExecuteFn = async () => ({
  images: Array.from({ length: 9 }, (_, i) => `/api/placeholder/grid-${i + 1}.png`),
})
