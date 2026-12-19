import { type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Points,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

import { orbitPoint, satellitePoint, type Vec3 } from '../../lib/map3d'
import { BRONZE, glowTexture, HALO_SCALE, haloMaterial, labelTexture, surfaceMaterial, WARM_WHITE } from './materials'

/** A body to paint: which colour family, and the seed that makes its surface its own. */
export interface SceneBody {
  readonly tone: number
  readonly seed: number
}

export interface SceneSatellite extends SceneBody {
  readonly key: string
  readonly orbit: 0 | 1 | 2
  /** Where on its orbit it starts, in degrees. */
  readonly start: number
}

export interface SceneLaunch {
  readonly key: string
  readonly point: Vec3
}

export interface SceneRing {
  /** Radius in world units. */
  readonly r: number
  readonly label: string
}

/** Something on the map under the pointer, and where on the page the pointer was. */
export interface Pointed {
  readonly key: string
  readonly x: number
  readonly y: number
  readonly touch: boolean
}

const SATELLITE_RADIUS = 0.3
const LAUNCH_RADIUS = 0.07
/** How long a launch's tail is, in world units. */
const TAIL = 0.9
/** Seconds a launch takes to fly out from the planet when the map opens. */
const FLY_OUT = 1.4
/** A press that travels further than this, in pixels, was a drag and not a click. */
const DRAG = 6
/** The slow turn of a scene nobody can take hold of, in radians a second: the pace the controls turn an untouched map at. */
const TURN = (0.4 * 2 * Math.PI) / 60
const UP = new Vector3(0, 1, 0)

const pointedAt = (key: string, event: ThreeEvent<PointerEvent | MouseEvent>): Pointed => ({
  key,
  x: event.nativeEvent.clientX,
  y: event.nativeEvent.clientY,
  touch: (event.nativeEvent as PointerEvent).pointerType === 'touch',
})

/**
 * Everything inside the 3D map's canvas: the planet, its satellites on their
 * orbits, the launches travelling away, the age rings and the stars. Where
 * things are comes from lib/map and lib/map3d; this draws and moves them.
 *
 * One clock runs the whole scene. It stops while `still` is true, so orbits,
 * spin and the slow turn of the camera all hold together and start together.
 *
 * With `interactive` off it is a picture to look at (the sign-in page): the
 * view turns by itself, and nothing in it can be dragged or pointed at.
 */
export function Scene({
  planet,
  satellites,
  launches,
  rings,
  still,
  reducedMotion,
  interactive = true,
  distance = VIEW_DISTANCE,
  onPoint,
  onLeave,
  onPick,
  onGrab,
}: {
  planet: SceneBody
  satellites: ReadonlyArray<SceneSatellite>
  launches: ReadonlyArray<SceneLaunch>
  rings: ReadonlyArray<SceneRing>
  /** Hold everything where it is. Dragging still turns the view. */
  still: boolean
  reducedMotion: boolean
  /** Whether it can be dragged and pointed at. Off, the callbacks below are never called. */
  interactive?: boolean
  /** How far back the camera starts, on a wide scene. */
  distance?: number
  onPoint?: (pointed: Pointed) => void
  onLeave?: (key: string) => void
  /** A click or tap on a satellite or launch (not the end of a drag). */
  onPick?: (pointed: Pointed) => void
  /** The person took hold of the scene to turn it. */
  onGrab?: () => void
}) {
  const seconds = useRef(0)
  /** How far the launches have flown out: 0 at the planet, 1 in place. */
  const flown = useRef(0)
  const planetRef = useRef<Group>(null)
  const launchesRef = useRef<Group>(null)
  const satelliteRefs = useRef(new Map<string, Group>())

  useFrame((state, delta) => {
    // A tab that was in the background comes back with one huge step; cap it.
    const step = Math.min(delta, 0.1)
    if (!still) seconds.current += step
    const now = seconds.current

    if (!interactive && !still) {
      state.camera.position.applyAxisAngle(UP, step * TURN)
      state.camera.lookAt(0, 0, 0)
    }
    if (planetRef.current) planetRef.current.rotation.y = now * 0.06
    for (const satellite of satellites) {
      const group = satelliteRefs.current.get(satellite.key)
      if (!group) continue
      const [x, y, z] = satellitePoint(satellite.orbit, satellite.start, now)
      group.position.set(x, y, z)
      group.rotation.y = now * 0.25 + satellite.seed * 6
    }
    if (launchesRef.current) {
      // The fly-out waits for the launches to arrive, and is not held by `still`:
      // a cursor resting on the map as it opens must not pin them to the planet.
      if (reducedMotion) flown.current = 1
      else if (launches.length > 0) flown.current = Math.min(1, flown.current + step / FLY_OUT)
      const eased = 1 - (1 - flown.current) ** 3
      launchesRef.current.scale.setScalar(0.15 + 0.85 * eased)
      // While held still the scene draws only when asked; keep asking until they have landed.
      if (flown.current < 1 && launches.length > 0) state.invalidate()
    }
  })

  const glow = useMemo(
    () => new SpriteMaterial({ map: glowTexture(), blending: AdditiveBlending, transparent: true, depthWrite: false }),
    [],
  )
  useEffect(
    () => () => {
      glow.map?.dispose()
      glow.dispose()
    },
    [glow],
  )

  const handlers = (key: string) => ({
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      // Nearest thing wins: nothing behind it is pointed at too.
      event.stopPropagation()
      // A button held down means the scene is being turned, not pointed at. (A tap is handled by onClick.)
      if (event.nativeEvent.buttons === 0) onPoint?.(pointedAt(key, event))
    },
    onPointerOut: () => onLeave?.(key),
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation()
      if (event.delta <= DRAG) onPick?.(pointedAt(key, event))
    },
  })

  return (
    <>
      <Framing distance={distance} />
      {interactive && <Controls turning={!still && !reducedMotion} onGrab={() => onGrab?.()} />}
      <Stars />
      <OrbitPaths />
      <AgeRings rings={rings} />

      <group ref={planetRef}>
        <Body tone={planet.tone} seed={planet.seed} radius={1} detail={96} />
      </group>
      {/* The planet hides what is behind it from the pointer too: only things with handlers block. */}
      {interactive && (
        <Target
          radius={1}
          onPointerOver={(event) => event.stopPropagation()}
          onPointerOut={() => {}}
          onClick={(event) => event.stopPropagation()}
        />
      )}

      {satellites.map((satellite) => (
        <group
          key={satellite.key}
          ref={(group) => {
            if (group) satelliteRefs.current.set(satellite.key, group)
            else satelliteRefs.current.delete(satellite.key)
          }}
          position={satellitePoint(satellite.orbit, satellite.start, 0)}
        >
          <Body tone={satellite.tone} seed={satellite.seed} radius={SATELLITE_RADIUS} detail={32} />
          {interactive && <Target radius={SATELLITE_RADIUS * 1.9} {...handlers(satellite.key)} />}
        </group>
      ))}

      <group ref={launchesRef}>
        <Tails launches={launches} />
        {launches.map((launch) => (
          <group key={launch.key} position={launch.point}>
            <mesh>
              <sphereGeometry args={[LAUNCH_RADIUS, 16, 12]} />
              <meshBasicMaterial color={WARM_WHITE} toneMapped={false} />
            </mesh>
            <sprite material={glow} scale={0.85} />
            {interactive && <Target radius={0.34} {...handlers(launch.key)} />}
          </group>
        ))}
      </group>
    </>
  )
}

