import { Badge } from '@nauilabs/ui/components/badge'
import { Separator } from '@nauilabs/ui/components/separator'
import type { ReactNode } from 'react'

/**
 * The sign-in / sign-up frame: Tangent's pitch on the left (wide screens
 * only), the form on the right. The example thread is plainly example data.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-11">
      <aside className="hidden flex-col justify-between gap-12 border-r border-border bg-card p-12 lg:col-span-5 lg:flex">
        <p className="font-display text-xl font-semibold tracking-tight">Tangent</p>

        <div className="flex max-w-md flex-col gap-6">
          <h2 className="text-4xl">Follow the thought somewhere else.</h2>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Replies stay on the subject until someone marks a tangent. Then the thread branches, and the
            conversation you actually wanted gets its own room.
          </p>
        </div>

        <figure className="flex max-w-md flex-col gap-4" aria-label="How a tangent looks">
          <figcaption className="font-mono text-xs text-muted-foreground">How a tangent looks</figcaption>
          <ExamplePost initials="IR" name="Imani" text="Ninety-one steps, and the whole climb is one argument about turning a corner." />
          <div className="ml-5 flex flex-col gap-1 border-l border-bronze pl-6">
            <Badge variant="outline" className="rounded-sm border-bronze text-bronze">
              tangent
            </Badge>
            <ExamplePost initials="PR" name="Priya" text="A tight spiral is also an acoustic object…" />
          </div>
          <Separator />
          <p className="font-mono text-xs text-muted-foreground">Example conversation</p>
        </figure>
      </aside>

      <main className="flex items-center justify-center px-6 py-16 lg:col-span-6">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  )
}

function ExamplePost({ initials, name, text }: { initials: string; name: string; text: string }) {
  return (
    <div className="flex gap-3">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary font-mono text-xs text-secondary-foreground"
      >
        {initials}
      </span>
      <p className="text-sm leading-relaxed">
        <span className="font-medium">{name}</span>
        <span className="block text-muted-foreground">{text}</span>
      </p>
    </div>
  )
}
