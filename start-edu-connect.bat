@echo off
title EDU CONNECT Server
set PATH=C:\Users\User\.gemini\antigravity\scratch\.tools\node;%PATH%
cd /d C:\Users\User\.gemini\antigravity\scratch\edu-connect
set NODE_ENV=production
echo.
echo ============================================
echo   EDU CONNECT - Ta'lim Chat Platformasi
echo   Server manzili: http://localhost:3000
echo ============================================
echo.
npx tsx server.ts
pause
