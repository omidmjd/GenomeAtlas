// TypeScript mirrors of the GenomeAtlas API (v1) JSON payloads.

export interface ProvenanceItem {
  source: string;
  url: string | null;
  retrieved_at: string | null;
  note?: string;
}

export interface CacheInfo {
  hit?: boolean;
  fetched_at?: string | null;
  [key: string]: unknown;
}

export interface ApiMeta {
  provenance?: ProvenanceItem[];
  warnings?: string[];
  notes?: string[];
  source_status?: "ok" | "degraded" | "unavailable";
  cache?: CacheInfo;
  [key: string]: unknown;
}

export interface ExternalLink {
  label: string;
  url: string;
}

export interface Exon {
  start: number;
  end: number;
}

export interface Transcript {
  id: string;
  versioned_id?: string | null;
  display_name?: string | null;
  biotype?: string | null;
  start?: number | null;
  end?: number | null;
  strand?: number | null;
  length?: number | null;
  is_canonical?: boolean;
  protein_id?: string | null;
  translation_length?: number | null;
  exon_count?: number;
  exons?: Exon[];
}

export interface ProteinDomain {
  type?: string | null;
  description?: string | null;
  start?: number | null;
  end?: number | null;
}

export interface ProteinInfo {
  accession?: string | null;
  entry_name?: string | null;
  protein_name?: string | null;
  name?: string | null;
  gene_name?: string | null;
  sequence_length?: number | null;
  mass_da?: number | null;
  function?: string | null;
  pathway?: string | null;
  subunit?: string | null;
  subcellular_locations?: string[];
  natural_variant_count?: number | null;
  domains?: ProteinDomain[];
  annotation_score?: number | null;
  [key: string]: unknown;
}

export interface Gene {
  id: string;
  symbol: string;
  name: string | null;
  entrez_id: string | null;
  biotype: string | null;
  chromosome: string | null;
  start: number | null;
  end: number | null;
  strand: number | null;
  map_location: string | null;
  assembly: string;
  assembly_name: string | null;
  summary: string | null;
  aliases: string[];
  hgnc_id: string | null;
  omim_id: string | null;
  uniprot_id: string | null;
  refseq: Record<string, string[]>;
  transcripts: Transcript[];
  transcript_count: number;
  canonical_transcript: string | null;
  protein: ProteinInfo | null;
  external_links: ExternalLink[];
  href: string;
  provenance?: ProvenanceItem[];
  warnings?: string[];
  notes?: string[];
  source_status?: string;
  cache?: CacheInfo;
}

export interface ChromosomeGeneRow {
  symbol: string;
  refseq: string | null;
  start: number;
  end: number;
  strand: number | null;
  cytoband: string | null;
  exon_count: number | null;
  cds_start: number | null;
  cds_end: number | null;
}

export interface BandRow {
  name: string;
  start: number;
  end: number;
  stain: string | null;
}

export interface Chromosome {
  name: string;
  slug: string;
  refseq_accession: string | null;
  length: number | null;
  band_count: number;
  gene_count: number;
  genes_indexed: boolean;
  href: string;
}

export interface ChromosomeDetail extends ApiMeta {
  name: string;
  slug: string;
  refseq_accession: string | null;
  length: number | null;
  assembly: string;
  bands: BandRow[];
  genes: ChromosomeGeneRow[];
  gene_count: number;
  href: string;
}

export interface IdeogramResponse {
  assembly: string;
  chromosomes: Array<{
    name: string;
    slug: string;
    length: number | null;
    refseq_accession: string | null;
    gene_count: number;
    bands: BandRow[];
    href: string;
  }>;
  provenance?: ProvenanceItem[];
}

export interface Variant {
  id: string;
  uid: string;
  accession: string | null;
  title: string | null;
  variation_name: string | null;
  cdna_change: string | null;
  protein_change: string | null;
  consequences: string[];
  genes: string[];
  chromosome: string | null;
  position: number | null;
  stop: number | null;
  band: string | null;
  assembly: string | null;
  classification: string | null;
  classification_group: string | null;
  review_status: string | null;
  review_stars: number | null;
  last_evaluated: string | null;
  conditions: Array<{ name: string; xrefs: Array<{ source: string | null; id: string | null }> }>;
  condition_names: string[];
  clinvar_url: string;
  href: string;
  gene: GeneRef | null;
  provenance?: ProvenanceItem[];
  warnings?: string[];
  notes?: string[];
  source_status?: string;
  cache?: CacheInfo;
}

export interface GeneRef {
  id: string | null;
  symbol: string | null;
  name: string | null;
  href: string | null;
}

export interface VariantListResponse {
  gene: GeneRef;
  classification: string;
  counts: Record<string, number>;
  total: number;
  search_total?: number | null;
  offset: number;
  limit: number;
  returned: number;
  variants: Variant[];
  source_status: string;
  provenance: ProvenanceItem[];
  warnings: string[];
  cache: CacheInfo;
  notes: string[];
}

export interface Disease {
  id: string;
  name: string;
  description: string | null;
  source: string;
  external_ids: Record<string, unknown>;
  href: string;
}

export interface DiseaseAssociation {
  disease_id: string;
  name: string;
  description: string | null;
  evidence_type: string;
  evidence_level: string;
  sources: string[];
  details: Record<string, unknown>;
  external_ids: Record<string, unknown>;
  href: string;
}

