"""Global search across genes (MyGene.info) and locally cached knowledge entities."""

from __future__ import annotations

from typing import Any

from sqlalchemy import or_
from sqlalchemy.orm import Session

from ..cache import cache_get, cache_set, iso
from ..config import get_settings
from ..models import Disease, Drug, Pathway, Variant
from ..utils import ilike_escape
from .sources import mygene
from .sources.http import SourceError


async def global_search(db: Session, q: str, *, limit: int = 8, include_genes: bool = True) -> dict[str, Any]:
    settings = get_settings()
    term = (q or "").strip()
    if len(term) < 2:
        return {"query": term, "genes": [], "entities": [], "warnings": []}

    warnings: list[str] = []
    genes: list[dict[str, Any]] = []

    if include_genes:
        key = f"mygene:search:{term.lower()}:{limit}"
        cached = cache_get(db, key)
        if cached is not None and isinstance(cached[0], list):
            genes = cached[0]
        else:
            try:
                genes = await mygene.search_genes(term, limit=limit)
                cache_set(db, key, genes, settings.ttl_search, "MyGene.info", f"https://mygene.info/v3/query?q={term}&species=human")
            except (SourceError, ValueError) as exc:
                message = exc.message if isinstance(exc, SourceError) else str(exc)
                warnings.append(f"Gene search via MyGene.info is temporarily unavailable ({message}).")
        for g in genes:
            g["href"] = f"/genes/{g['ensembl_id']}"

    like = f"%{ilike_escape(term)}%"
    entities: list[dict[str, Any]] = []
    per_type = max(2, limit // 2)

    def add_entity(entity_type: str, entity_id: str, label: str, sublabel: str, href: str, **extra: Any) -> None:
        entities.append({"type": entity_type, "id": entity_id, "label": label, "sublabel": sublabel, "href": href, **extra})

    for d in db.query(Disease).filter(Disease.name.ilike(like, escape="\\")).order_by(Disease.name.asc()).limit(per_type).all():
        add_entity("disease", d.id, d.name, f"Disease · {d.source}", f"/diseases/{d.id}")

    for p in db.query(Pathway).filter(Pathway.name.ilike(like, escape="\\")).order_by(Pathway.is_in_disease.desc(), Pathway.name.asc()).limit(per_type).all():
        add_entity("pathway", p.st_id, p.name, f"Reactome pathway{' · disease pathway' if p.is_in_disease else ''}", f"/pathways/{p.st_id}")

    for dr in db.query(Drug).filter(Drug.name.ilike(like, escape="\\")).order_by(Drug.name.asc()).limit(per_type).all():
        add_entity("therapeutic", dr.chembl_id, dr.name, f"ChEMBL {dr.chembl_id}", f"/therapeutics/{dr.chembl_id}")

    for v in (
        db.query(Variant)
        .filter(or_(Variant.title.ilike(like, escape="\\"), Variant.variation_name.ilike(like, escape="\\"), Variant.accession.ilike(like, escape="\\")))
        .limit(per_type)
        .all()
    ):
        add_entity("variant", v.uid, v.title or v.accession or v.uid, f"ClinVar variant · {v.classification or 'not classified'}", f"/variants/{v.uid}")

    return {
        "query": term,
        "genes": genes,
        "entities": entities,
        "warnings": warnings,
        "counts": {"genes": len(genes), "entities": len(entities)},
    }
