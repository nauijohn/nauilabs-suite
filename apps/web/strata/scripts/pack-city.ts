/**
 * Fetches Manhattan from NYC Open Data and packs it for the app.
 *
 *   bun apps/web/strata/scripts/pack-city.ts
 *
 * Writes public/city/manhattan.bin (land, parks, buildings) and
 * src/city/summary.json (counts per year, landmark facts, the fetch date).
 * Both are committed, so building the app needs no network. Run this again
 * to refresh the data, then update the date in ATTRIBUTION.md.
 *
 * Sources (no account needed):
 *   Building Footprints  https://data.cityofnewyork.us/d/5zhs-2jue
 *   Borough Boundaries   https://data.cityofnewyork.us/d/gthc-hcne
 *   Parks Properties     https://data.cityofnewyork.us/d/enfh-gkve
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { type Building, type City, ORIGIN, packCity, type Ring, unpackCity } from '../src/city/format';
import { simplifyRing } from '../src/city/simplify';
import type { Summary } from '../src/city/summary';
import { animationYear } from '../src/city/years';

const API = 'https://data.cityofnewyork.us/resource';
const MANHATTAN = 'bin >= 1000000 and bin < 2000000';
const PAGE = 5000;
/** Feature codes that are drawn: buildings, garages, skybridges. Left out: under construction, placeholders, canopies and the like. */
const DRAWN = new Set([2100, 5110, 2110]);
/** Land and park outlines lose detail finer than this, in metres. Buildings are kept as surveyed. */
const GROUND_TOLERANCE = 2;
const FEET = 0.3048;
/** The buildings the moments point at, by Building Identification Number. */
const LANDMARKS: Record<string, number> = {
  'fraunces-tavern': 1078965,
  'city-hall': 1079147,
  flatiron: 1016278,
  woolworth: 1087167,
  chrysler: 1036156,
  'empire-state': 1015862,
  'one-world-trade': 1088469,
};

// Metres per degree at the origin's latitude (WGS84 series), so the island is not squashed.
const LAT = (ORIGIN.lat * Math.PI) / 180;
const M_PER_LAT = 111132.92 - 559.82 * Math.cos(2 * LAT) + 1.175 * Math.cos(4 * LAT);
const M_PER_LON = 111412.84 * Math.cos(LAT) - 93.5 * Math.cos(3 * LAT);

type Feature = { geometry: { type: string; coordinates: unknown } | null; properties: Record<string, string | null> };

