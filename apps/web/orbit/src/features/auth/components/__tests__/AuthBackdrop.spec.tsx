import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { supportsWebGL } from '#lib/webgl'

import { AuthBackdrop } from '../AuthBackdrop'

vi.mock('#lib/webgl', () => ({ supportsWebGL: vi.fn<() => boolean>() }))
// Stands in for the real scene, which needs a graphics card.
const scene = vi.hoisted(() => ({ broken: false, lost: false }))
vi.mock('../AuthScene3D', () => ({
  default: ({ onFail }: { onFail: () => void }) => {
    if (scene.broken) throw new Error('could not start')
    // A lost graphics context throws nothing: the scene has to say so itself.
    if (scene.lost) queueMicrotask(onFail)
    return <div data-testid="scene-3d" />
  },
}))

const drawing = () => screen.queryByRole('img', { name: /^A planet labelled You/ })

describe('AuthBackdrop', () => {
  beforeEach(() => {
    scene.broken = false
    scene.lost = false
    vi.mocked(supportsWebGL).mockReturnValue(true)
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('shows the 3D scene where the browser can draw it', async () => {
    render(<AuthBackdrop />)
    expect(await screen.findByTestId('scene-3d')).not.toBeNull()
    expect(drawing()).toBeNull()
  })

  it('shows the flat drawing without WebGL', () => {
    vi.mocked(supportsWebGL).mockReturnValue(false)
    render(<AuthBackdrop />)
    expect(drawing()).not.toBeNull()
    expect(screen.queryByTestId('scene-3d')).toBeNull()
  })

  it('falls back to the flat drawing when the 3D scene cannot start', async () => {
    scene.broken = true
    render(<AuthBackdrop />)
    expect(await screen.findByRole('img', { name: /^A planet labelled You/ })).not.toBeNull()
  })

  it('falls back to the flat drawing when the 3D scene says it can no longer draw', async () => {
    scene.lost = true
    render(<AuthBackdrop />)
    expect(await screen.findByRole('img', { name: /^A planet labelled You/ })).not.toBeNull()
    expect(screen.queryByTestId('scene-3d')).toBeNull()
  })
})
