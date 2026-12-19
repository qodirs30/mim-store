# Mumtaz Store & MIM Cell
Landing page statis, terpisah dari aplikasi kasir. Jalankan `node --test` dan `node build.mjs`, lalu `python -m http.server 8174 --bind 127.0.0.1 --directory dist`.

## Mengganti foto galeri
Taruh foto di `public/gallery/`. Untuk tiap foto, perbarui `src` dan `alt` pada `gallery` di `store.json` (path publik diawali `/gallery/`). Ubah `temporary` menjadi `false` hanya setelah foto itu diganti dengan dokumentasi asli toko terkait. Jalankan `node build.mjs` lagi. Jangan edit `dist` karena akan dibuat ulang.
