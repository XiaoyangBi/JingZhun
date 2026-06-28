'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const STEPS = [
  { step: 1 as const, title: '步骤 1', desc: '上传素材', href: '/single' },
  { step: 2 as const, title: '步骤 2', desc: '视觉质检', href: '/single/analyze' },
  { step: 3 as const, title: '步骤 3', desc: '自动改稿', href: '/single/remake' },
]

export function Panel({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={cn(
        'rounded-[28px] border border-white/10 bg-white/[0.04] p-5 shadow-[0_24px_80px_rgba(8,16,32,0.18)] backdrop-blur',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function ScorePill({
  label,
  score,
}: {
  label: string
  score: number
}) {
  const tone =
    score >= 75
      ? 'border-rose-300/20 bg-rose-300/10 text-rose-100'
      : score >= 45
        ? 'border-amber-300/20 bg-amber-300/10 text-amber-100'
        : 'border-emerald-300/20 bg-emerald-300/10 text-emerald-100'

  return (
    <div className={cn('rounded-[20px] border p-4', tone)}>
      <div className="text-xs text-white/60">{label}</div>
      <div className="mt-2 text-2xl font-semibold">{score}</div>
    </div>
  )
}

export function WizardShell({
  currentStep,
  title,
  description,
  children,
}: {
  currentStep: 1 | 2 | 3
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <main className="min-h-screen bg-[#08111f] px-5 py-5 text-white md:px-6">
      <div className="mx-auto max-w-[1320px]">
        <header className="mb-5 rounded-[30px] border border-white/10 bg-white/5 px-5 py-5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.35em] text-cyan-200/70">JINGZHUN</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">{title}</h1>
              {description ? <p className="mt-2 text-sm text-slate-300">{description}</p> : null}
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/35 hover:text-white"
              >
                首页
              </Link>
              <Link
                href="/batch"
                className="rounded-full bg-cyan-300 px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-cyan-200"
              >
                批量运营
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {STEPS.map((item) => {
              const active = item.step === currentStep
              const complete = item.step < currentStep
              return (
                <Link
                  key={item.step}
                  href={item.href}
                  className={cn(
                    'rounded-[22px] border px-4 py-4 transition',
                    active
                      ? 'border-cyan-300/40 bg-cyan-300/12'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20',
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-xs uppercase tracking-[0.22em] text-slate-400">{item.title}</div>
                      <div className="mt-2 text-base font-medium text-white">{item.desc}</div>
                    </div>
                    <div
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-full border text-sm',
                        active
                          ? 'border-cyan-300/40 bg-cyan-300 text-slate-950'
                          : complete
                            ? 'border-emerald-300/30 bg-emerald-300/15 text-emerald-100'
                            : 'border-white/10 text-slate-300',
                      )}
                    >
                      {item.step}
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </header>

        {children}
      </div>
    </main>
  )
}
