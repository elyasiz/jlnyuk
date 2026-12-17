// Panggilan ke fungsi database Supabase (lihat supabase/schema.sql).
// URL dan publishable key memang untuk dipakai di aplikasi (aman dipublikasikan);
// data dijaga oleh fungsi database. Bisa diganti lewat environment variable.
// Jangan pernah menaruh secret / service_role key di sini.
const URL_ = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://glmfvfwdonjozjlplntk.supabase.co').replace(/\/+$/, '');
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? 'sb_publishable_Xw2soasV6F7DFyWIRsWX7w_jp5Xh8lk';

export const sharingAvailable = !!(URL_ && KEY);

export async function rpc<T>(name: string, args: object = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      if (text.includes('GROUP_NOT_FOUND')) throw new Error('No shared list has that code.');
      if (text.includes('GROUP_FULL')) throw new Error('This shared list is full.');
      throw new Error('The server rejected the request.');
    }
    return (text ? JSON.parse(text) : undefined) as T;
  } finally {
    clearTimeout(timer);
  }
}
