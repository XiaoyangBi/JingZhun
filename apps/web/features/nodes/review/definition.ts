import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'Review',
  label: '人工审核',
  category: 'control',
  description: '通用暂停点：通过/重跑/锁定/分叉，autoPass 时直接透传',
  inputs: [{ name: 'data', type: 'any', required: true }],
  outputs: [{ name: 'data', type: 'any' }],
  defaultConfig: { autoPass: true },
}
