"""Gene domain service: resolve identifiers, fetch/cached annotations, serialise gene pages."""

from __future__ import annotations

from typing import Any
from urllib.parse import quote

from sqlalchemy import func, text
from sqlalchemy.orm import Session

from ..config import get_settings
from ..models import Gene
from ..utils import as_list, first_dict, is_fresh, iso, utcnow
from .errors import BadRequestError, NotFoundError, UpstreamUnavailableError
from .sources import ensembl, mygene, uniprot
from .sources.http import SourceError


def _clean_str(value: Any) -> str | None:
    if value is None:
        return None
    if isinstance(value, (list, tuple)):
        return _clean_str(value[0]) if value else None
    if isinstance(value, dict):
        return None
    text = str(value).strip()
    return text or None


def extract_ensembl_id(hit: dict[str, Any]) -> str | None:
    return mygene._first_ensembl_id(hit)  # noqa: SLF001 - shared helper


def extract_uniprot_accession(hit: dict[str, Any]) -> str | None:
    up = hit.get("uniprot")
    if isinstance(up, dict):
        sp = _clean_str(up.get("Swiss-Prot"))
        if sp:
            return sp
        tr = as_list(up.get("TrEMBL"))
        if tr:
            return _clean_str(tr[0])
    return _clean_str(up)


def _parse_transcripts(ens_data: dict[str, Any], exons_for_top: int = 12) -> tuple[list[dict[str, Any]], str | None]:
    canonical = ens_data.get("canonical_transcript")
    transcripts: list[dict[str, Any]] = []
    for tr in ens_data.get("Transcript") or []:
        if not isinstance(tr, dict):
            continue
        base_id = tr.get("id")
        version = tr.get("version")
        versioned = f"{base_id}.{version}" if base_id and version else base_id
        translation = tr.get("Translation") or {}
        exons = []
        for exon in tr.get("Exon") or []:
            if isinstance(exon, dict) and exon.get("start") is not None and exon.get("end") is not None:
                exons.append({"start": int(exon["start"]), "end": int(exon["end"])})
        exons.sort(key=lambda e: e["start"])
        is_canonical = bool(versioned == canonical) or bool(tr.get("is_canonical"))
        transcripts.append(
            {
                "id": base_id,
                "versioned_id": versioned,
                "display_name": tr.get("display_name"),
                "biotype": tr.get("biotype"),
                "start": tr.get("start"),
                "end": tr.get("end"),
                "strand": tr.get("strand"),
                "length": tr.get("length"),
                "is_canonical": is_canonical,
                "protein_id": translation.get("id") if isinstance(translation, dict) else None,
                "translation_length": translation.get("length") if isinstance(translation, dict) else None,
                "exon_count": len(exons),
                "exons": exons,
            }
        )
    transcripts.sort(key=lambda t: (not t["is_canonical"], 0 if (t.get("biotype") == "protein_coding") else 1, -(t.get("length") or 0)))
    for t in transcripts[exons_for_top:]:
        t["exons"] = []
    canonical_id = canonical or (transcripts[0]["versioned_id"] if transcripts else None)
    return transcripts, canonical_id


