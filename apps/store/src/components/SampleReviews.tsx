import { IconStar } from './icons'

/**
 * DESIGN PREVIEW ONLY. These are invented placeholders so the layout can be reviewed; they are
 * not real customers. Rendered only when STORE_SAMPLE_CONTENT=1 (set in .env.local, never on the
 * server), and every card is labelled "Sample". Replace with real reviews or remove before launch.
 */
const SAMPLES = [
  { name: 'Sample reviewer A', role: 'Clinic owner', text: 'Placeholder text showing how a customer review will look in this layout.' },
  { name: 'Sample reviewer B', role: 'Practitioner', text: 'Placeholder text showing how a customer review will look in this layout.' },
  { name: 'Sample reviewer C', role: 'Aesthetic nurse', text: 'Placeholder text showing how a customer review will look in this layout.' },
]

export function SampleReviews() {
  if (process.env.STORE_SAMPLE_CONTENT !== '1') return null
  return (
    <section aria-labelledby="reviews">
      <div className="text-center">
        <h2 id="reviews" className="section-title">
          Our happy customers
        </h2>
        <p className="mt-2 text-[12.5px] text-ink-3">Sample content for design review. Not real reviews.</p>
      </div>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {SAMPLES.map((s) => (
          <li key={s.name} className="rounded-[var(--radius-card)] border border-card-border bg-plate p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-navy-tint text-[12.5px] font-semibold text-navy">
                {s.name.slice(-1)}
              </span>
              <div>
                <p className="text-[12.5px] font-semibold text-ink">{s.name}</p>
                <p className="text-[11.5px] text-ink-3">{s.role}</p>
              </div>
              <span className="ml-auto rounded-full bg-crimson-tint px-2.5 py-1 text-[11px] font-semibold text-crimson-deep">
                Sample
              </span>
            </div>
            <div className="mt-3 flex gap-0.5 text-crimson" aria-label="5 out of 5 stars">
              {[0, 1, 2, 3, 4].map((i) => (
                <IconStar key={i} width={16} height={16} />
              ))}
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-ink-2">{s.text}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
