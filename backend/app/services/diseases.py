"""Disease domain service — gene-disease evidence aggregation and disease pages.

Evidence model
--------------
* ``uniprot_curated_annotation`` — disease associations curated in UniProtKB/Swiss-Prot
  disease comments (expert-curated knowledge; links to natural variants where curated).
* ``ensembl_phenotype_annotation`` — phenotype/disease annotations aggregated by Ensembl
  from ClinVar, Orphanet, OMIM, GWAS Catalog and other sources. These are *annotations*
  (often variant-level), not gene-disease validity curations.

The service deliberately keeps these evidence types separate and never converts variant
pathogenicity classifications into gene-disease associations.
"""

from __future__ import annotations

from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..cache import cache_get, cache_set, iso
from ..config import get_settings
from ..models import Disease, Gene, GeneDisease, GeneVariant, Variant
from ..utils import ilike_escape, iso as iso_dt, normalize_name, short_hash, slugify, utcnow
from .errors import NotFoundError
from .genes import ensure_gene
from .sources import ensembl, uniprot
from .sources.http import SourceError, provenance
from .variants import serialize_variant

EV_UNIPROT = "uniprot_curated_annotation"
EV_ENSEMBL = "ensembl_phenotype_annotation"

EVIDENCE_LEVELS = {
    EV_UNIPROT: "curated",
    EV_ENSEMBL: "aggregated",
}

ENSEMBL_PHENO_URL = "https://rest.ensembl.org/phenotype/gene/human/{ensg}"
MAX_ENSEMBL_ASSOCIATIONS = 80


def _norm_condition(name: str) -> str:
    return normalize_name(name)


def _uniprot_disease_id(accession: str | None, name: str) -> str:
    if accession:
        return f"uniprot-{accession.lower()}"
    return f"uniprot-{slugify(name)}-{short_hash(name.lower())}"


def _ensembl_disease_id(name: str) -> str:
    return f"ensembl-{slugify(name)}-{short_hash(name.lower())}"


def _upsert_disease(
    db: Session,
    *,
    disease_id: str,
    name: str,
    description: str | None,
    source: str,
    external_ids: dict[str, Any],
) -> Disease:
    row = db.get(Disease, disease_id)
    if row is None:
        row = Disease(id=disease_id, name=name, description=description, source=source, external_ids=external_ids)
        db.add(row)
    else:
        if description and not row.description:
            row.description = description
        merged = dict(row.external_ids or {})
        for key, value in external_ids.items():
            if isinstance(value, list):
                existing = merged.get(key) or []
                merged[key] = sorted({*existing, *[str(v) for v in value]})
            elif value and not merged.get(key):
                merged[key] = value
        row.external_ids = merged
        row.updated_at = utcnow()
    return row


