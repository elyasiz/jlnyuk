import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

// Yang disimpan di database hanya nama file: path folder aplikasi bisa berubah (iOS).
const folder = () => {
  const dir = new Directory(Paths.document, 'photos');
  dir.create({ intermediates: true, idempotent: true });
  return dir;
};
const newName = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;

export const photoUri = (name: string) => (name ? new File(Paths.document, 'photos', name).uri : '');

export async function pickPhoto(): Promise<string | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.6,
    allowsEditing: true,
    aspect: [4, 3],
  });
  if (result.canceled) return null;
  const name = newName();
  await new File(result.assets[0].uri).copy(new File(folder(), name));
  return name;
}

export async function pickPhotos(limit: number): Promise<string[]> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.5,
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  if (result.canceled) return [];
  const names: string[] = [];
  try {
    for (const asset of result.assets.slice(0, limit)) {
      const name = newName();
      await new File(asset.uri).copy(new File(folder(), name));
      names.push(name);
    }
  } catch (e) {
    names.forEach(deletePhoto);
    throw e;
  }
  return names;
}

export function deletePhoto(name: string) {
  if (!name) return;
  try {
    const file = new File(Paths.document, 'photos', name);
    if (file.exists) file.delete();
  } catch {
    // file yatim tidak berbahaya
  }
}

export async function readPhoto(name: string): Promise<string | null> {
  const file = new File(Paths.document, 'photos', name);
  return file.exists ? file.base64() : null;
}

export async function restorePhoto(base64: string): Promise<string> {
  const name = newName();
  const file = new File(folder(), name);
  file.create();
  await file.write(base64, { encoding: 'base64' });
  return name;
}
