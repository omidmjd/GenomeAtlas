"""Reference-data ingestion: chromosomes, cytobands (UCSC hg38) and RefSeq Select gene models.

Run with ``python -m app.ingestion.refresh`` (see refresh.py).
"""

from __future__ import annotations

import asyncio
import time
from typing import Any

from sqlalchemy.orm import Session

from ..cache import cache_invalidate_prefix
from ..models import Chromosome, ChromosomeGene, Cytoband, RefreshLog
from ..services.references import CHROMOSOME_SPECS, SPEC_BY_NAME, SPEC_BY_SLUG, chrom_sort_key
from ..services.sources import ensembl, ucsc
from ..services.sources.http import SourceError
from ..utils import log_refresh, utcnow


def _upsert_chromosomes(db: Session, lengths: dict[str, int], assembly: str) -> int:
    count = 0
    for spec in CHROMOSOME_SPECS:
        length = lengths.get(spec["name"])
        if not length:
            continue
        row = db.get(Chromosome, spec["name"])
        if row is None:
            row = Chromosome(name=spec["name"], slug=spec["slug"])
            db.add(row)
        row.slug = spec["slug"]
        row.refseq_accession = spec["refseq"]
        row.ensembl_name = spec["name"]
        row.length = int(length)
        row.assembly = assembly
        row.updated_at = utcnow()
        count += 1
    db.commit()
    return count


async def refresh_chromosomes(db: Session, *, log: bool = True) -> dict[str, Any]:
    """Fetch chromosome lengths (Ensembl GRCh38) and cytobands (UCSC hg38)."""
    started = time.monotonic()
    job = "refresh_chromosomes"
    try:
        assembly = await ensembl.assembly_info()
        top = assembly.get("top_level_region") or []
        lengths: dict[str, int] = {}
        for region in top:
            if not isinstance(region, dict):
                continue
            name = region.get("name")
            if name in SPEC_BY_NAME and region.get("length"):
                lengths[name] = int(region["length"])
        if len(lengths) < 24:
            raise ValueError(f"Ensembl assembly response contained only {len(lengths)} recognised chromosomes")
        assembly_name = assembly.get("assembly_name") or "GRCh38"

        # Reset Ensembl-sourced cache entries so previously cached gene models use current data
        cache_invalidate_prefix(db, "ensembl:")

        bands_by_chrom = await ucsc.fetch_cytobands()
        chrom_count = _upsert_chromosomes(db, lengths, assembly_name)

        db.query(Cytoband).delete()
        band_count = 0
        for spec in CHROMOSOME_SPECS:
            for band in bands_by_chrom.get(spec["name"], []):
                db.add(
                    Cytoband(
                        chromosome=spec["name"],
                        name=str(band["name"])[:32],
                        start=int(band["start"]),
                        end=int(band["end"]),
                        stain=str(band["stain"])[:16],
                    )
                )
                band_count += 1
        db.commit()
        duration = (time.monotonic() - started) * 1000
        if log:
            log_refresh(db, job, "Ensembl + UCSC", "success", f"{chrom_count} chromosomes, {band_count} cytobands ({assembly_name})", chrom_count, duration)
        return {"chromosomes": chrom_count, "cytobands": band_count, "assembly": assembly_name, "duration_ms": round(duration, 1)}
    except Exception as exc:  # noqa: BLE001 - surfaced through log & re-raised
        duration = (time.monotonic() - started) * 1000
        db.rollback()
        if log:
            log_refresh(db, job, "Ensembl + UCSC", "error", str(exc), None, duration)
        raise


def find_cytoband(db: Session, chrom: str, position: int) -> str | None:
    row = (
        db.query(Cytoband.name)
        .filter(Cytoband.chromosome == chrom, Cytoband.start <= position, Cytoband.end > position)
        .first()
    )
    return row[0] if row else None


async def refresh_chromosome_genes(db: Session, chrom_names: list[str] | None = None, *, log: bool = True) -> dict[str, Any]:
    """Load RefSeq Select gene models for each chromosome from the UCSC API."""
    started = time.monotonic()
    job = "refresh_chromosome_genes"
    names = chrom_names or [spec["name"] for spec in CHROMOSOME_SPECS]
    total = 0
    per_chrom: dict[str, int] = {}
    errors: list[str] = []
    try:
        for name in names:
            spec = SPEC_BY_NAME.get(name)
            chrom_row = db.get(Chromosome, name) if spec else None
            if not spec or chrom_row is None:
                errors.append(f"{name}: chromosome not initialised")
                continue
            try:
                genes = await ucsc.fetch_refseq_select_genes(spec["ucsc"], chrom_row.length)
            except (SourceError, ValueError) as exc:
                errors.append(f"{name}: {exc}")
                continue
            bands = (
                db.query(Cytoband.name, Cytoband.start, Cytoband.end)
                .filter(Cytoband.chromosome == name)
                .order_by(Cytoband.start)
                .all()
            )

            def band_for(pos: int) -> str | None:
                # linear scan is fine: <= 100 bands per chromosome
                for b_name, b_start, b_end in bands:
                    if b_start <= pos < b_end:
                        return b_name
                return None

            db.query(ChromosomeGene).filter(ChromosomeGene.chromosome == name).delete()
            now = utcnow()
            seen: set[tuple[str, int]] = set()
            inserted = 0
            for gene in genes:
                key = (gene["symbol"], gene["start"])
                if key in seen:
                    continue
                seen.add(key)
                db.add(
                    ChromosomeGene(
                        chromosome=name,
                        symbol=gene["symbol"][:64],
                        refseq=gene["refseq"][:64],
                        start=gene["start"],
                        end=gene["end"],
                        strand=gene["strand"],
                        cds_start=gene.get("cds_start"),
                        cds_end=gene.get("cds_end"),
                        exon_count=gene.get("exon_count"),
                        cytoband=band_for(gene["start"]),
                        updated_at=now,
                    )
                )
                inserted += 1
            db.commit()
            per_chrom[name] = inserted
            total += inserted
        duration = (time.monotonic() - started) * 1000
        status = "success" if not errors else ("partial" if total else "error")
        message = f"{total} genes across {len(per_chrom)} chromosomes"
        if errors:
            message += "; errors: " + "; ".join(errors[:5])
        if log:
            log_refresh(db, job, "UCSC hg38 ncbiRefSeqSelect", status, message, total, duration)
        return {"genes": total, "per_chromosome": per_chrom, "errors": errors, "duration_ms": round(duration, 1)}
    except Exception as exc:  # noqa: BLE001
        duration = (time.monotonic() - started) * 1000
        db.rollback()
        if log:
            log_refresh(db, job, "UCSC hg38 ncbiRefSeqSelect", "error", str(exc), None, duration)
        raise


async def ensure_chromosome_reference(db: Session) -> None:
    """Make sure chromosome + cytoband reference data exist (fetch on first use)."""
    count = db.query(Chromosome).count()
    band_count = db.query(Cytoband).count()
    if count < 24 or band_count == 0:
        await refresh_chromosomes(db, log=True)


async def ensure_chromosome_genes(db: Session, chrom: str) -> int:
    existing = db.query(ChromosomeGene).filter(ChromosomeGene.chromosome == chrom).count()
    if existing:
        return existing
    result = await refresh_chromosome_genes(db, [chrom], log=True)
    return int(result["per_chromosome"].get(chrom, 0))
