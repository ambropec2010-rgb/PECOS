# Crea il collegamento "ULTRON" con icona personalizzata sul Desktop di Windows.
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $PSScriptRoot "tray.cs"
$exe = Join-Path $PSScriptRoot "tray.exe"
$ico = Join-Path $PSScriptRoot "ultron.ico"

$needBuild = (-not (Test-Path $exe)) -or ((Get-Item $src).LastWriteTime -gt (Get-Item $exe).LastWriteTime)
if ($needBuild) {
  $fw = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
  & "$fw\csc.exe" /nologo /optimize+ /codepage:65001 /target:winexe /out:$exe `
    /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll $src
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

if (-not (Test-Path $ico)) {
  & $exe --export-ico $ico
  Start-Sleep -Milliseconds 300
}

$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop "ULTRON.lnk"
$ws = New-Object -ComObject WScript.Shell
$sc = $ws.CreateShortcut($lnkPath)
$sc.TargetPath = $exe
$sc.Arguments = "http://127.0.0.1:7777 --root `"$root`""
$sc.WorkingDirectory = $root
$sc.IconLocation = "$ico,0"
$sc.Description = "Avvia ULTRON AI (App Desktop + System Tray)"
$sc.Save()

Write-Host "Collegamento creato sul Desktop: $lnkPath" -ForegroundColor Cyan
