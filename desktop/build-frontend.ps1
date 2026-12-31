[CmdletBinding()]
param([switch]$Clean)
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $repoRoot "frontend"
$desktop = $PSScriptRoot
$site = Join-Path $desktop "site"
Push-Location $frontend
try {
  if (-not (Test-Path "package-lock.json")) { throw "frontend/package-lock.json is required for reproducible builds." }
  & npm ci
  if ($LASTEXITCODE -ne 0) { throw "Frontend dependency installation failed." }
  $env:STATIC_EXPORT = "1"
  $env:NEXT_PUBLIC_STATIC_API = "0"
  $env:NEXT_PUBLIC_BASE_PATH = ""
  $env:NEXT_TELEMETRY_DISABLED = "1"
  & npm run build
  if ($LASTEXITCODE -ne 0) { throw "Next.js static export failed." }
  $export = Join-Path $frontend ".next-static"
  if (-not (Test-Path (Join-Path $export "index.html"))) { throw "Expected static export index.html is missing from frontend/.next-static." }
  if ($Clean -and (Test-Path $site)) { Remove-Item $site -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $site | Out-Null
  Copy-Item (Join-Path $export "*") $site -Recurse -Force
  if (-not (Test-Path (Join-Path $site "index.html"))) { throw "Could not stage frontend files into desktop/site." }
  Write-Host "Desktop frontend export staged: $site" -ForegroundColor Green
} finally {
  Remove-Item Env:STATIC_EXPORT -ErrorAction SilentlyContinue
  Remove-Item Env:NEXT_PUBLIC_STATIC_API -ErrorAction SilentlyContinue
  Remove-Item Env:NEXT_PUBLIC_BASE_PATH -ErrorAction SilentlyContinue
  Remove-Item Env:NEXT_TELEMETRY_DISABLED -ErrorAction SilentlyContinue
  Pop-Location
}
