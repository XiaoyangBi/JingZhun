/**
 * 客户端节点注册表（仅 definition + Canvas + Drawer）
 *
 * 不 import 任何节点的 execute.ts，避免把 node-only 模块（execa/fs/child_process）
 * 打进客户端 bundle
 */
import type { ComponentType } from 'react'
import type { NodeProps } from '@xyflow/react'
import type { NodeDefinition, NodeKind } from '@maidan/types'
import type { CanvasNode } from '@/lib/store'
import { GenericCanvas } from './_generic-canvas'
import { GenericDrawer } from './_generic-drawer'

// 各节点 definition + UI 单独 import（不带 execute）
import { definition as PromptTemplateDef } from './prompt-template/definition'
import { Canvas as PromptTemplateCanvas } from './prompt-template/canvas'
import { Drawer as PromptTemplateDrawer } from './prompt-template/drawer'

import { definition as TopicSearchDef } from './topic-search/definition'
import { Canvas as TopicSearchCanvas } from './topic-search/canvas'
import { Drawer as TopicSearchDrawer } from './topic-search/drawer'

import { definition as TopicScoreDef } from './topic-score/definition'
import { Canvas as TopicScoreCanvas } from './topic-score/canvas'
import { Drawer as TopicScoreDrawer } from './topic-score/drawer'

import { definition as TopicSelectDef } from './topic-select/definition'
import { Canvas as TopicSelectCanvas } from './topic-select/canvas'
import { Drawer as TopicSelectDrawer } from './topic-select/drawer'

import { definition as ScriptGenDef } from './script-gen/definition'
import { Canvas as ScriptGenCanvas } from './script-gen/canvas'
import { Drawer as ScriptGenDrawer } from './script-gen/drawer'

import { definition as PlatformAdaptDef } from './platform-adapt/definition'
import { Canvas as PlatformAdaptCanvas } from './platform-adapt/canvas'
import { Drawer as PlatformAdaptDrawer } from './platform-adapt/drawer'

import { definition as CoverGenDef } from './cover-gen/definition'
import { Canvas as CoverGenCanvas } from './cover-gen/canvas'
import { Drawer as CoverGenDrawer } from './cover-gen/drawer'

import { definition as ReviewDef } from './review/definition'
import { Canvas as ReviewCanvas } from './review/canvas'
import { Drawer as ReviewDrawer } from './review/drawer'

import { definition as NotebookDirectorDef } from './notebook-director/definition'
import { Canvas as NotebookDirectorCanvas } from './notebook-director/canvas'
import { Drawer as NotebookDirectorDrawer } from './notebook-director/drawer'

import { definition as AssetGenDef } from './asset-gen/definition'
import { Canvas as AssetGenCanvas } from './asset-gen/canvas'
import { Drawer as AssetGenDrawer } from './asset-gen/drawer'

import { definition as XHSCoverGenDef } from './xhs-cover-gen/definition'
import { Canvas as XHSCoverGenCanvas } from './xhs-cover-gen/canvas'
import { Drawer as XHSCoverGenDrawer } from './xhs-cover-gen/drawer'

import { definition as XHSContentGenDef } from './xhs-content-gen/definition'
import { Canvas as XHSContentGenCanvas } from './xhs-content-gen/canvas'
import { Drawer as XHSContentGenDrawer } from './xhs-content-gen/drawer'

import { definition as ImageInputDef } from './image-input/definition'
import { Canvas as ImageInputCanvas } from './image-input/canvas'
import { Drawer as ImageInputDrawer } from './image-input/drawer'

// 仅 definition（暂未做专属 UI 的节点）
import { definition as BrandContextDef } from './brand-context'
import { definition as XHSNineGridDef } from './xhs-nine-grid'
import { definition as LocalSaveDef } from './local-save'

interface ClientEntry {
  definition: NodeDefinition
  Canvas?: ComponentType<NodeProps>
  Drawer?: ComponentType<{ node: CanvasNode }>
}

const REGISTRY: Record<NodeKind, ClientEntry> = {
  PromptTemplate:{ definition: PromptTemplateDef, Canvas: PromptTemplateCanvas, Drawer: PromptTemplateDrawer },
  TopicSearch:  { definition: TopicSearchDef, Canvas: TopicSearchCanvas, Drawer: TopicSearchDrawer },
  TopicScore:   { definition: TopicScoreDef, Canvas: TopicScoreCanvas, Drawer: TopicScoreDrawer },
  TopicSelect:  { definition: TopicSelectDef, Canvas: TopicSelectCanvas, Drawer: TopicSelectDrawer },
  ScriptGen:    { definition: ScriptGenDef, Canvas: ScriptGenCanvas, Drawer: ScriptGenDrawer },
  PlatformAdapt:{ definition: PlatformAdaptDef, Canvas: PlatformAdaptCanvas, Drawer: PlatformAdaptDrawer },
  CoverGen:     { definition: CoverGenDef, Canvas: CoverGenCanvas, Drawer: CoverGenDrawer },
  Review:       { definition: ReviewDef, Canvas: ReviewCanvas, Drawer: ReviewDrawer },
  NotebookDirector: { definition: NotebookDirectorDef, Canvas: NotebookDirectorCanvas, Drawer: NotebookDirectorDrawer },
  AssetGen:     { definition: AssetGenDef, Canvas: AssetGenCanvas, Drawer: AssetGenDrawer },
  XHSCoverGen:  { definition: XHSCoverGenDef, Canvas: XHSCoverGenCanvas, Drawer: XHSCoverGenDrawer },
  XHSContentGen:{ definition: XHSContentGenDef, Canvas: XHSContentGenCanvas, Drawer: XHSContentGenDrawer },
  ImageInput:   { definition: ImageInputDef, Canvas: ImageInputCanvas, Drawer: ImageInputDrawer },
  BrandContext: { definition: BrandContextDef },
  XHSNineGrid:  { definition: XHSNineGridDef },
  LocalSave:    { definition: LocalSaveDef },
}

export function getDefinition(kind: NodeKind): NodeDefinition {
  const entry = REGISTRY[kind]
  if (!entry) throw new Error(`Unknown node kind: ${kind}`)
  return entry.definition
}

export function listDefinitions(): NodeDefinition[] {
  return Object.values(REGISTRY).map((e) => e.definition)
}

export function getNodeTypes(): Record<string, ComponentType<NodeProps>> {
  const map: Record<string, ComponentType<NodeProps>> = {}
  for (const [kind, entry] of Object.entries(REGISTRY)) {
    map[kind] = entry.Canvas ?? GenericCanvas
  }
  return map
}

export function getDrawer(kind: NodeKind): ComponentType<{ node: CanvasNode }> {
  return REGISTRY[kind]?.Drawer ?? GenericDrawer
}
