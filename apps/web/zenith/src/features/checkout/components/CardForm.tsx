import type { TestCard } from '@nauilabs/contracts/zenith/bookings/requests'
import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { FlaskConicalIcon, LockIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { formatMoney } from '#lib/money'

import { type CardForm as CardFormState, cardErrors, digitsOnly, formatCardNumber, formatExpiry, SANDBOX_CARDS, sandboxForm, toCard } from '../lib/card'

/**
 * The card form for the sandbox provider. It says plainly that no real card
 * is taken, and offers the test cards as buttons so nobody has to look them up.
 */
export function CardForm({
  defaultName,
  totalCents,
  currency,
  busy,
  onEdit,
  onPay,
}: {
  defaultName: string
  totalCents: number
  currency: string
  busy: boolean
  onEdit: () => void
  onPay: (card: TestCard) => void
}) {
  const [form, setForm] = useState<CardFormState>({ name: '', number: '', expiry: '', cvc: '' })
  // Errors show after the first submit, then update as the guest types.
  const [attempted, setAttempted] = useState(false)
  const errors = attempted ? cardErrors(form) : {}

  function set(field: keyof CardFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    onEdit()
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    setAttempted(true)
    if (Object.keys(cardErrors(form)).length > 0) return
    onPay(toCard(form))
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
      <Alert>
        <FlaskConicalIcon />
        <AlertTitle>Demo checkout: no real payment is taken</AlertTitle>
        <AlertDescription className="flex flex-col gap-2">
          <span>Only test cards work here. Fill one in:</span>
          <span className="flex flex-wrap gap-2">
            {SANDBOX_CARDS.map((card) => (
              <Button
                key={card.number}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setForm(sandboxForm(card.number, form.name || defaultName))
                  onEdit()
                }}
              >
                {card.label} <span className="font-mono text-muted-foreground">···· {card.number.slice(-4)}</span>
              </Button>
            ))}
          </span>
        </AlertDescription>
      </Alert>

      <FieldGroup>
        <Field data-invalid={errors.name !== undefined}>
          <FieldLabel htmlFor="card-name">Name on card</FieldLabel>
          <Input
            id="card-name"
            className="h-11"
            autoComplete="cc-name"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            aria-invalid={errors.name !== undefined}
            aria-describedby={errors.name ? 'card-name-error' : undefined}
          />
          {errors.name && <FieldError id="card-name-error">{errors.name}</FieldError>}
        </Field>

        <Field data-invalid={errors.number !== undefined}>
          <FieldLabel htmlFor="card-number">Card number</FieldLabel>
          <Input
            id="card-number"
            className="h-11 font-mono"
            inputMode="numeric"
            autoComplete="cc-number"
            placeholder="4242 4242 4242 4242"
            value={form.number}
            onChange={(e) => set('number', formatCardNumber(e.target.value))}
            aria-invalid={errors.number !== undefined}
            aria-describedby={errors.number ? 'card-number-error' : undefined}
          />
          {errors.number && <FieldError id="card-number-error">{errors.number}</FieldError>}
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field data-invalid={errors.expiry !== undefined}>
            <FieldLabel htmlFor="card-expiry">Expiry</FieldLabel>
            <Input
              id="card-expiry"
              className="h-11 font-mono"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              value={form.expiry}
              onChange={(e) => set('expiry', formatExpiry(e.target.value))}
              aria-invalid={errors.expiry !== undefined}
              aria-describedby={errors.expiry ? 'card-expiry-error' : undefined}
            />
            {errors.expiry && <FieldError id="card-expiry-error">{errors.expiry}</FieldError>}
          </Field>
          <Field data-invalid={errors.cvc !== undefined}>
            <FieldLabel htmlFor="card-cvc">Security code</FieldLabel>
            <Input
              id="card-cvc"
              className="h-11 font-mono"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
              value={form.cvc}
              onChange={(e) => set('cvc', digitsOnly(e.target.value).slice(0, 4))}
              aria-invalid={errors.cvc !== undefined}
              aria-describedby={errors.cvc ? 'card-cvc-error' : undefined}
            />
            {errors.cvc && <FieldError id="card-cvc-error">{errors.cvc}</FieldError>}
          </Field>
        </div>
      </FieldGroup>

      <Button type="submit" size="lg" className="h-12 text-base" disabled={busy}>
        {busy ? <Spinner /> : <LockIcon />}
        {busy ? 'Paying…' : `Pay ${formatMoney(totalCents, currency)}`}
      </Button>
    </form>
  )
}
