"""NCBI ClinVar client (E-utilities) — variant records, classifications, review status.

ClinVar classifies *variants* (with respect to a condition), not genes. Variant-level
classifications must never be presented as gene-disease validity or a patient diagnosis.
"""

from __future__ import annotations

import asyncio
from typing import Any

from ...config import get_settings
from .http import SourceClient

BASE_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
SOURCE = "NCBI ClinVar"
SITE_URL = "https://www.ncbi.nlm.nih.gov/clinvar/variation"

_classification_clauses: dict[str, str | None] = {
    "pathogenic": '(pathogenic[clinsig] OR "likely pathogenic"[clinsig])',
    "vus": '"uncertain significance"[clinsig]',
    "benign": '(benign[clinsig] OR "likely benign"[clinsig])',
    "all": None,
}

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        settings = get_settings()
        min_interval = 0.11 if settings.ncbi_api_key else 0.36  # 10/s with key, 3/s without
        _client = SourceClient(SOURCE, BASE_URL, min_interval=min_interval, max_retries=3)
    return _client


def _ncbi_params(extra: dict[str, Any]) -> dict[str, Any]:
    settings = get_settings()
    params: dict[str, Any] = {
        "db": "clinvar",
        "retmode": "json",
        "tool": settings.ncbi_tool,
        "email": settings.ncbi_email,
    }
    if settings.ncbi_api_key:
        params["api_key"] = settings.ncbi_api_key
    params.update(extra)
    return params


def gene_term(symbol: str) -> str:
    return f'"{symbol}"[gene] AND single_gene[prop]'


def build_term(symbol: str, group: str) -> str:
    clause = _classification_clauses.get(group, _classification_clauses["all"])
    base = gene_term(symbol)
    return f"{base} AND {clause}" if clause else base


async def esearch(term: str, *, retmax: int = 0, retstart: int = 0, sort: str | None = "relevance") -> dict[str, Any]:
    params = _ncbi_params({"term": term, "retmax": retmax, "retstart": retstart})
    if sort:
        params["sort"] = sort
    data = await _get_client().get("/esearch.fcgi", params=params)
    if not isinstance(data, dict) or "esearchresult" not in data:
        raise ValueError("Unexpected ClinVar esearch response")
    return data["esearchresult"]


async def esummary(ids: list[str]) -> dict[str, Any]:
    if not ids:
        return {}
    params = _ncbi_params({"id": ",".join(ids)})
    data = await _get_client().get("/esummary.fcgi", params=params)
    if not isinstance(data, dict) or "result" not in data:
        raise ValueError("Unexpected ClinVar esummary response")
    result = data["result"]
    return result if isinstance(result, dict) else {}


def review_stars(review_status: str | None) -> int | None:
    """Map ClinVar review status text to the standard 0–4 star confidence convention."""
    if not review_status:
        return None
    s = review_status.lower()
    if "practice guideline" in s:
        return 4
    if "reviewed by expert panel" in s:
        return 3
    if "multiple submitters" in s and "no conflicts" in s:
        return 2
    if "criteria provided" in s:
        return 1
    if "no assertion" in s or "no classification" in s or "no criteria" in s:
        return 0
    return None


def classification_group(description: str | None) -> str:
    if not description:
        return "other"
    d = description.lower()
    if "conflicting" in d:
        return "conflicting"
    if "uncertain" in d:
        return "vus"
    if "pathogenic" in d:
        return "pathogenic"
    if "benign" in d:
        return "benign"
    return "other"


def _to_int(value: Any) -> int | None:
    if value is None:
        return None
    try:
        return int(str(value).replace(",", "").strip())
    except (ValueError, TypeError):
        return None


def _normalise_date(value: Any) -> str | None:
    if not value:
        return None
    text = str(value).strip()
    # ClinVar uses "2026/07/15 00:00"
    date_part = text.split(" ")[0]
    return date_part.replace("/", "-")


