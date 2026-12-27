# GenomeAtlas Architecture

This document describes the architecture, database schema, API strategy and implementation
roadmap of GenomeAtlas.

## 1. Architecture overview

GenomeAtlas is a three-tier system:

```
┌─────────────────────────────┐
│  Frontend (Next.js 15)      │  app router, React 19, TypeScript,
│  - pages per entity         │  Tailwind CSS 3, Cytoscape.js
│  - components (ideogram,    │  (knowledge graph), custom
│    locus viewer, provenance)│  SVG genome views, lucide-react icons
└──────────────┬──────────────┘
               │  REST (JSON; same-origin /api proxy, CORS enabled)
┌──────────────▼──────────────┐
│  Backend (FastAPI)         │  Python 3.10+, SQLAlchemy 2 ORM,
│  - /api/v1 routers         │  httpx clients with retries/rate limits
│  - domain services        │
│  - structured error handling
└──────────────┬──────────────┘
               │  SQLAlchemy (SQLite locally, PostgreSQL in production)
┌──────────────▼──────────────┐
│  Database (SQLite file /   │  ORM models for chromosomes, genes,
│  PostgreSQL via URL)       │  variants, diseases, pathways, drugs,
│                            │  api_cache (write-through cache) and
│                            │  refresh_logs
└─────────────────────────────┘
```

Upstream scientific sources (MyGene.info, Ensembl REST, UniProtKB REST, NCBI E-utilities
(ClinVar), Reactome Content Service, ChEMBL, UCSC API) are accessed only from the backend.
The frontend never talks to upstream sources directly.

### Key design decisions

- **Async-first backend**: all upstream calls use `httpx.AsyncClient` via a shared
  `SourceClient` wrapper that adds rate limiting (`min_interval`), request timeouts,
  retries with exponential backoff and provenance capture.
- **Caching**: a write-through `api_cache` table stores upstream responses with TTLs
  (search 1 h, gene records 7 d, variants 24 h, diseases/pathways/therapeutics 7 d,
  chromosomes 30 d). Individual entity tables are refreshed and re-linked when an
  upstream response is ingested.
- **Degraded mode**: if an upstream source is down, the API serves cached data, marks
  `source_status: "degraded"` and returns `warnings`; it never invents data.
- **Structured errors**: domain exceptions (`NotFoundError`, `BadRequestError`,
  `UpstreamUnavailableError`) map to HTTP 404/400/503 with a JSON `detail` object
  `{code, message, ...}`.
- **Validation**: query parameters are validated by FastAPI (e.g. `classification`
  restricted to `pathogenic | vus | benign | all`).
- **Refresh automation**: a CLI (`python -m app.ingestion.refresh`) plus optional
  APScheduler jobs (daily stale gene refresh, weekly reference refresh) when
  `SCHEDULER_ENABLED=true`.

## 2. Database schema (SQLAlchemy models)

Tables (SQLite locally; PostgreSQL-ready):

| Table | Purpose |
| --- | --- |
| `Chromosome` | name, slug, RefSeq accession, Ensembl name, length, assembly |
| `Cytoband` | cytoband name/start/end/stain per chromosome |
| `ChromosomeGene` | RefSeq Select gene models per chromosome (symbol, RefSeq accession, coordinates, strand, cytoband) |
| `Gene` | Ensembl gene records (symbol, entrez_id, coordinates, biotype, summary, aliases, HGNC/OMIM, UniProt accession, transcripts, protein info, raw MyGene data, source URLs) |
| `Variant` | ClinVar variant records (accession, variation, classification, review status/stars, GRCh38 coordinates, conditions) |
| `GeneVariant` | gene ↔ variant links with classification group |
| `Disease` | disease entities (name, source, external IDs) |
| `GeneDisease` | gene ↔ disease links with evidence type/level and sources |
| `Pathway` | Reactome pathway records (st_id, db_id, name, disease flag, summations) |
| `GenePathway` | gene ↔ pathway links |
| `Drug` | ChEMBL compounds (name, max phase, molecule type, indications, approval status) |
| `GeneDrug` | gene ↔ drug links with mechanism of action/action type/targets |
| `ApiCache` | write-through cache entries (key, payload JSON, source, retrieved_at) |
| `RefreshLog` | ingestion job history (job, source, status, message, records, duration) |

Evidence model: `GeneDisease.evidence_type` is `uniprot_curated_annotation`
(evidence level `curated`) or `ensembl_phenotype_annotation` (evidence level
`aggregated`). Variant classifications are stored separately on `Variant` and are
never merged into gene–disease associations.

## 3. API strategy

Base path: `/api/v1`. All data endpoints are read-only GETs; `?refresh=true` forces
re-fetch from upstream for the entity being requested.

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | service health, version, assembly, DB status |
| `GET /meta/sources` | data source catalog + recent refresh logs |
| `GET /meta/stats` | knowledge-base counts, recent items, refresh logs |
| `GET /chromosomes` | list of GRCh38 chromosomes |
| `GET /chromosomes/{name}` | chromosome detail: cytobands, RefSeq Select genes |
| `GET /genome/ideogram` | genome-wide ideogram data (bands, gene counts) |
| `GET /search?q=` | global search (MyGene gene search + local entities) |
| `GET /genes/{identifier}` | gene detail (symbol, Ensembl ID, Entrez ID, free text) |
| `GET /genes/{id}/variants?classification=` | ClinVar variants for a gene (pathogenic/vus/benign/all) |
| `GET /genes/{id}/diseases` | gene–disease evidence (curated + aggregated) |
| `GET /genes/{id}/pathways` | Reactome pathways for a gene |
| `GET /genes/{id}/therapeutics` | ChEMBL drugs targeting a gene's protein |
| `GET /genes/{id}/graph` | Cytoscape graph neighbourhood for a gene |
| `GET /variants/{uid}` | ClinVar variant detail (classification, review status, coordinates) |
| `GET /diseases`, `GET /diseases/{id}` | disease list/detail |
| `GET /pathways`, `GET /pathways/{st_id}` | pathway list/detail (Reactome) |
| `GET /therapeutics`, `GET /therapeutics/{chembl_id}` | drug list/detail (ChEMBL) |

