import type { ReactNode } from 'react'

export function InfoPage({ title, intro, children }: { title: string; intro?: string; children?: ReactNode }) {
  return (
    <main className="shell max-w-3xl py-12">
      <h1 className="text-[clamp(23px,2.9vw,31px)] font-semibold tracking-[-0.03em] text-ink">{title}</h1>
      {intro && <p className="mt-3 text-[14.5px] leading-relaxed text-ink-2">{intro}</p>}
      <div className="mt-8 space-y-4 text-[13.5px] leading-relaxed text-ink-2">{children}</div>
    </main>
  )
}
