import { describe, expect, it } from 'vitest'

import { galaxyStars, project } from '../galaxy'

describe('galaxyStars', () => {
  it('is the same galaxy every time, and another one for another seed', () => {
    expect(galaxyStars(500)).toEqual(galaxyStars(500))
    expect(galaxyStars(500, 2)).not.toEqual(galaxyStars(500))
  })

  it('keeps every star inside a thin disc, and visible', () => {
    for (const star of galaxyStars(2000)) {
      expect(Math.hypot(star.x, star.z)).toBeLessThanOrEqual(1)
      expect(Math.abs(star.y)).toBeLessThanOrEqual(0.2)
      expect(star.alpha).toBeGreaterThan(0)
      expect(star.alpha).toBeLessThanOrEqual(1)
      expect(star.size).toBeGreaterThan(0)
    }
  })

  it('is densest towards the middle', () => {
    const stars = galaxyStars(2000)
    const inner = stars.filter((star) => Math.hypot(star.x, star.z) < 0.5)
    expect(inner.length).toBeGreaterThan(stars.length / 2)
  })
})

describe('project', () => {
  const star = (x: number, y: number, z: number) => ({ x, y, z, size: 1, alpha: 1, warm: true })

  it('draws what is further away smaller', () => {
    const view = { tilt: 0, roll: 0, distance: 3 }
    expect(project(star(0, 0, 0.5), view).scale).toBeLessThan(project(star(0, 0, -0.5), view).scale)
  })

  it('tilts the disc towards the eye', () => {
    // Face on (a quarter turn), the far edge of the disc stands straight above the centre.
    const point = project(star(0, 0, 1), { tilt: Math.PI / 2, roll: 0, distance: 3 })
    expect(point.x).toBeCloseTo(0)
    expect(Math.abs(point.y)).toBeCloseTo(1)
  })

  it('rolls the picture about the line of sight', () => {
    const point = project(star(1, 0, 0), { tilt: 0, roll: Math.PI / 2, distance: 3 })
    expect(point.x).toBeCloseTo(0)
    expect(Math.abs(point.y)).toBeCloseTo(1)
  })
})
