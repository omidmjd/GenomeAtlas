"""Local HGNC reference-gene catalog for broad human gene coverage.

The HGNC complete-set TSV is the authoritative symbol/approved-name catalog.
This table is intentionally separate from live annotation caches: a reference
symbol entry does not imply that variants, transcripts or clinical evidence
have also been downloaded for that gene.
"""
from __future__ import annotations

import csv
import io
import logging
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
from sqlalchemy import text

from ..database import engine

logger = logging.getLogger(__name__)
HGNC_URL = "https://storage.googleapis.com/public-download-files/hgnc/tsv/tsv/hgnc_complete_set.txt"

CREATE_TABLE = """
CREATE TABLE IF NOT EXISTS reference_genes (
    hgnc_id TEXT PRIMARY KEY,
    symbol TEXT NOT NULL,
    name TEXT,
    status TEXT,
    locus_type TEXT,
    chromosome TEXT,
    location TEXT,
    ensembl_gene_id TEXT,
    entrez_id TEXT,
    uniprot_ids TEXT,
    refseq_accession TEXT,
    alias_symbol TEXT,
    prev_symbol TEXT,
    source TEXT NOT NULL DEFAULT 'HGNC',
    retrieved_at TEXT NOT NULL
)
"""
CREATE_INDEXES = (
    "CREATE INDEX IF NOT EXISTS ix_reference_genes_symbol ON reference_genes(symbol)",
    "CREATE INDEX IF NOT EXISTS ix_reference_genes_ensembl ON reference_genes(ensembl_gene_id)",
    "CREATE INDEX IF NOT EXISTS ix_reference_genes_entrez ON reference_genes(entrez_id)",
)
CREATE_METADATA = """
CREATE TABLE IF NOT EXISTS reference_catalog_metadata (
    source TEXT PRIMARY KEY, record_count INTEGER NOT NULL,
    retrieved_at TEXT NOT NULL, source_url TEXT NOT NULL
)
"""
UPSERT = text("""
INSERT INTO reference_genes (
 hgnc_id, symbol, name, status, locus_type, chromosome, location,
 ensembl_gene_id, entrez_id, uniprot_ids, refseq_accession, alias_symbol,
 prev_symbol, source, retrieved_at
) VALUES (
 :hgnc_id, :symbol, :name, :status, :locus_type, :chromosome, :location,
 :ensembl_gene_id, :entrez_id, :uniprot_ids, :refseq_accession, :alias_symbol,
 :prev_symbol, 'HGNC', :retrieved_at
)
ON CONFLICT(hgnc_id) DO UPDATE SET
 symbol=excluded.symbol, name=excluded.name, status=excluded.status,
 locus_type=excluded.locus_type, chromosome=excluded.chromosome,
 location=excluded.location, ensembl_gene_id=excluded.ensembl_gene_id,
 entrez_id=excluded.entrez_id, uniprot_ids=excluded.uniprot_ids,
 refseq_accession=excluded.refseq_accession, alias_symbol=excluded.alias_symbol,
 prev_symbol=excluded.prev_symbol, source=excluded.source,
 retrieved_at=excluded.retrieved_at
""")


def merge_hgnc_seed(seed_path: str | Path) -> dict[str, Any]:
    """Merge the bundled HGNC catalog into an existing user database.

    This is deliberately an upsert, not a database replacement: cached
    annotations and other locally collected knowledge remain untouched.
    """
    seed = Path(seed_path)
    if not seed.is_file():
        raise FileNotFoundError(f"Bundled HGNC seed database is missing: {seed}")

    # Use the underlying sqlite3 connection with explicit transaction boundaries.
    # SQLite cannot DETACH an attached database while the connection still has
    # an active transaction; SQLAlchemy's begin() context kept that transaction
    # open through the finally block and caused startup to fail on Windows.
    raw = engine.raw_connection()
    cursor = raw.cursor()
    attached = False
    try:
        cursor.execute("ATTACH DATABASE ? AS hgnc_seed", (str(seed.resolve()),))
        attached = True
        cursor.execute(CREATE_TABLE)
        for statement in CREATE_INDEXES:
            cursor.execute(statement)
        cursor.execute(CREATE_METADATA)
        cursor.execute("""
            INSERT OR REPLACE INTO reference_genes (
                hgnc_id, symbol, name, status, locus_type, chromosome, location,
                ensembl_gene_id, entrez_id, uniprot_ids, refseq_accession,
                alias_symbol, prev_symbol, source, retrieved_at
            )
            SELECT hgnc_id, symbol, name, status, locus_type, chromosome, location,
                   ensembl_gene_id, entrez_id, uniprot_ids, refseq_accession,
                   alias_symbol, prev_symbol, source, retrieved_at
            FROM hgnc_seed.reference_genes
        """)
        cursor.execute("""
            INSERT INTO reference_catalog_metadata(source, record_count, retrieved_at, source_url)
            SELECT source, record_count, retrieved_at, source_url
            FROM hgnc_seed.reference_catalog_metadata
            WHERE source = 'HGNC'
            ON CONFLICT(source) DO UPDATE SET
                record_count=excluded.record_count,
                retrieved_at=excluded.retrieved_at,
                source_url=excluded.source_url
        """)
        cursor.execute("SELECT COUNT(*) FROM reference_genes")
        count = int(cursor.fetchone()[0])
        raw.commit()
        cursor.execute("DETACH DATABASE hgnc_seed")
        attached = False
        raw.commit()
    except Exception:
        raw.rollback()
        if attached:
            try:
                cursor.execute("DETACH DATABASE hgnc_seed")
                raw.commit()
            except Exception:
                raw.rollback()
        raise
    finally:
        cursor.close()
        raw.close()

    if count < 10000:
        raise RuntimeError(f"HGNC seed merge is incomplete: only {count} records are available.")
    logger.info("Merged bundled HGNC seed into local database: %s records", count)
    return {"status": "available", "record_count": count}


