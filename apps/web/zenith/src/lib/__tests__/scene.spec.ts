import { describe, expect, it } from 'vitest'

import { ridgePath, SCENE, seeded, shelterSpot, starCount, stars, trees } from '../scene'

describe('a drawn stay', () => {
  it('always comes out the same for the same stay, and differently for another', () => {
    expect(stars('ridge-cabin', 1)).toEqual(stars('ridge-cabin', 1))
    expect(stars('ridge-cabin', 1)).not.toEqual(stars('glass-dome', 1))
    expect(ridgePath('ridge-cabin', 'alpine', 0)).toBe(ridgePath('ridge-cabin', 'alpine', 0))
  })

  it('shows more stars under a darker sky', () => {
    expect(starCount(1)).toBeGreaterThan(starCount(3))
    expect(stars('a', 1).length).toBe(starCount(1))
    expect(starCount(9)).toBe(45)
  })

  it('keeps every star in the sky and above the horizon', () => {
    for (const star of stars('ridge-cabin', 1)) {
      expect(star.x).toBeGreaterThanOrEqual(0)
      expect(star.x).toBeLessThanOrEqual(SCENE.width)
      expect(star.y).toBeLessThan(SCENE.horizon)
      expect(star.opacity).toBeLessThanOrEqual(1)
    }
  })

  it('draws a closed skyline across the whole canvas', () => {
    for (const terrain of ['alpine', 'desert', 'forest', 'coast', 'plains'] as const) {
      const path = ridgePath('stay', terrain, 1)
      expect(path.startsWith(`M0 ${SCENE.height}`)).toBe(true)
      expect(path.endsWith(`L${SCENE.width} ${SCENE.height} Z`)).toBe(true)
      expect(path).not.toMatch(/NaN/)
    }
  })

  it('never plants a tree on the shelter', () => {
    const spot = shelterSpot('forest-bothy')
    for (const tree of trees('forest-bothy', 'forest')) expect(Math.abs(tree.x - spot.x)).toBeGreaterThan(34)
    expect(trees('dune', 'desert')).toEqual([])
  })

  it('the generator stays in [0, 1)', () => {
    const random = seeded('x')
    for (let i = 0; i < 200; i++) {
      const value = random()
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })
})
