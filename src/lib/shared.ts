// Daftar bersama. Server adalah sumber data; HP menyimpan salinan untuk dibaca saat offline.
import { cleanPlace } from './logic.ts';
import type { Place } from './types.ts';

export interface Deps {
  rpc<T>(name: string, args?: object): Promise<T>;
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  readPhoto(path: string): Promise<string | null>;
  restorePhoto(base64: string): Promise<string>;
}

const REMOTE = 'remote:';

export const normalizeCode = (raw: string) => {
  const s = raw.toUpperCase().replace(/[^0-9A-F]/g, '');
  return s.length === 12 ? `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}` : '';
};

export function sharedList(code: string, d: Deps) {
  const cacheKey = `cache:${code}`;
  const mapKey = `photos:${code}`;
  // id foto di server -> foto di HP ini
  let map: Record<string, string> | null = null;
  const photos = async () => (map ??= JSON.parse((await d.getItem(mapKey)) ?? '{}') as Record<string, string>);
  const keep = async (places: Place[]) => d.setItem(cacheKey, JSON.stringify(places));

  async function upload(place: Place): Promise<Place> {
    if (!place.photo_path) return place;
    // foto anggota lain yang belum terunduh: cukup kirim kembali id-nya
    if (place.photo_path.startsWith(REMOTE)) return { ...place, photo_path: place.photo_path.slice(REMOTE.length) };
    const known = await photos();
    let id = Object.keys(known).find((k) => known[k] === place.photo_path);
    const data = await d.readPhoto(place.photo_path);
    if (!data) return { ...place, photo_path: id ?? '' };
    id ??= `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    // aman diulang: server mengabaikan id yang sudah ada
    await d.rpc('lm_put_photo', { p_code: code, p_id: id, p_data: data });
    known[id] = place.photo_path;
    await d.setItem(mapKey, JSON.stringify(known));
    return { ...place, photo_path: id };
  }

  return {
    async cached(): Promise<Place[]> {
      return JSON.parse((await d.getItem(cacheKey)) ?? '[]');
    },
    async load(): Promise<Place[]> {
      const list = await d.rpc<unknown[]>('lm_list', { p_code: code });
      const known = await photos();
      const places: Place[] = [];
      for (const raw of list) {
        const p = cleanPlace(raw);
        if (!p) continue;
        const id = p.photo_path;
        if (id && !known[id]) {
          try {
            const data = await d.rpc<string | null>('lm_get_photo', { p_code: code, p_id: id });
            if (data) {
              known[id] = await d.restorePhoto(data);
              await d.setItem(mapKey, JSON.stringify(known));
            }
          } catch {
            // foto dicoba lagi pada pemuatan berikutnya
          }
        }
        // bila belum terunduh, id dipertahankan agar tidak hilang saat tempat diedit
        places.push({ ...p, photo_path: id ? known[id] ?? REMOTE + id : '' });
      }
      await keep(places);
      return places;
    },
    async save(incoming: Place[]) {
      const out: Place[] = [];
      for (const p of incoming) out.push(await upload(p));
      await d.rpc('lm_save', { p_code: code, p_places: out });
      const ids = new Set(incoming.map((p) => p.id));
      await keep([...(await this.cached()).filter((p) => !ids.has(p.id)), ...incoming]);
    },
    async remove(id: string) {
      await d.rpc('lm_delete', { p_code: code, p_id: id });
      await keep((await this.cached()).filter((p) => p.id !== id));
    },
  };
}
