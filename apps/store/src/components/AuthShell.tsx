import Image, { type StaticImageData } from 'next/image'
import Link from 'next/link'
import { ViewTransition, type ReactNode } from 'react'
import { AuthChrome } from './AuthChrome'
import { AuthParallax } from './AuthParallax'

/**
 * Full-screen frame for sign-in and password reset: the form on the left, a campaign photo on
 * the right. The store header and footer are hidden on these pages (`.auth-page` in globals.css).
 *
 * Motion: the photo panel opens like a curtain, then breathes very slowly and drifts with the
 * pointer; the glass card floats on its own beat. Moving between the two pages crossfades the
 * photo in place instead of reloading the frame.
 */
export function AuthShell({
  children,
  photo,
  tone,
  focus = 'object-center',
  eyebrow,
  title,
  card,
  wide = false,
}: {
  children: ReactNode
  photo: StaticImageData
  /** The photo's own backdrop colour; the panel is filled with it so the photo can sit whole. */
  tone: string
  /** Which part of the photo stays in view when the frame crops it. */
  focus?: string
  eyebrow: string
  title: string
  card: ReactNode
  /** A long form (sign-up): the form column is wider and the photo stays put while it scrolls. */
  wide?: boolean
}) {
  return (
    <main
      className={`auth-page grid min-h-dvh bg-plate ${wide ? 'lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]' : 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]'}`}
    >
      <AuthChrome />
      <section className={`relative flex flex-col px-6 py-8 sm:px-12 ${wide ? 'lg:px-[clamp(48px,6vw,104px)]' : 'lg:px-[clamp(48px,7vw,120px)]'}`}>
        <Link href="/" aria-label="Hans Biomed store home" style={{ ['--d' as string]: '0ms' }} className="rise self-start">
          <Image src="/hans-logo.png" alt="Hans Biomed" width={110} height={52} priority className="h-11 w-auto" />
        </Link>
        <ViewTransition name="auth-form">
          <div className={`my-auto w-full py-12 ${wide ? 'max-w-[600px]' : 'max-w-[420px]'}`}>{children}</div>
        </ViewTransition>
      </section>

      <div className="hidden lg:sticky lg:top-0 lg:block lg:h-dvh">
        <ViewTransition name="auth-photo">
          <AuthParallax className="auth-curtain relative isolate h-full overflow-hidden" style={{ backgroundColor: tone }}>
            {/* The photo is shown near its full width (not stretched to the panel's height, which blurred
                and over-cropped it); its edges fade into the matching backdrop colour. */}
            <div className="auth-layer absolute inset-0 -z-20">
              <div className="auth-breathe absolute left-1/2 top-[7%] aspect-[3/2] w-[96%] -translate-x-1/2 [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_14%,black_86%,transparent),linear-gradient(to_bottom,transparent,black_12%,black_84%,transparent)]">
                <Image
                  src={photo}
                  alt=""
                  fill
                  priority
                  placeholder="blur"
                  sizes="(min-width: 1024px) 66vw, 100vw"
                  className={`bg-settle object-cover ${focus}`}
                />
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 -z-10 h-[62%] bg-gradient-to-t from-navy via-navy/60 to-transparent" />
            <div aria-hidden className="auth-orb absolute -right-24 -top-24 -z-10 size-[420px] rounded-full border border-white/40 bg-white/10" />

            <Link
              href="/contact"
              style={{ ['--d' as string]: '500ms' }}
              className="rise absolute right-6 top-6 rounded-full border border-white/50 bg-white/70 px-4 py-2 text-[12.5px] font-semibold text-navy backdrop-blur-md transition-colors hover:bg-white"
            >
              Need help? Contact us
            </Link>

            <div className="absolute inset-x-0 bottom-0 p-[clamp(28px,3.4vw,56px)] text-white">
              <p style={{ ['--d' as string]: '560ms' }} className="rise text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">
                {eyebrow}
              </p>
              <h2
                style={{ ['--d' as string]: '620ms' }}
                className="auth-title mt-3 max-w-[18ch] text-[clamp(28px,2.6vw,38px)] font-semibold leading-[1.08] tracking-[-0.035em]"
              >
                {title}
              </h2>
              <div style={{ ['--d' as string]: '780ms' }} className="rise mt-7">
                <div className="auth-float auth-card max-w-[400px] rounded-[20px] border border-white/30 bg-white/12 p-2 shadow-[0_20px_50px_rgb(8_16_36/0.35)] backdrop-blur-xl">
                  {card}
                </div>
              </div>
            </div>
          </AuthParallax>
        </ViewTransition>
      </div>
    </main>
  )
}

/** One row of the glass card: icon tile, label, line of detail. Rows arrive one after another. */
export function AuthCardRow({ icon, label, detail, index }: { icon: ReactNode; label: string; detail: string; index: number }) {
  return (
    <div
      style={{ ['--d' as string]: `${820 + index * 90}ms` }}
      className="rise flex items-center gap-3.5 rounded-[14px] px-3 py-2.5 transition-colors duration-200 hover:bg-white/10"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-navy shadow-sm">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[13.5px] font-semibold text-white">{label}</span>
        <span className="block text-[12.5px] text-white/70">{detail}</span>
      </span>
    </div>
  )
}
