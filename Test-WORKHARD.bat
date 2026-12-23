@echo off
setlocal
cd /d "%~dp0"
title WORKHARD Dev Server

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found. Please install Node.js first.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm ci
  if errorlevel 1 (
    echo [ERROR] npm ci failed.
    pause
    exit /b 1
  )
)

set "URL=http://localhost:5173"

powershell -NoProfile -ExecutionPolicy Bypass -Command "try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', 5173); $c.Close(); exit 0 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 (
  echo WORKHARD is already running. Opening %URL% ...
  start "" "%URL%"
  exit /b 0
)

echo Starting WORKHARD at %URL% ...
echo Press Ctrl+C or close this window to stop the server.
echo.

start "" /min powershell -NoProfile -ExecutionPolicy Bypass -Command "for ($i = 0; $i -lt 60; $i++) { try { $c = New-Object Net.Sockets.TcpClient; $c.Connect('127.0.0.1', 5173); $c.Close(); Start-Process '%URL%'; exit 0 } catch { Start-Sleep -Milliseconds 500 } }"

call npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
pause
