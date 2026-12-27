"""Variant domain service — ClinVar variant records per gene and per VCV uid."""

from __future__ import annotations

from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..cache import cache_get, cache_set, iso
from ..config import get_settings
from ..models import Gene, GeneVariant, Variant
from ..utils import is_fresh, utcnow
from .errors import BadRequestError, NotFoundError, UpstreamUnavailableError
from .genes import ensure_gene
from .sources import clinvar
from .sources.http import SourceError, provenance

ALLOWED_GROUPS = ("pathogenic", "vus", "benign", "all")
CLINVAR_ESEARCH_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=clinvar&term="
CLINVAR_ESUMMARY_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=clinvar&id="


def _variant_href(uid: str) -> str:
    return f"/variants/{uid}"


def serialize_variant(row: Variant, *, gene: dict[str, Any] | None = None, include_raw: bool = False) -> dict[str, Any]:
    conditions = row.conditions or []
    payload: dict[str, Any] = {
        "id": row.uid,
        "uid": row.uid,
        "accession": row.accession,
        "title": row.title,
        "variation_name": row.variation_name,
        "cdna_change": row.cdna_change,
        "protein_change": row.protein_change,
        "consequences": row.consequences or [],
        "genes": [row.gene_symbol] if row.gene_symbol else [],
        "chromosome": row.chromosome,
        "position": row.position,
        "stop": row.stop,
        "band": row.band,
        "assembly": "GRCh38" if row.position is not None else None,
        "classification": row.classification,
        "classification_group": clinvar.classification_group(row.classification),
        "review_status": row.review_status,
        "review_stars": row.review_stars,
        "last_evaluated": row.last_evaluated,
        "conditions": conditions,
        "condition_names": [c.get("name") for c in conditions if isinstance(c, dict) and c.get("name")],
        "clinvar_url": f"{clinvar.SITE_URL}/{row.uid}/",
        "href": _variant_href(row.uid),
        "gene": gene,
    }
    if include_raw:
        payload["provenance"] = [
            provenance(
                "NCBI ClinVar (variant summary)",
                f"{CLINVAR_ESUMMARY_URL}{row.uid}&retmode=json",
                iso(row.fetched_at),
            )
        ]
    return payload


def _upsert_variant(db: Session, parsed: dict[str, Any], gene_symbol: str | None = None) -> Variant:
    uid = str(parsed["uid"])
    row = db.get(Variant, uid) or Variant(uid=uid)
    genes = parsed.get("genes") or []
    symbol = (genes[0] if genes else None) or gene_symbol
    row.accession = parsed.get("accession")
    row.title = parsed.get("title")
    row.variation_name = parsed.get("variation_name")
    row.gene_symbol = symbol
    row.chromosome = parsed.get("chromosome")
    row.position = parsed.get("position")
    row.stop = parsed.get("stop")
    row.band = parsed.get("band")
    row.cdna_change = parsed.get("cdna_change")
    row.protein_change = parsed.get("protein_change")
    row.consequences = parsed.get("consequences") or []
    row.classification = parsed.get("classification")
    row.review_status = parsed.get("review_status")
    row.review_stars = parsed.get("review_stars")
    row.last_evaluated = parsed.get("last_evaluated")
    row.conditions = parsed.get("conditions") or []
    row.raw = {
        "ref": parsed.get("ref"),
        "alt": parsed.get("alt"),
        "classification_scope": parsed.get("classification_scope"),
    }
    row.fetched_at = utcnow()
    row.updated_at = utcnow()
    db.add(row)
    return row


def _link_gene_variant(db: Session, gene: Gene, variant: Variant) -> None:
    link = db.get(GeneVariant, (gene.ensembl_id, variant.uid))
    if link is None:
        link = GeneVariant(gene_id=gene.ensembl_id, variant_uid=variant.uid)
        db.add(link)
    link.gene_symbol = gene.symbol
    link.classification_group = clinvar.classification_group(variant.classification)
    link.updated_at = utcnow()


def _local_variants(db: Session, gene: Gene, group: str, limit: int, offset: int) -> tuple[int, list[Variant]]:
    q = db.query(Variant).join(GeneVariant, GeneVariant.variant_uid == Variant.uid).filter(GeneVariant.gene_id == gene.ensembl_id)
    if group != "all":
        q = q.filter(GeneVariant.classification_group == group)
    total = q.count()
    rows = q.order_by(GeneVariant.updated_at.desc(), Variant.uid).offset(offset).limit(limit).all()
    return total, rows


