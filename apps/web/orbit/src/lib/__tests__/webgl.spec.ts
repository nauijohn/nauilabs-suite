import { afterEach, describe, expect, it, vi } from 'vitest'

import { supportsWebGL } from '../webgl'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('supportsWebGL', () => {
  it('says no where the browser has no WebGL at all', () => {
    expect(supportsWebGL()).toBe(false)
  })

  it('says yes when a canvas hands over a WebGL context', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {})
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never)
    expect(supportsWebGL()).toBe(true)
  })

  it('says no when the browser knows WebGL but will not give a context', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {})
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(supportsWebGL()).toBe(false)
  })

  it('says no when asking for a context throws', () => {
    vi.stubGlobal('WebGL2RenderingContext', class {})
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(supportsWebGL()).toBe(false)
  })
})