async function get(dataset: string, format: 'json' | 'geojson', query: Record<string, string>): Promise<unknown> {
  const url = `${API}/${dataset}.${format}?${new URLSearchParams(query)}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(120_000) });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return await response.json();
    } catch (error) {
      if (attempt === 3) throw new Error(`${dataset}: ${String(error)}`);
      console.warn(`  retrying ${dataset} (${String(error)})`);
    }
  }
}

/** A GeoJSON ring (closed, lon/lat) as an open ring in metres. Repeated points are dropped. */
function toRing(coordinates: number[][]): Ring {
  const ring: Ring = [];
  for (const [lon, lat] of coordinates.slice(0, -1)) {
    const x = Math.round((lon! - ORIGIN.lon) * M_PER_LON * 10) / 10;
    const y = Math.round((lat! - ORIGIN.lat) * M_PER_LAT * 10) / 10;
    if (ring.length >= 2 && ring.at(-2) === x && ring.at(-1) === y) continue;
    ring.push(x, y);
  }
  if (ring.length >= 4 && ring[0] === ring.at(-2) && ring[1] === ring.at(-1)) ring.length -= 2;
  return ring;
}

/** The polygons of a Polygon or MultiPolygon, each as rings in metres. Rings too small to draw are dropped. */
function toPolygons(geometry: Feature['geometry']): Ring[][] {
  if (!geometry) return [];
  const polygons = (geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates]) as number[][][][];
  return polygons
    .map((polygon) => polygon.map(toRing))
    // Without a drawable outer ring there is no polygon; a hole too small to draw is just dropped.
    .filter((rings) => rings.length > 0 && rings[0]!.length >= 6)
    .map((rings) => rings.filter((ring) => ring.length >= 6));
}

const simplified = (polygons: Ring[][]) =>
  polygons.map((rings) => rings.map((ring) => simplifyRing(ring, GROUND_TOLERANCE)));

console.log('Counting Manhattan’s footprints…');
const [{ n }] = (await get('5zhs-2jue', 'json', { $select: 'count(*) as n', $where: MANHATTAN })) as [{ n: string }];
const expected = Number(n);

const features: Feature[] = [];
for (let offset = 0; offset < expected; offset += PAGE) {
  const page = (await get('5zhs-2jue', 'geojson', {
    $select: 'the_geom,bin,name,construction_year,height_roof,feature_code',
    $where: MANHATTAN,
    $order: 'bin,objectid',
    $limit: String(PAGE),
    $offset: String(offset),
  })) as { features: Feature[] };
  features.push(...page.features);
  console.log(`  ${features.length} of ${expected}`);
}
if (features.length !== expected) throw new Error(`Expected ${expected} footprints, received ${features.length}`);

const years = features.map((f) => Number(f.properties['construction_year'] ?? 0)).filter((year) => year > 0);
const fetched = new Date().toISOString().slice(0, 10);
const bounds = {
  firstYear: years.reduce((a, b) => Math.min(a, b)),
  lastYear: Math.max(years.reduce((a, b) => Math.max(a, b)), Number(fetched.slice(0, 4))),
};

const buildings: Building[] = [];
const landmarks: Summary['landmarks'] = {};
const skipped = new Map<string, number>();
for (const feature of features) {
  const p = feature.properties;
  const code = Number(p['feature_code']);
  if (!DRAWN.has(code)) {
    skipped.set(String(code), (skipped.get(String(code)) ?? 0) + 1);
    continue;
  }
  const bin = Number(p['bin']);
  const year = Number(p['construction_year'] ?? 0);
  const height = Math.round(Number(p['height_roof'] ?? 0) * FEET * 10) / 10;
  const name = p['name']?.trim() || null;
  const animYear = animationYear({ year, named: name !== null, bin }, bounds);
  // A footprint in several pieces becomes several buildings with the same facts.
  for (const rings of toPolygons(feature.geometry)) {
    buildings.push({ year, animYear, height, name, rings });
    const key = Object.keys(LANDMARKS).find((id) => LANDMARKS[id] === bin);
    if (key && !landmarks[key]) {
      const outer = rings[0]!;
      let x = 0;
      let y = 0;
      for (let i = 0; i < outer.length; i += 2) {
        x += outer[i]!;
        y += outer[i + 1]!;
      }
      const points = outer.length / 2;
      landmarks[key] = { name: name ?? key, year, height, x: Math.round(x / points), y: Math.round(y / points) };
    }
  }
}
for (const id of Object.keys(LANDMARKS)) if (!landmarks[id]) throw new Error(`Landmark ${id} is not in the data`);

console.log('Fetching the land outline and parks…');
const land = (await get('gthc-hcne', 'geojson', { $where: "boroname='Manhattan'" })) as { features: Feature[] };
const parks = (await get('enfh-gkve', 'geojson', {
  $select: 'multipolygon',
  $where: "borough='M'",
  $limit: '5000',
})) as { features: Feature[] };

const city: City = {
  ...bounds,
  land: simplified(land.features.flatMap((f) => toPolygons(f.geometry))),
  parks: simplified(parks.features.flatMap((f) => toPolygons(f.geometry))),
  buildings,
};
if (city.land.length === 0 || city.parks.length === 0) throw new Error('The land outline or the parks came back empty');

const perYear: Record<string, number> = {};
for (const building of buildings) if (building.year > 0) perYear[building.year] = (perYear[building.year] ?? 0) + 1;
const summary: Summary = {
  fetched,
  ...bounds,
  total: buildings.length,
  noYear: buildings.filter((b) => b.year === 0).length,
  noHeight: buildings.filter((b) => b.height === 0).length,
  perYear,
  landmarks,
};

const packed = packCity(city);
// Read it back before writing: a file the app cannot open should never be committed.
if (unpackCity(packed).buildings.length !== buildings.length) throw new Error('The packed file does not read back');

const root = join(import.meta.dirname, '..');
mkdirSync(join(root, 'public/city'), { recursive: true });
writeFileSync(join(root, 'public/city/manhattan.bin'), packed);
writeFileSync(join(root, 'src/city/summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

const points = buildings.reduce((sum, b) => sum + b.rings.reduce((s, ring) => s + ring.length / 2, 0), 0);
console.log(`Packed ${buildings.length} buildings (${points} outline points), ${city.land.length} land and ${city.parks.length} park polygons.`);
console.log(`Left out by feature code: ${JSON.stringify(Object.fromEntries(skipped))}`);
console.log(`manhattan.bin: ${(packed.length / 1e6).toFixed(2)} MB, ${(gzipSync(packed).length / 1e6).toFixed(2)} MB gzipped.`);
console.log(`Years ${bounds.firstYear}–${bounds.lastYear}; ${summary.noYear} with no year, ${summary.noHeight} with no height.`);
