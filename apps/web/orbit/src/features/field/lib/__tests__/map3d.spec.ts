import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

import { PLANET_TONES } from '#lib/author'

import { launchAngle } from '../map'
import { launchElevation, launchPoint, oklch, ORBITS_3D, satellitePoint, seedOf, TONE_HUES, WORLD } from '../map3d'

const length = ([x, y, z]: readonly [number, number, number]) => Math.hypot(x, y, z)

describe('satellitePoint', () => {
  it('keeps a satellite at its orbit’s distance from the planet, whenever you look', () => {
    for (const orbit of [0, 1, 2] as const) {
      for (const seconds of [0, 7.5, 31, 400]) {
        expect(length(satellitePoint(orbit, 20, seconds))).toBeCloseTo(ORBITS_3D[orbit].r)
      }
    }
  })

  it('brings a satellite back to where it started after one period', () => {
    for (const orbit of [0, 1, 2] as const) {
      const start = satellitePoint(orbit, 80, 0)
      const lap = satellitePoint(orbit, 80, ORBITS_3D[orbit].period)
      lap.forEach((value, axis) => expect(value).toBeCloseTo(start[axis]!))
    }
  })

  it('moves over time', () => {
    expect(satellitePoint(0, 0, 0)).not.toEqual(satellitePoint(0, 0, 3))
  })

  it('sends the middle orbit round the other way', () => {
    expect(Math.sign(ORBITS_3D[1].direction)).toBe(-Math.sign(ORBITS_3D[0].direction))
    expect(Math.sign(ORBITS_3D[2].direction)).toBe(Math.sign(ORBITS_3D[0].direction))
  })

  it('tilts the orbits, so they are not one flat disc', () => {
    const heights = ([0, 1, 2] as const).map((orbit) => Math.abs(satellitePoint(orbit, 90, 0)[1]))
    expect(heights.every((height) => height > 0.05)).toBe(true)
  })
})

describe('launchPoint', () => {
  it('puts a launch at its distance, in world units', () => {
    expect(length(launchPoint('abc', 120))).toBeCloseTo(120 * WORLD)
  })

  it('never moves a launch between visits', () => {
    expect(launchPoint('abc', 120)).toEqual(launchPoint('abc', 120))
  })

  it('leaves in the same compass direction as on the flat map', () => {
    const [x, , z] = launchPoint('abc', 120)
    const degrees = ((Math.atan2(z, x) * 180) / Math.PI + 360) % 360
    expect(degrees).toBeCloseTo(launchAngle('abc'), 3)
  })

  it('lifts launches a little off the plane, never far', () => {
    const elevations = ['a', 'b', 'c', 'launch-1', 'launch-2', 'zzz'].map(launchElevation)
    expect(elevations.every((degrees) => Math.abs(degrees) <= 20)).toBe(true)
    expect(new Set(elevations).size).toBeGreaterThan(1)
  })
})

describe('seedOf', () => {
  it('gives each handle its own number from 0 up to 1, the same every time', () => {
    expect(seedOf('imani')).toBe(seedOf('imani'))
    expect(seedOf('imani')).not.toBe(seedOf('ana'))
    for (const handle of ['imani', 'ana', 'b', '']) {
      expect(seedOf(handle)).toBeGreaterThanOrEqual(0)
      expect(seedOf(handle)).toBeLessThan(1)
    }
  })
})

describe('oklch', () => {
  const rounded = (colour: readonly number[]) => colour.map((value) => Math.round(value * 100) / 100)

  it('turns the stylesheet’s colour notation into light the shader can use (linear red, green, blue)', () => {
    expect(rounded(oklch(1, 0, 0))).toEqual([1, 1, 1])
    expect(rounded(oklch(0, 0, 0))).toEqual([0, 0, 0])
    // The primaries, from the OKLab reference: pure red and pure blue.
    expect(rounded(oklch(0.628, 0.2577, 29.23))).toEqual([1, 0, 0])
    expect(rounded(oklch(0.452, 0.3132, 264.05))).toEqual([0, 0, 1])
  })

  it('gives bronze its own warm colour, not the yellow-green that HSL makes of the same hue number', () => {
    const [red, green, blue] = oklch(0.7, 0.065, 72)
    expect(red).toBeGreaterThan(green)
    expect(green).toBeGreaterThan(blue)
  })

  it('never goes below zero, which a screen cannot show', () => {
    for (const hue of TONE_HUES) expect(Math.min(...oklch(0.2, 0.2, hue))).toBeGreaterThanOrEqual(0)
  })
})

describe('TONE_HUES', () => {
  it('repeats the planet hues in styles.css, one per tone, in both themes', () => {
    const css = readFileSync(resolve(import.meta.dirname, '../../../../styles.css'), 'utf8')
    const hues = [...css.matchAll(/--planet-(\d): oklch\([\d.]+ [\d.]+ ([\d.]+)\)/g)]
    expect(TONE_HUES).toHaveLength(PLANET_TONES)
    // Light and dark each declare all of them.
    expect(hues).toHaveLength(PLANET_TONES * 2)
    for (const [, tone, hue] of hues) expect(TONE_HUES[Number(tone)]).toBe(Number(hue))
  })
})
