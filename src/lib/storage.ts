import * as SQLite from 'expo-sqlite';
import { deletePlace, migrate, selectPlaces, upsertPlace, type Db } from './sql';
import type { Place } from './types';

let ready: Promise<SQLite.SQLiteDatabase> | null = null;

function open() {
  ready ??= (async () => {
    const db = await SQLite.openDatabaseAsync('jalanyuk.db');
    await migrate(db as unknown as Db);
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
