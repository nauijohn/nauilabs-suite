import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { DAY_MS } from '../../lib/map'
import { FieldMap } from '../FieldMap'

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, ...rest }: { children: ReactNode; to: string; params: { handle: string } }) => (
    <a href={to.replace('$handle', params.handle)} {...rest}>
      {children}
    </a>
  ),
}))

const NOW = Date.parse('2026-12-12T12:00:00.000Z')
const ago = (ms: number) => new Date(NOW - ms).toISOString()

const planet = (handle: string, displayName: string, more: Partial<Planet> = {}): Planet => ({
  userId: handle,
  handle,
  displayName,
  bio: null,
  createdAt: ago(100 * DAY_MS),
  satellites: 3,
  orbiting: 5,
  orbitedByMe: false,
  orbitsMe: true,
  ...more,
})
const launch = (id: string, createdAt: string, content = `launch ${id}`): Launch => ({
  id,
  planetId: 'imani',
  parentId: null,
  content,
  resonances: 4,
  resonatedByMe: false,
  echoes: 2,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'imani', displayName: 'Imani' },
  createdAt,
})

const imani = planet('imani', 'Imani')
const ana = planet('ana', 'Ana')
const ben = planet('ben', 'Ben Okoro')

const renderMap = (props: Partial<ComponentProps<typeof FieldMap>> = {}) => {
  const onOpenLaunch = vi.fn<(id: string) => void>()
  const view = render(
    <FieldMap planet={imani} satellites={[ana, ben]} launches={[]} span={7 * DAY_MS} now={NOW} onOpenLaunch={onOpenLaunch} {...props} />,
  )
  return { ...view, onOpenLaunch }
}

