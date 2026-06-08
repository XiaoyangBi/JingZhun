import type { ScoredTopic, TopicSelectOutput } from '@maidan/types'
import type { NodeExecuteFn } from '../types'

export const execute: NodeExecuteFn = async ({ input, config }) => {
  const ranked = (input.ranked as ScoredTopic[]) ?? []
  const strategy = (config.strategy as string) ?? 'auto_top1'
  const idx = (config.selectedIndex as number) ?? 0

  if (strategy === 'auto_top1' || idx < 0 || idx >= ranked.length) {
    const selected = ranked[0]
    if (!selected) throw new Error('上游未提供候选选题')
    const out: TopicSelectOutput = { selected, pickedAt: new Date().toISOString() }
    return out as unknown as Record<string, unknown>
  }

  const selected = ranked[idx]!
  const out: TopicSelectOutput = { selected, pickedAt: new Date().toISOString() }
  return out as unknown as Record<string, unknown>
}
