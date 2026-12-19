import type { Person, ServerMessage } from '@nauilabs/contracts/constellation/boards/live'

/**
 * Who else is on the board right now, where their pointers are and which card
 * each is holding. Built only from what the live connection says, and thrown
 * away when it drops.
 */
export interface Presence {
  /** This tab's own connection, once the server has said hello. */
  readonly you: string | null
  readonly people: ReadonlyArray<Person>
  readonly pointers: Readonly<Record<string, { readonly x: number; readonly y: number }>>
  /** connectionId → the card that connection is dragging or editing. */
  readonly holding: Readonly<Record<string, string>>
}

export const NOBODY: Presence = { you: null, people: [], pointers: {}, holding: {} }

const without = <T>(record: Readonly<Record<string, T>>, key: string): Readonly<Record<string, T>> => {
  if (!(key in record)) return record
  const { [key]: _gone, ...rest } = record
  return rest
}

/** Parts that didn't change keep their identity, so a moving pointer redraws only the pointers. */
export function presenceReducer(state: Presence, message: ServerMessage): Presence {
  switch (message.type) {
    case 'hello':
      return { you: message.you, people: message.people, pointers: {}, holding: {} }
    case 'joined':
      return { ...state, people: [...state.people.filter((p) => p.connectionId !== message.person.connectionId), message.person] }
    case 'left':
      return {
        ...state,
        people: state.people.filter((p) => p.connectionId !== message.connectionId),
        pointers: without(state.pointers, message.connectionId),
        holding: without(state.holding, message.connectionId),
      }
    case 'pointer':
      return {
        ...state,
        pointers: message.at === null ? without(state.pointers, message.connectionId) : { ...state.pointers, [message.connectionId]: message.at },
      }
    case 'holding':
      return {
        ...state,
        holding:
          message.cardId === null ? without(state.holding, message.connectionId) : { ...state.holding, [message.connectionId]: message.cardId },
      }
    case 'event':
    case 'pong':
      return state
  }
}

/** One entry per person, however many tabs they have open; you first. */
export function peopleHere(presence: Presence, yourUserId: string): ReadonlyArray<Person> {
  const seen = new Set<string>()
  const unique = presence.people.filter((person) => (seen.has(person.userId) ? false : (seen.add(person.userId), true)))
  return [...unique.filter((p) => p.userId === yourUserId), ...unique.filter((p) => p.userId !== yourUserId)]
}

/** The other connections holding a card. Your own tabs don't count. */
export function holdersOf(presence: Presence, cardId: string, yourUserId: string): ReadonlyArray<Person> {
  return presence.people.filter((person) => person.userId !== yourUserId && presence.holding[person.connectionId] === cardId)
}

/** Everyone else's pointer, with the person it belongs to. */
export function otherPointers(presence: Presence): ReadonlyArray<{ readonly person: Person; readonly x: number; readonly y: number }> {
  return presence.people.flatMap((person) => {
    const at = presence.pointers[person.connectionId]
    return at === undefined || person.connectionId === presence.you ? [] : [{ person, ...at }]
  })
}
