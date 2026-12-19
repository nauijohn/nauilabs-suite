/**
 * What happens when two people edit the same card's text at once.
 *
 * The editor sends the card's version from when it was opened (`baseVersion`)
 * with whatever it changed. If the card's version has moved on, someone else
 * saved first, and this decides between keeping their text and taking the new
 * edit. Moving a card never comes here: the last move simply wins.
 */

export interface CardText {
  readonly title: string
  readonly description: string
  readonly version: number
}

export interface CardEdit {
  readonly baseVersion: number
  readonly title?: string | undefined
  readonly description?: string | undefined
}

export type EditOutcome =
  /** Save this text. */
  | { readonly kind: "apply"; readonly title: string; readonly description: string }
  /** Nothing would change: answer the card as it is. */
  | { readonly kind: "unchanged" }
  /** Refuse, and send the editor the card as it is now (409 card-changed). */
  | { readonly kind: "conflict" }

/**
 * TODO(you): this is the product decision at the heart of the app. The rule
 * below is "first save wins": an edit based on an old version is refused, so
 * nobody's text is ever overwritten without them seeing it. Other rules that
 * would also be reasonable:
 *   - last save wins: always apply (simplest, but silently loses text);
 *   - merge by field: apply when the edit touches only the title and the other
 *     person changed only the description (needs the previous text to compare).
 */
export const resolveEdit = (current: CardText, edit: CardEdit): EditOutcome => {
  const title = edit.title ?? current.title
  const description = edit.description ?? current.description
  if (title === current.title && description === current.description) return { kind: "unchanged" }
  if (edit.baseVersion !== current.version) return { kind: "conflict" }
  return { kind: "apply", title, description }
}
