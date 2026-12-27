"""Therapeutic intelligence service — ChEMBL drug mechanisms for a protein target.

Important: ChEMBL max phase is a *molecule-level* property (highest phase reached in any
indication), not a phase for the gene/disease being viewed. Investigational status is
always labelled explicitly.
"""

from __future__ import annotations

from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from ..cache import cache_get, cache_set, iso
from ..config import get_settings
from ..models import Drug, Gene, GeneDrug
from ..utils import ilike_escape, utcnow
from .errors import NotFoundError
from .genes import ensure_gene
from .sources import chembl
from .sources.http import SourceError, provenance

GENE_THERAPEUTIC_NOTES = [
    "ChEMBL drug–target mechanisms describe pharmacological activity against the protein encoded by this gene.",
    "Clinical phase (approved vs investigational) is a molecule-level status from ChEMBL and is not specific to this gene, a genotype, or any individual patient.",
    "Approved status does not imply efficacy or safety for any particular use. Investigational agents are experimental and not established therapy.",
]


def _serialize_from_db(db: Session, gene: Gene) -> list[dict[str, Any]]:
    links = db.query(GeneDrug).filter(GeneDrug.gene_id == gene.ensembl_id).all()
    grouped: dict[str, dict[str, Any]] = {}
    for link in links:
        drug = db.get(Drug, link.drug_chembl_id)
        if drug is None:
            continue
        entry = grouped.setdefault(
            link.drug_chembl_id,
            {
                "chembl_id": drug.chembl_id,
                "name": drug.name,
                "max_phase": drug.max_phase,
                "molecule_type": drug.molecule_type,
                "first_approval": drug.first_approval,
                "withdrawn_flag": bool(drug.withdrawn_flag),
                "indication_class": drug.indication_class,
                "url": f"https://www.ebi.ac.uk/chembl/explore/compound/{drug.chembl_id}",
                "href": f"/therapeutics/{drug.chembl_id}",
                "mechanisms": [],
                "indications": [],
            },
        )
        details = drug.details or {}
        if not entry["indications"]:
            entry["indications"] = details.get("indications") or []
        if not entry.get("approval_status"):
            entry["approval_status"], entry["phase_label"] = chembl.phase_label(drug.max_phase)
        entry["mechanisms"].append(
            {
                "mechanism_of_action": link.mechanism_of_action,
                "action_type": link.action_type,
                "direct_interaction": link.direct_interaction,
                "disease_efficacy": link.disease_efficacy,
                "target_chembl_id": link.target_chembl_id,
                "target_name": link.target_name,
                "mechanism_refs": link.mechanism_refs or [],
            }
        )
    drugs = list(grouped.values())
    for d in drugs:
        first = d["mechanisms"][0] if d["mechanisms"] else {}
        d.setdefault("mechanism_of_action", first.get("mechanism_of_action"))
        d.setdefault("action_type", first.get("action_type"))
    drugs.sort(key=lambda d: (-(_phase_value(d.get("max_phase"))), (d.get("name") or "").lower()))
    return drugs


def _phase_value(value: Any) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return -1.0


def _sync_db(db: Session, gene: Gene, payload: dict[str, Any]) -> None:
    target = payload.get("target") or {}
    drugs = payload.get("drugs") or []
    db.query(GeneDrug).filter(GeneDrug.gene_id == gene.ensembl_id).delete()
    for item in drugs:
        chembl_id = item.get("chembl_id")
        if not chembl_id:
            continue
        row = db.get(Drug, chembl_id)
        if row is None:
            row = Drug(chembl_id=chembl_id, name=item.get("name") or chembl_id)
            db.add(row)
        row.name = item.get("name") or chembl_id
        row.max_phase = item.get("max_phase")
        row.molecule_type = item.get("molecule_type")
        row.first_approval = item.get("first_approval") if isinstance(item.get("first_approval"), int) else None
        row.withdrawn_flag = bool(item.get("withdrawn_flag"))
        row.indication_class = item.get("indication_class")
        row.details = {
            "indications": item.get("indications") or [],
            "mechanisms": item.get("mechanisms") or [],
            "approval_status": item.get("approval_status"),
            "phase_label": item.get("phase_label"),
        }
        row.fetched_at = utcnow()
        row.updated_at = utcnow()
        db.flush()
        seen_moa: set[str] = set()
        for mech in item.get("mechanisms") or []:
            moa = str(mech.get("mechanism_of_action") or "Not specified")
            if moa in seen_moa:
                # GeneDrug keys on (gene, drug, mechanism_of_action): keep the first mechanism per MOA.
                continue
            seen_moa.add(moa)
            db.merge(
                GeneDrug(
                    gene_id=gene.ensembl_id,
                    drug_chembl_id=chembl_id,
                    mechanism_of_action=moa[:255],
                    gene_symbol=gene.symbol,
                    action_type=mech.get("action_type"),
                    target_chembl_id=mech.get("target_chembl_id") or target.get("chembl_id"),
                    target_name=mech.get("target_name") or target.get("pref_name"),
                    direct_interaction=mech.get("direct_interaction"),
                    disease_efficacy=mech.get("disease_efficacy"),
                    mechanism_refs=mech.get("mechanism_refs") or [],
                    indications=(item.get("indications") or [])[:12],
                    updated_at=utcnow(),
                )
            )
    db.commit()


