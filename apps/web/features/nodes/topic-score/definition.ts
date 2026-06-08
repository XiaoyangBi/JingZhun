import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'TopicScore',
  label: '选题评分',
  category: 'topic',
  description: '多维评分（爆款潜力/调性/难度/差异化）并排序',
  inputs: [
    { name: 'topics', type: 'json', required: true },
    { name: 'persona', type: 'json' },
  ],
  outputs: [{ name: 'ranked', type: 'json' }],
  defaultConfig: {
    model: 'qwen3.7-max',
    dimensions: ['viral', 'tone', 'difficulty', 'differentiation'],
    topK: 3,
  },
}
