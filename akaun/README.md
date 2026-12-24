# Pentadbiran (dahulu "Akaun Mama Lion")

Apps pengurusan Petunjuk Pictures Sdn. Bhd. untuk Mama Lion, Lion King, Pejabat / HQ dan Pengiklanan & Media. Nama folder kekal `akaun/`.

**Link:** https://alamhayyat20-collab.github.io/Mama-lion-hub/akaun/

> Dikemas kini 24 Dis 2026. Jika fail ini bercanggah dengan kod, ikut kod.

## Siapa yang guna
Log masuk dengan e-mel Firebase (projek `lion-safari`). Menu ikut peranan, lihat `tabSaya` dalam `index.html`.

| Peranan | Akses |
|---|---|
| Pemilik | Semua menu |
| Pegawai kewangan | Rekod kewangan, laporan, lejar dan Bank-in |
| Admin Gaji | Pekerja, gaji, arahan, Peti Lion Parol dan sebahagian tetapan |

Menu hanya mengawal paparan. Kebenaran data sebenar dikawal oleh `../firestore.rules`.

## Menu
Senarai sebenar: `const KATEGORI` dalam `index.html`.

- **🏠 Ringkasan**
- **💰 Kewangan:** Laporan Harian, Jualan, Pembelian, Belanja, Petty Cash, Laporan untung rugi, Laporan Tahunan, Lejar & Imbangan Duga, Pendahuluan Perjalanan, Bank-in Tunai (CDM), Pinjaman Pihak Berkaitan, Daftar Aset, Import penyata & resit, Memo Akaun
- **👷 Pekerja:** Senarai (ID, PIN, kuasa), Arahan, Gaji Bulanan, Penyata Gaji, Kehadiran, Roster, Permohonan, Laporan Duty, Info & SOP, Komisen, Log
- **🦁 Operasi Kaunter:** Queue kaunter, Sejarah pelanggan, Galeri gambar order
- **⭐ Pelanggan & Pemasaran:** Safari Members, Promosi, Hebahan WhatsApp
- **🛡 Lion Parol:** Peti Lion Parol, Galeri Apps
- **⚙️ Tetapan Apps:** Kaunter, Pekerja, Pelanggan, Logo

## Fail
- `index.html`: paparan dan kebanyakan logik apps. Fail besar, jadi cari ikut nama fungsi `view…`.
- `sw.js`: cache apps. `manifest.json`: nama dan ikon semasa dipasang.
- Fail kongsi di akar repo, antaranya: `pekerja-lib.js` (kuasa, kehadiran, gaji), `caruman-lib.js`, `lejar-lib.js`, `laporan-lib.js`, `pelanggan-lib.js`, `hebahan-lib.js`, `promo-kad.js`, `rekod-lib.js`, `sync-lib.js`. **Apps lain turut menggunakan sebahagian fail ini.**

## Data utama (Firestore)
| Laluan | Isi |
|---|---|
| `akaun/{unit}/entri` | Jualan, pembelian, belanja, petty cash dan pindahan |
| `akaun/syarikat/…` | Aset, pendahuluan perjalanan, jurnal, lejar dan memo |
| `akaun/mama-lion/gaji` | Penyata gaji |
| `akaun/{cawangan}/pekerja` | Maklumat peribadi pekerja (akses terhad) |
| `lionsafari/{cawangan}/…` | Order, Tutup Kaunter dan staf |
| `kakitangan/{cawangan}/…` | Kehadiran, permohonan, roster, bank-in dan belanja |

Rules diterbitkan automatik oleh GitHub Action apabila `firestore.rules` berubah di `main`. **Jangan tampal rules secara manual di Firebase Console.**

## Import pintar & jejak audit (24 Dis 2026)
- `../import-lib.js` (logik, diuji) dan `../import-ui.js` (paparan) membaca PDF, gambar, Excel dan CSV **dalam peranti** (`vendor/pdfjs`, `vendor/tesseract`). Tiada fail dihantar ke perkhidmatan luar.
- Baris penyata menjadi `entri/ib-{cap}` dan resit `entri/ir-{hash}`. Id tetap, jadi import semula tidak menggandakan rekod.
- `akaun/syarikat/import`, `import_data` (fail asal dan keputusan setiap baris) dan `arkib` (rekod yang dipadam) tidak boleh dipadam.
- Pinjaman pihak berkaitan dibatalkan dengan sebab, bukan dipadam. Pembetulan menyimpan nilai asal dalam `sejarah[]`.

## Sebelum mengubah kod
1. Kerja dalam branch, kemudian pull request ke `main`. `main` terus menjadi versi live.
2. Jalankan ujian di akar repo: `node --test *.test.mjs`
3. Naikkan `app-versi` dan versi cache dalam `sw.js`.
4. Jangan simpan data peribadi, kata laluan atau kunci rahsia. Repo ini awam.

## Cadangan dan aduan
Guna [borang issue](https://github.com/alamhayyat20-collab/Mama-lion-hub/issues/new/choose). Issue boleh dibaca oleh sesiapa sahaja.
