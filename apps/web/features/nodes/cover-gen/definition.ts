import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'CoverGen',
  label: '封面生成',
  category: 'visual',
  description: '调用 bl image generate 生成视频封面图',
  inputs: [{ name: 'title', type: 'text', required: true }],
  outputs: [{ name: 'cover', type: 'image', many: true }],
  defaultConfig: {
    size: '9:16',
    style: 'handdrawn',
    count: 1,
    model: 'qwen-image-2.0',
    watermark: false,
  },
}
