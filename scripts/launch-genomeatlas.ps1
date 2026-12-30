# GenomeAtlas desktop launcher.
# Starts the backend (FastAPI on 127.0.0.1:8000) and frontend (Next.js on 127.0.0.1:3000)
# hidden in the background if they are not already running, waits for both to respond,
# then opens the app in a dedicated browser window (Chrome/Edge app mode).
$ErrorActionPreference = "Stop"

$repo = Split-Path -Parent $PSScriptRoot
$stateDir = Join-Path $env:LOCALAPPDATA "GenomeAtlas"
$logDir = Join-Path $stateDir "logs"
$profileDir = Join-Path $stateDir "app-profile"
$launchLog = Join-Path $logDir "launch.log"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

$script:boundLog = $launchLog
function Write-Log {
  param([string]$Message)
  $line = "[{0}] {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
  try { Add-Content -Path $script:boundLog -Value $line -Encoding ASCII } catch { }
}

function Test-HttpOk {
  param([string]$Url, [int]$TimeoutMs = 2000)
  try {
    $req = [System.Net.HttpWebRequest]::Create($Url)
    $req.Method = "GET"
    $req.Timeout = $TimeoutMs
    $req.ReadWriteTimeout = $TimeoutMs
    $req.AllowAutoRedirect = $true
    $req.Proxy = $null
    $resp = $req.GetResponse()
    $code = [int]$resp.StatusCode
    $resp.Close()
    return ($code -ge 200 -and $code -lt 400)
  } catch {
    return $false
  }
}

function Get-HttpBody {
  param([string]$Url, [int]$TimeoutMs = 2000)
  try {
    $req = [System.Net.HttpWebRequest]::Create($Url)
    $req.Method = "GET"
    $req.Timeout = $TimeoutMs
    $req.ReadWriteTimeout = $TimeoutMs
    $req.AllowAutoRedirect = $true
    $req.Proxy = $null
    $resp = $req.GetResponse()
    try {
      $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
      return $reader.ReadToEnd()
    } finally {
      $resp.Close()
    }
  } catch {
    return $null
  }
}

# Port 8000 may be held by a different app (e.g. the older GenomicAtlas backend),
# which also answers /api/v1/health. Only treat it as "already running" when the
# response has the GenomeAtlas health shape (assembly + database), otherwise the
# UI would silently talk to the wrong API.
function Test-GenomeAtlasBackend {
  param([string]$Url, [int]$TimeoutMs = 2000)
  $body = Get-HttpBody -Url $Url -TimeoutMs $TimeoutMs
  if (-not $body) { return $false }
  try {
    $json = $body | ConvertFrom-Json
    return ($json.status -eq "ok" -and $json.assembly -and $json.database)
  } catch {
    return $false
  }
}

function Test-GenomeAtlasFrontend {
  param([string]$Url, [int]$TimeoutMs = 2000)
  $body = Get-HttpBody -Url $Url -TimeoutMs $TimeoutMs
  return [bool]($body -and $body -match "GenomeAtlas")
}

function Get-PortOccupant {
  param([int]$Port)
  $conn = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $conn) { return $null }
  $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($conn.OwningProcess)" -ErrorAction SilentlyContinue
  if ($proc) { return ("{0} (pid {1})" -f $proc.Name, $proc.ProcessId) }
  return ("pid {0}" -f $conn.OwningProcess)
}

