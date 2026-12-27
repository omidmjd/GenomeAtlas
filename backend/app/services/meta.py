"""Platform metadata: data-source catalog, statistics and recent activity."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import __version__
from ..models import (
    ApiCache,
    Chromosome,
    ChromosomeGene,
    Cytoband,
    Disease,
    Drug,
    Gene,
    GeneDisease,
    GeneDrug,
    GenePathway,
    GeneVariant,
    Pathway,
    RefreshLog,
    Variant,
)
from ..utils import iso

SOURCE_CATALOG: list[dict[str, Any]] = [
    {
        "id": "mygene",
        "name": "MyGene.info",
        "category": "Gene annotation",
        "provides": "Gene symbols, names, Entrez IDs, Ensembl IDs, genomic coordinates, summaries, aliases, RefSeq, HGNC/OMIM cross-references.",
        "url": "https://mygene.info",
        "attribution": "BioThings.io / The Scripps Research Institute (NCBI Gene, Ensembl, UniProt, HGNC derived).",
        "homepage": "https://mygene.info",
    },
    {
        "id": "ensembl",
        "name": "Ensembl REST",
        "category": "Genome reference & gene models",
        "provides": "GRCh38 assembly metadata, transcript and exon structures, canonical transcripts, imported phenotype annotations.",
        "url": "https://rest.ensembl.org",
        "attribution": "EMBL-EBI Ensembl (GRCh38.p14).",
        "homepage": "https://www.ensembl.org",
    },
    {
        "id": "uniprot",
        "name": "UniProtKB/Swiss-Prot",
        "category": "Protein knowledge",
        "provides": "Protein function, subcellular location, domains and expert-curated disease annotations.",
        "url": "https://rest.uniprot.org",
        "attribution": "UniProt Consortium.",
        "homepage": "https://www.uniprot.org",
    },
    {
        "id": "clinvar",
        "name": "NCBI ClinVar",
        "category": "Variant–disease & pathogenicity",
        "provides": "Variant records, germline classifications, review status, reported conditions and GRCh38 locations.",
        "url": "https://www.ncbi.nlm.nih.gov/clinvar/",
        "attribution": "NCBI ClinVar (E-utilities). Classification is variant-level and reflects submitters / expert panels.",
        "homepage": "https://www.ncbi.nlm.nih.gov/clinvar/",
    },
    {
        "id": "reactome",
        "name": "Reactome",
        "category": "Pathways",
        "provides": "Curated human pathways mapped to UniProt accessions, pathway summaries and diagrams.",
        "url": "https://reactome.org",
        "attribution": "Reactome Consortium (Content Service).",
        "homepage": "https://reactome.org",
    },
    {
        "id": "chembl",
        "name": "ChEMBL",
        "category": "Therapeutics",
        "provides": "Drug mechanisms of action against protein targets, molecules, highest clinical phase and indications.",
        "url": "https://www.ebi.ac.uk/chembl/",
        "attribution": "EMBL-EBI ChEMBL. Phase is molecule-level and not specific to a genotype or indication subset shown.",
        "homepage": "https://www.ebi.ac.uk/chembl/",
    },
    {
        "id": "ucsc",
        "name": "UCSC Genome Browser (hg38)",
        "category": "Genome maps",
        "provides": "Chromosome cytobands (cytoBand) and RefSeq Select gene models for chromosome ideograms.",
        "url": "https://api.genome.ucsc.edu",
        "attribution": "UCSC Genome Browser / UCSC API (hg38).",
        "homepage": "https://genome.ucsc.edu",
    },
]


def get_sources(db: Session) -> dict[str, Any]:
    jobs = db.query(RefreshLog).order_by(RefreshLog.created_at.desc()).limit(40).all()
    latest_by_job: dict[str, RefreshLog] = {}
    for job in jobs:
        if job.job not in latest_by_job:
            latest_by_job[job.job] = job
    last_refresh = [
        {
            "job": j.job,
            "source": j.source,
            "status": j.status,
            "message": j.message,
            "records": j.records,
            "duration_ms": j.duration_ms,
            "created_at": iso(j.created_at),
        }
        for j in latest_by_job.values()
    ]
    return {"sources": SOURCE_CATALOG, "last_refresh": last_refresh}


def get_stats(db: Session) -> dict[str, Any]:
    def count(model) -> int:
        return int(db.query(func.count()).select_from(model).scalar() or 0)

    recent_genes = db.query(Gene).order_by(Gene.updated_at.desc()).limit(8).all()
    recent_diseases = db.query(Disease).order_by(Disease.updated_at.desc()).limit(6).all()
    recent_drugs = db.query(Drug).order_by(Drug.updated_at.desc()).limit(6).all()
    recent_pathways = db.query(Pathway).order_by(Pathway.fetched_at.desc()).limit(6).all()
    last_logs = db.query(RefreshLog).order_by(RefreshLog.created_at.desc()).limit(8).all()

    first_chrom = db.query(Chromosome).first()
    return {
        "version": __version__,
        "assembly": first_chrom.assembly if first_chrom else "GRCh38",
        "counts": {
            "chromosomes": count(Chromosome),
            "cytobands": count(Cytoband),
            "chromosome_genes": count(ChromosomeGene),
            "genes": count(Gene),
            "variants": count(Variant),
            "gene_variant_links": count(GeneVariant),
            "diseases": count(Disease),
            "gene_disease_links": count(GeneDisease),
            "pathways": count(Pathway),
            "gene_pathway_links": count(GenePathway),
            "therapeutics": count(Drug),
            "gene_drug_links": count(GeneDrug),
            "cache_entries": count(ApiCache),
        },
        "recent": {
            "genes": [
                {
                    "id": g.ensembl_id,
                    "symbol": g.symbol,
                    "name": g.name,
                    "chromosome": g.chromosome,
                    "map_location": g.map_location,
                    "href": f"/genes/{g.ensembl_id}",
                }
                for g in recent_genes
            ],
            "diseases": [{"id": d.id, "name": d.name, "source": d.source, "href": f"/diseases/{d.id}"} for d in recent_diseases],
            "therapeutics": [
                {"chembl_id": d.chembl_id, "name": d.name, "max_phase": d.max_phase, "href": f"/therapeutics/{d.chembl_id}"}
                for d in recent_drugs
            ],
            "pathways": [{"id": p.st_id, "name": p.name, "is_in_disease": bool(p.is_in_disease), "href": f"/pathways/{p.st_id}"} for p in recent_pathways],
        },
        "refresh_logs": [
            {
                "job": l.job,
                "source": l.source,
                "status": l.status,
                "message": l.message,
                "records": l.records,
                "duration_ms": l.duration_ms,
                "created_at": iso(l.created_at),
            }
            for l in last_logs
        ],
        "generated_at": iso(datetime.now(timezone.utc)),
    }
