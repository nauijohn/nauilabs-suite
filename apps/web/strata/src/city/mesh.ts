import earcut from 'earcut';

import type { City, Ring } from './format';
import { eraOf } from './years';

/** How tall a building is drawn when the city records no height: one storey. */
export const NO_HEIGHT_METRES = 3.5;
/** An outline covering less than this, in square metres, is not drawn. */
const MIN_AREA = 0.01;

/**
 * The recorded facts of every building, one entry each. A building's id is
 * its position here and in the packed file, whether or not it could be drawn.
 */
export type CityIndex = {
  count: number;
  /** Recorded year; 0 when the city records none. */
  years: Uint16Array;
  /** The year it rises in the animation. */
  animYears: Uint16Array;
  /** Recorded roof height in metres; 0 when the city records none. */
  heights: Float32Array;
  eras: Uint8Array;
  names: Array<string | null>;
  /** Building id → its first ring; one extra entry marks the end. */
  buildingRings: Uint32Array;
  /** Ring → where its points start in `ringCoords`; one extra entry marks the end. */
  ringOffsets: Uint32Array;
  /** Every outline point, as x (east) and y (north) in metres. */
  ringCoords: Float32Array;
  /** The middle of each building's outer ring, as x, y. */
  centres: Float32Array;
};

/** One triangle soup for the ground: flat, at height 0. */
export type GroundArrays = { positions: Float32Array; indices: Uint32Array };

/**
 * The whole island as one mesh. Positions are x east, y up, z = -north, in
 * metres. Each outline point has a ground vertex and a roof vertex, shared by
 * the walls and the roof; there are no normals, because the shader works out
 * flat ones for itself. `years`, `eras` and `ids` repeat a building's
 * animation year, era and id on each of its vertices.
 */
export type MeshArrays = {
  positions: Float32Array;
  years: Uint16Array;
  eras: Uint8Array;
  ids: Float32Array;
  indices: Uint32Array;
  land: GroundArrays;
  parks: GroundArrays;
};

/** Twice the area inside a ring: positive when it runs anticlockwise seen from above (east right, north up). */
function signedArea2(ring: Ring): number {
  let sum = 0;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    sum += ring[j]! * ring[i + 1]! - ring[i]! * ring[j + 1]!;
  }
  return sum;
}

/** The ring's points in the opposite order. */
function reversed(ring: Ring): Ring {
  const out: Ring = [];
  for (let i = ring.length - 2; i >= 0; i -= 2) out.push(ring[i]!, ring[i + 1]!);
  return out;
}

/**
 * The rings of one polygon ready to build from: the outer ring anticlockwise,
 * holes clockwise, so every wall built along them faces away from the solid.
 * Null when the outer ring is not an outline (too few points, or no area);
 * holes like that are dropped.
 */
function drawable(rings: Ring[]): Ring[] | null {
  const usable = (ring: Ring) => ring.length >= 6 && Math.abs(signedArea2(ring)) / 2 >= MIN_AREA;
  const outer = rings[0];
  if (!outer || !usable(outer)) return null;
  const out = [signedArea2(outer) > 0 ? outer : reversed(outer)];
  for (const hole of rings.slice(1)) if (usable(hole)) out.push(signedArea2(hole) < 0 ? hole : reversed(hole));
  return out;
}

/** Triangles filling a polygon, as indices into its points counted across all its rings in order. Each faces up. */
function fill(rings: Ring[]): number[] {
  const flat = rings.flat();
  const holes: number[] = [];
  let points = 0;
  for (const ring of rings.slice(0, -1)) holes.push((points += ring.length / 2));
  const triangles = earcut(flat, holes, 2);
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i]! * 2;
    const b = triangles[i + 1]! * 2;
    const c = triangles[i + 2]! * 2;
    const turn = (flat[b]! - flat[a]!) * (flat[c + 1]! - flat[a + 1]!) - (flat[c]! - flat[a]!) * (flat[b + 1]! - flat[a + 1]!);
    // Anticlockwise from above is what faces up once north becomes -z.
    if (turn < 0) [triangles[i + 1], triangles[i + 2]] = [triangles[i + 2]!, triangles[i + 1]!];
  }
  return triangles;
}