function Wait-HttpOk {
  param([string]$Url, [int]$Seconds, [string]$Label)
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $deadline) {
    if (Test-HttpOk -Url $Url -TimeoutMs 2000) { return $true }
    Start-Sleep -Milliseconds 750
  }
  Write-Log "$Label did not respond at $Url within $Seconds s"
  return $false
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
  Write-Log "Launcher started (repo: $repo)"

  $backendUrl = "http://127.0.0.1:8000/api/v1/health"
  $frontendUrl = "http://127.0.0.1:3000/"
  $backendDir = Join-Path $repo "backend"
  $frontendDir = Join-Path $repo "frontend"
  $python = Join-Path $backendDir ".venv\Scripts\python.exe"
  $node = Join-Path $repo ".tools\node\node.exe"
  $nextBin = Join-Path $frontendDir "node_modules\next\dist\bin\next"

  # --- Backend -------------------------------------------------------------
  if (Test-GenomeAtlasBackend -Url $backendUrl) {
    Write-Log "Backend already running on port 8000"
  } else {
    $occupant = Get-PortOccupant -Port 8000
    if ($occupant) {
      throw "Port 8000 is in use by another service: $occupant. It is not the GenomeAtlas backend. Stop it (for example the GenomicAtlas backend) and launch GenomeAtlas again."
    }
    if (-not (Test-Path -LiteralPath $python)) { throw "Backend interpreter not found: $python" }
    Write-Log "Starting backend"
    Start-Process -FilePath $python `
      -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
      -WorkingDirectory $backendDir -WindowStyle Hidden `
      -RedirectStandardOutput (Join-Path $logDir "backend.out.log") `
      -RedirectStandardError (Join-Path $logDir "backend.err.log") | Out-Null
    if (-not (Wait-HttpOk -Url $backendUrl -Seconds 60 -Label "Backend")) {
      throw "The backend API did not become ready. See $logDir\backend.err.log"
    }
    Write-Log "Backend is ready"
  }

  # --- Frontend ------------------------------------------------------------
  if (Test-GenomeAtlasFrontend -Url $frontendUrl) {
    Write-Log "Frontend already running on port 3000"
  } else {
    $occupant = Get-PortOccupant -Port 3000
    if ($occupant) {
      throw "Port 3000 is in use by another service: $occupant. It is not the GenomeAtlas frontend. Stop it and launch GenomeAtlas again."
    }
    if (-not (Test-Path -LiteralPath $node)) { throw "Node runtime not found: $node" }
    if (-not (Test-Path -LiteralPath $nextBin)) { throw "Next.js not found: $nextBin" }

    $buildId = Join-Path $frontendDir ".next\BUILD_ID"
    if (-not (Test-Path -LiteralPath $buildId)) {
      Write-Log "No production build found - building frontend (first launch only)"
      $buildLog = Join-Path $logDir "frontend-build.log"
      $buildErrLog = Join-Path $logDir "frontend-build.err.log"
      # Do not invoke node directly with *> here: Windows PowerShell 5.1 turns
      # any stderr line into a terminating NativeCommandError when
      # $ErrorActionPreference is Stop, which aborted the build silently.
      $buildProc = Start-Process -FilePath $node `
        -ArgumentList "`"$nextBin`"", "build" `
        -WorkingDirectory $frontendDir -WindowStyle Hidden -Wait -PassThru `
        -RedirectStandardOutput $buildLog `
        -RedirectStandardError $buildErrLog
      if ($buildProc.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $buildId)) {
        Write-Log "Frontend build failed (exit code $($buildProc.ExitCode)). See $buildErrLog"
        throw "Frontend build failed (exit code $($buildProc.ExitCode)). See $logDir\frontend-build.err.log"
      }
      Write-Log "Frontend build complete"
    }

    Write-Log "Starting frontend"
    Start-Process -FilePath $node `
      -ArgumentList "`"$nextBin`"", "start", "-p", "3000" `
      -WorkingDirectory $frontendDir -WindowStyle Hidden `
      -RedirectStandardOutput (Join-Path $logDir "frontend.out.log") `
      -RedirectStandardError (Join-Path $logDir "frontend.err.log") | Out-Null
    if (-not (Wait-HttpOk -Url $frontendUrl -Seconds 60 -Label "Frontend")) {
      throw "The frontend did not become ready. See $logDir\frontend.err.log"
    }
    Write-Log "Frontend is ready"
  }

  # --- Open the app window -------------------------------------------------
  $appUrl = "http://localhost:3000/"
  $browser = Find-Browser
  if ($browser) {
    if (-not (Test-Path -LiteralPath $profileDir)) { New-Item -ItemType Directory -Force -Path $profileDir | Out-Null }
    Write-Log "Opening app window with $browser"
    $browserArgs = @(
      "--app=$appUrl",
      "--user-data-dir=$profileDir",
      "--window-size=1440,940",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-features=Translate"
    )
    Start-Process -FilePath $browser -ArgumentList $browserArgs | Out-Null
  } else {
    Write-Log "No Chromium browser found - opening default browser"
    Start-Process $appUrl | Out-Null
  }
  Write-Log "Launch complete"
} catch {
  $msg = $_.Exception.Message
  if (-not $msg) { $msg = ($_ | Out-String).Trim() }
  if (-not $msg) { $msg = "Unknown launcher error" }
  Write-Log "ERROR: $msg"
  try {
    $ws = New-Object -ComObject WScript.Shell
    $ws.Popup("GenomeAtlas could not start.`n`n$msg`n`nLog folder: $logDir", 0, "GenomeAtlas", 48) | Out-Null
  } catch { }
  exit 1
}
