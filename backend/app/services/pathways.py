"""Pathway domain service — Reactome pathway annotations for genes and pathway detail pages."""

from __future__ import annotations

import re
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..cache import cache_get, cache_set, iso
from ..config import get_settings
from ..models import Gene, GenePathway, Pathway
from ..utils import ilike_escape, utcnow
from .errors import BadRequestError, NotFoundError, UpstreamUnavailableError
from .genes import ensure_gene
from .sources import reactome
from .sources.http import SourceError, provenance

ST_ID_RE = re.compile(r"^R-[A-Z]{3}-\d+$")


def _serialize_pathway(row: Pathway) -> dict[str, Any]:
    return {
        "id": row.st_id,
        "st_id": row.st_id,
        "db_id": row.db_id,
        "name": row.name,
        "species": row.species,
        "is_in_disease": bool(row.is_in_disease),
        "max_depth": row.max_depth,
        "has_diagram": bool(row.has_diagram),
        "release_date": row.release_date,
        "last_updated": row.last_updated,
        "href": f"/pathways/{row.st_id}",
        "reactome_url": f"https://reactome.org/PathwayBrowser/#/{row.st_id}",
    }


def _upsert_pathway(db: Session, item: dict[str, Any]) -> Pathway:
    st_id = item["st_id"]
    row = db.get(Pathway, st_id)
    if row is None:
        row = Pathway(st_id=st_id, summations=[])
        db.add(row)
    row.db_id = item.get("db_id")
    row.name = item.get("name") or st_id
    row.species = item.get("species")
    row.is_in_disease = bool(item.get("is_in_disease"))
    row.max_depth = item.get("max_depth")
    row.has_diagram = bool(item.get("has_diagram"))
    if item.get("release_date"):
        row.release_date = item.get("release_date")
    if item.get("last_updated"):
        row.last_updated = item.get("last_updated")
    row.fetched_at = utcnow()
    row.updated_at = utcnow()
    return row


async def get_gene_pathways(db: Session, identifier: str, *, refresh: bool = False) -> dict[str, Any]:
    settings = get_settings()
    gene, gene_meta = await ensure_gene(db, identifier)
    warnings: list[str] = list(gene_meta.get("warnings") or [])
    provenance_list: list[dict[str, Any]] = []
    gene_info = {"id": gene.ensembl_id, "symbol": gene.symbol, "name": gene.name, "href": f"/genes/{gene.ensembl_id}"}

    if not gene.uniprot_id:
        return {
            "gene": gene_info,
            "pathways": [],
            "count": 0,
            "disease_pathway_count": 0,
            "source_status": "unavailable",
            "provenance": [],
            "warnings": warnings,
            "cache": {"hit": False},
            "notes": ["No UniProtKB accession is available for this gene, so Reactome pathways cannot be mapped."],
        }

    accession = gene.uniprot_id
    cache_key = f"reactome:gene:{accession}"
    source_url = f"https://reactome.org/ContentService/data/mapping/UniProt/{accession}/pathways"
    cache_hit = False
    items: list[dict[str, Any]] | None = None
    retrieved = None

    if not refresh:
        cached = cache_get(db, cache_key)
        if cached is not None and isinstance(cached[0], list):
            items = cached[0]
            retrieved = cached[1]
            cache_hit = True
            provenance_list.append(provenance("Reactome pathway mapping", cached[2] or source_url, iso(cached[1])))

    if items is None:
        try:
            raw = await reactome.pathways_for_protein(accession)
            items = [reactome.parse_pathway_summary(x) for x in raw if isinstance(x, dict) and x.get("stId")]
            retrieved = cache_set(db, cache_key, items, settings.ttl_pathways, "Reactome", source_url)
            provenance_list.append(provenance("Reactome pathway mapping", source_url, iso(retrieved)))
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"Reactome is currently unavailable ({message}); showing locally cached pathway links if any.")
            db_rows = (
                db.query(Pathway)
                .join(GenePathway, GenePathway.pathway_st_id == Pathway.st_id)
                .filter(GenePathway.gene_id == gene.ensembl_id)
                .all()
            )
            if db_rows:
                provenance_list.append(provenance("GenomeAtlas local cache (previously retrieved Reactome data)", source_url, iso(max(r.fetched_at for r in db_rows))))
            pathways = [_serialize_pathway(r) for r in db_rows]
            return {
                "gene": gene_info,
                "pathways": pathways,
                "count": len(pathways),
                "disease_pathway_count": sum(1 for p in pathways if p["is_in_disease"]),
                "source_status": "degraded" if pathways else "unavailable",
                "provenance": provenance_list,
                "warnings": warnings,
                "cache": {"hit": bool(pathways)},
                "notes": [],
            }

    # Persist pathways and refresh gene→pathway links
    seen: set[str] = set()
    for item in items:
        if item["st_id"] in seen:
            continue
        seen.add(item["st_id"])
        _upsert_pathway(db, item)
    db.flush()
    db.query(GenePathway).filter(GenePathway.gene_id == gene.ensembl_id).delete()
    for st_id in seen:
        db.add(GenePathway(gene_id=gene.ensembl_id, pathway_st_id=st_id, gene_symbol=gene.symbol, updated_at=utcnow()))
    db.commit()

    rows = [db.get(Pathway, st_id) for st_id in seen]
    pathways = [_serialize_pathway(r) for r in rows if r is not None]
    pathways.sort(key=lambda p: (not p["is_in_disease"], (p["name"] or "").lower()))

    return {
        "gene": gene_info,
        "pathways": pathways,
        "count": len(pathways),
        "disease_pathway_count": sum(1 for p in pathways if p["is_in_disease"]),
        "source_status": "ok",
        "provenance": provenance_list,
        "warnings": warnings,
        "cache": {"hit": cache_hit},
        "notes": [
            "Reactome pathways are curated reactions/processes annotated to the protein product of this gene.",
            "Pathways flagged 'in disease' are curated disease-related pathways in Reactome.",
        ],
    }