async def _fetch_and_store_gene(db: Session, hit: dict[str, Any]) -> tuple[Gene, list[str]]:
    ensg = extract_ensembl_id(hit)
    if not ensg:
        raise NotFoundError("The resolved gene record has no Ensembl gene identifier.", entity="gene")
    warnings: list[str] = []
    source_urls: list[dict[str, str]] = []

    entrez = _clean_str(hit.get("entrezgene"))
    mygene_url = f"https://mygene.info/v3/gene/{entrez}" if entrez else "https://mygene.info/v3/query"
    source_urls.append({"source": "MyGene.info", "url": mygene_url})

    ens_data: dict[str, Any] = {}
    try:
        ens_data = await ensembl.lookup_gene(ensg, expand=True)
        source_urls.append({"source": "Ensembl REST", "url": f"https://rest.ensembl.org/lookup/id/{ensg}?expand=1"})
    except (SourceError, ValueError) as exc:
        message = exc.message if isinstance(exc, SourceError) else str(exc)
        warnings.append(f"Ensembl gene model unavailable ({message}); coordinates fall back to MyGene.info.")

    accession = extract_uniprot_accession(hit)
    protein: dict[str, Any] = {}
    if accession:
        try:
            raw_uniprot = await uniprot.fetch_entry(accession)
            protein = uniprot.parse_entry(raw_uniprot)
            source_urls.append({"source": "UniProtKB", "url": f"https://rest.uniprot.org/uniprotkb/{accession}.json"})
        except (SourceError, ValueError) as exc:
            message = exc.message if isinstance(exc, SourceError) else str(exc)
            warnings.append(f"UniProt annotation unavailable ({message}).")

    pos = mygene._first_genomic_pos(hit) or {}  # noqa: SLF001

    def _pick(ens_key: str, pos_key: str) -> Any:
        value = ens_data.get(ens_key)
        return value if value is not None else pos.get(pos_key)

    chromosome = _pick("seq_region_name", "chr")
    start = _pick("start", "start")
    end = _pick("end", "end")
    strand = _pick("strand", "strand")

    transcripts, canonical_id = _parse_transcripts(ens_data) if ens_data else ([], None)

    hgnc_raw = _clean_str(hit.get("HGNC"))
    hgnc_id = None
    if hgnc_raw:
        hgnc_id = hgnc_raw if hgnc_raw.upper().startswith("HGNC:") else f"HGNC:{hgnc_raw}"

    refseq_raw = hit.get("refseq") if isinstance(hit.get("refseq"), dict) else {}
    refseq = {key: [str(x) for x in as_list(val)] for key, val in refseq_raw.items()}

    aliases = [str(a) for a in as_list(hit.get("alias")) if a]

    row = db.get(Gene, ensg) or Gene(ensembl_id=ensg)
    row.symbol = _clean_str(hit.get("symbol")) or ensg
    row.name = _clean_str(hit.get("name"))
    row.entrez_id = entrez
    row.chromosome = _clean_str(chromosome)
    row.start = int(start) if start not in (None, "") else None
    row.end = int(end) if end not in (None, "") else None
    row.strand = int(strand) if strand not in (None, "") else None
    row.biotype = _clean_str(ens_data.get("biotype")) or _clean_str(hit.get("type_of_gene"))
    row.map_location = _clean_str(hit.get("map_location"))
    row.summary = _clean_str(hit.get("summary"))
    row.aliases = aliases[:40]
    row.hgnc_id = hgnc_id
    row.omim_id = _clean_str(hit.get("MIM"))
    row.uniprot_id = accession
    row.refseq = refseq
    row.transcripts = transcripts
    row.uniprot = protein
    row.raw_mygene = {
        "symbol": row.symbol,
        "name": row.name,
        "entrezgene": entrez,
        "ensembl_id": ensg,
        "type_of_gene": hit.get("type_of_gene"),
        "canonical_transcript": canonical_id,
    }
    row.assembly = "GRCh38"
    row.assembly_accession = _clean_str(ens_data.get("assembly_name"))
    row.source_urls = source_urls
    now = utcnow()
    row.fetched_at = now
    row.updated_at = now
    db.add(row)
    db.commit()
    db.refresh(row)
    return row, warnings



