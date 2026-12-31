# Crea il collegamento "ULTRON" con icona personalizzata sul Desktop di Windows.
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $PSScriptRoot "tray.cs"
$exe = Join-Path $PSScriptRoot "tray.exe"
$ico = Join-Path $PSScriptRoot "ultron.ico"
$startBat = Join-Path $root "start.bat"

$needBuild = (-not (Test-Path $exe)) -or ((Get-Item $src).LastWriteTime -gt (Get-Item $exe).LastWriteTime)
if ($needBuild) {
  # Se tray.exe e gia aperto nella barra di sistema, chiudilo prima di ricompilarlo.
  Get-Process -Name 'tray' -ErrorAction SilentlyContinue | Where-Object {
    try { $_.Path -eq $exe } catch { $false }
  } | Stop-Process -Force -ErrorAction SilentlyContinue
  Start-Sleep -Milliseconds 300

  $fw = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
  if (Test-Path "$fw\csc.exe") {
    & "$fw\csc.exe" /nologo /optimize+ /codepage:65001 /target:winexe /out:$exe `
      /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll $src
  }
}

$useTray = (Test-Path $exe)
if ($useTray -and (-not (Test-Path $ico))) {
  & $exe --export-ico $ico
  Start-Sleep -Milliseconds 300
}

$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop "ULTRON.lnk"
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnkPath)

if ($useTray) {
  $sc.TargetPath = $exe
  $sc.Arguments = "http://127.0.0.1:7777 --root `"$root`""
  $sc.Description = "Avvia ULTRON AI (App Desktop + System Tray)"
} else {
  Write-Host "Nota: antivirus/Windows ha bloccato tray.exe, creo l'icona usando start.bat." -ForegroundColor Yellow
  $sc.TargetPath = $startBat
  $sc.Arguments = ""
  $sc.Description = "Avvia ULTRON AI"
}

$sc.WorkingDirectory = $root
if (Test-Path $ico) { $sc.IconLocation = "$ico,0" }
$sc.Save()

Write-Host "Collegamento creato sul Desktop: $lnkPath" -ForegroundColor Green
