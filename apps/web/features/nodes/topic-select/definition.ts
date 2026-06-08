import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'TopicSelect',
  label: '选题筛选',
  category: 'control',
  description: '人工节点：从评分结果中选 1 个进入下游（或自动 Top1）',
  inputs: [{ name: 'ranked', type: 'json', required: true }],
  outputs: [{ name: 'selected', type: 'json' }],
  defaultConfig: { strategy: 'auto_top1' },
}
