import type { FieldWindow } from '#services/launches.service'

/**
 * How far back the Field looks. Orbit has no endless scroll: to see older
 * launches you zoom out, one level at a time.
 */
export const ZOOM_LEVELS: ReadonlyArray<{ readonly window: FieldWindow; readonly label: string; readonly span: string }> = [
  { window: '7d', label: '7 days', span: 'the last 7 days' },
  { window: '30d', label: '30 days', span: 'the last 30 days' },
  { window: '365d', label: '1 year', span: 'the last year' },
  { window: 'all', label: 'Everything', span: 'all time' },
]

export const DEFAULT_ZOOM: FieldWindow = '7d'

/** The next level out, or null when already showing everything. */
export function nextWiderWindow(window: FieldWindow): FieldWindow | null {
  const index = ZOOM_LEVELS.findIndex((level) => level.window === window)
  return ZOOM_LEVELS[index + 1]?.window ?? null
}

/** The zoom from a URL search param; anything unknown falls back to 7 days. */
export function parseZoom(value: unknown): FieldWindow {
  return ZOOM_LEVELS.find((level) => level.window === value)?.window ?? DEFAULT_ZOOM
}

/** The empty state for a window: zoom out if you can, otherwise launch something. */
export function emptyField(window: FieldWindow): string {
  if (window === 'all') return 'The Field is quiet. Be the first to launch.'
  const span = ZOOM_LEVELS.find((level) => level.window === window)!.span
  return `Nothing launched in ${span}. Zoom out to see older launches.`
}
