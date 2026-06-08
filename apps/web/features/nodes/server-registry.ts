/**
 * 服务端节点注册表（仅 execute）
 * 仅在 Next.js Route Handler / Server Component 中使用
 */
import 'server-only'
import type { NodeKind } from '@maidan/types'
import type { NodeExecuteFn } from './types'

import { execute as PromptTemplateExec } from './prompt-template/execute'
import { execute as TopicSearchExec } from './topic-search/execute'
import { execute as TopicScoreExec } from './topic-score/execute'
import { execute as TopicSelectExec } from './topic-select/execute'
import { execute as ScriptGenExec } from './script-gen/execute'
import { execute as PlatformAdaptExec } from './platform-adapt/execute'
import { execute as CoverGenExec } from './cover-gen/execute'
import { execute as ReviewExec } from './review/execute'
import { execute as NotebookDirectorExec } from './notebook-director/execute'
import { execute as AssetGenExec } from './asset-gen/execute'
import { execute as XHSCoverGenExec } from './xhs-cover-gen/execute'
import { execute as XHSContentGenExec } from './xhs-content-gen/execute'
import { execute as ImageInputExec } from './image-input/execute'
import { execute as BrandContextExec } from './brand-context'
import { execute as XHSNineGridExec } from './xhs-nine-grid'
import { execute as LocalSaveExec } from './local-save'

const EXECUTORS: Partial<Record<NodeKind, NodeExecuteFn>> = {
  PromptTemplate: PromptTemplateExec,
  TopicSearch: TopicSearchExec,
  TopicScore: TopicScoreExec,
  TopicSelect: TopicSelectExec,
  ScriptGen: ScriptGenExec,
  PlatformAdapt: PlatformAdaptExec,
  CoverGen: CoverGenExec,
  Review: ReviewExec,
  NotebookDirector: NotebookDirectorExec,
  AssetGen: AssetGenExec,
  XHSCoverGen: XHSCoverGenExec,
  XHSContentGen: XHSContentGenExec,
  ImageInput: ImageInputExec,
  BrandContext: BrandContextExec,
  XHSNineGrid: XHSNineGridExec,
  LocalSave: LocalSaveExec,
}

export function getExecuteFn(kind: NodeKind): NodeExecuteFn | undefined {
  return EXECUTORS[kind]
}
