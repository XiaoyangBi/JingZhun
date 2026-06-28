'use client'

import { useEffect, useMemo, useState, type ChangeEvent, type DragEvent } from 'react'
import { useRouter } from 'next/navigation'
import type { VisualQcAsset, VisualQcExampleCase, VisualQcParseDraft, VisualQcPlatformType } from '@jingzhun/types'
import { Film, ImageUp, Loader2, Sparkles, UploadCloud, Wand2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getDefaultDraft, patchWizardDraft, readWizardDraft, type VisualQcWizardDraft } from '@/lib/visual-qc-session'
import { Panel, WizardShell } from './wizard-ui'

const PLATFORM_OPTIONS: Array<{ value: VisualQcPlatformType; label: string }> = [
  { value: 'douyin', label: '抖音' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'taobao', label: '淘宝' },
  { value: 'tmall', label: '天猫' },
  { value: 'jd', label: '京东' },
  { value: 'pdd', label: '拼多多' },
]

const EXAMPLE_CASES: VisualQcExampleCase[] = [
  {
    id: 'heated-pillow',
    name: '人体工学热敷颈椎枕',
    category: '家居保暖 / 理疗枕',
    priceBand: '99-169',
    audience: '办公室久坐人群 / 颈肩不适人群 / 秋冬怕冷女性',
    platform: 'taobao',
    highlights: ['热敷护颈', '石墨烯速热', '三档调温', '可拆洗枕套'],
    notes: '建议先突出热敷护颈，再补充可拆洗和充电头信息。',
    imageHint: '蓝色碎花热敷颈椎枕',
    assetBasename: 'heated-pillow',
  },
  {
    id: 'spicy-snack',
    name: '素大刀肉辣条大包',
    category: '休闲零食 / 辣味面制品',
    priceBand: '9.9-19.9',
    audience: '学生党 / 怀旧零食人群 / 重口味零食用户',
    platform: 'pdd',
    highlights: ['童年怀旧', '香辣过瘾', '大包装更划算', '独立小包方便分享'],
    notes: '建议缩减重复字样，重点突出口味、分量和价格感。',
    imageHint: '红色大包辣条',
    assetBasename: 'spicy-snack',
  },
  {
    id: 'philips-earbuds',
    name: '飞利浦开放式蓝牙耳机',
    category: '数码配件 / 蓝牙耳机',
    priceBand: '129-199',
    audience: '通勤用户 / 运动用户 / 不喜欢入耳式人群',
    platform: 'jd',
    highlights: ['0感佩戴', '超长续航', '蓝牙 6.0', '赠迷你小音响'],
    notes: '建议先打 0 感佩戴主卖点，再保留续航和赠品信息。',
    imageHint: '深蓝色飞利浦耳机',
    assetBasename: 'philips-earbuds',
  },
  {
    id: 'sports-watch',
    name: '专业运动智能手表',
    category: '智能穿戴 / 运动手表',
    priceBand: '199-399',
    audience: '运动人群 / 跑步用户 / 男性数码消费人群',
    platform: 'douyin',
    highlights: ['GPS+北斗定位', '5ATM 防水', '次日达', '限时补贴'],
    notes: '建议首屏先讲运动定位与防水，再补充发货和优惠信息。',
    imageHint: '灰白色专业运动手表',
    assetBasename: 'sports-watch',
  },
]

const EXAMPLE_ASSET_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'mp4', 'mov', 'webm'] as const

