/**
 * ImageInput 服务端执行器
 * 把 config 里保存的图片信息原样输出到 image 端口
 */
import type { NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ config }) => {
  const url = String(config.url ?? '').trim()
  const path = String(config.path ?? '').trim()
  if (!url && !path) throw new Error('图片节点为空，请拖入图片')

  return {
    image: {
      url,
      path: path || url,    // 没有 path 时用 url（远程图）
      name: config.name ?? '',
      width: config.width ?? 0,
      height: config.height ?? 0,
    },
  }
}
