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