Every response includes `provenance` (source, URL, retrieval time) and `warnings`/
`notes` where data may be partial. Errors use the structured shape:

```json
{ "detail": { "code": "not_found", "message": "No human gene matched 'XYZ'." } }
```

### Same-origin API proxy and device access

The browser never calls the backend's port directly. `frontend/lib/api.ts` defaults to the
relative base `/api/v1`, and `frontend/next.config.mjs` rewrites `/api/:path*` to the
FastAPI origin (`BACKEND_ORIGIN`, default `http://127.0.0.1:8000`). This has two effects:

- The FastAPI server stays bound to loopback only; the Next.js server on port 3000 is the
  single network-facing process.
- Phones and tablets can use the same build. On an iPhone connected to the PC's Wi-Fi or
  hotspot, Safari loads `http://<pc-lan-ip>:3000/` and every API call goes to that same
  origin, so nothing points at the phone's own `127.0.0.1`.

iOS "Add to Home Screen" support comes from `frontend/app/layout.tsx` (viewport,
`appleWebApp`, capability meta tags, theme colours) and `frontend/app/manifest.ts` with
opaque PNG icons (`app/apple-icon.png` at 180×180, `public/icons/*`). No service worker is
registered, so a Home Screen app always fetches the current build from the PC. For remote
access, the same setup can be deployed to a cloud host or fronted by a private tunnel.

Android uses a native shell instead, because Chrome only installs a full WebAPK from a secure
(HTTPS) origin and the LAN server is plain HTTP. `android/` contains a minimal
`android.app.Activity` (`MainActivity.java`) with a single programmatic `WebView` and no
AndroidX/Gradle dependencies; `scripts/build-android-apk.ps1` compiles it with a portable
JDK 17 + Android build-tools 34 + Android 14 platform (`aapt2` → `javac` → `d8` → `zipalign` →
`apksigner`) into `dist/GenomeAtlas-android.apk`, which is also copied to
`frontend/public/downloads/GenomeAtlas-android.apk`. The APK is a public static asset of the
Next.js app and is linked from the `/android` installer page and the **GenomeAtlas on Android**
QR poster (`scripts/show-android-qr.ps1` → `scripts/iphone_qr.py --platform android`).

- The default server URL (`http://<pc-lan-ip>:3000`) is generated into `res/values/config.xml`
  at build time and stored in `SharedPreferences`; a connection-error overlay lets the user
  enter a new PC address without reinstalling.
- `usesCleartextTraffic="true"` allows plain HTTP to the LAN server; JavaScript and DOM storage
  are enabled (theme persistence), zoom is disabled, and the activity handles rotation and
  other configuration changes itself so the WebView is not reloaded.
- Same-origin navigation stays in the WebView; any other host (Ensembl, NCBI, UniProt, ChEMBL,
  Reactome) opens in the phone's browser via an `ACTION_VIEW` intent. The back button walks
  WebView history.
- The package (`com.genomeatlas.app`, minSdk 24, targetSdk 34) is signed with the local
  self-signed key `android/genomeatlas-dev.keystore`, reused across rebuilds so new APKs
  install over older ones. Being a WebView over the live server, it has no medical data or
  logic of its own; all data, provenance and uncertainty come from the same API.

## 4. Implementation roadmap

Completed / in progress:

1. **Phase 1 — functional genome explorer**: chromosome list, chromosome detail with
   cytobands and RefSeq Select gene models, genome ideogram, search. ✅
2. **Phase 2 — gene pages**: gene resolution (MyGene → Ensembl → UniProt), gene detail
   with transcripts/protein, variants tab (ClinVar classification filtering), gene graph
   (Cytoscape). ✅ (MVP frontend pages in place)
3. **Phase 3 — genetic disease DB**: gene–disease evidence (UniProt curated +
   Ensembl aggregated), disease pages, ClinVar variants linked to conditions.
4. **Phase 4 — pathway visualization**: Reactome pathways per gene, pathway details with
   Reactome diagrams, pathway list.
5. **Phase 5 — therapeutic intelligence**: ChEMBL drug targets/mechanisms/indications,
   investigational labelling, drug details.
6. **Phase 6 — advanced search/cross-referencing/analytics**: global search across genes,
   variants, diseases, pathways, drugs; stats endpoints; refresh logs and scheduler.

Each phase is independently usable; new entity pages are added on top of the shared
frontend components (Navbar, theme toggle, provenance panel, evidence badges, empty/error
states).

## 5. Scientific accuracy principles

- Never invent data: empty states say "no data from connected sources".
- Distinguish evidence types explicitly: gene–disease association (curated vs aggregated)
  vs variant pathogenicity (ClinVar submitter classification).
- Evidence strength is surfaced (review stars 0–4 for ClinVar, curated vs aggregated for
  gene–disease links, approved vs investigational for drugs).
- Genome assembly (GRCh38) and transcript identifiers are always shown.
- Uncertainty is explained in `warnings`/`notes` (e.g. "ClinVar search match counts are
  approximate upper bounds").
- No page provides a clinical diagnosis or patient-specific advice.
