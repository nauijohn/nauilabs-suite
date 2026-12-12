import type { ReactNode } from 'react'

import staircase from '#assets/spiral-staircase.jpg'
import { OrbitMark } from '#components/OrbitMark'

import { OrbitScene } from './OrbitScene'

/**
 * The sign-in / sign-up frame, after the OpenDesign login and signup screens:
 * a glass card floating over a blurred, darkened photo. The left panel shows
 * how Orbit works (the animated scene, the page's pitch and three ideas in
 * words); the right panel holds the form.
 */
export function AuthShell({ title, pitch, children }: { title: ReactNode; pitch: string; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-background">
      <Backdrop />

      <main className="relative z-10 grid min-h-dvh place-items-center px-4 py-8 sm:px-6">
        <div className="glass grid w-full max-w-[62rem] overflow-hidden rounded-[calc(var(--radius)*2.4)] motion-safe:animate-rise min-[900px]:grid-cols-[24rem_minmax(0,1fr)]">
          <section
            aria-labelledby="auth-pitch"
            className="grid content-start border-b border-glass-line bg-glass-panel min-[900px]:border-r min-[900px]:border-b-0"
          >
            <div className="relative min-h-0 overflow-hidden">
              <OrbitScene className="block h-64 w-full min-[900px]:aspect-square min-[900px]:h-auto" />
              <OrbitMark byline className="absolute top-6 left-8" />
            </div>

            <div className="grid content-start gap-6 p-8">
              <h2
                id="auth-pitch"
                className="text-[clamp(1.75rem,1.3rem+1.6vw,2.25rem)] leading-[1.12] tracking-[-0.022em] [&_em]:text-accent-foreground [&_em]:italic"
              >
                {title}
              </h2>
              <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground">{pitch}</p>
              <HowItWorks />
            </div>
          </section>

          <section className="grid content-start gap-6 p-8 min-[900px]:p-12">{children}</section>
        </div>
      </main>

      <footer className="relative z-10 px-6 pb-8 text-center font-mono text-xs tracking-[0.02em] text-muted-foreground">
        Orbit by NauiLabs
      </footer>
    </div>
  )
}

/** The photo again, blurred and darkened behind everything, with faint bronze orbits. */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <img
        src={staircase}
        alt=""
        className="absolute -inset-[6%] size-[112%] max-w-none scale-[1.04] object-cover blur-[42px] brightness-[.45] saturate-[.7]"
      />
      <div className="absolute inset-0 bg-espresso/82" />
      <div className="absolute inset-0 bg-[radial-gradient(60%_48%_at_28%_22%,rgb(184_152_114/0.10),transparent_70%)]" />
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="absolute inset-0 size-full"
      >
        <path
          d="M-80 760C180 700 300 520 520 470 760 416 900 300 1040 120 1130 6 1300-60 1520-60"
          stroke="rgb(184 152 114 / 0.16)"
          strokeWidth="1.5"
        />
        <path
          d="M-80 900C220 840 420 700 560 600 740 472 1020 420 1240 300 1360 234 1440 150 1520 40"
          stroke="rgb(184 152 114 / 0.10)"
          strokeWidth="1.5"
        />
        <path d="M-60 520C140 470 240 350 420 300 620 244 700 150 820 20" stroke="rgb(247 241 233 / 0.06)" strokeWidth="1.5" />
        <circle cx="520" cy="470" r="3.5" fill="rgb(184 152 114 / 0.5)" />
        <circle cx="1040" cy="120" r="3" fill="rgb(184 152 114 / 0.34)" />
        <circle cx="560" cy="600" r="3" fill="rgb(184 152 114 / 0.26)" />
      </svg>
    </div>
  )
}

/** The three ideas the scene draws, in words. */
function HowItWorks() {
  return (
    <div className="grid gap-3">
      <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">How Orbit works</p>
      <dl className="grid gap-3 text-sm">
        <Idea term="You’re a planet">Your account is a world of its own, not a row in someone’s timeline.</Idea>
        <Idea term="People orbit you">
          Follow someone and you become their satellite. They can orbit you back.
        </Idea>
        <Idea term="Launches travel">
          A thought leaves your planet and drifts outward, day by day, until it fades from view.
        </Idea>
      </dl>
    </div>
  )
}

function Idea({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
      <span aria-hidden="true" className="mt-[0.45rem] size-2 rounded-full bg-bronze" />
      <div className="grid gap-0.5">
        <dt className="font-semibold">{term}</dt>
        <dd className="leading-relaxed text-muted-foreground">{children}</dd>
      </div>
    </div>
  )
}
