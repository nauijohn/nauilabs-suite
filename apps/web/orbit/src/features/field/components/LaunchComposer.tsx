import { Button } from '@nauilabs/ui/components/button'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { Textarea } from '@nauilabs/ui/components/textarea'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useState } from 'react'

import { Monogram } from '#components/Monogram'
import { createLaunch } from '#services/launches.service'

import type { AuthorLabel } from '../lib/author'
import { draftError, LAUNCH_MAX, writeFailure } from '../lib/messages'
import { LAUNCH_COMPOSER_ID } from './FieldShell'

/** Launch something (a launch). The draft is local UI state; the feed refetches once the server accepts it. */
export function LaunchComposer({ you }: { you: AuthorLabel }) {
  const launch = useMutation(createLaunch())
  const [draft, setDraft] = useState('')
  const [attempted, setAttempted] = useState(false)

  const invalid = attempted ? draftError(draft) : null
  const error = invalid ?? (launch.isError ? writeFailure(launch.error) : null)
  const remaining = LAUNCH_MAX - draft.trim().length

  function submit(event?: FormEvent) {
    event?.preventDefault()
    setAttempted(true)
    if (draftError(draft) || launch.isPending) return
    launch.mutate(draft, {
      onSuccess: () => {
        setDraft('')
        setAttempted(false)
      },
    })
  }

  // ⌘/Ctrl + Enter sends, as in most writing boxes.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-labelledby="composer-label"
      className="mb-6 grid max-h-[52dvh] grid-cols-[auto_minmax(0,1fr)] items-start gap-3 overflow-y-auto rounded-xl border border-border bg-raised p-4 focus-within:border-border-strong"
    >
      <Monogram initials={you.initials} />
      <div className="grid gap-2">
        <label id="composer-label" htmlFor={LAUNCH_COMPOSER_ID} className="text-sm font-semibold">
          Launch something
        </label>
        <Textarea
          id={LAUNCH_COMPOSER_ID}
          rows={2}
          value={draft}
          placeholder="What’s on your mind?"
          onChange={(e) => {
            setDraft(e.target.value)
            if (launch.isError) launch.reset()
          }}
          onKeyDown={onKeyDown}
          aria-invalid={error !== null}
          aria-describedby={error ? 'composer-error' : 'composer-count'}
          className="min-h-14 resize-y rounded-none border-0 bg-transparent px-0 py-1 text-base shadow-none focus-visible:shadow-[inset_0_-2px_var(--ring)] focus-visible:ring-0 aria-invalid:ring-0 md:text-base dark:bg-transparent"
        />
        {error && (
          <p id="composer-error" role="alert" className="flex items-start gap-2 text-sm font-semibold text-destructive">
            <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
      </div>
      <div className="col-span-full flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <span
          id="composer-count"
          className={cn('font-mono text-xs text-muted-foreground tabular-nums', remaining < 0 && 'text-destructive')}
        >
          {remaining} left
        </span>
        <Button type="submit" className="ml-auto h-11 px-5 font-bold" disabled={launch.isPending}>
          {launch.isPending && <Spinner />}
          {launch.isPending ? 'Launching…' : 'Launch'}
        </Button>
      </div>
    </form>
  )
}
