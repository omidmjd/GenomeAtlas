# Offline knowledge graph expansion

GenomeAtlas keeps its full-stack data in the local SQLite database. The Windows
desktop launcher starts the local FastAPI and Next.js services; once records have
been cached, gene detail and graph endpoints can be served without an internet
connection. Upstream refreshes require internet access.

## Build the andrology graph snapshot

1. Start the GenomeAtlas desktop app once so its local backend is available.
2. Open PowerShell in the repository folder.
3. Run:

   ```powershell
   cd GenomeAtlas
   .\backend\.venv\Scripts\python.exe scripts\build_offline_knowledge_graph.py
   ```

By default, the script reads the curated male-infertility catalogue from
`frontend/data/infertility-genes.ts`. To expand the graph to every gene already cached
in SQLite, pass `--scope all-cached` (and optionally `--db` to specify the database).
The script requests gene details and graph neighbourhoods from the local API, merges
the returned nodes and edges, and writes
`frontend/public/api-snapshot/offline_knowledge_graph.json`. It then rebuilds the
standard static API snapshot from the SQLite cache so the desktop/static data bundle
contains the expanded set of cached genes.

The default is cache-first and does not force upstream refresh. To request fresh upstream annotations, add `--refresh`.

For an entirely cache-only rebuild (no upstream refresh requests):

```powershell
.\backend\.venv\Scripts\python.exe scripts\build_offline_knowledge_graph.py --no-refresh
```

If the API is running on another local port, pass `--api`. Use
`--no-build-snapshot` to create only the merged graph file.

## Important interpretation notes

- The merged graph is a union of source API graph responses. It does not infer new
  biological relationships.
- The output records generation time, source provenance, warnings, and per-gene
  failures. Missing edges are not evidence that a biological relationship is absent.
- `--scope all-cached` only processes genes already present in SQLite; it does not magically populate the full human gene universe. The database must first be seeded/updated from the supported reference sources.
- The current graph builder is a research/discovery index, not a diagnostic panel. Variant
  pathogenicity and gene–disease validity require independent clinical review.
- The first refresh needs internet access. Subsequent reads of the generated files
  and warmed local SQLite records can work offline.
