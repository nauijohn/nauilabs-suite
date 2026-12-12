import { render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TopBar } from '../TopBar'

let pathname = '/'
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, activeOptions: _activeOptions, ...rest }: { children: ReactNode; to: string; activeOptions?: unknown }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
  useLocation: ({ select }: { select: (location: { pathname: string }) => string }) => select({ pathname }),
}))
vi.mock('#hooks/useSignOut', () => ({ useSignOut: () => ({ isPending: false, mutate: vi.fn<() => void>() }) }))

const you = { name: 'Imani', handle: '@imani', initials: 'IM', tone: 0, email: 'imani@b.co' }

describe('TopBar', () => {
  it('lists the built destinations as links in the main navigation', () => {
    pathname = '/'
    render(<TopBar you={you} />)
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Field' }).getAttribute('href')).toBe('/')
    expect(within(nav).getByRole('link', { name: 'Explore' }).getAttribute('href')).toBe('/explore')
    expect(within(nav).queryByRole('link', { name: 'Observe' })).toBeNull()
  })

  it('marks the tab you are on', () => {
    pathname = '/'
    render(<TopBar you={you} />)
    expect(screen.getByRole('link', { name: 'Field' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('aria-current')).toBeNull()
  })

  it('counts a planet profile as part of Explore', () => {
    pathname = '/planets/ana'
    render(<TopBar you={you} />)
    expect(screen.getByRole('link', { name: 'Explore' }).getAttribute('aria-current')).toBe('page')
  })

  it('says plainly that unbuilt destinations are coming soon, and does not link them', () => {
    pathname = '/'
    render(<TopBar you={you} />)
    for (const label of ['Activity', 'Messages', 'Communities']) {
      const tab = screen.getByRole('button', { name: `${label}, coming soon` })
      expect(tab.getAttribute('aria-disabled')).toBe('true')
      // In words at every width, not by dimming alone.
      expect(tab.querySelector('[data-soon]')!.className).not.toMatch(/hidden/)
    }
    expect(screen.queryByRole('link', { name: /Activity/ })).toBeNull()
  })

  it('has the account menu and a way home', () => {
    pathname = '/explore'
    render(<TopBar you={you} />)
    expect(screen.getByRole('button', { name: 'Account: Imani' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Orbit, to the Field' }).getAttribute('href')).toBe('/')
  })
})
