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
- **💰 Kewangan:** Laporan Harian, Jualan, Pembelian, Belanja, Petty Cash, Laporan untung rugi, Laporan Tahunan, Lejar & Imbangan Duga, Pendahuluan Perjalanan, Bank-in Tunai (CDM), Pinjaman Pihak Berkaitan, Daftar Aset, Memo Akaun
- **👷 Pekerja:** Senarai (ID, PIN, kuasa), Arahan, Gaji Bulanan, Penyata Gaji, Kehadiran, Roster, Permohonan, Laporan Duty, Info & SOP, Komisen, Log
- **🦁 Operasi Kaunter:** Queue kaunter, Sejarah pelanggan, Galeri gambar order
- **⭐ Pelanggan & Pemasaran:** Safari Members, Promosi, Hebahan WhatsApp
- **🛡 Lion Parol:** Peti Lion Parol, Galeri Apps
- **⚙️ Tetapan Apps:** Kaunter, Pekerja, Pelanggan, Logo, Import data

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

## ✏️ Betulkan kaedah bayaran selepas Tutup Kaunter disahkan (23 Dis 2026)
Laporan Harian → tekan tarikh → kad **✏️ Betulkan kaedah bayaran** (pemilik & pegawai kewangan sahaja, laporan berstatus *Menunggu semakan* atau *Disahkan*).
- Pilih kaedah yang betul bagi kereta yang tersalah (Tunai / QR / Kad / Transfer), tulis sebab, kemudian **💾 Simpan pembetulan**. Jumlah jualan tidak berubah; Cash, QR, BOP & beza dikira semula dan dipratonton sebelum disimpan.
- Yang dikemas kini: `order.bayar.kaedah` (+ `kaedahDibetulkan` {dari, ke, oleh, masa, sebab}), snapshot `lionsafari/{c}/tutup/{tarikh}.laporan`, dan jualan harian `akaun/{c}/entri/ls-{tarikh}` (jika ada).
- Jejak audit: laporan asal disimpan sekali dalam `laporanAsal`; setiap pembetulan ditambah ke `pembetulan[]` (siapa, bila, sebab, kereta, sebelum/selepas). Status *Disahkan* kekal. Rekod pembetulan dipapar pada laporan, cetakan A4 & teks WhatsApp.
- Logik kiraan: `pembetulan-lib.js` (ujian: `node --test pembetulan-lib.test.mjs`).

## 🗂 Dokumen diimport & TEKUN (30 Dis 2026)
Tetapan → Import data (pintasan: Tetapan Apps → Kaunter). Kod: `import-dokumen.js`, logik `../dokumen-lib.js` (ujian: `node --test dokumen-lib.test.mjs`).
- **Fail ikut templat transaksi**: diimport seperti biasa; fail asal disimpan dan setiap rekod ada `fail` & `dokId`.
- **Fail lain** (lejar, Imbangan Duga dan sebagainya): semua helaian dipaparkan dan boleh disimpan sebagai rujukan. Tidak menyentuh akaun.
- **Templat TEKUN** (`tarikh, urusan, jumlah, pokok, caj, bayar, rujukan, catatan`): disemak dahulu, kemudian masuk `akaun/syarikat/jurnal/tekun-…` (Dr/Kr 2040; caj ke 6130). ID tetap, jadi import semula tidak berganda.
- **Penyata TEKUN (PDF)**: `baca-pdf.js` (pdf.js dalam `../vendor/pdfjs`, fail tidak keluar dari peranti). Setiap baris disemak dengan baki berjalan; jika tidak sepadan, import disekat. Pengguna pilih siapa menanggung bayaran (syarikat → 2040 / 6130 / 1070, pengarah → 2060, peribadi → rujukan sahaja). Pecahan pokok / caj / simpanan ialah anggaran ikut nisbah. Bayaran sebelum tarikh potong tidak diimport.
- Simpanan: maklumat dalam `akaun/syarikat/memo/imp-…`, isi fail dalam `akaun/pejabat/entri_dok/imp-…__n`. Pemilik & pegawai kewangan sahaja. Had 5 MB. Tiada perubahan Firestore Rules.

## Sebelum mengubah kod
1. Kerja dalam branch, kemudian pull request ke `main`. `main` terus menjadi versi live.
2. Jalankan ujian di akar repo: `node --test *.test.mjs`
3. Naikkan `app-versi` dan versi cache dalam `sw.js`.
4. Jangan simpan data peribadi, kata laluan atau kunci rahsia. Repo ini awam.

## Cadangan dan aduan
Guna [borang issue](https://github.com/alamhayyat20-collab/Mama-lion-hub/issues/new/choose). Issue boleh dibaca oleh sesiapa sahaja.
