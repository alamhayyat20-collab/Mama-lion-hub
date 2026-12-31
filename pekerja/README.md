# Apps Pekerja — Mama Lion & Lion King

**Link:** https://alamhayyat20-collab.github.io/Mama-lion-hub/pekerja/

Apps untuk telefon peribadi pekerja: kehadiran dengan selfie bercap masa + GPS, permohonan advance / claim / OT, duty roster dan rekod sendiri.

## Pemasangan dan akses (8 Disember 2026)

- Pautan telefon pekerja ialah `/pekerja/` tanpa pilihan Mod Admin. Butang **PASANG** dan panduan pemasangan tersedia sebelum pengaktifan telefon atau log masuk ID.
- Pada Android, buka melalui Chrome; pada iPhone, buka melalui Safari dan pilih Kongsi → Add to Home Screen. Jika aplikasi sudah dipasang, kad pemasangan disembunyikan.
- Pengurus menyediakan akaun telefon pekerja sekali sahaja. Selepas itu pekerja menggunakan ID aktif dan PIN yang ditetapkan dalam Apps Akaun. Email pengurusan tidak diterima dalam borang pengaktifan telefon pekerja.
- Sesi Firebase telefon pekerja menggunakan app bernama `apps-pekerja`, berasingan daripada sesi Apps Akaun. Sesi akaun telefon pekerja lama dipindahkan apabila tersedia, tanpa menyalin sesi pemilik. Pengguna mungkin perlu memasukkan semula ID dan PIN selepas kemas kini.
- Dato', Datin dan pengguna pengurusan yang dibenarkan membuka **Apps Akaun → Masuk Apps Pekerja** (`/pekerja/?dari=akaun`). Laluan ini menyemak rekod pemilik atau Admin Gaji aktif, kemudian memerlukan ID berperanan **Admin**, status aktif dan PIN. Pautan lama `?admin=1` masih diterima untuk keserasian.
- Pemilik menetapkan ID, status, peranan dan kuasa dalam Apps Akaun. Aplikasi ini tidak memberikan kuasa melalui parameter URL; fungsi selepas log masuk kekal mengikut kuasa ID.
- Kemas kini ini tidak mengubah Firestore Rules atau pengguna Firebase. Model akaun telefon berkongsi dan kelemahan pengasingan rekod dalam rules sedia ada memerlukan pembaikan pelayan berasingan.

## Fungsi pekerja
| Tab | Kegunaan |
|---|---|
| Kehadiran | PUNCH IN dengan kamera depan. **Punch out automatik 12:00 malam** (sejak 31 Dis 2026, `lengkapKeluar` dalam `pekerja-lib.js`; dikira semasa membaca, tiada rekod ditulis). Syif yang tamat sebelum 12 malam (cth. pagi 9-6) ada butang 🌇 **TAMAT SYIF** (selfie). Kerja selepas waktu tamat syif = OT automatik (`otAutomatik`, mulai 1 Jan 2027). Balik awal bagi syif lain: pengurus guna ⏱ Pinda jam. Gambar dicap masa, ID, nama & GPS. Masa direkod ikut **masa server** (tak boleh diubah dengan jam telefon). Gambar dari galeri ditolak. Jarak dari kedai disemak. |
| Mohon | Advance (amaun + sebab), Claim (amaun + gambar resit), OT (tarikh + jam). Status: Menunggu / Lulus / Ditolak |
| Roster | Syif 14 hari akan datang & rakan sesyif |
| Rekod | Hari hadir, jam kerja, lewat, OT/advance/claim diluluskan ikut bulan |

## Pengurusan
- **Lion Safari V2 → tab Pekerja** (Admin, Manager, Supervisor): kehadiran harian dengan gambar & GPS, luluskan/tolak permohonan, susun roster.
- **Akaun → Pekerja** (pemilik): sama seperti di atas + **Tetapan Pekerja** (lokasi kedai, radius GPS, syif). Advance, claim & OT yang diluluskan masuk terus ke **Gaji Bulanan** (OT = jam × kadar OT pekerja).

## Persediaan (sekali sahaja)
1. Firebase Console → Authentication → Users → **Add user**: email `pekerja@mamalion.app` + kata laluan. Akaun ini hanya boleh rekod kehadiran & permohonan — tidak boleh baca data kaunter atau akaun.
2. Publish `firestore-rules.txt` yang dikemas kini.
3. Akaun → Pekerja → **Tetapan Pekerja** (pilih cawangan): tekan "Guna lokasi saya sekarang" **semasa berada di kedai**, semak syif, Simpan. Ulang untuk Lion King.
4. Susun roster (Akaun atau V2 → Pekerja → Roster).
5. Pada telefon setiap pekerja: buka link → **PASANG** (boleh sebelum log masuk) → pengurus aktifkan telefon dengan akaun pekerja yang dibekalkan → pekerja log masuk dengan ID + PIN. Kedua-dua akaun telefon sedia ada, `alamhayyat20+pekerja@gmail.com` dan `pekerja@mamalion.app`, disokong.

## Data
`kakitangan/{cawangan}/kehadiran`, `kehadiran_gambar`, `permohonan`, `roster/{YYYY-MM-DD}`, `tetapan/umum`. Fungsi kongsi: `../pekerja-lib.js`.

## 🔎 Rekod pelanggan (20 Dis 2026)
Pekerja dengan kuasa **🔎 Sejarah** (ditanda Dato' / Datin) nampak tab **🔎 Rekod**: Sejarah pelanggan (plat / telefon) & Galeri gambar order ikut tarikh. Baca sahaja; no. telefon pelanggan disorok; setiap carian direkod dalam log harian.