def _fallback_gene_from_hgnc(db: Session, identifier: str) -> Gene | None:
    """Create a minimal local gene record from HGNC when network resolution fails."""
    ident = identifier.strip()
    if ident.upper().startswith("ENSG"):
        where, params = "upper(ensembl_gene_id) = :ident", {"ident": ident.upper().split(".")[0]}
    elif ident.isdigit():
        where, params = "entrez_id = :ident", {"ident": ident}
    else:
        where, params = (
            "upper(symbol) = :ident OR upper(hgnc_id) = :ident "
            "OR upper(alias_symbol) LIKE :alias OR upper(prev_symbol) LIKE :alias"
        ), {"ident": ident.upper(), "alias": f"%{ident.upper()}%"}
    try:
        record = db.execute(text(
            "SELECT hgnc_id, symbol, name, locus_type, chromosome, location, "
            "ensembl_gene_id, entrez_id, uniprot_ids, refseq_accession, alias_symbol "
            "FROM reference_genes WHERE " + where + " ORDER BY status = 'Approved' DESC LIMIT 1"
        ), params).mappings().first()
    except Exception:
        return None
    if not record or not record.get("ensembl_gene_id"):
        return None

    ensg = str(record["ensembl_gene_id"]).split(".")[0]
    row = db.get(Gene, ensg) or Gene(ensembl_id=ensg)
    row.symbol = record["symbol"]
    row.name = record.get("name")
    row.entrez_id = str(record["entrez_id"]) if record.get("entrez_id") else None
    row.chromosome = record.get("chromosome")
    row.start = None
    row.end = None
    row.strand = None
    row.biotype = record.get("locus_type")
    row.map_location = record.get("location")
    row.summary = None
    aliases = record.get("alias_symbol") or ""
    row.aliases = [item.strip() for item in aliases.split("|") if item.strip()][:40]
    row.hgnc_id = record["hgnc_id"]
    row.omim_id = None
    row.uniprot_id = (record.get("uniprot_ids") or "").split("|")[0] or None
    row.refseq = {"refseq": [item.strip() for item in (record.get("refseq_accession") or "").split("|") if item.strip()]}
    row.transcripts = []
    row.uniprot = {}
    row.raw_mygene = {"symbol": row.symbol, "name": row.name, "ensembl_id": ensg, "hgnc_id": row.hgnc_id}
    row.assembly = "GRCh38"
    row.assembly_accession = "GRCh38"
    row.source_urls = [{"source": "HGNC", "url": "https://www.genenames.org/"}]
    now = utcnow()
    row.fetched_at = now
    row.updated_at = now
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


async def ensure_gene(db: Session, identifier: str, *, refresh: bool = False) -> tuple[Gene, dict[str, Any]]:
    """Return a fresh cached ``Gene`` row, fetching upstream data when needed."""
    settings = get_settings()
    ident = (identifier or "").strip()
    if not ident:
        raise BadRequestError("A gene identifier is required.")
    meta: dict[str, Any] = {"cache_hit": False, "warnings": [], "resolved_by": "live", "requested": ident}

    # 1. Local cache lookup
    row: Gene | None
    if ident.upper().startswith("ENSG"):
        row = db.get(Gene, ident.upper().split(".")[0])
    elif ident.isdigit():
        row = db.query(Gene).filter(Gene.entrez_id == ident).first()
    else:
        row = db.query(Gene).filter(func.lower(Gene.symbol) == ident.lower()).first()

    if row is not None and not refresh and is_fresh(row.fetched_at, settings.ttl_gene):
        meta.update({"cache_hit": True, "resolved_by": "local_cache"})
        return row, meta

    # 2. Resolve via MyGene.info
    try:
        hit, method = await mygene.resolve_gene(ident)
    except (SourceError, ValueError) as exc:
        if row is not None:
            meta.update(
                {
                    "cache_hit": True,
                    "resolved_by": "stale_cache",
                    "warnings": [f"MyGene.info unavailable ({exc}); serving the locally cached record."],
                }
            )
            return row, meta
        reference_row = _fallback_gene_from_hgnc(db, ident)
        if reference_row is not None:
            meta.update({
                "cache_hit": True, "resolved_by": "local_hgnc_reference",
                "warnings": ["Live annotation sources are unavailable; showing HGNC reference fields. Coordinates, transcripts, variants and pathway/drug evidence may be absent until refreshed online."],
            })
            return reference_row, meta
        raise UpstreamUnavailableError("MyGene.info", f"Gene lookup failed: {exc}") from exc

    if not hit:
        if row is not None:
            meta.update(
                {
                    "cache_hit": True,
                    "resolved_by": "stale_cache",
                    "warnings": ["Gene could not be re-resolved upstream; serving the locally cached record."],
                }
            )
            return row, meta
        reference_row = _fallback_gene_from_hgnc(db, ident)
        if reference_row is not None:
            meta.update({
                "cache_hit": True, "resolved_by": "local_hgnc_reference",
                "warnings": ["Showing HGNC reference fields. Full Ensembl, UniProt, ClinVar, Reactome and ChEMBL annotations require an online refresh."],
            })
            return reference_row, meta
        raise NotFoundError(f"No human gene matched '{ident}'.", entity="gene", identifier=ident)

    row, warnings = await _fetch_and_store_gene(db, hit)
    meta.update({"warnings": warnings, "resolved_by": method or "live"})
    return row, meta


