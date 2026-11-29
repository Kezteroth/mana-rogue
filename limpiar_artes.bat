@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo   ManaRogue - Limpiar Artes Sin Uso (Aligerar APK)
echo ========================================================
echo.
where python >nul 2>&1
if not errorlevel 1 (
  python tools\limpiar_artes_huerfanos.py
  goto :fin
)
where py >nul 2>&1
if not errorlevel 1 (
  py -3 tools\limpiar_artes_huerfanos.py
  goto :fin
)
echo [ERROR] No se encontro Python en Windows.
:fin
echo.
pause
