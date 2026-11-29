@echo off
REM Mana Rogue - Simulador de rarezas de los Sobres C (se abre en el navegador: http://127.0.0.1:4321)
cd /d "%~dp0"
where node >nul 2>nul || set "PATH=%ProgramFiles%\nodejs;%PATH%"
node tools\simulador-rarezas.cjs "%~dp0."
if errorlevel 1 pause
