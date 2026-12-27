# Shows a QR-code poster for opening GenomeAtlas on an iPhone on the current network.
# Detects the PC's LAN IPv4 address, renders the poster with scripts/iphone_qr.py and opens it.
param(
  [switch]$NoOpen
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$python = Join-Path $repo "backend\.venv\Scripts\python.exe"
$pyScript = Join-Path $PSScriptRoot "iphone_qr.py"
$png = Join-Path ([Environment]::GetFolderPath("Desktop")) "GenomeAtlas on iPhone.png"
$stateDir = Join-Path $env:LOCALAPPDATA "GenomeAtlas"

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

$url = "http://{0}:3000/" -f $ip

# 2) Check whether the app is reachable locally (informational only).
try {
  $req = [System.Net.HttpWebRequest]::Create("http://127.0.0.1:3000/api/v1/health")
  $req.Timeout = 2500; $req.Proxy = $null
  $resp = $req.GetResponse(); $resp.Close()
  $running = $true
} catch { $running = $false }

if (-not $running) {
  Write-Output "GenomeAtlas is not running right now. Open the GenomeAtlas desktop app first, then run this again."
}

# 3) Make sure the QR tooling dependency is present, then render the poster.
& $python -c "import qrcode" 2>$null
if ($LASTEXITCODE -ne 0) {
  Write-Output "Installing QR tooling (one-time)..."
  & $python -m pip install --quiet "qrcode==8.2"
}
& $python $pyScript --url $url --out $png
if ($LASTEXITCODE -ne 0) { throw "Could not generate the iPhone QR poster." }

Write-Output ""
Write-Output ("iPhone link : {0}" -f $url)
Write-Output ("QR poster   : {0}" -f $png)
Write-Output ""
Write-Output "On the iPhone: connect to the same Wi-Fi / hotspot, scan the QR with the Camera app,"
Write-Output "then in Safari tap Share -> Add to Home Screen -> Add."

if (-not $NoOpen) {
  $opened = $false
  $browser = Find-Browser
  if ($browser) {
    # Show the poster in a frameless, always-fit viewer window so the whole QR code is
    # visible on any screen size. A dedicated profile keeps it separate from the app window.
    try {
      New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
      $viewer = Join-Path $stateDir "iphone-qr-viewer.html"
      $pngUri = ([System.Uri]$png).AbsoluteUri
      $viewerUri = ([System.Uri]$viewer).AbsoluteUri
      $pngAttr = [System.Net.WebUtility]::HtmlEncode($pngUri)
      $viewerHtml = @"
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>GenomeAtlas on iPhone</title>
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
<body><img src="$pngAttr" alt="QR code to open GenomeAtlas on your iPhone"></body></html>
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
