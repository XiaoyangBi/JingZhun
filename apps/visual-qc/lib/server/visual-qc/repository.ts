import 'server-only'

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { VisualQcReport, VisualQcRemakeResult, VisualQcTask, VisualQcTaskStatus } from '@jingzhun/types'
import { nowIso } from './utils'

const DATA_DIR = resolve(process.cwd(), '.data')
const DATA_FILE = resolve(DATA_DIR, 'visual-qc-tasks.json')

interface TaskStore {
  tasks: VisualQcTask[]
}

function normalizeStore(parsed: unknown): TaskStore {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray((parsed as TaskStore).tasks)) {
    return { tasks: [] }
  }
  return { tasks: (parsed as TaskStore).tasks }
}

function tryParseStore(text: string): TaskStore | null {
  try {
    return normalizeStore(JSON.parse(text))
  } catch {
    return null
  }
}

function salvageStore(text: string): TaskStore | null {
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

async function readStore(): Promise<TaskStore> {
  try {
    const text = await readFile(DATA_FILE, 'utf8')
    const parsed = tryParseStore(text)
    if (parsed) return parsed

    const salvaged = salvageStore(text)
    if (salvaged) {
      await writeStore(salvaged)
      return salvaged
    }

    return { tasks: [] }
  } catch {
    return { tasks: [] }
  }
}

async function writeStore(store: TaskStore) {
  await mkdir(DATA_DIR, { recursive: true })
  const tempFile = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`
  await writeFile(tempFile, JSON.stringify(store, null, 2), 'utf8')
  await rename(tempFile, DATA_FILE)
}

export async function createVisualQcTask(task: VisualQcTask) {
  const store = await readStore()
  store.tasks.unshift(task)
  await writeStore(store)
  return task
}

export async function listVisualQcTasks(userId: string) {
  const store = await readStore()
  return store.tasks
    .filter((task) => task.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export async function getVisualQcTask(taskId: string, userId: string) {
  const tasks = await listVisualQcTasks(userId)
  return tasks.find((task) => task.id === taskId) ?? null
}

export async function updateVisualQcTask(
  taskId: string,
  userId: string,
  patch: Partial<Pick<VisualQcTask, 'report' | 'result' | 'status'>>,
) {
  const store = await readStore()
  const idx = store.tasks.findIndex((task) => task.id === taskId && task.userId === userId)
  if (idx < 0) return null

  const current = store.tasks[idx]!
  const nextTask: VisualQcTask = {
    ...current,
    report: patch.report ?? current.report,
    result: patch.result ?? current.result,
    status: patch.status ?? current.status,
    updatedAt: nowIso(),
  }
  store.tasks[idx] = nextTask
  await writeStore(store)
  return store.tasks[idx]
}

export async function saveTaskAnalysis(
  taskId: string,
  userId: string,
  report: VisualQcReport,
  status: VisualQcTaskStatus = 'analyzed',
) {
  return updateVisualQcTask(taskId, userId, { report, status })
}

export async function saveTaskRemake(
  taskId: string,
  userId: string,
  result: VisualQcRemakeResult,
  status: VisualQcTaskStatus = 'remade',
) {
  return updateVisualQcTask(taskId, userId, { result, status })
}
