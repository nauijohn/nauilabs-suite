import type { City } from './format';
import { buildIndex, buildMesh, NO_HEIGHT_METRES } from './mesh';

const square = [0, 0, 10, 0, 10, 10, 0, 10];
const city: City = {
  firstYear: 1719,
  lastYear: 2026,
  land: [[[-50, -50, 50, -50, 50, 50, -50, 50]]],
  parks: [[[20, 20, 30, 20, 30, 30]]],
  buildings: [
    { year: 1931, animYear: 1931, height: 20, name: 'Square House', rings: [square] },
    // A courtyard block, wound the other way round, with a hole.
    {
      year: 1910,
      animYear: 1907,
      height: 0,
      name: null,
      rings: [
        [100, 0, 100, 40, 140, 40, 140, 0],
        [110, 10, 130, 10, 130, 30, 110, 30],
      ],
    },
    // Not an outline at all: two points.
    { year: 1850, animYear: 1850, height: 9, name: null, rings: [[200, 200, 210, 200]] },
    // An outline with no area: three points on a line.
    { year: 1851, animYear: 1851, height: 9, name: null, rings: [[300, 0, 310, 0, 320, 0]] },
    { year: 0, animYear: 2026, height: 5, name: null, rings: [[400, 0, 410, 0, 410, 10]] },
  ],
};

const mesh = buildMesh(city);
const vertices = (id: number) => [...mesh.ids].flatMap((value, vertex) => (value === id ? [vertex] : []));
const triangles = (id: number) => {
  const found: number[][] = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const corners = [mesh.indices[i]!, mesh.indices[i + 1]!, mesh.indices[i + 2]!];
    if (mesh.ids[corners[0]!] === id) found.push(corners);
  }
  return found;
};
const at = (vertex: number) => [mesh.positions[vertex * 3]!, mesh.positions[vertex * 3 + 1]!, mesh.positions[vertex * 3 + 2]!];
/** The area a triangle covers seen from above. */
const footprint = ([a, b, c]: number[]) => {
  const [ax, , az] = at(a!);
  const [bx, , bz] = at(b!);
  const [cx, , cz] = at(c!);
  return Math.abs((bx! - ax!) * (cz! - az!) - (cx! - ax!) * (bz! - az!)) / 2;
};
const isRoof = (triangle: number[]) => triangle.every((vertex) => at(vertex)[1]! > 0);

describe('buildMesh', () => {
  it('makes a block of a square: a ground and a roof corner per point, eight wall triangles and two for the roof', () => {
    expect(vertices(0)).toHaveLength(8);
    expect(triangles(0)).toHaveLength(10);
    expect(triangles(0).filter(isRoof)).toHaveLength(2);
    expect(vertices(0).map((vertex) => at(vertex)[1]).sort()).toEqual([0, 0, 0, 0, 20, 20, 20, 20]);
  });

  it('puts east on x, height on y and north on minus z', () => {
    const corners = vertices(0).map(at);
    expect(Math.max(...corners.map(([x]) => x!))).toBe(10);
    expect(Math.min(...corners.map(([, , z]) => z!))).toBe(-10);
    expect(Math.max(...corners.map(([, , z]) => z!))).toBe(0);
  });

  it('leaves a courtyard open: the roof covers the outline minus the hole', () => {
    const roof = triangles(1).filter(isRoof);
    expect(roof.reduce((sum, triangle) => sum + footprint(triangle), 0)).toBeCloseTo(40 * 40 - 20 * 20, 5);
    expect(triangles(1)).toHaveLength(16 + 8);
  });

  it('draws a building with no recorded height one storey tall', () => {
    expect(Math.max(...vertices(1).map((vertex) => at(vertex)[1]!))).toBe(NO_HEIGHT_METRES);
  });

  it('faces every wall and roof outwards, whichever way the outline was wound', () => {
    for (const id of [0, 1, 4]) {
      for (const triangle of triangles(id).filter(isRoof)) {
        const [a, b, c] = triangle.map(at);
        // Up is +y: the roof's normal must point up.
        const normalY = (b![2]! - a![2]!) * (c![0]! - a![0]!) - (b![0]! - a![0]!) * (c![2]! - a![2]!);
        expect(normalY).toBeGreaterThan(0);
      }
    }
    // The square's wall along its south edge (z = 0) must face south (+z).
    const south = triangles(0).filter((triangle) => !isRoof(triangle) && triangle.every((vertex) => at(vertex)[2] === 0));
    expect(south).toHaveLength(2);
    for (const triangle of south) {
      const [a, b, c] = triangle.map(at);
      const normalZ = (b![0]! - a![0]!) * (c![1]! - a![1]!) - (b![1]! - a![1]!) * (c![0]! - a![0]!);
      expect(normalZ).toBeGreaterThan(0);
    }
  });

  it('skips outlines it cannot draw without disturbing the buildings after them', () => {
    expect(vertices(2)).toEqual([]);
    expect(vertices(3)).toEqual([]);
    expect(vertices(4)).toHaveLength(6);
  });

  it('holds no broken numbers and no index past the last vertex', () => {
    expect([...mesh.positions].every(Number.isFinite)).toBe(true);
    expect(Math.max(...mesh.indices)).toBeLessThan(mesh.positions.length / 3);
    expect(mesh.indices.length % 3).toBe(0);
    expect(mesh.years).toHaveLength(mesh.positions.length / 3);
    expect(mesh.eras).toHaveLength(mesh.positions.length / 3);
  });

  it('gives each vertex its building’s animation year and era', () => {
    expect(new Set(vertices(1).map((vertex) => mesh.years[vertex]))).toEqual(new Set([1907]));
    expect(new Set(vertices(1).map((vertex) => mesh.eras[vertex]))).toEqual(new Set([2]));
    expect(new Set(vertices(4).map((vertex) => mesh.eras[vertex]))).toEqual(new Set([7]));
  });

  it('lays the land and the parks flat on the ground', () => {
    expect(mesh.land.indices).toHaveLength(6);
    expect(mesh.parks.indices).toHaveLength(3);
    expect([...mesh.land.positions].filter((_, i) => i % 3 === 1).every((y) => y === 0)).toBe(true);
  });
});

describe('buildIndex', () => {
  const index = buildIndex(city);

  it('keeps the recorded facts of every building, drawable or not', () => {
    expect(index.count).toBe(5);
    expect([...index.years]).toEqual([1931, 1910, 1850, 1851, 0]);
    expect([...index.animYears]).toEqual([1931, 1907, 1850, 1851, 2026]);
    expect([...index.heights]).toEqual([20, 0, 9, 9, 5]);
    expect([...index.eras]).toEqual([3, 2, 1, 1, 7]);
    expect(index.names).toEqual(['Square House', null, null, null, null]);
  });

  it('can hand back any building’s outlines', () => {
    const rings = (id: number) => {
      const found: number[][] = [];
      for (let ring = index.buildingRings[id]!; ring < index.buildingRings[id + 1]!; ring++) {
        found.push([...index.ringCoords.subarray(index.ringOffsets[ring]!, index.ringOffsets[ring + 1]!)]);
      }
      return found;
    };
    expect(rings(0)).toEqual([square]);
    expect(rings(1)).toHaveLength(2);
    expect(rings(4)).toEqual([[400, 0, 410, 0, 410, 10]]);
  });

  it('knows roughly where each building is', () => {
    expect([index.centres[0], index.centres[1]]).toEqual([5, 5]);
  });
});
