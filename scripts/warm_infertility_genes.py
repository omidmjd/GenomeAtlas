#!/usr/bin/env python3
"""Warm every gene in the male-infertility catalogue into the GenomeAtlas API cache.

Run from the repository root after installing backend requirements:
    python scripts/warm_infertility_genes.py

The script reads the canonical TypeScript catalogue, validates its size and
uniqueness, then calls the existing ingestion service for every symbol. It
does not invent annotations: unresolved symbols and upstream failures are
reported and cause a non-zero exit status.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "frontend" / "data" / "infertility-genes.ts"
BACKEND = ROOT / "backend"


def load_symbols() -> list[str]:
    source = CATALOG.read_text(encoding="utf-8")
    match = re.search(
        r"INFERTILITY_GENES\\s*:\\s*InfertilityGene\\[\\]\\s*=\\s*(\\[.*?\\])\\s*;",
        source,
        re.S,
    )
    if not match:
        raise RuntimeError(f"Could not parse canonical gene catalogue: {CATALOG}")
    entries = json.loads(match.group(1))
    symbols = [str(item["symbol"]).strip().upper() for item in entries]
    duplicates = sorted({symbol for symbol in symbols if symbols.count(symbol) > 1})
    if duplicates:
        raise RuntimeError("Duplicate gene symbols in catalogue: " + ", ".join(duplicates))
    if len(symbols) != 107:
        raise RuntimeError(f"Expected 107 catalogue entries, found {len(symbols)}; refusing partial refresh.")
    return symbols


def python_executable() -> str:
    candidates = [
        BACKEND / ".venv" / "Scripts" / "python.exe",
        BACKEND / ".venv" / "bin" / "python",
    ]
    for candidate in candidates:
        if candidate.is_file():
            return str(candidate)
    return sys.executable


def main() -> int:
    symbols = load_symbols()
    print(f"GenomeAtlas: warming {len(symbols)} male-infertility gene symbols", flush=True)
    command = [python_executable(), "-m", "app.ingestion.refresh", "--warm", *symbols]
    result = subprocess.run(command, cwd=BACKEND, check=False, capture_output=True, text=True)
    if result.stdout:
        print(result.stdout, end="")
    if result.stderr:
        print(result.stderr, end="", file=sys.stderr)
    if result.returncode:
        print("\\nWarm-up command failed.", file=sys.stderr)
        return result.returncode
    try:
        summary = json.loads(result.stdout)
    except json.JSONDecodeError:
        print("\\nCould not parse the ingestion report; refusing to mark this refresh as successful.", file=sys.stderr)
        return 2
    failures = [item for item in summary.get("warm_genes", []) if item.get("error")]
    if failures:
        print(f"\\n{len(failures)} of {len(symbols)} symbols did not resolve:", file=sys.stderr)
        for item in failures:
            print(f"  {item.get('identifier')}: {item.get('error')}", file=sys.stderr)
        return 2
    print("\\nAll catalogue symbols resolved. Next, start FastAPI and rebuild the Pages snapshot:")
    print("  backend\\\\.venv\\\\Scripts\\\\python.exe -m uvicorn app.main:app --port 8000")
    print("  backend\\\\.venv\\\\Scripts\\\\python.exe scripts\\\\build_static_snapshot.py")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
