# listmain!

Aplikasi wishlist tempat (Android & iOS), dibuat dengan Expo / React Native sesuai PRD v1.0.
Data disimpan lokal di perangkat, tanpa akun. Daftar bersama (opsional) memakai Supabase.

## Menjalankan

Butuh Node.js 22 atau lebih baru.

    npm install
    npx expo start

Pindai QR code dengan aplikasi **Expo Go** di HP (HP dan komputer di Wi-Fi yang sama).
Project ini memakai Expo SDK 58. Bila Expo Go menyatakan versinya tidak cocok, pakai APK (di bawah).

## Memasang di iPhone (gratis, tanpa akun Apple)

1. `npm run build:web` membuat folder `dist/` (atau pakai `listmain-web.zip` yang sudah jadi).
2. Deploy ke Vercel dengan mengimpor repo ini (pengaturannya sudah ada di `vercel.json`), atau unggah `dist/` ke hosting statis HTTPS lain di alamat utama (bukan subfolder).
3. Buka alamatnya di Safari, tekan Share, lalu **Add to Home Screen**.

Data tersimpan di HP (IndexedDB), terpisah untuk tiap alamat web. Lakukan Export backup secara berkala.

## Daftar bersama (Supabase)

1. Buat project di https://supabase.com, lalu jalankan seluruh isi `supabase/schema.sql` di **SQL Editor**.
2. URL dan key project ini sudah tertanam di `src/lib/remote.ts`. Untuk memakai project lain, isi di Vercel > Settings > Environment Variables:
   - `EXPO_PUBLIC_SUPABASE_URL` = Project URL (`https://xxxx.supabase.co`)
   - `EXPO_PUBLIC_SUPABASE_KEY` = publishable key (`sb_publishable_...`). Jangan pakai secret / service_role key.
3. Redeploy. Lalu di aplikasi: Profile > Shared List.

Tanpa kedua variabel itu aplikasi tetap jalan dengan daftar pribadi saja.
Siapa pun yang memegang kode undangan bisa melihat, mengubah, dan menghapus isi daftar.
Bila dua orang mengubah tempat yang sama, simpanan terakhir yang dipakai.
Tempat yang sudah Visited bisa diberi sampai 100 foto kenangan (Memories).

## Membuat APK Android

Butuh akun Expo (ada paket gratis):

    npx eas-cli@latest build -p android --profile preview

Untuk iPhone di luar Expo Go dibutuhkan akun Apple Developer (berbayar).

## Pengecekan

    npm run typecheck
    npm test

## Struktur

- `src/app/` – layar (Home, My Places, Profile, Add, Detail, Edit)
- `src/components/` – kartu, form, komponen UI
- `src/lib/` – database, validasi, filter/sorting, foto, backup
- `tests/` – tes logika dan SQL

File `*.web.*` dipakai versi web (penyimpanannya IndexedDB, bukan SQLite).

## Keputusan yang melengkapi PRD

- Ditambahkan field **City** (dipakai pencarian dan Place Card).
- Setelah Save, kembali ke halaman sebelumnya.
- Filter Priority disertakan.
- Kembali ke Want to Visit akan menghapus tanggal kunjungan.
- Fitur P1 ikut dibuat: foto, Planned Date, budget, sorting, export/import backup.
- Belum dibuat: Custom Category, seluruh P2, analytics, ambil foto dari kamera.

## Perlu diuji di HP asli

SQLite di perangkat, pemilih foto, pemilih tanggal, share/import backup, membuka Google Maps,
serta tampilan keyboard pada form. Ikon dan splash masih bawaan Expo.
