import type { NodeDefinition } from '@maidan/types'

export const definition: NodeDefinition = {
  kind: 'ImageInput',
  label: '图片输入',
  category: 'input',
  description: '画布拖入图片自动创建。可作为 IP 图、参考图、素材图等输入',
  inputs: [],
  outputs: [{ name: 'image', type: 'image' }],
  defaultConfig: {
    url: '',          // 图片 URL（前端可访问，如 /uploads/xxx.png）
    path: '',         // 服务器本地绝对路径（bl image edit 需要）
    name: '',         // 文件名
    size: 0,          // 字节数
    width: 0,
    height: 0,
  },
}
