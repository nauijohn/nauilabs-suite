import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Galaxy } from '../Galaxy'

describe('Galaxy', () => {
  it('is decoration: a canvas hidden from assistive tech', () => {
    const { container } = render(<Galaxy />)
    expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('stays quiet where a canvas cannot be drawn on', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    expect(() => render(<Galaxy />)).not.toThrow()
  })
})
