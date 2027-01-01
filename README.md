# GenomeAtlas

GenomeAtlas is a full-stack human genomics knowledge platform: a Next.js (React/TypeScript/Tailwind)
frontend with Cytoscape.js knowledge-graph and chromosome ideogram visualizations, a Python
FastAPI backend, and a SQLAlchemy database (SQLite locally, PostgreSQL in production). It
aggregates real data from MyGene.info, Ensembl, UniProtKB/Swiss-Prot, NCBI ClinVar,
Reactome, ChEMBL and the UCSC Genome Browser (hg38), with caching, provenance and
automated refresh.

> GenomeAtlas is a research/education knowledge platform, not a medical device. It does not
> provide individual diagnoses.

## Live site (GitHub Pages)

A read-only edition of GenomeAtlas is published at
**https://omidmjd.github.io/GenomeAtlas/** — it opens in any modern browser on Windows,
macOS, Linux, iPhone/iPad and Android, with no install or backend required. On phones, use
the browser's **Add to Home Screen** option to keep it as a full-screen icon.

- [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) builds the
  Next.js frontend as a static export (`STATIC_EXPORT=1`, `NEXT_PUBLIC_STATIC_API=1`,
  `NEXT_PUBLIC_BASE_PATH=/GenomeAtlas`) and deploys it to GitHub Pages on every push to
  `main` (Pages source: **GitHub Actions**).
- [`scripts/publish-pages.ps1`](scripts/publish-pages.ps1) builds the same static export
  locally and pushes it to the `gh-pages` branch. Set Pages source to **Deploy from a branch**
  → `gh-pages` / `/ (root)` to serve that branch; this is the fallback when Actions is
  unavailable or when publishing a prebuilt export with `-SkipBuild`.
- Instead of calling FastAPI, the exported site answers API requests from the bundled JSON
  snapshot in [`frontend/public/api-snapshot/`](frontend/public/api-snapshot). The committed
  snapshot currently contains 12 fully cached genes with 1,307 linked ClinVar variant records,
  plus diseases, pathways, therapeutics and knowledge graphs. The separate searchable disease
  gene catalogue contains 264 unique human gene symbols; all 264 are discoverable from
  `/genes` and global search, and genes missing from the static snapshot show an explicit
  authoritative-resource fallback rather than a false full-data page.
- Static mode is opt-in at build time only. Local development, the desktop app, and the
  same-Wi-Fi phone/tablet setup keep using the live FastAPI backend with no configuration
  changes.

The published site is a finite, read-only snapshot rather than the whole human genome. For
live upstream lookups from anywhere, deploy the FastAPI backend and frontend to an always-on
cloud host (or expose the PC through a private tunnel); see `docs/ARCHITECTURE.md`.

To refresh the published data, run the backend locally and regenerate the snapshot.
The snapshot builder now reads all 264 symbols from
`frontend/data/disease-gene-index.ts`, resolves each through the live gene service, and
fails rather than claiming a complete snapshot if any curated symbol cannot be resolved.
It then fetches the full available gene details, ClinVar groups, disease associations,
pathways, therapeutics and graph data before rebuilding and publishing:

```powershell
# terminal 1, from backend\: live API on http://127.0.0.1:8000
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
# terminal 2, from the repository root: refresh frontend\public\api-snapshot\
backend\.venv\Scripts\python.exe scripts\build_static_snapshot.py
# optional: rebuild the static export and push it to the gh-pages fallback branch
powershell -ExecutionPolicy Bypass -File scripts\publish-pages.ps1
```

For the complete male-infertility catalogue, warm all 107 symbols before building the snapshot:

```powershell
# From the repository root; resolves the canonical catalogue through MyGene/Ensembl/UniProt
python scripts\\warm_infertility_genes.py
# Then start the API in one terminal (from backend\\)
.\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --port 8000
# In a second terminal (from the repository root)
backend\\.venv\\Scripts\\python.exe scripts\\build_static_snapshot.py
```

