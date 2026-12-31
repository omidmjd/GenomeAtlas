[CmdletBinding()]
param([string]$Python = "", [switch]$Clean)
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $repoRoot "backend"
$venvPython = Join-Path $backend ".venv\Scripts\python.exe"
if (-not $Python) {
  if (Test-Path $venvPython) { $Python = $venvPython }
  else { $Python = (Get-Command python -ErrorAction Stop).Source }
}
if ($Clean) {
  Remove-Item (Join-Path $backend "build\desktop_entry") -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item (Join-Path $backend "dist\genomeatlas-api.exe") -Force -ErrorAction SilentlyContinue
  Remove-Item (Join-Path $backend "dist\genomeatlas-seed.db") -Force -ErrorAction SilentlyContinue
}
Push-Location $backend
try {
  & $Python -m pip install --upgrade pyinstaller
  if ($LASTEXITCODE -ne 0) { throw "Could not install PyInstaller" }
  & $Python -m pip install -r requirements.txt
  if ($LASTEXITCODE -ne 0) { throw "Could not install backend requirements" }
  $dist = Join-Path $backend "dist"
  New-Item -ItemType Directory -Force -Path $dist | Out-Null
  $seed = Join-Path $dist "genomeatlas-seed.db"
  & $Python scripts/build_hgnc_seed.py --output $seed
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $seed)) { throw "Could not build the offline HGNC SQLite seed." }
  Write-Host "Offline HGNC seed ready: $seed" -ForegroundColor Green
  & $Python -m PyInstaller --noconfirm --clean --name genomeatlas-api --onefile --console --collect-all fastapi --collect-all starlette --collect-all uvicorn --collect-all sqlalchemy --collect-all pydantic --collect-all pydantic_settings --collect-all apscheduler --collect-all httpx --collect-all dotenv --collect-submodules app --hidden-import=app.main --hidden-import=app.api.v1 --hidden-import=app.models desktop_entry.py
  if ($LASTEXITCODE -ne 0) { throw "PyInstaller build failed" }
  $exe = Join-Path $backend "dist\genomeatlas-api.exe"
  if (-not (Test-Path $exe)) { throw "Expected backend executable was not produced: $exe" }
  if (-not (Test-Path $seed)) { throw "Expected offline HGNC seed was not produced: $seed" }
  Write-Host "Backend executable ready: $exe" -ForegroundColor Green
} finally { Pop-Location }