export interface GeneDiseaseResponse {
  gene: GeneRef;
  associations: DiseaseAssociation[];
  groups: { uniprot_curated: number; ensembl_phenotype: number; total: number };
  phenotype_annotations_total: number;
  phenotype_annotations_shown: number;
  evidence_legend: Record<string, unknown>;
  source_status: string;
  provenance: ProvenanceItem[];
  warnings: string[];
  notes: string[];
}

export interface Pathway {
  id: string;
  st_id: string;
  db_id: string | null;
  name: string;
  species: string | null;
  is_in_disease: boolean;
  max_depth: number | null;
  has_diagram: boolean;
  release_date: string | null;
  last_updated: string | null;
  href: string;
  reactome_url: string;
}

export interface PathwayDetail extends ApiMeta {
  id: string;
  st_id: string;
  db_id: string | null;
  name: string;
  species: string | null;
  is_in_disease: boolean;
  release_date: string | null;
  last_updated: string | null;
  summations: unknown[];
  literature: unknown[];
  doi: string | null;
  diagram_url: string | null;
  reactome_url: string;
  genes: Array<{ id: string; symbol: string; name: string | null; href: string }>;
  gene_count: number;
  genes_note: string;
}

export interface Mechanism {
  mechanism_of_action: string | null;
  action_type: string | null;
  direct_interaction: boolean | null;
  disease_efficacy: boolean | null;
  molecular_mechanism: boolean | null;
  target_chembl_id: string | null;
  target_name: string | null;
  mechanism_refs: string[];
}

export interface Drug {
  chembl_id: string;
  name: string;
  max_phase: string | null;
  approval_status: string;
  phase_label: string | null;
  molecule_type: string | null;
  first_approval: number | null;
  withdrawn_flag: boolean;
  indication_class: string | null;
  mechanisms: Mechanism[];
  mechanism_of_action: string | null;
  action_type: string | null;
  indications: Array<Record<string, unknown>>;
  url: string;
  chembl_url?: string;
  href?: string;
  molecule_missing?: boolean;
  targets?: Array<Record<string, unknown>>;
  target_count?: number;
  notes?: string[];
  warnings?: string[];
  provenance?: ProvenanceItem[];
  source_status?: string;
  cache?: CacheInfo;
}

export interface TherapeuticTarget {
  chembl_id: string | null;
  pref_name: string | null;
  target_type: string | null;
  organism?: string | null;
  url?: string | null;
}

export interface GeneTherapeuticResponse {
  gene: GeneRef;
  target: TherapeuticTarget | null;
  drugs: Drug[];
  count: number;
  approved_count: number;
  investigational_count: number;
  source_status: string;
  provenance: ProvenanceItem[];
  warnings: string[];
  cache: CacheInfo;
  notes: string[];
}

export interface GenePathwayResponse {
  gene: GeneRef;
  pathways: Pathway[];
  count: number;
  disease_pathway_count: number;
  source_status: string;
  provenance: ProvenanceItem[];
  warnings: string[];
  cache: CacheInfo;
  notes: string[];
}

export interface GraphNode {
  id: string;
  type: string;
  label: string;
  sublabel: string;
  href?: string;
  center?: boolean;
  meta?: Record<string, unknown>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  kind: string;
  [key: string]: unknown;
}

export interface GeneGraphResponse {
  gene: GeneRef;
  nodes: GraphNode[];
  edges: GraphEdge[];
  counts: {
    nodes: number;
    edges: number;
    variants: number;
    diseases: number;
    pathways: number;
    drugs: number;
  };
  warnings: string[];
  provenance: ProvenanceItem[];
  notes: string[];
}

export type GraphResponse = GeneGraphResponse;

export interface DiseaseDetail extends ApiMeta {
  id: string;
  name: string;
  description: string | null;
  source: string;
  external_ids: Record<string, unknown>;
  external_links: ExternalLink[];
  genes: Array<{
    id: string;
    symbol: string;
    name: string | null;
    chromosome: string | null;
    map_location: string | null;
    biotype: string | null;
    href: string;
    evidence: Array<Record<string, unknown>>;
  }>;
  gene_count: number;
  variants: Variant[];
  variants_returned: number;
  variants_note: string;
  sources: string[];
}

export interface SearchResponse {
  query: string;
  genes: Array<{ symbol: string; name?: string | null; ensembl_id?: string; href?: string; [key: string]: unknown }>;
  entities: Array<{ type: string; id: string; label: string; sublabel: string; href: string; [key: string]: unknown }>;
  warnings: string[];
  counts: { genes: number; entities: number };
}

export interface StatsResponse {
  version: string;
  assembly: string;
  counts: Record<string, number>;
  recent: {
    genes: Array<Record<string, unknown>>;
    diseases: Array<Record<string, unknown>>;
    therapeutics: Array<Record<string, unknown>>;
    pathways: Array<Record<string, unknown>>;
  };
  refresh_logs: Array<Record<string, unknown>>;
  generated_at: string;
}

export interface SourcesResponse {
  sources: Array<Record<string, unknown>>;
  last_refresh: Array<Record<string, unknown>>;
}
