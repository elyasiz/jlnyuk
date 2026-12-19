import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { addComment, buildPlace, MAX_MEMORIES, reply, parseBackup, photosOf, setVisited, type Backup } from './logic';
import { deletePhoto, readPhoto, restorePhoto } from './photos';
import { rpc, sharingAvailable } from './remote';
import { normalizeCode, sharedList } from './shared';
import * as storage from './storage';
import type { Answer, Place, PlaceInput } from './types';

interface Store {
  places: Place[];
  loading: boolean;
  error: string;
  reload(): Promise<void>;
  create(input: PlaceInput): Promise<void>;
  update(id: string, input: PlaceInput): Promise<void>;
  mark(id: string, visited: boolean): Promise<void>;
  setPhoto(id: string, photo_path: string): Promise<void>;
  nickname: string;
  setNickname(name: string): Promise<void>;
  answer(id: string, answer: Answer, name?: string): Promise<void>;
  comment(id: string, text: string, name?: string): Promise<void>;
  addMemories(id: string, paths: string[]): Promise<void>;
  removeMemory(id: string, path: string): Promise<void>;
  remove(id: string): Promise<void>;
  exportBackup(): Promise<string>;
  importBackup(text: string): Promise<number>;
  /** Kode daftar bersama, atau '' untuk daftar pribadi. */
  group: string;
  offline: boolean;
  createGroup(upload: boolean): Promise<void>;
  joinGroup(code: string, upload: boolean): Promise<void>;
  leaveGroup(): Promise<void>;
  personalCount(): Promise<number>;
}

