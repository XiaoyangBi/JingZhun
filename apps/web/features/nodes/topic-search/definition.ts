import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'TopicSearch',
  label: '选题搜索',
  category: 'topic',
  description: '基于关键词、链接或上游 prompt 搜索/生成选题候选',
  // 输入端口可选：mode=upstream 时使用
  inputs: [{ name: 'input', type: 'text' }],
  outputs: [{ name: 'topics', type: 'json' }],
  defaultConfig: {
    mode: 'manual',
    manualKeyword: '',
    url: '',
    count: 5,
    freshness: '7d',
    language: 'zh',
  },
}
