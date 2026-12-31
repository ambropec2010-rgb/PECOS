@echo off
rem Launch ULTRON on Windows (double-click me).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start.ps1"
if errorlevel 1 pause
