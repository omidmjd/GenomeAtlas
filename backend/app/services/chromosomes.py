"""Chromosome domain service — karyotype bands, RefSeq Select gene models, genome ideogram."""

from __future__ import annotations

from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..ingestion.reference import ensure_chromosome_genes, ensure_chromosome_reference
from ..models import Chromosome, ChromosomeGene, Cytoband
from ..utils import iso
from .errors import NotFoundError
from .references import chrom_sort_key, normalize_chromosome
from .sources.http import provenance


def _gene_dict(g: ChromosomeGene) -> dict[str, Any]:
    return {
        "symbol": g.symbol,
        "refseq": g.refseq,
        "start": g.start,
        "end": g.end,
        "strand": g.strand,
        "cytoband": g.cytoband,
        "exon_count": g.exon_count,
        "cds_start": g.cds_start,
        "cds_end": g.cds_end,
    }


async def list_chromosomes(db: Session) -> dict[str, Any]:
    await ensure_chromosome_reference(db)
    rows = sorted(db.query(Chromosome).all(), key=lambda c: chrom_sort_key(c.name))
    band_counts = dict(db.query(Cytoband.chromosome, func.count()).group_by(Cytoband.chromosome).all())
    gene_counts = dict(db.query(ChromosomeGene.chromosome, func.count()).group_by(ChromosomeGene.chromosome).all())
    assembly = rows[0].assembly if rows else "GRCh38"
    retrieved = iso(rows[0].updated_at) if rows else None
    return {
        "assembly": assembly,
        "chromosomes": [
            {
                "name": c.name,
                "slug": c.slug,
                "refseq_accession": c.refseq_accession,
                "length": c.length,
                "band_count": band_counts.get(c.name, 0),
                "gene_count": gene_counts.get(c.name, 0),
                "genes_indexed": gene_counts.get(c.name, 0) > 0,
                "href": f"/chromosomes/{c.slug}",
            }
            for c in rows
        ],
        "provenance": [
            provenance("Ensembl REST (assembly GRCh38)", "https://rest.ensembl.org/info/assembly/homo_sapiens", retrieved),
            provenance("UCSC Genome Browser (hg38 cytoBand)", "https://api.genome.ucsc.edu/getData/track?genome=hg38;track=cytoBand", retrieved),
        ],
    }


async def get_chromosome_detail(db: Session, name: str) -> dict[str, Any]:
    chrom = normalize_chromosome(name)
    if not chrom:
        raise NotFoundError(f"Unknown chromosome '{name}'.", entity="chromosome", identifier=name)
    await ensure_chromosome_reference(db)
    row = db.get(Chromosome, chrom)
    if row is None:
        raise NotFoundError(f"Chromosome '{name}' is not available in the reference set.", entity="chromosome", identifier=name)

    gene_count = await ensure_chromosome_genes(db, chrom)
    bands = db.query(Cytoband).filter(Cytoband.chromosome == chrom).order_by(Cytoband.start).all()
    genes = db.query(ChromosomeGene).filter(ChromosomeGene.chromosome == chrom).order_by(ChromosomeGene.start).all()
    retrieved = iso(row.updated_at)

    return {
        "name": row.name,
        "slug": row.slug,
        "refseq_accession": row.refseq_accession,
        "length": row.length,
        "assembly": row.assembly,
        "bands": [{"name": b.name, "start": b.start, "end": b.end, "stain": b.stain} for b in bands],
        "genes": [_gene_dict(g) for g in genes],
        "gene_count": len(genes),
        "href": f"/chromosomes/{row.slug}",
        "provenance": [
            provenance("Ensembl REST (chromosome length, GRCh38)", "https://rest.ensembl.org/info/assembly/homo_sapiens", retrieved),
            provenance("UCSC Genome Browser (hg38 cytoBand)", "https://api.genome.ucsc.edu/getData/track?genome=hg38;track=cytoBand", retrieved),
            provenance(
                "UCSC Genome Browser (hg38 ncbiRefSeqSelect gene models)",
                f"https://api.genome.ucsc.edu/getData/track?genome=hg38;track=ncbiRefSeqSelect;chrom={row.name}",
                retrieved,
                note="RefSeq Select: one curated transcript per gene. Clicking a gene resolves it via MyGene.info to its Ensembl gene record.",
            ),
        ],
        "warnings": [],
        "cache": {"gene_count": gene_count},
    }


async def get_genome_ideogram(db: Session) -> dict[str, Any]:
    await ensure_chromosome_reference(db)
    rows = sorted(db.query(Chromosome).all(), key=lambda c: chrom_sort_key(c.name))
    bands = db.query(Cytoband).order_by(Cytoband.chromosome, Cytoband.start).all()
    gene_counts = dict(db.query(ChromosomeGene.chromosome, func.count()).group_by(ChromosomeGene.chromosome).all())
    grouped: dict[str, list[dict[str, Any]]] = {}
    for b in bands:
        grouped.setdefault(b.chromosome, []).append({"name": b.name, "start": b.start, "end": b.end, "stain": b.stain})
    return {
        "assembly": rows[0].assembly if rows else "GRCh38",
        "chromosomes": [
            {
                "name": c.name,
                "slug": c.slug,
                "length": c.length,
                "refseq_accession": c.refseq_accession,
                "gene_count": gene_counts.get(c.name, 0),
                "bands": grouped.get(c.name, []),
                "href": f"/chromosomes/{c.slug}",
            }
            for c in rows
        ],
        "provenance": [
            provenance("Ensembl REST + UCSC Genome Browser (hg38)", "https://rest.ensembl.org/info/assembly/homo_sapiens", iso(rows[0].updated_at) if rows else None)
        ],
    }
