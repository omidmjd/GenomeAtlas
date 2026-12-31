# GenomicsAtlas Desktop runtime packaging

The Windows installer bundles FastAPI as `backend/genomeatlas-api.exe`.
Build the backend executable on Windows before packaging:

```powershell
cd desktop
npm install
npm run dist:win
```

The `dist:win` script builds the API with PyInstaller, creates the icon, validates
all installer inputs, and then invokes electron-builder/NSIS. The frontend static
export must be copied to `desktop/site/` before packaging. The packaging check
fails rather than producing a misleading installer if either payload is missing.

The Electron main process launches the API on an available loopback port, waits
for `/api/v1/health`, and proxies same-origin `/api/*` requests. SQLite is written
to `%APPDATA%/GenomicsAtlas/data/genomeatlas.db`, not into the read-only install
folder. Closing the app terminates the API child process.

A release is not considered verified until the installer is installed and launched
on a clean Windows 10/11 machine, the health endpoint responds, a local database
record can be read/written, and the app still opens with network access disabled.

`all-cached` processes records already present in SQLite; it does not mean that the
complete human genome or all known human variants have been downloaded. The app
must display actual record counts, source provenance, last refresh timestamps, and
partial-source warnings.
