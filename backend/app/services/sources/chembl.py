"""ChEMBL REST client — drug mechanisms of action, molecules and indications for a protein target."""

from __future__ import annotations

import asyncio
from typing import Any

from .http import SourceClient, SourceError

BASE_URL = "https://www.ebi.ac.uk/chembl/api/data"
SOURCE = "ChEMBL"

MOL_BATCH_SIZE = 10
IND_BATCH_SIZE = 15
CONCURRENCY = 2

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        # ChEMBL is frequently slow and intermittently 504s; allow retries with
        # a longer backoff but keep the overall request budget modest.
        _client = SourceClient(SOURCE, BASE_URL, min_interval=0.2, timeout=60.0, max_retries=3, backoff_base=2.5)
    return _client


def phase_label(max_phase: str | float | None) -> tuple[str, str]:
    """Return ``(approval_status, phase_label)`` from a ChEMBL max_phase value."""
    try:
        phase = float(max_phase) if max_phase is not None else None
    except (TypeError, ValueError):
        phase = None
    if phase is None:
        return "unknown", "Phase not recorded"
    if phase >= 4:
        return "approved", "Approved (ChEMBL max phase 4)"
    if phase >= 3:
        return "investigational", "Investigational — Phase III (max phase)"
    if phase >= 2:
        return "investigational", "Investigational — Phase II (max phase)"
    if phase >= 1:
        return "investigational", "Investigational — Phase I (max phase)"
    if phase > 0:
        return "investigational", f"Investigational — early phase (max phase {max_phase})"
    return "investigational", f"Investigational / preclinical (max phase {max_phase})"


async def _get(path: str, params: dict[str, Any] | None = None, timeout: float | None = None) -> dict[str, Any]:
    data = await _get_client().get(path, params=params, timeout=timeout)
    if not isinstance(data, dict):
        raise ValueError("Unexpected ChEMBL response")
    return data


async def _run_limited(fn, args: list, limit: int = CONCURRENCY):
    """Run ``fn(arg)`` coroutine factory over ``args`` with a concurrency limit.

    Failures of individual tasks are swallowed (the task returns None) so that a
    single flaky ChEMBL endpoint does not abort the whole batch.
    """
    sem = asyncio.Semaphore(limit)

    async def wrap(arg):
        async with sem:
            try:
                return await fn(arg)
            except Exception:
                return None

    return await asyncio.gather(*(wrap(arg) for arg in args))


def _chunks(items: list, size: int) -> list[list]:
    return [items[i : i + size] for i in range(0, len(items), size)]


async def _fetch_molecules(mol_ids: list[str]) -> tuple[list[dict[str, Any]], list[str]]:
    resp = await _get(
        "/molecule.json",
        {"molecule_chembl_id__in": ",".join(mol_ids), "limit": len(mol_ids)},
        timeout=45.0,
    )
    out: dict[str, dict[str, Any]] = {}
    for mol in resp.get("molecules") or []:
        if isinstance(mol, dict) and mol.get("molecule_chembl_id"):
            out[str(mol["molecule_chembl_id"])] = mol
    return list(out.values()), list(out.keys())


async def _fetch_indications(mol_ids: list[str]) -> tuple[dict[str, list[dict[str, Any]]], list[str]]:
    resp = await _get(
        "/drug_indication.json",
        {"molecule_chembl_id__in": ",".join(mol_ids), "limit": 100},
        timeout=45.0,
    )
    out: dict[str, list[dict[str, Any]]] = {}
    for ind in resp.get("drug_indications") or []:
        if not isinstance(ind, dict):
            continue
        mol_id = ind.get("molecule_chembl_id")
        if not mol_id:
            continue
        out.setdefault(str(mol_id), []).append(
            {
                "name": ind.get("mesh_heading") or ind.get("efo_term") or ind.get("efo_id"),
                "mesh_id": ind.get("mesh_id"),
                "efo_id": ind.get("efo_id"),
                "phase": ind.get("phase"),
                "max_phase_for_ind": ind.get("max_phase_for_ind"),
            }
        )
    return out, list(out.keys())


