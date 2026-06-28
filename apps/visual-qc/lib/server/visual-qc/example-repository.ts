import 'server-only'

import { existsSync } from 'node:fs'
import { access, copyFile, mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import type { VisualQcAsset, VisualQcExampleCase, VisualQcPlatformType } from '@jingzhun/types'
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

interface UpdateVisualQcExampleInput {
  title?: string
  category?: string
  priceBand?: string
  audience?: string
  platform?: VisualQcPlatformType
  highlights?: string[]
  notes?: string
  imageHint?: string
  asset?: VisualQcAsset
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

function findStoredAssetPath(assetBasename: string) {
  const extensions = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.mp4', '.mov', '.webm']
  for (const ext of extensions) {
    const filePath = resolve(EXAMPLE_DIR, `${assetBasename}${ext}`)
    if (existsSync(filePath)) return filePath
  }
  return null
}

async function removeStoredAsset(assetBasename: string) {
  const storedPath = findStoredAssetPath(assetBasename)
  if (!storedPath) return
  await unlink(storedPath).catch(() => {})
}

function normalizeExampleInput(input: SaveVisualQcExampleInput | UpdateVisualQcExampleInput, fallback?: VisualQcExampleCase) {
  return {
    name: input.title?.trim() || fallback?.name || '',
    category: input.category?.trim() || fallback?.category || '',
    priceBand: input.priceBand?.trim() ?? fallback?.priceBand ?? '',
    audience: input.audience?.trim() ?? fallback?.audience ?? '',
    platform: input.platform ?? fallback?.platform ?? 'douyin',
    highlights:
      input.highlights?.map((item) => item.trim()).filter(Boolean).slice(0, 5) ?? fallback?.highlights ?? [],
    notes: input.notes?.trim() ?? fallback?.notes ?? '',
    imageHint: input.imageHint?.trim() || fallback?.imageHint || input.title?.trim() || fallback?.name || '',
  }
}

export async function listSavedVisualQcExamples() {
  const store = await readStore()
  return store.examples.sort((a, b) => (b.updatedAt ?? b.createdAt ?? '').localeCompare(a.updatedAt ?? a.createdAt ?? ''))
}

export async function saveVisualQcExample(input: SaveVisualQcExampleInput) {
  const sourcePath = ensureAssetInsideUploadDir(input.asset.path)
  await access(sourcePath)
  await mkdir(EXAMPLE_DIR, { recursive: true })

  const preferredBasename = makeFileSafe(input.title || input.asset.name || 'visual-qc-example')
  const assetBasename = createUniqueBasename(preferredBasename)
  const ext = inferExtension(input.asset)
  await copyFile(sourcePath, resolve(EXAMPLE_DIR, `${assetBasename}${ext}`))
  const timestamps = { createdAt: nowIso(), updatedAt: nowIso() }
  const normalized = normalizeExampleInput(input)

  const example: VisualQcExampleCase = {
    id: `saved-${assetBasename}`,
    name: normalized.name,
    category: normalized.category,
    priceBand: normalized.priceBand,
    audience: normalized.audience,
    platform: normalized.platform,
    highlights: normalized.highlights,
    notes: normalized.notes,
    imageHint: normalized.imageHint,
    assetBasename,
    createdAt: timestamps.createdAt,
    updatedAt: timestamps.updatedAt,
  }

  const store = await readStore()
  store.examples = [example, ...store.examples.filter((item) => item.id !== example.id)]
  await writeStore(store)
  return example
}

export async function updateVisualQcExample(exampleId: string, input: UpdateVisualQcExampleInput) {
  const store = await readStore()
  const idx = store.examples.findIndex((item) => item.id === exampleId)
  if (idx < 0) return null

  const current = store.examples[idx]!
  const normalized = normalizeExampleInput(input, current)
  let nextBasename = current.assetBasename

  if (input.asset) {
    const sourcePath = ensureAssetInsideUploadDir(input.asset.path)
    await access(sourcePath)
    await mkdir(EXAMPLE_DIR, { recursive: true })
    await removeStoredAsset(current.assetBasename)
    const ext = inferExtension(input.asset)
    await copyFile(sourcePath, resolve(EXAMPLE_DIR, `${current.assetBasename}${ext}`))
    nextBasename = current.assetBasename
  }

  const nextExample: VisualQcExampleCase = {
    ...current,
    name: normalized.name,
    category: normalized.category,
    priceBand: normalized.priceBand,
    audience: normalized.audience,
    platform: normalized.platform,
    highlights: normalized.highlights,
    notes: normalized.notes,
    imageHint: normalized.imageHint,
    assetBasename: nextBasename,
    updatedAt: nowIso(),
  }

  store.examples[idx] = nextExample
  await writeStore(store)
  return nextExample
}

export async function deleteVisualQcExample(exampleId: string) {
  const store = await readStore()
  const idx = store.examples.findIndex((item) => item.id === exampleId)
  if (idx < 0) return false

  const current = store.examples[idx]!
  store.examples.splice(idx, 1)
  await writeStore(store)
  await removeStoredAsset(current.assetBasename)
  return true
}
