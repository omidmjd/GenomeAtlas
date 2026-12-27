"""MyGene.info v3 client — gene annotations (NCBI Gene, Ensembl, UniProt, GO, HGNC cross-refs)."""

from __future__ import annotations

import re
from typing import Any

from .http import SourceClient

BASE_URL = "https://mygene.info/v3"
SOURCE = "MyGene.info"

FIELDS = ",".join(
    [
        "symbol",
        "name",
        "entrezgene",
        "ensembl",
        "genomic_pos",
        "map_location",
        "summary",
        "alias",
        "uniprot",
        "refseq",
        "HGNC",
        "MIM",
        "type_of_gene",
    ]
)

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        _client = SourceClient(SOURCE, BASE_URL, min_interval=0.05)
    return _client


def _escape_term(value: str) -> str:
    # Escape Lucene special characters inside quoted phrases
    return re.sub(r'([+\-!(){}[\]^"~*?:\\/]|&&|\|\|)', r"\\\1", value)


async def query(params: dict[str, Any]) -> dict[str, Any]:
    data = await _get_client().get("/query", params=params)
    if not isinstance(data, dict):
        raise ValueError("Unexpected MyGene response")
    return data


async def search_genes(q: str, limit: int = 8) -> list[dict[str, Any]]:
    """Free-text gene search restricted to human genes."""
    q = q.strip()
    if not q:
        return []
    data = await query(
        {
            "q": q,
            "species": "human",
            "size": limit,
            "fields": "symbol,name,entrezgene,ensembl.gene,genomic_pos,map_location,type_of_gene",
        }
    )
    hits = data.get("hits") or []
    results: list[dict[str, Any]] = []
    for hit in hits:
        ensembl_id = _first_ensembl_id(hit)
        if not ensembl_id:
            continue  # cannot navigate to a gene page without an Ensembl gene id
        pos = _first_genomic_pos(hit)
        results.append(
            {
                "symbol": hit.get("symbol"),
                "name": hit.get("name"),
                "ensembl_id": ensembl_id,
                "entrez_id": str(hit.get("entrezgene")) if hit.get("entrezgene") is not None else None,
                "chromosome": pos.get("chr") if pos else None,
                "location": hit.get("map_location"),
                "biotype": hit.get("type_of_gene"),
            }
        )
    return results


def _first_ensembl_id(hit: dict[str, Any]) -> str | None:
    ensembl = hit.get("ensembl")
    if isinstance(ensembl, list):
        for item in ensembl:
            if isinstance(item, dict) and item.get("gene"):
                return item["gene"]
    elif isinstance(ensembl, dict) and ensembl.get("gene"):
        gene = ensembl["gene"]
        return gene[0] if isinstance(gene, list) else gene
    return None


def _first_genomic_pos(hit: dict[str, Any]) -> dict[str, Any] | None:
    pos = hit.get("genomic_pos")
    if isinstance(pos, list):
        for item in pos:
            if isinstance(item, dict) and item.get("chr"):
                return item
        return None
    return pos if isinstance(pos, dict) else None


async def resolve_gene(identifier: str) -> tuple[dict[str, Any] | None, str | None]:
    """Resolve an Ensembl gene id, Entrez id, symbol or free-text term to a MyGene hit.

    Returns ``(hit, method)`` where method describes how the hit was matched.
    """
    ident = identifier.strip()
    if not ident:
        return None, None

    queries: list[tuple[str, str]] = []
    if re.fullmatch(r"ENSG\d{11}(\.\d+)?", ident, flags=re.IGNORECASE):
        queries.append((f'ensembl.gene:"{ident.split(".")[0].upper()}"', "ensembl_id"))
    elif ident.isdigit():
        queries.append((f"entrezgene:{ident}", "entrez_id"))
    else:
        queries.append((f'symbol:"{_escape_term(ident)}"', "symbol"))

    for q, method in queries:
        data = await query({"q": q, "species": "human", "size": 3, "fields": FIELDS})
        hits = [h for h in (data.get("hits") or []) if _first_ensembl_id(h)]
        if hits:
            return hits[0], method

    # Fallback: free-text / alias search (e.g. "p53" -> TP53)
    data = await query({"q": ident, "species": "human", "size": 5, "fields": FIELDS})
    hits = [h for h in (data.get("hits") or []) if _first_ensembl_id(h)]
    if not hits:
        return None, None
    upper = ident.upper()
    for hit in hits:
        if (hit.get("symbol") or "").upper() == upper:
            return hit, "symbol"
    return hits[0], "search"
