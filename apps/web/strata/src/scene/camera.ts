/**
 * Where the camera is, in the city's own terms. `target` is the point on the
 * ground it looks at, as metres east and north of the origin. `azimuth` is
 * the compass bearing it looks along (0 north, 90 east) and `polar` how far
 * it tilts from straight down (0) towards the horizon (90), both in degrees.
 */
export type CameraView = { target: [number, number]; distance: number; azimuth: number; polar: number };

/** The view the page opens on: from over the harbour, looking up the island. */
export const HOME: CameraView = { target: [-1500, -2600], distance: 16500, azimuth: 27, polar: 63 };

/** The window shape, width over height, the home view was framed for. Narrower than this and the island would spill off the sides. */
const HOME_ASPECT = 1.5;

/** From this far off a view is framing the island, not a building. */
const FAR = 9000;

/**
 * A view as it should be flown to in a window of this shape (width over
 * height). A far view frames the island, so it stands further back on a narrow
 * window to keep the island from spilling off the sides. A close view frames a
 * building, which fits either way, so it is left alone.
 *
 * Not in full proportion to the narrowing: the far views look along the
 * island, so most of what a narrow window loses at the sides is water.
 */
export function framedFor(view: CameraView, aspect: number): CameraView {
  if (aspect >= HOME_ASPECT || view.distance < FAR) return view;
  return { ...view, distance: view.distance * (HOME_ASPECT / aspect) ** 0.55 };
}

/** The home view for a window of this shape. */
export function homeFor(aspect: number): CameraView {
  return framedFor(HOME, aspect);
}

/** How far the target may wander: the island's own extent, in metres east and north. */
export const BOUNDS = { west: -6600, east: 5400, south: -10800, north: 11000 } as const;

const RADIANS = Math.PI / 180;

/** The camera's place in the scene (x east, y up, z = -north) for a view. */
export function cameraPosition(view: CameraView): [number, number, number] {
  const reach = view.distance * Math.sin(view.polar * RADIANS);
  const east = view.target[0] - Math.sin(view.azimuth * RADIANS) * reach;
  const north = view.target[1] - Math.cos(view.azimuth * RADIANS) * reach;
  return [east, view.distance * Math.cos(view.polar * RADIANS), 0 - north];
}

/** The view a camera has, read back from where it stands (x east, y up, z = -north) and the ground point it looks at. */
export function viewFrom(position: readonly [number, number, number], target: readonly [number, number]): CameraView {
  const east = target[0] - position[0];
  const north = target[1] - (0 - position[2]);
  const reach = Math.hypot(east, north);
  const azimuth = reach < 1e-6 ? 0 : (Math.atan2(east, north) / RADIANS + 360) % 360;
  return {
    target: [target[0], target[1]],
    distance: Math.hypot(reach, position[1]),
    azimuth,
    polar: Math.atan2(reach, position[1]) / RADIANS,
  };
}

/**
 * The view part of the way (`t` from 0 to 1) through a flight from one view to
 * another. The bearing turns the short way round, and the distance changes by
 * proportion, so zooming in feels as even as zooming out.
 */
export function tweenView(from: CameraView, to: CameraView, t: number): CameraView {
  if (t <= 0) return from;
  if (t >= 1) return to;
  const mix = (a: number, b: number) => a + (b - a) * t;
  const turn = ((((to.azimuth - from.azimuth) % 360) + 540) % 360) - 180;
  return {
    target: [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1])],
    distance: from.distance * (to.distance / from.distance) ** t,
    azimuth: from.azimuth + turn * t,
    polar: mix(from.polar, to.polar),
  };
}
