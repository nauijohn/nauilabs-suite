/**
 * The packed city: land, parks and every building in one small binary file.
 *
 * Coordinates are metres east (x) and north (y) of ORIGIN, stored as tenths
 * of a metre. Each point is the difference from the one before it, written as
 * a zigzag varint, so a typical building corner costs two or three bytes.
 * This file is the only code that knows the byte layout: the packing script
 * writes with it and the app reads with it.
 */

/** Where x = 0, y = 0 sits: roughly the middle of Central Park. */
export const ORIGIN = { lon: -73.97, lat: 40.78 } as const;

/** A closed outline as flat [x0, y0, x1, y1, …], without repeating the first point. */
export type Ring = number[];

export type Building = {
  /** The year the city records. 0 when it records none. */
  year: number;
  /** The year the building rises in the animation (see years.ts). Never shown as a fact. */
  animYear: number;
  /** Roof height in metres. 0 when the city records none. */
  height: number;
  name: string | null;
  /** The outer outline first, then any holes. */
  rings: Ring[];
};

export type City = {
  firstYear: number;
  lastYear: number;
  /** Polygons, each a list of rings (outer first, then holes). */
  land: Ring[][];
  parks: Ring[][];
  buildings: Building[];
};

const MAGIC = [0x53, 0x54, 0x52, 0x41]; // "STRA"
const VERSION = 1;
/** Stored units per metre. */
const UNITS = 10;
const NOT_A_CITY = 'Not a Strata city file';

export function packCity(city: City): Uint8Array {
  const out: number[] = [...MAGIC, VERSION];
  const unsigned = (value: number) => {
    let rest = value;
    while (rest > 127) {
      out.push((rest % 128) | 128);
      rest = Math.floor(rest / 128);
    }
    out.push(rest);
  };
  const signed = (value: number) => unsigned(value < 0 ? -value * 2 - 1 : value * 2);

  // One running position for the whole file: neighbours in the list are neighbours on the ground.
  let lastX = 0;
  let lastY = 0;
  const rings = (list: Ring[]) => {
    unsigned(list.length);
    for (const ring of list) {
      unsigned(ring.length / 2);
      for (let i = 0; i < ring.length; i += 2) {
        const x = Math.round(ring[i]! * UNITS);
        const y = Math.round(ring[i + 1]! * UNITS);
        signed(x - lastX);
        signed(y - lastY);
        lastX = x;
        lastY = y;
      }
    }
  };
  const polygons = (list: Ring[][]) => {
    unsigned(list.length);
    list.forEach(rings);
  };

  unsigned(city.firstYear);
  unsigned(city.lastYear);
  polygons(city.land);
  polygons(city.parks);

  const names = [...new Set(city.buildings.flatMap((building) => (building.name === null ? [] : [building.name])))];
  const nameIndex = new Map(names.map((name, i) => [name, i + 1]));
  const encoder = new TextEncoder();
  unsigned(names.length);
  for (const name of names) {
    const bytes = encoder.encode(name);
    unsigned(bytes.length);
    out.push(...bytes);
  }

  unsigned(city.buildings.length);
  for (const building of city.buildings) {
    unsigned(building.year);
    signed(building.animYear - (building.year || city.lastYear));
    unsigned(Math.round(building.height * UNITS));
    unsigned(building.name === null ? 0 : nameIndex.get(building.name)!);
    rings(building.rings);
  }
  return Uint8Array.from(out);
}

/** Reads a packed city. Throws "Not a Strata city file" for anything else, including a file cut short. */
export function unpackCity(bytes: Uint8Array): City {
  if (bytes.length < 5 || MAGIC.some((byte, i) => bytes[i] !== byte) || bytes[4] !== VERSION) throw new Error(NOT_A_CITY);
  let at = 5;
  const unsigned = () => {
    let value = 0;
    let scale = 1;
    for (;;) {
      if (at >= bytes.length) throw new Error(NOT_A_CITY);
      const byte = bytes[at++]!;
      value += (byte & 127) * scale;
      if (byte < 128) return value;
      scale *= 128;
    }
  };
  const signed = () => {
    const value = unsigned();
    return value % 2 === 1 ? -(value + 1) / 2 : value / 2;
  };
  /** A count that says how many things follow: it can never exceed the bytes that are left. */
  const count = () => {
    const value = unsigned();
    if (value > bytes.length - at) throw new Error(NOT_A_CITY);
    return value;
  };

  let lastX = 0;
  let lastY = 0;
  const rings = (): Ring[] =>
    Array.from({ length: count() }, () => {
      const points = count();
      const ring: Ring = [];
      for (let i = 0; i < points; i++) {
        lastX += signed();
        lastY += signed();
        ring.push(lastX / UNITS, lastY / UNITS);
      }
      return ring;
    });
  const polygons = (): Ring[][] => Array.from({ length: count() }, rings);

  const firstYear = unsigned();
  const lastYear = unsigned();
  const land = polygons();
  const parks = polygons();

  const decoder = new TextDecoder();
  const names = Array.from({ length: count() }, () => {
    const length = count();
    const name = decoder.decode(bytes.subarray(at, at + length));
    at += length;
    return name;
  });

  const buildings = Array.from({ length: count() }, (): Building => {
    const year = unsigned();
    const animYear = (year || lastYear) + signed();
    const height = unsigned() / UNITS;
    const named = unsigned();
    if (named > names.length) throw new Error(NOT_A_CITY);
    return { year, animYear, height, name: named === 0 ? null : names[named - 1]!, rings: rings() };
  });
  return { firstYear, lastYear, land, parks, buildings };
}
