"""UCSC Genome Browser API client — hg38 cytobands and RefSeq Select gene models."""

from __future__ import annotations

from typing import Any

from .http import SourceClient

BASE_URL = "https://api.genome.ucsc.edu"
SOURCE = "UCSC Genome Browser (hg38)"

_client: SourceClient | None = None


def _get_client() -> SourceClient:
    global _client
    if _client is None:
        _client = SourceClient(SOURCE, BASE_URL, min_interval=0.15, timeout=60.0)
    return _client


async def fetch_cytobands() -> dict[str, list[dict[str, Any]]]:
    data = await _get_client().get("/getData/track", params={"genome": "hg38", "track": "cytoBand"})
    if not isinstance(data, dict):
        raise ValueError("Unexpected UCSC cytoBand response")
    # The API nests the track rows under the track name: {"cytoBand": {"chr1": [...], ...}}
    payload = data.get("cytoBand") if isinstance(data.get("cytoBand"), dict) else data
    result: dict[str, list[dict[str, Any]]] = {}
    for key, value in payload.items():
        if key.startswith("chr") and isinstance(value, list):
            bands = []
            for item in value:
                if not isinstance(item, dict):
                    continue
                bands.append(
                    {
                        "name": item.get("name"),
                        "start": int(item.get("chromStart", 0)),
                        "end": int(item.get("chromEnd", 0)),
                        "stain": item.get("gieStain") or "gneg",
                    }
                )
            bands.sort(key=lambda b: b["start"])
            result[key.replace("chr", "", 1)] = bands
    return result


async def fetch_refseq_select_genes(ucsc_chrom: str, length: int) -> list[dict[str, Any]]:
    """Return RefSeq Select gene models for one chromosome (0-based UCSC coordinates converted to 1-based).

    ``ucsc_chrom`` uses UCSC naming, e.g. ``chr17`` or ``chrM``.
    """
    data = await _get_client().get(
        "/getData/track",
        params={"genome": "hg38", "track": "ncbiRefSeqSelect", "chrom": ucsc_chrom, "start": 0, "end": length},
        timeout=90.0,
    )
    if not isinstance(data, dict):
        raise ValueError("Unexpected UCSC ncbiRefSeqSelect response")
    rows = data.get("ncbiRefSeqSelect") or []
    genes: list[dict[str, Any]] = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        symbol = row.get("name2")
        if not symbol:
            continue
        tx_start = row.get("txStart")
        tx_end = row.get("txEnd")
        if tx_start is None or tx_end is None:
            continue
        cds_start = row.get("cdsStart")
        cds_end = row.get("cdsEnd")
        genes.append(
            {
                "symbol": symbol,
                "refseq": row.get("name") or "",
                "start": int(tx_start) + 1,  # UCSC is 0-based start, half-open end
                "end": int(tx_end),
                "strand": 1 if row.get("strand") == "+" else -1,
                "cds_start": (int(cds_start) + 1) if cds_start not in (None, "") else None,
                "cds_end": int(cds_end) if cds_end not in (None, "") else None,
                "exon_count": int(row.get("exonCount")) if row.get("exonCount") not in (None, "") else None,
            }
        )
    genes.sort(key=lambda g: (g["start"], g["symbol"]))
    return genes