The warm-up script validates that the catalogue contains exactly 107 unique symbols and reports unresolved genes instead of silently treating a partial refresh as complete. The snapshot builder then exports every gene present in the backend cache, including gene details, disease/pathway/therapeutic associations, graph payloads and ClinVar variant groups where upstream data is available. The snapshot remains read-only on GitHub Pages; live upstream refresh still requires the FastAPI backend.

Then commit the refreshed snapshot under `frontend\public\api-snapshot\` and push to `main`;
the Pages workflow rebuilds and redeploys the public site automatically. Pushing a change to
`.github/workflows/` needs a token with the `workflow` scope (or edit the workflow in the
GitHub web UI).

## Male infertility gene catalogue

The expansion is informed by a 2025 systematic review of 191 monogenic gene–disease relationships (100 with at least moderate evidence) and current ClinGen Reproductive/Motile Ciliopathy curation. See [the systematic review](https://www.frontiersin.org/journals/endocrinology/articles/10.3389/fendo.2025.1643543/full) and [ClinGen gene validity](https://clinicalgenome.org/).

The frontend includes an interactive andrology catalogue at `/infertility` with **107 gene symbols** spanning Y-chromosome AZF regions, spermatogenesis/meiosis, sperm motility and flagellar structure, sperm morphology/acrosome and head-tail attachment, fertilisation/oocyte activation, obstructive/ductal causes, and endocrine or gonadal development.

- Search and filter by gene symbol, phenotype, inheritance pattern, and category.
- Gene symbols are clickable. On the static GitHub Pages build, symbols without a bundled local detail page open a human-specific NCBI Gene search rather than a missing local route.
- The catalogue now includes 34 additional genes drawn from a 2025 systematic evidence assessment and ClinGen gene–disease curation; evidence labels are shown where a source-specific level was available. The catalogue is a research/discovery index, not a validated diagnostic panel. Gene–disease validity and variant pathogenicity must be assessed independently using current clinical evidence and the patient's phenotype.
- The 107-gene andrology catalogue is separate from the **12-gene** cached GenomeAtlas API snapshot described above. Adding a gene to the andrology catalogue does not automatically add its ClinVar variants, disease/pathway links, or full detail page to the static API snapshot.

## Quick start (Windows)

Prerequisites: Python 3.10+ and Node.js (a portable Node is bundled under `.tools\node`).

1. Backend:

   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m venv .venv   # first time only
   .\.venv\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv\Scripts\python.exe -m app.ingestion.refresh --all --warm BRCA1 TP53 EGFR BRAF
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
   ```

2. Frontend (port 3000):

   ```powershell
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```

   By default the browser calls the API on its own origin (`/api/v1`), and Next.js
   forwards `/api/*` to the FastAPI backend at `http://127.0.0.1:8000` (override with
   `BACKEND_ORIGIN`). Because nothing is hard-coded to `127.0.0.1` on the client, the
   same server also works from a phone or tablet on the network.

Or use the helper scripts in `scripts/` (`start-backend.ps1`, `start-frontend.ps1`).

## Desktop app (Windows)

GenomeAtlas can be installed as a desktop app with its own icon and launcher:

- Double-click **GenomeAtlas** on the Desktop (or Start Menu → GenomeAtlas).
  The launcher starts the FastAPI backend and the Next.js production frontend hidden in
  the background (building the frontend first if no production build exists), waits until
  both respond, then opens the app in its own Chromium app window.
- The interface is the illustrated **Beta**: custom SVG art, G-banded ideograms,
  exon–intron transcript diagrams, locus viewer, variant classification filters,
  evidence/uncertainty badges and a Cytoscape knowledge graph, with light and dark themes.
- Logs live in `%LOCALAPPDATA%\GenomeAtlas\logs` (`launch.log`, `backend.*.log`,
  `frontend.*.log`).
