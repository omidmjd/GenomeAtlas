import asyncio

from app.services.sources import clinvar


def test_classification_group() -> None:
    assert clinvar.classification_group("Pathogenic") == "pathogenic"
    assert clinvar.classification_group("Likely pathogenic") == "pathogenic"
    assert clinvar.classification_group("Uncertain significance") == "vus"
    assert clinvar.classification_group("Benign") == "benign"
    assert clinvar.classification_group("Likely benign") == "benign"
    assert clinvar.classification_group("Conflicting classifications of pathogenicity") == "conflicting"
    assert clinvar.classification_group(None) == "other"


def test_build_term() -> None:
    term = clinvar.build_term("BRCA1", "pathogenic")
    assert '"BRCA1"[gene]' in term
    assert "single_gene[prop]" in term
    assert "pathogenic[clinsig]" in term
    term_all = clinvar.build_term("BRCA1", "all")
    assert "pathogenic[clinsig]" not in term_all


def test_review_stars() -> None:
    assert clinvar.review_stars("no criteria provided, single submitter") == 1
    assert clinvar.review_stars("multiple submitters, no conflicts") == 2
    assert clinvar.review_stars("reviewed by expert panel") == 3
    assert clinvar.review_stars("practice guideline") == 4
    assert clinvar.review_stars(None) is None


def _fake_esearch(term, **kwargs):
    async def inner(*args, **kwargs2):
        return {"count": "3", "idlist": ["1", "2", "3"]}
    return inner


def test_search_gene_variants_filters_by_group(monkeypatch) -> None:
    records = {
        "1": {
            "uid": "1",
            "title": "Pathogenic variant",
            "germline_classification": {
                "description": "Pathogenic",
                "review_status": "no criteria provided, single submitter",
            },
            "genes": [{"symbol": "BRCA1"}],
            "variation_set": [],
        },
        "2": {
            "uid": "2",
            "title": "Likely pathogenic variant",
            "germline_classification": {
                "description": "Likely pathogenic",
                "review_status": "no criteria provided, single submitter",
            },
            "genes": [{"symbol": "BRCA1"}],
            "variation_set": [],
        },
        "3": {
            "uid": "3",
            "title": "VUS variant",
            "germline_classification": {
                "description": "Uncertain significance",
                "review_status": "no criteria provided, single submitter",
            },
            "genes": [{"symbol": "BRCA1"}],
            "variation_set": [],
        },
    }

    async def fake_esearch(term, **kwargs):
        return {"count": "3", "idlist": ["1", "2", "3"]}

    async def fake_esummary(ids):
        return {str(i): records[str(i)] for i in ids}

    monkeypatch.setattr(clinvar, "esearch", fake_esearch)
    monkeypatch.setattr(clinvar, "esummary", fake_esummary)

    async def run():
        return await clinvar.search_gene_variants("BRCA1", "pathogenic", limit=2)

    import asyncio

    result = asyncio.run(run())
    assert len(result["variants"]) == 2
    assert all(v["classification_group"] == "pathogenic" for v in result["variants"])
    assert result["total"] >= 2


def test_parse_summary_basic() -> None:
    raw = {
        "accession_version": "VCV0000001",
        "title": "NM_007294.4(BRCA1):c.1A>T (p.Leu1Ter)",
        "germline_classification": {
            "description": "Pathogenic",
            "review_status": "no criteria provided, single submitter",
            "trait_set": [{"trait_name": "BRCA1-related disorder", "trait_xrefs": []}],
        },
        "genes": [{"symbol": "BRCA1"}],
        "variation_set": [
            {
                "variation_name": "NM_007294.4(BRCA1):c.1A>T (p.Leu1Ter)",
                "cdna_change": "c.1A>T",
                "variation_loc": [
                    {"assembly_name": "GRCh38", "chr": "17", "start": 43000000, "stop": 43000000, "band": "p13.3", "ref": "A", "alt": "T"}
                ],
            }
        ],
    }
    parsed = clinvar.parse_summary("VCV0000001", raw)
    assert parsed["uid"] == "VCV0000001"
    assert parsed["classification"] == "Pathogenic"
    assert parsed["classification_group"] == "pathogenic"
    assert parsed["chromosome"] == "17"
    assert parsed["position"] == 43000000
    assert parsed["genes"] == ["BRCA1"]
    assert parsed["conditions"][0]["name"] == "BRCA1-related disorder"
