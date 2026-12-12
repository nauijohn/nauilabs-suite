import { Badge } from '@nauilabs/ui/components/badge'
import type { ReactNode } from 'react'

import staircase from '#assets/spiral-staircase.jpg'
import { OrbitMark } from '#components/OrbitMark'

/**
 * The sign-in / sign-up frame, after the OpenDesign login and signup screens:
 * a glass card floating over a blurred, darkened photo. The left panel holds
 * the photo, the mark, the page's pitch and an example branch (plainly
 * example data); the right panel holds the form.
 */
export function AuthShell({ title, pitch, children }: { title: ReactNode; pitch: string; children: ReactNode }) {
  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-background">
      <Backdrop />

      <main className="relative z-10 grid min-h-dvh place-items-center px-4 py-8 sm:px-6">
        <div className="glass grid w-full max-w-[62rem] overflow-hidden rounded-[calc(var(--radius)*2.4)] motion-safe:animate-rise min-[900px]:grid-cols-[22rem_minmax(0,1fr)]">
          <section
            aria-labelledby="auth-pitch"
            className="grid grid-rows-[13rem_auto] border-b border-glass-line bg-glass-panel min-[900px]:grid-rows-[minmax(12rem,1fr)_auto] min-[900px]:border-r min-[900px]:border-b-0"
          >
            <div className="relative min-h-0 overflow-hidden">
              <img
                src={staircase}
                width={1280}
                height={1024}
                alt="A spiral staircase photographed from below, its railings winding up into a bright opening."
                className="absolute inset-0 size-full object-cover object-[50%_38%] brightness-[.92] contrast-[1.04] saturate-[1.1] sepia-[.22]"
              />
              {/* Legibility: by 76% down it holds 0.84 espresso, so the mark reads at 12:1. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(13_9_7/0.2)_0%,rgb(13_9_7/0.34)_45%,rgb(13_9_7/0.84)_76%,rgb(13_9_7/0.94)_100%)]"
              />
              <OrbitMark byline className="absolute bottom-6 left-8" />
            </div>

            <div className="grid content-start gap-6 p-8">
              <h2
                id="auth-pitch"
                className="text-[clamp(1.75rem,1.3rem+1.6vw,2.25rem)] leading-[1.12] tracking-[-0.022em] [&_em]:text-accent-foreground [&_em]:italic"
              >
                {title}
              </h2>
              <p className="max-w-[34ch] text-sm leading-relaxed text-muted-foreground">{pitch}</p>
              <ExampleBranch />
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

/** A post and one branched reply, drawn the way the feed draws them. */
function ExampleBranch() {
  return (
    <figure className="grid gap-2" aria-labelledby="example-branch-caption">
      <figcaption id="example-branch-caption" className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">
        How a branch looks
      </figcaption>
      <ExamplePost initials="IR" text="Ninety-one steps, and the whole climb is one argument about turning a corner." />
      <div className="relative ml-3.5 pl-7">
        {/* The curve: down the spine, then a quarter turn toward the reply. */}
        <span
          aria-hidden="true"
          className="absolute top-0 left-0 h-[1.4rem] w-4 rounded-bl-lg border-b border-l border-border-strong"
        />
        <span aria-hidden="true" className="absolute top-[1.4rem] left-4 size-2 -translate-y-1/2 rounded-full bg-bronze" />
        <ExamplePost initials="PR" branch text="A tight spiral is also an acoustic object…" />
      </div>
    </figure>
  )
}

function ExamplePost({ initials, text, branch = false }: { initials: string; text: string; branch?: boolean }) {
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-2 text-sm">
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-full bg-accent font-mono text-[0.625rem] text-accent-foreground ring-1 ring-bronze/40"
      >
        {initials}
      </span>
      <div className="grid gap-1.5">
        {branch && (
          <Badge variant="outline" className="w-fit rounded-sm border-bronze bg-orbit-surface text-bronze">
            branch
          </Badge>
        )}
        <p className="leading-relaxed">{text}</p>
      </div>
    </div>
  )
}