- Stop the background servers from Start Menu → GenomeAtlas → **Stop GenomeAtlas**, or run
  `scripts\stop-genomeatlas.ps1`.

Rebuild and reinstall the shortcuts after changes:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\install-desktop.ps1
```

or double-click `scripts\install-desktop.bat`. Pass `-SkipBuild` to refresh shortcuts only,
or `-Uninstall` to remove them. The launcher is `scripts\GenomeAtlas.vbs` +
`scripts\launch-genomeatlas.ps1`; the app icon, favicon and PWA manifest assets are generated
from `scripts\assets\genomeatlas-icon.svg`.

## iPhone / iPad (Home Screen app)

GenomeAtlas can be used on an iPhone as a full-screen, icon-based Home Screen app while the
PC keeps running the servers. No Mac, Xcode or App Store account is needed — Safari's
**Add to Home Screen** installs it with its own icon and standalone window.

1. Start GenomeAtlas on the PC (double-click **GenomeAtlas** on the Desktop).
2. Connect the iPhone to the **same Wi-Fi network** as the PC — or, easiest on the go,
   turn on the iPhone **Personal Hotspot** and join it from the PC.
3. On the PC, double-click **GenomeAtlas on iPhone** on the Desktop (also in Start Menu →
   GenomeAtlas). It detects the PC's current network address, renders a QR poster
   (`GenomeAtlas on iPhone.png` on the Desktop) and opens it. You can also run
   `powershell -ExecutionPolicy Bypass -File scripts\show-iphone-qr.ps1`.
4. On the iPhone, scan the QR with the **Camera** app and tap the link to open it in Safari
   (or type the printed address, e.g. `http://172.20.10.6:3000/`, into Safari).
5. In Safari tap **Share → Add to Home Screen → Add**. GenomeAtlas appears on the Home
   Screen and opens full-screen with its own icon, splash background and theme colour.

How it works and what to know:

- The Next.js server on port 3000 listens on all interfaces, and it now proxies `/api/*` to
  the FastAPI backend, which stays bound to `127.0.0.1:8000`. Only port 3000 needs to be
  reachable from the phone; API traffic never goes cross-origin.
- If Windows Firewall prompts about Node.js, allow it on **Private** and **Public** networks
  (an inbound rule for the bundled `node.exe` already exists on most installs).
- The phone must be on the same network as the PC, and the PC must stay on while you use the
  app. It is not reachable over cellular data on its own.
- The PC's address can change between networks (the iPhone hotspot gives `172.20.10.x`;
  home Wi-Fi usually gives `192.168.x.x`). If the Home Screen app stops loading, reconnect
  the PC to the same network, run **GenomeAtlas on iPhone** again and open the new address
  in Safari.
- iOS home-screen icons and the manifest are generated from the same master icon:
  `app\apple-icon.png` (180×180 opaque), `app\icon.svg`, `app\favicon.ico`,
  `app\manifest.ts` and `public\icons\*`.
- `scripts\iphone_qr.py` uses the optional `qrcode` package
  (`backend\requirements-tools.txt`) to draw the QR code locally; the script installs it
  into the backend venv on first use.

For use from anywhere with no PC running (Wi-Fi, cellular data, any device), open the public
site above. For live upstream lookups from anywhere, deploy the same frontend and backend to a
cloud host or expose the PC through a private tunnel; see `docs/ARCHITECTURE.md`
("Same-origin API proxy and device access").

## Android (native app)

GenomeAtlas can be installed on Android as a real, signed APK with its own launcher icon and
full-screen window — no Play Store, Google account or Android Studio needed. The APK is a thin
native WebView shell (~340 KB) built on this PC from the sources in `android/`; it loads every
page live from the GenomeAtlas server on the PC, so data, provenance and evidence labels are
identical to the desktop app.

