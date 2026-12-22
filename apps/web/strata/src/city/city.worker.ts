/// <reference lib="webworker" />
import { unpackCity } from './format';
import { buildIndex, buildMesh, type CityIndex, type MeshArrays } from './mesh';

/** What the page asks for: the packed file's address, and whether it will draw in 3D. */
export type CityRequest = { url: string; mesh: boolean };

export type CityReply =
  | { ok: true; index: CityIndex; mesh: MeshArrays | null; firstYear: number; lastYear: number }
  | { ok: false; message: string };

/**
 * Fetches the packed city, unpacks it and builds the mesh, all off the main
 * thread: about a second of work that would otherwise freeze the page as it
 * opens. The arrays are handed over, not copied.
 */
self.addEventListener('message', (event: MessageEvent<CityRequest>) => {
  void answer(event.data).then(
    ({ reply, transfer }) => self.postMessage(reply, { transfer }),
    (error: unknown) => self.postMessage({ ok: false, message: String(error) } satisfies CityReply),
  );
});

async function answer(request: CityRequest): Promise<{ reply: CityReply; transfer: Transferable[] }> {
  const response = await fetch(request.url);
  if (!response.ok) throw new Error(`The city file answered ${response.status}`);
  const city = unpackCity(new Uint8Array(await response.arrayBuffer()));
  const index = buildIndex(city);
  const mesh = request.mesh ? buildMesh(city) : null;
  const arrays: Array<{ buffer: ArrayBufferLike }> = [
    index.years,
    index.animYears,
    index.heights,
    index.eras,
    index.buildingRings,
    index.ringOffsets,
    index.ringCoords,
    index.centres,
  ];
  if (mesh) {
    arrays.push(mesh.positions, mesh.years, mesh.eras, mesh.ids, mesh.indices);
    arrays.push(mesh.land.positions, mesh.land.indices, mesh.parks.positions, mesh.parks.indices);
  }
  return {
    reply: { ok: true, index, mesh, firstYear: city.firstYear, lastYear: city.lastYear },
    transfer: arrays.map((array) => array.buffer as ArrayBuffer),
  };
}
