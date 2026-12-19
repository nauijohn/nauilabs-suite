import type { ReactNode } from 'react'

import { OrbitMark } from '#components/OrbitMark'

import { AuthBackdrop } from './AuthBackdrop'

/**
 * The sign-in / sign-up page: one screen, no outer card. The orbit scene is
 * the page itself, large and bleeding off the edges; the pitch and the three
 * ideas sit over it on the left, and only the form is in a glass card.
 *
 * On narrow screens the scene dims and sits behind a single stacked column.
 */
export function AuthShell({ title, pitch, children }: { title: ReactNode; pitch: string; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-espresso">
      {/* The scene: centred in the left 62% on wide screens, and free to spill past it under the form. */}
      <div
        className="pointer-events-none fixed inset-0 opacity-45 min-[900px]:right-auto min-[900px]:w-[62%] min-[900px]:opacity-100"
      >
        <AuthBackdrop className="size-full overflow-visible" />
      </div>
      {/* Legibility: the page's corners hold text, so they fall back to espresso. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(120%_90%_at_31%_50%,transparent_38%,rgb(13_9_7/0.82)_78%)] max-[899px]:hidden"
      />

      <div className="relative z-10 mx-auto grid min-h-dvh max-w-[96rem] gap-10 px-6 py-8 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(22rem,27rem)] min-[900px]:gap-12 min-[900px]:px-12 min-[900px]:py-10">
        <section aria-labelledby="auth-pitch" className="flex flex-col justify-between gap-10">
          <div className="grid gap-8">
            <OrbitMark byline />
            <div className="grid max-w-[30rem] gap-4">
              <h2
                id="auth-pitch"
                className="text-[clamp(2rem,1.4rem+2.4vw,3.25rem)] leading-[1.06] tracking-[-0.03em] [&_em]:text-accent-foreground [&_em]:italic"
              >
                {title}
              </h2>
              <p className="max-w-[40ch] leading-relaxed text-muted-foreground">{pitch}</p>
            </div>
          </div>
          <HowItWorks />
        </section>

        <main className="flex items-center max-[899px]:order-first max-[899px]:mt-2">
          <div className="glass w-full rounded-[calc(var(--radius)*2.4)] p-8 motion-safe:animate-rise min-[900px]:p-10">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}

/** The three ideas the scene draws, in words. */
function HowItWorks() {
  return (
    <div className="grid gap-4">
      <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">How Orbit works</p>
      <dl className="grid gap-5 text-sm sm:grid-cols-3">
        <Idea term="You’re a planet">Your account is a world of its own, not a row in someone’s timeline.</Idea>
        <Idea term="People orbit you">Follow someone and you become their satellite. They can orbit you back.</Idea>
        <Idea term="Launches travel">A thought leaves your planet and drifts outward, day by day, until it fades.</Idea>
      </dl>
    </div>
  )
}

function Idea({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1 border-t border-bronze/40 pt-3">
      <dt className="font-semibold">{term}</dt>
      <dd className="leading-relaxed text-muted-foreground">{children}</dd>
    </div>
  )
}
