# Rebuilds the static GitHub Pages edition and publishes it to the gh-pages branch.
#
#   powershell -ExecutionPolicy Bypass -File scripts\publish-pages.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\publish-pages.ps1 -SkipBuild
#
# GitHub Pages serves the repository at https://omidmjd.github.io/GenomeAtlas/.
# The default deployment path is the GitHub Actions workflow
# (.github/workflows/deploy-pages.yml), which builds and deploys on every push to
# main. This script is the branch-based fallback: when Pages is set to
# Settings -> Pages -> Deploy from a branch -> gh-pages, every run commits the
# freshly exported frontend\out to gh-pages and pushes it; main is never
# modified. Pass -SkipBuild to publish an existing export.
param(
  [string]$Remote = "origin",
  [string]$Branch = "gh-pages",
  [string]$BasePath = "/GenomeAtlas",
  [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot
$frontend = Join-Path $repo "frontend"
$out = Join-Path $frontend "out"

function Resolve-Tool {
  param([string]$Preferred, [string]$Fallback)
  if (Test-Path -LiteralPath $Preferred) { return $Preferred }
  $cmd = Get-Command $Fallback -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  throw "Could not find $Fallback. Install it or keep the portable copy under .tools\."
}

$nodeDir = Join-Path $repo ".tools\node"
if (Test-Path -LiteralPath (Join-Path $nodeDir "node.exe")) {
  $env:Path = "$nodeDir;$env:Path"
}
$npm = Resolve-Tool -Preferred (Join-Path $nodeDir "npm.cmd") -Fallback "npm.cmd"
$git = Resolve-Tool -Preferred (Join-Path $repo ".tools\git\cmd\git.exe") -Fallback "git"
$gitRoot = Split-Path -Parent (Split-Path -Parent $git)
$gitBin = Join-Path $gitRoot "mingw64\bin"
if (Test-Path -LiteralPath $gitBin) { $env:Path = "$gitBin;$env:Path" }

# Windows PowerShell 5.1 turns native stderr into terminating errors when it is
# merged with 2>&1 and $ErrorActionPreference is Stop. Git writes normal progress
# ("Preparing worktree", push status) to stderr, so run it with Continue and judge
# success by the exit code only.
function Invoke-Git {
  param([string[]]$Arguments)
  $previous = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    $output = & $git @Arguments 2>&1
    $code = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previous
  }
  return [pscustomobject]@{
    ExitCode = $code
    Output = @($output | ForEach-Object { "$_" })
  }
}

if (-not $SkipBuild) {
  Write-Host "Building static export (base path $BasePath) ..."
  $env:STATIC_EXPORT = "1"
  $env:NEXT_PUBLIC_STATIC_API = "1"
  $env:NEXT_PUBLIC_BASE_PATH = $BasePath
  $env:NEXT_TELEMETRY_DISABLED = "1"
  Push-Location $frontend
  try {
    & $npm run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed (exit code $LASTEXITCODE)." }
  } finally {
    Pop-Location
  }
}

if (-not (Test-Path -LiteralPath (Join-Path $out "index.html"))) {
  throw "No static export found at $out. Run without -SkipBuild first."
}
$noJekyll = Join-Path $out ".nojekyll"
if (-not (Test-Path -LiteralPath $noJekyll)) {
  New-Item -ItemType File -Path $noJekyll | Out-Null
}

Write-Host "Publishing $out to $Remote/$Branch ..."
$remoteRef = "refs/remotes/$Remote/$Branch"
$hasRemoteBranch = $false
$probe = Invoke-Git @("-C", $repo, "ls-remote", "--exit-code", "--heads", $Remote, $Branch)
if ($probe.ExitCode -eq 0) {
  $hasRemoteBranch = $true
} elseif ($probe.ExitCode -ne 2) {
  $detail = ($probe.Output | Select-Object -Last 1)
  throw "Could not query $Remote (git exit code $($probe.ExitCode)): $detail"
}

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("GenomeAtlas-pages-" + [guid]::NewGuid().ToString("N"))
$worktreeAdded = $false
$orphan = $null
try {
  if ($hasRemoteBranch) {
    $res = Invoke-Git @("-C", $repo, "fetch", $Remote, "+${Branch}:$remoteRef")
    if ($res.ExitCode -ne 0) { throw "Could not fetch ${Remote}/${Branch}: $($res.Output -join ' ')" }
    $res = Invoke-Git @("-C", $repo, "worktree", "add", "--detach", $tmp, $remoteRef)
    if ($res.ExitCode -ne 0) { throw "Could not create a temporary worktree: $($res.Output -join ' ')" }
    $worktreeAdded = $true
  } else {
    $res = Invoke-Git @("-C", $repo, "worktree", "add", "--detach", $tmp)
    if ($res.ExitCode -ne 0) { throw "Could not create a temporary worktree: $($res.Output -join ' ')" }
    $worktreeAdded = $true
    Push-Location $tmp
    try {
      $orphan = "pages-" + [guid]::NewGuid().ToString("N")
      $res = Invoke-Git @("checkout", "--orphan", $orphan)
      if ($res.ExitCode -ne 0) { throw "Could not create the orphan deployment branch: $($res.Output -join ' ')" }
      $res = Invoke-Git @("rm", "-rf", "--cached", ".")
      if ($res.ExitCode -ne 0) { throw "Could not clear the orphan index: $($res.Output -join ' ')" }
    } finally {
      Pop-Location
    }
    Get-ChildItem -LiteralPath $tmp -Force |
      Where-Object { $_.Name -ne ".git" } |
      Remove-Item -Recurse -Force
  }

  if ($hasRemoteBranch) {
    Get-ChildItem -LiteralPath $tmp -Force |
      Where-Object { $_.Name -ne ".git" } |
      Remove-Item -Recurse -Force
  }
  Get-ChildItem -LiteralPath $out -Force |
    Copy-Item -Destination $tmp -Recurse -Force

  $res = Invoke-Git @("-C", $tmp, "add", "-A")
  if ($res.ExitCode -ne 0) { throw "Could not stage the static export: $($res.Output -join ' ')" }
  $res = Invoke-Git @("-C", $tmp, "diff", "--cached", "--quiet")
  if ($res.ExitCode -eq 0) {
    $hasChanges = $false
  } elseif ($res.ExitCode -eq 1) {
    $hasChanges = $true
  } else {
    throw "Could not inspect staged changes: $($res.Output -join ' ')"
  }
  if ($hasChanges) {
    $res = Invoke-Git @("-C", $tmp, "commit", "-q", "-m", "Deploy static site to GitHub Pages")
    if ($res.ExitCode -ne 0) { throw "Could not commit the static export: $($res.Output -join ' ')" }
    $res = Invoke-Git @("-C", $tmp, "push", $Remote, "HEAD:refs/heads/$Branch")
    $res.Output | ForEach-Object { Write-Host $_ }
    if ($res.ExitCode -ne 0) { throw "Could not push to $Remote/$Branch." }
    Write-Host "Published. GitHub Pages will redeploy from $Branch in a minute or two."
  } else {
    Write-Host "Nothing changed; $Remote/$Branch is already up to date."
  }
} finally {
  if ($worktreeAdded) {
    Invoke-Git @("-C", $repo, "worktree", "remove", "--force", $tmp) | Out-Null
  }
  if (Test-Path -LiteralPath $tmp) {
    Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  }
  Invoke-Git @("-C", $repo, "worktree", "prune") | Out-Null
  if ($orphan) {
    Invoke-Git @("-C", $repo, "branch", "-D", $orphan) | Out-Null
  }
}
