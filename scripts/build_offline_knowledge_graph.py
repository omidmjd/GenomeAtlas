#!/usr/bin/env python3
"""Expand the offline GenomeAtlas cache with the complete male-infertility catalogue.

Run with the local FastAPI backend online once to hydrate the SQLite cache and
create a merged graph snapshot. The resulting JSON can then be used offline.
No clinical assertions are generated here: the graph only merges API responses
and retains their provenance/warnings.
"""
from __future__ import annotations

import argparse
import json
import re
import sqlite3
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote

import httpx

ROOT = Path(__file__).resolve().parent.parent
CATALOGUE = ROOT / "frontend" / "data" / "infertility-genes.ts"
OUTPUT = ROOT / "frontend" / "public" / "api-snapshot" / "offline_knowledge_graph.json"


def load_symbols(scope: str, db_path: Path) -> list[str]:
    if scope == "infertility":
        source = CATALOGUE.read_text(encoding="utf-8")
        symbols = re.findall(r'"symbol"\s*:\s*"([A-Z0-9-]+)"', source)
        return list(dict.fromkeys(symbols))

    if not db_path.is_file():
        raise FileNotFoundError(f"SQLite database not found at {db_path}. Run the local GenomeAtlas backend first.")
    with sqlite3.connect(db_path) as connection:
        rows = connection.execute("SELECT DISTINCT symbol FROM genes WHERE symbol IS NOT NULL AND symbol != '' ORDER BY symbol").fetchall()
    return [row[0] for row in rows]


def merge_graphs(graphs: list[dict]) -> tuple[list[dict], list[dict]]:
    nodes: dict[str, dict] = {}
    edges: dict[str, dict] = {}
    for graph in graphs:
        for node in graph.get("nodes") or []:
            key = str(node.get("id") or node.get("data", {}).get("id") or "")
            if key:
                nodes.setdefault(key, node)
        for edge in graph.get("edges") or []:
            data = edge.get("data") or edge
            source, target = str(data.get("source") or ""), str(data.get("target") or "")
            key = str(data.get("id") or f"{source}->{target}")
            if source and target:
                edges.setdefault(key, edge)
    return list(nodes.values()), list(edges.values())


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api", default="http://127.0.0.1:8000/api/v1")
    parser.add_argument("--pause", type=float, default=0.1)
    parser.add_argument("--scope", choices=("infertility", "all-cached"), default="infertility",
                        help="curated male-infertility genes or every gene already cached in SQLite")
    parser.add_argument("--db", type=Path, default=ROOT / "backend" / "data" / "genomeatlas.db",
                        help="SQLite database path used by --scope all-cached")
    parser.add_argument("--refresh", action="store_true",
                        help="refresh upstream sources; without this flag, use cached/local API data")
    parser.add_argument("--no-refresh", action="store_true",
                        help="compatibility alias that explicitly disables upstream refresh")
    parser.add_argument("--no-build-snapshot", action="store_true",
                        help="do not run build_static_snapshot.py after graph creation")
    args = parser.parse_args()

    try:
        symbols = load_symbols(args.scope, args.db)
    except (OSError, sqlite3.Error) as exc:
        print(f"Could not load gene symbols: {exc}", file=sys.stderr)
        return 2
    if not symbols:
        print(f"No gene symbols found in {CATALOGUE}", file=sys.stderr)
        return 2

    graphs: list[dict] = []
    failures: list[dict] = []
    provenance: list[dict] = []
    params = {"refresh": "true" if args.refresh and not args.no_refresh else "false"}

    with httpx.Client(base_url=args.api.rstrip("/"), timeout=120,
                      follow_redirects=True) as client:
        health = client.get("/health")
        health.raise_for_status()
        print(f"Backend available. Processing {len(symbols)} genes (scope={args.scope}).", flush=True)

        for index, symbol in enumerate(symbols, 1):
            encoded = quote(symbol, safe="")
            try:
                detail = client.get(f"/genes/{encoded}", params=params)
                detail.raise_for_status()
                detail_json = detail.json()
                graph_response = client.get(f"/genes/{encoded}/graph", params=params)
                graph_response.raise_for_status()
                graph = graph_response.json()
                graphs.append(graph)
                provenance.extend(detail_json.get("provenance") or [])
                provenance.extend(graph.get("provenance") or [])
                print(f"[{index}/{len(symbols)}] {symbol}: graph loaded", flush=True)
            except Exception as exc:  # preserve partial results rather than invent data
                failures.append({"symbol": symbol, "error": str(exc)})
                print(f"[{index}/{len(symbols)}] {symbol}: FAILED — {exc}", flush=True)
            if index < len(symbols):
                time.sleep(max(0.0, args.pause))

    nodes, edges = merge_graphs(graphs)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    payload = {
        "schema_version": 1,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "assembly": "GRCh38",
        "catalogue_gene_symbols": symbols,
        "resolved_graph_count": len(graphs),
        "node_count": len(nodes),
        "edge_count": len(edges),
        "nodes": nodes,
        "edges": edges,
        "provenance": provenance,
        "warnings": [
            "This is a merged cache of source API graph responses, not a newly inferred biological network.",
            "Missing genes or relationships are not evidence of absence.",
            "Review source provenance and clinical evidence independently."
        ],
        "failures": failures,
    }
    if not args.no_build_snapshot:
        import subprocess
        builder = ROOT / "scripts" / "build_static_snapshot.py"
        result = subprocess.run([sys.executable, str(builder), "--api", args.api], cwd=ROOT)
        if result.returncode:
            return result.returncode

    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
                      encoding="utf-8")
    print(f"Saved {len(nodes)} nodes / {len(edges)} edges to {OUTPUT}", flush=True)
    if failures:
        print(f"WARNING: {len(failures)} genes could not be resolved; inspect failures in the JSON.",
              flush=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