/** A planet or satellite: its surface, and the glow of its air. */
function Body({ tone, seed, radius, detail }: SceneBody & { radius: number; detail: number }) {
  const surface = useMemo(() => surfaceMaterial(tone, seed), [tone, seed])
  const halo = useMemo(() => haloMaterial(tone), [tone])
  useEffect(
    () => () => {
      surface.dispose()
      halo.dispose()
    },
    [surface, halo],
  )
  return (
    <>
      <mesh material={surface} scale={radius}>
        <sphereGeometry args={[1, detail, Math.round(detail * 0.75)]} />
      </mesh>
      <mesh material={halo} scale={radius * HALO_SCALE}>
        <sphereGeometry args={[1, detail, Math.round(detail * 0.75)]} />
      </mesh>
    </>
  )
}

/** What the pointer actually hits: an unseen ball larger than the body, so small things are easy to point at. */
function Target({
  radius,
  ...events
}: {
  radius: number
  onPointerOver: (event: ThreeEvent<PointerEvent>) => void
  onPointerOut: () => void
  onClick: (event: ThreeEvent<MouseEvent>) => void
}) {
  return (
    <mesh {...events}>
      <sphereGeometry args={[radius, 12, 8]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

/** Frees what a hand-built object holds on the graphics card when it leaves the scene. */
function useDisposed(object: Group) {
  useEffect(
    () => () => {
      object.traverse((child) => {
        const held = child as { geometry?: { dispose: () => void }; material?: { dispose: () => void; map?: { dispose: () => void } | null } }
        held.geometry?.dispose()
        held.material?.map?.dispose()
        held.material?.dispose()
      })
    },
    [object],
  )
}

const circle = (points: ReadonlyArray<Vec3>, material: LineBasicMaterial) =>
  new LineLoop(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points.flat(), 3)), material)

const SEGMENTS = 128
const around = (point: (angle: number) => Vec3): Vec3[] =>
  Array.from({ length: SEGMENTS }, (_, index) => point((index / SEGMENTS) * 2 * Math.PI))

/** The three paths the satellites ride, barely there. */
function OrbitPaths() {
  const paths = useMemo(() => {
    const group = new Group()
    for (const orbit of [0, 1, 2] as const) {
      const material = new LineBasicMaterial({ color: WARM_WHITE, transparent: true, opacity: 0.09, depthWrite: false })
      group.add(circle(around((angle) => orbitPoint(orbit, angle)), material))
    }
    return group
  }, [])
  useDisposed(paths)
  return <primitive object={paths} />
}

/** The rings that mark ages, flat in the planet's plane, each with its label. */
function AgeRings({ rings }: { rings: ReadonlyArray<SceneRing> }) {
  const drawn = useMemo(() => {
    const group = new Group()
    for (const { r, label } of rings) {
      const material = new LineBasicMaterial({ color: BRONZE, transparent: true, opacity: 0.3, depthWrite: false })
      group.add(circle(around((angle) => [r * Math.cos(angle), 0, r * Math.sin(angle)]), material))

      const { texture, aspect } = labelTexture(label)
      const sprite = new Sprite(new SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
      const height = 0.46
      sprite.scale.set(height * aspect, height, 1)
      // Towards the viewer and to the right, just outside the ring.
      sprite.position.set((r + 0.1) * Math.cos(0.9), 0.22, (r + 0.1) * Math.sin(0.9))
      group.add(sprite)
    }
    return group
  }, [rings])
  useDisposed(drawn)
  return <primitive object={drawn} />
}

/** Every launch's tail in one object: a short line pointing home, bronze at the launch and fading to nothing. */
function Tails({ launches }: { launches: ReadonlyArray<SceneLaunch> }) {
  const tails = useMemo(() => {
    const positions: number[] = []
    const colours: number[] = []
    for (const { point } of launches) {
      const distance = Math.hypot(...point)
      if (distance === 0) continue
      const back = Math.max(0, 1 - TAIL / distance)
      positions.push(...point, point[0] * back, point[1] * back, point[2] * back)
      // Added to what is behind it, so black is "nothing": the tail fades without needing transparency.
      colours.push(BRONZE.r, BRONZE.g, BRONZE.b, 0, 0, 0)
    }
    const geometry = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(positions, 3))
      .setAttribute('color', new Float32BufferAttribute(colours, 3))
    const material = new LineBasicMaterial({ vertexColors: true, blending: AdditiveBlending, transparent: true, depthWrite: false })
    return new Group().add(new LineSegments(geometry, material))
  }, [launches])
  useDisposed(tails)
  return <primitive object={tails} />
}

/** The same numbers every time, so the sky doesn't reshuffle when the scene redraws. */
function sequence(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) | 0
    return (state >>> 0) / 2 ** 32
  }
}

