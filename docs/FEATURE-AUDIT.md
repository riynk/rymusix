# Audit fitur RYMUSIX dibanding Koda

Tanggal audit: 10 Desember 2026  
Target perbandingan: Koda Android, berdasarkan README cabang beta dan catatan rilis publik yang tersedia saat audit. Ini adalah audit kemampuan produk, bukan target untuk menyalin kode atau antarmuka Koda.

## Hasil ringkas

RYMUSIX masih merupakan fondasi web/PWA, bukan pengganti Koda. Perubahan pada tahap ini memperluas pencarian katalog dan memperbaiki pengelolaan antrean serta pemilihan playlist. Pemutaran tetap memakai YouTube IFrame Player resmi; jadi aplikasi belum memiliki mesin audio mandiri seperti aplikasi Android native.

## Matriks fitur

| Area | Koda | Status RYMUSIX | Catatan |
|---|---|---|---|
| Cari lagu | Ya | Parsial | Adapter pencarian lagu sudah ada; masih bergantung pada InnerTube tidak resmi dan belum diuji live terhadap layanan YouTube saat deploy. |
| Cari album, artis, playlist | Ya | Parsial | Kategori katalog sudah ditambahkan. Hasil kategori selain lagu dapat dipakai untuk memulai pencarian lagu terkait di RYMUSIX; halaman detail dan daftar lagu belum disajikan penuh di dalam aplikasi. |
| Putar musik | Ya | Parsial | Menggunakan YouTube IFrame Player. Pemutaran dibatasi aturan embed, iklan, ketersediaan, dan perilaku browser; bukan audio engine mandiri. |
| Antrean | Ya | Parsial | Antrean lokal bisa ditambah, dihapus, dipindah naik/turun, dan lanjut otomatis saat player mengirim status selesai. Belum ada radio/AutoMix atau sinkronisasi antrean akun. |
| Suka dan riwayat | Ya | Parsial | Tersimpan di browser. Riwayat baru dicatat ketika player melaporkan playback dimulai. Tidak sinkron ke akun. |
| Playlist | Ya | Parsial | Bisa membuat playlist lokal, memilih playlist tujuan, dan menghapus lagu dari playlist. Belum bisa mengubah nama, menghapus playlist, mengurutkan lagu, impor/ekspor, atau sinkron ke akun. |
| Lirik tersinkron dan kartu lirik | Ya | Belum ada | Tidak ada provider lirik atau UI lirik saat ini. |
| Crossfade, AutoMix, kecepatan/pitch | Ya | Belum ada | IFrame Player bukan mesin audio yang memberikan kontrol pemrosesan audio seperti itu. |
| Sleep timer | Ya | Belum ada | Belum dibuat. |
| Radio dan rekomendasi | Ya | Belum ada | Pintasan suasana di Beranda hanyalah pencarian cepat; bukan radio atau feed rekomendasi. |
| Unduhan offline musik | Ya | Belum ada | Service worker hanya menyimpan app shell. Tidak menyimpan audio. |
| Musik lokal perangkat | Ya | Belum ada | Belum ada pemindai atau pemutar file lokal. |
| Statistik/Recap | Ya | Belum ada | Riwayat lokal belum dianalisis menjadi statistik. |
| Login dan koleksi akun | Opsional | Belum ada | Tidak ada OAuth, sesi YouTube Music, atau sinkronisasi likes/playlist/history. |
| Video dan feed YouTube | Ya | Belum ada | Tidak ada mode video, channel, subscriptions, Shorts, komentar, live chat, captions, atau PiP. |
| Profil, backup, multi-akun | Ya | Belum ada | Data saat ini hanya berada di localStorage browser. |
| Background playback dan kontrol sistem Android | Ya | Belum ada | Belum ada APK native, MediaSession, foreground service, notification controls, Android Auto, atau widget. |
| Tema terang/gelap | Ya | Ada dasar | Tema mengikuti preferensi sistem. |
| Navigasi kustom | Ya | Ada | Pilihan 4/5 menu; Beranda tetap pertama dan menu lain dapat diurutkan. |
| Dukungan bahasa | Ya | Parsial | UI saat ini berbahasa Indonesia saja; belum ada pemilih bahasa atau paket terjemahan lengkap. |

