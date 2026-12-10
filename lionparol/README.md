# 🛡 Lion Parol — Mama Lion & Lion King

Dashboard **dalaman Mama Lion** untuk memantau peserta OBB (PBSL / CSI) Lion Crew. Pegawai Jabatan Penjara tidak log masuk; mereka menerima cetakan A4.

- Kod dikongsi: `../pekerja/app.js` + `../parol-lib.js`. Mod dikesan daripada laluan `/lionparol/`.
- Log masuk: ID & PIN biasa (Apps Akaun). Hanya ID dengan kuasa **🛡 `parol`** (pantau) atau **🎖 `parolPenuh`** (pegawai Parol). Kedua-dua kuasa hanya boleh ditanda oleh Dato' / Datin.
- Butang yang sama ada dalam Apps Pekerja (tab 🛡 Parol) bagi pekerja yang diberi kuasa.
- Tab: **Peserta** (carian, status punch hari ini), **Kehadiran** (selfie peserta ikut tarikh), **CHECKERS** (CHECKERS aktif, masa global, rekod setiap sesi dengan gambar & amaran pendua, 🖨 cetak A4 untuk tandatangan), **Log** (audit pelantikan & masa).
- 🎖 Pegawai Parol: lantik / batal CHECKERS (maksimum 2, boleh 1 atau kosong) & ubah masa global (asal 07:00 / 19:00). Sebab wajib, sahkan PIN, direkod dalam `parol_log` dalam batch yang sama.
- Lion Crew: tab ✅ CHECKERS hanya untuk peserta yang dilantik — sesi, cawangan, semakan nama, gambar kumpulan dari kamera (gambar lebih 3 minit ditolak), masa server, hash pendua.
- Semua tindakan juga masuk log harian Apps Akaun (`kakitangan/mama-lion/log`, sumber `lion-crew` / `lion-parol`).
- Firestore: `parol/tetapan`, `parol_log`, `parol_checkers`, `parol_checkers_foto` (rules ditambah 10 Dis 2026; tiada ubah / padam rekod).

Had: gambar disimpan dalam Firestore (dimampat ≤ ~1 MB, bukan fail asal bait-demi-bait); belum ada markah, lesen, mesej baca/ack & slip pukal.
