#!/usr/bin/env python3
"""Warm the local GenomeAtlas SQLite cache with every curated disease gene."""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX = ROOT / "frontend" / "data" / "disease-gene-index.ts"
pattern = r"export\s+const\s+DISEASE_GENE_SYMBOLS\s*=\s*(\[[\s\S]*?\])\s+as\s+const"
match = re.search(pattern, INDEX.read_text(encoding="utf-8"))
if not match:
    raise SystemExit(f"Could not parse disease gene index: {INDEX}")
symbols = json.loads(match.group(1))
if not symbols or len(symbols) != len(set(symbols)):
    raise SystemExit("Disease gene index is empty or contains duplicate symbols.")
print(f"Warming {len(symbols)} curated disease-associated genes...", flush=True)
subprocess.run(
    [sys.executable, "-m", "app.ingestion.refresh", "--warm", *symbols],
    cwd=ROOT / "backend",
    check=True,
)
