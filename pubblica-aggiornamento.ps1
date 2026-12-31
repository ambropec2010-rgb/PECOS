# Pubblica le tue modifiche di ULTRON su GitHub cosi il tuo amico riceve l'aggiornamento al prossimo avvio.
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
  Fail 'Git non e installato.'
}

$branch = (& git rev-parse --abbrev-ref HEAD 2>$null).Trim()
$remoteUrl = (& git remote get-url origin 2>$null).Trim()
Write-Host "`n  Branch attivo: $branch" -ForegroundColor Cyan
Write-Host "  Repository:    $remoteUrl`n" -ForegroundColor Cyan

$status = (& git status --short)
if ($status) {
  Write-Host "  File modificati/nuovi da pubblicare:`n" -ForegroundColor Yellow
  $status | ForEach-Object { Write-Host "    $_" }
  Write-Host ''
  $msg = Read-Host 'Descrizione modifica (lascia vuoto per data/ora automatica)'
  if ([string]::IsNullOrWhiteSpace($msg)) {
    $msg = "Aggiornamento ULTRON $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
  }

  & git add -A
  if ($LASTEXITCODE -ne 0) { Fail 'Errore durante git add.' }

  & git commit -m $msg
  if ($LASTEXITCODE -ne 0) { Fail 'Errore durante git commit.' }
} else {
  Write-Host "  Nessuna nuova modifica locale da salvare. Controllo se ci sono commit da caricare...`n" -ForegroundColor DarkCyan
}

Write-Host "  Caricamento su GitHub in corso...`n" -ForegroundColor Cyan
& git push -u origin $branch
if ($LASTEXITCODE -ne 0) {
  Fail 'Errore durante git push. Verifica il collegamento al tuo repository GitHub e i permessi.'
}

Done 'Pubblicato su GitHub! La prossima volta che il tuo amico apre ULTRON (o clicca aggiorna.bat) si aggiornera in automatico.'
