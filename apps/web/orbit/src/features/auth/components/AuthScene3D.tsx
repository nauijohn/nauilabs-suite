import { cn } from '@nauilabs/ui/lib/utils'
import { Canvas } from '@react-three/fiber'

import { Scene, type SceneLaunch, type SceneRing, type SceneSatellite } from '#features/field/components/map3d/Scene'
import { useReducedMotion } from '#hooks/useReducedMotion'

import { ringsFor } from '../../field/lib/map'
import { launchPoint, WORLD } from '../../field/lib/map3d'

/**
 * Who is in the picture. Nobody real: a planet, five satellites over the
 * three orbits and six launches at different ages, enough to show each idea
 * the page explains. Fixed, so the page looks the same on every visit.
 */
const PLANET = { tone: 0, seed: 0.31 }

const SATELLITES: ReadonlyArray<SceneSatellite> = [
  { key: 'a', orbit: 0, start: 40, tone: 3, seed: 0.72 },
  { key: 'b', orbit: 1, start: 160, tone: 1, seed: 0.18 },
  { key: 'c', orbit: 1, start: 300, tone: 4, seed: 0.64 },
  { key: 'd', orbit: 2, start: 220, tone: 2, seed: 0.41 },
  { key: 'e', orbit: 2, start: 75, tone: 5, seed: 0.87 },
]

/** Each launch's distance from the planet, in the flat map's view units; its id fixes the direction it left in. */
const LAUNCHES: ReadonlyArray<SceneLaunch> = [
  ['first', 58],
  ['second', 84],
  ['third', 100],
  ['fourth', 132],
  ['fifth', 150],
  ['sixth', 170],
].map(([key, r]) => ({ key: key as string, point: launchPoint(key as string, r as number) }))

/** The age rings where the Field draws them, with a week's worth of labels. */
const RING_LABELS = ['1 day', '3 days', '7 days']
const RINGS: ReadonlyArray<SceneRing> = ringsFor(1).map((ring, index) => ({ r: ring.r * WORLD, label: RING_LABELS[index] ?? '' }))

/** Closer than the Field's map stands: here the scene is the page, and may run off its edges. */
const DISTANCE = 15.5

/**
 * How Orbit works, in the Field's own 3D scene: a planet, the satellites
 * circling it and launches travelling away past the age rings. It is only to
 * look at: the pitch and the form sit over it, so it takes no pointer, and
 * the view turns slowly by itself. With reduced motion it holds still.
 *
 * A default export, because the whole file is loaded on demand (AuthBackdrop):
 * three.js is large, and the form must not wait for it.
 */
export default function AuthScene3D({
  onFail,
  className,
}: {
  /** The scene can no longer draw (the graphics context was lost, or a shader would not build). Neither throws. */
  onFail: () => void
  className?: string
}) {
  const reducedMotion = useReducedMotion()

  return (
    <div className={cn('relative', className)}>
      <p className="sr-only">
        A planet at the centre. Satellites, the people who follow you, circle it on tilted orbits. Launches leave the
        planet and drift outward past rings marked 1 day, 3 days and 7 days.
      </p>
      {/* The outer ring runs past the sides of the box: fade it out there, so it never ends in a straight cut. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_14%,black_80%,transparent)] motion-safe:animate-rise"
      >
        <Canvas
          camera={{ position: [0, 5.5, 14.5], fov: 42, near: 0.1, far: 400 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          // Held still, nothing changes from one frame to the next: draw only when something does.
          frameloop={reducedMotion ? 'demand' : 'always'}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', onFail)
            gl.debug.onShaderError = () => onFail()
          }}
        >
          <Scene
            planet={PLANET}
            satellites={SATELLITES}
            launches={LAUNCHES}
            rings={RINGS}
            still={reducedMotion}
            reducedMotion={reducedMotion}
            interactive={false}
            distance={DISTANCE}
          />
        </Canvas>
      </div>
    </div>
  )
}
