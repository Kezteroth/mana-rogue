@echo off
setlocal
cd /d "%~dp0"
if not exist "assets\content\tierras-duales-20.js" (
  echo Extrae este ZIP en la carpeta raiz de ManaRogue, junto a assets y tools.
  pause
  exit /b 1
)
if exist "%USERPROFILE%\anaconda3\python.exe" (
  "%USERPROFILE%\anaconda3\python.exe" "tools\descargar_arte_duales.py"
) else (
  python "tools\descargar_arte_duales.py"
)
set "RESULT=%ERRORLEVEL%"
if "%RESULT%"=="0" (
  where node >nul 2>nul
  if not errorlevel 1 node tools\validar.cjs
)
echo.
pause
exit /b %RESULT%

