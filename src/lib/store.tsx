import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { buildPlace, parseBackup, setVisited, type Backup } from './logic';
import { deletePhoto, readPhoto, restorePhoto } from './photos';
import * as storage from './storage';
import type { Place, PlaceInput } from './types';

interface Store {
  places: Place[];
  loading: boolean;
  error: string;
  reload(): Promise<void>;
  create(input: PlaceInput): Promise<void>;
  update(id: string, input: PlaceInput): Promise<void>;
  mark(id: string, visited: boolean): Promise<void>;
  remove(id: string): Promise<void>;
  exportBackup(): Promise<string>;
  importBackup(text: string): Promise<number>;
}

const Context = createContext<Store | null>(null);
const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setPlaces(await storage.loadPlaces());
      setError('');
    } catch {
      setError('Could not load your places.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const value = useMemo<Store>(() => {
    const find = (id: string) => {
      const p = places.find((x) => x.id === id);
      if (!p) throw new Error('Place not found');
      return p;
    };
    const put = async (p: Place) => {
      await storage.savePlace(p);
      setPlaces((all) => [...all.filter((x) => x.id !== p.id), p]);
    };
    return {
      places,
      loading,
      error,
      reload,
      create: (input) => put(buildPlace(input, newId(), new Date())),
      async update(id, input) {
        const old = find(id);
        await put(buildPlace(input, id, new Date(), old));
        if (old.photo_path !== input.photo_path) deletePhoto(old.photo_path);
      },
      mark: (id, visited) => put(setVisited(find(id), visited, new Date())),
      async remove(id) {
        const { photo_path } = find(id);
        await storage.removePlace(id);
        setPlaces((all) => all.filter((x) => x.id !== id));
        deletePhoto(photo_path);
      },
      async exportBackup() {
        const photos: Backup['photos'] = {};
        for (const p of places) {
          const data = p.photo_path ? await readPhoto(p.photo_path) : null;
          if (data) photos[p.photo_path] = data;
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
            const data = backup.photos[p.photo_path];
            const photo_path = data ? await restorePhoto(data) : '';
            if (photo_path) written.push(photo_path);
            incoming.push({ ...p, photo_path });
          }
          await storage.savePlaces(incoming);
          const replaced = places.filter((p) => incoming.some((i) => i.id === p.id));
          replaced.forEach((p) => deletePhoto(p.photo_path));
          await reload();
          return incoming.length;
        } catch (e) {
          written.forEach(deletePhoto);
          throw e;
        }
      },
    };
  }, [places, loading, error, reload]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useStore() {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider missing');
  return store;
}
