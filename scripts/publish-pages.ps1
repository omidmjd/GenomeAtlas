# Rebuilds the static GitHub Pages edition and publishes it to the gh-pages branch.
#
#   powershell -ExecutionPolicy Bypass -File scripts\publish-pages.ps1
#   powershell -ExecutionPolicy Bypass -File scripts\publish-pages.ps1 -SkipBuild
#
# GitHub Pages serves the repository at https://omidmjd.github.io/GenomeAtlas/
# directly from the gh-pages branch (Settings -> Pages -> Deploy from a branch).
# Every run commits the freshly exported frontend\out to gh-pages and pushes it;
# main is never modified. Pass -SkipBuild to publish an existing export.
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
  throw "Could not find $Fallback. Install it or keep the portable copy under .tools\\."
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
& $git -C $repo ls-remote --exit-code --heads $Remote $Branch *> $null
if ($LASTEXITCODE -eq 0) {
  $hasRemoteBranch = $true
} elseif ($LASTEXITCODE -ne 2) {
  throw "Could not query $Remote (git exit code $LASTEXITCODE). Check network access and GitHub credentials."
}

$tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("GenomeAtlas-pages-" + [guid]::NewGuid().ToString("N"))
$worktreeAdded = $false
$orphan = $null
try {
  if ($hasRemoteBranch) {
    & $git -C $repo fetch $Remote "+${Branch}:$remoteRef" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not fetch $Remote/$Branch." }
    & $git -C $repo worktree add --detach $tmp $remoteRef 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not create a temporary worktree." }
    $worktreeAdded = $true
  } else {
    & $git -C $repo worktree add --detach $tmp 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Could not create a temporary worktree." }
    $worktreeAdded = $true
    Push-Location $tmp
    try {
      $orphan = "pages-" + [guid]::NewGuid().ToString("N")
      & $git checkout --orphan $orphan 2>&1 | Out-Null
      if ($LASTEXITCODE -ne 0) { throw "Could not create the orphan deployment branch." }
      & $git rm -rf --cached . 2>&1 | Out-Null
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

  & $git -C $tmp add -A
  if ($LASTEXITCODE -ne 0) { throw "Could not stage the static export." }
  & $git -C $tmp diff --cached --quiet
  $hasChanges = ($LASTEXITCODE -ne 0)
  if ($hasChanges) {
    & $git -C $tmp commit -q -m "Deploy static site to GitHub Pages"
    if ($LASTEXITCODE -ne 0) { throw "Could not commit the static export." }
    & $git -C $tmp push $Remote "HEAD:refs/heads/$Branch" 2>&1 | Out-Host
    if ($LASTEXITCODE -ne 0) { throw "Could not push to $Remote/$Branch." }
    Write-Host "Published. GitHub Pages will redeploy from $Branch in a minute or two."
  } else {
    Write-Host "Nothing changed; $Remote/$Branch is already up to date."
  }
} finally {
  if ($worktreeAdded) {
    & $git -C $repo worktree remove --force $tmp *> $null
  }
  if (Test-Path -LiteralPath $tmp) {
    Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue
  }
  & $git -C $repo worktree prune *> $null
  if ($orphan) {
    & $git -C $repo branch -D $orphan *> $null
  }
}