def gene_provenance(row: Gene) -> list[dict[str, Any]]:
    fetched = iso(row.fetched_at)
    provs: list[dict[str, Any]] = []
    for item in row.source_urls or []:
        if isinstance(item, dict):
            provs.append({"source": item.get("source"), "url": item.get("url"), "retrieved_at": fetched})
    return provs


def gene_href(row_or_ensg: Gene | str) -> str:
    ensg = row_or_ensg.ensembl_id if isinstance(row_or_ensg, Gene) else row_or_ensg
    return f"/genes/{ensg}"


def serialize_gene(row: Gene) -> dict[str, Any]:
    transcripts = row.transcripts or []
    canonical = next((t for t in transcripts if t.get("is_canonical")), transcripts[0] if transcripts else None)
    refseq = row.refseq or {}
    external_links: list[dict[str, str]] = [
        {"label": "Ensembl", "url": f"https://www.ensembl.org/Homo_sapiens/Gene/Summary?g={row.ensembl_id}"},
    ]
    if row.entrez_id:
        external_links.append({"label": "NCBI Gene", "url": f"https://www.ncbi.nlm.nih.gov/gene/{row.entrez_id}"})
    if row.uniprot_id:
        external_links.append({"label": "UniProt", "url": f"https://www.uniprot.org/uniprotkb/{row.uniprot_id}/entry"})
    if row.hgnc_id:
        external_links.append({"label": "HGNC", "url": f"https://www.genenames.org/data/gene-symbol-report/#!/hgnc_id/{row.hgnc_id}"})
    if row.omim_id:
        external_links.append({"label": "OMIM", "url": f"https://www.omim.org/entry/{row.omim_id}"})
    external_links.append({"label": "ClinVar", "url": f"https://www.ncbi.nlm.nih.gov/clinvar/?term={quote(row.symbol)}%5Bgene%5D"})

    protein = row.uniprot if isinstance(row.uniprot, dict) and row.uniprot else None
    return {
        "id": row.ensembl_id,
        "symbol": row.symbol,
        "name": row.name,
        "entrez_id": row.entrez_id,
        "biotype": row.biotype,
        "chromosome": row.chromosome,
        "start": row.start,
        "end": row.end,
        "strand": row.strand,
        "map_location": row.map_location,
        "assembly": row.assembly or "GRCh38",
        "assembly_name": row.assembly_accession,
        "summary": row.summary,
        "aliases": row.aliases or [],
        "hgnc_id": row.hgnc_id,
        "omim_id": row.omim_id,
        "uniprot_id": row.uniprot_id,
        "refseq": refseq,
        "transcripts": transcripts,
        "transcript_count": len(transcripts),
        "canonical_transcript": canonical.get("versioned_id") if canonical else None,
        "protein": protein,
        "external_links": external_links,
        "href": gene_href(row),
    }


async def get_gene_detail(db: Session, identifier: str, *, refresh: bool = False) -> dict[str, Any]:
    settings = get_settings()
    row, meta = await ensure_gene(db, identifier, refresh=refresh)
    payload = serialize_gene(row)
    payload["provenance"] = gene_provenance(row)
    payload["warnings"] = meta["warnings"]
    payload["cache"] = {
        "hit": meta["cache_hit"],
        "fetched_at": iso(row.fetched_at),
        "ttl_seconds": settings.ttl_gene,
        "requested": meta["requested"],
        "resolved_by": meta["resolved_by"],
    }
    return payload


async def refresh_stale_genes(db: Session, limit: int = 25) -> dict[str, Any]:
    """Re-fetch cached genes whose records are older than the gene TTL."""
    settings = get_settings()
    rows = db.query(Gene).order_by(Gene.fetched_at.asc()).limit(limit).all()
    refreshed = 0
    skipped = 0
    for row in rows:
        if is_fresh(row.fetched_at, settings.ttl_gene):
            skipped += 1
            continue
        try:
            await ensure_gene(db, row.ensembl_id, refresh=True)
            refreshed += 1
        except Exception:  # noqa: BLE001 - keep refreshing remaining genes
            skipped += 1
    return {"refreshed": refreshed, "skipped": skipped}
