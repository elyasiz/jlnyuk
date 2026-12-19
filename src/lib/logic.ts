import { CATEGORIES, categoryOf } from './categories.ts';
import type { Answer, Comment, Invite, Place, PlaceInput, Priority, Status } from './types.ts';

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

export type Errors = Partial<Record<'name' | 'category_id' | 'maps_url' | 'budget' | 'invite_from', string>>;

export function validate(i: PlaceInput): Errors {
  const e: Errors = {};
  if (!i.name.trim()) e.name = 'Place name is required.';
  if (!CATEGORIES.some((c) => c.id === i.category_id)) e.category_id = 'Please choose a category.';
  if (normalizeUrl(i.maps_url) === null) e.maps_url = 'Enter a valid link, e.g. https://maps.app.goo.gl/...';
  if (i.invite_on && !i.invite_from.trim()) e.invite_from = 'Isi namamu dulu ya.';
  if (Number.isNaN(parseBudget(i.budget))) e.budget = 'Use numbers only, zero or more.';
  return e;
}

export const emptyInput = (): PlaceInput => ({
  name: '', category_id: '', address: '', city: '', maps_url: '', notes: '',
  photo_path: '', priority: 'Medium', planned_date: '', budget: '',
  invite_on: false, invite_message: '', invite_from: '',
});

export const toInput = (p: Place): PlaceInput => ({
  name: p.name, category_id: p.category_id, address: p.address, city: p.city,
  maps_url: p.maps_url, notes: p.notes, photo_path: p.photo_path, priority: p.priority,
  planned_date: p.planned_date,
  budget: p.estimated_budget === null ? '' : String(p.estimated_budget),
  invite_on: !!p.invite, invite_message: p.invite?.message ?? '', invite_from: p.invite?.from ?? '',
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
    invite: i.invite_on
      ? { message: i.invite_message.trim(), from: i.invite_from.trim(), replies: old?.invite?.replies ?? {}, comments: old?.invite?.comments ?? [] }
      : null,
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

export const MAX_COMMENTS = 100;

export function cleanInvite(v: any): Invite | null {
  if (!v || typeof v !== 'object' || typeof v.from !== 'string' || !v.from.trim()) return null;
  const replies: Record<string, Answer> = {};
  for (const [name, a] of Object.entries(v.replies ?? {})) {
    if (a === 'yes' || a === 'later') replies[name.slice(0, 40)] = a;
  }
  const comments: Comment[] = (Array.isArray(v.comments) ? v.comments : [])
    .filter((c: any) => c && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.text === 'string' && c.text.trim())
    .map((c: any) => ({ id: c.id, name: c.name.slice(0, 40), text: c.text.slice(0, 280), at: typeof c.at === 'string' ? c.at : '' }))
    .slice(-MAX_COMMENTS);
  return { message: typeof v.message === 'string' ? v.message : '', from: v.from.trim(), replies, comments };
}

/** Menyimpan jawaban satu orang. Nama dibandingkan tanpa peduli huruf besar/kecil. */
export function reply(p: Place, name: string, answer: Answer, now: Date): Place {
  if (!p.invite) return p;
  const key = name.trim();
  const replies = Object.fromEntries(
    Object.entries(p.invite.replies).filter(([n]) => n.toLowerCase() !== key.toLowerCase()),
  ) as Record<string, Answer>;
  replies[key] = answer;
  return { ...p, invite: { ...p.invite, replies }, updated_at: now.toISOString() };
}

/** Menambah balasan pesan di akhir percakapan. Teks kosong diabaikan. */
export function addComment(p: Place, name: string, text: string, id: string, now: Date): Place {
  const clean = text.trim().slice(0, 140);
  if (!p.invite || !clean || !name.trim()) return p;
  const comments = [...p.invite.comments, { id, name: name.trim(), text: clean, at: now.toISOString() }].slice(-MAX_COMMENTS);
  return { ...p, invite: { ...p.invite, comments }, updated_at: now.toISOString() };
}

export const myAnswer = (p: Place, name: string): Answer | undefined =>
  Object.entries(p.invite?.replies ?? {}).find(([n]) => n.toLowerCase() === name.trim().toLowerCase())?.[1];

/** Ajakan dari orang lain yang belum kamu jawab. */
export const pendingInvites = (places: Place[], name: string) =>
  places.filter(
    (p) => p.invite && p.status === 'want' && p.invite.from.toLowerCase() !== name.trim().toLowerCase() && !myAnswer(p, name),
  );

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
    invite: cleanInvite(p.invite),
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
