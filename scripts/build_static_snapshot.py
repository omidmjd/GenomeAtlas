#!/usr/bin/env python3
"""Build the static data snapshot used by the GitHub Pages deployment.

The live GenomeAtlas app needs the FastAPI backend (live upstream lookups +
SQLite cache). GitHub Pages can only serve static files, so this script reads
the running local API and writes every response the frontend needs into
``frontend/public/api-snapshot/``. The frontend switches to this snapshot when
built with ``NEXT_PUBLIC_STATIC_API=1`` (see ``.github/workflows/deploy-pages.yml``).

Usage (from the repository root, with the backend running on port 8000):

    backend\\.venv\\Scripts\\python.exe scripts\\build_static_snapshot.py

Options:
    --api http://127.0.0.1:8000/api/v1   backend base URL
    --db backend/data/genomeatlas.db     local SQLite database (gene list)
    --out frontend/public/api-snapshot   output directory
    --sleep 0.5                          pause between ClinVar variant requests
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sqlite3
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any
from urllib.parse import quote

import httpx

ROOT = Path(__file__).resolve().parent.parent
VARIANT_GROUPS = ("pathogenic", "vus", "benign", "all")
JS_SAFE = "-_.!~*'()"

# The backend emits chromosome hrefs from the lowercase slug ("/chromosomes/x"),
# while gene/variant pages build links from the uppercase chromosome name
# ("/chromosomes/X"). Static pages live on a case-sensitive filesystem (GitHub
# Pages), so every snapshot link is normalised to the canonical name.
CHROMOSOME_HREF_CANON = {
    "/chromosomes/x": "/chromosomes/X",
    "/chromosomes/y": "/chromosomes/Y",
    "/chromosomes/mt": "/chromosomes/MT",
}


def js_encode(value: str) -> str:
    """Match JavaScript's encodeURIComponent() for file names."""
    return quote(value, safe=JS_SAFE)


def canonicalize_links(value: Any) -> Any:
    """Rewrite known case-variant chromosome hrefs to their canonical form."""
    if isinstance(value, str):
        return CHROMOSOME_HREF_CANON.get(value, value)
    if isinstance(value, list):
        return [canonicalize_links(item) for item in value]
    if isinstance(value, dict):
        return {key: canonicalize_links(item) for key, item in value.items()}
    return value


