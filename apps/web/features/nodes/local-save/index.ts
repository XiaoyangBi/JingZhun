import type { NodeDefinition } from '@maidan/types'
import type { NodeExecuteFn } from '../types'

export const definition: NodeDefinition = {
  kind: 'LocalSave',
  label: '保存归档',
  category: 'output',
  description: '保存所有产物到本地目录 / Supabase Storage（待接入）',
  inputs: [{ name: 'data', type: 'any', required: true, many: true }],
  outputs: [],
  defaultConfig: { dir: 'output' },
}

export const execute: NodeExecuteFn = async ({ input }) => ({ ok: true, ...input })
