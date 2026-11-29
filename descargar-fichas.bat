@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (
  python -X utf8 tools\descargar_fichas_scryfall.py --exportar ManaRogue-fichas-scryfall.zip
) else (
  py -3 -X utf8 tools\descargar_fichas_scryfall.py --exportar ManaRogue-fichas-scryfall.zip
)
pause
