# Kad WA — kad Lion Members dihantar automatik ke WhatsApp selepas daftar

Sebaik pelanggan didaftar sebagai Lion Members (**Order Baru di Kaunter / Geng Lion**, Akaun, atau **daftar sendiri** di Apps Pelanggan),
perkhidmatan kecil ini menghantar kad digital mereka ke WhatsApp pelanggan melalui
**WhatsApp Business Platform (Cloud API)** rasmi Meta — bukan pautan `wa.me` dan bukan WhatsApp Web.

- Cloud Scheduler memanggil `POST /jalan` setiap 2 minit → kad sampai dalam ~2 minit selepas daftar.
- Ahli **baharu**: didaftar selepas `MULA`, dalam `TETINGKAP_JAM` terakhir. Termasuk daftar sendiri (keputusan Dato' 26 Dis; `DAFTAR_SENDIRI=tidak` untuk kecualikan).
- Ahli **tertunggak** (senarai lama "Belum terima kad"): **mati secara lalai**. `TERTUNGGAK_SEHARI=100` (keputusan Dato') menghantar sehingga 100 sehari,
  hanya ahli yang datang / didaftar dalam `TERTUNGGAK_HARI` (180) terakhir, terbaharu dahulu, dalam `JAM_HANTAR` (lalai `9-21` waktu Malaysia).
  Kuota dikira dalam `kad_wa/harian` `{tarikh, bil, habis}` — bila tiada lagi calon, koleksi ahli tidak dibaca semula hari itu.
  Hidupkan **hanya selepas** ahli baharu berjalan lancar beberapa hari.
- Pelanggan yang memilih *tidak mahu WhatsApp* (`setujuWA: false` / `persetujuan.wa: false`) dan ahli yang kadnya sudah ditanda (manual / tanda / gagal) tidak dihantar.
- Berjaya → `ahli.kadDihantar = {masa, oleh: 'WhatsApp automatik', cara: 'api', status: 'dihantar', bil, mesejId}` (model `statusKad` apps) + rekod `ahli_log`; apps papar 🤖 Kad dihantar automatik, kemudian ✅ sampai / dibaca dari webhook.
- Gagal (cth nombor tiada WhatsApp) → ahli **kekal / kembali** ke senarai "Belum terima kad" (⚠ Kad gagal sampai, `kadDihantar.status = 'gagal'`), staf hantar manual.
- Ralat sementara (Meta sibuk / had kadar) → cuba lagi selepas 5, 10 minit (maks 3 cubaan).
- Token / templat bermasalah → pusingan berhenti, tiada ahli ditanda gagal; dicuba semula selepas dibaiki.
- Tiada mesej dihantar dua kali: setiap ahli dituntut dalam transaksi Firestore sebelum dihantar.
- `AKTIF` bukan `ya` → **mod cubaan**: hanya log "akan hantar", tiada mesej, tiada perubahan data.

## Bahagian Dato' di Meta (laluan nombor baharu, sekali sahaja)

1. **Meta Business portfolio** — <https://business.facebook.com> (guna yang sedia ada jika ada).
2. **App Meta** — <https://developers.facebook.com> → Create app → jenis *Business* → tambah produk **WhatsApp**. Ini mencipta WhatsApp Business Account (WABA).
3. **Nombor telefon** — tambah nombor di WhatsApp Manager. Nombor itu **tidak boleh sedang digunakan** dalam apps WhatsApp / WhatsApp Business.
   Cadangan: SIM baharu khas untuk kad automatik; nombor WhatsApp kedai sedia ada kekal untuk staf.
   (Guna nombor yang sama serentak dalam apps & API — "coexistence" — hanya melalui rakan kongsi Meta / BSP.)
   Sahkan nama paparan, cth *Mama Lion Car Wash*. Salin **Phone number ID**.
4. **Kaedah bayaran** — WhatsApp Manager → Payment settings (bil dalam MYR).
5. **Templat** — dicipta dalam konsol YCloud (WhatsApp → Templates) atau WhatsApp Manager:
   - Nama: `kad_lion_members` · Kategori: **Utility** · Bahasa: **Malay (ms)**
   - **Dihantar ke Meta 27 Dis 2026 melalui YCloud** (WABA 1664353588366342, portfolio Petunjuk Pictures). Body (3 isian, diluluskan Dato'):
     `Salam {{1}}, anda kini ahli Lion Members di {{2}}. No. ahli: {{3}}. Tekan butang di bawah untuk lengkapkan maklumat dan buka kad digital anda. Simpan mesej ini untuk rujukan. Terima kasih.`
     {{1}} nama · {{2}} cawangan · {{3}} no. ahli → `WA_PARAM=nama,cawangan,kod` (lalai).
     Contoh untuk Meta: `Ahmad`, `Mama Lion`, `SM-1A2B` (rekaan, bukan data pelanggan)
   - Butang **Visit website** → URL *Dynamic*: `https://alamhayyat20-collab.github.io/Mama-lion-hub/pelanggan/?k={{1}}`
     Teks butang: `Buka kad saya` · Contoh: `ABCDEFGHJKLMNPQRSTUVWXYZ`
   - Jangan tambah ayat promosi (diskaun, tawaran) — Meta akan tukar kategori ke *Marketing* (6× lebih mahal).
   - Jika ayat yang diluluskan ada isian lain, tetapkan env `WA_PARAM` ikut susunan {{1}}, {{2}}, … (pilihan: `nama`, `kod`, `cawangan`).
6. **Token kekal** — Business settings → Users → *System users* → Add (Admin) → Assign assets: app & WABA →
   *Generate token* dengan kebenaran `whatsapp_business_messaging` dan `whatsapp_business_management`, tamat: *Never*.
7. **App secret** — App → App settings → Basic → *App secret* (untuk mengesahkan webhook).
8. **(Disyorkan) Pengesahan perniagaan** — Business settings → Security Center. Tanpa pengesahan had ialah 250 pelanggan berbeza sehari; selepas disahkan 2,000.

Persetujuan pelanggan (syarat Meta): borang Order Baru (Kaunter & Geng Lion, PR #28) memaparkan notis
*"Dengan memberi no. telefon, pelanggan bersetuju didaftar sebagai Lion Members dan menerima kad ahli & makluman … melalui WhatsApp"*;
asas direkod dalam `ahli.persetujuan`, dan pilihan *tidak mahu WhatsApp* → `setujuWA: false`.

## Tiga laluan: nombor baharu (Meta terus) atau nombor kedai sedia ada (coexistence melalui YCloud atau 360dialog)

Kod yang sama menyokong ketiga-tiga laluan; pilih dengan env `WA_PENYEDIA`. Templat, senarai "Belum terima kad"
dan semua peraturan (MULA, mod cubaan, tiada pendua, cuba semula) sama. Laluan `meta` juga sesuai untuk **ujian dalaman
dengan nombor ujian rasmi Meta** (Phone number ID & token sementara dari app Meta, penerima dalam senarai dibenarkan).

| | `meta` (lalai) | `ycloud` (coexistence) | `360dialog` (coexistence) |
| - | - | - | - |
| Nombor | SIM baharu, atau nombor ujian Meta | Nombor WhatsApp kedai sedia ada, kekal dalam apps WhatsApp Business | Sama seperti YCloud |
| `WA_TOKEN` | Token kekal system user Meta | Kunci API YCloud (`X-API-Key`) | Kunci API 360dialog (`D360-API-KEY`) |
| Env lain | `WA_PHONE_ID` | `WA_DARI` = nombor WhatsApp kedai (cth `+6011…`) | — |
| `WA_APP_SECRET` | App secret Meta | *Signing secret* endpoint webhook YCloud | Tidak perlu |
| Webhook disahkan dengan | `X-Hub-Signature-256` | `YCloud-Signature` (HMAC, had 5 minit) | Header `X-Kunci` |
| Peristiwa webhook | `messages` (statuses) | `whatsapp.message.updated` | statuses (format Meta) |
| Yuran penyedia | Tiada | Pelan Free: tiada yuran bulanan (laman YCloud) | Regular €49 (US$59) sebulan setiap nombor |

Kesan coexistence pada WhatsApp kedai (YCloud & 360dialog), ikut syarat Meta: mesej kad muncul dalam chat apps kedai;
Senarai Siaran menjadi baca sahaja; peranti terpaut perlu dipaut semula; WhatsApp untuk Windows tidak disokong
(guna WhatsApp Web); apps telefon perlu dibuka sekurang-kurangnya setiap 13 hari. Kelayakan nombor diketahui semasa sambungan.

**Laluan YCloud — skrip sekali (disyorkan):** di Cloud Shell
```bash
git clone --depth 1 -b claude/project-thread-o4d5ax https://github.com/alamhayyat20-collab/Mama-lion-hub.git && cd Mama-lion-hub/kad-wa && bash sedia-ycloud.sh
```
Skrip `sedia-ycloud.sh` menjalankan langkah di bawah (API, akaun servis, rahsia, terbit MOD CUBAAN, Scheduler) dan selamat diulang.

**Laluan YCloud — perbezaan semasa menerbit (Cloud Shell, manual):**
1. Konsol YCloud → Developers → **API Keys**: salin kunci API. → **Webhooks**: tambah endpoint `…/webhook`
   (URL dipapar selepas `gcloud run deploy`), langgan **whatsapp.message.updated**, salin *signing secret*.
2. Templat `kad_lion_members` dicipta dalam konsol YCloud (WhatsApp → Templates) seperti langkah 5 di atas.
3. Terbit:
```bash
read -rsp "Kunci API YCloud: " T && printf '%s' "$T" | gcloud secrets create kadwa-token --data-file=- ; unset T; echo
read -rsp "Signing secret webhook YCloud: " S && printf '%s' "$S" | gcloud secrets create kadwa-app-secret --data-file=- ; unset S; echo
for s in kadwa-kunci kadwa-token kadwa-app-secret; do gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor; done
gcloud run deploy kad-wa --source . --region asia-southeast1 --service-account $SA --allow-unauthenticated \
  --set-secrets KAD_WA_KUNCI=kadwa-kunci:latest,WA_TOKEN=kadwa-token:latest,WA_APP_SECRET=kadwa-app-secret:latest \
  --set-env-vars WA_PENYEDIA=ycloud,WA_DARI=+60XXXXXXXXX,AKTIF=tidak,MULA=$(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --memory 256Mi --max-instances 1 --min-instances 0
```
(Jika endpoint webhook hanya boleh dibuat selepas URL ada: terbit dahulu tanpa `WA_APP_SECRET`, cipta endpoint, simpan secret, kemudian `gcloud run services update … --update-secrets WA_APP_SECRET=kadwa-app-secret:latest`.)

**Laluan 360dialog — perbezaan semasa menerbit (Cloud Shell):**
```bash
read -rsp "Kunci API 360dialog: " T && printf '%s' "$T" | gcloud secrets create kadwa-token --data-file=- ; unset T; echo
# tiada kadwa-app-secret; dalam 'for s in …' buang kadwa-app-secret
gcloud run deploy kad-wa --source . --region asia-southeast1 --service-account $SA --allow-unauthenticated \
  --set-secrets KAD_WA_KUNCI=kadwa-kunci:latest,WA_TOKEN=kadwa-token:latest \
  --set-env-vars WA_PENYEDIA=360dialog,AKTIF=tidak,MULA=$(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --memory 256Mi --max-instances 1 --min-instances 0
# webhook status (sekali): 360dialog hantar header X-Kunci kepada /webhook
URL=$(gcloud run services describe kad-wa --region asia-southeast1 --format='value(status.url)')
read -rsp "Kunci API 360dialog: " T && curl -sS -X POST https://waba-v2.360dialog.io/v1/configs/webhook \
  -H "D360-API-KEY: $T" -H 'content-type: application/json' \
  -d "{\"url\":\"$URL/webhook\",\"headers\":{\"X-Kunci\":\"$(gcloud secrets versions access latest --secret kadwa-kunci)\"}}"; unset T; echo
```
Jadual Cloud Scheduler sama untuk semua laluan.

## Kos

| Perkara | Anggaran |
| - | - |
| Mesej templat **Utility** ke nombor Malaysia | kira-kira **RM0.06 setiap mesej yang sampai** (kad kadar MYR Meta, berkuat kuasa 1 Apr 2026). Percuma jika pelanggan menghantar mesej kepada nombor itu dalam 24 jam sebelumnya. Mesej yang gagal sampai tidak dicaj. |
| Cth 30 ahli baharu sehari | ~RM1.70 sehari, ~RM50 sebulan |
| Cloud Run, Firestore | dalam kuota percuma bagi jumlah ini |
| Cloud Scheduler | 3 kerja percuma setiap akaun bil, kemudian US$0.10 sebulan setiap kerja |
| YCloud (pelan Free) | tiada yuran bulanan menurut laman YCloud; caj mesej Meta dibayar secara tambah nilai |
| 360dialog (laluan coexistence sahaja) | €49 sebulan setiap nombor; halaman harga 360dialog tidak menyebut caj tambahan untuk mesej Utility |

Kadar semasa: <https://developers.facebook.com/docs/whatsapp/pricing> (pilih Malaysia, MYR, Utility).

## Terbit ke Cloud Run (dari Cloud Shell) — kekal MATI sehingga dihidupkan

Buka <https://console.cloud.google.com/?cloudshell=true&project=lion-safari>:

```bash
git clone --depth 1 https://github.com/alamhayyat20-collab/Mama-lion-hub.git && cd Mama-lion-hub/kad-wa
gcloud config set project lion-safari
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com cloudscheduler.googleapis.com

# Akaun servis: baca & tulis Firestore (untuk tanda kad dihantar)
gcloud iam service-accounts create kad-wa --display-name="Kad WA (hantar kad ahli ke WhatsApp)"
SA=kad-wa@lion-safari.iam.gserviceaccount.com
gcloud projects add-iam-policy-binding lion-safari --member=serviceAccount:$SA --role=roles/datastore.user --condition=None

# Rahsia: kunci dalaman (rawak), token Meta & app secret (ditaip tersembunyi — tidak masuk sejarah shell)
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create kadwa-kunci --data-file=-
read -rsp "Token Meta: " T && printf '%s' "$T" | gcloud secrets create kadwa-token --data-file=- ; unset T; echo
read -rsp "App secret: " S && printf '%s' "$S" | gcloud secrets create kadwa-app-secret --data-file=- ; unset S; echo
for s in kadwa-kunci kadwa-token kadwa-app-secret; do gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor; done

# Terbit dalam MOD CUBAAN (AKTIF=tidak). Tukar 123456789 kepada Phone number ID dari Meta.
gcloud run deploy kad-wa --source . --region asia-southeast1 --service-account $SA --allow-unauthenticated \
  --set-secrets KAD_WA_KUNCI=kadwa-kunci:latest,WA_TOKEN=kadwa-token:latest,WA_APP_SECRET=kadwa-app-secret:latest \
  --set-env-vars WA_PHONE_ID=123456789,AKTIF=tidak,MULA=$(date -u +%Y-%m-%dT%H:%M:%SZ) \
  --memory 256Mi --max-instances 1 --min-instances 0

# Jadual setiap 2 minit
URL=$(gcloud run services describe kad-wa --region asia-southeast1 --format='value(status.url)')
gcloud scheduler jobs create http kad-wa-jalan --location asia-southeast1 --schedule="*/2 * * * *" --time-zone="Asia/Kuala_Lumpur" \
  --uri="$URL/jalan" --http-method=POST --headers="X-Kunci=$(gcloud secrets versions access latest --secret kadwa-kunci)" --attempt-deadline=120s
echo "Webhook: $URL/webhook"
```

`--allow-unauthenticated` hanya supaya Meta boleh menghantar webhook; `/jalan` ditolak (401) tanpa kunci, `/webhook` ditolak tanpa tandatangan Meta.

**Webhook (supaya mesej yang gagal sampai kembali ke senarai staf):** App Meta → WhatsApp → Configuration →
Callback URL `…/webhook`, Verify token = `gcloud secrets versions access latest --secret kadwa-kunci` → *Verify and save* →
langgan medan **messages**. App mesti dalam mod *Live* untuk menerima webhook sebenar.

**Semak mod cubaan:** Cloud Run → kad-wa → Logs: setiap ahli baharu tertulis `[cubaan] akan hantar kad …`.

## Terbit automatik dari GitHub (selepas persediaan sekali)

Selepas `sedia-ycloud.sh` dijalankan sekali, setiap perubahan dalam `kad-wa/` yang di-merge ke `main`
(selepas kelulusan Dato') diterbitkan automatik oleh `.github/workflows/deploy-kad-wa.yml`:
ujian `node --test` dahulu, kemudian `gcloud run deploy kad-wa --source .`.
Tetapan Cloud Run (AKTIF, MULA, WA_*, rahsia, akaun servis) **tidak diubah** oleh Action — hidup/mati kekal manual.
Boleh juga dijalankan manual: GitHub → Actions → "Terbit kad-wa (Cloud Run)" → Run workflow.

Akaun servis GitHub (`github-deploy@lion-safari`, secret `FIREBASE_SERVICE_ACCOUNT`) diberi:
`roles/run.sourceDeveloper`, `roles/serviceusage.serviceUsageConsumer`, dan
`roles/iam.serviceAccountUser` pada `kad-wa@` dan akaun servis Compute lalai (pembina) sahaja.

## Hidup / matikan

```bash
# HIDUPKAN — MULA = sekarang, supaya hanya pendaftaran selepas ini dihantar
gcloud run services update kad-wa --region asia-southeast1 --update-env-vars AKTIF=ya,MULA=$(date -u +%Y-%m-%dT%H:%M:%SZ)
# MATIKAN serta-merta
gcloud run services update kad-wa --region asia-southeast1 --update-env-vars AKTIF=tidak
# atau hentikan jadual
gcloud scheduler jobs pause kad-wa-jalan --location asia-southeast1
```

Tetapan lain (env): `TETINGKAP_JAM` (lalai 24 — ahli lebih lama dibiar untuk staf), `HAD_SEKALI` (lalai 20 sepusingan),
`CUBAAN_MAKS` (3), `WA_PENYEDIA` (`meta` / `ycloud` / `360dialog`), `WA_DARI` (YCloud), `WA_TEMPLAT` (`kad_lion_members`), `WA_PARAM` (`nama,cawangan,kod`), `WA_BAHASA` (`ms`), `WA_VERSI` (versi Graph API, lalai `v23.0`),
`DAFTAR_SENDIRI` (`ya`), `TERTUNGGAK_SEHARI` (0 = mati; keputusan Dato' 100), `TERTUNGGAK_HARI` (180), `JAM_HANTAR` (`9-21`).

```bash
# Hidupkan tertunggak (selepas ahli baharu stabil)
gcloud run services update kad-wa --region asia-southeast1 --update-env-vars TERTUNGGAK_SEHARI=100
```

## Fasa 3 — notis Free Wash automatik (v1.4.0, `fw.js`)

Hidup hanya bila **`AKTIF=ya` dan `FW_AKTIF=ya`**; tanpa `FW_MULA` tiada apa dibuat. Mod cubaan = log `[cubaan] akan hantar notis Free Wash …` sahaja.

| Notis | Bila | Templat Meta (Utility, ms) | Isian |
|---|---|---|---|
| **Layak** | Free Wash baharu daripada cop (sebab "Cop ke-N"), diperoleh selepas `FW_MULA`, dalam `FW_LAYAK_HARI` (3) hari, belum ditebus | `free_wash_layak` | {{1}} nama · {{2}} cop ke-N · {{3}} tarikh luput · butang URL `pelanggan/?k={{1}}` |
| **Peringatan** | Free Wash belum ditebus yang luput dalam `FW_INGAT_HARI` (14) hari; imbasan sekali sehari; had `FW_INGAT_SEHARI` (50) | `free_wash_peringatan` | {{1}} nama · {{2}} tarikh luput · butang URL |

- Dilangkau: ahli "tidak mahu WhatsApp", telefon tidak sah, Free Wash pindah kad lama (pelanggan di kaunter), sudah dinotis. Dalam `JAM_HANTAR` sahaja.
- Sekali sahaja setiap Free Wash setiap jenis (tuntutan transaksi). Gagal kekal = tidak dicuba lagi; ralat tetapan (cth templat belum lulus) = berhenti & dicuba semula.
- Env: `FW_AKTIF`, `FW_MULA`, `WA_TEMPLAT_FW`, `WA_TEMPLAT_INGAT`, `FW_INGAT_HARI`, `FW_INGAT_SEHARI`, `FW_LAYAK_HARI`, `FW_HAD_SEKALI`.

```bash
# HIDUPKAN notis Free Wash (selepas kedua-dua templat diluluskan Meta & kad ahli stabil)
gcloud run services update kad-wa --region asia-southeast1 --update-env-vars FW_AKTIF=ya,FW_MULA=$(date -u +%Y-%m-%dT%H:%M:%SZ)
# MATIKAN notis Free Wash sahaja
gcloud run services update kad-wa --region asia-southeast1 --update-env-vars FW_AKTIF=tidak
```

## Medan Firestore yang ditulis

- `ahli/{token}.kadDihantar` = `{masa, oleh: 'WhatsApp automatik', cara: 'api', status: 'dihantar' → 'sampai' / 'dibaca' / 'gagal', bil, mesejId, sebab?}` — dibaca oleh `statusKad()` dalam `pelanggan-lib.js`.
- `kad_wa/harian = {tarikh, bil, habis, dikemaskini}` — kuota tertunggak harian (Admin SDK; tiada perubahan Firestore Rules).
- `ahli/{token}.notisFW.{fwId}.{layak|ingat}` = `{status: 'menghantar' → 'dihantar' → 'sampai' / 'dibaca' / 'gagal-sampai', masa, mesejId?, sebab?}` — ditulis perkhidmatan ini sahaja.
- `kad_wa_mesej/{mesejId}` = `{ahliId, fwId, jenis, masa}` — untuk webhook status notis; `kad_wa/fw` (tanda air) & `kad_wa/fw_ingat` (imbasan harian).
- `tetapan_ahli/kadWa` = `{aktif, mula, tetingkapJam, daftarSendiri, fwAktif, versi, dikemaskini}` — dibaca apps untuk status 🤖 "Kad automatik" (T8); bila berubah / 6 jam sekali.
- `ahli/{token}.waAuto = {status, masa, cubaan, mesejId?, sebab?}` — keadaan dalaman perkhidmatan: `menghantar`, `dihantar`, `sampai`, `dibaca`,
`cuba-lagi`, `gagal`, `gagal-sampai`, `tidak-pasti`.

## Ujian

```bash
npm install && npm test   # Firestore & WhatsApp palsu — tiada sambungan ke Firebase, Meta, YCloud atau 360dialog
```

## Fasa 4 — 🔔 Notifikasi push Apps Lion Members (v1.5.0)
Percuma (Firebase Cloud Messaging). Bebas daripada WhatsApp — tidak bergantung `AKTIF`.

**Aliran:** pelanggan tekan **🔔 Hidupkan notifikasi** (tab Kad) → token FCM → `POST /push/daftar` → pelayan sahkan `ahli/{k}` → `ahli_push/{k}.peranti` (maks 3 peranti; Admin SDK sahaja, **tiada perubahan Firestore Rules**).
Setiap `/jalan`: ahli `dikemaskini` sejak tanda air (`kad_wa/push.wm`) yang ada `ahli_push` → sejarah terbaru (`masa` > `akhir`) → SATU notifikasi: ⭐ cop n/saiz · 🎉 dapat Free Wash · 🎁 Free Wash digunakan. Token mati dibuang automatik.

| Env | Nilai |
|---|---|
| `PUSH_AKTIF` | `tidak` (lalai) · `perintis` (telefon `PUSH_TELEFON` sahaja; butang dipapar hanya selepas buka apps dengan `?ujipush=1`) · `ya` |
| `PUSH_MULA` | ISO — sejarah sebelum ini tidak dinotis |
| `PUSH_VAPID` | Kunci **awam** Web Push (Firebase Console → Project settings → Cloud Messaging → Web Push certificates) |
| `PUSH_URL` | URL Cloud Run kad-wa (cth `https://kad-wa-689208481630.asia-southeast1.run.app`) |
| `PUSH_TELEFON` | Senarai telefon perintis, dipisah koma (60…) |
| `PUSH_ASAL` | Asal CORS dibenarkan (lalai `https://alamhayyat20-collab.github.io`) |

**Persediaan sekali (Cloud Shell):**
```
gcloud services enable fcm.googleapis.com fcmregistrations.googleapis.com firebaseinstallations.googleapis.com
gcloud projects add-iam-policy-binding lion-safari --member=serviceAccount:kad-wa@lion-safari.iam.gserviceaccount.com --role=roles/firebasecloudmessaging.admin
gcloud run services update kad-wa --region asia-southeast1 --update-env-vars PUSH_AKTIF=perintis,PUSH_MULA=<ISO>,PUSH_VAPID=<kunci awam>,PUSH_URL=<url>,PUSH_TELEFON=<60…,60…>
```
Jika kunci API web ada sekatan, benarkan *FCM Registration API* & *Firebase Installations API*.
iPhone: iOS 16.4+ dan apps dipasang ke Skrin Utama. Android Chrome: terus.
