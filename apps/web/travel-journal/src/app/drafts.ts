import { sampleTrips, type Trip } from './journal';

let connection: Promise<IDBDatabase> | undefined;
const storeName = 'trips';

function openDrafts() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('fieldnotes-drafts', 1);
      request.onupgradeneeded = () => {
        const store = request.result.createObjectStore(storeName, {
          keyPath: 'id',
        });
        for (const trip of sampleTrips) store.put(trip);
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => {
          database.close();
          connection = undefined;
        };
        resolve(database);
      };
      request.onerror = () => reject(request.error);
    }).catch((error: unknown) => {
      connection = undefined;
      throw error;
    });
  }
  return connection;
}

export async function loadTrips() {
  const database = await openDrafts();
  return new Promise<Trip[]>((resolve, reject) => {
    const request = database
      .transaction(storeName)
      .objectStore(storeName)
      .getAll();
    request.onsuccess = () =>
      resolve(
        (request.result as Trip[]).sort((a, b) => b.updatedAt - a.updatedAt),
      );
    request.onerror = () => reject(request.error);
  });
}

export async function loadTrip(id: string) {
  const database = await openDrafts();
  return new Promise<Trip | undefined>((resolve, reject) => {
    const request = database
      .transaction(storeName)
      .objectStore(storeName)
      .get(id);
    request.onsuccess = () => resolve(request.result as Trip | undefined);
    request.onerror = () => reject(request.error);
  });
}

export async function saveTrip(trip: Trip) {
  const database = await openDrafts();
  return new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore(storeName).put({ ...trip, updatedAt: Date.now() });
  });
}
