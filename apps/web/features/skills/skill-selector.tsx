/**
 * SkillSelector：节点抽屉里复用的"挂载 Skill"组件
 *
 * 用法：
 *   <SkillSelector
 *     nodeKind="ScriptGen"
 *     value={config.skillId}
 *     onChange={(id) => updateNodeConfig(node.id, { skillId: id })}
 *   />
 */
'use client'

import { useState } from 'react'
import { ChevronDown, Wand2, X, Layers } from 'lucide-react'
import { listSkillsForNode, type SkillMeta } from '@/features/skills/registry'
import { cn } from '@/lib/utils'

interface Props {
  nodeKind: string
  value?: string
  onChange: (id: string | undefined) => void
}

export function SkillSelector({ nodeKind, value, onChange }: Props) {
  const [expanded, setExpanded] = useState(false)
  const skills = listSkillsForNode(nodeKind)
  const current = skills.find((s) => s.id === value)

  if (skills.length === 0) {
    return (
      <div className="rounded border border-dashed border-stone-200 bg-stone-50 p-2 text-center text-[10px] text-stone-400">
        尚无适合此节点的 skill
      </div>
    )
  }

  return (
    <div>
      {/* 当前选中态 */}
      <button
        onClick={() => setExpanded(!expanded)}
        className={cn(
          'flex w-full items-center justify-between rounded border px-2 py-1.5 transition',
          current
            ? 'border-violet-300 bg-violet-50'
            : 'border-stone-200 hover:border-violet-300 hover:bg-stone-50',
        )}
      >
        <div className="flex items-center gap-1.5">
          {current ? <Wand2 className="h-3 w-3 text-violet-600" /> : <Layers className="h-3 w-3 text-stone-400" />}
          <span
            className={cn(
              'text-[11px] font-medium',
              current ? 'text-violet-700' : 'text-stone-600',
            )}
          >
            {current ? current.name : '未挂载 skill'}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {current && (
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation()
                onChange(undefined)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.stopPropagation()
                  onChange(undefined)
                }
              }}
              className="rounded p-0.5 text-stone-400 hover:bg-violet-100 hover:text-violet-700"
              title="移除 skill"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <ChevronDown
            className={cn('h-3 w-3 text-stone-400 transition', expanded && 'rotate-180')}
          />
        </div>
      </button>

      {/* 展开列表 */}
      {expanded && (
        <div className="mt-1.5 space-y-1">
          {skills.map((s) => (
            <SkillRow
              key={s.id}
              skill={s}
              selected={value === s.id}
              onSelect={() => {
                onChange(s.id)
                setExpanded(false)
              }}
            />
          ))}
        </div>
      )}

      {current && !expanded && (
        <div className="mt-1.5 rounded bg-violet-50/50 p-2">
          <div className="line-clamp-2 text-[10px] leading-relaxed text-stone-600">
            {current.description}
          </div>
          {current.tags && current.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {current.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-violet-100 px-1.5 py-0.5 text-[9px] text-violet-700"
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function SkillRow({
  skill,
  selected,
  onSelect,
}: {
  skill: SkillMeta
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-full rounded border px-2 py-1.5 text-left transition',
        selected
          ? 'border-violet-400 bg-violet-50'
          : 'border-stone-200 bg-white hover:border-violet-300 hover:bg-violet-50/50',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'text-[11px] font-semibold',
            selected ? 'text-violet-700' : 'text-stone-800',
          )}
        >
          {skill.name}
        </span>
        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[9px] text-stone-500">
          {skill.category}
        </span>
      </div>
      <div className="mt-0.5 line-clamp-1 text-[10px] text-stone-500">{skill.description}</div>
    </button>
  )
}
