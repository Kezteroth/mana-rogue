@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ================================================
echo   ManaRogue - Compilador automatico a MR Apk
echo ================================================
echo.
where python >nul 2>&1
if not errorlevel 1 (
  python tools\compilar_y_publicar_apk.py
  goto :fin
)
where py >nul 2>&1
if not errorlevel 1 (
  py -3 tools\compilar_y_publicar_apk.py
  goto :fin
)
echo [ERROR] No se encontro Python en Windows.
:fin
echo.
pause
