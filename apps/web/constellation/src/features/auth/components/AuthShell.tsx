import type { ReactNode } from 'react'

import { ConstellationMark } from '#components/ConstellationMark'
import { MemberDot } from '#components/MemberDot'

/** Sign-in and sign-up: the form, beside a picture of what the app is on wide screens. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <div className="flex w-fit items-center gap-2">
          <ConstellationMark className="size-7" />
          <span className="font-display text-lg font-semibold">Constellation</span>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 motion-safe:animate-rise">{children}</div>
        <p className="text-xs text-muted-foreground">One NauiLabs account works across the suite, Orbit and Zenith included.</p>
      </div>
      <div className="relative hidden flex-col justify-center gap-8 overflow-hidden border-l border-border bg-lane p-12 lg:flex">
        <p className="max-w-md font-display text-4xl leading-tight font-semibold text-balance">
          One board. Everyone on it, <span className="text-primary">at the same time.</span>
        </p>
        <BoardSketch />
        <p className="max-w-md text-muted-foreground">
          Move a card and the people beside you see it move. No refresh, no “who has the latest version”.
        </p>
      </div>
    </div>
  )
}

/** A still picture of a board with two people on it. Decoration only. */
function BoardSketch() {
  return (
    <div aria-hidden="true" className="grid max-w-lg grid-cols-3 gap-3">
      <SketchList title="To do" cards={['Book the venue', 'Draft the invite']} />
      <SketchList title="Doing" cards={['Guest list']} held />
      <SketchList title="Done" cards={['Pick a date', 'Set the budget']} />
    </div>
  )
}

function SketchList({ title, cards, held = false }: { title: string; cards: ReadonlyArray<string>; held?: boolean }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-background p-2.5">
      <p className="px-1 text-xs font-semibold">{title}</p>
      {cards.map((card) => (
        <div key={card} className="rounded-lg border border-border bg-card px-2.5 py-2 text-xs shadow-xs">
          {card}
        </div>
      ))}
      {held && (
        <div className="flex -rotate-2 items-center justify-between gap-2 rounded-lg bg-card px-2.5 py-2 text-xs shadow-md ring-2 ring-member-1">
          Order the cake
          <MemberDot name="Kofi" colour={1} className="size-5 text-[0.5625rem]" />
        </div>
      )}
    </div>
  )
}
