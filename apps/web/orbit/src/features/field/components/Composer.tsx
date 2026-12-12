import { Button } from '@nauilabs/ui/components/button'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { Textarea } from '@nauilabs/ui/components/textarea'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { type FormEvent, type KeyboardEvent, useState } from 'react'

import { Monogram } from '#components/Monogram'
import { createPost } from '#services/posts.service'

import type { AuthorLabel } from '../lib/author'
import { draftError, POST_MAX, writeFailure } from '../lib/messages'
import { COMPOSER_ID } from './FieldShell'

/** Launch something (a post). The draft is local UI state; the feed refetches once the server accepts it. */
export function Composer({ you }: { you: AuthorLabel }) {
  const post = useMutation(createPost())
  const [draft, setDraft] = useState('')
  const [attempted, setAttempted] = useState(false)

  const invalid = attempted ? draftError(draft) : null
  const error = invalid ?? (post.isError ? writeFailure(post.error) : null)
  const remaining = POST_MAX - draft.trim().length

  function submit(event?: FormEvent) {
    event?.preventDefault()
    setAttempted(true)
    if (draftError(draft) || post.isPending) return
    post.mutate(draft, {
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
        <label id="composer-label" htmlFor={COMPOSER_ID} className="text-sm font-semibold">
          Launch something
        </label>
        <Textarea
          id={COMPOSER_ID}
          rows={2}
          value={draft}
          placeholder="What’s on your mind?"
          onChange={(e) => {
            setDraft(e.target.value)
            if (post.isError) post.reset()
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
        <Button type="submit" className="ml-auto h-11 px-5 font-bold" disabled={post.isPending}>
          {post.isPending && <Spinner />}
          {post.isPending ? 'Launching…' : 'Launch'}
        </Button>
      </div>
    </form>
  )
}