def _aggregate_phenotypes(entries: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    aggregated: dict[str, dict[str, Any]] = {}
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        name = (entry.get("description") or "").strip()
        key = _norm_condition(name)
        if not name or not key or key in {"not specified", "not provided", "no phenotype"}:
            continue
        item = aggregated.setdefault(
            key,
            {"name": name, "sources": set(), "ontology": set(), "annotations": 0},
        )
        item["annotations"] += 1
        if entry.get("source"):
            item["sources"].add(str(entry["source"]))
        for acc in entry.get("ontology_accessions") or []:
            if acc:
                item["ontology"].add(str(acc))
    return aggregated


def _phenotype_priority(item: dict[str, Any]) -> int:
    sources = {s.lower() for s in item["sources"]}
    score = 0
    if any("orphanet" in s for s in sources):
        score += 4
    if any("omim" in s for s in sources):
        score += 4
    if any("clinvar" in s for s in sources):
        score += 2
    if any("gwas" in s for s in sources):
        score += 1
    if any(o.startswith(("MONDO:", "Orphanet:", "OMIM:")) for o in item["ontology"]):
        score += 2
    return score


async def get_gene_diseases(db: Session, identifier: str, *, refresh: bool = False) -> dict[str, Any]:
    settings = get_settings()
    gene, gene_meta = await ensure_gene(db, identifier)
    warnings: list[str] = list(gene_meta.get("warnings") or [])
    provenance_list: list[dict[str, Any]] = []
    source_status = "ok"

    # ---- UniProtKB curated disease comments -------------------------------------------
    uniprot_ok = False
    up_data: dict[str, Any] = dict(gene.uniprot or {})
    up_url = f"https://rest.uniprot.org/uniprotkb/{gene.uniprot_id}.json" if gene.uniprot_id else None
    if gene.uniprot_id and (not up_data or refresh):
        try:
            raw = await uniprot.fetch_entry(gene.uniprot_id)
            up_data = uniprot.parse_entry(raw)
            gene.uniprot = up_data
            db.add(gene)
            db.commit()
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"UniProtKB annotation unavailable ({message}).")
            if up_data:
                source_status = "degraded"
    if up_data:
        uniprot_ok = True
        up_retrieved = iso(gene.fetched_at) if not refresh else None
        cached_up = cache_get(db, f"uniprot:entry:{gene.uniprot_id}") if gene.uniprot_id else None
        if cached_up:
            up_retrieved = iso(cached_up[1])
        provenance_list.append(provenance("UniProtKB/Swiss-Prot (curated disease annotations)", up_url, up_retrieved))

    # ---- Ensembl phenotype annotations ------------------------------------------------
    ens_entries: list[dict[str, Any]] = []
    ensembl_ok = False
    ens_url = ENSEMBL_PHENO_URL.format(ensg=gene.ensembl_id)
    cache_key = f"ensembl:phenotypes:{gene.ensembl_id}"
    cached_ens = None if refresh else cache_get(db, cache_key)
    if cached_ens is not None:
        ens_entries = cached_ens[0] if isinstance(cached_ens[0], list) else []
        ensembl_ok = True
        provenance_list.append(provenance("Ensembl phenotype annotations (imported ClinVar, Orphanet, OMIM, GWAS and others)", ens_url, iso(cached_ens[1])))
    else:
        try:
            data = await ensembl.phenotypes(gene.ensembl_id)
            ens_entries = data if isinstance(data, list) else []
            now = cache_set(db, cache_key, ens_entries, settings.ttl_diseases, "Ensembl REST", ens_url)
            ensembl_ok = True
            provenance_list.append(provenance("Ensembl phenotype annotations (imported ClinVar, Orphanet, OMIM, GWAS and others)", ens_url, iso(now)))
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"Ensembl phenotype annotations unavailable ({message}).")
            if source_status == "ok":
                source_status = "degraded"

    gene_href = f"/genes/{gene.ensembl_id}"

    # ---- Rebuild gene-disease links for evidence types that succeeded -----------------
    if uniprot_ok:
        db.query(GeneDisease).filter(GeneDisease.gene_id == gene.ensembl_id, GeneDisease.evidence_type == EV_UNIPROT).delete()
        for item in up_data.get("diseases") or []:
            name = (item.get("name") or "").strip()
            if not name:
                continue
            accession = item.get("accession")
            disease_id = _uniprot_disease_id(accession, name)
            external_ids: dict[str, Any] = {}
            if accession:
                external_ids["uniprot_disease"] = accession
            if item.get("acronym"):
                external_ids["acronym"] = item.get("acronym")
            _upsert_disease(
                db,
                disease_id=disease_id,
                name=name,
                description=item.get("description"),
                source="UniProtKB",
                external_ids=external_ids,
            )
            db.merge(
                GeneDisease(
                    gene_id=gene.ensembl_id,
                    disease_id=disease_id,
                    evidence_type=EV_UNIPROT,
                    gene_symbol=gene.symbol,
                    evidence_level=EVIDENCE_LEVELS[EV_UNIPROT],
                    sources=["UniProtKB/Swiss-Prot"],
                    details={"accession": accession, "acronym": item.get("acronym")},
                    updated_at=utcnow(),
                )
            )

    if ensembl_ok:
        db.query(GeneDisease).filter(GeneDisease.gene_id == gene.ensembl_id, GeneDisease.evidence_type == EV_ENSEMBL).delete()
        aggregated = _aggregate_phenotypes(ens_entries)
        # Merge with UniProt diseases of the same name when both exist
        uniprot_by_name: dict[str, Disease] = {}
        if uniprot_ok:
            for item in up_data.get("diseases") or []:
                name = (item.get("name") or "").strip()
                if not name:
                    continue
                did = _uniprot_disease_id(item.get("accession"), name)
                row = db.get(Disease, did)
                if row is not None:
                    uniprot_by_name[_norm_condition(name)] = row

        ranked = sorted(
            aggregated.items(),
            key=lambda kv: (-_phenotype_priority(kv[1]), -kv[1]["annotations"], kv[1]["name"].lower()),
        )
        for key, item in ranked[:MAX_ENSEMBL_ASSOCIATIONS]:
            merged_row = uniprot_by_name.get(key)
            ontology = sorted(item["ontology"])
            if merged_row is not None:
                disease_id = merged_row.id
            else:
                disease_id = _ensembl_disease_id(item["name"])
            _upsert_disease(
                db,
                disease_id=disease_id,
                name=item["name"],
                description=None,
                source="Ensembl phenotype annotations",
                external_ids={"ontology": ontology} if ontology else {},
            )
            db.merge(
                GeneDisease(
                    gene_id=gene.ensembl_id,
                    disease_id=disease_id,
                    evidence_type=EV_ENSEMBL,
                    gene_symbol=gene.symbol,
                    evidence_level=EVIDENCE_LEVELS[EV_ENSEMBL],
                    sources=sorted(item["sources"]),
                    details={
                        "annotations": item["annotations"],
                        "ontology_accessions": ontology,
                        "priority_score": _phenotype_priority(item),
                        "merged_with_uniprot": merged_row is not None,
                    },
                    updated_at=utcnow(),
                )
            )
    db.commit()

    # ---- Assemble response from persisted links ----------------------------------------
    links = db.query(GeneDisease).filter(GeneDisease.gene_id == gene.ensembl_id).all()
    associations: list[dict[str, Any]] = []
    uniprot_count = 0
    ensembl_count = 0
    for link in links:
        disease = db.get(Disease, link.disease_id)
        if disease is None:
            continue
        if link.evidence_type == EV_UNIPROT:
            uniprot_count += 1
        else:
            ensembl_count += 1
        details = dict(link.details or {})
        associations.append(
            {
                "disease_id": disease.id,
                "name": disease.name,
                "description": disease.description,
                "evidence_type": link.evidence_type,
                "evidence_level": link.evidence_level,
                "sources": link.sources or [],
                "details": details,
                "external_ids": disease.external_ids or {},
                "href": f"/diseases/{disease.id}",
            }
        )
    associations.sort(
        key=lambda a: (
            0 if a["evidence_type"] == EV_UNIPROT else 1,
            -int(a["details"].get("priority_score", 0) or 0),
            -int(a["details"].get("annotations", 0) or 0),
            a["name"].lower(),
        )
    )

    if not provenance_list:
        provenance_list.append(provenance("GenomeAtlas local cache", None, None, note="No upstream gene-disease annotation sources were reachable."))

    return {
        "gene": {"id": gene.ensembl_id, "symbol": gene.symbol, "name": gene.name, "href": gene_href},
        "associations": associations,
        "groups": {
            "uniprot_curated": uniprot_count,
            "ensembl_phenotype": ensembl_count,
            "total": len(associations),
        },
        "phenotype_annotations_total": len(ens_entries),
        "phenotype_annotations_shown": min(len(_aggregate_phenotypes(ens_entries)) if ensembl_ok else 0, MAX_ENSEMBL_ASSOCIATIONS),
        "evidence_legend": {
            EV_UNIPROT: {
                "label": "UniProtKB curated disease annotation",
                "level": "curated",
                "description": "Disease association curated in the UniProtKB/Swiss-Prot disease comment for this protein.",
            },
            EV_ENSEMBL: {
                "label": "Ensembl phenotype annotation",
                "level": "aggregated",
                "description": "Phenotype/disease annotation aggregated by Ensembl from sources such as ClinVar, Orphanet, OMIM and GWAS Catalog. Often derived from variant-level or literature evidence and not a gene-disease validity curation.",
            },
        },
        "source_status": source_status,
        "provenance": provenance_list,
        "warnings": warnings,
        "notes": [
            "Gene-disease associations summarise evidence linking this gene to a condition; they do not establish that a variant in this gene causes disease in any individual.",
            "Variant pathogenicity (ClinVar) is reported separately in the Variants section.",
        ],
    }


