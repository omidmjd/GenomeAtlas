"""REST API v1 router — thin layer over domain services with consistent error handling."""
from __future__ import annotations
from typing import Any
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from .. import __version__
from ..config import get_settings
from ..database import get_db, ping_db
from ..schemas import HealthResponse
from ..services import (
    chromosomes as chromosome_service,
    diseases as disease_service,
    genes as gene_service,
    graph as graph_service,
    meta as meta_service,
    reference_catalog as reference_catalog_service,
    pathways as pathway_service,
    search as search_service,
    therapeutics as therapeutic_service,
    variants as variant_service,
)
from ..utils import iso, utcnow
router = APIRouter(prefix="/api/v1", tags=["GenomeAtlas"])

@router.get("/health", response_model=HealthResponse, summary="Service health")
async def health() -> dict[str, Any]:
    settings = get_settings()
    return {
        "status": "ok",
        "version": __version__,
        "database": "ok" if ping_db() else "unavailable",
        "assembly": settings.assembly,
        "time": iso(utcnow()),
    }

@router.get("/meta/sources", summary="Data source catalog and provenance")
async def meta_sources(db: Session = Depends(get_db)) -> dict[str, Any]:
    return meta_service.get_sources(db)

@router.get("/meta/stats", summary="Knowledge-base statistics and recent activity")
async def meta_stats(db: Session = Depends(get_db)) -> dict[str, Any]:
    return meta_service.get_stats(db)

@router.get("/search", summary="Global search (genes + local knowledge entities)")
async def search(
    q: str = Query(..., min_length=1, max_length=100),
    limit: int = Query(8, ge=1, le=25),
    include_genes: bool = Query(True),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return await search_service.global_search(db, q, limit=limit, include_genes=include_genes)

# ---------------------------------------------------------------------------
# Reference gene catalog (HGNC)
# ---------------------------------------------------------------------------

@router.get("/catalog/genes", summary="Search the locally cached HGNC reference-gene catalog")
def catalog_genes(
    q: str | None = Query(None, max_length=100),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> dict[str, Any]:
    return reference_catalog_service.search_hgnc_catalog(q, limit=limit, offset=offset)


@router.get("/catalog/status", summary="Local reference-catalog download status")
def catalog_status() -> dict[str, Any]:
    return reference_catalog_service.get_hgnc_catalog_status()


@router.post("/catalog/hgnc/refresh", summary="Download/update the official HGNC complete-set catalog")
def refresh_hgnc_catalog() -> dict[str, Any]:
    return reference_catalog_service.refresh_hgnc_catalog()

# ---------------------------------------------------------------------------
# Chromosomes
# ---------------------------------------------------------------------------

@router.get("/chromosomes", summary="List reference chromosomes (GRCh38)")
async def chromosomes(db: Session = Depends(get_db)) -> dict[str, Any]:
    return await chromosome_service.list_chromosomes(db)

@router.get("/genome/ideogram", summary="Genome-wide ideogram (bands + gene counts)")
async def genome_ideogram(db: Session = Depends(get_db)) -> dict[str, Any]:
    return await chromosome_service.get_genome_ideogram(db)

@router.get("/chromosomes/{name}", summary="Chromosome detail with bands and RefSeq Select genes")
async def chromosome_detail(name: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    return await chromosome_service.get_chromosome_detail(db, name)
# ---------------------------------------------------------------------------
# Genes
# ---------------------------------------------------------------------------

@router.get("/genes/{identifier}", summary="Gene detail (Ensembl ID, symbol or Entrez ID)")
async def gene_detail(identifier: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await gene_service.get_gene_detail(db, identifier, refresh=refresh)

@router.get("/genes/{identifier}/variants", summary="ClinVar variant records for a gene")
async def gene_variants(
    identifier: str,
    classification: str = Query("pathogenic", description="pathogenic | vus | benign | all"),
    limit: int = Query(20, ge=1, le=50),
    offset: int = Query(0, ge=0),
    refresh: bool = Query(False),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return await variant_service.get_gene_variants(
        db, identifier, classification=classification, limit=limit, offset=offset, refresh=refresh
    )

@router.get("/genes/{identifier}/diseases", summary="Gene-disease evidence (UniProt curated + Ensembl phenotype annotations)")
async def gene_diseases(identifier: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await disease_service.get_gene_diseases(db, identifier, refresh=refresh)

@router.get("/genes/{identifier}/pathways", summary="Reactome pathways annotated to a gene")
async def gene_pathways(identifier: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await pathway_service.get_gene_pathways(db, identifier, refresh=refresh)

@router.get("/genes/{identifier}/therapeutics", summary="ChEMBL drug mechanisms targeting a gene's protein")
async def gene_therapeutics(identifier: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await therapeutic_service.get_gene_therapeutics(db, identifier, refresh=refresh)

@router.get("/genes/{identifier}/graph", summary="Knowledge graph neighbourhood for a gene")
async def gene_graph(identifier: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await graph_service.get_gene_graph(db, identifier, refresh=refresh)
# ---------------------------------------------------------------------------
# Variants, diseases, pathways, therapeutics
# ---------------------------------------------------------------------------

@router.get("/variants/{uid}", summary="ClinVar variant detail")
async def variant_detail(uid: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await variant_service.get_variant_detail(db, uid, refresh=refresh)

@router.get("/diseases", summary="List diseases in the local knowledge base")
async def diseases(
    q: str | None = Query(None, max_length=100),
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return disease_service.list_diseases(db, q=q, limit=limit, offset=offset)

@router.get("/diseases/{disease_id}", summary="Disease detail with associated genes and variants")
async def disease_detail(disease_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    return disease_service.get_disease_detail(db, disease_id)

@router.get("/pathways", summary="List pathways in the local knowledge base")
async def pathways(
    q: str | None = Query(None, max_length=100),
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return pathway_service.list_pathways(db, q=q, limit=limit, offset=offset)

@router.get("/pathways/{st_id}", summary="Reactome pathway detail")
async def pathway_detail(st_id: str, refresh: bool = Query(False), db: Session = Depends(get_db)) -> dict[str, Any]:
    return await pathway_service.get_pathway_detail(db, st_id, refresh=refresh)

@router.get("/therapeutics", summary="List drugs in the local knowledge base")
async def therapeutics(
    q: str | None = Query(None, max_length=100),
    limit: int = Query(30, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    return therapeutic_service.list_therapeutics(db, q=q, limit=limit, offset=offset)

@router.get("/therapeutics/{chembl_id}", summary="Therapeutic (drug) detail")
async def therapeutic_detail(chembl_id: str, db: Session = Depends(get_db)) -> dict[str, Any]:
    return therapeutic_service.get_therapeutic_detail(db, chembl_id)
