import { Button } from '@nauilabs/ui/components/button'
import { Input } from '@nauilabs/ui/components/input'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { Textarea } from '@nauilabs/ui/components/textarea'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useId, useRef, useState } from 'react'

import { Monogram } from '#components/Monogram'
import type { AuthorLabel } from '#lib/author'
import { createEcho } from '#services/launches.service'

import { draftError, LAUNCH_MAX, writeFailure } from '../lib/messages'

type Props =
  /** At the foot of a conversation: your monogram, room to write, a count. */
  | { launchId: string; variant?: 'full'; you: AuthorLabel }
  /** Under a launch in the Field: one line; the Echo button appears once you type. */
  | { launchId: string; variant: 'inline'; you?: AuthorLabel; label?: string }

/** Echo back. The draft is local UI state; the thread and preview update once the server accepts it. */
export function EchoComposer(props: Props) {
  const { launchId } = props
  const inline = props.variant === 'inline'
  const echo = useMutation(createEcho())
  const [draft, setDraft] = useState('')
  const [attempted, setAttempted] = useState(false)
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const invalid = attempted ? draftError(draft) : null
  const error = invalid ?? (echo.isError ? writeFailure(echo.error) : null)
  const remaining = LAUNCH_MAX - draft.trim().length
  const describedBy = error ? `${id}-error` : `${id}-count`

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
          // The inline Echo button leaves once the box is empty: keep the keyboard in the box.
          if (inline) inputRef.current?.focus()
        },
      },
    )
  }

  function change(value: string) {
    setDraft(value)
    if (echo.isError) echo.reset()
  }

  // ⌘/Ctrl + Enter sends from the multi-line box, as in the launch composer.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
  }

  const errorLine = error && (
    <p id={`${id}-error`} role="alert" className="flex items-start gap-2 text-sm font-semibold text-destructive">
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
      {error}
    </p>
  )
  const count = (
    <span id={`${id}-count`} className={cn('font-mono text-xs text-muted-foreground tabular-nums', remaining < 0 && 'text-destructive')}>
      {remaining} left
    </span>
  )
  const send = (
    <Button type="submit" className={cn('font-bold', inline ? 'h-9 px-3' : 'ml-auto h-10 px-4')} disabled={echo.isPending}>
      {echo.isPending && <Spinner />}
      {echo.isPending ? 'Echoing…' : 'Echo'}
    </Button>
  )

  if (inline) {
    const typing = draft.length > 0
    return (
      <form
        noValidate
        onSubmit={submit}
        aria-label={props.label ? `Echo ${props.label}’s launch` : 'Add an echo'}
        className="grid gap-1.5"
      >
        <div className="flex items-center gap-3">
          {props.you && <Monogram size="sm" tone={props.you.tone} initials={props.you.initials} />}
          <label htmlFor={`${id}-draft`} className="sr-only">
            Add an echo
          </label>
          <Input
            ref={inputRef}
            id={`${id}-draft`}
            value={draft}
            placeholder="Add an echo…"
            autoComplete="off"
            onChange={(e) => change(e.target.value)}
            aria-invalid={error !== null}
            aria-describedby={typing || error ? describedBy : undefined}
            className="h-9 rounded-full border-0 bg-glass-field px-3.5 text-[0.9375rem] shadow-none ring-1 ring-glass-line focus-visible:ring-2 focus-visible:ring-ring aria-invalid:ring-destructive md:text-[0.9375rem] dark:bg-glass-field"
          />
          {typing && count}
          {typing && send}
        </div>
        {errorLine}
      </form>
    )
  }

  return (
    <form noValidate onSubmit={submit} aria-label="Echo back" className="glass grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl p-3">
      <Monogram size="sm" tone={props.you.tone} initials={props.you.initials} />
      <div className="grid gap-2">
        <label htmlFor={`${id}-draft`} className="sr-only">
          Echo back
        </label>
        <Textarea
          id={`${id}-draft`}
          rows={2}
          value={draft}
          placeholder="Echo back…"
          onChange={(e) => change(e.target.value)}
          onKeyDown={onKeyDown}
          aria-invalid={error !== null}
          aria-describedby={describedBy}
          className="min-h-12 resize-y rounded-none border-0 bg-transparent px-0 py-1 text-[0.9375rem] shadow-none focus-visible:shadow-[inset_0_-2px_var(--ring)] focus-visible:ring-0 aria-invalid:ring-0 md:text-[0.9375rem] dark:bg-transparent"
        />
        {errorLine}
        <div className="flex items-center gap-2">
          {count}
          {send}
        </div>
      </div>
    </form>
  )
}
