import { Button } from '@nauilabs/ui/components/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@nauilabs/ui/components/dialog'
import { Field, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { type FormEvent, useState } from 'react'

/** A one-field dialog that renames something: the board, or a list. */
export function RenameDialog({
  heading,
  label,
  name,
  maxLength,
  onClose,
  onRename,
}: {
  heading: string
  label: string
  name: string
  maxLength: number
  onClose: () => void
  /** Called with the new name, only when it is not empty and not the old one. */
  onRename: (name: string) => void
}) {
  const [draft, setDraft] = useState(name)
  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const wanted = draft.trim()
    if (wanted === '') return
    onClose()
    if (wanted !== name) onRename(wanted)
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{heading}</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="rename-field">{label}</FieldLabel>
            <Input id="rename-field" className="h-10" maxLength={maxLength} value={draft} onChange={(event) => setDraft(event.target.value)} />
          </Field>
          <DialogFooter>
            <Button type="submit" disabled={draft.trim() === ''}>
              Rename
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
