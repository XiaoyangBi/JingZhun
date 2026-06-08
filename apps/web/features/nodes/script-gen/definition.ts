import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'ScriptGen',
  label: '脚本生成',
  category: 'content',
  description: '生成视频脚本：开场钩子 + 分镜列表 + CTA',
  inputs: [
    { name: 'topic', type: 'json', required: true },
    { name: 'persona', type: 'json' },
  ],
  outputs: [{ name: 'script', type: 'json' }],
  defaultConfig: { length: 'medium', style: 'casual', enableThinking: false },
}
