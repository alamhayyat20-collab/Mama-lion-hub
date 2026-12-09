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

## Simpanan GitHub atas arahan pemilik — 10 Disember 2026

- Branch khusus: `lion-crew-parol-v2-recovery` dalam `alamhayyat20-collab/Mama-lion-hub`. Kandungan asal commit tempatan cf4c49f mempunyai tree yang sama dengan commit GitHub ef1d605 (PR #5): f6833b3c267e318f26a42b07a8344534d531343c.
- Kod pembangunan, ujian, aset dan dokumentasi dikekalkan. `data.txt` dan `sat.txt` ialah payload legasi legap tanpa rujukan kod yang ditemui; kandungan peribadinya tidak dapat disahkan, maka dikecualikan daripada tree branch ini. Salinan PC dikekalkan. Fail tersebut masih mungkin berada dalam sejarah repositori asal; ini bukan pembersihan sejarah Git.
- `.gitignore` ditambah untuk fail rahsia, credentials, pangkalan data tempatan, payload legasi dan artefak ZIP. Folder `.git` tidak dimasukkan sebagai fail projek. Konfigurasi Firebase web sedia ada ialah konfigurasi klien, bukan service account; ia tidak digunakan untuk ujian live.
- Tiada merge, deploy, perubahan branch main atau penulisan Firebase produksi. Integrasi kekal BLOCKED dan penggunaan tempatan dalam MANUAL MODE seperti checkpoint V2.

## Pembetulan — data.txt / sat.txt dipulihkan (10 Disember 2026)

- Kenyataan di atas bahawa `data.txt` dan `sat.txt` tiada rujukan kod adalah **tidak tepat**. Kedua-duanya ialah data tersulit (format `BG02`, AES-256-GCM, kunci dibalut PBKDF2-SHA256 600k) yang dimuatkan oleh aplikasi **Carian Lot Bukit Goh** (`index.html` akar repo, juga disenaraikan dalam `sw.js`).
- Membuang fail ini daripada `main` akan merosakkan aplikasi tersebut. Kedua-dua fail dipulihkan daripada `main` tanpa perubahan dan dikeluarkan daripada `.gitignore`.
- `keys.json` kekal di luar repo. Tiada perubahan kod fungsi.
