# ARAHAN PEMILIK DILULUSKAN — LION CREW 2.0 & LION PAROL (10 Disember 2026)

**Arahan kepada Codex:** Laksanakan pembangunan berfasa dalam repo ini, rujuk Issue #1 serta PR #2 dan draft PR #3; elakkan kerja pendua. Ini ialah spesifikasi terkini yang menggantikan arahan lama jika bercanggah. **Kelulusan spesifikasi bukan kelulusan merge/deploy/ubah Firebase produksi.**

## Prinsip tanpa gangguan
- Kekalkan semua fungsi dan data Apps Akaun, Apps Pekerja, Apps Kaunter/Lion Queue, Lion Watch dan aplikasi lain.
- Lion Crew 2.0 mesti **mengikut format, UI, aliran dan fungsi Apps Pekerja sebenar**, dengan tambahan khusus OBB/CSI. Kekalkan enam kuasa pilihan Apps Pekerja (SALE/MO, Free Wash, Promosi, Bank-in, Hebahan, HR/Manager) hanya bagi pengguna yang diberikan kuasa.
- Gunakan branch pembangunan/PR; jangan merge main, deploy produksi, ubah Firebase Rules atau padam data tanpa kelulusan berasingan. Firebase produksi sasaran ialah `lion-safari`; bina/uji menggunakan data sintetik dan staging selamat terlebih dahulu.

## Lion Crew
- ID peserta individu, selfie Punch In/Out dengan masa/lokasi dan rekod mengikut format Apps Pekerja; jadual kerja, cuti, OT, permohonan, slip gaji individu, memo, Queue, komunikasi dan kuasa pilihan yang berkenaan.
- Tambah CHECKERS berkumpulan, markah prestasi, tempoh lesen OBB/CSI, laporan, komunikasi dua hala dengan Parol, status baca/pengesahan arahan.
- Hanya rekod OBB/CSI dihantar kepada Parol; kehadiran pekerja biasa kekal tertutup.

## Lion Parol
- Dashboard memaparkan **semua nama OBB/CSI berdaftar**, carian ID/nama/kumpulan/cawangan; profil setiap individu mengandungi laporan dan sejarah kedatangan, selfie Punch In/Out, jadual, markah, tempoh lesen, slip gaji.
- Tab dashboard: peserta, jadual kerja, kehadiran selfie, CHECKERS, prestasi/lesen, slip gaji pukal, jumlah kenderaan semasa, mesej/arahan.
- Data Queue daripada Apps Kaunter untuk Mama Lion dan Lion King: bilangan menunggu, diproses, siap belum bayar, siap dibayar, jumlah didaftarkan; nombor plat/gambar jika dibenarkan. **Jangan dedahkan nama, telefon, keahlian pelanggan atau nilai RM**. Jumlah didaftarkan bukan jumlah kenderaan fizikal di premis.
- Akses keseluruhan peserta/slip pukal hanya kepada pegawai Parol yang diberi kuasa penuh; pengguna Apps Pekerja yang diberi akses Parol terhad kepada kebenaran sebenar.

## CHECKERS — pembetulan muktamad
- **Pelantikan, pembatalan dan pertukaran CHECKERS dibuat oleh pegawai berkuasa melalui Lion Parol, bukan Apps Akaun.** Maksimum **dua CHECKERS aktif** serentak.
- **Masa checking GLOBAL** untuk semua kumpulan/cawangan, asal **07:00 dan 19:00**; pegawai Parol berkuasa boleh ubah dengan rekod audit sebelum/selepas, identiti dan sebab.
- Butang CHECKERS dalam Lion Crew hanya aktif untuk peserta dilantik. Gambar kumpulan diambil menggunakan kamera dalam app (bukan galeri); simpan foto asal, cap masa sebenar, ID CHECKERS, kumpulan/sesi, semakan nama dan amaran pendua. Sediakan laporan/cetakan A4. Apps Akaun menerima rekod dan audit untuk pemantauan.

## Markah prestasi — diluluskan
- **A 90–100 (Cemerlang), B 75–89 (Baik), C 60–74 (Perlu penambahbaikan), D 0–59 (Perlu tindakan susulan)**.
- Penilaian positif/negatif berdasarkan disiplin, kehadiran, ketepatan masa, kerjasama, kebersihan, arahan dan sikap; log penilai, masa, sebab, bukti dan sejarah. Peserta boleh lihat markah sendiri dan beri penjelasan; pengesahan akhir oleh pengurusan berkuasa.

## Slip gaji — arahan muktamad
- **Apps Akaun sahaja** menyediakan, mengesahkan dan menghantar slip gaji rasmi menggunakan templat rasmi yang telah dibekalkan pemilik. Jangan reka templat baharu tanpa rujukan fail asal.
- Apps Pekerja dan Lion Crew menerima **slip individu sendiri** untuk lihat/muat turun/cetak.
- Lion Parol menerima **semua slip OBB/CSI secara pukal** untuk tatapan/muat turun/cetakan sahaja, tertakluk akses pegawai berkuasa penuh. **Tiada pengiraan, pindaan, kelulusan atau pemprosesan gaji dalam Parol**.

## CCTV — pembatalan muktamad
- **Buang/batalkan sepenuhnya paparan atau integrasi CCTV/Lion Watch dalam Lion Parol.** Jangan ganggu Lion Watch sedia ada. Kamera selfie dan CHECKERS kekal.

## Keselamatan, penyepaduan, UAT
- Periksa identiti/data sebenar dan kontrak adapter; server-side role checks, least privilege, audit semua perubahan penting, komunikasi dan akses slip; jangan dedahkan data peribadi, kunci, kata laluan atau dokumen gaji dalam repo awam.
- Uji fungsi, regresi Apps Akaun/Pekerja/Kaunter, akses silang peranan, kamera, A4, cetakan pukal, Android/iPhone/PC dan integrasi staging.
- Beri kemas kini berfasa dalam Issue #1 dan PR: fail berubah, ujian lulus/gagal, blocker, bukti UAT, pautan demo staging jika tersedia. **Jangan dakwa siap hanya berdasarkan UI atau ujian sintetik.**

**Tindakan segera Codex:** audit status PR #2/#3 dan branch, senaraikan jurang berbanding arahan ini, teruskan implementasi selamat dan buka/kemas kini draft PR; minta kelulusan hanya pada tindakan berisiko terhadap produksi.