async def get_gene_variants(
    db: Session,
    identifier: str,
    *,
    classification: str = "pathogenic",
    limit: int = 20,
    offset: int = 0,
    refresh: bool = False,
) -> dict[str, Any]:
    settings = get_settings()
    group = (classification or "pathogenic").lower()
    if group not in ALLOWED_GROUPS:
        raise BadRequestError(f"classification must be one of: {', '.join(ALLOWED_GROUPS)}")
    limit = max(1, min(int(limit), 50))
    offset = max(0, int(offset))

    gene, gene_meta = await ensure_gene(db, identifier)
    warnings: list[str] = list(gene_meta.get("warnings") or [])
    provenance_list: list[dict[str, Any]] = []
    source_status = "ok"
    cache_hit = False

    counts: dict[str, int] | None = None
    counts_key = f"clinvar:counts:{gene.ensembl_id}"
    counts_url = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=clinvar&term={gene.symbol}%5Bgene%5D"
    if not refresh:
        cached_counts = cache_get(db, counts_key)
        if cached_counts:
            counts = cached_counts[0]
            provenance_list.append(provenance("NCBI ClinVar (record counts)", counts_url, iso(cached_counts[1])))
    if counts is None:
        try:
            counts = await clinvar.classification_counts(gene.symbol)
            now = cache_set(db, counts_key, counts, settings.ttl_variants, "NCBI ClinVar", counts_url)
            provenance_list.append(provenance("NCBI ClinVar (record counts)", counts_url, iso(now)))
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"ClinVar record counts are currently unavailable ({message}).")
            source_status = "degraded"

    list_key = f"clinvar:variants:v2:{gene.ensembl_id}:{group}:{limit}:{offset}"
    list_url = f"{CLINVAR_ESEARCH_URL}{gene.symbol}%5Bgene%5D+AND+single_gene%5Bprop%5D"
    payload: dict[str, Any] | None = None
    if not refresh:
        cached = cache_get(db, list_key)
        if cached:
            payload = cached[0]
            cache_hit = True
            provenance_list.append(provenance("NCBI ClinVar (variant summaries)", cached[2] or list_url, iso(cached[1])))

    variants: list[Variant]
    total = 0
    if payload is None:
        try:
            payload = await clinvar.search_gene_variants(gene.symbol, group, limit=limit, offset=offset)
            now = cache_set(db, list_key, payload, settings.ttl_variants, "NCBI ClinVar", list_url)
            provenance_list.append(provenance("NCBI ClinVar (variant summaries)", list_url, iso(now)))
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"ClinVar is currently unavailable ({message}); showing locally cached variants instead.")
            source_status = "degraded" if source_status == "ok" else source_status
            local_total, local_rows = _local_variants(db, gene, group, limit, offset)
            total = local_total
            variants = local_rows
            payload = None
        else:
            total = int(payload.get("total") or 0)
            variants = []
            for parsed in payload.get("variants") or []:
                variants.append(_upsert_variant(db, parsed, gene.symbol))
            db.flush()  # variants must exist before gene_variants rows (FK)
            for row in variants:
                _link_gene_variant(db, gene, row)
            db.commit()
    else:
        total = int(payload.get("total") or 0)
        variants = []
        for parsed in payload.get("variants") or []:
            row = db.get(Variant, str(parsed["uid"]))
            if row is None:
                row = _upsert_variant(db, parsed, gene.symbol)
            variants.append(row)
        db.flush()
        for row in variants:
            _link_gene_variant(db, gene, row)
        db.commit()

    serialized = [serialize_variant(v) for v in variants]
    if source_status == "ok" and not payload and not counts:
        source_status = "unavailable"

    return {
        "gene": {"id": gene.ensembl_id, "symbol": gene.symbol, "name": gene.name, "href": f"/genes/{gene.ensembl_id}"},
        "classification": group,
        "counts": counts,
        "total": total,
        "search_total": (payload or {}).get("search_total") if isinstance(payload, dict) else None,
        "offset": offset,
        "limit": limit,
        "returned": len(serialized),
        "variants": serialized,
        "source_status": source_status,
        "provenance": provenance_list,
        "warnings": warnings,
        "cache": {"hit": cache_hit},
        "notes": [
            "ClinVar classifies variants in relation to a condition. These classifications are not gene-disease validity assertions and do not constitute a diagnosis.",
            "The 'Pathogenic / Likely pathogenic' view shows only records whose aggregate ClinVar classification is Pathogenic or Likely pathogenic; the Uncertain-significance and Benign views are filtered the same way.",
            "Counts and totals are ClinVar search matches (records mentioning the classification among any submission) and are approximate upper bounds; displayed records are filtered to the selected aggregate classification.",
        ],
    }


