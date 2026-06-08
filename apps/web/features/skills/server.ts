/**
 * Skill 服务端注册表（仅服务端用，可读 fs）
 */
import 'server-only'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Skill } from '@maidan/types'
import { SKILL_MANIFEST } from './registry'

const BUILTIN_DIR = resolve(process.cwd(), 'features/skills/builtin')

const cache = new Map<string, string>()

async function loadContent(file: string): Promise<string> {
  if (cache.has(file)) return cache.get(file)!
  const text = await readFile(resolve(BUILTIN_DIR, file), 'utf8')
  cache.set(file, text)
  return text
}

export async function getSkillContent(id: string): Promise<Skill | undefined> {
  const entry = SKILL_MANIFEST.find((s) => s.id === id)
  if (!entry) return undefined
  const content = await loadContent(entry.file)
  return {
    id: entry.id,
    name: entry.name,
    category: entry.category,
    description: entry.description,
    appliesTo: entry.appliesTo,
    tags: entry.tags,
    content,
    source: 'builtin',
    updatedAt: undefined,
  }
}
