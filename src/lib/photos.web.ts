// Versi web: foto diperkecil lalu disimpan sebagai data URI.
import * as ImagePicker from 'expo-image-picker';

export const photoUri = (value: string) => value;

function shrink(uri: string, max = 1280) {
  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = reject;
    img.src = uri;
  });
}

export async function pickPhoto(): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'] });
  return r.canceled ? null : shrink(r.assets[0].uri);
}

export async function pickPhotos(limit: number): Promise<string[]> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true });
  if (r.canceled) return [];
  const out: string[] = [];
  // satu per satu agar memori iPhone tidak penuh
  for (const a of r.assets.slice(0, limit)) out.push(await shrink(a.uri));
  return out;
}

export function deletePhoto(_value: string) {}
export const readPhoto = async (value: string) => value.split(',')[1] ?? null;
export const restorePhoto = async (base64: string) => `data:image/jpeg;base64,${base64}`;
