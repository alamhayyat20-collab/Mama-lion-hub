# Issue #1 — Audit Fasa 0

Tarikh: 10 Disember 2026. Baseline operasi: `b1b38f909720f80c880a71f73b1953aa4a0cd931`.
Spesifikasi: https://github.com/alamhayyat20-collab/Mama-lion-hub/issues/1

## Skop dan kaedah

Audit kod sumber sahaja: `pekerja/`, `akaun/`, `lionsafari/`, modul kongsi, Firestore rules dan workflow. Tiada bacaan dokumen peribadi operasi, login pengguna sebenar, ujian tulis Firebase, deploy, perubahan rules atau perubahan `main`. Ujian pengasingan login sedia ada dijalankan dengan identiti sintetik. Tiada data peserta sebenar disalin ke dokumen ini.

Arahan pemilik terkini meminta branch kerja dan PR untuk Issue #1. Ia digunakan untuk kerja terasing ini; arahan studio tidak digunakan sebagai kebenaran untuk mengubah operasi produksi. Projek Firebase studio tidak dianggap staging Crew/Parol.

## Apa yang benar-benar wujud

| Keperluan | Bukti kod | Penilaian |
|---|---|---|
| Login telefon dan ID/PIN | `pekerja/index.html:144–180, 229–327` | Sesi Firebase bernama `apps-pekerja` berasingan daripada Akaun. Hash PIN dibandingkan di pelayar; bukan pengesahan pekerja individu pada pelayan. |
| Kuasa individu | `pekerja-lib.js:107–140`, `akaun/index.html:2225–2311` | MO dan suis kuasa wujud. HR/Manager ialah beberapa subkuasa. Jangan anggap satu peranan memberi semua kuasa. |
| Selfie, masa dan lokasi | `pekerja/index.html`, `pekerja-lib.js:187` | Kamera, lokasi dan `serverTimestamp` digunakan. `capGambar` memampatkan imej; ia tidak memenuhi keperluan foto CHECKERS asal. |
| Jadual, OT, permohonan | `pekerja-lib.js:205–518`, `pekerja/index.html:330–369` | Pembacaan data dan aliran pengurusan wujud; skop mesti dikunci semula di pelayan. |
| Slip gaji diri | `pekerja/index.html` dan `pekerja-lib.js:640–685` | UI menapis staf, rules gaji tidak mengikat pekerja individu. Pengiraan gaji muktamad kekal Apps Akaun. |
| Mesej dan tugasan | `pekerja/index.html:494–572`, `akaun/index.html:2719–2880` | Mesej individu/kumpulan, flag dibaca, status tugas wujud. Tiada replikasi transaksi Parol atau audit append-only menyeluruh. |
| Queue dan progress | `lionsafari/index.html:228, 830–853, 1639, 2173`, `kaunter-lib.js` | Sumber rekod operasi wujud. Status Menunggu/Cuci/Kering/QC/Siap/Selesai, bukan kiraan kereta fizikal. |
| Ringkasan Lion Watch | `lionsafari/index.html:830–853` | Mengandungi jualan, jumlah order dan identiti pekerja. DILARANG dikongsi terus kepada Parol. |
| Program peserta | `akaun/index.html:2248–2251, 2311` | Medan `info.obb` menggunakan PBSL/CSI/Lain-lain. Perlu pemetaan enrolmen sah; jangan infer program daripada nama, role atau medan bebas. |
| CHECKERS, dua pelantikan, sesi global | Tiada implementasi pada baseline `main` | Baharu; memerlukan stor transaksi, kamera asal dan penetapan pemilik. |
| Masuk Lion Parol dan ACL pegawai | Tiada implementasi pada baseline `main` | Baharu; satu identiti, butang/kuasa masuk tidak memberikan semua akses data. |

Line references refer to the audited baseline, not future revisions.

## Penemuan akses yang menghalang integrasi terus