To use the public website on Android with no PC, open
`https://omidmjd.github.io/GenomeAtlas/` in Chrome and choose **⋮ → Add to Home screen**.
The APK workflow below is for the live local server over the same Wi-Fi network.

1. Start GenomeAtlas on the PC (double-click **GenomeAtlas** on the Desktop).
2. Connect the Android phone to the **same Wi-Fi network** as the PC (or join the phone's
   hotspot from the PC).
3. On the PC, double-click **GenomeAtlas on Android** on the Desktop (also in Start Menu →
   GenomeAtlas). It detects the PC's current address, renders a QR poster
   (`GenomeAtlas on Android.png` on the Desktop) and opens it. You can also run
   `powershell -ExecutionPolicy Bypass -File scripts\show-android-qr.ps1`.
4. On the phone, scan the QR with the Camera or Chrome. The link opens the installer page at
   `http://<PC-IP>:3000/android`; tap **Download GenomeAtlas.apk**.
5. Open the downloaded file and allow Chrome (or your file manager) to install unknown apps
   when Android asks, then tap **Install → Open**. GenomeAtlas appears in the app drawer and on
   the Home screen.

How it works and what to know:

- Package `com.genomeatlas.app`, version 1.0, Android 7.0+ (minSdk 24, targetSdk 34),
  `INTERNET` permission and cleartext HTTP enabled for the LAN server.
- The build-time default server address is baked in from the PC's LAN IP (`http://<PC-IP>:3000`,
  `http://172.20.10.6:3000` at the time of writing). If the PC's address changes later and the
  app cannot connect, it shows a connection screen where you can type the new address (shown on
  the PC by **GenomeAtlas on Android**) and tap Connect; the app remembers it.
- Links to external sites (Ensembl, NCBI, UniProt, ChEMBL, Reactome…) open in the phone's
  browser; GenomeAtlas pages stay inside the app. The Android back button walks WebView history.
- The installer page is a normal Next.js route (`frontend/app/android/page.tsx`), and the APK is
  published to `frontend/public/downloads/GenomeAtlas-android.apk` and served at
  `http://<PC-IP>:3000/downloads/GenomeAtlas-android.apk`. The installer page and APK are also
  included in the static GitHub Pages demo (`/GenomeAtlas/android/`).
- The APK is signed with a local self-signed key (`android\genomeatlas-dev.keystore`, generated
  on the first build). Keep that file if you want future rebuilds to install over the existing
  app; it is excluded from version control.
- Rebuild after changes with
  `powershell -ExecutionPolicy Bypass -File scripts\build-android-apk.ps1` (pass
  `-ServerUrl http://<ip>:3000` to bake a different default). The script downloads a portable
  JDK 17 + Android build-tools 34 + Android 14 platform into `.tools\android` on first use,
  compiles resources with `aapt2`, Java with `javac` + `d8`, and aligns/signs with `zipalign` +
  `apksigner`. Output: `dist\GenomeAtlas-android.apk`, also copied to
  `frontend\public\downloads\GenomeAtlas-android.apk`.
- No Android device or emulator was available on this PC, so the APK is verified statically
  (`aapt2 dump badging`, `zipalign -c -v 4`, `apksigner verify`) rather than runtime-tested.
- Without installing anything, Chrome on Android can still open `http://<PC-IP>:3000/` and use
  **⋮ → Add to Home screen** (a browser shortcut — Chrome only installs full WebAPK apps from
  HTTPS origins, so over plain HTTP the APK above gives the native shell).

## Docker (PostgreSQL)

`docker-compose.yml` starts a PostgreSQL 16 database; set `DATABASE_URL` to
`postgresql+psycopg://postgres:postgres@db:5432/genomeatlas` in `backend/.env`.

## Layout

- `backend/` — FastAPI app (`app/`), SQLAlchemy models, source clients, domain services,
  routers, ingestion CLI (`python -m app.ingestion.refresh`) and optional APScheduler
  refresh jobs (`SCHEDULER_ENABLED=true`).
