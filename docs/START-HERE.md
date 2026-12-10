# RYMUSIX — mulai di sini

## Jalankan web secara lokal

Persyaratan: Node.js 22.9 atau lebih baru.

```bash
npm install
npm start
```

Buka `http://localhost:3000`.

Mode pengembangan dengan restart otomatis:

```bash
npm run dev
```

Jalankan pengujian:

```bash
npm test
```

## Yang tersedia di fondasi ini

- Pencarian lagu, album, artis, dan playlist dari katalog YouTube Music melalui adapter `youtubei.js` di server.
- Pemutaran di halaman RYMUSIX memakai YouTube IFrame Player resmi yang tetap terlihat.
- Antrean lokal dapat ditambah, dihapus, diurutkan, dan diputar berurutan.
- Suka, riwayat pemutaran (dicatat setelah playback dimulai), dan playlist lokal; tujuan playlist dapat dipilih bila ada beberapa playlist.
- Tema terang/gelap mengikuti preferensi sistem.
- Navigasi 4 atau 5 menu; Beranda selalu pertama dan menu lain bisa diurutkan.
- Shell PWA agar web mudah dipasang ke layar utama.

## Batas integrasi musik

Pencarian lagu, album, artis, dan playlist memakai antarmuka internal YouTube melalui library komunitas, bukan API YouTube Music resmi. Bentuk respons dan akses upstream dapat berubah. Album, artis, dan playlist ditampilkan sebagai hasil katalog; tindakan utamanya mencari lagu terkait di RYMUSIX. Halaman detail penuh dan daftar lagu belum tersedia di dalam aplikasi. Audio tidak diunduh, tidak diproksi, tidak diekstrak, dan tidak disembunyikan dari pemutar YouTube. Karena itu pemutaran RYMUSIX saat ini bukan mesin audio mandiri seperti Koda.

Login Google, penautan sesi YouTube Music, dan sinkronisasi perpustakaan privat belum diimplementasikan. Login Google sendiri tidak otomatis memberi izin untuk memutar musik atau membaca seluruh data privat YouTube Music.

## Deploy

Gunakan hosting yang mendukung Node.js 22. GitHub Pages saja tidak cukup karena endpoint pencarian membutuhkan server. Blueprint Render tersedia di `render.yaml`.

## Android

Web sudah responsif dan PWA-ready, tetapi belum merupakan APK native. Untuk aplikasi Android yang matang, tahap berikutnya memerlukan wrapper Android dan pengujian native untuk media session, notifikasi, audio focus, serta playback latar belakang. Ukuran APK sekitar 20 MB belum dapat dijanjikan sebelum build nyata diukur.


Audit fitur terperinci ada di [FEATURE-AUDIT.md](./FEATURE-AUDIT.md).