#!/usr/bin/env python3
"""Fail if any curated disease gene is absent from the offline API snapshot."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
source = (ROOT / "frontend" / "data" / "disease-gene-index.ts").read_text(encoding="utf-8")
pattern = r"export\s+const\s+DISEASE_GENE_SYMBOLS\s*=\s*(\[[\s\S]*?\])\s+as\s+const"
match = re.search(pattern, source)
if not match:
    raise SystemExit("Could not parse disease gene index.")
# TypeScript array literals allow trailing commas; normalise before JSON decoding.
symbols = json.loads(re.sub(r",\s*]", "]", match.group(1)))
snapshot = ROOT / "frontend" / "public" / "api-snapshot"
index = json.loads((snapshot / "index.json").read_text(encoding="utf-8"))
aliases = {key.upper(): value for key, value in index["genes"]["by_alias"].items()}
missing = [symbol for symbol in symbols if symbol.upper() not in aliases]
if missing:
    raise SystemExit(f"Offline snapshot is missing {len(missing)} curated genes: {', '.join(missing[:30])}")
missing_details = [
    symbol for symbol in symbols
    if not (snapshot / "genes" / aliases[symbol.upper()] / "detail.json").is_file()
]
if missing_details:
    raise SystemExit(f"Offline snapshot has no detail file for: {', '.join(missing_details[:30])}")
print(f"Verified {len(symbols)} disease-associated genes and their offline detail files.")
