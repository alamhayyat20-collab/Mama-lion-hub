# 🎥 Lion Watch — CCTV Mama Lion & Lion King

Satu apps untuk pantau semua kamera **Tapo** dan **Imou** di kedua-dua cawangan.
**Link:** https://alamhayyat20-collab.github.io/Mama-lion-hub/lionwatch/

## Cara ia berfungsi
```
Kamera Tapo/Imou ──RTSP──► Hub kedai (go2rtc) ──Tailscale HTTPS──► Telefon (Lion Watch)
                                                     Firestore: senarai kamera, akses, log (BUKAN video)
```
- Video **tidak** melalui Firebase atau GitHub — terus dari kedai ke telefon melalui Tailscale (rangkaian peribadi bersulit).
- Kata laluan kamera hanya disimpan dalam komputer hub di kedai.
- Hanya telefon yang log masuk Tailscale **dan** diberi akses dalam Lion Watch boleh menonton.

## Fungsi apps
| Tab | Siapa | Kegunaan |
|---|---|---|
| 📺 Pantau | Semua | Grid semua kamera (gambar dikemas kini setiap 5 saat), tapis cawangan, 1–4 lajur, mod *Live semua*, tekan kamera → video live skrin penuh + butang Sebelum/Seterus |
| 🎥 Kamera | Pemilik | Alamat hub setiap cawangan + uji sambungan, tambah/ubah/padam kamera |
| 👥 Akses | Pemilik | Beri emel manager/supervisor akses ikut cawangan, gantung/buang akses |
| 📜 Log | Pemilik | Siapa buka video live kamera mana & bila |

Pemilik = akaun yang berdaftar dalam `akaun/mama-lion/pemilik` (sama seperti apps Akaun).

## Data Firestore
- `lionwatch/{mama-lion|lion-king}` — nama cawangan, `hub` (alamat https Tailscale)
- `lionwatch/{cawangan}/kamera/{id}` — nama, jenama, `src` (nama stream go2rtc), `srcKecil`, susunan, aktif
- `lionwatch_akses/{emel}` — nama, `cawangan: [...]`, aktif
- `lionwatch_log/{id}` — log tontonan live

Rules sudah ditambah dalam `firestore.rules` (dipublish automatik oleh GitHub Actions).

---

## Pasang hub di setiap kedai (sekali sahaja)

**Perlu:** satu komputer kecil yang sentiasa hidup dalam WiFi kedai yang sama dengan kamera — mini PC Windows, Raspberry Pi 4/5, atau laptop lama. Set router supaya setiap kamera dapat **IP tetap** (DHCP reservation).

### 1. Aktifkan RTSP pada kamera
- **Tapo:** app Tapo → kamera → ⚙️ → *Advanced Settings* → *Camera Account* → buat username & password.
- **Imou:** username `admin`, kata laluan = *Safety Code* pada label kamera. Jika boleh, set encoding video ke **H.264** dalam app Imou.

### 2. Pasang go2rtc
- **Windows:** muat turun `go2rtc_win64.zip` dari github.com/AlexxIT/go2rtc/releases, dan **ffmpeg** (perlu untuk gambar grid). Letak `go2rtc.exe` + `go2rtc.yaml` dalam satu folder, jalankan. Tambah ke *Startup* supaya hidup sendiri.
- **Raspberry Pi / Linux:** pasang Docker, kemudian `docker compose up -d` dengan `hub/docker-compose.yml`.
- Salin `hub/go2rtc.contoh.yaml` → `go2rtc.yaml`, isi IP & kata laluan kamera. Nama stream: guna awalan `ml_` (Mama Lion) dan `lk_` (Lion King).
- Semak di komputer hub: buka `http://127.0.0.1:1984` → semua kamera patut boleh dimainkan.

### 3. Pasang Tailscale (akses dari luar kedai)
1. Daftar Tailscale (percuma) dengan emel syarikat. Dalam admin console → **DNS**: hidupkan *MagicDNS* dan *HTTPS Certificates*.
2. Pasang Tailscale di komputer hub, log masuk, namakan mesin `mamalion-hub` / `lionking-hub`.
3. Di komputer hub jalankan: `tailscale serve --bg 1984`
   → dapat alamat seperti `https://mamalion-hub.xxxx.ts.net`
4. Isi alamat itu dalam Lion Watch → 🎥 Kamera → 🔗 Hub → **Uji sambungan**.
5. Kemas kini `candidates` dalam go2rtc.yaml dengan IP Tailscale hub (`tailscale ip -4`) supaya WebRTC lancar.

### 4. Telefon pengguna
1. Pasang app **Tailscale** dan log masuk ke tailnet syarikat (pemilik jemput melalui admin console).
2. Buka link Lion Watch → log masuk → *Add to Home Screen*.

## Nota
- Grid menggunakan stream kecil (`srcKecil`) jika diisi — jimat data. Video live guna stream HD.
- Rakaman & playback belum ada dalam versi ini (kamera masih rakam ke SD card / cloud masing-masing). Fasa seterusnya: Frigate NVR di hub.
- Letak notis "Kawasan ini dipantau CCTV" di premis (PDPA).
