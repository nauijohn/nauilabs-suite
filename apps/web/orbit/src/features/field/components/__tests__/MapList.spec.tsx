import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import type { Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { MapList } from '../MapList'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, ...rest }: { children: ReactNode; to: string; params?: Record<string, string> }) => (
    <a href={Object.entries(params ?? {}).reduce((path, [key, value]) => path.replace('$' + key, value), to)} {...rest}>
      {children}
    </a>
  ),
}))

const NOW = Date.parse('2026-12-12T12:00:00.000Z')
const planet = (handle: string, displayName: string): Planet => ({
  userId: handle,
  handle,
  displayName,
  bio: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: true,
})
const launch = (id: string, content: string): Launch => ({
  id,
  planetId: 'u1',
  parentId: null,
  content,
  resonances: 0,
  resonatedByMe: false,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'imani', displayName: 'Imani' },
  createdAt: new Date(NOW - 3 * 86_400_000).toISOString(),
})

function open(props: Partial<Parameters<typeof MapList>[0]> = {}) {
  const onOpenLaunch = vi.fn<(id: string) => void>()
  render(
    <MapList
      satellites={[planet('ana', 'Ana Reyes'), planet('ben', 'Ben Osei')]}
      launches={[launch('l1', 'Rebuilt the antenna.'), launch('l2', 'Three days of rain.')]}
      now={NOW}
      onOpenLaunch={onOpenLaunch}
      {...props}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'List what is on the map' }))
  return { onOpenLaunch }
}

describe('MapList', () => {
  it('is shut until asked for', () => {
    render(<MapList satellites={[planet('ana', 'Ana Reyes')]} launches={[]} now={NOW} onOpenLaunch={() => {}} />)
    expect(screen.queryByRole('link', { name: /Ana Reyes/ })).toBeNull()
  })

  it('names every satellite as a link to its planet', () => {
    open()
    const satellites = screen.getByRole('list', { name: 'Satellites' })
    expect(within(satellites).getByRole('link', { name: /Ana Reyes/ }).getAttribute('href')).toBe('/planets/ana')
    expect(within(satellites).getByRole('link', { name: /Ben Osei/ }).getAttribute('href')).toBe('/planets/ben')
  })

  it('lists every launch on the map, and opens its conversation', () => {
    const { onOpenLaunch } = open()
    const launches = screen.getByRole('list', { name: 'Launches' })
    expect(within(launches).getAllByRole('button')).toHaveLength(2)
    fireEvent.click(within(launches).getByRole('button', { name: /Rebuilt the antenna/ }))
    expect(onOpenLaunch).toHaveBeenCalledWith('l1')
  })

  it('puts itself away once a launch is picked, so it is not left open behind the conversation', async () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: /Rebuilt the antenna/ }))
    await waitFor(() => expect(screen.queryByRole('list', { name: 'Launches' })).toBeNull())
  })

  it('says when each launch left', () => {
    open()
    expect(screen.getByRole('button', { name: /Rebuilt the antenna.*3d ago/ })).toBeTruthy()
  })

  it('says so plainly when there is nothing to list', () => {
    open({ satellites: [], launches: [] })
    expect(screen.getByText('No satellites yet.')).toBeTruthy()
    expect(screen.getByText('No launches in this window.')).toBeTruthy()
  })
})