const Context = createContext<Store | null>(null);
const listFor = (code: string) =>
  sharedList(code, { rpc, getItem: storage.getItem, setItem: storage.setItem, readPhoto, restorePhoto });
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [group, setGroup] = useState('');
  const [nickname, setNick] = useState('');
  const [offline, setOffline] = useState(false);
  // hasil muat yang sudah usang (mis. setelah pindah daftar atau menyimpan) diabaikan
  const version = useRef(0);
  const repo = useRef<ReturnType<typeof listFor> | null>(null);

  const reload = useCallback(async () => {
    const mine = ++version.current;
    try {
      const code = sharingAvailable ? ((await storage.getItem('group')) ?? '') : '';
      if (code && repo.current === null) repo.current = listFor(code);
      let next: Place[];
      let failed = false;
      if (repo.current) {
        try {
          next = await repo.current.load();
        } catch {
          next = await repo.current.cached();
          failed = true;
        }
      } else {
        next = await storage.loadPlaces();
      }
      if (mine !== version.current) return;
      setGroup(code);
      setOffline(failed);
      setPlaces(next);
      setError('');
    } catch {
      setError('Could not load your places.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
    storage.getItem('nickname').then((n) => setNick(n ?? '')).catch(() => {});
  }, [reload]);

  // ambil perubahan dari anggota lain
  useEffect(() => {
    if (!group) return;
    const timer = setInterval(reload, 30000);
    const sub = AppState.addEventListener('change', (state) => state === 'active' && reload());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [group, reload]);

  const value = useMemo<Store>(() => {
    const find = (id: string) => {
      const p = places.find((x) => x.id === id);
      if (!p) throw new Error('Place not found');
      return p;
    };
    // ambil versi terbaru dulu, agar foto dari anggota lain tidak tertimpa
    const latest = async (id: string) => {
      if (!repo.current) return find(id);
      const fresh = (await repo.current.load()).find((p) => p.id === id);
      if (!fresh) throw new Error('This place was removed from the shared list.');
      return fresh;
    };
    const saveAll = async (list: Place[]) => {
      if (repo.current) await repo.current.save(list);
      else await storage.savePlaces(list);
      version.current++;
    };
    const switchTo = async (code: string, upload: boolean) => {
      const next = code ? listFor(code) : null;
      if (next) {
        await next.load(); // gagal di sini bila kode salah
        if (upload) await next.save(await storage.loadPlaces());
      }
      await storage.setItem('group', code);
      repo.current = next;
      version.current++;
      setPlaces([]);
      setGroup(code);
      await reload();
    };
    const put = async (p: Place) => {
      await saveAll([p]);
      setPlaces((all) => [...all.filter((x) => x.id !== p.id), p]);
    };
    return {
      places,
      loading,
      error,
      reload,
      async create(input) {
        await put(buildPlace(input, newId(), new Date()));
        if (input.invite_on) {
          const n = input.invite_from.trim().slice(0, 24);
          await storage.setItem('nickname', n);
          setNick(n);
        }
      },
      async update(id, input) {
        const old = await latest(id);
        await put(buildPlace(input, id, new Date(), old));
        if (input.invite_on) await storage.setItem('nickname', input.invite_from.trim().slice(0, 24)).then(() => setNick(input.invite_from.trim().slice(0, 24)));
        if (old.photo_path !== input.photo_path) deletePhoto(old.photo_path);
      },
      async addMemories(id, paths) {
        const old = await latest(id);
        await put({ ...old, memories: [...old.memories, ...paths].slice(0, MAX_MEMORIES), updated_at: new Date().toISOString() });
      },
      async removeMemory(id, path) {
        const old = await latest(id);
        await put({ ...old, memories: old.memories.filter((m) => m !== path), updated_at: new Date().toISOString() });
        deletePhoto(path);
      },
      nickname,
      async setNickname(name) {
        const clean = name.trim().slice(0, 24);
        await storage.setItem('nickname', clean);
        setNick(clean);
      },
      async answer(id, a, name) {
        const who = (name ?? nickname).trim().slice(0, 24);
        if (!who) throw new Error('Isi namamu dulu ya.');
        await put(reply(await latest(id), who, a, new Date()));
      },
      async comment(id, text, name) {
        const who = (name ?? nickname).trim().slice(0, 24);
        if (!who) throw new Error('Isi namamu dulu ya.');
        await put(addComment(await latest(id), who, text, newId(), new Date()));
      },
      async setPhoto(id, photo_path) {
        const old = find(id);
        await put({ ...old, photo_path, updated_at: new Date().toISOString() });
        deletePhoto(old.photo_path);
      },
      mark: (id, visited) => put(setVisited(find(id), visited, new Date())),
      async remove(id) {
        const photos = photosOf(find(id));
        if (repo.current) await repo.current.remove(id);
        else await storage.removePlace(id);
        version.current++;
        setPlaces((all) => all.filter((x) => x.id !== id));
        photos.forEach(deletePhoto);
      },
      async exportBackup() {
        const photos: Backup['photos'] = {};
        for (const p of places) {
          for (const path of photosOf(p)) {
            const data = await readPhoto(path);
            if (data) photos[path] = data;
          }
        }
        const backup: Backup = { app: 'jalanyuk', version: 1, places, photos };
        return JSON.stringify(backup);
      },
      // Tempat dengan id yang sama ditimpa; yang lain tetap ada.
      async importBackup(text) {
        const backup = parseBackup(text);
        const written: string[] = [];
        try {
          const incoming: Place[] = [];
          for (const p of backup.places) {
            const restore = async (key: string) => {
              const data = backup.photos[key];
              if (!data) return '';
              const path = await restorePhoto(data);
              written.push(path);
              return path;
            };
            const memories: string[] = [];
            for (const m of p.memories) memories.push(await restore(m));
            incoming.push({ ...p, photo_path: await restore(p.photo_path), memories: memories.filter(Boolean) });
          }
          await saveAll(incoming);
          const replaced = places.filter((p) => incoming.some((i) => i.id === p.id));
          replaced.flatMap(photosOf).forEach(deletePhoto);
          await reload();
          return incoming.length;
        } catch (e) {
          written.forEach(deletePhoto);
          throw e;
        }
      },
      group,
      offline,
      createGroup: async (upload) => switchTo(await rpc<string>('lm_create_group'), upload),
      async joinGroup(raw, upload) {
        const code = normalizeCode(raw);
        if (!code) throw new Error('The code has 12 characters, like 1A2B-3C4D-5E6F.');
        await switchTo(code, upload);
      },
      leaveGroup: () => switchTo('', false),
      personalCount: async () => (await storage.loadPlaces()).length,
    };
  }, [places, loading, error, reload, group, offline, nickname]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider missing');
  return store;
}
