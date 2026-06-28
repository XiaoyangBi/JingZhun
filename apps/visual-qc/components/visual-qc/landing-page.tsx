import Link from 'next/link'
import { ArrowRight, Layers3, Sparkles } from 'lucide-react'

const FEATURES = ['低转化素材定位', '平台化改稿建议', '批量记录复盘']

export function LandingPage() {
  return (
    <main className="min-h-screen bg-[#08111f] px-5 py-5 text-white md:px-6">
      <div className="mx-auto max-w-[1320px]">
        <header className="rounded-[30px] border border-white/10 bg-white/5 px-6 py-5 backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.35em] text-cyan-200/65">JINGZHUN</p>
              <div className="mt-2 text-lg font-semibold text-white">镜准</div>
            </div>
            <Link
              href="/batch"
              className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 transition hover:border-cyan-300/35 hover:text-white"
            >
              进入批量运营
            </Link>
          </div>
        </header>

        <section className="mt-5 rounded-[34px] border border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(103,232,249,0.16),_transparent_30%),linear-gradient(180deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))] px-6 py-8 md:px-8 md:py-10">
          <div className="max-w-[720px]">
            <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs tracking-[0.22em] text-cyan-100/90">
              帮商家找到低转化素材，并自动给出平台化改稿方案
            </div>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white md:text-[52px] md:leading-[1.05]">
              单素材诊断
              <br />
              批量运营复盘
            </h1>
            <p className="mt-4 max-w-[560px] text-sm leading-6 text-slate-300">
              上传主图或短视频，先看问题，再给可执行改稿。
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Link
              href="/single"
              className="group rounded-[28px] border border-white/10 bg-white/[0.04] p-6 transition hover:border-cyan-300/35 hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-100">
                  <Sparkles className="h-5 w-5" />
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:text-cyan-200" />
              </div>
              <h2 className="mt-5 text-2xl font-semibold">单素材</h2>
              <p className="mt-3 text-sm text-slate-300">上传一张图，三步走完。</p>
            </Link>

            <Link
              href="/batch"
              className="group rounded-[28px] border border-white/10 bg-white/[0.04] p-6 transition hover:border-cyan-300/35 hover:bg-white/[0.06]"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="rounded-full border border-cyan-300/20 bg-cyan-300/10 p-3 text-cyan-100">
                  <Layers3 className="h-5 w-5" />
                </div>
                <ArrowRight className="h-5 w-5 text-slate-400 transition group-hover:text-cyan-200" />
              </div>
              <h2 className="mt-5 text-2xl font-semibold">批量运营</h2>
              <p className="mt-3 text-sm text-slate-300">看记录，继续生成，统一复盘。</p>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-2">
            {FEATURES.map((item) => (
              <div
                key={item}
                className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300"
              >
                {item}
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