describe('FieldMap, the scene', () => {
  it('draws every satellite, and every launch inside the window', () => {
    const { container } = renderMap({ launches: [launch('new', ago(DAY_MS)), launch('old', ago(9 * DAY_MS))] })
    expect([...container.querySelectorAll('[data-satellite]')].map((el) => el.getAttribute('data-satellite'))).toEqual(['ana', 'ben'])
    expect([...container.querySelectorAll('[data-launch]')].map((el) => el.getAttribute('data-launch'))).toEqual(['new'])
  })

  it('labels the rings for the span', () => {
    const { container } = renderMap()
    expect([...container.querySelectorAll('[data-ring]')].map((el) => el.textContent)).toEqual(['2 days', '5 days', '7 days'])
  })

  it('names each satellite and links to its planet', () => {
    renderMap()
    expect(screen.getByRole('link', { name: 'Ana, @ana, satellite' }).getAttribute('href')).toBe('/planets/ana')
  })

  it('names each launch by its age and how it starts', () => {
    renderMap({ launches: [launch('a', ago(3 * DAY_MS), 'Thinking about tides today')] })
    expect(screen.getByRole('link', { name: 'Launched 3d ago: Thinking about tides today' })).toBeTruthy()
  })

  it('puts launches in order, newest first', () => {
    const { container } = renderMap({ launches: [launch('a', ago(5 * DAY_MS)), launch('b', ago(DAY_MS)), launch('c', ago(3 * DAY_MS))] })
    expect([...container.querySelectorAll('[data-launch]')].map((el) => el.getAttribute('data-launch'))).toEqual(['b', 'c', 'a'])
  })

  it('opens a launch on click, and is a real link so Enter and a new tab work too', () => {
    const { container, onOpenLaunch } = renderMap({ launches: [launch('a', ago(DAY_MS))] })
    const dot = container.querySelector('[data-launch="a"]')!
    expect(dot.tagName.toLowerCase()).toBe('a')
    expect(dot.getAttribute('href')).toBe('?launch=a')
    expect(fireEvent.click(dot)).toBe(false)
    expect(onOpenLaunch).toHaveBeenLastCalledWith('a')
  })

  it('leaves a launch link alone when it is opened in a new tab', () => {
    const { container, onOpenLaunch } = renderMap({ launches: [launch('a', ago(DAY_MS))] })
    expect(fireEvent.click(container.querySelector('[data-launch="a"]')!, { metaKey: true })).toBe(true)
    expect(onOpenLaunch).not.toHaveBeenCalled()
  })

  it('does not hold still just because the Pause button has focus', () => {
    const { container } = renderMap({ launches: [launch('a', ago(DAY_MS))] })
    const held = [...container.querySelectorAll('[class*="animation-play-state"]')]
    expect(held.length).toBeGreaterThan(0)
    for (const el of held) expect(el.getAttribute('class')).not.toContain('focus-within')
  })

  it('gives every satellite and launch a target big enough for a finger', () => {
    const { container } = renderMap({ launches: [launch('a', ago(DAY_MS))] })
    const targets = [...container.querySelectorAll('[data-hit]')]
    expect(targets).toHaveLength(3)
    for (const target of targets) expect(Number(target.getAttribute('r'))).toBeGreaterThanOrEqual(13)
  })

  it('pauses and plays from a button', () => {
    const { container } = renderMap()
    const scene = container.querySelector('[data-map]')!
    expect(scene.getAttribute('data-paused')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(scene.getAttribute('data-paused')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Play' }))
    expect(scene.getAttribute('data-paused')).toBeNull()
  })

  it('still draws the planet and its rings with nobody and nothing around it', () => {
    const { container } = renderMap({ satellites: [], launches: [] })
    expect(container.querySelector('[data-planet]')).toBeTruthy()
    expect(container.querySelectorAll('[data-ring]')).toHaveLength(3)
  })
})

/** A click as a browser reports one from a finger, a mouse, or (detail 0) the keyboard. */
const press = (el: Element, pointerType: string, detail = 1) => {
  const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  let followed = true
  act(() => {
    followed = fireEvent(el, event)
  })
  return followed
}

describe('FieldMap, pointing at things', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  /** Focus it and let the card's short wait pass. */
  const point = (el: Element) => {
    act(() => {
      fireEvent.focus(el)
      vi.advanceTimersByTime(1000)
    })
  }

  it('shows who a satellite is, with a way to its planet', () => {
    renderMap({ satellites: [planet('ana', 'Ana', { bio: 'Tide watcher', satellites: 3, orbiting: 5 })] })
    point(screen.getByRole('link', { name: 'Ana, @ana, satellite' }))
    const card = screen.getByRole('region', { name: 'Ana' })
    expect(card.textContent).toContain('@ana')
    expect(card.textContent).toContain('Tide watcher')
    expect(card.textContent).toContain('3 satellites')
    expect(card.textContent).toContain('orbiting 5')
    expect(card.textContent).toContain('Orbits you')
    expect(screen.getByRole('link', { name: 'Open planet' }).getAttribute('href')).toBe('/planets/ana')
  })

  it('leaves out a bio that isn’t there, and keeps a very long name on one line', () => {
    const name = 'N'.repeat(120)
    renderMap({ satellites: [planet('ana', name, { bio: null, satellites: 1 })] })
    point(screen.getByRole('link', { name: `${name}, @ana, satellite` }))
    const card = screen.getByRole('region', { name })
    expect(card.textContent).not.toContain('null')
    expect(card.textContent).toContain('1 satellite ·')
    expect(card.querySelector('[data-name]')!.className).toContain('truncate')
  })

  it('pauses the map while a card is open', () => {
    const { container } = renderMap()
    point(screen.getByRole('link', { name: 'Ana, @ana, satellite' }))
    expect(container.querySelector('[data-map]')!.getAttribute('data-paused')).toBe('true')
  })

  it('previews a launch, cut short, in a card that wraps unbroken text', () => {
    const { container, onOpenLaunch } = renderMap({ launches: [launch('a', ago(3 * DAY_MS), 'x'.repeat(2000))] })
    point(container.querySelector('[data-launch="a"]')!)
    const text = screen.getByText(`${'x'.repeat(180)}…`)
    expect(text.className).toContain('wrap-anywhere')
    const card = text.closest('[data-launch-peek]')!
    expect(card.textContent).toContain('3d')
    expect(card.textContent).toContain('4 resonances')
    expect(card.textContent).toContain('2 echoes')
    fireEvent.click(screen.getByRole('button', { name: 'Open conversation' }))
    expect(onOpenLaunch).toHaveBeenLastCalledWith('a')
  })

  it('on touch, the first tap on a satellite opens its card and the card’s link goes there', () => {
    renderMap()
    const satellite = screen.getByRole('link', { name: 'Ana, @ana, satellite' })
    expect(press(satellite, 'touch')).toBe(false)
    expect(screen.getByRole('link', { name: 'Open planet' }).getAttribute('href')).toBe('/planets/ana')
    // The card is open now, so a second tap goes through.
    expect(press(satellite, 'touch')).toBe(true)
  })

  it('on touch, the first tap on a launch opens its card, not the conversation', () => {
    const { container, onOpenLaunch } = renderMap({ launches: [launch('a', ago(DAY_MS))] })
    press(container.querySelector('[data-launch="a"]')!, 'touch')
    expect(onOpenLaunch).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Open conversation' }))
    expect(onOpenLaunch).toHaveBeenLastCalledWith('a')
  })

  it('goes straight through for a mouse or the keyboard, even after a finger touched it', () => {
    renderMap()
    const satellite = screen.getByRole('link', { name: 'Ana, @ana, satellite' })
    // A touch that became a scroll: no click followed it.
    fireEvent.pointerDown(satellite, { pointerType: 'touch' })
    fireEvent.touchStart(satellite)
    expect(press(satellite, 'mouse')).toBe(true)
    expect(press(satellite, '', 0)).toBe(true)
    expect(screen.queryByRole('link', { name: 'Open planet' })).toBeNull()
  })

  it('moves again when the thing its card was open for is gone', () => {
    const { container, rerender, onOpenLaunch } = renderMap()
    point(screen.getByRole('link', { name: 'Ana, @ana, satellite' }))
    expect(container.querySelector('[data-map]')!.getAttribute('data-paused')).toBe('true')
    // Ana left orbit while her card was open.
    rerender(<FieldMap planet={imani} satellites={[ben]} launches={[]} span={7 * DAY_MS} now={NOW} onOpenLaunch={onOpenLaunch} />)
    expect(container.querySelector('[data-map]')!.getAttribute('data-paused')).toBeNull()
  })
})
