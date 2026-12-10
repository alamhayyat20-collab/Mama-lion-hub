# 🦁 Lion Crew — Mama Lion & Lion King

Apps peserta OBB (**PBSL / CSI**) Mama Lion dan Lion King. Dalaman Mama Lion sahaja.

- **Kod dikongsi dengan Apps Pekerja**: halaman ini memuatkan `../pekerja/app.js`. Mod Lion Crew dikesan daripada laluan URL (`/lioncrew/`). Pembetulan pada Apps Pekerja terus sampai ke Lion Crew.
- **ID & PIN sama seperti Apps Pekerja**, dicipta di Apps Akaun → 👷 Pekerja.
- **Peserta** = staf aktif yang Program OBB-nya **PBSL** atau **CSI** dalam Apps Akaun. Akaun menyalin kod program sahaja ke `lionsafari/mama-lion/staf/{id}.obb` (tarikh & rujukan OBB kekal dalam `akaun/{c}/pekerja`, pemilik / Admin Gaji sahaja). ID lain ditolak: "bukan peserta Lion Crew".
- **Telefon**: akaun telefon pekerja yang sama (`pekerja@mamalion.app`). Telefon yang sudah disediakan untuk Apps Pekerja terus boleh guna Lion Crew. Sesi ID berasingan (`lc_pk_sesi_pekerja:*`).
- **Fasa 1 (10 Dis 2026)**: fungsi sama seperti Apps Pekerja — selfie punch in/out, roster, permohonan, slip gaji sendiri, info/memo, arahan & queue ikut kuasa. Rekod masuk ke koleksi yang sama (`kakitangan/{c}/…`) supaya gaji & log harian di Akaun kekal satu.
- **Seterusnya**: CHECKERS (≤2, dilantik melalui Lion Parol, masa global 07:00 / 19:00), markah prestasi A–D, tempoh lesen OBB, mesej dengan status baca / pengesahan, kemudian dashboard **Lion Parol** (staf dalaman berkuasa).

Ujian: `node --test pekerja/login-flow.test.cjs` (termasuk 3 ujian Lion Crew).
