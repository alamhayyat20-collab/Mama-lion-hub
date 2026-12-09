# Laporan ujian Issue #1

## Pengesahan simpanan branch GitHub — 10 Disember 2026

- Tree kod tempatan cf4c49f disahkan sama dengan tree commit GitHub ef1d605: f6833b3c267e318f26a42b07a8344534d531343c, meliputi semua fail tracked dan aset binari.
- Imbasan fail bagi private key, service-account private_key, token GitHub, AWS access key dan pola kunci rahsia tidak menemukan padanan. Imbasan pola ini bukan jaminan audit rahsia menyeluruh.
- Payload legasi legap data.txt/sat.txt tidak disertakan dalam tree baharu; salinan tempatan dikekalkan. Tiada fail .env, pangkalan data peribadi atau folder .git ditambah. Sejarah Git sedia ada tidak ditulis semula.
- Tiada kod fungsi diubah dalam langkah simpanan ini. Keputusan suite fungsi terakhir kekal 34/34; git diff --check dan semakan tree branch digunakan untuk mengesahkan simpanan.

## Sambungan V2 — 10 Disember 2026

- Baseline dipulihkan: 29 lulus, 0 gagal sebelum perubahan. Sembilan fail dibanding dengan kandungan PR #3 pada SHA 3060457; semuanya sepadan selepas normalisasi hujung baris.
- Selepas pembetulan: `node --test lioncrew/server/foundation.test.mjs pekerja/login-flow.test.cjs`: **34 lulus, 0 gagal**; `git diff --check` lulus.
- Lima kes V2 menguji policy sebenar pegawai Parol, penolakan Apps Akaun/pemilik/pekerja, kuasa hilang dan sesi ditarik, pelantikan satu/kosong, capture selepas pembatalan, input rosak, peserta tidak aktif, audit before/after dan gantian serentak.
- Had: adapter transaksi memori bersiri; tiada backend HTTP, Firestore, UI/kamera, A4/pukal, peranti fizikal atau integrasi live diuji. Regresi login membaca kod Apps Pekerja/Akaun secara sintetik; bukan UAT sistem operasi penuh. Tiada fail operasi diubah.
- Inventori pemulihan dan had 11 fail/+527 baris: RECOVERY_V2.md. Laporan Fasa 1A di bawah ialah sejarah sebelum pembetulan V2.

## Fasa 0 — 10 Disember 2026

- Node.js 24.22.3, `node --test pekerja/login-flow.test.cjs`: **12 lulus** pada baseline main `b1b38f9`.
- Audit sumber: pekerja, akaun, kaunter, pekerja-lib, kaunter-lib, rules dan workflow. Rujuk AUDIT_PHASE_0.md.
- Branch lama disemak baca sahaja pada `cd2dba6`: server, store dan ujian. Suite staging lama tidak dijalankan semula dan tidak dianggap lulus spesifikasi baharu.
- Tiada ujian tulis produksi, permintaan tidak sah terhadap data sebenar, screenshot peserta, penggunaan penyedia berbayar atau deploy.
- **BLOCKED:** E2E identiti pekerja sebenar, staging Firebase khusus, adapter data/ACL dan ujian peranti sebenar.
- Screenshot audit: tidak terpakai; tiada UI diubah dalam Fasa 0.

## Fasa 1A — dasar pelayan dan projection, 10 Disember 2026

Perintah: `node --test lioncrew/server/foundation.test.mjs pekerja/login-flow.test.cjs`.
Hasil akhir: **29 lulus, 0 gagal** (17 ujian asas baharu + 12 regresi login).

- Penolakan sesi kosong/palsu, expiry, perubahan versi sesi, ID tidak aktif, penarikan kuasa dan aplikasi tidak diberi akses.
- Enam kumpulan default hidden; subkuasa MO/HR tidak memberi kewangan secara tersirat. Keputusan kewangan/pemberian kuasa memerlukan pemilik di Akaun; pindaan sesi memerlukan pegawai di Parol.
- Gaji orang lain, peserta tidak ditugaskan dan pekerja biasa ditolak oleh dasar Parol.
- Projection dua cawangan menapis medan nested RM/nama/telefon/ahli/URL foto, order pendua/rosak ditolak, latihan/batal dikecualikan. Sempadan hari 04:00 Malaysia diuji.
- Tepat dua calon CHECKERS berbeza dan aktif, enrolmen, akses kedua-dua kumpulan/cawangan, foto asal, hash pendua tanpa padam, receipt sekali guna/expiry/UID dan penarikan pelantikan.
- Sesi global default 07:00/19:00, before/after, sebab, masa pelayan, konflik dua pindaan serentak dan rollback receipt/photo/audit.
- `git diff --check`: lulus.

Had: adapter ujian sahaja menggunakan memory dan transaksi bersiri; ini bukan ujian transaksi Firestore sebenar, endpoint HTTP atau bukti audit immutable dalam stor produksi. Tiada capture kamera, decoder imej penuh, ID/PIN live, paparan UI baharu, screenshot, cetakan A4, komunikasi/read/ack/outbox atau peranti sebenar diuji. Capture receipt dipercayai mesti dikeluarkan endpoint pelayan kelak. Pembangunan itu kekal terbuka, bukan lulus tersirat daripada ujian ini.
