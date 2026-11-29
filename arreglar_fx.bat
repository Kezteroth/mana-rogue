@echo off
chcp 65001 >nul
echo ====================================================
echo   ManaRogue - Reparador de Transparencia VFX (26 FX)
echo ====================================================
echo.
python "%~dp0tools\arreglar_transparencia_fx.py"
echo.
echo Si todo salio bien, ahora ejecuta compilar_apk.bat para generar el nuevo APK.
pause
