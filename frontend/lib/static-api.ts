/**
 * Static-snapshot API adapter.
 *
 * The GitHub Pages deployment has no FastAPI backend. When the frontend is
 * built with NEXT_PUBLIC_STATIC_API=1, `apiFetch` routes every request through
 * this module, which serves the JSON responses captured by
 * `scripts/build_static_snapshot.py` into `public/api-snapshot/`. List
 * pagination, gene-variant grouping and global search are reproduced
 * client-side from that snapshot, and unknown entities raise a friendly
 * ApiError 404 instead of a network failure.
 */
import { ApiError } from "./api-error";
import { BASE_PATH } from "./base-path";
import { DISEASE_GENE_SYMBOLS } from "../data/disease-gene-index";

type QueryParams = Record<string, string | number | boolean | undefined>;

const SNAPSHOT_ROOT = `${BASE_PATH}/api-snapshot`;
const VARIANT_CLASSIFICATIONS = ["pathogenic", "vus", "benign", "all"] as const;

interface SnapshotIndex {
  generated_at: string;
  genes: {
    by_alias: Record<string, string>;
    params: string[];
    symbols: Record<string, string>;
    details: Record<string, { symbol: string; name?: string }>;
  };
  chromosomes: string[];
  chromosome_params: string[];
  diseases: string[];
  pathways: string[];
  therapeutics: string[];
  variants: string[];
}

interface SearchIndexGene {
  symbol: string;
  name: string;
  ensembl_id: string;
  entrez_id: string;
  chromosome: string | null;
  location: string | null;
  biotype: string | null;
  aliases: string[];
}

interface SearchIndex {
  genes: SearchIndexGene[];
  diseases: Array<{ id: string; name: string; source: string }>;
  pathways: Array<{ st_id: string; name: string; is_in_disease: boolean }>;
  therapeutics: Array<{ chembl_id: string; name: string }>;
  variants: Array<{
    uid: string;
    title: string | null;
    variation_name: string | null;
    accession: string | null;
    classification: string | null;
  }>;
}

interface ListSnapshot<T> {
  total: number;
  items: T[];
}

interface VariantGroupSnapshot {
  total: number;
  search_total: number | null;
  counts: Record<string, number> | null;
  source_status: string;
  provenance: unknown[];
  warnings: string[];
  variants: unknown[];
}

interface GeneVariantsSnapshot {
  gene: { id: string; symbol: string; name: string; href: string } | null;
  groups: Partial<Record<(typeof VARIANT_CLASSIFICATIONS)[number], VariantGroupSnapshot>>;
  notes: string[];
}

const jsonCache = new Map<string, Promise<unknown>>();
let indexPromise: Promise<SnapshotIndex> | null = null;
let searchIndexPromise: Promise<SearchIndex> | null = null;

function loadJson<T>(relativePath: string): Promise<T> {
  const cached = jsonCache.get(relativePath);
  if (cached) return cached as Promise<T>;
  const url = `${SNAPSHOT_ROOT}/${relativePath}`;
  const promise = (async () => {
    let response: Response;
    try {
      response = await fetch(url, { headers: { Accept: "application/json" } });
    } catch {
      throw new ApiError(
        "Network request failed while loading the GenomeAtlas snapshot. Check your connection and reload the page.",
        0
      );
    }
    if (!response.ok) {
      throw new ApiError(`Snapshot file not found (${relativePath}).`, response.status, "not_found");
    }
    try {
      return (await response.json()) as T;
    } catch {
      throw new ApiError(`Snapshot file ${relativePath} could not be parsed.`, 500, "invalid_snapshot");
    }
  })();
  jsonCache.set(relativePath, promise);
  promise.catch(() => {
    if (jsonCache.get(relativePath) === promise) jsonCache.delete(relativePath);
  });
  return promise;
}

async function loadEntity<T>(relativePath: string, notFoundMessage: string): Promise<T> {
  try {
    return await loadJson<T>(relativePath);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      throw new ApiError(notFoundMessage, 404, "not_found");
    }
    throw err;
  }
}

function loadIndex(): Promise<SnapshotIndex> {
  if (!indexPromise) {
    indexPromise = loadJson<SnapshotIndex>("index.json").catch((err) => {
      indexPromise = null;
      throw err;
    });
  }
  return indexPromise;
}

function loadSearchIndex(): Promise<SearchIndex> {
  if (!searchIndexPromise) {
    searchIndexPromise = loadJson<SearchIndex>("search_index.json").catch((err) => {
      searchIndexPromise = null;
      throw err;
    });
  }
  return searchIndexPromise;
}

