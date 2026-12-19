import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Galaxy, MAX_SIDE } from '../Galaxy'

describe('Galaxy', () => {
  it('is decoration: a canvas hidden from assistive tech', () => {
    const { container } = render(<Galaxy />)
    expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('stays quiet where a canvas cannot be drawn on', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(() => render(<Galaxy />)).not.toThrow()
  })

  it('keeps its canvas to a sensible size on a very large screen', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    vi.spyOn(HTMLCanvasElement.prototype, 'clientWidth', 'get').mockReturnValue(4000)
    vi.spyOn(HTMLCanvasElement.prototype, 'clientHeight', 'get').mockReturnValue(4000)
    vi.stubGlobal('devicePixelRatio', 2)
    const { container } = render(<Galaxy />)
    expect(container.querySelector('canvas')?.width).toBe(MAX_SIDE)
  })
})