function buildGround(polygons: Ring[][]): GroundArrays {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const polygon of polygons) {
    const rings = drawable(polygon);
    if (!rings) continue;
    const base = positions.length / 3;
    for (const ring of rings) for (let i = 0; i < ring.length; i += 2) positions.push(ring[i]!, 0, 0 - ring[i + 1]!);
    for (const corner of fill(rings)) indices.push(base + corner);
  }
  return { positions: Float32Array.from(positions), indices: Uint32Array.from(indices) };
}

export function buildMesh(city: City): MeshArrays {
  const shapes = city.buildings.map((building) => drawable(building.rings));
  let points = 0;
  let holes = 0;
  for (const rings of shapes) {
    if (!rings) continue;
    holes += rings.length - 1;
    for (const ring of rings) points += ring.length / 2;
  }
  const vertexCount = points * 2;
  const positions = new Float32Array(vertexCount * 3);
  const years = new Uint16Array(vertexCount);
  const eras = new Uint8Array(vertexCount);
  const ids = new Float32Array(vertexCount);
  // Two wall triangles per point, and at most one roof triangle per point plus two per hole.
  const indices = new Uint32Array(points * 6 + (points + holes * 2) * 3);
  let vertex = 0;
  let index = 0;

  shapes.forEach((rings, id) => {
    if (!rings) return;
    const building = city.buildings[id]!;
    const height = building.height > 0 ? building.height : NO_HEIGHT_METRES;
    const era = eraOf(building.year);
    const base = vertex;
    for (const ring of rings) {
      const first = vertex;
      const count = ring.length / 2;
      for (let i = 0; i < count; i++) {
        // Even vertices stand on the ground, odd ones on the roof.
        for (const y of [0, height]) {
          positions[vertex * 3] = ring[i * 2]!;
          positions[vertex * 3 + 1] = y;
          positions[vertex * 3 + 2] = 0 - ring[i * 2 + 1]!;
          years[vertex] = building.animYear;
          eras[vertex] = era;
          ids[vertex] = id;
          vertex++;
        }
        const here = first + i * 2;
        const next = first + ((i + 1) % count) * 2;
        indices[index++] = here;
        indices[index++] = next;
        indices[index++] = next + 1;
        indices[index++] = here;
        indices[index++] = next + 1;
        indices[index++] = here + 1;
      }
    }
    for (const corner of fill(rings)) indices[index++] = base + corner * 2 + 1;
  });

  return {
    positions,
    years,
    eras,
    ids,
    indices: indices.slice(0, index),
    land: buildGround(city.land),
    parks: buildGround(city.parks),
  };
}

export function buildIndex(city: City): CityIndex {
  const count = city.buildings.length;
  const ringCount = city.buildings.reduce((sum, building) => sum + building.rings.length, 0);
  const coordCount = city.buildings.reduce((sum, b) => sum + b.rings.reduce((s, ring) => s + ring.length, 0), 0);
  const index: CityIndex = {
    count,
    years: new Uint16Array(count),
    animYears: new Uint16Array(count),
    heights: new Float32Array(count),
    eras: new Uint8Array(count),
    names: [],
    buildingRings: new Uint32Array(count + 1),
    ringOffsets: new Uint32Array(ringCount + 1),
    ringCoords: new Float32Array(coordCount),
    centres: new Float32Array(count * 2),
  };
  let ring = 0;
  let coord = 0;
  city.buildings.forEach((building, id) => {
    index.years[id] = building.year;
    index.animYears[id] = building.animYear;
    index.heights[id] = building.height;
    index.eras[id] = eraOf(building.year);
    index.names.push(building.name);
    index.buildingRings[id] = ring;
    const outer = building.rings[0] ?? [];
    let x = 0;
    let y = 0;
    for (let i = 0; i < outer.length; i += 2) {
      x += outer[i]!;
      y += outer[i + 1]!;
    }
    index.centres[id * 2] = outer.length > 0 ? x / (outer.length / 2) : 0;
    index.centres[id * 2 + 1] = outer.length > 0 ? y / (outer.length / 2) : 0;
    for (const points of building.rings) {
      index.ringOffsets[ring++] = coord;
      index.ringCoords.set(points, coord);
      coord += points.length;
    }
  });
  index.buildingRings[count] = ring;
  index.ringOffsets[ring] = coord;
  return index;
}