def parse_summary(uid: str, raw: dict[str, Any]) -> dict[str, Any]:
    """Normalise a ClinVar esummary record into the platform's variant shape."""
    variation_set = raw.get("variation_set") or []
    first_vs = variation_set[0] if variation_set and isinstance(variation_set[0], dict) else {}

    locs = [loc for loc in (first_vs.get("variation_loc") or []) if isinstance(loc, dict)]
    loc38 = next((loc for loc in locs if str(loc.get("assembly_name", "")).startswith("GRCh38")), None)

    # Classification: germline first, then clinical impact / oncogenicity fallbacks
    classification_obj: dict[str, Any] = {}
    classification_scope = "germline"
    for key, scope in (
        ("germline_classification", "germline"),
        ("clinical_impact_classification", "clinical impact"),
        ("oncogenicity_classification", "oncogenicity"),
    ):
        candidate = raw.get(key)
        if isinstance(candidate, dict) and candidate.get("description"):
            classification_obj = candidate
            classification_scope = scope
            break

    conditions: list[dict[str, Any]] = []
    seen_conditions: set[str] = set()
    for trait in classification_obj.get("trait_set") or []:
        if not isinstance(trait, dict):
            continue
        name = trait.get("trait_name")
        if not name or name.lower() == "not provided" or name in seen_conditions:
            continue
        seen_conditions.add(name)
        xrefs = [
            {"source": x.get("db_source"), "id": x.get("db_id")}
            for x in (trait.get("trait_xrefs") or [])
            if isinstance(x, dict) and x.get("db_source")
        ]
        conditions.append({"name": name, "xrefs": xrefs})

    genes = [g.get("symbol") for g in (raw.get("genes") or []) if isinstance(g, dict) and g.get("symbol")]
    description = classification_obj.get("description")
    review_status = classification_obj.get("review_status")

    return {
        "uid": str(uid),
        "acc": str(uid),
        "accession": raw.get("accession_version") or raw.get("accession"),
        "obj_type": raw.get("obj_type"),
        "title": raw.get("title") or first_vs.get("variation_name"),
        "variation_name": first_vs.get("variation_name"),
        "cdna_change": first_vs.get("cdna_change"),
        "protein_change": raw.get("protein_change") or None,
        "consequences": list(raw.get("molecular_consequence_list") or []),
        "genes": genes,
        "chromosome": loc38.get("chr") if loc38 else None,
        "position": _to_int(loc38.get("start")) if loc38 else None,
        "stop": _to_int(loc38.get("stop")) if loc38 else None,
        "band": loc38.get("band") if loc38 else None,
        "ref": (loc38.get("ref") or None) if loc38 else None,
        "alt": (loc38.get("alt") or None) if loc38 else None,
        "assembly": "GRCh38" if loc38 else None,
        "classification": description,
        "classification_group": classification_group(description),
        "classification_scope": classification_scope if description else None,
        "review_status": review_status,
        "review_stars": review_stars(review_status),
        "last_evaluated": _normalise_date(classification_obj.get("last_evaluated")),
        "conditions": conditions,
        "url": f"{SITE_URL}/{uid}/",
    }


_ESEARCH_POOL_MAX = 200
_ESUMMARY_BATCH = 40


async def _fetch_variants(ids: list[str]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for start in range(0, len(ids), _ESUMMARY_BATCH):
        batch = ids[start : start + _ESUMMARY_BATCH]
        summary = await esummary(batch)
        for uid in batch:
            raw = summary.get(uid)
            if isinstance(raw, dict):
                out.append(parse_summary(uid, raw))
    return out


async def search_gene_variants(symbol: str, group: str, limit: int = 20, offset: int = 0) -> dict[str, Any]:
    """Return ClinVar variants for a gene filtered by *aggregate* classification group.

    ClinVar's ``clinsig`` search field indexes classifications across submissions and
    conditions, so an esearch hit can have a different aggregate germline classification
    (e.g. an Uncertain-significance record matching a pathogenic query). We therefore
    fetch a larger candidate pool from esearch and keep only records whose aggregate
    classification belongs to the requested group. ``total`` is the raw esearch match
    count (an upper bound on filtered results); ``filtered_total`` estimates the number
    of matching records within the inspected pool.
    """
    term = build_term(symbol, group)
    pool_wanted = min(max(limit * 4, 40), _ESEARCH_POOL_MAX)
    search = await esearch(term, retmax=pool_wanted, retstart=offset, sort="relevance")
    raw_total = _to_int(search.get("count")) or 0
    if group == "all":
        ids = [str(i) for i in (search.get("idlist") or [])][:limit]
        if not ids:
            return {"total": raw_total, "variants": [], "search_total": raw_total}
        variants = await _fetch_variants(ids)
        variants.sort(key=lambda v: (v["position"] is None,))
        return {"total": raw_total, "variants": variants, "search_total": raw_total}

    collected: list[dict[str, Any]] = []
    matched_in_pool = 0
    inspected = 0
    ids = [str(i) for i in (search.get("idlist") or [])]
    pages = 0
    while True:
        if ids:
            parsed = await _fetch_variants(ids)
            inspected += len(parsed)
            matched = [v for v in parsed if v["classification_group"] == group]
            matched_in_pool += len(matched)
            collected.extend(matched)
        pages += 1
        if len(collected) >= limit or not ids or pages >= 3:
            break
        next_start = offset + pool_wanted * pages
        if next_start >= raw_total:
            break
        more = await esearch(term, retmax=pool_wanted, retstart=next_start, sort="relevance")
        ids = [str(i) for i in (more.get("idlist") or [])]

    collected.sort(key=lambda v: (v["position"] is None,))
    variants = collected[:limit]
    estimated_total = raw_total
    if inspected and raw_total > inspected:
        rate = matched_in_pool / inspected
        estimated_total = int(round(raw_total * rate))
    elif inspected:
        estimated_total = matched_in_pool
    return {
        "total": max(estimated_total, len(variants)),
        "variants": variants,
        "search_total": raw_total,
        "matched_in_pool": matched_in_pool,
        "inspected": inspected,
    }


async def classification_counts(symbol: str) -> dict[str, int]:
    async def one(group: str) -> tuple[str, int]:
        result = await esearch(build_term(symbol, group), retmax=0)
        return group, _to_int(result.get("count")) or 0

    pairs = await asyncio.gather(*(one(g) for g in ("pathogenic", "vus", "benign", "all")))
    return dict(pairs)


async def summaries(ids: list[str]) -> dict[str, Any]:
    return await esummary(ids)
