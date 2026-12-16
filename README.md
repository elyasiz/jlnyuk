# listmain!

Aplikasi wishlist tempat (Android & iOS), dibuat dengan Expo / React Native sesuai PRD v1.0.
Data disimpan lokal di perangkat (SQLite), tanpa akun dan tanpa server.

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
