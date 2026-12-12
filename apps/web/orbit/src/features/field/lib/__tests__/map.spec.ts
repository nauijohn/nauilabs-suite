import { describe, expect, it } from 'vitest'

import type { Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { ageLabel, DAY_MS, excerpt, launchedWhen, launchAngle, launchRadius, MAP, placeLaunches, placeSatellites, ringsFor, windowMs } from '../map'

const NOW = Date.parse('2026-12-12T12:00:00.000Z')
const ago = (ms: number) => new Date(NOW - ms).toISOString()

const launch = (id: string, createdAt: string): Launch => ({
  id,
  planetId: 'u1',
  parentId: null,
  content: `launch ${id}`,
  resonances: 0,
  resonatedByMe: false,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'imani', displayName: 'Imani' },
  createdAt,
})
const planet = (handle: string): Planet => ({
  userId: handle,
  handle,
  displayName: handle,
  bio: null,
  createdAt: ago(0),
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: true,
})

describe('windowMs', () => {
  it('is the length of a fixed window', () => {
    expect(windowMs('7d', ago(0), NOW)).toBe(7 * DAY_MS)
    expect(windowMs('30d', ago(0), NOW)).toBe(30 * DAY_MS)
    expect(windowMs('365d', ago(0), NOW)).toBe(365 * DAY_MS)
  })

  it('is the time since the planet was created when showing everything', () => {
    expect(windowMs('all', ago(400 * DAY_MS), NOW)).toBe(400 * DAY_MS)
  })

  it('is never shorter than a day, so a brand-new planet still has rings', () => {
    expect(windowMs('all', ago(5 * 60_000), NOW)).toBe(DAY_MS)
    expect(windowMs('all', 'not a date', NOW)).toBe(DAY_MS)
  })
})

describe('launchRadius', () => {
  const w = 7 * DAY_MS

  it('puts a launch from this instant at the inner edge', () => {
    expect(launchRadius(0, w)).toBe(MAP.inner)
  })

  it('puts a launch as old as the window on the outer ring', () => {
    expect(launchRadius(w, w)).toBe(MAP.outer)
  })

  it('never brings an older launch closer', () => {
    const radii = [0, w / 10, w / 2, w].map((age) => launchRadius(age, w))
    expect([...radii].sort((a, b) => a - b)).toEqual(radii)
  })

  it('spreads recent launches out: a quarter of the window old is already half way', () => {
    expect(launchRadius(w / 4, w)).toBeCloseTo((MAP.inner + MAP.outer) / 2)
  })

  it('keeps a launch dated in the future at the inner edge', () => {
    expect(launchRadius(-5000, w)).toBe(MAP.inner)
  })

  it('keeps a launch older than the window on the outer ring', () => {
    expect(launchRadius(2 * w, w)).toBe(MAP.outer)
  })

  it('is finite for the shortest window', () => {
    expect(Number.isFinite(launchRadius(DAY_MS / 2, DAY_MS))).toBe(true)
  })
})

describe('ageLabel', () => {
  it('counts hours, then days, then months, then years', () => {
    expect(ageLabel(DAY_MS / 3)).toBe('8 hours')
    expect(ageLabel(DAY_MS)).toBe('1 day')
    expect(ageLabel(12 * DAY_MS)).toBe('12 days')
    expect(ageLabel(45 * DAY_MS)).toBe('45 days')
    expect(ageLabel(182 * DAY_MS)).toBe('6 months')
    expect(ageLabel(365 * DAY_MS)).toBe('1 year')
    expect(ageLabel(730 * DAY_MS)).toBe('2 years')
    expect(ageLabel(1333 * DAY_MS)).toBe('3.6 years')
  })
})

describe('ringsFor', () => {
  it('labels the rings for each fixed window', () => {
    expect(ringsFor('7d', 7 * DAY_MS).map((r) => r.label)).toEqual(['1 day', '3 days', '7 days'])
    expect(ringsFor('30d', 30 * DAY_MS).map((r) => r.label)).toEqual(['7 days', '14 days', '30 days'])
    expect(ringsFor('365d', 365 * DAY_MS).map((r) => r.label)).toEqual(['1 month', '6 months', '1 year'])
  })

  it('splits everything into thirds of the planet’s age', () => {
    expect(ringsFor('all', 90 * DAY_MS).map((r) => r.label)).toEqual(['30 days', '2 months', '3 months'])
  })

  it('never gives two rings the same label, however young or old the planet', () => {
    expect(ringsFor('all', windowMs('all', ago(5 * 60_000), NOW)).map((r) => r.label)).toEqual(['8 hours', '16 hours', '1 day'])
    for (let days = 1; days <= 2000; days++) {
      const labels = ringsFor('all', days * DAY_MS).map((r) => r.label)
      expect(new Set(labels).size, `${days} days: ${labels.join(', ')}`).toBe(3)
    }
  })

  it('ends on the outer ring, each ring no closer than the last', () => {
    for (const window of ['7d', '30d', '365d', 'all'] as const) {
      const radii = ringsFor(window, windowMs(window, ago(500 * DAY_MS), NOW)).map((r) => r.r)
      expect(radii[2]).toBe(MAP.outer)
      expect([...radii].sort((a, b) => a - b)).toEqual(radii)
    }
  })
})