/** Far stars all round, so turning the scene has something to turn against. */
function Stars() {
  const stars = useMemo(() => {
    const next = sequence(7)
    const positions: number[] = []
    for (let index = 0; index < 900; index++) {
      const distance = 70 + next() * 50
      const height = next() * 2 - 1
      const angle = next() * 2 * Math.PI
      const flat = Math.sqrt(1 - height * height)
      positions.push(distance * flat * Math.cos(angle), distance * height, distance * flat * Math.sin(angle))
    }
    const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(positions, 3))
    const material = new PointsMaterial({ color: WARM_WHITE, size: 0.42, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false })
    return new Group().add(new Points(geometry, material))
  }, [])
  useDisposed(stars)
  return <primitive object={stars} />
}

/** How far back the camera starts on a wide map, and the shape (width over height) that distance suits. */
const VIEW_DISTANCE = 18.5
const VIEW_ASPECT = 1.3

/**
 * Stands the camera far enough back that the outer ring fits, whatever shape
 * the map is: a tall, narrow phone needs more distance than a wide window.
 * When the map changes shape it moves by the difference.
 */
function Framing({ distance }: { distance: number }) {
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height))
  /** How much further back this shape needed last time, so a resize moves the camera by the difference. */
  const fitted = useRef<number | null>(null)
  useEffect(() => {
    const fit = Math.max(1, VIEW_ASPECT / aspect)
    camera.position.setLength(fitted.current === null ? distance * fit : (camera.position.length() * fit) / fitted.current)
    fitted.current = fit
    invalidate()
  }, [camera, aspect, distance, invalidate])
  return null
}

