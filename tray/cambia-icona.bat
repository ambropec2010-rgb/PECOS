@echo off
rem Trascina qui sopra una qualsiasi immagine (PNG, JPG, WEBP) oppure fai doppio clic per sceglierla!
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0cambia-icona.ps1" "%~1"
if errorlevel 1 pause
