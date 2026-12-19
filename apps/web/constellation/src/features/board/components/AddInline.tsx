import { Button } from '@nauilabs/ui/components/button'
import { Input } from '@nauilabs/ui/components/input'
import { PlusIcon, XIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { focusOnMount } from '#lib/focus'

/**
 * "Add a card" / "Add a list": a quiet button that turns into a one-line
 * form. After adding, the form stays open and empty, ready for the next one.
 */
export function AddInline({
  label,
  placeholder,
  maxLength,
  onAdd,
  className,
}: {
  label: string
  placeholder: string
  maxLength: number
  onAdd: (title: string) => Promise<void>
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    const wanted = title.trim()
    if (wanted === '' || busy) return
    setBusy(true)
    setTitle('')
    try {
      await onAdd(wanted)
    } finally {
      setBusy(false)
    }
  }

  if (!open) {
    return (
      <Button variant="ghost" className={`justify-start text-muted-foreground ${className ?? ''}`} onClick={() => setOpen(true)}>
        <PlusIcon />
        {label}
      </Button>
    )
  }

  return (
    <form onSubmit={onSubmit} className={`flex flex-col gap-2 ${className ?? ''}`}>
      <Input
        ref={focusOnMount}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return
          setOpen(false)
          setTitle('')
        }}
        aria-label={label}
        placeholder={placeholder}
        maxLength={maxLength}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        className="h-10 bg-card"
      />
      <div className="flex items-center gap-1">
        <Button type="submit" size="sm" disabled={title.trim() === ''}>
          Add
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel" onClick={() => setOpen(false)}>
          <XIcon />
        </Button>
      </div>
    </form>
  )
}
