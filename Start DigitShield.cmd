@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "node_modules\vite\bin\vite.js" (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto failed
)
echo Keep this window open while using DigitShield.
call npm.cmd start -- --open
if errorlevel 1 goto failed
exit /b 0

:failed
echo DigitShield could not start. See the message above.
pause
exit /b 1