def _external_links(name: str, external_ids: dict[str, Any]) -> list[dict[str, str]]:
    links: list[dict[str, str]] = []
    ontology = external_ids.get("ontology") or []
    if isinstance(ontology, str):
        ontology = [ontology]
    for acc in ontology:
        acc = str(acc)
        if acc.startswith("MONDO:"):
            links.append({"label": f"Monarch Initiative ({acc})", "url": f"https://monarchinitiative.org/disease/{acc}"})
        elif acc.startswith("Orphanet:"):
            code = acc.split(":", 1)[1]
            links.append({"label": f"Orphanet {code}", "url": f"https://www.orpha.net/en/disease/detail/{code}"})
        elif acc.startswith("OMIM:"):
            links.append({"label": f"OMIM {acc.split(':', 1)[1]}", "url": f"https://www.omim.org/entry/{acc.split(':', 1)[1]}"})
    links.append(
        {
            "label": "Search ClinVar for this condition",
            "url": f"https://www.ncbi.nlm.nih.gov/clinvar/?term={name.replace(' ', '+')}",
        }
    )
    return links


def _condition_matches(variant: Variant, disease: Disease) -> bool:
    target = _norm_condition(disease.name)
    ext_ids = {str(v) for k, v in (disease.external_ids or {}).items() if isinstance(v, (str, int))}
    for cond in variant.conditions or []:
        if not isinstance(cond, dict):
            continue
        if _norm_condition(cond.get("name") or "") == target:
            return True
        for xref in cond.get("xrefs") or []:
            if isinstance(xref, dict) and f"{xref.get('source')}:{xref.get('id')}" in ext_ids:
                return True
    return False


