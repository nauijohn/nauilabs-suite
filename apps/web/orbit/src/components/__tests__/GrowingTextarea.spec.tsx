import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { GrowingTextarea } from '../GrowingTextarea'

describe('GrowingTextarea', () => {
  it('cannot be dragged to a new size', () => {
    render(<GrowingTextarea aria-label="Draft" value="" onChange={() => {}} />)
    expect(screen.getByLabelText('Draft').className).toContain('resize-none')
  })

  it('sizes itself from a hidden copy of its text', () => {
    const { container } = render(<GrowingTextarea aria-label="Draft" value={'one\ntwo'} onChange={() => {}} />)
    const copy = container.querySelector('[data-grow-copy]')!
    expect(copy.getAttribute('aria-hidden')).toBe('true')
    // The trailing space keeps a last empty line from collapsing.
    expect(copy.textContent).toBe('one\ntwo ')
  })

  it('still has a line of height when empty, from its placeholder', () => {
    const { container } = render(<GrowingTextarea aria-label="Draft" value="" placeholder="Say it" onChange={() => {}} />)
    expect(container.querySelector('[data-grow-copy]')!.textContent).toBe('Say it ')
  })
})
