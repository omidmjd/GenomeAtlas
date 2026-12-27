# Shows a QR-code poster for installing GenomeAtlas on an Android phone.
# Detects the PC's LAN IPv4 address, renders the poster with scripts/iphone_qr.py
# (Android edition) and opens it in a frameless viewer window.
param(
  [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$python = Join-Path $repo "backend\.venv\Scripts\python.exe"
$pyScript = Join-Path $PSScriptRoot "iphone_qr.py"
$buildScript = Join-Path $PSScriptRoot "build-android-apk.ps1"
$apkPath = Join-Path $repo "frontend\public\downloads\GenomeAtlas-android.apk"
$png = Join-Path ([Environment]::GetFolderPath("Desktop")) "GenomeAtlas on Android.png"
$stateDir = Join-Path $env:LOCALAPPDATA "GenomeAtlas"

function Show-Message {
  param([string]$Text, [int]$Icon = 64)
  try {
    $ws = New-Object -ComObject WScript.Shell
    $ws.Popup($Text, 0, "GenomeAtlas for Android", $Icon) | Out-Null
  } catch { Write-Output $Text }
}

function Find-Browser {
  $candidates = @(
    (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"),
    (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Microsoft\Edge\Application\msedge.exe"),
    (Join-Path $env:ProgramFiles "Microsoft\Edge\Application\msedge.exe"),
    (Join-Path $env:LOCALAPPDATA "Microsoft\Edge\Application\msedge.exe")
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }
  return $null
}

try {
  # 1) Find the preferred IPv4 address (the interface that holds the default route).
  $ip = $null
  $routes = Get-NetRoute -DestinationPrefix "0.0.0.0/0" -ErrorAction SilentlyContinue |
    Sort-Object { $_.RouteMetric + $_.InterfaceMetric }
  foreach ($r in $routes) {
    $addr = Get-NetIPAddress -InterfaceIndex $r.InterfaceIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
      Select-Object -First 1
    if ($addr) { $ip = $addr.IPAddress; break }
  }
  if (-not $ip) {
    $addr = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
      Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } |
      Select-Object -First 1
    if ($addr) { $ip = $addr.IPAddress }
  }
  if (-not $ip) { throw "No LAN IPv4 address found. Connect the PC to Wi-Fi or an iPhone hotspot first." }

  $url = "http://{0}:3000/android" -f $ip
  $apkUrl = "http://{0}:3000/downloads/GenomeAtlas-android.apk" -f $ip

  # 2) Check whether the app is reachable locally.
  $running = $false
  try {
    $req = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:3000/api/v1/health")
    $req.Timeout = 2500; $req.Proxy = $null
    $resp = $req.GetResponse(); $resp.Close()
    $running = $true
  } catch { $running = $false }
  if (-not $running) {
    Show-Message -Text "GenomeAtlas is not running on this PC right now.`n`nDouble-click the GenomeAtlas icon on the Desktop, wait for it to open, then run 'GenomeAtlas on Android' again." -Icon 48
  }

  # 3) Make sure the QR tooling and the APK are present.
  & $python -c "import qrcode" 2>$null
  if ($LASTEXITCODE -ne 0) {
    & $python -m pip install --quiet "qrcode==8.2"
  }
  if (-not (Test-Path -LiteralPath $apkPath)) {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File $buildScript | Out-Null
    if (-not (Test-Path -LiteralPath $apkPath)) {
      throw "The Android app has not been built yet. Run scripts\build-android-apk.ps1 first."
    }
  }

  # 4) Render the Android QR poster.
  & $python $pyScript --platform android --url $url --out $png
  if ($LASTEXITCODE -ne 0) { throw "Could not generate the Android QR poster." }

  Write-Output ""
  Write-Output ("Android link : {0}" -f $url)
  Write-Output ("APK download : {0}" -f $apkUrl)
  Write-Output ("QR poster    : {0}" -f $png)
  Write-Output ""
  Write-Output "On the Android phone: connect to the same Wi-Fi / hotspot, scan the QR with the Camera"
  Write-Output "or Chrome, open the link and tap 'Download GenomeAtlas.apk', then install it."

  if (-not $NoOpen) {
    $opened = $false
    $browser = Find-Browser
    if ($browser) {
      try {
        New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
        $viewer = Join-Path $stateDir "android-qr-viewer.html"
        $pngUri = ([System.Uri]$png).AbsoluteUri
        $viewerUri = ([System.Uri]$viewer).AbsoluteUri
        $pngAttr = [System.Net.WebUtility]::HtmlEncode($pngUri)
        $viewerHtml = @"
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>GenomeAtlas on Android</title>
<style>
  html, body { margin: 0; height: 100%; }
  body {
    display: flex; align-items: center; justify-content: center; overflow: hidden;
    padding: 16px; box-sizing: border-box;
    background:
      radial-gradient(900px 520px at 8% -4%, #ccfbf1 0%, rgba(204,251,241,0) 62%),
      radial-gradient(900px 540px at 96% 2%, #e0e7ff 0%, rgba(224,231,255,0) 60%),
      linear-gradient(180deg, #f8fafc 0%, #eef2f7 100%);
  }
  img {
    display: block; max-width: calc(100vw - 32px); max-height: calc(100vh - 32px);
    width: auto; height: auto; border-radius: 16px;
    box-shadow: 0 24px 60px -22px rgba(15, 23, 42, 0.38);
  }
</style></head>
<body><img src="$pngAttr" alt="QR code to install GenomeAtlas on your Android phone"></body></html>
"@
        Set-Content -LiteralPath $viewer -Value $viewerHtml -Encoding UTF8
        Start-Process -FilePath $browser -ArgumentList @(
          "--app=$viewerUri",
          "--user-data-dir=$(Join-Path $stateDir 'qr-profile')",
          "--window-size=1000,1060",
          "--no-first-run",
          "--no-default-browser-check",
          "--disable-features=Translate"
        ) | Out-Null
        $opened = $true
      } catch { $opened = $false }
    }
    if (-not $opened) { Start-Process -FilePath $png | Out-Null }
  }
} catch {
  Show-Message -Text ("Could not show the Android QR code.`n`n" + $_.Exception.Message) -Icon 16
  exit 1
}
