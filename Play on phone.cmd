@echo off
setlocal
cd /d "%~dp0mobile"
if not exist "dist\sw.js" (
  echo Run npm ci and npm run build:web from the mobile folder first.
  pause
  exit /b 1
)
echo FlexWars - private network preview
echo Open the phone address below on a device on this same trusted Wi-Fi network.
echo Anyone who can reach this port can load the game. Close this window to stop.
node scripts\serve-web.cjs --lan
if errorlevel 1 pause
