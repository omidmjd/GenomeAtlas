"""Ensembl REST client — gene models, transcripts/exons, assembly info, phenotype annotations."""

from __future__ import annotations

from typing import Any

from .http import SourceClient

BASE_URL = "https://rest.ensembl.org"
SOURCE = "Ensembl REST"

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        # Ensembl allows ~15 requests/second; stay comfortably below.
        _client = SourceClient(SOURCE, BASE_URL, min_interval=0.08, headers={"Accept": "application/json"})
    return _client


async def lookup_gene(ensembl_id: str, *, expand: bool = True) -> dict[str, Any]:
    params = {"expand": "1"} if expand else None
    data = await _get_client().get(f"/lookup/id/{ensembl_id}", params=params, timeout=40.0)
    if not isinstance(data, dict):
        raise ValueError("Unexpected Ensembl lookup response")
    return data


async def phenotypes(ensembl_id: str) -> list[dict[str, Any]]:
    """Gene phenotype annotations imported by Ensembl from ClinVar, Orphanet, OMIM, GWAS etc."""
    data = await _get_client().get(f"/phenotype/gene/human/{ensembl_id}", timeout=45.0)
    return data if isinstance(data, list) else []


async def assembly_info() -> dict[str, Any]:
    data = await _get_client().get("/info/assembly/homo_sapiens", timeout=60.0)
    if not isinstance(data, dict):
        raise ValueError("Unexpected Ensembl assembly response")
    return data


async def sequence_region_info(region: str) -> dict[str, Any]:
    """Band/karyotype information for one chromosome, e.g. ``17``."""
    data = await _get_client().get(f"/info/assembly/homo_sapiens/{region}", timeout=40.0)
    if not isinstance(data, dict):
        raise ValueError("Unexpected Ensembl region response")
    return data
