"""Knowledge graph builder for the Cytoscape.js visualization.

Nodes: gene (centre), chromosome, ClinVar variants, diseases, Reactome pathways, ChEMBL drugs.
Every node carries an ``href`` so the frontend can navigate bidirectionally to entity pages.
Edges carry the relation label and evidence context.
"""

from __future__ import annotations

from typing import Any

from sqlalchemy.orm import Session

from .diseases import EV_UNIPROT, get_gene_diseases
from .genes import ensure_gene
from .pathways import get_gene_pathways
from .therapeutics import get_gene_therapeutics
from .variants import get_gene_variants


def _truncate(text: str | None, limit: int = 34) -> str:
    if not text:
        return ""
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _variant_label(v: dict[str, Any]) -> str:
    candidates = [v.get("protein_change"), v.get("cdna_change"), v.get("accession"), v.get("title")]
    for cand in candidates:
        if cand:
            first = str(cand).split(",")[0].strip()
            if first:
                return _truncate(first, 22)
    return f"ClinVar {v.get('uid')}"


def _dedupe(items: list[str]) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for item in items:
        if item and item not in seen:
            seen.add(item)
            out.append(item)
    return out


async def get_gene_graph(db: Session, identifier: str, *, refresh: bool = False) -> dict[str, Any]:
    gene, gene_meta = await ensure_gene(db, identifier)
    warnings: list[str] = list(gene_meta.get("warnings") or [])
    provenance_list: list[dict[str, Any]] = []

    center = f"gene:{gene.ensembl_id}"
    nodes: dict[str, dict[str, Any]] = {
        center: {
            "id": center,
            "type": "gene",
            "label": gene.symbol,
            "sublabel": _truncate(gene.name, 38),
            "href": f"/genes/{gene.ensembl_id}",
            "center": True,
        }
    }
    edges: list[dict[str, Any]] = []

    def add_edge(source: str, target: str, label: str, kind: str, **extra: Any) -> None:
        edges.append({"id": f"{source}=>{target}:{kind}", "source": source, "target": target, "label": label, "kind": kind, **extra})

    # Chromosome
    if gene.chromosome:
        chr_id = f"chromosome:{gene.chromosome}"
        nodes[chr_id] = {
            "id": chr_id,
            "type": "chromosome",
            "label": f"chr{gene.chromosome}",
            "sublabel": gene.map_location or "Chromosome",
            "href": f"/chromosomes/{gene.chromosome.lower()}",
        }
        add_edge(center, chr_id, "located on", "location")

    # Variants (P/LP)
    variant_count = 0
    try:
        vres = await get_gene_variants(db, gene.ensembl_id, classification="pathogenic", limit=6, refresh=refresh)
        for v in vres.get("variants") or []:
            if variant_count >= 6:
                break
            vid = f"variant:{v['uid']}"
            nodes[vid] = {
                "id": vid,
                "type": "variant",
                "label": _variant_label(v),
                "sublabel": v.get("classification") or "ClinVar",
                "href": v["href"],
                "meta": {"classification_group": v.get("classification_group"), "review_stars": v.get("review_stars")},
            }
            add_edge(center, vid, "has P/LP variant", "variant", evidence="ClinVar variant-level classification")
            variant_count += 1
        warnings.extend(vres.get("warnings") or [])
        provenance_list.extend(vres.get("provenance") or [])
    except Exception as exc:  # noqa: BLE001 - graph should degrade gracefully
        warnings.append(f"Variants could not be added to the graph: {exc}")

    # Diseases
    disease_count = 0
    try:
        dres = await get_gene_diseases(db, gene.ensembl_id, refresh=refresh)
        for assoc in dres.get("associations") or []:
            if disease_count >= 10:
                break
            did = f"disease:{assoc['disease_id']}"
            if did not in nodes:
                nodes[did] = {
                    "id": did,
                    "type": "disease",
                    "label": _truncate(assoc["name"], 32),
                    "sublabel": "UniProt curated association" if assoc["evidence_type"] == EV_UNIPROT else "Ensembl phenotype annotation",
                    "href": assoc["href"],
                    "meta": {"evidence_level": assoc["evidence_level"], "evidence_type": assoc["evidence_type"], "sources": assoc["sources"]},
                }
                add_edge(
                    center,
                    did,
                    "UniProt curated association" if assoc["evidence_type"] == EV_UNIPROT else "Ensembl phenotype annotation",
                    "disease",
                    evidence=assoc["evidence_level"],
                )
                disease_count += 1
        warnings.extend(dres.get("warnings") or [])
        provenance_list.extend(dres.get("provenance") or [])
    except Exception as exc:  # noqa: BLE001
        warnings.append(f"Disease associations could not be added to the graph: {exc}")

    # Pathways
    pathway_count = 0
    try:
        pres = await get_gene_pathways(db, gene.ensembl_id, refresh=refresh)
        for pw in pres.get("pathways") or []:
            if pathway_count >= 8:
                break
            pid = f"pathway:{pw['st_id']}"
            nodes[pid] = {
                "id": pid,
                "type": "pathway",
                "label": _truncate(pw["name"], 34),
                "sublabel": "Reactome · disease pathway" if pw.get("is_in_disease") else "Reactome pathway",
                "href": pw["href"],
                "meta": {"is_in_disease": pw.get("is_in_disease")},
            }
            add_edge(center, pid, "participates in", "pathway", evidence="Reactome curation")
            pathway_count += 1
        warnings.extend(pres.get("warnings") or [])
        provenance_list.extend(pres.get("provenance") or [])
    except Exception as exc:  # noqa: BLE001
        warnings.append(f"Pathways could not be added to the graph: {exc}")

    # Therapeutics
    drug_count = 0
    try:
        tres = await get_gene_therapeutics(db, gene.ensembl_id, refresh=refresh)
        for drug in tres.get("drugs") or []:
            if drug_count >= 8:
                break
            drid = f"drug:{drug['chembl_id']}"
            nodes[drid] = {
                "id": drid,
                "type": "drug",
                "label": _truncate(drug.get("name") or drug["chembl_id"], 26),
                "sublabel": "Approved" if drug.get("approval_status") == "approved" else "Investigational",
                "href": drug.get("href") or f"/therapeutics/{drug['chembl_id']}",
                "meta": {"approval_status": drug.get("approval_status"), "max_phase": drug.get("max_phase")},
            }
            mechanism = _truncate(drug.get("mechanism_of_action") or "targets", 26)
            add_edge(drid, center, mechanism, "drug", evidence="ChEMBL mechanism")
            drug_count += 1
        warnings.extend(tres.get("warnings") or [])
        provenance_list.extend(tres.get("provenance") or [])
    except Exception as exc:  # noqa: BLE001
        warnings.append(f"Therapeutic annotations could not be added to the graph: {exc}")

    return {
        "gene": {"id": gene.ensembl_id, "symbol": gene.symbol, "name": gene.name, "href": f"/genes/{gene.ensembl_id}"},
        "nodes": list(nodes.values()),
        "edges": edges,
        "counts": {"nodes": len(nodes), "edges": len(edges), "variants": variant_count, "diseases": disease_count, "pathways": pathway_count, "drugs": drug_count},
        "warnings": _dedupe(warnings),
        "provenance": provenance_list,
        "notes": [
            "Edges summarise evidence from different sources and evidence levels; see the entity pages for provenance and caveats.",
            "Variant nodes show ClinVar pathogenic/likely pathogenic records (variant-level evidence) and are distinct from gene-disease associations.",
        ],
    }