class SnapshotBuilder:
    def __init__(self, api: str, db_path: Path, out_dir: Path, pause: float, disease_genes_file: Path) -> None:
        self.api = api.rstrip("/")
        self.db_path = db_path
        self.out_dir = out_dir
        self.pause = pause
        self.disease_genes_file = disease_genes_file
        self.client = httpx.Client(base_url=self.api, timeout=150.0, follow_redirects=True)
        self.files = 0
        self.bytes = 0
        self.largest: list[tuple[int, str]] = []
        self.failures: list[str] = []

    # ------------------------------------------------------------------ io
    def write(self, rel: str, obj: Any) -> None:
        path = self.out_dir / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        text = json.dumps(canonicalize_links(obj), ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        raw = text.encode("utf-8")
        path.write_bytes(raw)
        self.files += 1
        self.bytes += len(raw)
        self.largest.append((len(raw), rel))

    def get(self, path: str, *, params: dict[str, Any] | None = None, retries: int = 2, timeout: float | None = None) -> Any:
        last = ""
        for attempt in range(retries + 1):
            try:
                res = self.client.get(path.lstrip("/"), params=params, timeout=timeout)
                if res.status_code == 200:
                    return res.json()
                last = f"HTTP {res.status_code}: {res.text[:220]}"
            except Exception as exc:  # noqa: BLE001 - retried, then reported
                last = repr(exc)
            if attempt < retries:
                time.sleep(2.0 * (attempt + 1))
        raise RuntimeError(f"GET {path} {params or ''} failed: {last}")

    def log(self, message: str) -> None:
        print(message, flush=True)

    # --------------------------------------------------------------- steps
    def build(self) -> None:
        started = time.time()
        if self.out_dir.exists():
            shutil.rmtree(self.out_dir)
        self.out_dir.mkdir(parents=True)

        # Reference data ---------------------------------------------------
        self.log("Fetching stats, ideogram and chromosomes...")
        stats = self.get("/meta/stats")
        ideogram = self.get("/genome/ideogram")
        chromosomes = self.get("/chromosomes")
        self.write("ideogram.json", ideogram)
        self.write("chromosomes.json", chromosomes)
        chrom_names = [c["name"] for c in chromosomes["chromosomes"]]
        chromosome_details: list[dict[str, Any]] = []
        for name in chrom_names:
            detail = self.get(f"/chromosomes/{js_encode(name)}")
            chromosome_details.append(detail)
            self.write(f"chromosomes/{js_encode(name)}.json", detail)
        self.log(f"  {len(chrom_names)} chromosomes")

        # Genes ------------------------------------------------------------
        con = sqlite3.connect(self.db_path)
        genes_by_ens = {
            e: {"ensembl_id": e, "symbol": s, "entrez_id": str(n) if n else ""}
            for e, s, n in con.execute("select ensembl_id, symbol, entrez_id from genes order by symbol")
        }
        con.close()

        # Resolve every curated disease-linked symbol through the live backend.
        # This primes the backend's MyGene/Ensembl cache and makes the static
        # export contain real GRCh38 gene records, rather than name-only stubs.
        symbols_text = self.disease_genes_file.read_text(encoding="utf-8")
        match = re.search(
            r"export\s+const\s+DISEASE_GENE_SYMBOLS\s*=\s*(\[[\s\S]*?\])\s+as\s+const",
            symbols_text,
        )
        if not match:
            raise RuntimeError(f"Could not parse disease gene symbols from {self.disease_genes_file}")
        # TypeScript array literals allow trailing commas; normalise before JSON decoding.
        disease_symbols = json.loads(re.sub(r",\s*]", "]", match.group(1)))
        self.log(f"Resolving {len(disease_symbols)} curated disease-associated human genes...")
        preloaded_gene_details: dict[str, dict[str, Any]] = {}
        unresolved: list[str] = []
        known_symbols = {g["symbol"].upper() for g in genes_by_ens.values()}
        for idx, symbol in enumerate(disease_symbols, start=1):
            try:
                detail = self.get(f"/genes/{js_encode(symbol)}", retries=3)
                ensembl_id = str(detail.get("id") or "").split(".")[0]
                resolved_symbol = str(detail.get("symbol") or "").upper()
                if not ensembl_id.startswith("ENSG") or resolved_symbol != symbol.upper():
                    raise RuntimeError(
                        f"Expected {symbol}, received {resolved_symbol or 'no symbol'} ({ensembl_id or 'no Ensembl ID'})"
                    )
                preloaded_gene_details[ensembl_id] = detail
                genes_by_ens[ensembl_id] = {
                    "ensembl_id": ensembl_id,
                    "symbol": resolved_symbol,
                    "entrez_id": str(detail.get("entrez_id") or ""),
                }
            except Exception as exc:  # noqa: BLE001 - collect all missing symbols before failing
                unresolved.append(f"{symbol}: {exc}")
            if idx % 20 == 0 or idx == len(disease_symbols):
                self.log(f"  resolved {idx}/{len(disease_symbols)} disease genes")
        if unresolved:
            preview = "; ".join(unresolved[:12])
            raise RuntimeError(
                f"Could not resolve {len(unresolved)}/{len(disease_symbols)} disease genes; "
                f"snapshot was not written as complete. First failures: {preview}"
            )

        # Keep the complete genome-wide gene directory for offline search,
        # but fetch deep per-gene records only for the curated disease gene set.
        # Fetching 7+ endpoints for every row in the genome database made the
        # Pages/Windows snapshot effectively unfinishable.
        directory_genes = sorted(genes_by_ens.values(), key=lambda gene: gene["symbol"])
        curated_ensembl_ids = set(preloaded_gene_details)
        genes = [g for g in directory_genes if g["ensembl_id"] in curated_ensembl_ids]
        self.write("gene_directory.json", {
            "total": len(directory_genes),
            "items": directory_genes,
            "deep_snapshot_symbols": sorted(g["symbol"] for g in genes),
        })
        self.log(
            f"Genome directory: {len(directory_genes)} genes; "
            f"building deep offline records for {len(genes)} curated disease genes..."
        )

        gene_details: dict[str, dict[str, Any]] = dict(preloaded_gene_details)
        variant_uids: set[str] = set()
        variant_search: dict[str, dict[str, Any]] = {}
        gene_disease_links = 0
        gene_pathway_links = 0
        gene_drug_links = 0
        gene_variant_links = 0

        for idx, gene in enumerate(genes, start=1):
            ens = gene["ensembl_id"]
            symbol = gene["symbol"]
            t0 = time.time()

            detail = gene_details.get(ens) or self.get(f"/genes/{ens}")
            gene_details[ens] = detail
            self.write(f"genes/{ens}/detail.json", detail)

            gene_diseases = self.get(f"/genes/{ens}/diseases")
            gene_disease_links += len(gene_diseases.get("associations") or [])
            self.write(f"genes/{ens}/diseases.json", gene_diseases)

            gene_pathways = self.get(f"/genes/{ens}/pathways")
            gene_pathway_links += len(gene_pathways.get("pathways") or [])
            self.write(f"genes/{ens}/pathways.json", gene_pathways)

            gene_therapeutics = self.get(f"/genes/{ens}/therapeutics")
            gene_drug_links += len(gene_therapeutics.get("drugs") or [])
            self.write(f"genes/{ens}/therapeutics.json", gene_therapeutics)

            groups: dict[str, Any] = {}
            gene_info = None
            notes: list[str] = []
            for gi, group in enumerate(VARIANT_GROUPS):
                if gi or idx > 1:
                    time.sleep(self.pause)
                try:
                    res = self.get(
                        f"/genes/{ens}/variants",
                        params={"classification": group, "limit": 50, "offset": 0},
                        retries=3,
                    )
                except RuntimeError as exc:
                    self.failures.append(f"{symbol} variants/{group}: {exc}")
                    self.log(f"  ! {symbol} variants/{group} failed: {exc}")
                    res = {"total": 0, "search_total": None, "counts": None, "source_status": "unavailable", "provenance": [], "warnings": [str(exc)], "variants": [], "gene": None, "notes": []}
                gene_info = gene_info or res.get("gene")
                notes = res.get("notes") or notes
                variants = res.get("variants") or []
                groups[group] = {
                    "total": res.get("total", 0),
                    "search_total": res.get("search_total"),
                    "counts": res.get("counts"),
                    "source_status": res.get("source_status", "ok"),
                    "provenance": res.get("provenance") or [],
                    "warnings": res.get("warnings") or [],
                    "variants": variants,
                }
                for v in variants:
                    uid = str(v.get("uid"))
                    variant_uids.add(uid)
                    variant_search.setdefault(
                        uid,
                        {
                            "uid": uid,
                            "title": v.get("title"),
                            "variation_name": v.get("variation_name"),
                            "accession": v.get("accession"),
                            "classification": v.get("classification"),
                        },
                    )
            self.write(
                f"genes/{ens}/variants.json",
                {"gene": gene_info, "groups": groups, "notes": notes},
            )
            gene_variant_links += len(
                {str(v.get("uid")) for group in groups.values() for v in (group.get("variants") or [])}
            )

            graph = self.get(f"/genes/{ens}/graph")
            self.write(f"genes/{ens}/graph.json", graph)
            for node in graph.get("nodes") or []:
                href = str(node.get("href") or "")
                if href.startswith("/variants/"):
                    uid = href.rsplit("/", 1)[-1]
                    if uid.isdigit() and uid not in variant_uids:
                        variant_uids.add(uid)
                        variant_search.setdefault(uid, {"uid": uid, "title": f"ClinVar variant {uid}", "variation_name": None, "accession": None, "classification": None})

            self.log(f"  [{idx}/{len(genes)}] {symbol}: {time.time() - t0:.1f}s")

        # Variant details ----------------------------------------------------
        self.log(f"Fetching {len(variant_uids)} variant details...")
        saved_variants: list[str] = []
        for i, uid in enumerate(sorted(variant_uids, key=int), start=1):
            try:
                res = self.get(f"/variants/{uid}", retries=2)
            except RuntimeError as exc:
                self.failures.append(f"variant {uid}: {exc}")
                self.log(f"  ! variant {uid} failed: {exc}")
                continue
            self.write(f"variants/{uid}.json", res)
            saved_variants.append(uid)
            if i % 100 == 0:
                self.log(f"  variants {i}/{len(variant_uids)}")
        self.log(f"  saved {len(saved_variants)} variant details")

        # Diseases -----------------------------------------------------------
        self.log("Fetching diseases...")
        disease_items, disease_total = self.fetch_all("/diseases")
        self.write("diseases.json", {"total": disease_total, "items": disease_items})
        for i, item in enumerate(disease_items, start=1):
            self.write(f"diseases/{js_encode(item['id'])}.json", self.get(f"/diseases/{js_encode(item['id'])}"))
            if i % 50 == 0:
                self.log(f"  diseases {i}/{len(disease_items)}")

        # Pathways -----------------------------------------------------------
        self.log("Fetching pathways (+ Reactome detail)...")
        pathway_items, pathway_total = self.fetch_all("/pathways")
        self.write("pathways.json", {"total": pathway_total, "items": pathway_items})
        t0 = time.time()
        for i, item in enumerate(pathway_items, start=1):
            sid = item["id"]
            detail = self.get(f"/pathways/{js_encode(sid)}", retries=2)
            self.write(f"pathways/{js_encode(sid)}.json", detail)
            if i % 20 == 0:
                self.log(f"  pathways {i}/{len(pathway_items)} ({time.time() - t0:.0f}s)")
        self.log(f"  pathways done in {time.time() - t0:.0f}s")

        # Therapeutics -------------------------------------------------------
        self.log("Fetching therapeutics...")
        drug_items, drug_total = self.fetch_all("/therapeutics")
        self.write("therapeutics.json", {"total": drug_total, "items": drug_items})
        for i, item in enumerate(drug_items, start=1):
            cid = item["chembl_id"]
            self.write(f"therapeutics/{js_encode(cid)}.json", self.get(f"/therapeutics/{js_encode(cid)}"))

        # Statistics ----------------------------------------------------------
        # /meta/stats is captured before the per-entity requests (which can
        # expand the live database), so recompute the counts from what is
        # actually bundled in the snapshot and keep only recent links that
        # resolve here. The home dashboard then agrees with the list pages.
        gene_ids = {g["ensembl_id"] for g in genes}
        disease_ids = {d["id"] for d in disease_items}
        pathway_ids = {p["id"] for p in pathway_items}
        drug_ids = {t["chembl_id"] for t in drug_items}
        counts = dict(stats.get("counts") or {})
        counts.update(
            {
                "chromosomes": len(chrom_names),
                "cytobands": sum(len(c.get("bands") or []) for c in chromosome_details),
                "chromosome_genes": sum(int(c.get("gene_count") or 0) for c in chromosome_details),
                "genes": len(directory_genes),
                "variants": len(saved_variants),
                "gene_variant_links": gene_variant_links,
                "diseases": len(disease_items),
                "gene_disease_links": gene_disease_links,
                "pathways": len(pathway_items),
                "gene_pathway_links": gene_pathway_links,
                "therapeutics": len(drug_items),
                "gene_drug_links": gene_drug_links,
            }
        )
        recent = stats.get("recent") or {}
        stats.update(
            {
                "counts": counts,
                "recent": {
                    "genes": [g for g in (recent.get("genes") or []) if g.get("id") in gene_ids],
                    "diseases": [d for d in (recent.get("diseases") or []) if d.get("id") in disease_ids],
                    "therapeutics": [t for t in (recent.get("therapeutics") or []) if t.get("chembl_id") in drug_ids],
                    "pathways": [p for p in (recent.get("pathways") or []) if p.get("id") in pathway_ids],
                },
                "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            }
        )
        self.write("stats.json", stats)

        # Search index -------------------------------------------------------
        search_index = {
            "genes": [
                {
                    "symbol": g.get("symbol"),
                    "name": gene_details.get(g["ensembl_id"], {}).get("name") or g.get("symbol"),
                    "ensembl_id": g.get("ensembl_id"),
                    "entrez_id": g.get("entrez_id"),
                    "chromosome": gene_details.get(g["ensembl_id"], {}).get("chromosome"),
                    "location": gene_details.get(g["ensembl_id"], {}).get("map_location"),
                    "biotype": gene_details.get(g["ensembl_id"], {}).get("biotype"),
                    "aliases": gene_details.get(g["ensembl_id"], {}).get("aliases") or [],
                }
                for g in directory_genes
            ],
            "diseases": [{"id": d["id"], "name": d["name"], "source": d.get("source")} for d in sorted(disease_items, key=lambda x: (x["name"] or "").lower())],
            "pathways": [
                {"st_id": p["id"], "name": p["name"], "is_in_disease": bool(p.get("is_in_disease"))}
                for p in sorted(pathway_items, key=lambda x: (not x.get("is_in_disease"), (x["name"] or "").lower()))
            ],
            "therapeutics": [
                {"chembl_id": t["chembl_id"], "name": t["name"]}
                for t in sorted(drug_items, key=lambda x: (x["name"] or "").lower())
            ],
            "variants": [variant_search[u] for u in saved_variants],
        }
        self.write("search_index.json", search_index)

        # Route index --------------------------------------------------------
        by_alias: dict[str, str] = {}
        # Only canonical, case-safe params are emitted as static pages: the
        # page files are written to disk, and case variants such as "BRCA1" /
        # "brca1" collide on case-insensitive filesystems (Windows, macOS).
        # Lookups remain case-insensitive through by_alias / the adapter.
        gene_params: list[str] = []
        for gene in genes:
            ens, symbol, entrez = gene["ensembl_id"], gene["symbol"], gene["entrez_id"]
            for value in (symbol, ens, entrez):
                if value and value not in gene_params:
                    gene_params.append(value)
            for alias in (symbol, ens, entrez):
                if alias:
                    by_alias[alias.lower()] = ens

        chrom_params = list(chrom_names)

        index = {
            "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "genes": {
                "by_alias": by_alias,
                "params": gene_params,
                "symbols": {g["ensembl_id"]: g["symbol"] for g in genes},
                "details": {
                    g["ensembl_id"]: {
                        "symbol": gene_details[g["ensembl_id"]].get("symbol"),
                        "name": gene_details[g["ensembl_id"]].get("name"),
                    }
                    for g in genes
                },
            },
            "chromosomes": chrom_names,
            "chromosome_params": chrom_params,
            "diseases": [d["id"] for d in disease_items],
            "pathways": [p["id"] for p in pathway_items],
            "therapeutics": [t["chembl_id"] for t in drug_items],
            "variants": saved_variants,
        }
        self.write("index.json", index)

        elapsed = time.time() - started
        self.log("")
        self.log(f"Snapshot written to {self.out_dir}")
        self.log(f"  files: {self.files}   size: {self.bytes / 1_048_576:.2f} MiB   time: {elapsed:.0f}s")
        self.largest.sort(reverse=True)
        self.log("  largest files:")
        for size, rel in self.largest[:10]:
            self.log(f"    {size / 1024:8.1f} KiB  {rel}")
        if self.failures:
            self.log(f"  WARNINGS ({len(self.failures)}):")
            for failure in self.failures[:20]:
                self.log(f"    - {failure}")

    def fetch_all(self, endpoint: str) -> tuple[list[dict[str, Any]], int]:
        items: list[dict[str, Any]] = []
        offset = 0
        total = 0
        while True:
            page = self.get(endpoint, params={"limit": 100, "offset": offset})
            total = int(page.get("total") or 0)
            batch = page.get("items") or []
            items.extend(batch)
            offset += 100
            if len(items) >= total or not batch:
                break
        return items, total


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--api", default="http://127.0.0.1:8000/api/v1")
    parser.add_argument("--db", default=str(ROOT / "backend" / "data" / "genomeatlas.db"))
    parser.add_argument("--out", default=str(ROOT / "frontend" / "public" / "api-snapshot"))
    parser.add_argument("--sleep", type=float, default=0.5)
    parser.add_argument("--disease-genes", default=str(ROOT / "frontend" / "data" / "disease-gene-index.ts"))
    args = parser.parse_args()

    builder = SnapshotBuilder(args.api, Path(args.db), Path(args.out), args.sleep, Path(args.disease_genes))
    try:
        builder.build()
    except Exception as exc:  # noqa: BLE001
        print(f"Snapshot build failed: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