def _decorate_drug(item: dict[str, Any], target: dict[str, Any] | None) -> dict[str, Any]:
    entry = dict(item)
    entry["href"] = f"/therapeutics/{item.get('chembl_id')}"
    mechanisms = []
    for mech in item.get("mechanisms") or []:
        m = dict(mech)
        m["target_chembl_id"] = m.get("target_chembl_id") or (target or {}).get("chembl_id")
        m["target_name"] = m.get("target_name") or (target or {}).get("pref_name")
        mechanisms.append(m)
    entry["mechanisms"] = mechanisms
    return entry


async def get_gene_therapeutics(db: Session, identifier: str, *, refresh: bool = False) -> dict[str, Any]:
    settings = get_settings()
    gene, gene_meta = await ensure_gene(db, identifier)
    warnings: list[str] = list(gene_meta.get("warnings") or [])
    provenance_list: list[dict[str, Any]] = []
    gene_info = {"id": gene.ensembl_id, "symbol": gene.symbol, "name": gene.name, "href": f"/genes/{gene.ensembl_id}"}

    if not gene.uniprot_id:
        return {
            "gene": gene_info,
            "target": None,
            "drugs": [],
            "count": 0,
            "approved_count": 0,
            "investigational_count": 0,
            "source_status": "unavailable",
            "provenance": [],
            "warnings": warnings,
            "cache": {"hit": False},
            "notes": GENE_THERAPEUTIC_NOTES + ["No UniProtKB accession is available for this gene, so ChEMBL targets cannot be resolved."],
        }

    accession = gene.uniprot_id
    cache_key = f"chembl:protein:{accession}"
    source_url = f"https://www.ebi.ac.uk/chembl/api/data/target.json?target_components__accession={accession}"
    payload: dict[str, Any] | None = None
    cache_hit = False
    retrieved = None

    if not refresh:
        cached = cache_get(db, cache_key)
        if cached is not None and isinstance(cached[0], dict):
            payload = cached[0]
            cache_hit = True
            retrieved = cached[1]
            provenance_list.append(provenance("ChEMBL (mechanisms, molecules, indications)", cached[2] or source_url, iso(cached[1])))

    if payload is None:
        try:
            payload = await chembl.drugs_for_protein(accession)
            retrieved = cache_set(db, cache_key, payload, settings.ttl_therapeutics, "ChEMBL", source_url)
            provenance_list.append(provenance("ChEMBL (mechanisms, molecules, indications)", source_url, iso(retrieved)))
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"ChEMBL is currently unavailable ({message}).")
            db_drugs = _serialize_from_db(db, gene)
            if db_drugs:
                provenance_list.append(provenance("GenomeAtlas local cache (previously retrieved ChEMBL data)", source_url, iso(max((d.updated_at for d in db.query(GeneDrug).filter(GeneDrug.gene_id == gene.ensembl_id).all()), default=None))))
            approved = sum(1 for d in db_drugs if d.get("approval_status") == "approved")
            return {
                "gene": gene_info,
                "target": {"chembl_id": db_drugs[0]["mechanisms"][0].get("target_chembl_id"), "pref_name": db_drugs[0]["mechanisms"][0].get("target_name")} if db_drugs and db_drugs[0]["mechanisms"] else None,
                "drugs": db_drugs,
                "count": len(db_drugs),
                "approved_count": approved,
                "investigational_count": len(db_drugs) - approved,
                "source_status": "degraded" if db_drugs else "unavailable",
                "provenance": provenance_list,
                "warnings": warnings + ([] if db_drugs else ["No locally cached ChEMBL records are available for this target yet."]),
                "cache": {"hit": bool(db_drugs)},
                "notes": GENE_THERAPEUTIC_NOTES,
            }

    warnings.extend(payload.get("warnings") or [])
    _sync_db(db, gene, payload)
    target = payload.get("target")
    drugs = [_decorate_drug(d, target) for d in (payload.get("drugs") or [])]
    approved = sum(1 for d in drugs if d.get("approval_status") == "approved")
    source_status = "ok" if not payload.get("warnings") else "degraded"

    return {
        "gene": gene_info,
        "target": target,
        "drugs": drugs,
        "count": len(drugs),
        "approved_count": approved,
        "investigational_count": len(drugs) - approved,
        "source_status": source_status,
        "provenance": provenance_list,
        "warnings": warnings,
        "cache": {"hit": cache_hit},
        "notes": GENE_THERAPEUTIC_NOTES,
    }


