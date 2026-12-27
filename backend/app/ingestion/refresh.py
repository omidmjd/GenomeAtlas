"""CLI entry point for reference-data ingestion and refresh.

Usage examples (from the backend directory)::

    python -m app.ingestion.refresh --all
    python -m app.ingestion.refresh --chromosomes
    python -m app.ingestion.refresh --genes --chrom 17 --chrom X
    python -m app.ingestion.refresh --stale --limit 25
    python -m app.ingestion.refresh --warm BRCA1 TP53 EGFR ERBB2
"""

from __future__ import annotations

import argparse
import asyncio
import json
import sys

from ..database import SessionLocal, init_db
from ..services.genes import ensure_gene, refresh_stale_genes
from .reference import refresh_chromosome_genes, refresh_chromosomes


async def _run(args: argparse.Namespace) -> dict:
    summary: dict = {}
    with SessionLocal() as db:
        if args.all or args.chromosomes:
            summary["chromosomes"] = await refresh_chromosomes(db)
        if args.all or args.genes:
            summary["chromosome_genes"] = await refresh_chromosome_genes(db, args.chrom or None)
        if args.stale:
            summary["stale_genes"] = await refresh_stale_genes(db, limit=args.limit)
        if args.warm:
            warmed = []
            for ident in args.warm:
                try:
                    row, meta = await ensure_gene(db, ident, refresh=True)
                    warmed.append({"identifier": ident, "resolved": row.symbol, "ensembl_id": row.ensembl_id, "warnings": meta.get("warnings") or []})
                except Exception as exc:  # noqa: BLE001
                    warmed.append({"identifier": ident, "error": str(exc)})
            summary["warm_genes"] = warmed
    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="GenomeAtlas reference data ingestion / refresh")
    parser.add_argument("--all", action="store_true", help="refresh chromosomes/cytobands and all chromosome gene models")
    parser.add_argument("--chromosomes", action="store_true", help="refresh chromosome lengths, cytobands")
    parser.add_argument("--genes", action="store_true", help="refresh RefSeq Select chromosome gene models")
    parser.add_argument("--chrom", action="append", help="restrict --genes to a chromosome (repeatable), e.g. --chrom 17")
    parser.add_argument("--stale", action="store_true", help="refresh cached gene records older than the configured TTL")
    parser.add_argument("--limit", type=int, default=25, help="maximum number of stale genes to refresh")
    parser.add_argument("--warm", nargs="*", metavar="GENE", help="pre-fetch gene records into the cache (e.g. BRCA1 TP53 EGFR)")
    args = parser.parse_args(argv)
    if not any([args.all, args.chromosomes, args.genes, args.stale, args.warm]):
        parser.print_help()
        return 1
    init_db()
    summary = asyncio.run(_run(args))
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
