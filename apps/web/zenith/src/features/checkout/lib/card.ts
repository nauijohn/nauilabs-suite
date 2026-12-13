import { TEST_CARDS, type TestCard } from '@nauilabs/contracts/zenith/bookings/requests'

/** The card form: what is typed, how it is shown, and what is sent. Pure. */

export const digitsOnly = (value: string): string => value.replace(/\D/g, '')

/** "4242 4242 4242 4242": groups of four, at most 19 digits. */
export function formatCardNumber(value: string): string {
  return (digitsOnly(value).slice(0, 19).match(/.{1,4}/g) ?? []).join(' ')
}

/** "12/30" as it is typed: the slash appears after the month. */
export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4)
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
}

/** "12/30" → December 2030; null until it is a real month and a two-digit year. */
export function parseExpiry(value: string): { readonly expMonth: number; readonly expYear: number } | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim())
  if (!match) return null
  const expMonth = Number(match[1])
  if (expMonth < 1 || expMonth > 12) return null
  return { expMonth, expYear: 2000 + Number(match[2]) }
}

export interface CardForm {
  readonly name: string
  readonly number: string
  readonly expiry: string
  readonly cvc: string
}

export type CardErrors = Partial<Record<keyof CardForm, string>>

/** What still needs fixing before the form can be sent. Whether the card is good is the provider's call. */
export function cardErrors(form: CardForm, now: Date = new Date()): CardErrors {
  const errors: CardErrors = {}
  if (!form.name.trim()) errors.name = 'Enter the name on the card.'
  const number = digitsOnly(form.number)
  if (number.length === 0) errors.number = 'Enter the card number.'
  else if (number.length < 12) errors.number = 'That card number is too short.'
  const expiry = parseExpiry(form.expiry)
  if (!form.expiry.trim()) errors.expiry = 'Enter the expiry date.'
  else if (!expiry) errors.expiry = 'Use month and year, like 12/30.'
  else if (expiry.expYear < now.getUTCFullYear() || (expiry.expYear === now.getUTCFullYear() && expiry.expMonth < now.getUTCMonth() + 1)) {
    errors.expiry = 'This card has expired.'
  }
  if (!/^\d{3,4}$/.test(form.cvc)) errors.cvc = form.cvc ? 'The security code is 3 or 4 digits.' : 'Enter the security code.'
  return errors
}

/** The request body for a form with no errors. */
export function toCard(form: CardForm): TestCard {
  const expiry = parseExpiry(form.expiry) ?? { expMonth: 1, expYear: 2000 }
  return { name: form.name.trim(), number: digitsOnly(form.number), cvc: form.cvc, ...expiry }
}

/** The sandbox's cards, for the "fill it in for me" buttons. */
export const SANDBOX_CARDS = [
  { label: 'Succeeds', number: TEST_CARDS.succeeds },
  { label: 'Declined', number: TEST_CARDS.declined },
  { label: 'No funds', number: TEST_CARDS.insufficientFunds },
] as const

/** A filled-in form for one of the sandbox cards, expiring five years from `now`. */
export function sandboxForm(number: string, name: string, now: Date = new Date()): CardForm {
  const year = String((now.getUTCFullYear() + 5) % 100).padStart(2, '0')
  return { name: name || 'Test Guest', number: formatCardNumber(number), expiry: `12/${year}`, cvc: '123' }
}
