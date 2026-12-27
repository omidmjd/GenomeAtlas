"""Reference data constants (GRCh38 chromosome definitions).

RefSeq accessions correspond to the GRCh38 assembly (GCF_000001405.38 / .40;
identical chromosome accessions to the current GRCh38.p14 patch release).
"""

from __future__ import annotations

CHROMOSOME_SPECS: list[dict[str, str]] = [
    {"name": "1", "slug": "1", "refseq": "NC_000001.11", "ucsc": "chr1"},
    {"name": "2", "slug": "2", "refseq": "NC_000002.12", "ucsc": "chr2"},
    {"name": "3", "slug": "3", "refseq": "NC_000003.12", "ucsc": "chr3"},
    {"name": "4", "slug": "4", "refseq": "NC_000004.12", "ucsc": "chr4"},
    {"name": "5", "slug": "5", "refseq": "NC_000005.10", "ucsc": "chr5"},
    {"name": "6", "slug": "6", "refseq": "NC_000006.12", "ucsc": "chr6"},
    {"name": "7", "slug": "7", "refseq": "NC_000007.14", "ucsc": "chr7"},
    {"name": "8", "slug": "8", "refseq": "NC_000008.11", "ucsc": "chr8"},
    {"name": "9", "slug": "9", "refseq": "NC_000009.12", "ucsc": "chr9"},
    {"name": "10", "slug": "10", "refseq": "NC_000010.11", "ucsc": "chr10"},
    {"name": "11", "slug": "11", "refseq": "NC_000011.10", "ucsc": "chr11"},
    {"name": "12", "slug": "12", "refseq": "NC_000012.12", "ucsc": "chr12"},
    {"name": "13", "slug": "13", "refseq": "NC_000013.11", "ucsc": "chr13"},
    {"name": "14", "slug": "14", "refseq": "NC_000014.9", "ucsc": "chr14"},
    {"name": "15", "slug": "15", "refseq": "NC_000015.10", "ucsc": "chr15"},
    {"name": "16", "slug": "16", "refseq": "NC_000016.11", "ucsc": "chr16"},
    {"name": "17", "slug": "17", "refseq": "NC_000017.11", "ucsc": "chr17"},
    {"name": "18", "slug": "18", "refseq": "NC_000018.10", "ucsc": "chr18"},
    {"name": "19", "slug": "19", "refseq": "NC_000019.10", "ucsc": "chr19"},
    {"name": "20", "slug": "20", "refseq": "NC_000020.11", "ucsc": "chr20"},
    {"name": "21", "slug": "21", "refseq": "NC_000021.9", "ucsc": "chr21"},
    {"name": "22", "slug": "22", "refseq": "NC_000022.11", "ucsc": "chr22"},
    {"name": "X", "slug": "x", "refseq": "NC_000023.11", "ucsc": "chrX"},
    {"name": "Y", "slug": "y", "refseq": "NC_000024.10", "ucsc": "chrY"},
    {"name": "MT", "slug": "mt", "refseq": "NC_012920.1", "ucsc": "chrM"},
]

SPEC_BY_NAME = {spec["name"]: spec for spec in CHROMOSOME_SPECS}
SPEC_BY_SLUG = {spec["slug"]: spec for spec in CHROMOSOME_SPECS}
SPEC_BY_UCSC = {spec["ucsc"]: spec for spec in CHROMOSOME_SPECS}

ORDER = {spec["name"]: idx for idx, spec in enumerate(CHROMOSOME_SPECS)}


def normalize_chromosome(value: str) -> str | None:
    """Normalise user input such as ``chr17``, ``17``, ``x`` or ``M`` to a spec name."""
    text = (value or "").strip().lower()
    if text.startswith("chr"):
        text = text[3:]
    if text in ("m", "mt", "mito", "mitochondria"):
        return "MT"
    if text in SPEC_BY_SLUG:
        return SPEC_BY_SLUG[text]["name"]
    return None


def chrom_sort_key(name: str) -> int:
    return ORDER.get(name, 999)
