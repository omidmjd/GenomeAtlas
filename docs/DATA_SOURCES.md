# Data Sources

GenomeAtlas uses the following public scientific sources. All access happens in the
backend; each response is cached and carries provenance.

## MyGene.info (BioThings)

- Endpoint: `https://mygene.info/v3/query?q=...&species=human&fields=...`
- Used for: gene symbol/name resolution (including free-text aliases), Entrez gene IDs,
  Ensembl gene IDs, genomic coordinates, summaries, aliases, HGNC/OMIM cross-references.
- Notes: Ensembl IDs are optional in a hit; genes without an Ensembl ID are skipped for
  navigation.

## Ensembl REST

- Endpoints: `info/assembly/homo_sapiens`, `lookup/id/{id}?expand=1`, `phenotype/gene/human/{ensg}`
- Used for: GRCh38 assembly/chromosome lengths, transcript models with exon structure,
  canonical transcript, imported phenotype annotations.
- Notes: chromosome accession mapping is static (RefSeq NC_ accessions for GRCh38).

## UniProtKB/Swiss-Prot REST

- Endpoints: `uniprotkb/{accession}.json`
- Used for: protein function, subcellular location, curated disease annotations,
  protein change info.

## NCBI ClinVar (E-utilities)

- Endpoints: `esearch.fcgi`, `esummary.fcgi` (db=clinvar)
- Used for: variant records, germline classifications (Pathogenic/Likely pathogenic,
  Uncertain significance, Benign/Likely benign, conflicting), review status (0–4 star
  convention), GRCh38 coordinates, reported conditions.
- Search strategy: `"{symbol}"[gene] AND single_gene[prop]` combined with classification
  clauses. Because ClinVar's `clinsig` search matches records whose aggregate
  classification differs, result lists are filtered on the aggregate classification so
  each tab (pathogenic/vus/benign/all) shows only matching records.

## Reactome

- Endpoints: `ContentService/data/mapping/UniProt/{accession}/pathways`,
  `ContentService/data/query/{st_id}`, `ContentService/exporter/diagram/{dbId}.png`
- Used for: pathways mapped to a UniProt accession (protein target), pathway details,
  pathway diagrams.

## ChEMBL

- Endpoints: `target.json?target_components__accession=...`,
  `mechanism.json?target_chembl_id=...`, `molecule.json?molecule_chembl_id__in=...`,
  `drug_indication.json?molecule_chembl_id__in=...`
- Used for: drug targets for a protein, mechanisms of action, molecule details,
  indications.
- ChEMBL is frequently slow and intermittently returns 504; the client retries with
  backoff and fetches molecule/indication batches with limited concurrency.
- Phase (max phase) is molecule-level, not genotype- or indication-specific.
- Sources not usable from this environment: Open Targets GraphQL (403), gnomAD (403),
  igv.org (unreachable). IGV.js is therefore replaced by a native SVG locus viewer.

## UCSC Genome Browser API (hg38)

- Endpoints: `getData/track?genome=hg38&track=cytoBand` (cytobands),
  `getData/track?genome=hg38&track=ncbiRefSeqSelect&chrom=chrN&start=0&end=<len>`
  (RefSeq Select gene models).
- Used for: chromosome lengths/cytobands and curated per-chromosome gene models.

## Environment notes

- NCBI E-utilities: a `NCBI_API_KEY` env var is optional (rate limits improve with it).
- `SCHEDULER_ENABLED=true` enables daily/weekly automatic refresh jobs.
- Local database defaults to `backend/data/genomeatlas.db` (SQLite). Set
  `DATABASE_URL=postgresql+psycopg://...` for PostgreSQL.
