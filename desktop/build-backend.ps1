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
}
Push-Location $backend
try {
  & $Python -m pip install --upgrade pyinstaller
  if ($LASTEXITCODE -ne 0) { throw "Could not install PyInstaller" }
  & $Python -m pip install -r requirements.txt
  if ($LASTEXITCODE -ne 0) { throw "Could not install backend requirements" }
  & $Python -m PyInstaller --noconfirm --clean --name genomeatlas-api --onefile --console --collect-all fastapi --collect-all starlette --collect-all uvicorn --collect-all sqlalchemy --collect-all pydantic --collect-all pydantic_settings --collect-all apscheduler --collect-all httpx --collect-all dotenv --collect-submodules app --hidden-import=app.main --hidden-import=app.api.v1 --hidden-import=app.models desktop_entry.py
  if ($LASTEXITCODE -ne 0) { throw "PyInstaller build failed" }
  $exe = Join-Path $backend "dist\genomeatlas-api.exe"
  if (-not (Test-Path $exe)) { throw "Expected backend executable was not produced: $exe" }
  Write-Host "Backend executable ready: $exe" -ForegroundColor Green
} finally { Pop-Location }
