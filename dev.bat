@echo off
setlocal EnableExtensions
title All In Kopi - Local Dev
cd /d "%~dp0"

echo ============================================
echo   ALL IN KOPI - LOCAL DEV (HOT RELOAD)
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :no_node
where npm >nul 2>nul
if errorlevel 1 goto :no_node

echo [1/3] Node.js:
node -v
echo.

echo [2/3] Memeriksa dependensi...
if not exist "node_modules" (
  echo   - root: npm install
  call npm install
  if errorlevel 1 goto :fail
)
if not exist "server\node_modules" (
  echo   - server: npm install
  call npm --prefix server install
  if errorlevel 1 goto :fail
)
if not exist "client\node_modules" (
  echo   - client: npm install
  call npm --prefix client install
  if errorlevel 1 goto :fail
)
echo   Dependensi siap.
echo.

echo [3/3] Menjalankan API (:4000) dan Vite (:5173)...
if not exist "server\data" mkdir "server\data"
start "All In Kopi API" cmd /k "npm run dev:server"
start "All In Kopi Web" cmd /k "npm run dev:client"
ping 127.0.0.1 -n 5 >nul
start "" "http://localhost:5173"

echo.
echo API  : http://localhost:4000
echo Web  : http://localhost:5173
echo.
echo Tutup kedua jendela API dan Web untuk menghentikan aplikasi.
echo.
ping 127.0.0.1 -n 5 >nul
exit /b 0

:no_node
echo [ERROR] Node.js / npm tidak ditemukan.
echo Install Node.js 22.5 atau lebih baru dari https://nodejs.org lalu coba lagi.
echo.
pause
exit /b 1

:fail
echo.
echo [ERROR] Proses gagal. Periksa pesan di atas.
echo.
pause
exit /b 1
