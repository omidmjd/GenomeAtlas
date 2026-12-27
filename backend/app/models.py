"""SQLAlchemy ORM models. Portable across SQLite (dev) and PostgreSQL (prod)."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Chromosome(Base):
    __tablename__ = "chromosomes"

    name: Mapped[str] = mapped_column(String(8), primary_key=True)  # 1..22, X, Y, MT
    slug: Mapped[str] = mapped_column(String(8), index=True)
    refseq_accession: Mapped[str] = mapped_column(String(32))
    ensembl_name: Mapped[str] = mapped_column(String(16))
    length: Mapped[int] = mapped_column(Integer)
    assembly: Mapped[str] = mapped_column(String(32), default="GRCh38")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Cytoband(Base):
    __tablename__ = "cytobands"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    chromosome: Mapped[str] = mapped_column(String(8), index=True)
    name: Mapped[str] = mapped_column(String(32))
    start: Mapped[int] = mapped_column(Integer)
    end: Mapped[int] = mapped_column(Integer)
    stain: Mapped[str] = mapped_column(String(16))


class ChromosomeGene(Base):
    """RefSeq Select gene models on a chromosome (source: UCSC hg38 ncbiRefSeqSelect)."""

    __tablename__ = "chromosome_genes"
    __table_args__ = (
        Index("ix_chromosome_genes_chrom_pos", "chromosome", "start"),
        Index("ix_chromosome_genes_symbol", "symbol"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    chromosome: Mapped[str] = mapped_column(String(8), index=True)
    symbol: Mapped[str] = mapped_column(String(64))
    refseq: Mapped[str] = mapped_column(String(64))
    start: Mapped[int] = mapped_column(Integer)  # 1-based inclusive
    end: Mapped[int] = mapped_column(Integer)  # 1-based inclusive
    strand: Mapped[int] = mapped_column(Integer)
    cds_start: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cds_end: Mapped[int | None] = mapped_column(Integer, nullable=True)
    exon_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cytoband: Mapped[str | None] = mapped_column(String(32), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Gene(Base):
    """Locally cached gene record (MyGene.info + Ensembl + UniProt annotations)."""

    __tablename__ = "genes"

    ensembl_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    symbol: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str | None] = mapped_column(Text, nullable=True)
    entrez_id: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    chromosome: Mapped[str | None] = mapped_column(String(8), nullable=True, index=True)
    start: Mapped[int | None] = mapped_column(Integer, nullable=True)
    end: Mapped[int | None] = mapped_column(Integer, nullable=True)
    strand: Mapped[int | None] = mapped_column(Integer, nullable=True)
    biotype: Mapped[str | None] = mapped_column(String(96), nullable=True)
    map_location: Mapped[str | None] = mapped_column(String(64), nullable=True)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    aliases: Mapped[list] = mapped_column(JSON, default=list)
    hgnc_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    omim_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    uniprot_id: Mapped[str | None] = mapped_column(String(32), nullable=True, index=True)
    refseq: Mapped[dict] = mapped_column(JSON, default=dict)
    transcripts: Mapped[list] = mapped_column(JSON, default=list)
    uniprot: Mapped[dict] = mapped_column(JSON, default=dict)
    raw_mygene: Mapped[dict] = mapped_column(JSON, default=dict)
    assembly: Mapped[str | None] = mapped_column(String(32), nullable=True)
    assembly_accession: Mapped[str | None] = mapped_column(String(32), nullable=True)
    source_urls: Mapped[list] = mapped_column(JSON, default=list)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class Variant(Base):
    """ClinVar variant record (keyed by NCBI ClinVar VCV uid)."""

    __tablename__ = "variants"

    uid: Mapped[str] = mapped_column(String(24), primary_key=True)
    accession: Mapped[str | None] = mapped_column(String(32), nullable=True)
    title: Mapped[str | None] = mapped_column(Text, nullable=True)
    variation_name: Mapped[str | None] = mapped_column(Text, nullable=True)
    gene_symbol: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    chromosome: Mapped[str | None] = mapped_column(String(8), nullable=True)
    position: Mapped[int | None] = mapped_column(Integer, nullable=True)
    stop: Mapped[int | None] = mapped_column(Integer, nullable=True)
    band: Mapped[str | None] = mapped_column(String(32), nullable=True)
    cdna_change: Mapped[str | None] = mapped_column(Text, nullable=True)
    protein_change: Mapped[str | None] = mapped_column(Text, nullable=True)
    consequences: Mapped[list] = mapped_column(JSON, default=list)
    classification: Mapped[str | None] = mapped_column(String(128), nullable=True)
    review_status: Mapped[str | None] = mapped_column(String(160), nullable=True)
    review_stars: Mapped[int | None] = mapped_column(Integer, nullable=True)
    last_evaluated: Mapped[str | None] = mapped_column(String(32), nullable=True)
    conditions: Mapped[list] = mapped_column(JSON, default=list)
    raw: Mapped[dict] = mapped_column(JSON, default=dict)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class GeneVariant(Base):
    __tablename__ = "gene_variants"

    gene_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    variant_uid: Mapped[str] = mapped_column(ForeignKey("variants.uid", ondelete="CASCADE"), primary_key=True)
    gene_symbol: Mapped[str] = mapped_column(String(64))
    classification_group: Mapped[str | None] = mapped_column(String(24), nullable=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Disease(Base):
    __tablename__ = "diseases"

    id: Mapped[str] = mapped_column(String(160), primary_key=True)
    name: Mapped[str] = mapped_column(Text, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    source: Mapped[str] = mapped_column(String(64))
    external_ids: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class GeneDisease(Base):
    __tablename__ = "gene_diseases"
    __table_args__ = (Index("ix_gene_diseases_disease", "disease_id"),)

    gene_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    disease_id: Mapped[str] = mapped_column(ForeignKey("diseases.id", ondelete="CASCADE"), primary_key=True)
    evidence_type: Mapped[str] = mapped_column(String(64), primary_key=True)
    gene_symbol: Mapped[str] = mapped_column(String(64), index=True)
    evidence_level: Mapped[str] = mapped_column(String(64))
    sources: Mapped[list] = mapped_column(JSON, default=list)
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Pathway(Base):
    __tablename__ = "pathways"

    st_id: Mapped[str] = mapped_column(String(48), primary_key=True)
    db_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    name: Mapped[str] = mapped_column(Text)
    species: Mapped[str | None] = mapped_column(String(96), nullable=True)
    is_in_disease: Mapped[bool] = mapped_column(Boolean, default=False)
    max_depth: Mapped[int | None] = mapped_column(Integer, nullable=True)
    has_diagram: Mapped[bool] = mapped_column(Boolean, default=False)
    release_date: Mapped[str | None] = mapped_column(String(24), nullable=True)
    last_updated: Mapped[str | None] = mapped_column(String(24), nullable=True)
    summations: Mapped[list] = mapped_column(JSON, default=list)
    detail_fetched_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class GenePathway(Base):
    __tablename__ = "gene_pathways"
    __table_args__ = (Index("ix_gene_pathways_pathway", "pathway_st_id"),)

    gene_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    pathway_st_id: Mapped[str] = mapped_column(ForeignKey("pathways.st_id", ondelete="CASCADE"), primary_key=True)
    gene_symbol: Mapped[str] = mapped_column(String(64), index=True)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class Drug(Base):
    __tablename__ = "drugs"

    chembl_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(Text)
    max_phase: Mapped[str | None] = mapped_column(String(16), nullable=True)
    molecule_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    first_approval: Mapped[int | None] = mapped_column(Integer, nullable=True)
    withdrawn_flag: Mapped[bool] = mapped_column(Boolean, default=False)
    indication_class: Mapped[str | None] = mapped_column(Text, nullable=True)
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class GeneDrug(Base):
    __tablename__ = "gene_drugs"
    __table_args__ = (Index("ix_gene_drugs_drug", "drug_chembl_id"),)

    gene_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    drug_chembl_id: Mapped[str] = mapped_column(ForeignKey("drugs.chembl_id", ondelete="CASCADE"), primary_key=True)
    mechanism_of_action: Mapped[str] = mapped_column(String(255), primary_key=True)
    gene_symbol: Mapped[str] = mapped_column(String(64), index=True)
    action_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    target_chembl_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    target_name: Mapped[str | None] = mapped_column(Text, nullable=True)
    direct_interaction: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    disease_efficacy: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    mechanism_refs: Mapped[list] = mapped_column(JSON, default=list)
    indications: Mapped[list] = mapped_column(JSON, default=list)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class ApiCache(Base):
    """Write-through cache for upstream API responses (keyed by logical request)."""

    __tablename__ = "api_cache"

    key: Mapped[str] = mapped_column(String(255), primary_key=True)
    source: Mapped[str] = mapped_column(String(64), index=True)
    url: Mapped[str | None] = mapped_column(Text, nullable=True)
    payload: Mapped[dict | list] = mapped_column(JSON)
    fetched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)


class RefreshLog(Base):
    __tablename__ = "refresh_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    job: Mapped[str] = mapped_column(String(64), index=True)
    source: Mapped[str | None] = mapped_column(String(64), nullable=True)
    status: Mapped[str] = mapped_column(String(16))
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    records: Mapped[int | None] = mapped_column(Integer, nullable=True)
    duration_ms: Mapped[float | None] = mapped_column(Float, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