def get_therapeutic_detail(db: Session, chembl_id: str) -> dict[str, Any]:
    cid = (chembl_id or "").strip().upper()
    row = db.get(Drug, cid)
    if row is None:
        raise NotFoundError(
            f"Therapeutic '{chembl_id}' is not in the local knowledge base yet. Open a gene page with drug annotations to populate it.",
            entity="therapeutic",
            identifier=chembl_id,
        )
    links = db.query(GeneDrug).filter(GeneDrug.drug_chembl_id == cid).all()
    targets: list[dict[str, Any]] = []
    for link in links:
        gene = db.get(Gene, link.gene_id)
        targets.append(
            {
                "gene_id": link.gene_id,
                "symbol": gene.symbol if gene else link.gene_symbol,
                "gene_href": f"/genes/{link.gene_id}",
                "mechanism_of_action": link.mechanism_of_action,
                "action_type": link.action_type,
                "target_chembl_id": link.target_chembl_id,
                "target_name": link.target_name,
                "direct_interaction": link.direct_interaction,
                "disease_efficacy": link.disease_efficacy,
                "mechanism_refs": link.mechanism_refs or [],
            }
        )
    targets.sort(key=lambda t: (t["symbol"] or "").lower())
    details = row.details or {}
    status, phase_text = chembl.phase_label(row.max_phase)
    return {
        "chembl_id": row.chembl_id,
        "name": row.name,
        "max_phase": row.max_phase,
        "approval_status": status,
        "phase_label": phase_text,
        "molecule_type": row.molecule_type,
        "first_approval": row.first_approval,
        "withdrawn_flag": bool(row.withdrawn_flag),
        "indication_class": row.indication_class,
        "indications": details.get("indications") or [],
        "targets": targets,
        "target_count": len(targets),
        "chembl_url": f"https://www.ebi.ac.uk/chembl/explore/compound/{row.chembl_id}",
        "provenance": [provenance("ChEMBL (molecule, mechanism, indications)", f"https://www.ebi.ac.uk/chembl/api/data/molecule/{row.chembl_id}.json", iso(row.fetched_at))],
        "warnings": [],
        "notes": [
            "Approval status and highest clinical phase are molecule-level ChEMBL annotations across all indications; they are not specific to any gene or genotype.",
            "Investigational agents are experimental and are not established therapy.",
        ],
    }


def list_therapeutics(db: Session, *, q: str | None = None, limit: int = 30, offset: int = 0) -> dict[str, Any]:
    limit = max(1, min(limit, 100))
    offset = max(0, offset)
    query = db.query(Drug)
    if q:
        query = query.filter(Drug.name.ilike(f"%{ilike_escape(q)}%", escape="\\"))
    total = query.count()
    rows = query.order_by(func.lower(Drug.name).asc()).offset(offset).limit(limit).all()
    link_rows = db.query(GeneDrug.drug_chembl_id, GeneDrug.gene_id, GeneDrug.gene_symbol).all()
    by_drug: dict[str, dict[str, str]] = {}
    for drug_id, gene_id, symbol in link_rows:
        by_drug.setdefault(drug_id, {})[gene_id] = symbol
    items = []
    for r in rows:
        genes = by_drug.get(r.chembl_id, {})
        status, phase_text = chembl.phase_label(r.max_phase)
        items.append(
            {
                "chembl_id": r.chembl_id,
                "name": r.name,
                "max_phase": r.max_phase,
                "approval_status": status,
                "phase_label": phase_text,
                "molecule_type": r.molecule_type,
                "genes": [{"id": gid, "symbol": sym, "href": f"/genes/{gid}"} for gid, sym in sorted(genes.items(), key=lambda kv: (kv[1] or "").lower())],
                "gene_count": len(genes),
                "href": f"/therapeutics/{r.chembl_id}",
            }
        )
    items.sort(key=lambda i: (-i["gene_count"], (i["name"] or "").lower()))
    return {"total": total, "limit": limit, "offset": offset, "items": items}
