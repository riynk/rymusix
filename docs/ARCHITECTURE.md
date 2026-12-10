# RYMUSIX — arsitektur

## Prinsip

RYMUSIX adalah proyek mandiri. Koda menjadi bahan studi arsitektur, bukan sumber untuk menyalin kode, UI, atau aset. Koda merupakan aplikasi Android native; sesi WebView dan layanan audionya tidak bisa dipindahkan begitu saja ke web biasa.

## Komponen

```text
Browser / PWA
  public/index.html        struktur dan semantik halaman
  public/css/app.css       desain responsif dan tema sistem
  public/js/app.js         navigasi, pencarian, koleksi, queue, UI
  public/js/storage.js     validasi dan penyimpanan lokal
  public/js/player.js      adapter YouTube IFrame Player API
  public/sw.js             cache app shell, bukan API/audio
Node.js server
  server/index.js          startup server
  server/app.js            HTTP, API, static files, cache, rate limit
  server/catalog.js        adapter katalog YouTube Music
  youtubei.js              komunikasi katalog internal (unofficial)
```

## Provider dan pemutar

Adapter katalog mengembalikan metadata lagu dan video ID sebagai model internal RYMUSIX. Pemutar terpisah menggunakan YouTube IFrame Player API pada halaman yang sama. Pemisahan ini memungkinkan provider katalog diubah tanpa menulis ulang seluruh UI dan pemutar.

RYMUSIX tidak mengembalikan URL stream, tidak mengunduh atau mem-proxy audio, dan tidak menghapus kontrol/branding YouTube. Iklan, pembatasan embed, availability, dan perilaku pemutaran tetap ditentukan YouTube.

## Data dan akun

Queue, likes, history, playlist, dan preferensi navigasi saat ini tersimpan secara lokal dengan versi key dan validasi saat dibaca. Data itu tidak tersinkron ke akun Google atau YouTube Music.

Identitas Google, otorisasi YouTube, sesi YouTube Music, dan hak pemutaran adalah kemampuan berbeda. Jangan menganggap satu OAuth login membuka semuanya. Fondasi ini tidak meminta password dan tidak membaca cookie browser.

## Keamanan operasional

- Semua pencarian lewat endpoint server same-origin.
- Query dibatasi panjang dan tipe.
- Cache singkat dan rate limit per IP membatasi beban upstream.
- API dan audio eksternal tidak disimpan service worker.
- Static paths dibatasi ke direktori publik.
- Header keamanan dan penanganan error tidak membocorkan detail upstream.
- `TRUST_PROXY=1` hanya untuk deployment di belakang reverse proxy yang dipercaya.

## Android

Provider katalog dapat tetap berada di backend yang sama. Pembungkus Android dapat menggunakan UI web pada tahap awal, tetapi playback latar belakang yang andal membutuhkan integrasi native. Service worker PWA hanya menyimpan app shell dan tidak membuat katalog/audio tersedia offline.
