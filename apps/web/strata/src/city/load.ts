import type { CityReply, CityRequest, GroundOutlines } from './city.worker';
import type { CityIndex, MeshArrays } from './mesh';

export type LoadedCity = { index: CityIndex; mesh: MeshArrays | null; ground: GroundOutlines; firstYear: number; lastYear: number };

/**
 * Loads the city in a worker. `mesh: false` skips building the 3D mesh, for
 * the flat map. Rejects if the file will not download or is not a city file.
 */
export function loadCity(want: { mesh: boolean }): Promise<LoadedCity> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./city.worker.ts', import.meta.url), { type: 'module' });
    const finish = () => worker.terminate();
    worker.addEventListener('message', (event: MessageEvent<CityReply>) => {
      finish();
      const reply = event.data;
      if (reply.ok) {
        resolve({ index: reply.index, mesh: reply.mesh, ground: reply.ground, firstYear: reply.firstYear, lastYear: reply.lastYear });
      }
      else reject(new Error(reply.message));
    });
    worker.addEventListener('error', (event) => {
      finish();
      reject(new Error(event.message || 'The city could not be prepared'));
    });
    const url = new URL(`${import.meta.env.BASE_URL}city/manhattan.bin`, document.baseURI).href;
    worker.postMessage({ url, mesh: want.mesh } satisfies CityRequest);
  });
}
