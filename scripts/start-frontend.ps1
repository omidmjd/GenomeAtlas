# Start the GenomeAtlas frontend (Next.js dev server) from the repo root.
$repo = Split-Path -Parent $PSScriptRoot
$nodeDir = Join-Path $repo ".tools\node"
Set-Location (Join-Path $repo "frontend")
$env:PATH = "$nodeDir;$env:PATH"
& "npm.cmd" run dev
