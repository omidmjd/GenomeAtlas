# Installs (or removes) the GenomeAtlas desktop app shortcuts.
#   .\install-desktop.ps1              - build the production frontend, then install shortcuts
#   .\install-desktop.ps1 -SkipBuild   - install shortcuts without rebuilding
#   .\install-desktop.ps1 -Uninstall   - remove Desktop / Start Menu shortcuts
param(
  [switch]$SkipBuild,
  [switch]$Uninstall
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$scriptsDir = Join-Path $repo "scripts"
$frontendDir = Join-Path $repo "frontend"
$ico = Join-Path $scriptsDir "assets\genomeatlas.ico"
$vbs = Join-Path $scriptsDir "GenomeAtlas.vbs"
$stopPs1 = Join-Path $scriptsDir "stop-genomeatlas.ps1"
$wscript = Join-Path $env:WINDIR "System32\wscript.exe"
$powershell = Join-Path $env:WINDIR "System32\WindowsPowerShell\v1.0\powershell.exe"

$desktop = [Environment]::GetFolderPath("Desktop")
$programs = [Environment]::GetFolderPath("Programs")
$desktopShortcut = Join-Path $desktop "GenomeAtlas.lnk"
$startMenuDir = Join-Path $programs "GenomeAtlas"
$startMenuShortcut = Join-Path $startMenuDir "GenomeAtlas.lnk"
$stopShortcut = Join-Path $startMenuDir "Stop GenomeAtlas.lnk"
$qrShortcut = Join-Path $desktop "GenomeAtlas on iPhone.lnk"
$qrStartMenuShortcut = Join-Path $startMenuDir "GenomeAtlas on iPhone.lnk"
$showQrPs1 = Join-Path $scriptsDir "show-iphone-qr.ps1"
$androidShortcut = Join-Path $desktop "GenomeAtlas on Android.lnk"
$androidStartMenuShortcut = Join-Path $startMenuDir "GenomeAtlas on Android.lnk"
$showAndroidQrPs1 = Join-Path $scriptsDir "show-android-qr.ps1"
$legacyShortcuts = @(
  (Join-Path $desktop "GenomeAtlas Backend.lnk"),
  (Join-Path $desktop "GenomeAtlas Frontend.lnk")
)

function New-Shortcut {
  param(
    [string]$Path,
    [string]$TargetPath,
    [string]$Arguments,
    [string]$WorkingDirectory,
    [string]$IconLocation,
    [string]$Description
  )
  $parent = Split-Path -Parent $Path
  if (-not (Test-Path -LiteralPath $parent)) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
  $ws = New-Object -ComObject WScript.Shell
  $sc = $ws.CreateShortcut($Path)
  $sc.TargetPath = $TargetPath
  $sc.Arguments = $Arguments
  $sc.WorkingDirectory = $WorkingDirectory
  $sc.IconLocation = $IconLocation
  $sc.Description = $Description
  $sc.Save()
}

if ($Uninstall) {
  foreach ($p in @($desktopShortcut, $startMenuShortcut, $stopShortcut, $qrShortcut, $qrStartMenuShortcut, $androidShortcut, $androidStartMenuShortcut) + $legacyShortcuts) {
    if (Test-Path -LiteralPath $p) {
      Remove-Item -LiteralPath $p -Force
      Write-Output "Removed $p"
    }
  }
  if (Test-Path -LiteralPath $startMenuDir) {
    $left = Get-ChildItem -LiteralPath $startMenuDir -Force -ErrorAction SilentlyContinue
    if (-not $left) { Remove-Item -LiteralPath $startMenuDir -Force }
  }
  Write-Output "GenomeAtlas shortcuts removed. (Your app files in $repo were not touched.)"
  exit 0
}

foreach ($required in @($ico, $vbs, $stopPs1, $showQrPs1, $showAndroidQrPs1)) {
  if (-not (Test-Path -LiteralPath $required)) { throw "Required file missing: $required" }
}
if (-not (Test-Path -LiteralPath $wscript)) { throw "wscript.exe not found: $wscript" }

# --- Build the production frontend -----------------------------------------
if (-not $SkipBuild) {
  Write-Output "Stopping any running GenomeAtlas servers before building..."
  & $powershell -NoProfile -ExecutionPolicy Bypass -File $stopPs1 | ForEach-Object { Write-Output "  $_" }
  Start-Sleep -Milliseconds 500

  $nodeDir = Join-Path $repo ".tools\node"
  if (-not (Test-Path -LiteralPath (Join-Path $nodeDir "node.exe"))) { throw "Node runtime not found in $nodeDir" }
  $env:PATH = "$nodeDir;$env:PATH"
  Write-Output "Building GenomeAtlas frontend (production)..."
  Push-Location $frontendDir
  try {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed (exit code $LASTEXITCODE)." }
  } finally {
    Pop-Location
  }
}

# --- Remove legacy shortcuts -------------------------------------------------
foreach ($p in $legacyShortcuts) {
  if (Test-Path -LiteralPath $p) { Remove-Item -LiteralPath $p -Force }
}

# --- Desktop shortcut ---------------------------------------------------------
New-Shortcut -Path $desktopShortcut `
  -TargetPath $wscript `
  -Arguments ('"{0}"' -f $vbs) `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "GenomeAtlas - Genomic Knowledge Platform (Beta)"

# --- Start Menu shortcuts -----------------------------------------------------
New-Shortcut -Path $startMenuShortcut `
  -TargetPath $wscript `
  -Arguments ('"{0}"' -f $vbs) `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "GenomeAtlas - Genomic Knowledge Platform (Beta)"

New-Shortcut -Path $stopShortcut `
  -TargetPath $powershell `
  -Arguments ('-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f $stopPs1) `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "Stop GenomeAtlas background servers"

# --- "On your iPhone" QR shortcut (Desktop + Start Menu) ----------------------
$qrArguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f $showQrPs1
New-Shortcut -Path $qrShortcut `
  -TargetPath $powershell `
  -Arguments $qrArguments `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "Show a QR code for opening GenomeAtlas on your iPhone"

New-Shortcut -Path $qrStartMenuShortcut `
  -TargetPath $powershell `
  -Arguments $qrArguments `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "Show a QR code for opening GenomeAtlas on your iPhone"

# --- \"On your Android\" QR shortcut (Desktop + Start Menu) --------------------
$androidArguments = '-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{0}"' -f $showAndroidQrPs1
New-Shortcut -Path $androidShortcut `
  -TargetPath $powershell `
  -Arguments $androidArguments `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "Show a QR code for installing GenomeAtlas on your Android phone"

New-Shortcut -Path $androidStartMenuShortcut `
  -TargetPath $powershell `
  -Arguments $androidArguments `
  -WorkingDirectory $repo `
  -IconLocation ("{0},0" -f $ico) `
  -Description "Show a QR code for installing GenomeAtlas on your Android phone"

Write-Output ""
Write-Output "GenomeAtlas installed:"
Write-Output "  Desktop shortcut : $desktopShortcut"
Write-Output "  Start Menu       : $startMenuShortcut"
Write-Output "  Stop servers     : $stopShortcut"
Write-Output "  On iPhone (QR)   : $qrShortcut"
Write-Output "  On Android (QR)  : $androidShortcut"
Write-Output ""
Write-Output "Double-click GenomeAtlas on the Desktop to launch the app."
Write-Output "Double-click 'GenomeAtlas on iPhone' or 'GenomeAtlas on Android' to show the QR code for your phone."
