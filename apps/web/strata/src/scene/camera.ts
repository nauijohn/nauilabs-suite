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

/** The home view for a window of this shape: further back on a narrow one, so the whole island still fits. */
export function homeFor(aspect: number): CameraView {
  return aspect >= HOME_ASPECT ? HOME : { ...HOME, distance: HOME.distance * (HOME_ASPECT / aspect) };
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
