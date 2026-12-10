# 🛡 Lion Parol — Mama Lion & Lion King

Dashboard **dalaman Mama Lion** untuk memantau peserta OBB (PBSL / CSI) Lion Crew. Pegawai Jabatan Penjara tidak log masuk; mereka menerima cetakan A4.

- Kod dikongsi: `../pekerja/app.js` + `../parol-lib.js`. Mod dikesan daripada laluan `/lionparol/`.
- Log masuk: ID & PIN biasa (Apps Akaun). Hanya ID dengan kuasa **🛡 `parol`** (pantau) atau **🎖 `parolPenuh`** (pegawai Parol). Kedua-dua kuasa hanya boleh ditanda oleh Dato' / Datin.
- Butang yang sama ada dalam Apps Pekerja (tab 🛡 Parol) bagi pekerja yang diberi kuasa.
- Tab:
  - **Peserta** — carian ID / nama / program, status punch hari ini, gred terkini, tempoh lesen OBB; tekan untuk profil (hari hadir bulan ini, sejarah markah & penjelasan).
  - **Kehadiran** — selfie punch in / out peserta ikut tarikh (📷 lihat gambar).
  - **Jadual** — roster 7 hari peserta (dari Apps Pekerja).
  - **CHECKERS** — CHECKERS aktif, masa global, rekod setiap sesi dengan gambar & amaran pendua, 🖨 cetak A4 untuk tandatangan.
  - **Markah** — penilaian 7 kriteria (0–100) → markah purata & gred A–D; positif / negatif, sebab, bukti; status menunggu → ✅ disahkan oleh 🎖; penjelasan peserta dipaparkan.
  - **Mesej** — hantar mesej / 📌 arahan (wajib sahkan) kepada semua atau seorang peserta; status dibaca & disahkan setiap penerima; balasan peserta.
  - **Queue** — Mama Lion & Lion King hari operasi ini: menunggu, diproses, siap belum bayar, siap dibayar, jumlah didaftarkan (bukan kiraan fizikal). Tiada RM / nama / telefon / keahlian. No. plat untuk 🎖 sahaja.
  - **Slip** (🎖 sahaja) — slip gaji rasmi yang telah diluluskan di Apps Akaun (templat `htmlSlipGaji`), lihat / cetak pukal. Tiada pengiraan / pindaan.
  - **Log** — audit pelantikan CHECKERS & masa global.
- 🎖 Pegawai Parol: lantik / batal CHECKERS (maksimum 2, boleh 1 atau kosong) & ubah masa global (asal 07:00 / 19:00). Sebab wajib, sahkan PIN, direkod dalam `parol_log` dalam batch yang sama.
- Lion Crew: tab ✅ CHECKERS hanya untuk peserta yang dilantik — sesi, cawangan, semakan nama, gambar kumpulan dari kamera (gambar lebih 3 minit ditolak), masa server, hash pendua.
- Semua tindakan juga masuk log harian Apps Akaun (`kakitangan/mama-lion/log`, sumber `lion-crew` / `lion-parol`).
- Firestore: `parol/tetapan`, `parol_log`, `parol_checkers`, `parol_checkers_foto` (rules ditambah 10 Dis 2026; tiada ubah / padam rekod).

- Apps Akaun → kad **🛡 Lion Parol** (👁 Masuk): buka dashboard yang sama dengan ID Admin — **pantau sahaja**.
- Lion Crew → tab **📋 OBB**: tempoh lesen, mesej & arahan (✅ sahkan terima dengan PIN, balas), markah sendiri & ✍ penjelasan.
- Akaun menyalin `obb` (PBSL/CSI) & `obbTamat` ke dokumen staf secara automatik.

Had: gambar disimpan dalam Firestore (dimampat ≤ ~1 MB, bukan fail asal bait-demi-bait); "kumpulan" = cawangan; kuasa disemak melalui `olehId` (format ID/PIN sedia ada) dan dipantau melalui log harian Akaun.

## Reka bentuk V1.0 (10 Dis 2026)
- Mengikut *LION PAROL — Spesifikasi Reka Bentuk V1.0*: token warna `--lp-navy #071B46`, `--lp-gold #F4BD38`, `--lp-blue #1767C4`, `--lp-bg #E8EDF3`, hijau / jingga / merah status, `--lp-radius 14px`, `--lp-gap 12px` (CSS `pasangCssLP()` dalam `parol-lib.js`, skop `.lp`).
- **Logo rasmi** (diluluskan Dato' 10 Dis 2026): `logo-lionparol.png` (log masuk & skrin Utama), `logo-kepala.png` (header), `icon-192/512.png` (ikon apps).
- Ikon Lucide v1.89.0 (lesen ISC) dibenam dalam `IKON_LP` supaya berfungsi luar talian.
- Navigasi: menu bawah **Utama | Senarai | Laporan | Mesej | Profil**; ≥1024 px sidebar 240 px, kandungan maks 1280 px.
- Utama: 4 kad ringkasan (peserta, hadir hari ini, pemeriksaan, amaran lesen) + 9 modul (Pekerja OBB/CSI, CHECKERS, Kehadiran Selfie, Prestasi A/B/C/D, Lesen, Slip Gaji, Queue Cawangan, Komunikasi, Laporan A4/PDF) dengan lencana; loceng pemberitahuan.
- Senarai dengan carian & penapis (status, program, cawangan); profil bertab (Profil, Kehadiran, Prestasi, Lesen, Slip Gaji, Komunikasi; Slip ikut kuasa 🎖).
- Kehadiran: kalendar bulan + senarai harian + penapis peserta + jadual kerja. Lesen: status & peringatan. Laporan: Kehadiran / CHECKERS / Prestasi / Lesen, penapis tarikh (≤31 hari) & cawangan, pratonton, cetak A4 / simpan PDF, log audit.
- Keadaan: skeleton loading, kosong, tiada sambungan. Tab 🛡 Parol dalam Apps Pekerja guna paparan yang sama.
- **Logo boleh ditukar** (10 Dis 2026): Apps Akaun → ⚙️ Tetapan Apps → **🛡 Lion Parol** (atau butang ⚙️ Tetapan logo pada kad Lion Parol). Tiga logo terbina (`logo-1.png` rasmi, `logo-2.png`, `logo-3.png`), ⬆ muat naik logo baharu (512 px, `parol_logo/{id}`), ⬇ muat turun, 🗑 padam, "Gunakan" → `parol/logo` {aktif, src | data}. Lion Parol membaca `parol/logo` secara langsung & menyimpannya dalam telefon (`lp_logo`) untuk skrin log masuk. Ikon apps (manifest) kekal logo rasmi. Rules: tulis pemilik sahaja.
