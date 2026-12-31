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
  $snapshotIndex = Join-Path $frontend "public/api-snapshot/index.json"
  if (-not (Test-Path $snapshotIndex)) { throw "The offline API snapshot is missing: public/api-snapshot/index.json. Restore/build the snapshot before packaging." }
  $snapshot = Get-Content $snapshotIndex -Raw | ConvertFrom-Json
  foreach ($required in @("diseases", "pathways", "therapeutics", "variants")) {
    if ($null -eq $snapshot.$required) { throw "Offline API snapshot is incomplete: index.$required is missing." }
  }
  & npm ci
  if ($LASTEXITCODE -ne 0) { throw "Frontend dependency installation failed." }
  $env:STATIC_EXPORT = "1"
  Remove-Item Env:NEXT_PUBLIC_STATIC_API -ErrorAction SilentlyContinue
  # Keep static HTML export, but do NOT enable NEXT_PUBLIC_STATIC_API.
  # Electron serves this export locally and proxies /api/* to the bundled FastAPI
  # process. Forcing static API mode here made uncached HGNC genes fail to open.
  $env:NEXT_PUBLIC_BASE_PATH = ""
  $env:NEXT_TELEMETRY_DISABLED = "1"
  & npm run build
  if ($LASTEXITCODE -ne 0) { throw "Next.js static export failed." }
  $export = Join-Path $frontend ".next-static"
  if (-not (Test-Path (Join-Path $export "index.html"))) { throw "Expected static export index.html is missing from frontend/.next-static." }
  $requiredFiles = @(
    "api-snapshot/index.json",
    "api-snapshot/diseases.json",
    "api-snapshot/pathways.json",
    "api-snapshot/therapeutics.json",
    "api-snapshot/search_index.json"
  )
  foreach ($relative in $requiredFiles) {
    if (-not (Test-Path (Join-Path $export $relative))) { throw "Required offline knowledge-base file is missing from export: $relative" }
  }
  if ($Clean -and (Test-Path $site)) { Remove-Item $site -Recurse -Force }
  New-Item -ItemType Directory -Force -Path $site | Out-Null
  Copy-Item (Join-Path $export "*") $site -Recurse -Force
  if (-not (Test-Path (Join-Path $site "index.html"))) { throw "Could not stage frontend files into desktop/site." }
  Write-Host "Desktop frontend export staged with local API routing and offline snapshot: $site" -ForegroundColor Green
} finally {
  Remove-Item Env:STATIC_EXPORT -ErrorAction SilentlyContinue
  Remove-Item Env:NEXT_PUBLIC_STATIC_API -ErrorAction SilentlyContinue
  Remove-Item Env:NEXT_PUBLIC_BASE_PATH -ErrorAction SilentlyContinue
  Remove-Item Env:NEXT_TELEMETRY_DISABLED -ErrorAction SilentlyContinue
  Pop-Location
}