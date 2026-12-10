# Keputusan teknis

1. **Vanilla HTML/CSS/JavaScript** untuk web awal agar ringan, mudah diaudit, dan sederhana dibungkus ke Android.
2. **Node.js 22** sebagai backend kecil dan adapter katalog. Tidak memerlukan Python.
3. **`youtubei.js` dipatok pada 18.3.0** agar perubahan dependency tidak mendadak. Integrasi ini unofficial dan perlu pemantauan.
4. **YouTube IFrame Player API** untuk playback web. Player harus tetap terlihat dan YouTube tetap mengatur iklan, pembatasan, branding, dan availability.
5. **Tidak ada login Google palsu.** OAuth identitas, sesi YouTube Music, data privat dan hak playback tidak dianggap sebagai satu kemampuan.
6. **Penyimpanan lokal dulu** untuk likes, history, queue dan playlist. Sinkronisasi lintas perangkat menunggu sistem akun dan backend yang aman.
7. **PWA shell minimal** untuk installability; tidak menjanjikan offline playback karena katalog, embed dan media YouTube tetap memerlukan jaringan.
8. **Kode RYMUSIX ditulis mandiri.** Koda dipakai untuk memahami pemisahan data, sesi dan playback; lisensi GPL-3 Koda tidak disalin ke fondasi web ini.
9. **Ukuran APK sekitar 20 MB adalah target, bukan klaim.** Ukuran hanya dapat dikonfirmasi dari APK/AAB build yang benar-benar dihasilkan dan diukur.
