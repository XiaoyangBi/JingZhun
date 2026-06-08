import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'PromptTemplate',
  label: '起点 · Prompt 模板',
  category: 'input',
  description: '系统级 prompt 模板，含 {{变量}} 占位，输出拼接后的纯文本',
  inputs: [],
  outputs: [{ name: 'prompt', type: 'text' }],
  defaultConfig: {
    template:
      '你是麦当工作室的内容策划。\n\n围绕主题「{{主题}}」，目标受众是 {{受众}}，请输出{{输出形式}}。',
    variables: { 主题: '减脂餐', 受众: '上班族', 输出形式: '5 个爆款选题候选' },
    presets: [
      {
        label: '选题策划',
        template: '围绕主题「{{主题}}」，目标受众是 {{受众}}，请给我 {{数量}} 个爆款选题候选。',
      },
      {
        label: '脚本编剧',
        template: '你是资深短视频编剧。围绕「{{主题}}」写一份 {{时长}}秒 的脚本，风格 {{风格}}。',
      },
      {
        label: '改写润色',
        template: '把下面这段文案改写得更{{风格}}：\n\n{{原文}}',
      },
    ],
  },
}
