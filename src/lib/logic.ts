import { CATEGORIES, categoryOf } from './categories.ts';
import type { Place, PlaceInput, Priority, Status } from './types.ts';

export type Sort = 'recent' | 'az' | 'priority' | 'planned';
export interface Query {
  text: string;
  status: Status | null;
  category: string | null;
  priority: Priority | null;
  sort: Sort;
}

const RANK: Record<Priority, number> = { High: 0, Medium: 1, Low: 2 };

export function queryPlaces(places: Place[], q: Query): Place[] {
  const text = q.text.trim().toLowerCase();
  const recent = (a: Place, b: Place) => b.created_at.localeCompare(a.created_at);
  const compare: Record<Sort, (a: Place, b: Place) => number> = {
    recent,
    az: (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    priority: (a, b) => RANK[a.priority] - RANK[b.priority] || recent(a, b),
    // tanpa tanggal rencana ditaruh paling bawah
    planned: (a, b) =>
      (a.planned_date || '9999').localeCompare(b.planned_date || '9999') || recent(a, b),
  };
  return places
    .filter(
      (p) =>
        (!q.status || p.status === q.status) &&
        (!q.category || p.category_id === q.category) &&
        (!q.priority || p.priority === q.priority) &&
        (!text ||
          [p.name, p.address, p.city, categoryOf(p.category_id).name].some((v) =>
            v.toLowerCase().includes(text),
          )),
    )
    .sort(compare[q.sort]);
}

export const stats = (places: Place[]) => {
  const visited = places.filter((p) => p.status === 'visited').length;
  return { total: places.length, visited, want: places.length - visited };
};

/** Mengembalikan URL http(s) yang rapi, '' bila kosong, null bila tidak valid. */
export function normalizeUrl(raw: string): string | null {
  let s = raw.trim();
  if (!s) return '';
  if (/\s/.test(s)) return null;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`;
  return /^https?:\/\/([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#].*)?$/i.test(s) ? s : null;
}

/** "150.000" atau "150000" -> 150000. null = kosong, NaN = tidak valid. */
export function parseBudget(raw: string): number | null {
  const s = raw.replace(/rp/i, '').replace(/\s/g, '');
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ''));
  if (/^\d+$/.test(s)) return Number(s);
  return NaN;
}

export type Errors = Partial<Record<'name' | 'category_id' | 'maps_url' | 'budget', string>>;

export function validate(i: PlaceInput): Errors {
  const e: Errors = {};
  if (!i.name.trim()) e.name = 'Place name is required.';
  if (!CATEGORIES.some((c) => c.id === i.category_id)) e.category_id = 'Please choose a category.';
  if (normalizeUrl(i.maps_url) === null) e.maps_url = 'Enter a valid link, e.g. https://maps.app.goo.gl/...';
  if (Number.isNaN(parseBudget(i.budget))) e.budget = 'Use numbers only, zero or more.';
  return e;
}

export const emptyInput = (): PlaceInput => ({
  name: '', category_id: '', address: '', city: '', maps_url: '', notes: '',
  photo_path: '', priority: 'Medium', planned_date: '', budget: '',
});

export const toInput = (p: Place): PlaceInput => ({
  name: p.name, category_id: p.category_id, address: p.address, city: p.city,
  maps_url: p.maps_url, notes: p.notes, photo_path: p.photo_path, priority: p.priority,
  planned_date: p.planned_date,
  budget: p.estimated_budget === null ? '' : String(p.estimated_budget),
});

/** Membuat Place baru, atau versi terbaru dari `old`. Input harus sudah valid. */
export function buildPlace(i: PlaceInput, id: string, now: Date, old?: Place): Place {
  return {
    id,
    name: i.name.trim(),
    category_id: i.category_id,
    address: i.address.trim(),
    city: i.city.trim(),
    maps_url: normalizeUrl(i.maps_url) ?? '',
    notes: i.notes.trim(),
    photo_path: i.photo_path,
    memories: old?.memories ?? [],
    priority: i.priority,
    planned_date: i.planned_date,
    estimated_budget: parseBudget(i.budget),
    status: old?.status ?? 'want',
    visited_date: old?.visited_date ?? '',
    created_at: old?.created_at ?? now.toISOString(),
    updated_at: now.toISOString(),
  };
}

export const toDateString = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const fromDateString = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const formatDate = (s: string) => {
  if (!s) return '';
  const d = s.length > 10 ? new Date(s) : fromDateString(s);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

export const formatRupiah = (n: number) =>
  `Rp ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;

/** Semua foto milik sebuah tempat. */
export const photosOf = (p: Place) => [p.photo_path, ...p.memories].filter(Boolean);

export const setVisited = (p: Place, visited: boolean, now: Date): Place => ({
  ...p,
  status: visited ? 'visited' : 'want',
  visited_date: visited ? toDateString(now) : '',
  updated_at: now.toISOString(),
});

export const MAX_MEMORIES = 100;

export interface Backup {
  app: 'jalanyuk';
  version: 1;
  places: Place[];
  photos: Record<string, string>; // photo_path -> base64
}

/** Merapikan data dari luar (backup atau server). null bila tidak layak. */
export function cleanPlace(p: any): Place | null {
  if (typeof p?.id !== 'string' || !p.id || typeof p.name !== 'string' || !p.name.trim()) return null;
  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const date = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : '');
  return {
    id: p.id,
    name: p.name.trim(),
    category_id: categoryOf(str(p.category_id)).id,
    address: str(p.address),
    city: str(p.city),
    maps_url: normalizeUrl(str(p.maps_url)) ?? '',
    notes: str(p.notes),
    photo_path: str(p.photo_path),
    memories: Array.isArray(p.memories) ? p.memories.filter((m: unknown) => typeof m === 'string' && m) : [],
    priority: p.priority === 'High' || p.priority === 'Low' ? p.priority : 'Medium',
    status: p.status === 'visited' ? 'visited' : 'want',
    planned_date: date(p.planned_date),
    visited_date: date(p.visited_date),
    estimated_budget:
      typeof p.estimated_budget === 'number' && p.estimated_budget >= 0 ? p.estimated_budget : null,
    created_at: str(p.created_at) || new Date().toISOString(),
    updated_at: str(p.updated_at) || new Date().toISOString(),
  };
}

export function parseBackup(text: string): Backup {
  const bad = new Error('This file is not a valid listmain! backup.');
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    throw bad;
  }
  if (data?.app !== 'jalanyuk' || data.version !== 1 || !Array.isArray(data.places)) throw bad;
  const places: Place[] = data.places.map((p: unknown) => {
    const place = cleanPlace(p);
    if (!place) throw bad;
    return place;
  });
  return { app: 'jalanyuk', version: 1, places, photos: data.photos ?? {} };
}
