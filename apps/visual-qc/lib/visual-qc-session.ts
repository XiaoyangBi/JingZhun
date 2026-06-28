'use client'

import type { VisualQcAsset, VisualQcPlatformType, VisualQcTask } from '@jingzhun/types'

const STORAGE_KEY = 'visual-qc-wizard-session'

export interface VisualQcWizardDraft {
  title: string
  category: string
  highlights: string[]
  audience?: string
  priceBand?: string
  notes?: string
  platform: VisualQcPlatformType
  asset?: VisualQcAsset
  coverAsset?: VisualQcAsset
  task?: VisualQcTask
}

const DEFAULT_DRAFT: VisualQcWizardDraft = {
  title: '',
  category: '',
  highlights: ['首屏结果前置', '数字化证据', '字幕压缩到两行内'],
  audience: '',
  priceBand: '',
  notes: '',
  platform: 'douyin',
}

export function getDefaultDraft() {
  return { ...DEFAULT_DRAFT }
}

export function readWizardDraft(): VisualQcWizardDraft {
  if (typeof window === 'undefined') return getDefaultDraft()

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return getDefaultDraft()
    return {
      ...getDefaultDraft(),
      ...(JSON.parse(raw) as Partial<VisualQcWizardDraft>),
    }
  } catch {
    return getDefaultDraft()
  }
}

export function writeWizardDraft(draft: VisualQcWizardDraft) {
  if (typeof window === 'undefined') return
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
}

export function patchWizardDraft(patch: Partial<VisualQcWizardDraft>) {
  const current = readWizardDraft()
  const next = { ...current, ...patch }
  writeWizardDraft(next)
  return next
}

export function clearWizardDraft() {
  if (typeof window === 'undefined') return
  window.sessionStorage.removeItem(STORAGE_KEY)
}
