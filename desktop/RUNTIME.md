# GenomicsAtlas Desktop runtime packaging

The Windows installer bundles FastAPI as `backend/genomeatlas-api.exe` and the
Next.js static frontend under `desktop/site/`. Build on Windows:

```powershell
cd desktop
npm install
npm run dist:win
```

The `dist:win` script:
1. Installs frontend dependencies reproducibly with `npm ci`.
2. Exports the frontend with `STATIC_EXPORT=1` and `NEXT_PUBLIC_STATIC_API=0`,
   so the desktop build uses the local FastAPI service rather than the GitHub
   Pages JSON snapshot.
3. Downloads the current official HGNC complete set and creates a distributable
   SQLite seed database, then builds the FastAPI service with PyInstaller.
4. Smoke-tests the frozen API against the seed database, including the local
   health endpoint and HGNC catalog record count.
5. Generates the Windows icon, validates all installer payloads, and invokes
   electron-builder/NSIS.

On first launch, Electron copies the bundled HGNC seed into the user data directory
only if no local database exists. Existing user databases are never overwritten.
The Electron main process launches the API on an available loopback port, waits
for a successful `/api/v1/health` response, and proxies same-origin `/api/*`
requests. SQLite is written to
`%APPDATA%/GenomicsAtlas/data/genomeatlas.db`, not into the read-only install
folder. The desktop runtime enables the optional refresh scheduler. Closing the
app terminates the API child process.

## Human gene reference catalog

The HGNC complete-set importer populates the indexed `reference_genes` table in
the same local SQLite database. The Gene Catalog page supports local search and
an explicit online refresh. The weekly reference scheduler also refreshes HGNC.
HGNC reference coverage must be reported separately from cached gene annotations,
ClinVar variants, Reactome pathways and ChEMBL therapeutics. A reference symbol
record does not imply that all downstream evidence has been downloaded.

## Release acceptance

A release is not considered verified until:
- Windows CI builds the x64 NSIS installer.
- The installer is installed and launched on a clean Windows 10/11 machine.
- The local API health endpoint responds and SQLite records persist after restart.
- The app opens and local catalog searches work with network access disabled, using the preloaded HGNC seed.
- An online HGNC refresh completes and reports its source and retrieval timestamp.
- At least one gene detail/graph workflow is refreshed online and then re-opened
  successfully offline.

`all-cached` processes records already present in SQLite; it does not mean that
the complete human genome or all known human variants have been downloaded.
