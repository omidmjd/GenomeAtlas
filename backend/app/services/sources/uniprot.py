"""UniProtKB REST client — protein function, disease annotations, natural variants."""

from __future__ import annotations

from typing import Any

from .http import SourceClient

BASE_URL = "https://rest.uniprot.org/uniprotkb"
SOURCE = "UniProtKB"

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        _client = SourceClient(SOURCE, BASE_URL, min_interval=0.1)
    return _client


async def fetch_entry(accession: str) -> dict[str, Any]:
    data = await _get_client().get(f"/{accession}.json", timeout=40.0)
    if not isinstance(data, dict):
        raise ValueError("Unexpected UniProt response")
    return data


def _texts(values: list[Any] | None) -> str | None:
    if not values:
        return None
    parts: list[str] = []
    for item in values:
        if isinstance(item, dict):
            value = item.get("value")
            if value:
                parts.append(str(value))
        elif isinstance(item, str) and item:
            parts.append(item)
    return " ".join(parts) if parts else None


def parse_entry(data: dict[str, Any]) -> dict[str, Any]:
    """Extract the subset of UniProt knowledge used by the platform."""
    comments = data.get("comments") or []
    function = None
    subcellular: list[str] = []
    diseases: list[dict[str, Any]] = []
    pathway = None
    subunits = None

    for comment in comments:
        if not isinstance(comment, dict):
            continue
        ctype = comment.get("commentType")
        if ctype == "FUNCTION":
            function = _texts(comment.get("texts")) or function
        elif ctype == "PATHWAY":
            pathway = _texts(comment.get("texts")) or pathway
        elif ctype == "SUBUNIT":
            subunits = _texts(comment.get("texts")) or subunits
        elif ctype == "SUBCELLULAR LOCATION":
            for loc in comment.get("subcellularLocations") or []:
                loc_obj = loc.get("location") if isinstance(loc, dict) else None
                value = loc_obj.get("value") if isinstance(loc_obj, dict) else None
                if value and value not in subcellular:
                    subcellular.append(value)
        elif ctype == "DISEASE":
            disease = comment.get("disease") or {}
            name = disease.get("diseaseId")
            if name:
                diseases.append(
                    {
                        "name": name,
                        "accession": disease.get("diseaseAccession"),
                        "acronym": disease.get("acronym"),
                        "description": disease.get("description"),
                    }
                )

    protein_name = None
    desc = data.get("proteinDescription") or {}
    rec = (desc.get("recommendedName") or {}).get("fullName") or {}
    protein_name = rec.get("value") if isinstance(rec, dict) else None

    gene_name = None
    genes = data.get("genes") or []
    if genes and isinstance(genes[0], dict):
        gn = genes[0].get("geneName") or {}
        gene_name = gn.get("value") if isinstance(gn, dict) else None

    features = data.get("features") or []
    natural_variants = [f for f in features if isinstance(f, dict) and f.get("type") == "Natural variant"]
    domains = [
        {
            "type": f.get("type"),
            "description": f.get("description"),
            "start": (f.get("location") or {}).get("start", {}).get("value"),
            "end": (f.get("location") or {}).get("end", {}).get("value"),
        }
        for f in features
        if isinstance(f, dict) and f.get("type") in ("Domain", "Zinc finger", "Repeat", "Region")
    ]

    seq = data.get("sequence") or {}
    return {
        "accession": data.get("primaryAccession"),
        "entry_name": data.get("uniProtkbId"),
        "protein_name": protein_name,
        "gene_name": gene_name,
        "sequence_length": seq.get("length") if isinstance(seq, dict) else None,
        "mass_da": seq.get("molWeight") if isinstance(seq, dict) else None,
        "function": function,
        "pathway": pathway,
        "subunit": subunits,
        "subcellular_locations": subcellular[:8],
        "diseases": diseases,
        "natural_variant_count": len(natural_variants),
        "domains": domains[:8],
        "annotation_score": data.get("annotationScore"),
    }
