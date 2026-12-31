@echo off
rem Collega la posta (Gmail) a ULTRON: legge e sposta le email nel cestino (double-click me).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-email.ps1"
pause
