import { Component, lazy, type ReactNode, Suspense, useState } from 'react'

import { supportsWebGL } from '#lib/webgl'

import { OrbitScene } from './OrbitScene'

/** The 3D scene and three.js with it, fetched after the page is up. */
const AuthScene3D = lazy(() => import('./AuthScene3D'))

/**
 * The picture behind sign-in and sign-up. It is the Field's 3D scene where
 * the browser can draw it. The flat drawing (OrbitScene) stands in while the
 * 3D code is on its way, and for good without WebGL or if the scene fails.
 */
export function AuthBackdrop({ className }: { className?: string }) {
  // Asked once: the answer doesn't change, and asking makes a canvas.
  const [webgl] = useState(supportsWebGL)
  /** The 3D scene said it can no longer draw. */
  const [lost, setLost] = useState(false)
  const flat = <OrbitScene className={className} />

  if (!webgl || lost) return flat
  return (
    <SceneBoundary fallback={flat}>
      <Suspense fallback={flat}>
        <AuthScene3D className={className} onFail={() => setLost(true)} />
      </Suspense>
    </SceneBoundary>
  )
}

/** Catches a 3D scene that throws (its code won't download, the renderer can't start) and shows the flat drawing instead. */
class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
