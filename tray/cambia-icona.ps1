# Converte qualsiasi immagine (PNG, JPG, WEBP, BMP...) in tray/ultron.ico e aggiorna l'icona sul Desktop.
# Uso: trascina l'immagine su cambia-icona.bat oppure eseguilo per sceglierla dalla finestra Windows.
param([string]$ImagePath = "")

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

if (-not $ImagePath) {
  $dlg = New-Object System.Windows.Forms.OpenFileDialog
  $dlg.Title = "Scegli l'immagine per l'icona di ULTRON"
  $dlg.Filter = "Immagini (*.png;*.jpg;*.jpeg;*.webp;*.bmp;*.ico)|*.png;*.jpg;*.jpeg;*.webp;*.bmp;*.ico|Tutti i file (*.*)|*.*"
  $dl = Join-Path $env:USERPROFILE "Downloads"
  if (Test-Path $dl) { $dlg.InitialDirectory = $dl }
  if ($dlg.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { exit 0 }
  $ImagePath = $dlg.FileName
}

if (-not (Test-Path -LiteralPath $ImagePath)) {
  Write-Host "File non trovato: $ImagePath" -ForegroundColor Red
  exit 1
}

$icoOut = Join-Path $PSScriptRoot "ultron.ico"
$ext = [System.IO.Path]::GetExtension($ImagePath).ToLowerInvariant()

if ($ext -eq ".ico") {
  Copy-Item -LiteralPath $ImagePath -Destination $icoOut -Force
} else {
  # Prima prova con Python + Pillow (gestisce anche WEBP e crea un .ico nitido multi-risoluzione).
  $pyCode = @"
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA')
w, h = im.size
m = min(w, h)
im = im.crop(((w - m) // 2, (h - m) // 2, (w + m) // 2, (h + m) // 2))
im.save(sys.argv[2], format='ICO', sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
"@
  $done = $false
  foreach ($py in @("py", "python", "python3")) {
    if (Get-Command $py -ErrorAction SilentlyContinue) {
      & $py -c $pyCode $ImagePath $icoOut 2>$null
      if ($LASTEXITCODE -eq 0 -and (Test-Path $icoOut)) { $done = $true; break }
    }
  }

  # Fallback con .NET System.Drawing (PNG, JPG, BMP, GIF) -> PNG-in-ICO 256x256.
  if (-not $done) {
    $srcImg = [System.Drawing.Image]::FromFile($ImagePath)
    try {
      $m = [Math]::Min($srcImg.Width, $srcImg.Height)
      $sx = [int](($srcImg.Width - $m) / 2)
      $sy = [int](($srcImg.Height - $m) / 2)
      $bmp = New-Object System.Drawing.Bitmap(256, 256)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
      $g.DrawImage($srcImg, (New-Object System.Drawing.Rectangle(0, 0, 256, 256)), (New-Object System.Drawing.Rectangle($sx, $sy, $m, $m)), [System.Drawing.GraphicsUnit]::Pixel)
      $g.Dispose()

      $ms = New-Object System.IO.MemoryStream
      $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
      $bmp.Dispose()
      $png = $ms.ToArray()
      $ms.Dispose()

      $fs = [System.IO.File]::Create($icoOut)
      $bw = New-Object System.IO.BinaryWriter($fs)
      $bw.Write([int16]0)
      $bw.Write([int16]1)
      $bw.Write([int16]1)
      $bw.Write([byte]0)   # 0 = 256px nel formato ICO
      $bw.Write([byte]0)
      $bw.Write([byte]0)
      $bw.Write([byte]0)
      $bw.Write([int16]1)
      $bw.Write([int16]32)
      $bw.Write([int32]$png.Length)
      $bw.Write([int32]22)
      $bw.Write($png)
      $bw.Dispose()
      $fs.Dispose()
    } finally {
      $srcImg.Dispose()
    }
  }
}

# Aggiorna il collegamento sul Desktop e forza Windows a ricaricare l'icona.
$desktop = [Environment]::GetFolderPath('Desktop')
$lnkPath = Join-Path $desktop "ULTRON.lnk"
if (Test-Path -LiteralPath $lnkPath) {
  $ws = New-Object -ComObject WScript.Shell
  $sc = $ws.CreateShortcut($lnkPath)
  $sc.IconLocation = "$icoOut,0"
  $sc.Save()
}

# Notifica a Windows Explorer di aggiornare la cache delle icone.
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class ShellRefresh {
  [DllImport("shell32.dll")]
  public static extern void SHChangeNotify(int eventId, int flags, IntPtr item1, IntPtr item2);
}
"@
[ShellRefresh]::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)

Write-Host "Icona di ULTRON aggiornata con successo! ($icoOut)" -ForegroundColor Cyan
