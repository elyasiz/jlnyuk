import { CATEGORIES } from './categories.ts';
import type { Place } from './types.ts';

/** Potongan API expo-sqlite yang dipakai, supaya SQL bisa dites di Node. */
export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: (string | number | null)[]): Promise<unknown>;
  getAllAsync<T>(sql: string): Promise<T[]>;
}

const COLUMNS = [
  'id', 'name', 'category_id', 'address', 'city', 'maps_url', 'notes', 'photo_path', 'memories', 'invite',
  'priority', 'status', 'planned_date', 'visited_date', 'estimated_budget', 'created_at', 'updated_at',
] as const;

export async function migrate(db: Db) {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, icon TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS places (
      id TEXT PRIMARY KEY, name TEXT NOT NULL,
      category_id TEXT NOT NULL REFERENCES categories(id),
      address TEXT, city TEXT, maps_url TEXT, notes TEXT, photo_path TEXT,
      priority TEXT NOT NULL, status TEXT NOT NULL,
      planned_date TEXT, visited_date TEXT, estimated_budget REAL,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  // database dari versi sebelumnya belum punya kolom ini
  const columns = await db.getAllAsync<{ name: string }>('PRAGMA table_info(places)');
  if (!columns.some((c) => c.name === 'memories')) {
    await db.execAsync("ALTER TABLE places ADD COLUMN memories TEXT NOT NULL DEFAULT '[]'");
  }
  if (!columns.some((c) => c.name === 'invite')) {
    await db.execAsync("ALTER TABLE places ADD COLUMN invite TEXT NOT NULL DEFAULT 'null'");
  }
  for (const c of CATEGORIES) {
    await db.runAsync('INSERT OR IGNORE INTO categories VALUES (?, ?, ?, ?)', [
      c.id, c.name, c.icon, new Date().toISOString(),
    ]);
  }
}

export async function selectPlaces(db: Db): Promise<Place[]> {
  const rows = await db.getAllAsync<Omit<Place, 'memories' | 'invite'> & { memories: string; invite: string }>('SELECT * FROM places');
  return rows.map((r) => ({ ...r, memories: JSON.parse(r.memories || '[]'), invite: JSON.parse(r.invite || 'null') }));
}

export async function upsertPlace(db: Db, p: Place) {
  const updates = COLUMNS.slice(1).map((c) => `${c} = excluded.${c}`).join(', ');
  await db.runAsync(
    `INSERT INTO places (${COLUMNS.join(', ')}) VALUES (${COLUMNS.map(() => '?').join(', ')})
     ON CONFLICT(id) DO UPDATE SET ${updates}`,
    COLUMNS.map((c) => (c === 'memories' ? JSON.stringify(p.memories) : c === 'invite' ? JSON.stringify(p.invite) : p[c])),
  );
}

export async function deletePlace(db: Db, id: string) {
  await db.runAsync('DELETE FROM places WHERE id = ?', [id]);
}
