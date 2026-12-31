@echo off
rem Avvia ULTRON come App Desktop: server in background invisibile + icona tray + finestra dedicata.
start "" /B powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0tray\start-tray.ps1"
