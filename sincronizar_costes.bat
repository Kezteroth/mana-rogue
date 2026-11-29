@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ========================================================
echo   ManaRogue - Sincronizar Costes y Stats con Scryfall
echo ========================================================
echo.
where python >nul 2>&1
if not errorlevel 1 (
  python tools\sincronizar_scryfall_c8_c19.py
  goto :fin
)
where py >nul 2>&1
if not errorlevel 1 (
  py -3 tools\sincronizar_scryfall_c8_c19.py
  goto :fin
)
echo [ERROR] No se encontro Python en Windows.
:fin
echo.
pause
