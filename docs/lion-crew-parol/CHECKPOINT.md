# Checkpoint Issue #1

> Arahan semasa ialah Issue #4, salinan dalam MASTER_INSTRUCTION_V2.md. Bahagian Issue #1 di bawah ialah sejarah dan tertakluk pembetulan V2.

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

## Pemulihan dan sambungan V2 — 10 Disember 2026

- Sembilan fail sepadan PR #3 dipulihkan dalam salinan terasing; baseline tempatan `3aac899`. Rujuk RECOVERY_V2.md untuk inventori, backup dan batas angka 11 fail/+527 baris yang belum dapat dipadankan.
- CHECKERS kini dilantik/dibatalkan/ditukar oleh pegawai berkuasa melalui Parol sahaja. Maksimum dua; satu atau kosong dibenarkan. Akaun tidak boleh melantik. Sebab, before/after, identiti dan masa pelayan direkod dalam transaksi.
- Ujian Node: **34 lulus, 0 gagal** (22 asas termasuk lima kes V2; 12 regresi login). Diff check lulus. Bukti sintetik sahaja.
- BLOCKED: identiti/ACL dan adapter staging. MANUAL MODE: tiada penerbitan, merge atau Firebase produksi.
- Seterusnya: direktori peserta/skop pegawai penuh dan terhad, slip baca sahaja dengan audit; kemudian UI Crew mengikut Apps Pekerja, komunikasi dan kamera/A4. Jurang penuh di RECOVERY_V2.md.