async def get_pathway_detail(db: Session, st_id: str, *, refresh: bool = False) -> dict[str, Any]:
    settings = get_settings()
    sid = (st_id or "").strip().upper()
    if not ST_ID_RE.match(sid):
        raise BadRequestError("Pathway identifier must be a Reactome stable ID such as R-HSA-1221632.")
    row = db.get(Pathway, sid)
    detail_url = f"https://reactome.org/ContentService/data/query/{sid}"
    warnings: list[str] = []
    provenance_list: list[dict[str, Any]] = []
    cache_hit = False
    source_status = "ok"
    detail: dict[str, Any] | None = None

    cache_key = f"reactome:detail:{sid}"
    if not refresh:
        cached = cache_get(db, cache_key)
        if cached is not None and isinstance(cached[0], dict):
            detail = cached[0]
            cache_hit = True
            provenance_list.append(provenance("Reactome Content Service", cached[2] or detail_url, iso(cached[1])))

    if detail is None:
        try:
            raw = await reactome.pathway_detail(sid)
            detail = reactome.parse_pathway_detail(raw)
            now = cache_set(db, cache_key, detail, settings.ttl_pathways, "Reactome", detail_url)
            provenance_list.append(provenance("Reactome Content Service", detail_url, iso(now)))
            db_id = raw.get("dbId")
            if row is None:
                row = Pathway(st_id=sid, summations=[])
                db.add(row)
            row.db_id = db_id
            row.name = detail.get("name") or raw.get("displayName") or row.name or sid
            row.species = detail.get("species") or raw.get("speciesName")
            row.is_in_disease = bool(detail.get("is_in_disease"))
            row.summations = detail.get("summations") or []
            row.release_date = detail.get("release_date") or raw.get("releaseDate")
            row.last_updated = detail.get("last_updated") or raw.get("lastUpdatedDate")
            row.detail_fetched_at = utcnow()
            row.updated_at = utcnow()
            db.commit()
            db.refresh(row)
        except SourceError as exc:
            if exc.status == 404 and row is None:
                raise NotFoundError(f"Reactome pathway '{sid}' was not found.", entity="pathway", identifier=sid) from exc
            if row is None:
                raise UpstreamUnavailableError("Reactome", f"Pathway lookup failed: {exc.message}") from exc
            warnings.append(f"Reactome is currently unavailable ({exc.message}); serving locally cached pathway data.")
            source_status = "degraded"
            cache_hit = True
            detail = {
                "summations": row.summations or [],
                "literature": [],
                "doi": None,
                "is_in_disease": bool(row.is_in_disease),
                "release_date": row.release_date,
                "last_updated": row.last_updated,
                "name": row.name,
            }
            provenance_list.append(provenance("GenomeAtlas local cache (previously retrieved Reactome data)", detail_url, iso(row.fetched_at)))
        except ValueError as exc:
            if row is None:
                raise UpstreamUnavailableError("Reactome", f"Invalid pathway response: {exc}") from exc
            warnings.append(f"Reactome returned an invalid response ({exc}); serving locally cached data.")
            source_status = "degraded"
            detail = {"summations": row.summations or [], "literature": [], "doi": None, "is_in_disease": bool(row.is_in_disease), "name": row.name, "release_date": row.release_date, "last_updated": row.last_updated}

    assert row is not None
    links = db.query(GenePathway).filter(GenePathway.pathway_st_id == sid).all()
    genes: list[dict[str, Any]] = []
    for link in links:
        gene = db.get(Gene, link.gene_id)
        genes.append(
            {
                "id": link.gene_id,
                "symbol": gene.symbol if gene else link.gene_symbol,
                "name": gene.name if gene else None,
                "chromosome": gene.chromosome if gene else None,
                "href": f"/genes/{link.gene_id}",
            }
        )
    genes.sort(key=lambda g: (g["symbol"] or "").lower())

    diagram_url = None
    if row.db_id and row.has_diagram:
        diagram_url = f"https://reactome.org/ContentService/exporter/diagram/{row.db_id}.png?quality=5"

    return {
        "id": row.st_id,
        "st_id": row.st_id,
        "db_id": row.db_id,
        "name": detail.get("name") or row.name,
        "species": row.species,
        "is_in_disease": bool(detail.get("is_in_disease", row.is_in_disease)),
        "release_date": detail.get("release_date") or row.release_date,
        "last_updated": detail.get("last_updated") or row.last_updated,
        "summations": detail.get("summations") or [],
        "literature": detail.get("literature") or [],
        "doi": detail.get("doi"),
        "diagram_url": diagram_url,
        "reactome_url": f"https://reactome.org/PathwayBrowser/#/{sid}",
        "genes": genes,
        "gene_count": len(genes),
        "genes_note": "Genes listed here are those already linked to this pathway in the local knowledge base (explore additional genes to expand coverage).",
        "source_status": source_status,
        "provenance": provenance_list,
        "warnings": warnings,
        "cache": {"hit": cache_hit},
        "notes": ["Pathway summaries and diagrams are sourced from Reactome (curated pathway knowledgebase)."],
    }


def list_pathways(db: Session, *, q: str | None = None, limit: int = 30, offset: int = 0) -> dict[str, Any]:
    limit = max(1, min(limit, 100))
    offset = max(0, offset)
    query = db.query(Pathway)
    if q:
        query = query.filter(Pathway.name.ilike(f"%{ilike_escape(q)}%", escape="\\"))
    total = query.count()
    rows = (
        query.order_by(Pathway.is_in_disease.desc(), func.lower(Pathway.name).asc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    counts = dict(
        db.query(GenePathway.pathway_st_id, func.count(func.distinct(GenePathway.gene_id)))
        .group_by(GenePathway.pathway_st_id)
        .all()
    )
    items = [
        {
            "id": r.st_id,
            "name": r.name,
            "is_in_disease": bool(r.is_in_disease),
            "species": r.species,
            "gene_count": counts.get(r.st_id, 0),
            "has_diagram": bool(r.has_diagram),
            "href": f"/pathways/{r.st_id}",
        }
        for r in rows
    ]
    return {"total": total, "limit": limit, "offset": offset, "items": items}
