import { readFileSync, writeFileSync } from 'node:fs';
import { ITEMS, type ItemId } from '../src/lib/items.ts';

const models: Record<ItemId, string> = {
  sofa: 'loungeSofa',
  armchair: 'loungeChair',
  bed: 'bedDouble',
  singleBed: 'bedSingle',
  bookcase: 'bookcaseOpen',
  wardrobe: 'bookcaseClosedDoors',
  drawers: 'cabinetBedDrawer',
  tvStand: 'cabinetTelevision',
  desk: 'desk',
  officeChair: 'chairDesk',
  table: 'table',
  chair: 'chair',
  coffeeTable: 'tableCoffee',
  fridge: 'kitchenFridge',
  washer: 'washer',
  tv: 'televisionModern',
  lamp: 'lampRoundFloor',
  plant: 'pottedPlant',
  box: 'cardboardBoxClosed',
};

type Vertex = [number, number, number];
type Shade = 0 | 1 | 2;
type Polygon = { m: string; s: Shade; p: string };
type Face = { m: string; s: Shade; depth: number; vertices: Vertex[] };

function readModel(model: string, extension: 'obj' | 'mtl') {
  return readFileSync(
    new URL(`../art-source/${model}.${extension}`, import.meta.url),
    'utf8',
  )
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/));
}

function readFaces(model: string) {
  const colours = new Map<string, number>();
  let material = '_defaultMat';
  for (const [command, ...args] of readModel(model, 'mtl')) {
    if (command === 'newmtl') material = args[0];
    if (command === 'Kd') {
      const [r, g, b] = args.map(Number);
      colours.set(material, r * 0.2126 + g * 0.7152 + b * 0.0722);
    }
  }

  const vertices: Vertex[] = [];
  const faces: Face[] = [];
  for (const [command, ...args] of readModel(model, 'obj')) {
    if (command === 'v') vertices.push(args.map(Number) as Vertex);
    if (command === 'usemtl') material = args[0];
    if (command !== 'f') continue;

    const points = args.map(
      (index) => vertices[Number(index.split('/')[0]) - 1],
    );
    const [a, b, c] = points;
    const u = b.map((value, axis) => value - a[axis]);
    const v = c.map((value, axis) => value - a[axis]);
    const nx = u[1] * v[2] - u[2] * v[1];
    const ny = u[2] * v[0] - u[0] * v[2];
    const nz = u[0] * v[1] - u[1] * v[0];
    const normal = nz / Math.hypot(nx, ny, nz);
    if (!Number.isFinite(normal) || normal > -0.02) continue;

    const light = -normal * 0.8 + (colours.get(material) ?? 0.5) * 0.2;
    const s = light > 0.8 ? 1 : light > 0.55 ? 2 : 0;
    const depth =
      points.reduce((sum, point) => sum + point[2], 0) / points.length;
    faces.push({ m: material, s, depth, vertices: points });
  }
  return faces.sort((a, b) => b.depth - a.depth);
}

// Join consecutive triangles sharing one reversed edge without changing paint order.
function merge(a: string[], b: string[]): string[] | null {
  if (a.length !== 3 || b.length !== 3) return null;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      if (a[i] !== b[(j + 1) % 3] || a[(i + 1) % 3] !== b[j]) continue;
      const outline = [a[i], b[(j + 2) % 3], a[(i + 1) % 3], a[(i + 2) % 3]];
      if (new Set(outline).size === 4) return outline;
    }
  }
  return null;
}

function project(id: ItemId): Polygon[] {
  const { w, h } = ITEMS[id];
  const faces = readFaces(models[id]);
  const points = faces.flatMap((face) => face.vertices);
  const xs = points.map(([x]) => -x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs);
  const bottom = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const scale = Math.min(w / width, h / (Math.max(...ys) - bottom));
  const inset = (w - width * scale) / 2;
  const polygons: Polygon[] = [];

  for (const { m, s, vertices } of faces) {
    const projected = vertices.map(([x, y]) => [
      Number(((-x - left) * scale + inset).toFixed(2)),
      Number((h - (y - bottom) * scale).toFixed(2)),
    ]);
    const area = projected.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = projected[(i + 1) % projected.length];
      return sum + x * nextY - y * nextX;
    }, 0);
    if (Math.abs(area) < 0.001) continue;

    const points = projected.map((point) => point.join(','));
    const previous = polygons.at(-1);
    const joined =
      previous?.m === m && previous.s === s
        ? merge(previous.p.split(' '), points)
        : null;
    if (previous && joined) previous.p = joined.join(' ');
    else polygons.push({ m, s, p: points.join(' ') });
  }
  return polygons;
}

const art = Object.fromEntries(
  (Object.keys(models) as ItemId[]).map((id) => [id, project(id)]),
);
writeFileSync(
  new URL('../src/art/items.generated.json', import.meta.url),
  JSON.stringify(art) + '\n',
);
