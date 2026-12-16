import { IconStar } from './icons'

/** Five stars, filled up to the rating (rounded to the nearest half shown as a full star). */
export function Stars({ value, size = 16, className = '' }: { value: number; size?: number; className?: string }) {
  const filled = Math.round(value)
  return (
    <span className={`inline-flex gap-0.5 ${className}`} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <IconStar key={n} width={size} height={size} className={n <= filled ? 'text-crimson' : 'text-rule-strong'} />
      ))}
    </span>
  )
}