function formatFileSize(size?: number) {
  if (!size) return '未知大小'
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

async function getMediaMeta(file: File) {
  const url = URL.createObjectURL(file)
  try {
    if (file.type.startsWith('video/')) {
      const meta = await new Promise<{ duration?: number; width?: number; height?: number }>((resolve, reject) => {
        const video = document.createElement('video')
        video.preload = 'metadata'
        video.onloadedmetadata = () => resolve({ duration: video.duration, width: video.videoWidth, height: video.videoHeight })
        video.onerror = () => reject(new Error('视频元数据读取失败'))
        video.src = url
      })
      return meta
    }

    const meta = await new Promise<{ width?: number; height?: number }>((resolve, reject) => {
      const image = new window.Image()
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
      image.onerror = () => reject(new Error('图片元数据读取失败'))
      image.src = url
    })
    return meta
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function StepUploadPage() {
  const router = useRouter()
  const [draft, setDraft] = useState<VisualQcWizardDraft>(getDefaultDraft())
  const [assetFile, setAssetFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [assetPreview, setAssetPreview] = useState<string | null>(null)
  const [coverPreview, setCoverPreview] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [savingExample, setSavingExample] = useState(false)
  const [renamingExample, setRenamingExample] = useState(false)
  const [updatingExample, setUpdatingExample] = useState(false)
  const [deletingExample, setDeletingExample] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [parseObservation, setParseObservation] = useState<string | null>(null)
  const [selectedExampleId, setSelectedExampleId] = useState<string | null>(null)
  const [exampleLoadingId, setExampleLoadingId] = useState<string | null>(null)
  const [savedExamples, setSavedExamples] = useState<VisualQcExampleCase[]>([])

  useEffect(() => {
    const stored = readWizardDraft()
    setDraft(stored)
    if (stored.asset?.url) setAssetPreview(stored.asset.url)
    if (stored.coverAsset?.url) setCoverPreview(stored.coverAsset.url)
    void requestSavedExamples().then((items) => setSavedExamples(items)).catch(() => {})
  }, [])

  const highlightText = useMemo(() => draft.highlights.join('\n'), [draft.highlights])
  const combinedExamples = useMemo(() => [...savedExamples, ...EXAMPLE_CASES], [savedExamples])
  const selectedSavedExample = useMemo(
    () => savedExamples.find((item) => item.id === selectedExampleId) ?? null,
    [savedExamples, selectedExampleId],
  )

  useEffect(() => {
    if (selectedExampleId || !draft.title) return
    setSelectedExampleId(combinedExamples.find((item) => item.name === draft.title)?.id ?? null)
  }, [combinedExamples, draft.title, selectedExampleId])

  function setField<K extends keyof VisualQcWizardDraft>(key: K, value: VisualQcWizardDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updateHighlights(value: string) {
    setDraft((current) => ({
      ...current,
      highlights: value
        .split('\n')
        .map((item) => item.trim())
        .filter(Boolean),
    }))
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>, kind: 'asset' | 'cover') {
    const file = event.target.files?.[0] ?? null

    if (kind === 'asset') {
      setSelectedExampleId(null)
      setParseObservation(null)
      setError(null)
      setAssetFile(file)
      setAssetPreview(file ? URL.createObjectURL(file) : draft.asset?.url ?? null)
      setDraft((current) => ({ ...current, asset: undefined, task: undefined }))
      return
    }

    setError(null)
    setCoverFile(file)
    setCoverPreview(file ? URL.createObjectURL(file) : draft.coverAsset?.url ?? null)
    setDraft((current) => ({ ...current, coverAsset: undefined, task: undefined }))
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragActive(false)
    const file = event.dataTransfer.files?.[0]
    if (!file) return
    setSelectedExampleId(null)
    setParseObservation(null)
    setError(null)
    setAssetFile(file)
    setAssetPreview(URL.createObjectURL(file))
    setDraft((current) => ({ ...current, asset: undefined, task: undefined }))
  }

  async function uploadFile(file: File): Promise<VisualQcAsset> {
    const meta = await getMediaMeta(file).catch(() => ({}))
    const form = new FormData()
    form.set('file', file)
    const res = await fetch('/api/visual-qc/upload', { method: 'POST', body: form })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? '素材上传失败')
    return { ...json.asset, ...meta } as VisualQcAsset
  }

  async function requestSavedExamples(): Promise<VisualQcExampleCase[]> {
    const res = await fetch('/api/visual-qc/examples')
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? '读取案例失败')
    return Array.isArray(json.examples) ? (json.examples as VisualQcExampleCase[]) : []
  }

  async function readExampleFile(example: VisualQcExampleCase): Promise<File> {
    for (const ext of EXAMPLE_ASSET_EXTENSIONS) {
      const assetUrl = `/examples/visual-qc/${example.assetBasename}.${ext}`
      const res = await fetch(assetUrl)
      if (!res.ok) continue
      const blob = await res.blob()
      const fallbackType =
        ext === 'mov'
          ? 'video/quicktime'
          : ext === 'mp4' || ext === 'webm'
            ? `video/${ext}`
            : `image/${ext}`
      return new File([blob], `${example.assetBasename}.${ext}`, {
        type: blob.type || fallbackType,
      })
    }

    throw new Error(`未找到示例主图，请将文件放到 public/examples/visual-qc/，文件名使用 ${example.assetBasename}.png 或 .jpg`)
  }

  async function ensureUploadedAsset(): Promise<VisualQcAsset | undefined> {
    if (!assetFile) return draft.asset

    const asset = await uploadFile(assetFile)
    const nextDraft = { ...draft, asset, task: undefined }
    setDraft(nextDraft)
    patchWizardDraft(nextDraft)
    setAssetFile(null)
    setAssetPreview(asset.url)
    return asset
  }

  async function requestParseDraft(asset: VisualQcAsset): Promise<VisualQcParseDraft> {
    const res = await fetch('/api/visual-qc/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        asset,
        platformHint: draft.platform,
      }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? '商品信息解析失败')
    return json.draft as VisualQcParseDraft
  }

  async function requestSaveExample(asset: VisualQcAsset): Promise<VisualQcExampleCase> {
    const res = await fetch('/api/visual-qc/examples', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: draft.title,
        category: draft.category,
        highlights: draft.highlights,
        audience: draft.audience,
        platform: draft.platform,
        priceBand: draft.priceBand,
        notes: draft.notes,
        imageHint: parseObservation ?? draft.title,
        asset,
      }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? '保存案例失败')
    return json.example as VisualQcExampleCase
  }

  async function requestUpdateExample(
    exampleId: string,
    payload: Partial<{
      title: string
      category: string
      highlights: string[]
      audience: string
      platform: VisualQcPlatformType
      priceBand: string
      notes: string
      imageHint: string
      asset: VisualQcAsset
    }>,
  ): Promise<VisualQcExampleCase> {
    const res = await fetch(`/api/visual-qc/examples/${encodeURIComponent(exampleId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? '更新案例失败')
    return json.example as VisualQcExampleCase
  }

  async function requestDeleteExample(exampleId: string) {
    const res = await fetch(`/api/visual-qc/examples/${encodeURIComponent(exampleId)}`, {
      method: 'DELETE',
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? '删除案例失败')
  }

  async function applyExample(example: VisualQcExampleCase) {
    const nextDraft: VisualQcWizardDraft = {
      ...draft,
      title: example.name,
      category: example.category,
      priceBand: example.priceBand,
      audience: example.audience,
      platform: example.platform,
      highlights: example.highlights,
      notes: example.notes,
      coverAsset: undefined,
      task: undefined,
    }

    setSelectedExampleId(example.id)
    setExampleLoadingId(example.id)
    setDraft(nextDraft)
    setCoverFile(null)
    setCoverPreview(null)
    setError(null)
    setParseObservation(null)

    try {
      const file = await readExampleFile(example)
      const previewUrl = URL.createObjectURL(file)
      setAssetFile(file)
      setAssetPreview(previewUrl)
      const asset = await uploadFile(file)
      const completedDraft = { ...nextDraft, asset }
      setDraft(completedDraft)
      patchWizardDraft(completedDraft)
      setAssetFile(null)
      setAssetPreview(asset.url)
    } catch (err) {
      setAssetFile(null)
      setAssetPreview(null)
      setDraft(nextDraft)
      patchWizardDraft(nextDraft)
      setError(err instanceof Error ? err.message : '示例主图自动上传失败')
    } finally {
      setExampleLoadingId(null)
    }
  }

  async function handleSaveExample() {
    if (!assetFile && !draft.asset) {
      setError('请先上传主图或短视频素材')
      return
    }
    if (!draft.title.trim() || !draft.category.trim() || draft.highlights.length === 0) {
      setError('请先补全标题、类目和核心卖点，再保存为案例')
      return
    }

    setSavingExample(true)
    setError(null)
    try {
      const asset = await ensureUploadedAsset()
      if (!asset) throw new Error('素材上传失败')
      const example = await requestSaveExample(asset)
      setSavedExamples((current) => [example, ...current.filter((item) => item.id !== example.id)])
      setSelectedExampleId(example.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存案例失败')
    } finally {
      setSavingExample(false)
    }
  }

  async function handleRenameExample() {
    if (!selectedSavedExample) return
    if (!draft.title.trim()) {
      setError('请先填写当前标题，再重命名案例')
      return
    }

    setRenamingExample(true)
    setError(null)
    try {
      const example = await requestUpdateExample(selectedSavedExample.id, {
        title: draft.title,
        imageHint: parseObservation ?? draft.title,
      })
      setSavedExamples((current) => current.map((item) => (item.id === example.id ? example : item)))
      setSelectedExampleId(example.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : '重命名案例失败')
    } finally {
      setRenamingExample(false)
    }
  }

  async function handleOverwriteExample() {
    if (!selectedSavedExample) return
    if (!draft.title.trim() || !draft.category.trim() || draft.highlights.length === 0) {
      setError('请先补全标题、类目和核心卖点，再覆盖案例')
      return
    }

    setUpdatingExample(true)
    setError(null)
    try {
      const asset = await ensureUploadedAsset()
      const example = await requestUpdateExample(selectedSavedExample.id, {
        title: draft.title,
        category: draft.category,
        highlights: draft.highlights,
        audience: draft.audience ?? '',
        platform: draft.platform,
        priceBand: draft.priceBand ?? '',
        notes: draft.notes ?? '',
        imageHint: parseObservation ?? draft.title,
        asset,
      })
      setSavedExamples((current) => current.map((item) => (item.id === example.id ? example : item)))
      setSelectedExampleId(example.id)
    } catch (err) {
      setError(err instanceof Error ? err.message : '覆盖案例失败')
    } finally {
      setUpdatingExample(false)
    }
  }

  async function handleDeleteExample() {
    if (!selectedSavedExample) return

    const confirmed = window.confirm(`确认删除案例「${selectedSavedExample.name}」吗？`)
    if (!confirmed) return

    setDeletingExample(true)
    setError(null)
    try {
      await requestDeleteExample(selectedSavedExample.id)
      setSavedExamples((current) => current.filter((item) => item.id !== selectedSavedExample.id))
      setSelectedExampleId(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除案例失败')
    } finally {
      setDeletingExample(false)
    }
  }

  async function handleAutoParse() {
    if (!assetFile && !draft.asset) {
      setError('请先上传主图或短视频素材')
      return
    }

    setParsing(true)
    setError(null)
    try {
      const asset = await ensureUploadedAsset()
      if (!asset) throw new Error('素材上传失败')
      const parsed = await requestParseDraft(asset)
      const nextDraft: VisualQcWizardDraft = {
        ...draft,
        title: parsed.title || draft.title,
        category: parsed.category || draft.category,
        highlights: parsed.highlights.length > 0 ? parsed.highlights : draft.highlights,
        audience: parsed.audience ?? '',
        priceBand: parsed.priceBand ?? '',
        notes: parsed.notes ?? '',
        asset,
        task: undefined,
      }
      setDraft(nextDraft)
      patchWizardDraft(nextDraft)
      setParseObservation(parsed.visualObservation?.trim() || null)
    } catch (err) {
      setError(err instanceof Error ? err.message : '商品信息解析失败')
    } finally {
      setParsing(false)
    }
  }

  async function handleNext() {
    if (!assetFile && !draft.asset) {
      setError('请先上传主图或短视频素材')
      return
    }
    if (!draft.title.trim() || !draft.category.trim() || draft.highlights.length === 0) {
      setError('请至少填写商品标题、类目和一个核心卖点')
      return
    }

    setSubmitting(true)
    setError(null)
    try {
      const asset = await ensureUploadedAsset()
      const coverAsset = coverFile ? await uploadFile(coverFile) : draft.coverAsset
      patchWizardDraft({
        ...draft,
        asset,
        coverAsset,
        task: undefined,
      })
      router.push('/single/analyze')
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <WizardShell currentStep={1} title="步骤 1：上传素材与填写商品信息" description="上传素材并填写基础信息。">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_360px]">
        <Panel className="space-y-4">
          <div className="flex items-center gap-3 text-sm text-slate-200">
            <UploadCloud className="h-4 w-4 text-cyan-300" />
            素材上传
          </div>

          <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-center gap-2 text-sm text-white">
              <Sparkles className="h-4 w-4 text-cyan-300" />
              预置案例
            </div>
            <p className="mt-2 text-xs text-slate-400">点一下自动填表并上传主图。</p>
            <div className="mt-3 grid gap-2">
              {combinedExamples.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyExample(item)}
                  className={cn(
                    'rounded-[18px] border px-4 py-3 text-left transition',
                    selectedExampleId === item.id
                      ? 'border-cyan-300/40 bg-cyan-300/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]',
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-white">
                        {item.name}
                        {exampleLoadingId === item.id ? <span className="ml-2 text-xs text-cyan-200">上传中</span> : null}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">{item.imageHint}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {item.id.startsWith('saved-') ? (
                        <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[11px] text-cyan-100">
                          已保存
                        </div>
                      ) : null}
                      <div className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-300">
                        {PLATFORM_OPTIONS.find((platform) => platform.value === item.platform)?.label}
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <label
            className={cn(
              'block rounded-[24px] border border-dashed bg-slate-950/35 p-5 transition',
              dragActive ? 'border-cyan-300 bg-cyan-300/10' : 'border-white/15',
            )}
            onDragOver={(event) => {
              event.preventDefault()
              setDragActive(true)
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
          >
            <div className="flex items-center gap-3 text-sm text-white">
              <ImageUp className="h-5 w-5 text-cyan-300" />
              上传主图或短视频
            </div>
            <p className="mt-2 text-xs text-slate-400">支持拖拽上传；上传后可一键解析商品信息。</p>
            <input
              className="mt-4 block w-full text-sm text-slate-300 file:mr-3 file:rounded-full file:border-0 file:bg-cyan-300 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-950"
              type="file"
              accept="image/*,video/*"
              onChange={(event) => handleFileChange(event, 'asset')}
            />
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAutoParse}
                disabled={parsing || exampleLoadingId !== null || (!assetFile && !draft.asset)}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white transition hover:border-cyan-300/40 hover:bg-cyan-300/10 disabled:opacity-50"
              >
                {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-cyan-300" />}
                一键解析商品信息
              </button>
              <button
                type="button"
                onClick={handleSaveExample}
                disabled={savingExample || parsing || exampleLoadingId !== null || submitting || (!assetFile && !draft.asset)}
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white transition hover:border-white/20 hover:bg-white/[0.08] disabled:opacity-50"
              >
                {savingExample ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4 text-slate-200" />}
                保存为案例
              </button>
              <div className="text-xs text-slate-400">自动回填标题、类目、卖点、客群和备注，后续可继续手改。</div>
            </div>
            {parseObservation ? (
              <div className="mt-4 rounded-[18px] border border-cyan-300/15 bg-cyan-300/10 px-4 py-3 text-sm text-cyan-50">
                解析依据：{parseObservation}
              </div>
            ) : null}

            {assetPreview ? (
              <div className="mt-4 overflow-hidden rounded-[18px] border border-white/10 bg-slate-950/60 p-3">
                {(assetFile?.type.startsWith('video/') || draft.asset?.type === 'video') ? (
                  <video src={assetPreview} controls className="h-[420px] w-full rounded-[14px] bg-black object-contain xl:h-[460px]" />
                ) : (
                  <img
                    src={assetPreview}
                    alt="主素材预览"
                    className="h-[420px] w-full rounded-[14px] bg-slate-950 object-contain xl:h-[460px]"
                  />
                )}
              </div>
            ) : null}
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-xs text-slate-400">商品标题</label>
              <input
                value={draft.title}
                onChange={(event) => setField('title', event.target.value)}
                className="mt-2 w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
                placeholder="如：飞利浦开放式蓝牙耳机"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">商品类目</label>
              <input
                value={draft.category}
                onChange={(event) => setField('category', event.target.value)}
                className="mt-2 w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
                placeholder="如：数码配件 / 蓝牙耳机"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">目标人群</label>
              <input
                value={draft.audience ?? ''}
                onChange={(event) => setField('audience', event.target.value)}
                className="mt-2 w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
                placeholder="如：通勤 / 运动 / 女性用户"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">价格带</label>
              <input
                value={draft.priceBand ?? ''}
                onChange={(event) => setField('priceBand', event.target.value)}
                className="mt-2 w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
                placeholder="如：129-199"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
            <div>
              <label className="text-xs text-slate-400">目标平台</label>
              <select
                value={draft.platform}
                onChange={(event) => setField('platform', event.target.value as VisualQcPlatformType)}
                className="mt-2 w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
              >
                {PLATFORM_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value} className="bg-slate-900">
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs text-slate-400">核心卖点</label>
              <textarea
                value={highlightText}
                onChange={(event) => updateHighlights(event.target.value)}
                className="mt-2 min-h-[132px] w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
                placeholder={'每行一个卖点\n如：0感佩戴'}
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-400">补充备注</label>
            <textarea
              value={draft.notes ?? ''}
              onChange={(event) => setField('notes', event.target.value)}
              className="mt-2 min-h-[96px] w-full rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-300/40"
              placeholder="如：重点看首屏聚焦、字幕层级、平台风格。"
            />
          </div>

          {error ? (
            <div className="rounded-[18px] border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-cyan-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              下一步
            </button>
          </div>
        </Panel>

        <div className="space-y-5">
          <Panel className="space-y-3">
            <div className="text-sm font-medium text-white">当前信息</div>
            <div className="space-y-2 text-sm text-slate-300">
              <div>案例：{combinedExamples.find((item) => item.id === selectedExampleId)?.name || '未选择'}</div>
              <div>素材：{draft.asset?.name || assetFile?.name || '未上传'}</div>
              <div>大小：{formatFileSize(draft.asset?.size || assetFile?.size)}</div>
              <div>平台：{PLATFORM_OPTIONS.find((item) => item.value === draft.platform)?.label}</div>
            </div>
          </Panel>

          {selectedSavedExample ? (
            <Panel className="space-y-3">
              <div className="text-sm font-medium text-white">案例编辑器</div>
              <p className="text-xs leading-6 text-slate-400">
                当前表单就是编辑区。你可以先在左侧改标题、类目、卖点，再对这个已保存案例执行重命名、覆盖更新或删除。
              </p>
              <div className="rounded-[18px] border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-slate-300">
                <div>已选案例：{selectedSavedExample.name}</div>
                <div className="mt-1 text-xs text-slate-400">保存时间：{selectedSavedExample.updatedAt || selectedSavedExample.createdAt || '未知'}</div>
              </div>
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={handleRenameExample}
                  disabled={renamingExample || updatingExample || deletingExample}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-sm text-white transition hover:border-white/20 hover:bg-white/[0.08] disabled:opacity-50"
                >
                  {renamingExample ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  重命名为当前标题
                </button>
                <button
                  type="button"
                  onClick={handleOverwriteExample}
                  disabled={renamingExample || updatingExample || deletingExample}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-cyan-300/20 bg-cyan-300/10 px-4 py-2.5 text-sm text-cyan-50 transition hover:border-cyan-300/40 hover:bg-cyan-300/15 disabled:opacity-50"
                >
                  {updatingExample ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  覆盖当前案例
                </button>
                <button
                  type="button"
                  onClick={handleDeleteExample}
                  disabled={renamingExample || updatingExample || deletingExample}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-400/20 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-100 transition hover:border-rose-400/35 hover:bg-rose-500/15 disabled:opacity-50"
                >
                  {deletingExample ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  删除该案例
                </button>
              </div>
            </Panel>
          ) : null}

          <Panel className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
              <Film className="h-4 w-4 text-cyan-300" />
              封面图
            </div>
            <p className="text-xs text-slate-400">做视频任务时可额外上传封面。</p>
            <input
              className="block w-full text-sm text-slate-300 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white"
              type="file"
              accept="image/*"
              onChange={(event) => handleFileChange(event, 'cover')}
            />
            {coverPreview ? (
              <img src={coverPreview} alt="封面预览" className="rounded-[18px] border border-white/10 object-cover" />
            ) : null}
          </Panel>
        </div>
      </div>
    </WizardShell>
  )
}
