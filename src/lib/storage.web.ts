// Versi web (dipasang di Home Screen). Memakai IndexedDB agar foto muat.
import type { Place } from './types';

let ready: Promise<IDBDatabase> | null = null;

function open() {
  ready ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open('jalanyuk', 2);
    req.onupgradeneeded = () => {
      const names = req.result.objectStoreNames;
      if (!names.contains('places')) req.result.createObjectStore('places', { keyPath: 'id' });
      if (!names.contains('kv')) req.result.createObjectStore('kv');
    };
    req.onsuccess = () => {
      // tab lama tidak boleh menahan pembaruan database
      req.result.onversionchange = () => req.result.close();
      // minta browser tidak membersihkan data secara otomatis
      navigator.storage?.persist?.().catch(() => {});
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  }).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** Satu transaksi: semua berhasil atau tidak sama sekali. */
async function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T> | void, name = 'places') {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const req = work(tx.objectStore(name));
    tx.oncomplete = () => resolve((req ? req.result : undefined) as T);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

export const loadPlaces = async () =>
  (await run<Place[]>('readonly', (s) => s.getAll())).map((p) => ({ ...p, memories: p.memories ?? [], invite: p.invite ?? null }));
export const savePlaces = (places: Place[]) => run<void>('readwrite', (s) => places.forEach((p) => s.put(p)));
export const savePlace = (p: Place) => savePlaces([p]);
export const removePlace = (id: string) => run<void>('readwrite', (s) => void s.delete(id));
export const getItem = async (key: string) =>
  (await run<string | undefined>('readonly', (s) => s.get(key), 'kv')) ?? null;
export const setItem = (key: string, value: string) => run<void>('readwrite', (s) => void s.put(value, key), 'kv');
