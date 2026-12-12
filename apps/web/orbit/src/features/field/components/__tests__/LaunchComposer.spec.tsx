import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { LaunchComposer } from '../LaunchComposer'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { post: vi.fn<() => Promise<unknown>>(() => new Promise(() => {})) } }))

const you = { name: 'Imani', handle: '@imani', initials: 'IM', tone: 0 }

function renderComposer() {
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <LaunchComposer you={you} />
      <button type="button">elsewhere</button>
    </QueryClientProvider>,
  )
  const island = view.container.querySelector('[data-island]') as HTMLElement
  const box = screen.getByRole('textbox', { name: 'Launch something' })
  return { island, box }
}

describe('LaunchComposer island', () => {
  it('starts as a collapsed pill that asks what is on your mind', () => {
    const { island, box } = renderComposer()
    expect(island.dataset.open).toBe('false')
    expect(box.getAttribute('placeholder')).toBe('What’s on your mind?')
  })

  it('expands when the cursor is over it and collapses when it leaves', () => {
    const { island } = renderComposer()
    fireEvent.pointerEnter(island)
    expect(island.dataset.open).toBe('true')
    fireEvent.pointerLeave(island)
    expect(island.dataset.open).toBe('false')
  })

  it('floats over the feed when only hovered, so the feed does not move', () => {
    const { island } = renderComposer()
    fireEvent.pointerEnter(island)
    expect(island.dataset.engaged).toBe('false')
  })

  it('stays open while focus is inside it, even after the cursor leaves', () => {
    const { island, box } = renderComposer()
    fireEvent.pointerEnter(island)
    fireEvent.focus(box)
    fireEvent.pointerLeave(island)
    expect(island.dataset.open).toBe('true')
    expect(island.dataset.engaged).toBe('true')
  })

  it('collapses when focus leaves it with nothing written', () => {
    const { island, box } = renderComposer()
    fireEvent.focus(box)
    fireEvent.blur(box, { relatedTarget: screen.getByText('elsewhere') })
    expect(island.dataset.open).toBe('false')
  })

  it('stays open when focus moves between its own controls', () => {
    const { island, box } = renderComposer()
    fireEvent.focus(box)
    fireEvent.blur(box, { relatedTarget: screen.getByRole('button', { name: 'Launch' }) })
    expect(island.dataset.open).toBe('true')
  })

  it('never collapses while it holds a draft', () => {
    const { island, box } = renderComposer()
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: 'half a thought' } })
    fireEvent.blur(box, { relatedTarget: screen.getByText('elsewhere') })
    fireEvent.pointerLeave(island)
    expect(island.dataset.open).toBe('true')
    expect(island.dataset.engaged).toBe('true')
  })

  it('stays open while it shows an error and focus is inside', () => {
    const { island, box } = renderComposer()
    fireEvent.focus(box)
    fireEvent.submit(island)
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(island.dataset.open).toBe('true')
  })

  it('keeps an error about a draft you still hold, even after you leave', () => {
    const { island, box } = renderComposer()
    fireEvent.focus(box)
    fireEvent.change(box, { target: { value: 'x'.repeat(300) } })
    fireEvent.submit(island)
    fireEvent.blur(box, { relatedTarget: screen.getByText('elsewhere') })
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(island.dataset.open).toBe('true')
  })

  it('puts "write something first" away when focus leaves with nothing written', () => {
    const { island, box } = renderComposer()
    fireEvent.focus(box)
    fireEvent.submit(island)
    fireEvent.blur(box, { relatedTarget: screen.getByText('elsewhere') })
    expect(screen.queryByRole('alert')).toBeNull()
    expect(island.dataset.open).toBe('false')
  })

  it('puts it away when the cursor leaves, too, if focus never came in', () => {
    const { island } = renderComposer()
    fireEvent.pointerEnter(island)
    fireEvent.submit(island)
    expect(screen.getByRole('alert')).toBeTruthy()
    fireEvent.pointerLeave(island)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(island.dataset.open).toBe('false')
  })

  it('shows where focus is', () => {
    const { box } = renderComposer()
    expect(box.className).toContain('focus-visible:shadow-')
  })

  it('opens when the pill is tapped anywhere, not just on the words', () => {
    const { island, box } = renderComposer()
    expect(island.querySelector('label')!.contains(box)).toBe(true)
  })

  it('has a text box that cannot be dragged to a new size', () => {
    const { box } = renderComposer()
    expect(box.className).toContain('resize-none')
    expect(box.className).not.toContain('resize-y')
  })
})
