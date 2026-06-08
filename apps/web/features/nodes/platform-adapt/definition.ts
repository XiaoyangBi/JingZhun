import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'PlatformAdapt',
  label: '多平台改写',
  category: 'content',
  description: '一稿多平台：B站/抖音/小红书/公众号差异化适配',
  inputs: [{ name: 'script', type: 'json', required: true }],
  outputs: [
    { name: 'bilibili', type: 'json' },
    { name: 'douyin', type: 'json' },
    { name: 'xhs', type: 'json' },
  ],
  defaultConfig: { platforms: ['bilibili', 'douyin', 'xhs'] },
}
