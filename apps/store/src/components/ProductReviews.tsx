import type { ProductReview, ProductReviewsPage } from '@hans/shared'
import { reviewMediaSrc } from '@/lib/reviews'
import { ReviewForm } from './ReviewForm'
import { ReviewMedia } from './ReviewMedia'
import { Stars } from './Stars'

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** "1 review" / "12 reviews"; "2 sold" with a thousands separator. */
export function reviewCountLabel(n: number) {
  return `${n.toLocaleString('en-US')} review${n === 1 ? '' : 's'}`
}
export function soldLabel(n: number) {
  return `${n.toLocaleString('en-US')} sold`
}

/** Rating and units sold, for the buy box under the product name. */
export function ReviewSummaryLine({ page }: { page: ProductReviewsPage }) {
  const { averageRating, reviewCount, totalSold } = page.summary
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-3">
      {averageRating != null && reviewCount > 0 ? (
        <a href="#reviews" className="inline-flex items-center gap-1.5 hover:text-navy">
          <Stars value={averageRating} size={14} />
          <span className="font-semibold tabular-nums text-ink">{averageRating.toFixed(1)}</span>
          <span className="underline-offset-2 hover:underline">({reviewCountLabel(reviewCount)})</span>
        </a>
      ) : (
        <a href="#reviews" className="hover:text-navy hover:underline">
          No reviews yet
        </a>
      )}
      <span aria-hidden="true" className="text-ink-4">
        ·
      </span>
      <span className="font-medium tabular-nums text-ink-2">{soldLabel(totalSold)}</span>
    </p>
  )
}

function ReviewCard({ review, note }: { review: ProductReview; note?: string }) {
  return (
    <article className="flex flex-col py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={review.rating} size={15} />
        <span className="text-[13px] font-semibold text-ink">{review.reviewerName}</span>
        <span className="chip h-6 bg-good-tint px-2.5 text-[11px] text-good">Verified buyer</span>
        <time dateTime={review.createdAt} className="text-[12px] text-ink-3 sm:ml-auto">
          {dateFormat.format(new Date(review.createdAt))}
        </time>
      </div>
      {note && <p className="mt-2 text-[12px] font-medium text-ink-3">{note}</p>}
      {review.body && <p className="mt-2 max-w-[68ch] whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">{review.body}</p>}
      <ReviewMedia name={review.reviewerName} items={review.media.map((m) => ({ id: m.id, kind: m.kind, src: reviewMediaSrc(m.url) }))} />
    </article>
  )
}

/** Approved reviews, the viewer's own review while it waits, and the form when they may write one. */
export function ProductReviews({ page, productId, productName }: { page: ProductReviewsPage; productId: string; productName: string }) {
  const { summary, reviews, mine, canReview } = page
  const ownPending = mine && mine.status !== 'APPROVED' ? mine : null
  return (
    <section id="reviews" aria-labelledby="reviews-title" className="max-w-[1080px] scroll-mt-40">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
        <div>
          <h2 id="reviews-title" className="text-[17px] font-semibold tracking-[-0.02em]">
            Reviews from medical professionals
          </h2>
          <p className="mt-1 text-[12.5px] text-ink-3">Only customers whose order was delivered can review.</p>
        </div>
        <div className="flex items-center gap-5">
          {summary.averageRating != null && summary.reviewCount > 0 && (
            <div className="flex items-center gap-2.5">
              <span className="text-[28px] font-semibold tabular-nums leading-none tracking-[-0.03em]">{summary.averageRating.toFixed(1)}</span>
              <div className="flex flex-col gap-1">
                <Stars value={summary.averageRating} size={15} />
                <span className="text-[12px] text-ink-3">{reviewCountLabel(summary.reviewCount)}</span>
              </div>
            </div>
          )}
          <div className="flex flex-col items-end border-l border-rule pl-5">
            <span className="text-[20px] font-semibold tabular-nums leading-none tracking-[-0.02em]">{summary.totalSold.toLocaleString('en-US')}</span>
            <span className="mt-1 text-[12px] text-ink-3">sold</span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-10">
        <div>
          {ownPending && (
            <div className="mb-6 rounded-[var(--radius-card)] border border-card-border bg-well p-5">
              <p className="text-[13px] font-semibold text-ink">
                {ownPending.status === 'PENDING' ? 'Your review is waiting for approval' : 'Your review was not published'}
              </p>
              <ReviewCard
                review={ownPending}
                note={ownPending.status === 'PENDING' ? 'Only you can see it until our team approves it.' : 'Contact us if you have questions about it.'}
              />
            </div>
          )}
          {reviews.length > 0 ? (
            <div className="divide-y divide-rule">
              {reviews.map((r) => (
                <ReviewCard key={r.id} review={r} />
              ))}
            </div>
          ) : (
            !ownPending && <p className="text-[13.5px] text-ink-3">No reviews yet.</p>
          )}
        </div>
        {canReview ? (
          <div id="write-review" className="scroll-mt-40 lg:sticky lg:top-40">
            <ReviewForm productId={productId} productName={productName} />
          </div>
        ) : (
          ownPending?.status === 'PENDING' && (
            // Where the form was, so the thanks stays in view after the page refreshes.
            <div id="write-review" role="status" className="scroll-mt-40 rounded-[var(--radius-card)] border border-card-border bg-good-tint p-5 lg:sticky lg:top-40">
              <p className="text-[14px] font-semibold text-good">Thank you for your review.</p>
              <p className="mt-1 text-[13px] text-ink-2">Our team checks every review before it appears on the product page.</p>
            </div>
          )
        )}
      </div>
    </section>
  )
}
