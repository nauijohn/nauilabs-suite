import { describe, expect, it } from 'vitest'

import { emptyField, emptyMap, nextWiderWindow, parseView, parseZoom, ZOOM_LEVELS } from '../zoom'

describe('Field zoom', () => {
  it('offers four levels, closest first', () => {
    expect(ZOOM_LEVELS.map((l) => l.window)).toEqual(['7d', '30d', '365d', 'all'])
    expect(ZOOM_LEVELS.map((l) => l.label)).toEqual(['7 days', '30 days', '1 year', 'Everything'])
  })

  it('zooms out one level at a time, and stops at everything', () => {
    expect(nextWiderWindow('7d')).toBe('30d')
    expect(nextWiderWindow('365d')).toBe('all')
    expect(nextWiderWindow('all')).toBeNull()
  })

  it('reads the zoom from the URL, defaulting to 7 days', () => {
    expect(parseZoom('30d')).toBe('30d')
    expect(parseZoom('2d')).toBe('7d')
    expect(parseZoom(undefined)).toBe('7d')
  })

  it('says what to do when a window is empty', () => {
    expect(emptyField('7d')).toBe('Nothing launched in the last 7 days. Zoom out to see older launches.')
    expect(emptyField('365d')).toBe('Nothing launched in the last year. Zoom out to see older launches.')
    expect(emptyField('all')).toBe('The Field is quiet. Be the first to launch.')
  })
})

describe('Field view', () => {
  it('is the map only when the URL says map', () => {
    expect(parseView('map')).toBe('map')
    expect(parseView(undefined)).toBe('list')
    expect(parseView('list')).toBe('list')
    expect(parseView('grid')).toBe('list')
    expect(parseView(['map'])).toBe('list')
  })

  it('says what an empty map is missing', () => {
    expect(emptyMap('7d')).toBe('You haven’t launched anything in the last 7 days.')
    expect(emptyMap('365d')).toBe('You haven’t launched anything in the last year.')
    expect(emptyMap('all')).toBe('You haven’t launched anything yet.')
  })
})
