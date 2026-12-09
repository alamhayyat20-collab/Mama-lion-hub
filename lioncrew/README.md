# Lion Crew — Issue #1, Fasa 1A

Status: **asas pelayan untuk semakan; integrasi live BLOCKED**. Ini bukan portal pekerja yang telah siap atau deploy. Branch berasaskan main semasa, bukan pangkalan data salinan staging lama.

Jalankan ujian dengan Node.js 24: `node --test lioncrew/server/*.test.mjs`.

`access.mjs` memerlukan resolver sesi ID/PIN yang telah disahkan di pelayan dan pembaca authority Apps Akaun yang dipercayai. Data authority mesti dipetakan oleh backend: UID, staffId, active, apps, permissions, version, workerIds dan programmes. Body permintaan tidak boleh menjadi sumber authority. Kegagalan adapter mesti menghasilkan penolakan/503 pada HTTP boundary, bukan fallback akaun bersama. Tiada endpoint HTTP atau sambungan Firebase diberikan dalam tranche ini.

`legacyCapabilities` ialah cadangan pemetaan subkuasa lama untuk semakan pemilik; ia tidak memberikan kuasa secara automatik dan tidak mengubah dokumen operasi. `Admin`, `Manager` atau enrolmen OBB tidak memberikan akses kewangan/pelanggan secara tersirat. Masuk Parol dan tindakan di dalamnya ialah dua kebenaran berasingan.

`queue.mjs` membaca rekod sumber melalui adapter pelayan dan menghasilkan allowlist dua cawangan. Hari operasi berganti 04:00 Malaysia. Kiraan ialah rekod kaunter, bukan pengesanan kenderaan fizikal. Batal/latihan dikecualikan secara jelas, order aktif hari terdahulu kekal kelihatan tetapi tidak menambah jumlah daftar hari ini. `photoId` hanya rujukan legap; endpoint foto berasingan mesti mengesahkan ACL, meredaksi metadata dan tidak mengembalikan URL stor awam/token. Jangan sambung terus `lionwatch_ringkas` kerana mengandungi RM dan identiti pekerja.

`checkers.mjs` mengikut Issue #4: pegawai dengan kuasa `checkers.assign` melalui Parol mengganti senarai global maksimum dua peserta aktif. Satu peserta dibenarkan; senarai kosong membatalkan semua pelantikan. Akaun, pemilik tanpa peranan pegawai dan peserta tidak boleh melantik. Setiap perubahan merekod sebab, identiti, masa pelayan dan before/after dalam transaksi adapter. Apps Akaun kelak menerima rekod/audit untuk pemantauan sahaja.

Sesi global berversi asal ialah 07:00/19:00. Foto asal dan hash duplikasi dikekalkan. Adapter transaksi mesti membuat rollback atas ralat, menyimpan original tanpa overwrite dan menguatkuasakan audit append-only pada stor sebenar. `consumeCapture` mesti menerima receipt server sekali guna, terikat kepada UID, kumpulan, cawangan, slot, versi sesi dan tarikh luput. Ia tidak boleh mengambil flag `camera/original` atau timestamp daripada body sebagai bukti kamera. Byte signature/size guard di sini bukan decoder imej penuh: endpoint upload kelak mesti mengesahkan format/dimensi dan pengendalian metadata yang selamat. Kamera web standard sahaja tidak membuktikan asal kamera secara kriptografi.

Jendela awal/lewat CHECKERS belum ditetapkan pemilik; kod merekod masa sebenar dan waktu dijadualkan tanpa membuat keputusan disiplin atau penalti. Dua slot global bukan jadual berasingan bagi cawangan. CHECKERS yang berhenti/ditarik keluar ditolak pada permintaan seterusnya; pegawai berkuasa melantik pengganti melalui Parol.

Pelaksanaan UI Apps Pekerja sedia ada, adapter sebenar, endpoint kamera/foto, komunikasi beroutbox dan screenshot E2E belum selesai. Tiada rekod operasi disalin. Rujuk `docs/lion-crew-parol/` untuk audit dan pelan fasa.
