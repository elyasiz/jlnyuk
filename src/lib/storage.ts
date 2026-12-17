import * as SQLite from 'expo-sqlite';
import { deletePlace, migrate, selectPlaces, upsertPlace, type Db } from './sql';
import type { Place } from './types';

let ready: Promise<SQLite.SQLiteDatabase> | null = null;

function open() {
  ready ??= (async () => {
    const db = await SQLite.openDatabaseAsync('jalanyuk.db');
    await migrate(db as unknown as Db);
    await db.execAsync('CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    return db;
  })().catch((e) => {
    ready = null; // boleh dicoba lagi
    throw e;
  });
  return ready;
}

export const loadPlaces = async () => selectPlaces((await open()) as unknown as Db);
export const savePlace = async (p: Place) => upsertPlace((await open()) as unknown as Db, p);
export const removePlace = async (id: string) => deletePlace((await open()) as unknown as Db, id);

/** Semua berhasil atau tidak sama sekali. */
export async function savePlaces(places: Place[]) {
  const db = await open();
  await db.withExclusiveTransactionAsync(async (tx) => {
    for (const p of places) await upsertPlace(tx as unknown as Db, p);
  });
}

export async function getItem(key: string) {
  const row = await (await open()).getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', [key]);
  return row?.value ?? null;
}
export async function setItem(key: string, value: string) {
  await (await open()).runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', [key, value]);
}