/**
 * Drag to turn the scene around the planet. The camera keeps its distance:
 * the wheel belongs to time (FieldMapView), not to zoom. Left alone, and
 * while `turning`, it turns slowly by itself.
 */
function Controls({ turning, onGrab }: { turning: boolean; onGrab: () => void }) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const invalidate = useThree((state) => state.invalidate)
  const controls = useRef<OrbitControls | null>(null)
  const latest = useRef({ turning, onGrab })

  useEffect(() => {
    latest.current = { turning, onGrab }
    if (controls.current) controls.current.autoRotate = turning
  }, [turning, onGrab])

  // Made in an effect, not during render: the controls listen on the canvas from the moment they exist.
  useEffect(() => {
    const made = new OrbitControls(camera, canvas)
    made.enablePan = false
    made.enableDamping = true
    made.dampingFactor = 0.08
    made.enableZoom = false
    made.autoRotateSpeed = 0.4
    made.autoRotate = latest.current.turning
    const grab = () => latest.current.onGrab()
    // While the scene is held still it draws only when asked: a turn asks.
    const moved = () => invalidate()
    made.addEventListener('start', grab)
    made.addEventListener('change', moved)
    controls.current = made

    return () => {
      made.removeEventListener('start', grab)
      made.removeEventListener('change', moved)
      made.dispose()
      controls.current = null
    }
  }, [camera, canvas, invalidate])

  // Given the time passed, so the slow turn is the same speed on a 60 Hz and a 120 Hz screen.
  useFrame((_, delta) => controls.current?.update(delta))
  return null
}
