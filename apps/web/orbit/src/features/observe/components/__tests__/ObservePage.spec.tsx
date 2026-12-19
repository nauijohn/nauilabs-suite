import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { planetKeys } from '#services/planets.service'

import { ObservePage } from '../ObservePage'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { get: vi.fn<() => Promise<unknown>>(() => Promise.resolve({ data: [] })) } }))
vi.mock('@tanstack/react-router', () => ({ Link: ({ children }: { children: ReactNode }) => <a href="/planets">{children}</a> }))

const me = {
  userId: 'u1',
  handle: 'mara',
  displayName: 'Mara Lee',
  bio: null,
  createdAt: '2026-12-12T00:00:00.000Z',
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: false,
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('ObservePage, the search box and the URL', () => {
  it('follows Back to a search it sent earlier, after a link cleared it', () => {
    const client = new QueryClient()
    client.setQueryData(planetKeys.me(), me)
    const onQuery = vi.fn<(query: string) => void>()
    const page = (query: string) => (
      <QueryClientProvider client={client}>
        <ObservePage query={query} onQuery={onQuery} />
      </QueryClientProvider>
    )
    const { rerender } = render(page(''))
    const box = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Search people' })

    // You type "ab"; a moment later the box sends it and the URL follows.
    fireEvent.change(box, { target: { value: 'ab' } })
    act(() => vi.advanceTimersByTime(300))
    expect(onQuery).toHaveBeenLastCalledWith('ab')
    rerender(page('ab'))

    // The Observe link clears the search, then Back brings "ab" back.
    rerender(page(''))
    expect(box.value).toBe('')
    rerender(page('ab'))
    expect(box.value).toBe('ab')

    // …and nothing undoes Back.
    onQuery.mockClear()
    act(() => vi.advanceTimersByTime(300))
    expect(onQuery).not.toHaveBeenCalled()
  })
})