def _value(row: dict[str, str], *keys: str) -> str | None:
    for key in keys:
        value = (row.get(key) or "").strip()
        if value and value not in {"-"}:
            return value
    return None


def refresh_hgnc_catalog(timeout: float = 120.0) -> dict[str, Any]:
    """Download the official HGNC complete set and transactionally upsert it."""
    response = httpx.get(HGNC_URL, timeout=timeout, follow_redirects=True,
                         headers={"User-Agent": "GenomeAtlas/1.0 (human gene reference catalog)"})
    response.raise_for_status()
    content = response.content.decode("utf-8-sig")
    reader = csv.DictReader(io.StringIO(content), delimiter="\t")
    if not reader.fieldnames or not {"hgnc_id", "symbol"}.issubset(set(reader.fieldnames)):
        raise ValueError("HGNC download did not contain the expected hgnc_id and symbol columns")

    retrieved_at = datetime.now(timezone.utc).isoformat()
    rows: list[dict[str, Any]] = []
    for raw in reader:
        hgnc_id = _value(raw, "hgnc_id")
        symbol = _value(raw, "symbol")
        if not hgnc_id or not symbol:
            continue
        location = _value(raw, "location")
        chromosome_match = re.match(r"^(?:chr)?(\d{1,2}|X|Y|MT)", location or "", re.IGNORECASE)
        rows.append({
            "hgnc_id": hgnc_id, "symbol": symbol, "name": _value(raw, "name"),
            "status": _value(raw, "status"), "locus_type": _value(raw, "locus_type"),
            "chromosome": chromosome_match.group(1) if chromosome_match else None,
            "location": location,
            "ensembl_gene_id": _value(raw, "ensembl_gene_id"),
            "entrez_id": _value(raw, "entrez_id"),
            "uniprot_ids": _value(raw, "uniprot_ids"),
            "refseq_accession": _value(raw, "refseq_accession"),
            "alias_symbol": _value(raw, "alias_symbol"),
            "prev_symbol": _value(raw, "prev_symbol"),
            "retrieved_at": retrieved_at,
        })

    if not rows:
        raise ValueError("HGNC download was valid but contained no usable gene records")

    with engine.begin() as connection:
        connection.execute(text(CREATE_TABLE))
        for statement in CREATE_INDEXES:
            connection.execute(text(statement))
        connection.execute(UPSERT, rows)
        connection.execute(text(CREATE_METADATA))
        connection.execute(text("""
            INSERT INTO reference_catalog_metadata(source, record_count, retrieved_at, source_url)
            VALUES ('HGNC', :count, :retrieved_at, :url)
            ON CONFLICT(source) DO UPDATE SET
              record_count=excluded.record_count,
              retrieved_at=excluded.retrieved_at,
              source_url=excluded.source_url
        """), {"count": len(rows), "retrieved_at": retrieved_at, "url": HGNC_URL})

    return {
        "source": "HGNC", "source_url": HGNC_URL,
        "records_downloaded": len(rows), "retrieved_at": retrieved_at,
        "status": "ok",
        "note": "Approved/reference gene catalog only; annotations and variants are not implied.",
    }


def get_hgnc_catalog_status() -> dict[str, Any]:
    with engine.connect() as connection:
        try:
            count = connection.execute(text("SELECT COUNT(*) FROM reference_genes")).scalar_one()
            metadata = connection.execute(text(
                "SELECT source, record_count, retrieved_at, source_url "
                "FROM reference_catalog_metadata WHERE source='HGNC'"
            )).mappings().first()
        except Exception:
            return {"source": "HGNC", "status": "not_downloaded", "record_count": 0, "retrieved_at": None}
    return {
        "source": "HGNC", "status": "available" if count else "not_downloaded",
        "record_count": int(count), "retrieved_at": metadata["retrieved_at"] if metadata else None,
        "source_url": metadata["source_url"] if metadata else HGNC_URL,
    }


def search_hgnc_catalog(query: str | None, limit: int, offset: int) -> dict[str, Any]:
    with engine.connect() as connection:
        try:
            total = int(connection.execute(text("SELECT COUNT(*) FROM reference_genes")).scalar_one())
        except Exception:
            return {"total": 0, "offset": offset, "limit": limit, "genes": [], "status": "not_downloaded"}
        if query:
            term = f"%{query.strip()}%"
            where = """WHERE symbol LIKE :term OR name LIKE :term OR hgnc_id LIKE :term
                       OR ensembl_gene_id LIKE :term OR entrez_id LIKE :term
                       OR alias_symbol LIKE :term OR prev_symbol LIKE :term"""
            params = {"term": term, "limit": limit, "offset": offset}
            filtered = int(connection.execute(text(
                "SELECT COUNT(*) FROM reference_genes " + where
            ), {"term": term}).scalar_one())
        else:
            where, params, filtered = "", {"limit": limit, "offset": offset}, total
        records = connection.execute(text(
            "SELECT hgnc_id, symbol, name, status, locus_type, chromosome, location, "
            "ensembl_gene_id, entrez_id, uniprot_ids, refseq_accession "
            "FROM reference_genes " + where +
            " ORDER BY symbol LIMIT :limit OFFSET :offset"
        ), params).mappings().all()
    return {
        "total": filtered, "catalog_total": total, "offset": offset, "limit": limit,
        "genes": [dict(record) for record in records],
        "status": "available" if total else "not_downloaded",
    }
