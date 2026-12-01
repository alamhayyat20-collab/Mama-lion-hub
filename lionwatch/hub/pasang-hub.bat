@echo off
title Lion Watch - pasang hub
echo Memasang hub Lion Watch... jangan tutup tetingkap ini.
powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; iex ((New-Object Net.WebClient).DownloadString('https://alamhayyat20-collab.github.io/Mama-lion-hub/lionwatch/hub/pasang-hub.ps1'))"
echo.
pause
