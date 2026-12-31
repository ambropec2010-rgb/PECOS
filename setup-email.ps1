# Collega la posta a ULTRON via IMAP (Gmail).
# Serve una "password per le app" di Google, non la password normale dell'account:
# https://myaccount.google.com/apppasswords (va attivata la verifica in due passaggi).

$ErrorActionPreference = 'Stop'

Write-Host ''
Write-Host 'Collochiamo la posta dentro ULTRON.' -ForegroundColor Cyan
Write-Host 'Serve una password per le app di Google (16 caratteri).'
Write-Host 'La crei qui: https://myaccount.google.com/apppasswords'
Write-Host ''

$user = Read-Host 'Il tuo indirizzo email'
if (-not $user) { Write-Host 'Nessun indirizzo: niente da fare.'; exit 1 }

$pass = Read-Host 'Password per le app (gli spazi vengono tolti)'
$pass = ($pass -replace '\s', '')
if (-not $pass) { Write-Host 'Nessuna password: niente da fare.'; exit 1 }

$dir = Join-Path $PSScriptRoot 'memory'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$file = Join-Path $dir 'email.json'
@{
  user   = $user.Trim()
  pass   = $pass
  host   = 'imap.gmail.com'
  port   = 993
  secure = $true
} | ConvertTo-Json | Set-Content -LiteralPath $file -Encoding UTF8

Write-Host ''
Write-Host "Fatto: ora ULTRON legge la posta di $user." -ForegroundColor Green
Write-Host 'Riavvia ULTRON, poi dì: "leggi le mie email".'
Write-Host "Il file con la password e' $file (resta solo su questo PC)."
