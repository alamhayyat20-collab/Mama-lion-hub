#!/usr/bin/env bash
# =====================================================================
# sedia-ycloud.sh — persediaan SEKALI Kad WA (laluan YCloud) di Cloud Shell, projek lion-safari.
#   Jalankan dari folder kad-wa:   bash sedia-ycloud.sh
#   • Selamat diulang: sumber yang sudah wujud dilangkau.
#   • Terbit dalam MOD CUBAAN (AKTIF=tidak) — tiada mesej WhatsApp dihantar.
#   • Kunci API YCloud ditaip/ditampal TERSEMBUNYI oleh Dato'/Datin (tidak dipapar, tidak masuk sejarah shell).
#     Tekan Enter tanpa menaip untuk simpan nilai sementara dan tambah kemudian:
#       read -rsp "Kunci API YCloud: " T && printf '%s' "$T" | gcloud secrets versions add kadwa-token --data-file=- ; unset T
#   • Signing secret webhook YCloud ditambah kemudian (selepas URL webhook didaftarkan di YCloud).
# =====================================================================
set -euo pipefail
PROJEK=lion-safari
KAWASAN=asia-southeast1
SA=kad-wa@${PROJEK}.iam.gserviceaccount.com
NOMBOR_KEDAI=+601169479423

gcloud config set project "$PROJEK" >/dev/null
echo "== 1/6 Hidupkan API (Cloud Run, Build, Secret Manager, Artifact Registry, Scheduler)"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com \
  artifactregistry.googleapis.com cloudscheduler.googleapis.com

echo "== 2/6 Akaun servis kad-wa (Firestore sahaja)"
gcloud iam service-accounts describe "$SA" >/dev/null 2>&1 || \
  gcloud iam service-accounts create kad-wa --display-name="Kad WA (hantar kad Lion Members ke WhatsApp)"
# Akaun servis baharu mengambil masa untuk tersebar — cuba semula sehingga 6 kali
for i in 1 2 3 4 5 6; do
  gcloud projects add-iam-policy-binding "$PROJEK" --member="serviceAccount:$SA" --role=roles/datastore.user --condition=None >/dev/null 2>&1 && break
  echo "  menunggu akaun servis tersebar ($i)…"; sleep 10
done

echo "== 3/6 Rahsia di Secret Manager"
ada(){ gcloud secrets describe "$1" >/dev/null 2>&1; }
ada kadwa-kunci || openssl rand -hex 32 | tr -d '\n' | gcloud secrets create kadwa-kunci --data-file=-
if ! ada kadwa-token; then
  read -rsp "Tampal kunci API YCloud (tersembunyi; Enter = tambah kemudian): " T; echo
  printf '%s' "${T:-BELUM-DITETAPKAN}" | gcloud secrets create kadwa-token --data-file=-; unset T
fi
ada kadwa-app-secret || printf '%s' 'BELUM-DITETAPKAN' | gcloud secrets create kadwa-app-secret --data-file=-
for s in kadwa-kunci kadwa-token kadwa-app-secret; do
  gcloud secrets add-iam-policy-binding "$s" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor >/dev/null
done

echo "== 4/6 Terbit kad-wa ke Cloud Run (MOD CUBAAN, AKTIF=tidak)"
# Kekalkan MULA sedia ada jika diterbit semula (ahli sebelum MULA tidak dianggap 'baharu')
MULA=$(gcloud run services describe kad-wa --region "$KAWASAN" --format=json 2>/dev/null | python3 -c \
  'import sys,json; e=json.load(sys.stdin)["spec"]["template"]["spec"]["containers"][0].get("env",[]); print(next((x.get("value","") for x in e if x["name"]=="MULA"),""))' 2>/dev/null || true)
MULA=${MULA:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}
gcloud run deploy kad-wa --source . --region "$KAWASAN" --service-account "$SA" --allow-unauthenticated \
  --set-secrets KAD_WA_KUNCI=kadwa-kunci:latest,WA_TOKEN=kadwa-token:latest,WA_APP_SECRET=kadwa-app-secret:latest \
  --set-env-vars "WA_PENYEDIA=ycloud,WA_DARI=${NOMBOR_KEDAI},AKTIF=tidak,MULA=${MULA}" \
  --memory 256Mi --max-instances 1 --min-instances 0 --quiet
URL=$(gcloud run services describe kad-wa --region "$KAWASAN" --format='value(status.url)')

echo "== 5/6 Cloud Scheduler: /jalan setiap 2 minit"
if ! gcloud scheduler jobs describe kad-wa-jalan --location "$KAWASAN" >/dev/null 2>&1; then
  gcloud scheduler jobs create http kad-wa-jalan --location "$KAWASAN" --schedule="*/2 * * * *" --time-zone="Asia/Kuala_Lumpur" \
    --uri="$URL/jalan" --http-method=POST --headers="X-Kunci=$(gcloud secrets versions access latest --secret kadwa-kunci)" \
    --attempt-deadline=120s >/dev/null
fi

echo "== 6/6 Semak"
curl -fsS "$URL/sihat" && echo "  ← perkhidmatan hidup"
echo
echo "SIAP (mod cubaan). URL webhook untuk YCloud (Developers → Webhooks, peristiwa whatsapp.message.updated):"
echo "  $URL/webhook"
echo "Log: Cloud Run → kad-wa → Logs  (cari '[cubaan] akan hantar kad')"
