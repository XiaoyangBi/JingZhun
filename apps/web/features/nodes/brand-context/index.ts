import type { NodeDefinition } from '@maidan/types'
import type { NodeExecuteFn } from '../types'

export const definition: NodeDefinition = {
  kind: 'BrandContext',
  label: '品牌调性',
  category: 'input',
  description: '注入麦当 IP 风格 / 禁忌词 / 目标受众',
  inputs: [],
  outputs: [{ name: 'persona', type: 'json' }],
  defaultConfig: { tone: '麦当口语化', persona: '橘猫AJ' },
}

export const execute: NodeExecuteFn = async ({ config }) => ({
  persona: { tone: config.tone ?? '麦当口语化', persona: config.persona ?? '橘猫AJ' },
})
