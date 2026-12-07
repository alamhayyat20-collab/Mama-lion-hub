# LION CREW 2.0 dan LION PAROL

## Manual pengurusan

Gunakan Node.js 24 dan direktori stor ujian di luar repositori. Pelayan hanya mendengar pada antara muka loopback. Sediakan direktori dengan kebenaran fail terhad kepada pengendali ujian.

```powershell
$env:LION_DB = Join-Path $env:LOCALAPPDATA 'LionStaging/lion.sqlite'
New-Item -ItemType Directory -Force (Split-Path $env:LION_DB) | Out-Null
node lionparol/server/server.mjs
```

Buka [LION CREW](http://localhost:8787/lioncrew/) atau [LION PAROL](http://localhost:8787/lionparol/). Pilih port lain melalui LION_PORT jika diperlukan. Untuk ujian melalui proksi HTTPS khusus, tetapkan LION_HTTPS kepada 1 dan LION_ORIGIN kepada asal HTTPS yang tepat. Pelayan aplikasi kekal pada loopback. Jangan gunakan repositori statik GitHub Pages sebagai hos API.

Pengendali stor mewujudkan ID ujian melalui `node lionparol/server/provision.mjs ID PERANAN` dengan LION_PROVISION_PASSWORD ditetapkan melalui pengurusan rahsia tempatan. Peranan yang diterima ialah worker, manager dan officer. Kosongkan pemboleh ubah itu selepas penggunaan. Menetapkan semula kata laluan membatalkan sesi ID berkenaan. Operasi ini mengurus akaun ujian sahaja. Integrasi identiti dengan Apps Akaun memerlukan penyediaan project staging dan kontrak identiti yang diluluskan.

Daftar Draf di Pusat Dokumen dengan ID pegawai penerima yang telah disahkan. Semak butiran, luluskan, kemudian hantar. Pegawai yang ditetapkan boleh melihat dan mengesahkan penerimaan selepas penghantaran. Status direkodkan dalam log audit. Aliran dokumen biasa membenarkan pengurusan yang sama menjalankan semakan dan kelulusan. Pengesahan penggajian tiga pihak berasingan masih diperlukan.

Gunakan Lion Connect untuk membuka urusan dengan pegawai tertentu. Nombor rujukan dijana oleh aplikasi. Kedua-dua pihak boleh merekodkan maklum balas, dan pengurusan menutup urusan selepas tindakan selesai. Notifikasi dalam aplikasi menyenaraikan urusan terbuka, memo belum diterima dan dokumen yang menunggu penerimaan. Tab asrama dan keselamatan fasiliti menerima catatan manual. Pengurusan mesti memilih sendiri bukti yang layak dikongsi.

### Paparan data Apps Akaun dalam ujian

Operator boleh memasukkan salinan paparan yang telah disahkan melalui `node lionparol/server/import-readonly.mjs FAIL_JSON ID_PENGURUSAN`. Skrip menerima tatasusunan objek dengan medan id, kind, worker, title dan detail. Jenis yang diterima ialah profile, schedule, leave, salary, loan dan licence. Rekod schedule juga memerlukan workDate dalam format YYYY-MM-DD. ID pekerja mestilah sudah wujud dalam stor ujian. Gunakan ID sumber yang stabil. Import semula rekod yang sama selamat, manakala perubahan pada ID yang sama memerlukan semakan. Rekod sah yang dimasukkan sebelum kegagalan kekal tersimpan.

Gunakan `node lionparol/server/attach-pdf.mjs FAIL_PDF ID_PENGURUSAN RUJUKAN_REKOD` untuk melampirkan satu PDF sehingga 20 MB kepada rekod salary, connect atau dokumen yang masih draf. Muat turun dilindungi oleh skop rekod, dinyahcache dan direkodkan dalam audit. Untuk penyata gaji, sediakan salinan yang sudah muktamad dari sumber yang sah. Portal ini menyimpan dan menyampaikan fail tersebut tanpa membuat pengeposan kewangan.

## Manual pekerja

Buka LION CREW dan log masuk menggunakan ID ujian yang diberikan. Pilih Jadual kerja, masukkan tarikh rujukan dan pilih paparan harian, mingguan atau bulanan. Pilih Punch Card dan tekan Punch In pada permulaan kerja. Apabila selesai, gunakan Punch Out. Pastikan rekod muncul selepas setiap tindakan.

Pilih Pendahuluan gaji untuk memohon dan nyatakan amaun serta tujuan dalam butiran. Gunakan Laporan insiden untuk merekodkan fakta atau menambah penjelasan. Gunakan Komunikasi dan kebajikan untuk permintaan susulan. Untuk memo, pilih Sahkan penerimaan. Tab Gaji menyediakan pautan PDF jika pengurusan telah melampirkannya.

Pada pelayar yang menyokong PWA, gunakan pilihan pemasangan pelayar atau Tambah ke Skrin Utama. Halaman dan aset aplikasi tersedia untuk dipasang melalui localhost atau HTTPS. Log masuk, rekod dan mutasi memerlukan sambungan ke pelayan. Log keluar selepas selesai menggunakan peranti yang dikongsi.

## Pengujian dan rollback

Jalankan `node --test lionparol/server/portal.test.mjs` dari akar repositori. Ujian menggunakan stor sementara dan menyemak manifest, aset PWA, log masuk, pengasingan sesi, akses rekod, aliran dokumen, memo, julat jadual, pendahuluan, muat turun fail dan transaksi Punch Card. Semak pemasangan sebenar pada peranti sasaran sebelum penerbitan.

Sandaran kod asas dalam bundle merangkumi commit 4995c99c3ed5d69527c77492731ac98b59fe5a81. Untuk rollback, hentikan pelayan staging dan jalankan semula versi staging yang diketahui baik daripada checkout berasingan. Untuk mengundur perubahan dalam branch pembangunan bersama, gunakan git revert pada commit pembangunan. Simpan stor ujian sebagai salinan berasingan selepas menghentikan pelayan, termasuk fail WAL dan SHM jika wujud. Pulihkan salinan yang serasi hanya ke stor ujian.

## Baki sebelum penerbitan

- Sambungan Firebase staging, pengesahan Apps Akaun, sumber data berstruktur dan pemetaan ID yang disahkan.
- Penjanaan slip rasmi ORIGINAL dan COPY serta Summary Salary Detail, pengesahan RECORDED BY → CHECKED BY → APPROVED BY, pengiraan statutori yang disahkan, penyelarasan kewangan dan cetakan pukal. Fail rujukan rasmi diperlukan untuk semakan reka letak.
- Pusat dokumen lengkap dengan penjanaan templat, penapis arkib, akses per dokumen yang boleh ditadbir dan pemberitahuan luar aplikasi.
- Penempatan OBB berstruktur, kapasiti asrama, pengaktifan melalui Apps Akaun dan pengesahan tempoh lesen oleh pegawai berkuasa.
- Bukti insiden dengan pengesahan khusus, integrasi kesihatan peralatan Lion Watch dan semakan sumber NDPR dalam persekitaran ujian.
- Staging HTTPS untuk peranti luar, ujian pemasangan Android, iPhone dan komputer, serta regression test interaktif pada sistem lama.
