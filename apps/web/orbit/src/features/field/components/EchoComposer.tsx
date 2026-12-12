import { Button } from '@nauilabs/ui/components/button'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { Textarea } from '@nauilabs/ui/components/textarea'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useId, useState } from 'react'

import { Monogram } from '#components/Monogram'
import type { AuthorLabel } from '#lib/author'
import { createEcho } from '#services/launches.service'

import { draftError, LAUNCH_MAX, writeFailure } from '../lib/messages'

/** Echo back at the foot of a conversation. The draft is local UI state; the thread updates once the server accepts it. */
export function EchoComposer({ launchId, you }: { launchId: string; you: AuthorLabel }) {
  const echo = useMutation(createEcho())
  const [draft, setDraft] = useState('')
  const [attempted, setAttempted] = useState(false)
  const id = useId()

  const invalid = attempted ? draftError(draft) : null
  const error = invalid ?? (echo.isError ? writeFailure(echo.error) : null)
  const remaining = LAUNCH_MAX - draft.trim().length

  function submit(event?: FormEvent) {
    event?.preventDefault()
    setAttempted(true)
    if (draftError(draft) || echo.isPending) return
    echo.mutate(
      { launchId, content: draft },
      {
        onSuccess: () => {
          setDraft('')
          setAttempted(false)
        },
      },
    )
  }

  // ⌘/Ctrl + Enter sends, as in the launch composer.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Echo back" className="glass grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl p-3">
      <Monogram size="sm" initials={you.initials} />
      <div className="grid gap-2">
        <label htmlFor={`${id}-draft`} className="sr-only">
          Echo back
        </label>
        <Textarea
          id={`${id}-draft`}
          rows={2}
          value={draft}
          placeholder="Echo back…"
          onChange={(e) => {
            setDraft(e.target.value)
            if (echo.isError) echo.reset()
          }}
          onKeyDown={onKeyDown}
          aria-invalid={error !== null}
          aria-describedby={error ? `${id}-error` : `${id}-count`}
          className="min-h-12 resize-y rounded-none border-0 bg-transparent px-0 py-1 text-[0.9375rem] shadow-none focus-visible:shadow-[inset_0_-2px_var(--ring)] focus-visible:ring-0 aria-invalid:ring-0 md:text-[0.9375rem] dark:bg-transparent"
        />
        {error && (
          <p id={`${id}-error`} role="alert" className="flex items-start gap-2 text-sm font-semibold text-destructive">
            <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
        <div className="flex items-center gap-2">
          <span id={`${id}-count`} className={cn('font-mono text-xs text-muted-foreground tabular-nums', remaining < 0 && 'text-destructive')}>
            {remaining} left
          </span>
          <Button type="submit" className="ml-auto h-10 px-4 font-bold" disabled={echo.isPending}>
            {echo.isPending && <Spinner />}
            {echo.isPending ? 'Echoing…' : 'Echo'}
          </Button>
        </div>
      </div>
    </form>
  )
}
