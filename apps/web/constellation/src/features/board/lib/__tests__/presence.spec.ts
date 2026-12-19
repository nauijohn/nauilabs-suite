import type { Person } from '@nauilabs/contracts/constellation/boards/live'
import { describe, expect, it } from 'vitest'

import { holdersOf, NOBODY, otherPointers, peopleHere, presenceReducer } from '../presence'

const imani: Person = { connectionId: 'c1', userId: 'u1', name: 'Imani', colour: 0 }
const kofi: Person = { connectionId: 'c2', userId: 'u2', name: 'Kofi', colour: 1 }
const kofiPhone: Person = { connectionId: 'c3', userId: 'u2', name: 'Kofi', colour: 1 }

const here = presenceReducer(NOBODY, { type: 'hello', you: 'c1', seq: 3, people: [imani, kofi] })

describe('presence', () => {
  it('hello sets who is here', () => {
    expect(here.you).toBe('c1')
    expect(here.people).toEqual([imani, kofi])
  })

  it('a pointer moving leaves the people untouched', () => {
    const moved = presenceReducer(here, { type: 'pointer', connectionId: 'c2', at: { x: 10, y: 20 } })
    expect(moved.people).toBe(here.people)
    expect(otherPointers(moved)).toEqual([{ person: kofi, x: 10, y: 20 }])
    expect(otherPointers(presenceReducer(moved, { type: 'pointer', connectionId: 'c2', at: null }))).toEqual([])
  })

  it('your own pointer is never drawn', () => {
    expect(otherPointers(presenceReducer(here, { type: 'pointer', connectionId: 'c1', at: { x: 1, y: 1 } }))).toEqual([])
  })

  it('someone leaving takes their pointer and their hold with them', () => {
    let state = presenceReducer(here, { type: 'pointer', connectionId: 'c2', at: { x: 10, y: 20 } })
    state = presenceReducer(state, { type: 'holding', connectionId: 'c2', cardId: 'card-1' })
    expect(holdersOf(state, 'card-1', 'u1')).toEqual([kofi])
    state = presenceReducer(state, { type: 'left', connectionId: 'c2' })
    expect(state.people).toEqual([imani])
    expect(state.pointers).toEqual({})
    expect(holdersOf(state, 'card-1', 'u1')).toEqual([])
  })

  it('a person with two tabs is shown once, and you come first', () => {
    const state = presenceReducer(here, { type: 'joined', person: kofiPhone })
    expect(peopleHere(state, 'u2').map((p) => p.name)).toEqual(['Kofi', 'Imani'])
    expect(peopleHere(state, 'u1').map((p) => p.name)).toEqual(['Imani', 'Kofi'])
  })

  it('your own hold in another tab is not shown to you', () => {
    const state = presenceReducer(presenceReducer(here, { type: 'joined', person: kofiPhone }), { type: 'holding', connectionId: 'c3', cardId: 'card-1' })
    expect(holdersOf(state, 'card-1', 'u2')).toEqual([])
    expect(holdersOf(state, 'card-1', 'u1')).toEqual([kofiPhone])
  })
})
