import 'server-only'

import { existsSync } from 'node:fs'
import { access, copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import type { VisualQcAsset, VisualQcExampleCase, VisualQcPlatformType } from '@maidan/types'
import { makeFileSafe, nowIso } from './utils'

const DATA_DIR = resolve(process.cwd(), '.data')
const DATA_FILE = resolve(DATA_DIR, 'visual-qc-examples.json')
const EXAMPLE_DIR = resolve(process.cwd(), 'public', 'examples', 'visual-qc')
const UPLOAD_DIR = resolve(process.cwd(), 'public', 'uploads', 'visual-qc')

interface ExampleStore {
  examples: VisualQcExampleCase[]
}

interface SaveVisualQcExampleInput {
  title: string
  category: string
  priceBand?: string
  audience?: string
  platform: VisualQcPlatformType
  highlights: string[]
  notes?: string
  imageHint?: string
  asset: VisualQcAsset
}

function normalizeStore(parsed: unknown): ExampleStore {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as ExampleStore).examples)) {
    return { examples: [] }
  }
  return { examples: (parsed as ExampleStore).examples }
}

function tryParseStore(text: string): ExampleStore | null {
  try {
    return normalizeStore(JSON.parse(text))
  } catch {
    return null
  }
}

function salvageStore(text: string): ExampleStore | null {
  const endMarkers = ['\n  ]\n}', '\n]\n}', ']}']

  for (const marker of endMarkers) {
    const markerIndex = text.lastIndexOf(marker)
    if (markerIndex < 0) continue

    const candidate = text.slice(0, markerIndex + marker.length)
    const parsed = tryParseStore(candidate)
    if (parsed) return parsed
  }

  return null
}

async function readStore(): Promise<ExampleStore> {
  try {
    const text = await readFile(DATA_FILE, 'utf8')
    const parsed = tryParseStore(text)
    if (parsed) return parsed

    const salvaged = salvageStore(text)
    if (salvaged) {
      await writeStore(salvaged)
      return salvaged
    }

    return { examples: [] }
  } catch {
    return { examples: [] }
  }
}

async function writeStore(store: ExampleStore) {
  await mkdir(DATA_DIR, { recursive: true })
  const tempFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`
  await writeFile(tempFile, JSON.stringify(store, null, 2), 'utf8')
  await rename(tempFile, DATA_FILE)
}

function ensureAssetInsideUploadDir(assetPath: string) {
  const resolved = resolve(assetPath)
  const normalizedUploadDir = `${UPLOAD_DIR}/`
  if (!resolved.startsWith(normalizedUploadDir) && resolved !== UPLOAD_DIR) {
    throw new Error('仅支持将当前上传素材保存为案例')
  }
  return resolved
}

function inferExtension(asset: VisualQcAsset) {
  const byPath = extname(asset.path).toLowerCase()
  if (byPath) return byPath

  if (asset.mimeType === 'image/jpeg') return '.jpg'
  if (asset.mimeType === 'image/webp') return '.webp'
  if (asset.mimeType === 'image/gif') return '.gif'
  if (asset.mimeType.startsWith('video/')) return '.mp4'
  return '.png'
}

function createUniqueBasename(base: string) {
  let candidate = base
  let index = 2

  while (
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.png`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.jpg`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.jpeg`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.webp`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.gif`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.mp4`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.mov`)) ||
    existsSync(resolve(EXAMPLE_DIR, `${candidate}.webm`))
  ) {
    candidate = `${base}-${index}`
    index += 1
  }

  return candidate
}

export async function listSavedVisualQcExamples() {
  const store = await readStore()
  return store.examples.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
}

export async function saveVisualQcExample(input: SaveVisualQcExampleInput) {
  const sourcePath = ensureAssetInsideUploadDir(input.asset.path)
  await access(sourcePath)
  await mkdir(EXAMPLE_DIR, { recursive: true })

  const preferredBasename = makeFileSafe(input.title || input.asset.name || 'visual-qc-example')
  const assetBasename = createUniqueBasename(preferredBasename)
  const ext = inferExtension(input.asset)
  await copyFile(sourcePath, resolve(EXAMPLE_DIR, `${assetBasename}${ext}`))

  const example: VisualQcExampleCase = {
    id: `saved-${assetBasename}`,
    name: input.title.trim(),
    category: input.category.trim(),
    priceBand: input.priceBand?.trim() ?? '',
    audience: input.audience?.trim() ?? '',
    platform: input.platform,
    highlights: input.highlights.map((item) => item.trim()).filter(Boolean).slice(0, 5),
    notes: input.notes?.trim() ?? '',
    imageHint: input.imageHint?.trim() || input.title.trim(),
    assetBasename,
    createdAt: nowIso(),
  }

  const store = await readStore()
  store.examples = [example, ...store.examples.filter((item) => item.id !== example.id)]
  await writeStore(store)
  return example
}
