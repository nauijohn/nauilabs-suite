import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { StayScene } from '#components/StayScene'
import { ZenithMark } from '#components/ZenithMark'

/** Sign-in and sign-up: the form on a card, beside a night scene on wide screens. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex flex-col px-6 py-8 sm:px-10">
        <Link to="/" className="flex w-fit items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <ZenithMark className="size-7" />
          <span className="font-display text-xl">Zenith</span>
        </Link>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 motion-safe:animate-rise">{children}</div>
        <p className="text-xs text-muted-foreground">One NauiLabs account works across the suite, Orbit included.</p>
      </div>
      <div className="relative hidden lg:block">
        <StayScene stay={{ slug: 'zenith-welcome', kind: 'cabin', terrain: 'alpine', bortle: 1 }} className="absolute inset-0" />
        <p className="absolute inset-x-10 bottom-10 font-display text-3xl leading-tight text-balance">
          Somewhere the sky still goes dark.
        </p>
      </div>
    </div>
  )
}
