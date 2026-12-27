# Start the GenomeAtlas backend (FastAPI/uvicorn) from the repo root.
$repo = Split-Path -Parent $PSScriptRoot
Set-Location (Join-Path $repo "backend")
& ".\.venv\Scripts\python.exe" -m uvicorn app.main:app --host 127.0.0.1 --port 8000
