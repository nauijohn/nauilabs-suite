import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'

import { EchoComposer } from '../EchoComposer'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { post: vi.fn<() => Promise<unknown>>() } }))

const echo = {
  id: 'E1',
  planetId: 'u1',
  parentId: 'L1',
  content: 'hi',
  resonances: 0,
  resonatedByMe: false,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'imani', displayName: 'Imani' },
  createdAt: '2026-12-12T00:00:00.000Z',
}

describe('EchoComposer, inline under a launch', () => {
  it('keeps your place after the Echo button sends: focus returns to the box', async () => {
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: echo })
    render(
      <QueryClientProvider client={new QueryClient()}>
        <EchoComposer launchId="L1" variant="inline" />
      </QueryClientProvider>,
    )
    const box = screen.getByRole('textbox', { name: 'Add an echo' })
    fireEvent.change(box, { target: { value: 'hi' } })
    const send = screen.getByRole('button', { name: 'Echo' })
    send.focus()
    fireEvent.click(send)

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Echo' })).toBeNull())
    expect(document.activeElement).toBe(box)
    expect((box as HTMLInputElement).value).toBe('')
  })
})
