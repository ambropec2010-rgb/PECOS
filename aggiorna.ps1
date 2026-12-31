# Aggiorna ULTRON all'ultima versione pubblicata su GitHub (mantiene intatti memoria, chat e impostazioni).
$ErrorActionPreference = 'Continue'
Set-Location -LiteralPath $PSScriptRoot

function Done($msg, $color = 'Green') {
  Write-Host "`n  $msg`n" -ForegroundColor $color
  Read-Host 'Premi Invio per chiudere'
  exit 0
}

function Fail($msg) {
  Write-Host "`n  $msg`n" -ForegroundColor Red
  Read-Host 'Premi Invio per chiudere'
  exit 1
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Fail 'Git non e installato. Scaricalo da https://git-scm.com/download/win'
}
if (-not (Test-Path '.git')) {
  Fail 'Questa cartella non e collegata a GitHub (manca .git). Clona il progetto con git clone.'
}

Write-Host "`n  Controllo aggiornamenti ULTRON su GitHub...`n" -ForegroundColor Cyan

$before = (& git rev-parse HEAD 2>$null)
& git pull --ff-only
if ($LASTEXITCODE -ne 0) {
  Fail 'Impossibile aggiornare automaticamente (controlla la connessione o eventuali file modificati localmente).'
}

$after = (& git rev-parse HEAD 2>$null)
if ($before -and $after -and ($before -ne $after)) {
  $changed = (& git diff --name-only $before $after 2>$null)
  if (($changed -match 'package(-lock)?\.json') -or (-not (Test-Path 'node_modules'))) {
    Write-Host "`n  Aggiorno le dipendenze (npm install)...`n" -ForegroundColor Cyan
    npm install
    if ($LASTEXITCODE -ne 0) { Fail 'Errore durante npm install.' }
  }
  Done 'ULTRON aggiornato! Se era gia aperto, chiudilo e riavvialo per usare le novita.'
} else {
  if (-not (Test-Path 'node_modules')) {
    Write-Host "`n  Installo le dipendenze (npm install)...`n" -ForegroundColor Cyan
    npm install
  }
  Done 'ULTRON e gia aggiornato all''ultima versione.' 'Cyan'
}
