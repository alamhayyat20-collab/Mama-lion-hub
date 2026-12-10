# Lion Crew 2.0 / Lion Parol — ujian setempat Fasa 1B

Binaan ini menggunakan API Node sebenar dan polisi akses V2 dengan **data rekaan**, bukan Firebase atau salinan data operasi. Ia hanya mendengar pada 127.0.0.1. Jangan letakkan di belakang proksi awam. Sesi, pelantikan dan audit tersimpan dalam memori dan hilang apabila proses dimulakan semula.

```sh
node lioncrew/pilot/server.mjs
```

Buka `http://127.0.0.1:4177/crew` dan `http://127.0.0.1:4177/parol`. Terminal memaparkan ID ujian dan PIN rawak baharu. Gunakan profil pelayar berasingan untuk Crew dan Parol; setiap profil mempunyai satu sesi. Jangan gunakan ID atau PIN kerja sebenar.

- Crew: log masuk, lihat syif sendiri, dan semak butang CHECKERS sebelum/selepas pelantikan atau pembatalan menggunakan Muat semula.
- Parol: pegawai penuh boleh melantik/batalkan sehingga dua peserta aktif dan melihat audit (sebelum/selepas, sebab, masa, identiti pegawai). Pegawai terhad tidak mempunyai borang pelantikan atau audit. Pekerja biasa tidak dipulangkan oleh API peserta Parol.
- Waktu global 07:00/19:00 ditunjukkan. Perubahan waktu, tangkapan kamera dan laporan A4 belum disambungkan pada UI ini.

## Pengesahan

```sh
node --test lioncrew/server/*.test.mjs lioncrew/pilot/pilot.test.mjs pekerja/login-flow.test.cjs
LION_PILOT_BROWSER=1 node --test lioncrew/pilot/browser.test.mjs
```

Ujian kedua memerlukan Playwright dan Chromium; gunakan `CHROMIUM_PATH` jika menggunakan Chromium yang disediakan berasingan. Pada 10 Disember 2026: 36 ujian polisi, HTTP dan regresi lulus; satu ujian Chromium dengan paparan bersaiz telefon lulus. Ini bukan keputusan Android/iPhone sebenar.

## Sebelum penggunaan kedai

Ganti penyesuai memori dengan identiti pekerja/pegawai yang disahkan pada pelayan, kebenaran semasa, dan pemetaan pendaftaran OBB/CSI yang diluluskan. Gunakan stor transaksi untuk pelantikan serta audit yang tidak boleh diubah, dan staging HTTPS tertutup untuk ujian telefon. Jangan guna kod PIN ujian, metadata peranan daripada permintaan, atau pelayan pilot sebagai perkhidmatan operasi. Selfie, foto asal CHECKERS, cetakan A4, Queue, slip gaji rasmi Apps Akaun, dan modul lain belum disambungkan dalam pilot. Tiada integrasi CCTV Parol.