async def get_variant_detail(db: Session, uid: str, *, refresh: bool = False) -> dict[str, Any]:
    settings = get_settings()
    uid = (uid or "").strip()
    if not uid.isdigit():
        raise BadRequestError("Variant identifier must be a numeric NCBI ClinVar variation ID (uid).")
    row = db.get(Variant, uid)
    warnings: list[str] = []
    cache_hit = False
    source_status = "ok"

    if row is not None and not refresh and is_fresh(row.fetched_at, settings.ttl_variants):
        cache_hit = True
        provenance_list = [
            provenance("NCBI ClinVar (variant summary)", f"{CLINVAR_ESUMMARY_URL}{uid}&retmode=json", iso(row.fetched_at))
        ]
    else:
        try:
            summary = await clinvar.esummary([uid])
            raw = summary.get(uid)
            if not isinstance(raw, dict):
                raise NotFoundError(f"ClinVar variant record '{uid}' was not found.", entity="variant", identifier=uid)
            parsed = clinvar.parse_summary(uid, raw)
            row = _upsert_variant(db, parsed)
            gene = None
            if row.gene_symbol:
                gene = db.query(Gene).filter(func.lower(Gene.symbol) == row.gene_symbol.lower()).first()
                if gene is not None:
                    _link_gene_variant(db, gene, row)
            db.commit()
            provenance_list = [provenance("NCBI ClinVar (variant summary)", f"{CLINVAR_ESUMMARY_URL}{uid}&retmode=json", iso(row.fetched_at))]
        except NotFoundError:
            raise
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            if row is None:
                raise UpstreamUnavailableError("NCBI ClinVar", f"Variant lookup failed: {message}") from exc
            warnings.append(f"ClinVar is currently unavailable ({message}); serving the locally cached record.")
            source_status = "degraded"
            cache_hit = True
            provenance_list = [provenance("NCBI ClinVar (variant summary, cached)", f"{CLINVAR_ESUMMARY_URL}{uid}&retmode=json", iso(row.fetched_at))]

    gene_info = None
    if row.gene_symbol:
        gene = db.query(Gene).filter(func.lower(Gene.symbol) == row.gene_symbol.lower()).first()
        if gene is not None:
            gene_info = {"id": gene.ensembl_id, "symbol": gene.symbol, "name": gene.name, "href": f"/genes/{gene.ensembl_id}"}
        else:
            gene_info = {"id": None, "symbol": row.gene_symbol, "name": None, "href": f"/genes/{row.gene_symbol}"}

    payload = serialize_variant(row, gene=gene_info, include_raw=True)
    payload.pop("provenance", None)
    payload["provenance"] = provenance_list
    payload["warnings"] = warnings
    payload["source_status"] = source_status
    payload["cache"] = {"hit": cache_hit, "fetched_at": iso(row.fetched_at)}
    payload["notes"] = [
        "Variant pathogenicity classifications follow the submitting laboratories/partners and ClinVar review status; they are not a diagnosis for any individual.",
        "Review status stars reflect the ClinVar 0–4 star convention derived from the review status text.",
    ]
    return payload


def list_variants_by_gene(db: Session, gene: Gene, group: str | None = None, limit: int = 10) -> list[Variant]:
    q = db.query(Variant).join(GeneVariant, GeneVariant.variant_uid == Variant.uid).filter(GeneVariant.gene_id == gene.ensembl_id)
    if group:
        q = q.filter(GeneVariant.classification_group == group)
    return q.order_by(Variant.position.is_(None), Variant.position.asc(), Variant.uid.asc()).limit(limit).all()
