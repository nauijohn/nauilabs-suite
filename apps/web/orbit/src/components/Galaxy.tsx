import { cn } from '@nauilabs/ui/lib/utils'
import { useEffect, useRef } from 'react'

import { type GalaxyStar, type GalaxyView, galaxyStars, project } from '#lib/galaxy'

/** Seen from above and to one side, leaning the way the mark's orbits lean. */
const VIEW: GalaxyView = { tilt: 0.72, roll: -0.42, distance: 2.6 }
const STAR_COUNT = 16000
/** One star in this many also lights the dust around it: what joins the stars of an arm into a band of light. */
const CLOUD_EVERY = 7
/** The most pixels along the canvas's longer side. */
export const MAX_SIDE = 1600

/** Orbit's warm white and bronze (styles.css: --foreground and --bronze, dark), as canvas colours. */
const WARM = '247 241 233'
const BRONZE = '184 152 114'

/** Made the first time it is painted, and kept: the same galaxy for every page. */
let stars: ReadonlyArray<GalaxyStar> | undefined

/** An oval glow centred on the galaxy, lying in its disc: `stops` are [where from 0 to 1, colour]. */
function glow(context: CanvasRenderingContext2D, radius: number, stops: ReadonlyArray<readonly [number, string]>) {
  context.save()
  context.rotate(-VIEW.roll)
  context.scale(1, Math.sin(VIEW.tilt))
  const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radius)
  for (const [at, colour] of stops) gradient.addColorStop(at, colour)
  context.fillStyle = gradient
  context.beginPath()
  context.arc(0, 0, radius, 0, 2 * Math.PI)
  context.fill()
  context.restore()
}

/** A soft round patch of bronze light, drawn once and stamped wherever an arm's dust glows. */
function cloud(size: number): HTMLCanvasElement {
  const patch = document.createElement('canvas')
  patch.width = size
  patch.height = size
  const context = patch.getContext('2d')
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, `rgb(${BRONZE} / 1)`)
    gradient.addColorStop(0.4, `rgb(${BRONZE} / 0.35)`)
    gradient.addColorStop(1, `rgb(${BRONZE} / 0)`)
    context.fillStyle = gradient
    context.fillRect(0, 0, size, size)
  }
  return patch
}

function paint(canvas: HTMLCanvasElement) {
  // Sharp on dense screens, but only up to a point: the picture is soft by nature, and on a large
  // screen a canvas at full density would hold tens of megabytes for a decoration.
  const longest = Math.max(canvas.clientWidth, canvas.clientHeight)
  const density = Math.min(window.devicePixelRatio || 1, 2, MAX_SIDE / Math.max(1, longest))
  const width = Math.round(canvas.clientWidth * density)
  const height = Math.round(canvas.clientHeight * density)
  if (width === 0 || height === 0) return
  // Setting the size clears the canvas, so every paint starts from nothing.
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return

  stars ??= galaxyStars(STAR_COUNT)
  /** The disc's radius in pixels: the rim reaches the edge of the box. */
  const radius = Math.min(width, height) / 2
  context.translate(width / 2, height / 2)
  // Light adds up: where stars crowd, the picture brightens, as a real one does.
  context.globalCompositeOperation = 'lighter'

  glow(context, radius, [
    [0, `rgb(${BRONZE} / 0.16)`],
    [0.45, `rgb(${BRONZE} / 0.05)`],
    [1, `rgb(${BRONZE} / 0)`],
  ])
  glow(context, radius * 0.3, [
    [0, 'rgb(255 240 214 / 0.7)'],
    [0.2, `rgb(${WARM} / 0.26)`],
    [0.5, `rgb(${BRONZE} / 0.12)`],
    [1, `rgb(${BRONZE} / 0)`],
  ])

  const dust = Math.max(8, Math.round(radius * 0.11))
  const patch = cloud(dust)
  for (const [index, star] of stars.entries()) {
    const point = project(star, VIEW)
    if (index % CLOUD_EVERY === 0) {
      const size = dust * point.scale
      // Less of it in the middle, where the stars alone are already bright.
      context.globalAlpha = 0.04 * star.alpha ** 0.4 * Math.min(1, 0.25 + 2.5 * Math.hypot(star.x, star.z))
      context.drawImage(patch, point.x * radius - size / 2, -point.y * radius - size / 2, size, size)
      context.globalAlpha = 1
    }
    context.fillStyle = `rgb(${star.warm ? WARM : BRONZE} / ${star.alpha.toFixed(3)})`
    context.beginPath()
    // The canvas counts y downwards.
    context.arc(point.x * radius, -point.y * radius, star.size * point.scale * density * 0.62, 0, 2 * Math.PI)
    context.fill()
  }
}

/**
 * A far galaxy, for a corner of the sky. Its stars are placed in space
 * (lib/galaxy) and painted once onto a plain canvas, so it has real depth
 * and costs nothing after that: it never moves, because people read over
 * it. It is painted again only when its box changes size. Decoration only,
 * so it is hidden from assistive tech.
 */
export function Galaxy({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    if (typeof ResizeObserver === 'undefined') return paint(element)
    // The observer reports once as it starts, which is the first paint. While a window is being
    // dragged to a new size it reports constantly: paint once per frame at most, not once per report.
    let waiting = 0
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(waiting)
      waiting = requestAnimationFrame(() => paint(element))
    })
    observer.observe(element)
    return () => {
      cancelAnimationFrame(waiting)
      observer.disconnect()
    }
  }, [])

  return <canvas ref={canvas} aria-hidden="true" className={cn('pointer-events-none', className)} />
}
