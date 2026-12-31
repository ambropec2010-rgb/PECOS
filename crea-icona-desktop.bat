@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tray\crea-collegamento-desktop.ps1"
if errorlevel 1 (
  echo.
  echo Errore nella creazione dell'icona.
) else (
  echo.
  echo Fatto! Controlla l'icona ULTRON sul Desktop.
)
pause
