import type { PromptTemplateOutput } from '@maidan/types'
import type { NodeExecuteFn } from '../types'
import { extractVariables, renderTemplate } from './template'

export const execute: NodeExecuteFn = async ({ config }) => {
  const template = String(config.template ?? '').trim()
  if (!template) throw new Error('模板为空，请填入 prompt 模板内容')

  const values = (config.variables as Record<string, string>) ?? {}
  const declared = extractVariables(template)
  const missing = declared.filter((v) => !values[v] || values[v].trim() === '')
  if (missing.length > 0) {
    throw new Error(`变量未填写：${missing.join(', ')}`)
  }

  const prompt = renderTemplate(template, values)
  const out: PromptTemplateOutput = {
    prompt,
    variables: Object.fromEntries(declared.map((k) => [k, values[k] ?? ''])),
  }
  return out as unknown as Record<string, unknown>
}
