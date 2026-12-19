/**
 * How a person on a board is shown: a colour and their initials. The backend
 * hands each member a number (0 to 7); the classes are spelled out in full
 * here so Tailwind can see them.
 */
const BACKGROUNDS = [
  'bg-member-0',
  'bg-member-1',
  'bg-member-2',
  'bg-member-3',
  'bg-member-4',
  'bg-member-5',
  'bg-member-6',
  'bg-member-7',
] as const
const FILLS = [
  'fill-member-0',
  'fill-member-1',
  'fill-member-2',
  'fill-member-3',
  'fill-member-4',
  'fill-member-5',
  'fill-member-6',
  'fill-member-7',
] as const
const RINGS = [
  'ring-member-0',
  'ring-member-1',
  'ring-member-2',
  'ring-member-3',
  'ring-member-4',
  'ring-member-5',
  'ring-member-6',
  'ring-member-7',
] as const

const pick = <T>(classes: ReadonlyArray<T>, colour: number): T => classes[((Math.trunc(colour) % classes.length) + classes.length) % classes.length]!

export const memberBackground = (colour: number) => pick(BACKGROUNDS, colour)
export const memberFill = (colour: number) => pick(FILLS, colour)
export const memberRing = (colour: number) => pick(RINGS, colour)

/** "Imani Okafor" → "IO"; "kofi" → "K". At most two letters. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return '?'
  const letters = words.length === 1 ? [words[0]![0]] : [words[0]![0], words[words.length - 1]![0]]
  return letters.join('').toUpperCase()
}

/** A first guess at what to be called on a board, from the account's email: "imani.okafor@…" → "Imani Okafor". */
export function nameFromEmail(email: string): string {
  const local = email.split('@')[0] ?? ''
  const words = local
    .split(/[._+-]+/)
    .filter((word) => /[a-z]/i.test(word))
    .map((word) => word[0]!.toUpperCase() + word.slice(1))
  return words.join(' ').slice(0, 30)
}

/** "Imani", "Imani and Kofi", "Imani, Kofi and 2 others". */
export function listNames(names: ReadonlyArray<string>): string {
  if (names.length <= 1) return names[0] ?? ''
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  const rest = names.length - 2
  return `${names[0]}, ${names[1]} and ${rest} ${rest === 1 ? 'other' : 'others'}`
}
