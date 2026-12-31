# Compila (se serve) e avvia l'App Desktop ULTRON (server invisibile + icona tray + finestra dedicata).
param(
  [string]$Url = "http://127.0.0.1:7777",
  [switch]$NoOpen
)
$root = Split-Path -Parent $PSScriptRoot

# Aggiornamento automatico rapido da GitHub (solo se copia pulita con upstream).
if ((Test-Path (Join-Path $root '.git')) -and (Get-Command git -ErrorAction SilentlyContinue)) {
  Push-Location $root
  try {
    $upstream = (& git rev-parse --abbrev-ref --symbolic-full-name '@{u}' 2>$null)
    $dirty = (& git status --porcelain --untracked-files=no 2>$null)
    if ($upstream -and -not $dirty) {
      $before = (& git rev-parse HEAD 2>$null)
      & git pull --ff-only --quiet 2>$null
      $after = (& git rev-parse HEAD 2>$null)
      if ($before -and $after -and ($before -ne $after)) {
        $changed = (& git diff --name-only $before $after 2>$null)
        if ($changed -match 'package(-lock)?\.json') { npm install --silent 2>$null }
      }
    }
  } finally { Pop-Location }
}

$src = Join-Path $PSScriptRoot "tray.cs"
$exe = Join-Path $PSScriptRoot "tray.exe"
$needBuild = (-not (Test-Path $exe)) -or ((Get-Item $src).LastWriteTime -gt (Get-Item $exe).LastWriteTime)
if ($needBuild) {
  $fw = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
  & "$fw\csc.exe" /nologo /optimize+ /codepage:65001 /target:winexe /out:$exe `
    /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll $src
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}
$argList = @($Url, "--root", $root)
if ($NoOpen) { $argList += "--no-open" }
Start-Process -FilePath $exe -ArgumentList $argList
