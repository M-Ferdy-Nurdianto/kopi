@echo off
setlocal EnableExtensions
title All In Kopi - Local
cd /d "%~dp0"

echo ============================================
echo   ALL IN KOPI - LOCAL LAUNCHER
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 goto :no_node
where npm >nul 2>nul
if errorlevel 1 goto :no_node

echo [1/4] Node.js:
node -v
echo.

echo [2/4] Memeriksa dependensi...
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

echo [3/4] Build client (Vite)...
call npm run build
if errorlevel 1 goto :fail
echo.

echo [4/4] Menjalankan server lokal di http://localhost:4000
if not exist "server\data" mkdir "server\data"
start "All In Kopi API" cmd /k "npm start"
ping 127.0.0.1 -n 4 >nul
start "" "http://localhost:4000"

echo.
echo Server berjalan di jendela "All In Kopi API".
echo Tutup jendela API tersebut untuk menghentikan aplikasi.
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