describe('launchAngle', () => {
  it('is the same for the same launch every time', () => {
    expect(launchAngle('01JABC')).toBe(launchAngle('01JABC'))
  })

  it('is a whole number of degrees', () => {
    for (const id of ['a', 'launch-2', '01JABCDEFG']) {
      const angle = launchAngle(id)
      expect(Number.isInteger(angle)).toBe(true)
      expect(angle).toBeGreaterThanOrEqual(0)
      expect(angle).toBeLessThan(360)
    }
  })

  it('spreads launches around the planet', () => {
    const angles = new Set(Array.from({ length: 20 }, (_, i) => launchAngle(`launch-${i}`)))
    expect(angles.size).toBeGreaterThan(10)
  })
})

describe('placeLaunches', () => {
  const w = 7 * DAY_MS

  it('leaves out launches older than the window', () => {
    const placed = placeLaunches([launch('new', ago(DAY_MS)), launch('old', ago(8 * DAY_MS))], w, NOW)
    expect(placed.map((p) => p.launch.id)).toEqual(['new'])
  })

  it('lists the newest first, each with its place', () => {
    const placed = placeLaunches([launch('a', ago(5 * DAY_MS)), launch('b', ago(DAY_MS)), launch('c', ago(3 * DAY_MS))], w, NOW)
    expect(placed.map((p) => p.launch.id)).toEqual(['b', 'c', 'a'])
    expect(placed[0]).toMatchObject({ r: launchRadius(DAY_MS, w), angle: launchAngle('b') })
  })

  it('keeps a launch dated a minute in the future, at the inner edge', () => {
    const placed = placeLaunches([launch('skewed', ago(-60_000))], w, NOW)
    expect(placed).toHaveLength(1)
    expect(placed[0]!.r).toBe(MAP.inner)
  })

  it('leaves out a launch with an unreadable date', () => {
    expect(placeLaunches([launch('bad', 'not a date')], w, NOW)).toEqual([])
  })
})

describe('placeSatellites', () => {
  const planets = (n: number) => Array.from({ length: n }, (_, i) => planet(`p${i}`))

  it('places nobody when nobody orbits', () => {
    expect(placeSatellites([])).toEqual([])
  })

  it('deals satellites onto the three orbits in turn', () => {
    expect(placeSatellites(planets(7)).map((s) => s.orbit)).toEqual([0, 1, 2, 0, 1, 2, 0])
  })

  it('spaces the satellites on one orbit evenly', () => {
    const starts = placeSatellites(planets(7)).filter((s) => s.orbit === 0).map((s) => s.start)
    expect(starts).toHaveLength(3)
    expect((starts[1]! - starts[0]! + 360) % 360).toBeCloseTo(120)
    expect((starts[2]! - starts[1]! + 360) % 360).toBeCloseTo(120)
  })

  it('fits a full map of 24, eight to an orbit', () => {
    const placed = placeSatellites(planets(24))
    for (const orbit of [0, 1, 2]) expect(placed.filter((s) => s.orbit === orbit)).toHaveLength(8)
  })
})

describe('excerpt', () => {
  it('leaves short text alone', () => {
    expect(excerpt('Tides today', 80)).toBe('Tides today')
  })

  it('cuts long text and says so', () => {
    expect(excerpt('x'.repeat(2000), 180)).toBe(`${'x'.repeat(180)}…`)
  })

  it('reads as one line', () => {
    expect(excerpt('one\n\n  two', 80)).toBe('one two')
  })
})

describe('launchedWhen', () => {
  it('says how long ago in words a screen reader can say', () => {
    expect(launchedWhen(ago(10_000), NOW)).toBe('just now')
    expect(launchedWhen(ago(3 * DAY_MS), NOW)).toBe('3d ago')
    expect(launchedWhen(ago(2 * 3_600_000), NOW)).toBe('2h ago')
  })

  it('gives the date once it is older than a week', () => {
    expect(launchedWhen(ago(40 * DAY_MS), NOW)).toMatch(/^on \S/)
  })
})