def get_disease_detail(db: Session, disease_id: str) -> dict[str, Any]:
    row = db.get(Disease, disease_id)
    if row is None:
        raise NotFoundError(
            f"Disease entity '{disease_id}' is not in the local knowledge base yet. Open a gene page first to populate associations.",
            entity="disease",
            identifier=disease_id,
        )
    links = db.query(GeneDisease).filter(GeneDisease.disease_id == disease_id).all()
    gene_ids = sorted({link.gene_id for link in links})
    genes: list[dict[str, Any]] = []
    for gid in gene_ids:
        gene = db.get(Gene, gid)
        evidence = [
            {
                "evidence_type": link.evidence_type,
                "evidence_level": link.evidence_level,
                "sources": link.sources or [],
                "details": link.details or {},
            }
            for link in links
            if link.gene_id == gid
        ]
        evidence.sort(key=lambda e: 0 if e["evidence_level"] == "curated" else 1)
        genes.append(
            {
                "id": gid,
                "symbol": gene.symbol if gene else (links[0].gene_symbol if links else gid),
                "name": gene.name if gene else None,
                "chromosome": gene.chromosome if gene else None,
                "map_location": gene.map_location if gene else None,
                "biotype": gene.biotype if gene else None,
                "href": f"/genes/{gid}",
                "evidence": evidence,
            }
        )
    genes.sort(key=lambda g: (0 if any(e["evidence_level"] == "curated" for e in g["evidence"]) else 1, g["symbol"]))

    # Variants: locally cached ClinVar records for associated genes whose condition matches
    variants: list[dict[str, Any]] = []
    if gene_ids:
        vrows = (
            db.query(Variant)
            .join(GeneVariant, GeneVariant.variant_uid == Variant.uid)
            .filter(GeneVariant.gene_id.in_(gene_ids))
            .all()
        )
        seen: set[str] = set()
        for v in vrows:
            if v.uid in seen or not _condition_matches(v, row):
                continue
            seen.add(v.uid)
            variants.append(serialize_variant(v, gene={"id": None, "symbol": v.gene_symbol, "href": f"/genes/{v.gene_symbol}"}))
        variants.sort(key=lambda v: (0 if v["classification_group"] == "pathogenic" else 1, v["position"] is None, v["position"] or 0))

    sources = sorted({e["sources"][0] if e["sources"] else "" for g in genes for e in g["evidence"] if e["sources"]})
    provenance_list: list[dict[str, Any]] = []
    if any(e["evidence_type"] == EV_UNIPROT for g in genes for e in g["evidence"]):
        provenance_list.append(provenance("UniProtKB/Swiss-Prot (disease annotation)", f"https://www.uniprot.org/diseases/{row.external_ids.get('uniprot_disease', '')}" if (row.external_ids or {}).get("uniprot_disease") else None, iso(row.updated_at)))
    if any(e["evidence_type"] == EV_ENSEMBL for g in genes for e in g["evidence"]):
        provenance_list.append(provenance("Ensembl phenotype annotations", "https://rest.ensembl.org/phenotype/gene/human", iso(row.updated_at)))

    return {
        "id": row.id,
        "name": row.name,
        "description": row.description,
        "source": row.source,
        "external_ids": row.external_ids or {},
        "external_links": _external_links(row.name, row.external_ids or {}),
        "genes": genes,
        "gene_count": len(genes),
        "variants": variants[:24],
        "variants_returned": min(len(variants), 24),
        "variants_note": "Variant records listed here are limited to ClinVar records already cached for associated gene pages whose reported condition matches this disease name.",
        "sources": [s for s in sources if s],
        "provenance": provenance_list,
        "warnings": [],
        "notes": [
            "Associations shown reflect evidence annotated for each gene; evidence strength differs by source and evidence type.",
            "This page does not provide a clinical diagnosis or individual risk assessment.",
        ],
    }


def list_diseases(db: Session, *, q: str | None = None, limit: int = 30, offset: int = 0) -> dict[str, Any]:
    limit = max(1, min(limit, 100))
    offset = max(0, offset)
    query = db.query(Disease)
    if q:
        query = query.filter(Disease.name.ilike(f"%{ilike_escape(q)}%", escape="\\"))
    total = query.count()
    rows = query.order_by(Disease.name.asc()).offset(offset).limit(limit).all()
    counts = dict(
        db.query(GeneDisease.disease_id, func.count(func.distinct(GeneDisease.gene_id)))
        .group_by(GeneDisease.disease_id)
        .all()
    )
    items = [
        {
            "id": r.id,
            "name": r.name,
            "source": r.source,
            "gene_count": counts.get(r.id, 0),
            "has_description": bool(r.description),
            "href": f"/diseases/{r.id}",
        }
        for r in rows
    ]
    items.sort(key=lambda i: (-i["gene_count"], i["name"].lower()))
    return {"total": total, "limit": limit, "offset": offset, "items": items}
