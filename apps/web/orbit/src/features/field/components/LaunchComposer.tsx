import { Button } from '@nauilabs/ui/components/button'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { type FocusEvent, type FormEvent, type KeyboardEvent, type PointerEvent, useState } from 'react'

import { GrowingTextarea } from '#components/GrowingTextarea'
import { Monogram } from '#components/Monogram'
import { createLaunch } from '#services/launches.service'

import type { AuthorLabel } from '#lib/author'
import { draftError, LAUNCH_MAX, writeFailure } from '../lib/messages'
import { LAUNCH_COMPOSER_ID } from '#lib/composer'

/** One curve for the island's shape. Closing waits a moment, so a passing cursor doesn't make it flicker. */
const MOVE =
  'duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] group-data-[open=false]/island:delay-150 motion-reduce:transition-none'

/**
 * Launch something (a launch), as an island: a glass pill that asks what's on
 * your mind, and opens into the composer when the cursor is over it.
 *
 * It is open while any of these holds: the cursor is over it, focus is inside
 * it, it holds a draft, it is sending, it shows an error. Only the first can
 * end by accident, so words never disappear.
 *
 * Opened by hover alone it floats over the feed, which stays where it is. Once
 * you're using it ("engaged") it takes its place in the page and the feed
 * moves down, so a draft never covers the first launch.
 *
 * The draft is local UI state; the feed refetches once the server accepts it.
 */
export function LaunchComposer({
  you,
  wide = false,
}: {
  you: AuthorLabel
  /** At rest, as wide as the feed under it (Explore), instead of a small pill (the Field, where it floats over the map). */
  wide?: boolean
}) {
  const launch = useMutation(createLaunch())
  const [draft, setDraft] = useState('')
  const [attempted, setAttempted] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  const invalid = attempted ? draftError(draft) : null
  const error = invalid ?? (launch.isError ? writeFailure(launch.error) : null)
  const remaining = LAUNCH_MAX - draft.trim().length
  const engaged = focused || draft !== '' || launch.isPending || error !== null
  const open = hovered || engaged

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

  // ⌘/Ctrl + Enter sends, as in most writing boxes. Escape puts an empty island away.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit()
    if (event.key === 'Escape' && draft === '') {
      event.currentTarget.blur()
    }
  }

  // A finger has no hover: a tap focuses the text box, and focus opens the island.
  function onPointer(event: PointerEvent<HTMLDivElement>, over: boolean) {
    if (event.pointerType === 'touch') return
    setHovered(over)
    if (!over && !event.currentTarget.contains(document.activeElement)) settle()
  }

  // Leaving with nothing written takes any complaint with it: "write something
  // first" has nothing left to point at, and would hold the island open for good.
  function settle() {
    if (draft !== '') return
    setAttempted(false)
    if (launch.isError) launch.reset()
  }

  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget)) return
    setFocused(false)
    settle()
  }

  return (
    // The slot keeps the pill's height while the island floats, so the feed below doesn't move.
    <div className={cn('relative z-20', !engaged && 'h-12')}>
      <div
        // Only the island itself takes the pointer: the empty room beside the pill belongs to the feed.
        className={cn('pointer-events-none', !engaged && 'absolute inset-x-0 top-0')}
        onPointerEnter={(event) => onPointer(event, true)}
        onPointerLeave={(event) => onPointer(event, false)}
        onFocus={() => setFocused(true)}
        onBlur={onBlur}
      >
        <form
          noValidate
          data-island
          data-open={open}
          data-engaged={engaged}
          onSubmit={submit}
          aria-labelledby="composer-label"
          className={cn(
            'glass group/island pointer-events-auto mx-auto grid w-full overflow-hidden transition-[max-width,border-radius]',
            MOVE,
            open ? 'max-w-[46rem] rounded-xl' : wide ? 'max-w-[46rem] rounded-3xl' : 'max-w-80 rounded-3xl',
          )}
        >
          {/* A label, so a tap anywhere on the pill lands in the text box. */}
          <label htmlFor={LAUNCH_COMPOSER_ID} className="grid cursor-text grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-2 py-2">
            <Monogram size="sm" tone={you.tone} initials={you.initials} />
            <div className="grid">
              <span id="composer-label" className="sr-only">
                Launch something
              </span>
              <GrowingTextarea
                aria-labelledby="composer-label"
                id={LAUNCH_COMPOSER_ID}
                value={draft}
                placeholder="What’s on your mind?"
                onChange={(e) => {
                  setDraft(e.target.value)
                  if (launch.isError) launch.reset()
                }}
                onKeyDown={onKeyDown}
                aria-invalid={error !== null}
                aria-describedby={error ? 'composer-error' : 'composer-count'}
                className="max-h-[min(15rem,28dvh)] rounded-none border-0 bg-transparent px-0 py-1 pr-2 text-base shadow-none focus-visible:shadow-[inset_0_-2px_var(--ring)] focus-visible:ring-0 aria-invalid:ring-0 md:text-base dark:bg-transparent"
              />
            </div>
          </label>

          {/* A row that is 0fr tall when shut and 1fr when open: height animates without measuring. */}
          <div
            className={cn(
              'grid grid-rows-[0fr] transition-[grid-template-rows] group-data-[open=true]/island:grid-rows-[1fr]',
              MOVE,
            )}
          >
            <div
              inert={!open}
              className={cn(
                'grid min-h-0 gap-3 overflow-hidden px-4 opacity-0 transition-opacity group-data-[open=true]/island:opacity-100',
                MOVE,
              )}
            >
              {error && (
                <p id="composer-error" role="alert" className="flex items-start gap-2 text-sm font-semibold text-destructive">
                  <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
                  {error}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 border-t border-glass-line pt-3 pb-4">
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
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
