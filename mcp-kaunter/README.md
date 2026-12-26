# MCP Kaunter — custom connector Claude (BACA SAHAJA)

Pelayan MCP kecil yang membolehkan Claude membaca data Kaunter (Mama Lion & Lion King).
Ia **tidak boleh menulis** apa-apa: akaun servisnya hanya ada peranan `Cloud Datastore Viewer`.

## Alat (tools)

| Alat | Fungsi |
| - | - |
| `ringkasan_jualan_hari` | Jualan, kenderaan, kaedah bayaran, pakej, status Tutup Kaunter bagi satu hari |
| `ringkasan_jualan_julat` | Jualan bagi julat tarikh (maks 62 hari), pecahan ikut hari, ahli vs bukan ahli |
| `queue_semasa` | Kenderaan aktif & masa menunggu |
| `order_tertunggak` | Order aktif dari hari sebelumnya (punca Tutup Kaunter tersekat) |
| `status_tutup_kaunter` | Status & jumlah Tutup Kaunter (lalai 7 hari) |
| `cari_ahli` | Ahli Safari Members ikut plat: cop, Free Wash, lawatan |
| `kad_belum_dihantar` | Bilangan ahli yang kad digitalnya belum dihantar (sama seperti butang 📋 Belum terima kad di kaunter), ikut cawangan: jumlah, baharu 7 hari, lewat > 2 jam, rekod lama MONZ. Bilangan sahaja |
| `ringkasan_ahli` | Ringkasan Safari Members (sama seperti 📊 Dashboard di kaunter): jumlah ahli ikut cawangan utama, ahli baharu hari ini / 7 hari / bulan ini, kad belum dihantar, aktif 30 hari vs senyap, hampir Free Wash, Free Wash belum ditebus & ditebus bulan ini. Bilangan sahaja. Logik dalam `ringkasan-ahli.js` (dikongsi dengan kaunter) |
| `ringkasan_akaun_julat` | Dari apps Akaun: jualan, pembelian, belanja (+ petty cash keluar), untung, ikut kategori & ikut hari (maks 62 hari) |

**PDPA:** token kad ahli, IC, e-mel, tarikh lahir dan butiran bayaran staf tidak pernah dipulangkan. Telefon disorok (`6012****789`). Data mod latihan diabaikan.

## Terbit ke Cloud Run (sekali sahaja, dari Cloud Shell)

Buka <https://console.cloud.google.com/?cloudshell=true&project=lion-safari> dan tampal blok ini:

```bash
git clone --depth 1 https://github.com/alamhayyat20-collab/Mama-lion-hub.git && cd Mama-lion-hub/mcp-kaunter
gcloud config set project lion-safari
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com artifactregistry.googleapis.com

# Akaun servis BACA SAHAJA
gcloud iam service-accounts create mcp-kaunter --display-name="MCP Kaunter (baca sahaja)"
SA=mcp-kaunter@lion-safari.iam.gserviceaccount.com
gcloud projects add-iam-policy-binding lion-safari --member=serviceAccount:$SA --role=roles/datastore.viewer --condition=None

# Kunci rahsia (64 aksara rawak) dalam Secret Manager
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create mcp-kunci --data-file=-
gcloud secrets add-iam-policy-binding mcp-kunci --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor

# Terbit
gcloud run deploy mcp-kaunter --source . --region asia-southeast1 --service-account $SA \
  --allow-unauthenticated --set-secrets MCP_KUNCI=mcp-kunci:latest \
  --memory 256Mi --max-instances 2 --min-instances 0

# Papar URL & kunci (salin kedua-duanya)
echo "URL: $(gcloud run services describe mcp-kaunter --region asia-southeast1 --format='value(status.url)')/mcp"
echo "KUNCI: $(gcloud secrets versions access latest --secret mcp-kunci)"
```

Jika ditanya *"create Artifact Registry repository?"* jawab `Y`.
`--allow-unauthenticated` hanya membuka URL; setiap permintaan tetap ditolak (401) tanpa kunci.

## Tambah di Claude

Borang custom connector claude.ai tiada ruang header `Authorization`, jadi kunci diletak dalam URL.

1. claude.ai → **Settings → Connectors** → **Add custom connector**.
2. Nama: `Kaunter Lion Safari`. URL: `https://mcp-kaunter-….run.app/mcp/<KUNCI>` (kunci 64 aksara dari Secret Manager → `mcp-kunci`). Tiada OAuth / tiada log masuk.
3. **Add** → **Connect**. Uji: *"Berapa jualan Mama Lion hari ini?"*

⚠ URL penuh itu **rahsia** — jangan kongsi, jangan tampal dalam chat atau repo. Jika bocor, tukar kunci (lihat bawah).
Cara lain (klien lain, cth Claude Code): `…/mcp` + header `Authorization: Bearer <KUNCI>`.

## Kemas kini / tukar kunci

- Kod baharu: dalam Cloud Shell `cd Mama-lion-hub && git pull && cd mcp-kaunter`, kemudian ulang arahan `gcloud run deploy …` sahaja.
- Tukar kunci (jika bocor): `openssl rand -hex 32 | tr -d '\n' | gcloud secrets versions add mcp-kunci --data-file=-`, kemudian ulang `gcloud run deploy …` dan kemas kini kunci dalam Claude.
- Hentikan terus: `gcloud run services delete mcp-kaunter --region asia-southeast1`.

## Ujian

```bash
npm install && npm test   # Firestore palsu, tiada sambungan ke Firebase
```
