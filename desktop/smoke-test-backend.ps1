[CmdletBinding()]
param([int]$TimeoutSeconds = 60)
$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$exe = Join-Path $repoRoot "backend\dist\genomeatlas-api.exe"
if (-not (Test-Path $exe)) { throw "Frozen backend executable not found: $exe" }

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$listener.Start()
$port = $listener.LocalEndpoint.Port
$listener.Stop()

$smokeDir = Join-Path $env:TEMP "GenomeAtlas-desktop-smoke"
New-Item -ItemType Directory -Force -Path $smokeDir | Out-Null
$dbPath = (Join-Path $smokeDir "smoke.db").Replace("\", "/")
$oldDatabaseUrl = $env:DATABASE_URL
$env:DATABASE_URL = "sqlite:///$dbPath"
$stdout = Join-Path $smokeDir "backend.stdout.log"
$stderr = Join-Path $smokeDir "backend.stderr.log"
$process = $null
try {
  $process = Start-Process -FilePath $exe -ArgumentList @("--host", "127.0.0.1", "--port", "$port") -PassThru -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  $health = $null
  while ((Get-Date) -lt $deadline) {
    if ($process.HasExited) {
      $details = if (Test-Path $stderr) { Get-Content $stderr -Raw } else { "No stderr output." }
      throw "Frozen FastAPI process exited with code $($process.ExitCode). $details"
    }
    try {
      $health = Invoke-RestMethod -Uri "http://127.0.0.1:$port/api/v1/health" -TimeoutSec 2
      break
    } catch { Start-Sleep -Milliseconds 500 }
  }
  if (-not $health) { throw "Frozen FastAPI health endpoint did not respond within $TimeoutSeconds seconds." }
  if ($health.status -ne "ok" -or $health.database -ne "ok") {
    throw "Unexpected backend health payload: $($health | ConvertTo-Json -Compress)"
  }
  if (-not (Test-Path $dbPath)) { throw "SQLite database file was not created at $dbPath" }
  Write-Host "Frozen backend smoke test passed: API healthy and SQLite writable." -ForegroundColor Green
} finally {
  if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force }
  if ($null -eq $oldDatabaseUrl) { Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue }
  else { $env:DATABASE_URL = $oldDatabaseUrl }
}
