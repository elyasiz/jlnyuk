import * as DocumentPicker from 'expo-document-picker';

export async function shareText(filename: string, content: string) {
  const file = new File([content], filename, { type: 'application/json' });
  // Di iPhone, lembar Share lebih andal daripada unduhan (bisa "Save to Files").
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // dibatalkan pengguna
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export async function pickText(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: '*/*' });
  return r.canceled ? null : (await fetch(r.assets[0].uri)).text();
}