function intParam(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

async function resolveGene(identifier: string): Promise<string> {
  const index = await loadIndex();
  const key = identifier.trim().toLowerCase();
  const ensemblId = index.genes.by_alias[key] || index.genes.by_alias[identifier.trim()] || null;
  if (ensemblId && index.genes.symbols[ensemblId]) {
    return ensemblId;
  }
  const available = Object.values(index.genes.symbols).sort().join(", ");
  throw new ApiError(
    `Gene "${identifier}" isn't included in the static GenomeAtlas snapshot (${available}). ` +
      "The live app looks up genes from Ensembl and MyGene.info; the GitHub Pages demo ships a curated snapshot of the locally cached data.",
    404,
    "not_found"
  );
}

/* -------------------------------------------------------------------------- */
/*  List endpoints                                                            */
/* -------------------------------------------------------------------------- */

async function listPage<T>(
  file: string,
  query: Record<string, string>,
  options: { defaultLimit: number; maxLimit: number; matches?: (item: T, needle: string) => boolean }
): Promise<{ total: number; limit: number; offset: number; items: T[] }> {
  const snapshot = await loadJson<ListSnapshot<T>>(file);
  let items = snapshot.items || [];
  const needle = (query.q || "").trim().toLowerCase();
  if (needle && options.matches) {
    items = items.filter((item) => options.matches!(item, needle));
  }
  const limit = clamp(intParam(query.limit, options.defaultLimit), 1, options.maxLimit);
  const offset = Math.max(0, intParam(query.offset, 0));
  return { total: items.length, limit, offset, items: items.slice(offset, offset + limit) };
}

/* -------------------------------------------------------------------------- */
/*  Gene variants                                                             */
/* -------------------------------------------------------------------------- */

async function geneVariants(ensemblId: string, query: Record<string, string>): Promise<unknown> {
  const classification = (query.classification || "pathogenic").trim().toLowerCase();
  if (!(VARIANT_CLASSIFICATIONS as readonly string[]).includes(classification)) {
    throw new ApiError(
      `Invalid variant classification "${classification}". Expected one of: ${VARIANT_CLASSIFICATIONS.join(", ")}.`,
      400,
      "bad_request"
    );
  }
  const limit = clamp(intParam(query.limit, 20), 1, 50);
  const offset = Math.max(0, intParam(query.offset, 0));
  const snapshot = await loadJson<GeneVariantsSnapshot>(`genes/${encodeURIComponent(ensemblId)}/variants.json`);
  const group = snapshot.groups[classification as (typeof VARIANT_CLASSIFICATIONS)[number]];
  if (!group) {
    throw new ApiError(`No ${classification} variant snapshot is available for this gene.`, 404, "not_found");
  }
  const variants = (group.variants || []).slice(offset, offset + limit);
  return {
    gene: snapshot.gene,
    classification,
    counts: group.counts,
    total: group.total,
    search_total: group.search_total,
    offset,
    limit,
    returned: variants.length,
    variants,
    source_status: group.source_status,
    provenance: group.provenance || [],
    warnings: group.warnings || [],
    cache: { hit: true },
    notes: snapshot.notes || [],
  };
}

/* -------------------------------------------------------------------------- */
/*  Search (mirrors backend/app/services/search.py)                           */
/* -------------------------------------------------------------------------- */

function searchGenes(index: SearchIndexGene[], term: string, limit: number): Array<Record<string, unknown>> {
  const needle = term.toLowerCase();
  const scored: Array<{ score: number; gene: SearchIndexGene }> = [];
  for (const gene of index) {
    const symbol = (gene.symbol || "").toLowerCase();
    const name = (gene.name || "").toLowerCase();
    const ensembl = (gene.ensembl_id || "").toLowerCase();
    const entrez = String(gene.entrez_id || "").toLowerCase();
    const aliases = (gene.aliases || []).map((a) => a.toLowerCase());
    let score = -1;
    if (symbol === needle) score = 0;
    else if (symbol.startsWith(needle)) score = 1;
    else if (symbol.includes(needle)) score = 2;
    else if (aliases.includes(needle)) score = 3;
    else if (aliases.some((a) => a.includes(needle))) score = 4;
    else if (ensembl === needle || entrez === needle || (ensembl && ensembl.startsWith(needle))) score = 5;
    else if (name.includes(needle)) score = 6;
    if (score >= 0) scored.push({ score, gene });
  }
  const knownSymbols = new Set(index.map((gene) => gene.symbol.toUpperCase()));
  for (const symbol of DISEASE_GENE_SYMBOLS) {
    if (knownSymbols.has(symbol)) continue;
    const normalized = symbol.toLowerCase();
    if (normalized === needle) scored.push({ score: 0, gene: {
      symbol, name: "Disease-associated human gene · detailed snapshot not bundled",
      ensembl_id: symbol, entrez_id: "", chromosome: null, location: null,
      biotype: null, aliases: [],
    } });
    else if (normalized.startsWith(needle)) scored.push({ score: 1, gene: {
      symbol, name: "Disease-associated human gene · detailed snapshot not bundled",
      ensembl_id: symbol, entrez_id: "", chromosome: null, location: null,
      biotype: null, aliases: [],
    } });
  }
  scored.sort((a, b) => a.score - b.score || a.gene.symbol.localeCompare(b.gene.symbol));
  return scored.slice(0, limit).map(({ gene }) => ({
    symbol: gene.symbol,
    name: gene.name,
    ensembl_id: gene.ensembl_id,
    entrez_id: gene.entrez_id,
    chromosome: gene.chromosome,
    location: gene.location,
    biotype: gene.biotype,
    aliases: gene.aliases,
    href: `/genes/${encodeURIComponent(gene.ensembl_id || gene.symbol)}`,
  }));
}

async function staticSearch(query: Record<string, string>): Promise<unknown> {
  const term = (query.q || "").trim();
  if (term.length < 2) {
    return { query: term, genes: [], entities: [], warnings: [] };
  }
  const limit = clamp(intParam(query.limit, 8), 1, 25);
  const includeGenes = (query.include_genes || "true").toLowerCase() !== "false";
  const index = await loadSearchIndex();
  const needle = term.toLowerCase();

  const genes = includeGenes ? searchGenes(index.genes, term, limit) : [];
  const perType = Math.max(2, Math.floor(limit / 2));
  const entities: Array<Record<string, unknown>> = [];

  let added = 0;
  for (const disease of index.diseases) {
    if ((disease.name || "").toLowerCase().includes(needle)) {
      entities.push({
        type: "disease",
        id: disease.id,
        label: disease.name,
        sublabel: `Disease · ${disease.source}`,
        href: `/diseases/${encodeURIComponent(disease.id)}`,
      });
      if (++added >= perType) break;
    }
  }

  added = 0;
  for (const pathway of index.pathways) {
    if ((pathway.name || "").toLowerCase().includes(needle)) {
      entities.push({
        type: "pathway",
        id: pathway.st_id,
        label: pathway.name,
        sublabel: `Reactome pathway${pathway.is_in_disease ? " · disease pathway" : ""}`,
        href: `/pathways/${encodeURIComponent(pathway.st_id)}`,
      });
      if (++added >= perType) break;
    }
  }

  added = 0;
  for (const drug of index.therapeutics) {
    if ((drug.name || "").toLowerCase().includes(needle)) {
      entities.push({
        type: "therapeutic",
        id: drug.chembl_id,
        label: drug.name,
        sublabel: `ChEMBL ${drug.chembl_id}`,
        href: `/therapeutics/${encodeURIComponent(drug.chembl_id)}`,
      });
      if (++added >= perType) break;
    }
  }

  added = 0;
  for (const variant of index.variants) {
    const haystacks = [variant.title, variant.variation_name, variant.accession];
    if (haystacks.some((value) => (value || "").toLowerCase().includes(needle))) {
      entities.push({
        type: "variant",
        id: variant.uid,
        label: variant.title || variant.accession || variant.uid,
        sublabel: `ClinVar variant · ${variant.classification || "not classified"}`,
        href: `/variants/${encodeURIComponent(variant.uid)}`,
      });
      if (++added >= perType) break;
    }
  }

  return {
    query: term,
    genes,
    entities,
    warnings: [],
    counts: { genes: genes.length, entities: entities.length },
  };
}

/* -------------------------------------------------------------------------- */
/*  Router                                                                    */
/* -------------------------------------------------------------------------- */

function parseQuery(path: string): { pathname: string; query: Record<string, string> } {
  const [rawPath, rawQuery = ""] = path.split("?", 2);
  const query: Record<string, string> = {};
  if (rawQuery) {
    for (const [key, value] of new URLSearchParams(rawQuery)) query[key] = value;
  }
  const segments = rawPath
    .split("/")
    .filter(Boolean)
    .map((segment) => {
      try {
        return decodeURIComponent(segment);
      } catch {
        return segment;
      }
    });
  return { pathname: segments.join("/"), query };
}

export async function staticApiFetch(path: string, params?: QueryParams, signal?: AbortSignal): Promise<unknown> {
  if (signal?.aborted) {
    throw new DOMException("The operation was aborted.", "AbortError");
  }
  const parsed = parseQuery(path);
  const query: Record<string, string> = { ...parsed.query };
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") query[key] = String(value);
    }
  }
  const segments = parsed.pathname.split("/").filter(Boolean);
  const [resource, ident, sub] = segments;

  // ---- Reference genome ---------------------------------------------------
  if (resource === "meta" && ident === "stats") return loadJson("stats.json");
  if (resource === "genome" && ident === "ideogram") return loadJson("ideogram.json");
  if (resource === "chromosomes" && segments.length === 1) return loadJson("chromosomes.json");
  if (resource === "chromosomes" && segments.length === 2) {
    const index = await loadIndex();
    const requested = ident;
    const canonical =
      index.chromosomes.find((name) => name === requested) ||
      index.chromosomes.find((name) => name.toLowerCase() === requested.toLowerCase());
    if (!canonical) {
      throw new ApiError(
        `Chromosome "${requested}" isn't included in the static GenomeAtlas snapshot.`,
        404,
        "not_found"
      );
    }
    return loadEntity(
      `chromosomes/${encodeURIComponent(canonical)}.json`,
      `Chromosome "${requested}" isn't included in the static GenomeAtlas snapshot.`
    );
  }

  // ---- Genes --------------------------------------------------------------
  if (resource === "genes" && (segments.length === 2 || segments.length === 3)) {
    const ensemblId = await resolveGene(ident);
    const geneFile = `genes/${encodeURIComponent(ensemblId)}`;
    if (segments.length === 2) {
      return loadEntity(`${geneFile}/detail.json`, `Gene "${ident}" isn't included in the static GenomeAtlas snapshot.`);
    }
    if (sub === "variants") return geneVariants(ensemblId, query);
    if (sub === "diseases" || sub === "pathways" || sub === "therapeutics" || sub === "graph") {
      return loadJson(`${geneFile}/${sub}.json`);
    }
  }

  // ---- Diseases -----------------------------------------------------------
  if (resource === "diseases" && segments.length === 1) {
    return listPage<{ name: string }>("diseases.json", query, {
      defaultLimit: 30,
      maxLimit: 100,
      matches: (item, needle) => (item.name || "").toLowerCase().includes(needle),
    });
  }
  if (resource === "diseases" && segments.length === 2) {
    return loadEntity(
      `diseases/${encodeURIComponent(ident)}.json`,
      `Disease "${ident}" isn't included in the static GenomeAtlas snapshot.`
    );
  }

  // ---- Pathways -----------------------------------------------------------
  if (resource === "pathways" && segments.length === 1) {
    return listPage<{ name: string }>("pathways.json", query, {
      defaultLimit: 30,
      maxLimit: 100,
      matches: (item, needle) => (item.name || "").toLowerCase().includes(needle),
    });
  }
  if (resource === "pathways" && segments.length === 2) {
    const stId = ident.toUpperCase();
    return loadEntity(
      `pathways/${encodeURIComponent(stId)}.json`,
      `Pathway "${stId}" isn't included in the static GenomeAtlas snapshot.`
    );
  }

  // ---- Therapeutics -------------------------------------------------------
  if (resource === "therapeutics" && segments.length === 1) {
    return listPage<{ name: string }>("therapeutics.json", query, {
      defaultLimit: 30,
      maxLimit: 100,
      matches: (item, needle) => (item.name || "").toLowerCase().includes(needle),
    });
  }
  if (resource === "therapeutics" && segments.length === 2) {
    const chemblId = ident.toUpperCase();
    return loadEntity(
      `therapeutics/${encodeURIComponent(chemblId)}.json`,
      `Therapeutic "${chemblId}" isn't included in the static GenomeAtlas snapshot.`
    );
  }

  // ---- Variants -----------------------------------------------------------
  if (resource === "variants" && segments.length === 2) {
    return loadEntity(
      `variants/${encodeURIComponent(ident)}.json`,
      `Variant "${ident}" isn't included in the static GenomeAtlas snapshot. Only the variants listed on the cached gene pages are bundled.`
    );
  }

  // ---- Search -------------------------------------------------------------
  if (resource === "search" && segments.length === 1) {
    return staticSearch(query);
  }

  throw new ApiError(`Endpoint "/${parsed.pathname}" isn't available in the static GenomeAtlas snapshot.`, 404, "not_found");
}