1. **Identiti pekerja tidak terikat pada token.** `firestore.rules:6–12` mengenal pasti dua akaun telefon bersama. `olehKuasa()` pada baris 173–175 menggunakan `request.resource.data.olehId`. Pemalsuan ID tidak disekat dengan ikatan UID pekerja dalam fungsi itu.
2. **Bacaan merentas staf.** Rules gaji baris 39–49, kehadiran baris 364–373 dan mesej baris 449–459 membenarkan akaun telefon bersama membaca rekod. Penapis UI bukan jaminan pemilikan data.
3. **Dalaman terlalu luas.** `dalaman()` dan catch-all `lionsafari/{cawangan}/{document=**}` serta `kakitangan/{cawangan}/{document=**}` membenarkan akses berdasarkan akaun terautentikasi yang bukan akaun telefon/CCTV. Pemeriksaan UI pemilik tidak menggantikan ACL backend.
4. **Audit belum immutable.** Rekod log dan jam menggunakan gabungan masa peranti/pelayan; terdapat laluan tulis luas untuk pengguna dalaman. Perlu append-only transaksi dan before/after yang tidak mengandungi rahsia/PII pelanggan.
5. **Revocation di UI belum revocation token individu.** Listener boleh menutup UI apabila `aktif` berubah, tetapi akaun telefon dan PIN bukan sesi individu pada pelayan.

Ini penemuan statik, bukan demonstrasi eksploitasi. Rules produksi tidak diubah atau diuji dengan akses tidak dibenarkan.

## Staging terdahulu bukan integrasi yang telah siap

Branch `lion-crew-parol-dev`, commit `cd2dba6`, mempunyai portal Node/SQLite, akaun ujian `worker/manager/officer`, rekod generik dan import salinan data. `lionparol/server/store.mjs` memprovisikan kata laluan berasingan dan menyimpan salinan rekod. Ini berguna sebagai bukti aliran ujian terdahulu tetapi bercanggah dengan syarat terkini: ID/PIN sedia ada, sumber berautoriti dan tiada salinan pangkalan data operasi berasingan. Jangan merge branch itu secara pukal atau menganggap identitinya produksi.

## Enam kumpulan kuasa — subkuasa berasingan

| Kumpulan | Sumber sedia ada | Had integrasi baharu |
|---|---|---|
| SALE/MO | `mo` | Cipta order sendiri; bukan kutipan wang, pelanggan penuh atau diskaun. |
| Free Wash | `kuasa.freewash` | Tebus yang dibenarkan sahaja; bukan pentadbiran ahli. |
| Promosi | `kuasa.promosi` | Sunting bahan; bukan hantar hebahan atau akses senarai pelanggan. |
| Bank-in | `kuasa.bankin` | Serah bukti; bukan sahkan bank-in atau lihat semua kewangan. |
| Hebahan | `kuasa.hebahan` | Hantar kempen diluluskan; bukan eksport telefon atau cipta kempen sendiri. |
| HR/Manager | `hadir/lulus/roster/advance/pindaJam/chat/info/urus` | Setiap subkuasa diperiksa sendiri; tiada gaji, P&L atau keputusan potongan automatik. |

Nilai kuasa lama tidak diubah oleh audit. Paparan baharu default hidden dan tidak memberi kuasa melalui role, URL atau status OBB.

## BLOCKED sebelum integrasi sebenar

- Projek staging Crew/Parol, operator ujian dan hos backend khusus belum disahkan. Jangan guna `lion-safari` produksi atau Firebase studio untuk ujian tulis.
- Mekanisme dipercayai yang mengesahkan ID/PIN sedia ada di pelayan dan memetakan sesi kepada staf individu belum tersedia pada `main`. Ia mesti menyemak status, aplikasi dibenarkan, versi sesi, rate limit dan revocation setiap permintaan.
- Kontrak enrolmen peserta, ACL pegawai, kumpulan CHECKERS dan stor foto asal/retention perlu ditetapkan di staging. Tiada inferens automatik atau penilaian AI individu.

Asas policy dan projection boleh dibina/diuji dengan repositori sintetik. Sambungan live, UI peserta dengan data sebenar dan deploy mesti kekal BLOCKED sehingga backend identiti dan staging disahkan.