- `frontend/` — Next.js 15 App Router app (pages under `app/`), Tailwind CSS, Cytoscape.js
  graph canvas, custom SVG ideogram/locus viewers. `frontend/public/api-snapshot/` holds the
  read-only JSON data used by the GitHub Pages build; `frontend/lib/static-api.ts` adapts it to
  the same client API as FastAPI.
- `scripts/` — dev start helpers, desktop launcher (`GenomeAtlas.vbs`,
  `launch-genomeatlas.ps1`), `stop-genomeatlas.ps1`, `install-desktop.ps1`/`.bat`, QR poster
  helpers (`show-iphone-qr.ps1`, `show-android-qr.ps1`, `iphone_qr.py`), `build-android-apk.ps1`,
  `build_static_snapshot.py` (refreshes the bundled snapshot from the local API),
  `publish-pages.ps1` (rebuilds the static export and pushes it to the `gh-pages` fallback
  branch) and icon assets.
- `.github/workflows/deploy-pages.yml` — GitHub Actions workflow that builds the static
  export and deploys it to GitHub Pages on every push to `main`.
- `gh-pages` branch (remote) — generated static export published by
  `scripts\publish-pages.ps1`; served only when the Pages source is set to
  **Deploy from a branch** → `gh-pages`.
- `android/` — native Android WebView shell (`AndroidManifest.xml`,
  `src/com/genomeatlas/app/MainActivity.java`, resources); built into
  `dist\GenomeAtlas-android.apk` by `scripts\build-android-apk.ps1`.
- `docs/` — architecture, data sources, roadmap.
- `.tools/` — portable Node.js (and, after the first Android build, portable JDK/Android
  build-tools/platform) used on machines without them installed.

## Data refresh

- `--chromosomes`: Ensembl assembly lengths + UCSC hg38 cytoBand → `Chromosome`, `Cytoband`.
- `--genes`: UCSC `ncbiRefSeqSelect` → `ChromosomeGene` (RefSeq Select gene models).
- `--warm BRCA1 TP53 EGFR BRAF`: prefetch demo genes (MyGene → Ensembl → UniProt).
- `--stale`: re-fetch cached genes older than the gene TTL.
- Scheduler (opt-in): daily stale refresh, weekly reference refresh.

## API overview

All endpoints are under `/api/v1`. Highlights:

- `GET /api/v1/health`, `/api/v1/meta/stats`, `/api/v1/meta/sources`
- `GET /api/v1/chromosomes`, `/api/v1/chromosomes/{name}`, `GET /api/v1/genome/ideogram`
- `GET /api/v1/search?q=`
- `GET /api/v1/genes/{identifier}` (symbol, Ensembl ID or Entrez ID)
- `GET /api/v1/genes/{id}/variants?classification=pathogenic|vus|benign|all`
- `GET /api/v1/genes/{id}/diseases`, `/pathways`, `/therapeutics`, `/graph`
- `GET /api/v1/variants/{uid}`, `GET /api/v1/diseases`, `/diseases/{id}`,
  `GET /api/v1/pathways`, `/pathways/{st_id}`, `GET /api/v1/therapeutics`, `/therapeutics/{chembl_id}`

Every response carries provenance (source, URL, retrieval time) and `warnings` when a
source is degraded or data is partial.

## Scientific accuracy

- Gene–disease associations are split into `uniprot_curated_annotation` (UniProtKB curated)
  and `ensembl_phenotype_annotation` (Ensembl-aggregated phenotype evidence, often variant-level).
- Variant classifications come from ClinVar and are never presented as gene–disease validity.
- ChEMBL phase is molecule-level; investigational agents are explicitly labelled.
- Nothing in the platform constitutes a diagnosis or patient-specific advice.

## Author

Created by **Omid Majidian** ([@omidmjd](https://github.com/omidmjd)).

## License

[MIT](LICENSE)
