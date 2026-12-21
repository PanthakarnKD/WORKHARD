@echo off
cd /d "%~dp0"
title WORKHARD Development Server
call npm run dev -- --host 0.0.0.0
pause