## Perubahan yang dibuat dalam audit ini

1. Endpoint katalog sekarang menerima jenis pencarian song, album, artist, dan playlist.
2. Cache pencarian dipisah berdasarkan jenis dan query, sehingga hasil antar kategori tidak tercampur.
3. UI Jelajahi sekarang menyediakan filter Lagu, Album, Artis, dan Playlist. Dari hasil album/artis/playlist, pengguna dapat memulai pencarian lagu terkait tanpa keluar dari RYMUSIX; detail koleksi penuh belum tersedia.
4. Antrean sekarang memiliki kontrol hapus dan pindah urutan. Memilih lagu dari halaman antrean menghapus lagu itu dari antrean sebelum memutarnya.
5. Penambahan lagu ke playlist tidak lagi diam-diam memilih playlist pertama ketika ada beberapa playlist. Pengguna dapat memilih tujuan.
6. Riwayat hanya mencatat lagu setelah pemutar memberi status mulai diputar; menekan lagu yang gagal dimuat tidak otomatis dicatat sebagai riwayat.

## Urutan implementasi berikutnya

### Prioritas 1 — validasi jalur utama
- Uji langsung pencarian ke YouTube Music untuk keempat jenis katalog pada server yang benar-benar dideploy.
- Uji playback nyata dari hasil lagu, termasuk kegagalan embed, iklan, perubahan lagu, seek, antrean berakhir, dan pemutaran di browser Android.
- Perbaiki normalisasi data bila struktur respons upstream berubah.

### Prioritas 2 — perpustakaan yang utuh
- Halaman detail album, artis, dan playlist di dalam RYMUSIX, termasuk daftar lagu dan tombol putar/tambahkan ke antrean.
- Edit/hapus playlist, urutkan lagu, serta impor/ekspor playlist.
- Radio/lanjutan antrean berbasis lagu yang sedang diputar hanya bila sumber memberikan hasil yang stabil dan dapat digunakan.

### Prioritas 3 — fitur pemutar
- Evaluasi penyedia lirik dan sinkronisasi waktu.
- Sleep timer dan kontrol playback yang memang didukung oleh player target.
- Jangan menampilkan kontrol crossfade, AutoMix, pitch, atau speed sebelum ada engine yang benar-benar mendukungnya.

### Prioritas 4 — Android dan akun
- Tentukan arsitektur playback Android native sebelum menjanjikan background playback, notifikasi, Android Auto, widget, atau ukuran APK.
- Bangun OAuth dan sinkronisasi hanya melalui alur otorisasi yang sah; login Google tidak otomatis memberikan akses ke seluruh library atau hak playback YouTube Music.
- Setelah wrapper/native player dibuat, uji APK pada perangkat fisik. CI web bukan bukti uji perangkat.

## Batas dan risiko teknis

- youtubei.js berkomunikasi dengan antarmuka internal YouTube yang tidak resmi dan dapat berubah tanpa pemberitahuan.
- YouTube IFrame Player tetap tunduk pada kebijakan embed dan browser. RYMUSIX tidak mengunduh, mengekstrak, mem-proxy, atau menyembunyikan audio dari player.
- GitHub Pages hanya dapat menyajikan file statis. Endpoint katalog memerlukan server Node.js terpisah.
- Tes unit/CI hanya membuktikan perilaku kode yang diuji dengan data tiruan. Tes tersebut tidak membuktikan katalog live atau playback sungguhan.

## Referensi

- Koda README (beta): https://github.com/Ivorisnoob/Koda/blob/beta/README.md
- Koda Releases: https://github.com/Ivorisnoob/Koda/releases
- youtubei.js Music search API: https://ytjs.dev/api/youtubei.js/namespaces/Clients/classes/Music
- youtubei.js MusicSearchType: https://ytjs.dev/api/youtubei.js/namespaces/Types/type-aliases/MusicSearchType
