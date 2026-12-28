@echo off
setlocal
cd /d "%~dp0mobile"
if not exist "dist\sw.js" (
  echo Run npm ci and npm run build:web from the mobile folder first.
  pause
  exit /b 1
)
echo FlexWars - open the address printed below on this computer.
node scripts\serve-web.cjs
if errorlevel 1 pause
