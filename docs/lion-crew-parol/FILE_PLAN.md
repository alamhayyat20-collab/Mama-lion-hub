# Pelan fail dan PR — Issue #1

Baseline `main`: b1b38f909720f80c880a71f73b1953aa4a0cd931.

## Fasa 0 — PR audit

- `docs/lion-crew-parol/AUDIT_PHASE_0.md`: bukti sebenar, jurang rules, perbandingan staging lama, enam kuasa.
- `docs/lion-crew-parol/FILE_PLAN.md`: pelaksanaan berfasa, skop fail dan pintu pengesahan.
- `docs/lion-crew-parol/TEST_REPORT.md`, `CHECKPOINT.md`: hasil ujian dan batas pengesahan.
- Tiada perubahan fail operasi atau workflow.

## Fasa 1A — asas pelayan yang boleh diuji tanpa produksi

- `lioncrew/server/access.mjs`: deny-by-default, identiti daripada resolver dipercayai, app allowlist, kuasa kecil dan revocation per permintaan. Jangan terima `role/olehId/permissions` daripada body HTTP.
- `lioncrew/server/queue.mjs`: projection allowlist dua cawangan daripada sumber order berautoriti; tiada RM, nama, telefon, ahli atau butiran pekerja.
- `lioncrew/server/checkers.mjs`: transaksi dua CHECKERS aktif, sesi global 07:00/19:00, pindaan pegawai dengan sebab/version, foto asal/hash duplikasi tanpa padam dan audit atomik.
- `lioncrew/server/*.test.mjs`: fixtures sintetik sahaja; adapter operasi belum disambung.
- `lioncrew/README.md`: kontrak adapter, cara ujian dan BLOCKED integrasi. Bukan aplikasi live yang siap.

## Fasa 1B — Lion Crew dengan sumber Apps Pekerja

Selepas staging dan identiti disahkan: `lioncrew/index.html`, `app.js`, `styles.css`, manifest, service worker dan adapter API pelayan. Kekalkan aliran selfie/jadual/slip/permohonan/chat/queue yang diaudit; guna modul kongsi yang sesuai. Jangan salin modul Firestore langsung ke portal Parol. Saluran foto CHECKERS mesti mengekalkan bytes asal dan mengesahkan jenis fail/saiz di pelayan. Kamera dalam aplikasi, bukan pemilih galeri; had bukti asal kamera mesti dijelaskan.

## Fasa 2 — Apps Akaun dan sumber manusia

PR berasingan bagi `akaun/index.html`, modul akses/audit/komunikasi dan `pekerja-lib.js` jika perlu. Tambah kuasa individu, pemilihan dua CHECKERS, jadual dan bahagian Lion Parol. Penarikan kuasa mesti memberi kesan di backend tanpa bergantung pada muat semula UI. Tambah butang `Masuk Lion Parol` di `pekerja/index.html` hanya bagi pengguna berkuasa. Gaji akhir, P&L dan pemberian kuasa kekal pemilik.

## Fasa 3 — satu dashboard Parol

`lionparol/index.html`, `app.js`, CSS dan API backend selepas identiti/ACL disahkan. Data peserta PBSL/CSI yang diberi kuasa sahaja; jadual global, foto/list/A4, laporan/markah input manusia, slip terhad, permohonan dan mesej. Pegawai dan staf berkuasa menggunakan dashboard sama dengan pemeriksaan setiap tindakan. Status baca/ack dan perubahan jadual dicatat bersama outbox transaksi untuk bahagian Lion Parol Apps Akaun; retry idempotent, tiada penghantaran terus oleh pelayar.

## Ujian penerimaan sebelum sebarang deploy

- UID/ID palsu, aplikasi luar, ID berhenti, kuasa ditarik, token lama dan data gaji orang lain ditolak.
- Semua enam kuasa tersembunyi secara lalai; setiap subkuasa tidak membuka wang/pelanggan secara tersirat.
- Queue dua cawangan, deduplikasi order, training/batal, sempadan hari operasi 04:00 MY dan kebocoran rekursif RM/PII.
- Dua CHECKERS sahaja, pertukaran/pelucutan, kedua-dua cawangan/kumpulan, transaksi serentak, foto asal, masa pelayan dan hash duplikasi.
- Sesi global tunggal, optimistic version, sebab, before/after, log append-only.
- Mesej dua hala, baca/ack per penerima, outbox/retry dan penyegerakan Apps Akaun.
- Foto dan data pekerja biasa tidak kelihatan kepada pegawai; kebenaran per dokumen dan lampiran.
- Screenshot desktop/telefon hanya data sintetik, ujian kamera/peranti sebenar dan regression Apps Pekerja/Akaun/Kaunter.

Rollback: branch/PR terasing tidak mengubah operasi. Jika diluluskan kelak, sediakan revert commit, sandaran stor staging dan pelan rollback migrasi sebelum deploy. Tiada perubahan Firestore Rules dalam PR audit/asas ini.
