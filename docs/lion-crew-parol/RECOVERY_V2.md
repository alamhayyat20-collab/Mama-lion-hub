# Pemulihan sesi dan jurang V2 — 10 Disember 2026

## Bukti pemulihan

- Akar workspace bukan repositori Git. Salinan asal `lion-crew-parol-issue1/` berada pada `main`, HEAD `b1b38f909720f80c880a71f73b1953aa4a0cd931`, hanya satu entri reflog clone, tiada perubahan tracked/staged dan sembilan fail untracked.
- Sembilan fail itu sepadan dengan kandungan GitHub PR #3 pada `306045733ae42c1f82e220fa6b5df168cd920699` selepas normalisasi CRLF/LF. Jumlah disahkan ialah 510 baris, bukan bukti bahawa semua 11 fail/+527 baris sesi hilang telah ditemui.
- Fail dipulihkan: `AUDIT_PHASE_0.md`, `CHECKPOINT.md`, `FILE_PLAN.md`, `TEST_REPORT.md` di direktori ini; `lioncrew/README.md`; `access.mjs`, `checkers.mjs`, `foundation.test.mjs`, `queue.mjs` di `lioncrew/server/`.
- Backup sebelum suntingan: `../tmp/crew-parol-recovery-20261210-060129/` dari akar salinan pembangunan. Manifest SHA-256 meliputi sembilan fail tersebut serta tiga dokumen induk workspace. Fail asal dan perubahan repositori `pekerja-login-fix/` tidak disentuh.
- Salinan kerja terasing: `lion-crew-parol-v2-recovery/`. Commit pemulihan tempatan `3aac899` menyimpan kandungan disahkan tanpa menulis semula repositori asal. Ini rekonstruksi kandungan, bukan pemulihan thread Codex atau SHA asal PR.
- PR #2 terbuka, bukan draf: head `26be41e35e721e35e6ede831946ef5a8bfdb248b`, base `main`. PR #3 terbuka, draf: head `3060457`, base branch PR #2. Kedua-duanya belum merged. Metadata connector melaporkan mergeable=false bagi PR #3; puncanya belum disahkan dan tidak diselesaikan dengan merge.

## Arahan berkuat kuasa

[Issue #4](https://github.com/alamhayyat20-collab/Mama-lion-hub/issues/4) menggantikan arahan bercanggah dalam audit/pelan lama. Salinan spesifikasi ada dalam `MASTER_INSTRUCTION_V2.md`. Fail audit lama dikekalkan sebagai rekod sejarah.

| Bidang | Keadaan selepas sambungan ini | Langkah seterusnya |
|---|---|---|
| CHECKERS | Dasar pelayan Parol sahaja, maksimum dua, pembatalan kosong, audit atomik dan revocation diuji sintetik | UI Parol, adapter transaksi dan penghantaran audit kepada Akaun |
| Crew mengikut Apps Pekerja | Audit format/aliran dan enam kuasa tersedia; portal baharu belum dibina | Kekalkan aliran sebenar dalam UI DEMO dengan adapter berasingan |
| Peserta Parol | Dasar ACL individu tersedia; direktori semua peserta dan carian belum dibina | Kontrak enrolmen, skop pegawai penuh/terhad dan projection |
| Prestasi/lesen | Belum dibina | A 90–100, B 75–89, C 60–74, D 0–59; sejarah, bukti, penjelasan peserta dan pengesahan pengurusan |
| Slip gaji | Dasar baca individu asas tersedia; slip pukal belum dibina | Rujuk templat rasmi Apps Akaun; Parol baca/muat turun/cetak sahaja; audit akses |
| Queue | Projection dua cawangan tanpa RM/PII pelanggan diuji | Kebenaran plat/foto dan adapter staging; jumlah daftar bukan kenderaan fizikal |
| Komunikasi | Belum dibina | Dua hala, status baca/ack setiap penerima dan outbox transaksi |
| CCTV | Tiada integrasi/paparan CCTV dalam asas baharu | Jangan tambah pada Parol; Lion Watch operasi kekal berasingan |
| Kamera/A4/peranti | Belum diuji | Capture dalam app, nama/sesi, A4/pukal, Android/iPhone/PC menggunakan data sintetik |

**BLOCKED integrasi:** projek staging khusus, resolver identiti dipercayai, kontrak authority/enrolmen/ACL, stor foto dan templat slip rasmi belum disahkan. **MANUAL MODE:** pembangunan tempatan; tiada merge, deploy, pindaan rules, operasi pelanggan atau penulisan Firebase produksi.
