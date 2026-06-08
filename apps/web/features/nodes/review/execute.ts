import { NodeAwaitingReviewError, type NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ input, config }) => {
  // autoPass：直接透传上游产物，不包壳子
  if (config.autoPass) {
    return input
  }
  // 否则：抛出特殊错误，让 runner 标记为 awaiting_review
  throw new NodeAwaitingReviewError()
}