async def drugs_for_protein(accession: str) -> dict[str, Any]:
    """Collect ChEMBL drug mechanisms for a UniProt accession.

    Molecule and indication lookups are best-effort and may partially fail; the
    resulting warnings are reported through the response.
    """
    warnings: list[str] = []
    target_resp = await _get(
        "/target.json",
        {"target_components__accession": accession, "limit": 10},
        timeout=60.0,
    )
    targets = target_resp.get("targets") or []
    if not targets:
        return {"target": None, "drugs": [], "warnings": warnings}

    # Prefer a single-protein target when several entries share the accession.
    target = next((t for t in targets if "SINGLE PROTEIN" in str(t.get("target_type", "")).upper()), targets[0])
    target_id = target.get("target_chembl_id")
    target_info = {
        "chembl_id": target_id,
        "pref_name": target.get("pref_name"),
        "target_type": target.get("target_type"),
        "organism": target.get("organism"),
        "url": f"https://www.ebi.ac.uk/chembl/target_report_card/{target_id}/",
    }

    mechanisms_resp = await _get(
        "/mechanism.json",
        {"target_chembl_id": target_id, "limit": 100},
        timeout=60.0,
    )
    mechanisms = [m for m in (mechanisms_resp.get("mechanisms") or []) if isinstance(m, dict)]
    if not mechanisms:
        return {"target": target_info, "drugs": [], "warnings": warnings}

    by_molecule: dict[str, list[dict[str, Any]]] = {}
    for mech in mechanisms:
        mol_id = mech.get("molecule_chembl_id")
        if mol_id:
            by_molecule.setdefault(str(mol_id), []).append(mech)
    mol_ids = sorted(by_molecule.keys())

    # Molecule details and indications are independent; fetch in batches with
    # limited concurrency so a single slow ChEMBL endpoint does not stall all.
    mol_batches = _chunks(mol_ids, MOL_BATCH_SIZE)
    ind_batches = _chunks(mol_ids, IND_BATCH_SIZE)

    async def fetch_mol_batch(batch: list[str]):
        return await _fetch_molecules(batch)

    async def fetch_ind_batch(batch: list[str]):
        return await _fetch_indications(batch)

    mol_results = await _run_limited(fetch_mol_batch, mol_batches)
    ind_results = await _run_limited(fetch_ind_batch, ind_batches)

    molecules: dict[str, dict[str, Any]] = {}
    for res in mol_results:
        if res is not None:
            for mol in res[0]:
                molecules[str(mol["molecule_chembl_id"])] = mol

    indications: dict[str, list[dict[str, Any]]] = {}
    for res in ind_results:
        if res is not None:
            for mol_id, inds in res[0].items():
                indications.setdefault(mol_id, []).extend(inds)

    drugs: list[dict[str, Any]] = []
    for mol_id in mol_ids:
        mechs = by_molecule[mol_id]
        # Multiple ChEMBL mechanism records can share the same mechanism_of_action
        # text; dedupe to keep one entry per MOA (mirrors the gene_drug storage key).
        seen_moa: set[str] = set()
        unique_mechs: list[dict[str, Any]] = []
        for m in mechs:
            moa = str(m.get("mechanism_of_action") or "Not specified")
            if moa in seen_moa:
                continue
            seen_moa.add(moa)
            unique_mechs.append(m)
        mechs = unique_mechs
        mol = molecules.get(mol_id)
        max_phase = (mol or {}).get("max_phase")
        if max_phase is None:
            # Fall back to the mechanism record's max_phase (mechanism records
            # carry a max_phase field) so phase information is never lost.
            for m in mechs:
                if m.get("max_phase") is not None:
                    max_phase = m["max_phase"]
                    break
        status, phase_text = phase_label(max_phase)
        drugs.append(
            {
                "chembl_id": mol_id,
                "name": (mol or {}).get("pref_name") or mol_id,
                "max_phase": str(max_phase) if max_phase is not None else None,
                "approval_status": status,
                "phase_label": phase_text,
                "molecule_type": (mol or {}).get("molecule_type") if mol else None,
                "first_approval": (mol or {}).get("first_approval") if mol else None,
                "withdrawn_flag": bool((mol or {}).get("withdrawn_flag")) if mol else False,
                "indication_class": (mol or {}).get("indication_class") if mol else None,
                "mechanisms": [
                    {
                        "mechanism_of_action": m.get("mechanism_of_action"),
                        "action_type": m.get("action_type"),
                        "direct_interaction": bool(m.get("direct_interaction")) if m.get("direct_interaction") is not None else None,
                        "disease_efficacy": bool(m.get("disease_efficacy")) if m.get("disease_efficacy") is not None else None,
                        "molecular_mechanism": bool(m.get("molecular_mechanism")) if m.get("molecular_mechanism") is not None else None,
                        "mechanism_refs": [r.get("ref_id") for r in (m.get("mechanism_refs") or []) if isinstance(r, dict) and r.get("ref_id")],
                    }
                    for m in mechs
                ],
                "mechanism_of_action": mechs[0].get("mechanism_of_action") if mechs else None,
                "action_type": mechs[0].get("action_type") if mechs else None,
                "indications": (indications.get(mol_id) or [])[:12],
                "molecule_missing": mol is None,
                "url": f"https://www.ebi.ac.uk/chembl/explore/compound/{mol_id}",
            }
        )
    if any(d.get("molecule_missing") for d in drugs):
        warnings.append(
            "ChEMBL molecule detail lookup failed for some compounds (reported using mechanism phase data and ChEMBL IDs)."
        )
    drugs.sort(key=lambda d: (-(float(d["max_phase"]) if d["max_phase"] not in (None, "None") and _is_float(d["max_phase"]) else -1), d["name"].lower()))
    return {"target": target_info, "drugs": drugs, "warnings": warnings}


def _is_float(value: Any) -> bool:
    try:
        float(value)
        return True
    except (TypeError, ValueError):
        return False
