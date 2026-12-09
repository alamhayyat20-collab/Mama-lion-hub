# Checkpoint Issue #1

10 Disember 2026 — spesifikasi dikunci dibaca daripada Issue #1.

- Fasa 0: audit kod dan pelan fail siap untuk semakan PR.
- Branch kerja berasaskan main `b1b38f9`, bukan merge pukal staging lama.
- Produksi, main, Firebase Rules, identiti dan rekod operasi kekal tanpa perubahan oleh kerja ini.
- Fasa 1A boleh menguji asas pelayan dengan repositori sintetik, tanpa menyalin rekod operasi.
- **BLOCKED integrasi:** projek staging/hos, resolver ID/PIN pelayan dan kontrak enrolmen/ACL peserta belum disahkan.
- **MANUAL MODE:** tiada aplikasi Crew/Parol baharu diterbitkan dan tiada jemputan pegawai/pekerja dihantar.
- Keputusan diperlukan: ID projek staging khusus Crew/Parol atau teruskan kod tempatan sahaja sehingga staging dipilih. Pertanyaan dihantar kepada pemilik dalam chat.

## Fasa 1A

- Kod baharu di `lioncrew/server/`: dasar akses, pemetaan cadangan subkuasa, projection queue dan dasar CHECKERS melalui adapter.
- 29 ujian sintetik/regresi lulus. Tiada UI/backend HTTP atau adapter produksi diaktifkan.
- **BLOCKED:** resolver sesi ID/PIN, pemetaan authority/enrolmen, Firestore transaksi dan capture receipt sebenar menunggu staging khusus. Bukan siap Fasa 1 keseluruhan.
- **Belum dibina:** UI Crew berintegrasi, bahagian Lion Parol Apps Akaun, dashboard Parol, kamera/A4, komunikasi baca/ack/outbox dan penilaian manual berstruktur.
