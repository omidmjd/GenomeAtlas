"""Reactome Content Service client — curated human pathway annotations."""

from __future__ import annotations

from typing import Any

from .http import SourceClient

BASE_URL = "https://reactome.org/ContentService"
SOURCE = "Reactome"

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        _client = SourceClient(SOURCE, BASE_URL, min_interval=0.08)
    return _client


async def pathways_for_protein(accession: str) -> list[dict[str, Any]]:
    data = await _get_client().get(f"/data/mapping/UniProt/{accession}/pathways", timeout=40.0)
    return data if isinstance(data, list) else []


async def pathway_detail(st_id: str) -> dict[str, Any]:
    data = await _get_client().get(f"/data/query/{st_id}", timeout=40.0)
    if not isinstance(data, dict):
        raise ValueError("Unexpected Reactome response")
    return data


def parse_pathway_summary(raw: dict[str, Any]) -> dict[str, Any]:
    return {
        "st_id": raw.get("stId"),
        "db_id": raw.get("dbId"),
        "name": raw.get("displayName") or raw.get("name") or raw.get("stId"),
        "species": raw.get("speciesName"),
        "is_in_disease": bool(raw.get("isInDisease")),
        "max_depth": raw.get("maxDepth"),
        "has_diagram": bool(raw.get("hasDiagram")),
        "release_date": raw.get("releaseDate"),
        "last_updated": raw.get("lastUpdatedDate"),
    }


def parse_pathway_detail(raw: dict[str, Any]) -> dict[str, Any]:
    summations: list[str] = []
    for item in raw.get("summation") or []:
        if isinstance(item, dict) and item.get("text"):
            summations.append(str(item["text"]))
    refs = []
    for lit in (raw.get("literatureReference") or [])[:5]:
        if isinstance(lit, dict) and lit.get("title"):
            refs.append({"title": lit.get("title"), "url": lit.get("url"), "journal": lit.get("journal"), "year": lit.get("year")})
    return {
        "summations": summations,
        "literature": refs,
        "doi": raw.get("doi"),
        "species": (raw.get("species") or {}).get("displayName") if isinstance(raw.get("species"), dict) else raw.get("speciesName"),
        "is_in_disease": bool(raw.get("isInDisease")),
        "release_date": raw.get("releaseDate"),
        "last_updated": raw.get("lastUpdatedDate"),
        "name": raw.get("displayName"),
    }
