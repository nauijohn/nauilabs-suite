import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@nauilabs/ui/components/dialog'
import { Field, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { Textarea } from '@nauilabs/ui/components/textarea'
import { CircleAlertIcon, Trash2Icon, UsersIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import type { Card } from '#lib/board'

import type { BoardActions } from '../hooks/useLiveBoard'
import { changeFailure } from '../lib/messages'

interface Text {
  readonly title: string
  readonly description: string
}
const textOf = (card: Card): Text => ({ title: card.title, description: card.description })
const same = (a: Text, b: Text) => a.title === b.title && a.description === b.description

/**
 * A card, open for editing. The title and notes are a draft until Save.
 *
 * Other people can change the card while it is open. If nothing has been
 * typed yet, the form simply follows them. If something has, the draft is
 * kept, and saving it is refused by the server: the dialog then shows their
 * text beside the draft and asks which to keep. Fields that were not edited
 * here take their text either way.
 */
export function CardDialog({
  card,
  listTitle,
  editors,
  actions,
  onClose,
}: {
  /** The card as the board has it now; it changes under the dialog when someone else edits it. */
  card: Card
  listTitle: string
  /** Names of the other people who have this card open. */
  editors: ReadonlyArray<string>
  actions: BoardActions
  onClose: () => void
}) {
  /** The text and version the draft started from. */
  const [base, setBase] = useState({ ...textOf(card), version: card.version })
  const [draft, setDraft] = useState<Text>(textOf(card))
  const [theirs, setTheirs] = useState<Card | null>(null)
  const [saving, setSaving] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)

  // Nothing typed yet: follow what the others do to the card.
  if (card.version !== base.version && same(draft, base) && theirs === null) {
    setBase({ ...textOf(card), version: card.version })
    setDraft(textOf(card))
  }

  const dirty = !same(draft, base)
  const valid = draft.title.trim() !== ''

  async function save(baseVersion: number) {
    setSaving(true)
    setFailure(null)
    try {
      // Only what was changed here is sent, so saving over someone else's edit
      // replaces the fields both people touched and keeps the rest of theirs.
      const result = await actions.editCard(card.id, {
        baseVersion,
        ...(draft.title !== base.title && { title: draft.title.trim() }),
        ...(draft.description !== base.description && { description: draft.description }),
      })
      if (result.saved) return onClose()
      const other = result.theirs
      setTheirs(other)
      // The fields left alone here now show theirs.
      setDraft((mine) => ({
        title: mine.title === base.title ? other.title : mine.title,
        description: mine.description === base.description ? other.description : mine.description,
      }))
      setBase((was) => ({
        ...was,
        title: draft.title === was.title ? other.title : was.title,
        description: draft.description === was.description ? other.description : was.description,
      }))
    } catch (error) {
      setFailure(changeFailure(error))
    } finally {
      setSaving(false)
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!valid || saving) return
    if (!dirty) return onClose()
    void save(base.version)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={onSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Edit card</DialogTitle>
            <DialogDescription>In {listTitle}</DialogDescription>
          </DialogHeader>

          {editors.length > 0 && theirs === null && (
            <p className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              <UsersIcon className="size-3.5 shrink-0" aria-hidden="true" />
              {editors.join(' and ')} {editors.length === 1 ? 'has' : 'have'} this card open too.
            </p>
          )}

          <Field>
            <FieldLabel htmlFor="card-title">Title</FieldLabel>
            <Input
              id="card-title"
              className="h-10"
              maxLength={200}
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              aria-invalid={!valid}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="card-notes">Notes</FieldLabel>
            <Textarea
              id="card-notes"
              rows={6}
              maxLength={4000}
              placeholder="Anything the others should know"
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            />
          </Field>

          {theirs && (
            <Alert>
              <CircleAlertIcon />
              <AlertTitle>Someone else saved this card while you were editing</AlertTitle>
              <AlertDescription className="grid gap-3">
                <span>Your changes haven’t been saved. Their version:</span>
                <span className="grid gap-1 rounded-md border border-border bg-card p-2.5 text-foreground">
                  <span className="font-medium">{theirs.title}</span>
                  <span className="text-xs whitespace-pre-wrap text-muted-foreground">{theirs.description || 'No notes'}</span>
                </span>
                <span className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" disabled={saving || !valid} onClick={() => void save(theirs.version)}>
                    {saving && <Spinner />}
                    Save mine over theirs
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={saving}
                    onClick={() => {
                      setBase({ ...textOf(theirs), version: theirs.version })
                      setDraft(textOf(theirs))
                      setTheirs(null)
                    }}
                  >
                    Use theirs
                  </Button>
                </span>
              </AlertDescription>
            </Alert>
          )}

          {failure && (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertDescription>{failure}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              className="text-destructive"
              disabled={saving}
              onClick={() => {
                onClose()
                void actions.removeCard(card.id)
              }}
            >
              <Trash2Icon />
              Delete card
            </Button>
            {theirs === null && (
              <Button type="submit" disabled={!valid || saving}>
                {saving && <Spinner />}
                {saving ? 'Saving…' : dirty ? 'Save' : 'Done'}
              </Button>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
