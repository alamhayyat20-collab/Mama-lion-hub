# Lion Watch - pasang hub CCTV pada PC Windows (PC kaunter)
# Cara guna: klik dua kali pasang-hub.bat (ia akan jalankan skrip ini).
# Apa yang dibuat:
#   1. Cipta folder C:\LionWatch
#   2. Muat turun go2rtc (hub video) & ffmpeg (gambar grid) dari GitHub
#   3. Salin contoh tetapan kamera -> C:\LionWatch\go2rtc.yaml (jika belum ada)
#   4. Hub hidup sendiri setiap kali PC dibuka (folder Startup)
#   5. PC tidak tidur bila bersambung elektrik
# Kata laluan kamera TIDAK dimuat naik ke mana-mana - ia kekal dalam C:\LionWatch\go2rtc.yaml di PC ini sahaja.

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
$dir = 'C:\LionWatch'
$tmp = Join-Path $env:TEMP 'lionwatch-pasang'

function Langkah($t) { Write-Host ''; Write-Host "==> $t" -ForegroundColor Yellow }

try {
  Langkah 'Cipta folder C:\LionWatch'
  New-Item -ItemType Directory -Force -Path $dir, $tmp | Out-Null

  # Hentikan hub lama jika sedang berjalan (untuk naik taraf)
  Get-Process go2rtc -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

  Langkah 'Muat turun go2rtc (hub video)...'
  Invoke-WebRequest 'https://github.com/AlexxIT/go2rtc/releases/latest/download/go2rtc_win64.zip' -OutFile "$tmp\go2rtc.zip" -UseBasicParsing
  Expand-Archive "$tmp\go2rtc.zip" -DestinationPath "$tmp\go2rtc" -Force
  $g = Get-ChildItem "$tmp\go2rtc" -Recurse -Filter 'go2rtc*.exe' | Select-Object -First 1
  if (-not $g) { throw 'go2rtc.exe tidak dijumpai dalam fail zip.' }
  Copy-Item $g.FullName "$dir\go2rtc.exe" -Force

  if (-not (Test-Path "$dir\ffmpeg.exe")) {
    Langkah 'Muat turun ffmpeg (untuk gambar grid) - saiz besar, sila tunggu...'
    Invoke-WebRequest 'https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-master-latest-win64-gpl.zip' -OutFile "$tmp\ffmpeg.zip" -UseBasicParsing
    Expand-Archive "$tmp\ffmpeg.zip" -DestinationPath "$tmp\ffmpeg" -Force
    $f = Get-ChildItem "$tmp\ffmpeg" -Recurse -Filter 'ffmpeg.exe' | Select-Object -First 1
    if (-not $f) { throw 'ffmpeg.exe tidak dijumpai dalam fail zip.' }
    Copy-Item $f.FullName "$dir\ffmpeg.exe" -Force
  }

  if (-not (Test-Path "$dir\go2rtc.yaml")) {
    Langkah 'Salin contoh tetapan kamera -> C:\LionWatch\go2rtc.yaml'
    Invoke-WebRequest 'https://alamhayyat20-collab.github.io/Mama-lion-hub/lionwatch/hub/go2rtc.contoh.yaml' -OutFile "$dir\go2rtc.yaml" -UseBasicParsing
  } else {
    Langkah 'go2rtc.yaml sedia ada dikekalkan (tidak ditimpa).'
  }

  Langkah 'Hub hidup sendiri bila PC dibuka (folder Startup)'
  $startup = [Environment]::GetFolderPath('Startup')
  $sc = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $startup 'Lion Watch Hub.lnk'))
  $sc.TargetPath = "$dir\go2rtc.exe"
  $sc.WorkingDirectory = $dir
  $sc.WindowStyle = 7   # minimized
  $sc.Description = 'Lion Watch hub (go2rtc)'
  $sc.Save()

  Langkah 'PC tidak tidur bila bersambung elektrik'
  powercfg /change standby-timeout-ac 0
  powercfg /change hibernate-timeout-ac 0

  Langkah 'Hidupkan hub'
  Start-Process "$dir\go2rtc.exe" -WorkingDirectory $dir -WindowStyle Minimized
  Start-Sleep -Seconds 3

  $ts = 'C:\Program Files\Tailscale\tailscale.exe'
  if (Test-Path $ts) {
    Langkah 'Tailscale dijumpai - buka hub melalui HTTPS (tailscale serve)'
    & $ts serve --bg 1984
    if ($LASTEXITCODE -ne 0) { Write-Host 'Tailscale belum log masuk / HTTPS belum diaktifkan. Log masuk Tailscale, kemudian jalankan pasang-hub.bat sekali lagi.' -ForegroundColor Red }
    else { & $ts serve status }
  } else {
    Write-Host ''
    Write-Host 'Tailscale belum dipasang. Pasang dari https://tailscale.com/download/windows, log masuk, kemudian jalankan pasang-hub.bat sekali lagi.' -ForegroundColor Red
  }

  Write-Host ''
  Write-Host 'SIAP. Seterusnya:' -ForegroundColor Green
  Write-Host ' 1. Notepad akan dibuka: isi IP & kata laluan kamera dalam go2rtc.yaml, kemudian Save.'
  Write-Host ' 2. Tutup hub (ikon go2rtc di taskbar) dan buka semula: C:\LionWatch\go2rtc.exe'
  Write-Host ' 3. Semak kamera di http://127.0.0.1:1984 (halaman ini akan dibuka).'
  Write-Host ' 4. Salin alamat https://...ts.net di atas ke Lion Watch > Kamera > Hub.'
  Start-Process notepad.exe "$dir\go2rtc.yaml"
  Start-Process 'http://127.0.0.1:1984'
}
catch {
  Write-Host ''
  Write-Host "RALAT: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host 'Semak sambungan internet, kemudian cuba lagi.'
}
