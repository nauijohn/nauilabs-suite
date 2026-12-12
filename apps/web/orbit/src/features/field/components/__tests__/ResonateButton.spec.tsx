import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import type { Launch } from '#services/launches.service'

import { ResonateButton } from '../ResonateButton'

const echo: Launch = {
  id: 'E1',
  planetId: 'u2',
  parentId: 'L1',
  content: 'hi',
  resonances: 2,
  resonatedByMe: true,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'june', displayName: 'June Park' },
  createdAt: '2026-12-12T00:00:00.000Z',
}

const renderButton = (subject?: string) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ResonateButton launch={echo} subject={subject} />
    </QueryClientProvider>,
  )

describe('ResonateButton', () => {
  it("says whose echo it resonates with, so a list of buttons isn't fifteen identical names", () => {
    renderButton('June Park’s echo')
    const button = screen.getByRole('button', { name: 'Resonate with June Park’s echo, 2 so far' })
    expect(button.getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps the short name on a launch card, where the card already says whose it is', () => {
    renderButton()
    expect(screen.getByRole('button', { name: 'Resonate, 2 so far' })).toBeTruthy()
  })
})
