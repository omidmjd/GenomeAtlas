"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  CircleQuestionMark,
  Dna,
  ExternalLink,
  FlaskConical,
  GitBranch,
  HeartPulse,
  Info,
  Layers,
  List,
  MapPin,
  Network,
  Pill,
  ShieldCheck,
  ShieldExclamationPoint,
  Target,
} from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { useApiData } from "../../../lib/hooks";
import type {
  DiseaseAssociation,
  Drug,
  Gene,
  GeneDiseaseResponse,
  GeneGraphResponse,
  GenePathwayResponse,
  GeneTherapeuticResponse,
  Pathway,
  Transcript,
  VariantListResponse,
} from "../../../lib/types";
import { LocusViewer } from "../../../components/LocusViewer";
import {
  ApprovalBadge,
  ClassificationBadge,
  DiseasePathwayBadge,
  EvidenceLevelBadge,
  ReviewStars,
} from "../../../components/EvidenceBadge";
import { GraphCanvas } from "../../../components/GraphCanvas";
import { TranscriptDiagram } from "../../../components/TranscriptDiagram";
import { Disclaimer, EmptyState, ErrorState, InlineLoading, ProvenanceList, SectionTitle } from "../../../components/States";
import { GenePanelArt, PathwayGlyph } from "../../../components/illustrations";
import { formatCount, shortLabel } from "../../../lib/format";
import { DISEASE_GENE_SYMBOLS } from "../../../data/disease-gene-index";

type Tab = "Overview" | "Variants" | "Diseases" | "Pathways" | "Therapeutics" | "Graph";

const TAB_META: Array<{ id: Tab; icon: React.ReactNode }> = [
  { id: "Overview", icon: <BookOpen size={15} /> },
  { id: "Variants", icon: <GitBranch size={15} /> },
  { id: "Diseases", icon: <HeartPulse size={15} /> },
  { id: "Pathways", icon: <Activity size={15} /> },
  { id: "Therapeutics", icon: <Pill size={15} /> },
  { id: "Graph", icon: <Network size={15} /> },
];

export default function GenePage() {
  const params = useParams<{ identifier: string }>();
  const identifier = String(params?.identifier || "");
  const geneResult = useApiData<Gene>(() => apiFetch(`/genes/${encodeURIComponent(identifier)}`), [identifier]);
  const [tab, setTab] = useState<Tab>("Overview");

  if (geneResult.loading && !geneResult.data) {
    return (
      <div className="pt-6">
        <InlineLoading label="Resolving gene from MyGene.info, Ensembl and UniProt…" />
      </div>
    );
  }
  if (geneResult.error || !geneResult.data) {
    const symbol = identifier.toUpperCase();
    const isCuratedDiseaseGene = (DISEASE_GENE_SYMBOLS as readonly string[]).includes(symbol);
    if (isCuratedDiseaseGene) {
      const query = encodeURIComponent(symbol + "[Gene Name] AND Homo sapiens[Organism]");
      return (
        <div className="space-y-5 pt-6">
          <header className="rounded-3xl border border-teal-200 bg-gradient-to-br from-white to-teal-50 p-6 dark:border-teal-900 dark:from-slate-900 dark:to-teal-950/30">
            <div className="flex items-center gap-2 text-teal-700 dark:text-teal-300"><Dna size={20} /><span className="text-xs font-bold uppercase tracking-wider">GenomeAtlas · Disease-linked gene</span></div>
            <h1 className="mt-3 text-4xl font-bold text-slate-900 dark:text-white">{symbol}</h1>
            <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">This gene is included in the disease-associated gene catalogue. Its full GRCh38 annotation, transcript, ClinVar variant, pathway and knowledge-graph records are not yet present in this static snapshot.</p>
          </header>
          <section className="card space-y-3 p-5">
            <h2 className="font-bold text-slate-900 dark:text-white">Open authoritative gene resources</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <a className="btn-secondary" href={`https://www.ncbi.nlm.nih.gov/gene/?term=${query}`} target="_blank" rel="noreferrer">NCBI Gene</a>
              <a className="btn-secondary" href={`https://www.ensembl.org/Homo_sapiens/Search/Results?q=${encodeURIComponent(symbol)}`} target="_blank" rel="noreferrer">Ensembl · Human genome</a>
              <a className="btn-secondary" href={`https://www.ncbi.nlm.nih.gov/clinvar/?term=${encodeURIComponent(symbol + "[gene]")}`} target="_blank" rel="noreferrer">ClinVar variants</a>
              <a className="btn-secondary" href={`https://reactome.org/content/query?q=${encodeURIComponent(symbol)}`} target="_blank" rel="noreferrer">Reactome pathways</a>
            </div>
          </section>
          <div className="flex flex-wrap justify-center gap-3"><Link href="/genes" className="btn-secondary">Browse disease-linked genes</Link><Link href="/" className="btn-secondary">Back to dashboard</Link></div>
        </div>
      );
    }
    return (
      <div className="space-y-4 pt-6">
        <ErrorState title="Gene not found" message={geneResult.error || `No human gene matched “${identifier}”. Try a gene symbol such as BRCA1, TP53, EGFR or BRAF.`} />
        <div className="flex flex-wrap justify-center gap-3">
          <a href={`https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(identifier + "[Gene Name] AND Homo sapiens[Organism]")}`} target="_blank" rel="noreferrer" className="btn-primary">Open human gene record at NCBI</a>
          <Link href="/genes" className="btn-secondary">Browse disease-linked genes</Link>
          <Link href="/" className="btn-secondary">Back to dashboard</Link>
        </div>
      </div>
    );
  }
  const gene = geneResult.data;
  const canonical = (gene.transcripts || []).find((t) => t.is_canonical) || (gene.transcripts || [])[0];
  const spanKb = gene.start !== null && gene.end !== null ? Math.round((gene.end - gene.start) / 1000) : null;

  return (
    <div className="space-y-6 pb-6 pt-6">
      {/* ------------------------------- Hero ------------------------------- */}
      <header className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-teal-50/70 shadow-soft dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-40 dark:opacity-20" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/15" />
        <div className="relative p-6 sm:p-8">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <Link href="/" className="hover:text-teal-700 dark:hover:text-teal-300">Home</Link>
            <ChevronRight size={12} />
            <Link href="/chromosomes" className="hover:text-teal-700 dark:hover:text-teal-300">Chromosomes</Link>
            {gene.chromosome ? (
              <>
                <ChevronRight size={12} />
                <Link href={`/chromosomes/${encodeURIComponent(gene.chromosome)}`} className="hover:text-teal-700 dark:hover:text-teal-300">
                  chr{gene.chromosome}
                </Link>
              </>
            ) : null}
            <ChevronRight size={12} />
            <span className="text-slate-700 dark:text-slate-200">{gene.symbol}</span>
          </nav>

          <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">{gene.symbol}</h1>
                {gene.biotype ? (
                  <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 ring-1 ring-inset ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-900">
                    {gene.biotype.replace(/_/g, " ")}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-lg text-slate-600 dark:text-slate-300">{gene.name || "—"}</p>
              {gene.summary ? (
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">{gene.summary}</p>
              ) : null}

              <div className="mt-4 flex flex-wrap gap-2">
                {gene.chromosome ? (
                  <span className="chip">
                    <MapPin size={13} className="text-teal-600 dark:text-teal-400" />
                    chr{gene.chromosome}
                    {gene.map_location ? ` · ${gene.map_location}` : ""}
                  </span>
                ) : null}
                {gene.start !== null && gene.end !== null ? (
                  <span className="chip mono">
                    {gene.start.toLocaleString()}–{gene.end.toLocaleString()}
                  </span>
                ) : null}
                <span className="chip">
                  <Layers size={13} className="text-indigo-500" /> {gene.assembly || "GRCh38"}
                </span>
                {gene.uniprot_id ? <span className="chip mono">UniProt {gene.uniprot_id}</span> : null}
                {gene.entrez_id ? <span className="chip mono">Entrez {gene.entrez_id}</span> : null}
                <span className="chip mono">Ensembl {gene.id}</span>
              </div>

              {(gene.external_links || []).length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {gene.external_links.map((l) => (
                    <a
                      key={l.url}
                      href={l.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
                    >
                      {l.label} <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            <GenePanelArt className="hidden h-44 w-auto lg:block" />
          </div>

          {/* Stats tiles */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <GeneStat icon={<Layers size={16} />} tint="bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300" value={formatCount(gene.transcript_count)} label="Ensembl transcripts" />
            <GeneStat icon={<GitBranch size={16} />} tint="bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300" value={canonical?.exon_count ? `${canonical.exon_count}` : "—"} label="Exons (canonical)" />
            <GeneStat icon={<Dna size={16} />} tint="bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300" value={gene.protein?.sequence_length ? `${formatCount(gene.protein.sequence_length)} aa` : "—"} label="Protein length" />
            <GeneStat icon={<MapPin size={16} />} tint="bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" value={spanKb !== null ? `${formatCount(spanKb)} kb` : "—"} label="Genomic span" />
          </div>
        </div>
      </header>

      {/* ------------------------------- Tabs ------------------------------- */}
      <nav className="sticky top-[62px] z-30 flex flex-wrap gap-1 rounded-2xl border border-slate-200/80 bg-white/85 p-1.5 shadow-soft backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/85">
        {TAB_META.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-[13px] font-semibold transition sm:gap-1.5 sm:px-3.5 sm:text-sm ${
                active
                  ? "bg-gradient-to-r from-teal-600 to-sky-600 text-white shadow-md shadow-teal-600/25"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              }`}
            >
              {t.icon}
              {t.id}
            </button>
          );
        })}
      </nav>

      {/* ------------------------------ Content ----------------------------- */}
      <div key={tab} className="animate-[fadeIn_200ms_ease-out]">
        {tab === "Overview" ? <OverviewTab gene={gene} canonical={canonical} /> : null}
        {tab === "Variants" ? <VariantsTab geneId={gene.id} symbol={gene.symbol} /> : null}
        {tab === "Diseases" ? <DiseasesTab geneId={gene.id} /> : null}
        {tab === "Pathways" ? <PathwaysTab geneId={gene.id} /> : null}
        {tab === "Therapeutics" ? <TherapeuticsTab geneId={gene.id} /> : null}
        {tab === "Graph" ? <GraphTab geneId={gene.id} /> : null}
      </div>

      <ProvenanceList provenance={gene.provenance} warnings={gene.warnings} notes={gene.notes} sourceStatus={gene.source_status} cache={gene.cache} />
      <Disclaimer />
    </div>
  );
}

function GeneStat({ icon, tint, value, label }: { icon: React.ReactNode; tint: string; value: string; label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white/80 px-2.5 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 sm:gap-3 sm:px-3">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${tint}`}>{icon}</span>
      <div className="min-w-0">
        <div className="truncate text-base font-bold leading-tight text-slate-900 dark:text-white">{value}</div>
        <div className="text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">{label}</div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Overview                                                                   */
/* -------------------------------------------------------------------------- */

function OverviewTab({ gene, canonical }: { gene: Gene; canonical?: Transcript }) {
  const transcripts = gene.transcripts || [];
  const others = transcripts.filter((t) => t !== canonical);
  const protein = gene.protein;

  return (
    <div className="space-y-6">
      {/* Transcript structure */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
          <SectionTitle
            title="Transcript structure"
            subtitle="Ensembl gene models on GRCh38. Exons are drawn to scale from real exon coordinates."
          />
        </div>
        {canonical ? (
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mono rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white dark:bg-white dark:text-slate-900">
                {canonical.versioned_id || canonical.id}
              </span>
              <span className="rounded-full bg-teal-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                Canonical
              </span>
              {canonical.biotype ? <span className="chip">{canonical.biotype.replace(/_/g, " ")}</span> : null}
              <span className="chip">{canonical.exon_count ?? canonical.exons?.length ?? 0} exons</span>
              {canonical.length ? <span className="chip">{formatCount(canonical.length)} bp</span> : null}
              {canonical.translation_length ? <span className="chip">{formatCount(canonical.translation_length)} aa protein</span> : null}
              {canonical.strand || gene.strand ? <span className="chip">{canonical.strand === -1 || gene.strand === -1 ? "minus (−) strand" : "plus (+) strand"}</span> : null}
            </div>
            {(canonical.exons || []).length > 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-200/70 bg-gradient-to-b from-slate-50/80 to-white px-2 py-4 dark:border-slate-800 dark:from-slate-950/60 dark:to-slate-900">
                <TranscriptDiagram
                  exons={canonical.exons || []}
                  strand={canonical.strand ?? gene.strand}
                  transcriptId={canonical.versioned_id || canonical.id}
                />
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">Exon coordinates are not available for this transcript.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>Start: <span className="mono text-slate-700 dark:text-slate-200">{canonical.start?.toLocaleString() ?? "—"}</span></span>
              <span>End: <span className="mono text-slate-700 dark:text-slate-200">{canonical.end?.toLocaleString() ?? "—"}</span></span>
              {canonical.protein_id ? <span>Protein: <span className="mono text-slate-700 dark:text-slate-200">{canonical.protein_id}</span></span> : null}
              {canonical.display_name ? <span>Name: {canonical.display_name}</span> : null}
            </div>
          </div>
        ) : (
          <p className="p-5 text-sm text-slate-500">No Ensembl transcripts available.</p>
        )}

        {others.length > 0 ? (
          <details className="group border-t border-slate-200/70 dark:border-slate-800">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/40">
              <ChevronDown size={16} className="transition group-open:rotate-180" />
              Other transcripts
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">{others.length}</span>
              <span className="ml-auto text-xs font-normal text-slate-400">Click to expand exon diagrams</span>
            </summary>
            <div className="grid gap-3 px-5 pb-5">
              {others.map((t) => (
                <div key={t.id} className="rounded-2xl border border-slate-200/70 p-4 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="mono font-semibold text-slate-800 dark:text-slate-100">{t.versioned_id || t.id}</span>
                    {t.biotype ? <span className="chip">{t.biotype.replace(/_/g, " ")}</span> : null}
                    <span className="chip">{t.exon_count ?? t.exons?.length ?? 0} exons</span>
                    {t.length ? <span className="chip">{formatCount(t.length)} bp</span> : null}
                    {t.is_canonical ? <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">Canonical</span> : null}
                  </div>
                  {(t.exons || []).length > 0 ? (
                    <TranscriptDiagram
                      exons={t.exons || []}
                      strand={t.strand ?? gene.strand}
                      transcriptId={t.versioned_id || t.id}
                      height={58}
                      className="mt-2 w-full"
                    />
                  ) : null}
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Protein */}
        <section className="card p-5">
          <SectionTitle
            title="Protein"
            subtitle="UniProtKB/Swiss-Prot curated annotation"
            icon={<Dna size={18} />}
          />
          {protein ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://www.uniprot.org/uniprotkb/${protein.accession || gene.uniprot_id}/entry`}
                  target="_blank"
                  rel="noreferrer"
                  className="mono inline-flex items-center gap-1 rounded-lg bg-teal-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-teal-500"
                >
                  {protein.accession || gene.uniprot_id} <ExternalLink size={11} />
                </a>
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{protein.protein_name || protein.name || "—"}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <MiniFact label="Length" value={protein.sequence_length ? `${formatCount(protein.sequence_length)} aa` : "—"} />
                <MiniFact label="Mass" value={protein.mass_da ? `${(protein.mass_da / 1000).toFixed(1)} kDa` : "—"} />
                <MiniFact label="Entry" value={protein.entry_name || "—"} />
              </div>
              {protein.function ? (
                <div>
                  <h4 className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Function</h4>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{protein.function}</p>
                </div>
              ) : null}
              {(protein.subcellular_locations || []).length > 0 ? (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Subcellular location</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(protein.subcellular_locations || []).map((loc) => (
                      <span key={loc} className="chip">{loc}</span>
                    ))}
                  </div>
                </div>
              ) : null}
              {(protein.domains || []).length > 0 ? (
                <div>
                  <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Domains</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(protein.domains || []).slice(0, 10).map((d, i) => (
                      <span key={i} className="chip">
                        <span className="font-semibold">{d.description || d.type || "Domain"}</span>
                        {d.start && d.end ? <span className="mono text-[10px] text-slate-400">{d.start}–{d.end}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <EmptyState title="No UniProt protein record" message="No UniProtKB/Swiss-Prot protein entry is linked to this gene in the local record." />
          )}
        </section>

        {/* Locus & identifiers */}
        <section className="card p-5">
          <SectionTitle title="Genomic locus" subtitle="GRCh38 coordinates" icon={<MapPin size={18} />} />
          {gene.start !== null && gene.end !== null ? (
            <LocusViewer
              chromosome={gene.chromosome}
              start={gene.start}
              end={gene.end}
              title={`${gene.symbol} · chr${gene.chromosome || "?"}:${gene.start.toLocaleString()}–${gene.end.toLocaleString()}`}
            />
          ) : (
            <p className="text-sm text-slate-500">Coordinates are not available.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {gene.chromosome ? (
              <Link href={`/chromosomes/${encodeURIComponent(gene.chromosome)}`} className="btn-secondary text-xs">
                <Layers size={14} /> Chromosome {gene.chromosome} ideogram
              </Link>
            ) : null}
            <Link href={`/search?q=${encodeURIComponent(gene.symbol)}`} className="btn-secondary text-xs">
              Find {gene.symbol} across entities
            </Link>
          </div>

          <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-slate-200/70 pt-4 text-sm dark:border-slate-800 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Ensembl gene ID</dt>
              <dd className="mono mt-0.5 break-all text-slate-700 dark:text-slate-200">{gene.id}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">RefSeq transcripts</dt>
              <dd className="mt-0.5 text-slate-700 dark:text-slate-200">
                {Object.entries(gene.refseq || {}).flatMap(([k, v]) => (v || []).map((x) => `${k}:${x}`)).slice(0, 4).join(", ") || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">HGNC</dt>
              <dd className="mono mt-0.5 text-slate-700 dark:text-slate-200">{gene.hgnc_id || "—"}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">OMIM</dt>
              <dd className="mono mt-0.5 text-slate-700 dark:text-slate-200">{gene.omim_id || "—"}</dd>
            </div>
          </dl>
          {(gene.aliases || []).length > 0 ? (
            <div className="mt-4">
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Aliases</h4>
              <div className="flex flex-wrap gap-1.5">
                {gene.aliases.slice(0, 14).map((a) => (
                  <span key={a} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{a}</span>
                ))}
                {gene.aliases.length > 14 ? <span className="text-xs text-slate-400">+{gene.aliases.length - 14} more</span> : null}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function MiniFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50/80 px-3 py-2 dark:bg-slate-800/50">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</div>
      <div className="mono mt-0.5 truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Variants                                                                   */
/* -------------------------------------------------------------------------- */

const VARIANT_TABS: Array<{
  key: "pathogenic" | "vus" | "benign" | "all";
  label: string;
  icon: React.ReactNode;
  active: string;
  dot: string;
}> = [
  { key: "pathogenic", label: "Pathogenic", icon: <ShieldExclamationPoint size={15} />, active: "bg-rose-600 text-white shadow-rose-600/25", dot: "bg-rose-500" },
  { key: "vus", label: "Uncertain significance", icon: <CircleQuestionMark size={15} />, active: "bg-amber-500 text-white shadow-amber-500/25", dot: "bg-amber-400" },
  { key: "benign", label: "Benign", icon: <ShieldCheck size={15} />, active: "bg-emerald-600 text-white shadow-emerald-600/25", dot: "bg-emerald-500" },
  { key: "all", label: "All classifications", icon: <List size={15} />, active: "bg-slate-900 text-white dark:bg-white dark:text-slate-900", dot: "bg-slate-400" },
];

const GROUP_FOR: Record<string, "pathogenic" | "vus" | "benign" | "all"> = {
  pathogenic: "pathogenic",
  vus: "vus",
  benign: "benign",
  all: "all",
};

function VariantsTab({ geneId, symbol }: { geneId: string; symbol: string }) {
  const [classification, setClassification] = useState<"pathogenic" | "vus" | "benign" | "all">("pathogenic");
  const [limit, setLimit] = useState(20);
  const result = useApiData<VariantListResponse>(
    () =>
      apiFetch(`/genes/${encodeURIComponent(geneId)}/variants`, {
        params: { classification: GROUP_FOR[classification], limit },
      }),
    [geneId, classification, limit]
  );

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <SectionTitle
          title="ClinVar variants"
          subtitle={`Variant-level classifications for ${symbol}. Filter by aggregate ClinVar classification; these are not gene–disease validity assertions.`}
          icon={<GitBranch size={18} />}
        />

        <div className="flex flex-wrap gap-2">
          {VARIANT_TABS.map((t) => {
            const active = classification === t.key;
            const count = result.data?.counts?.[t.key];
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setClassification(t.key);
                  setLimit(20);
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? `shadow-md ${t.active}`
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {t.icon}
                {t.label}
                {count !== undefined ? (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${active ? "bg-white/25" : "bg-white text-slate-500 dark:bg-slate-900 dark:text-slate-400"}`}>
                    ~{formatCount(count)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {result.data ? (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{result.data.returned}</span> of{" "}
              <span className="font-semibold text-slate-700 dark:text-slate-200">~{formatCount(result.data.total)}</span> aggregate-classified records
            </span>
            {result.data.source_status === "degraded" ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">degraded source</span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <Info size={12} /> counts are ClinVar search upper bounds
            </span>
          </div>
        ) : null}
      </div>

      {result.loading && !result.data ? (
        <div className="card"><InlineLoading label="Querying ClinVar…" /></div>
      ) : result.error && !result.data ? (
        <ErrorState message={result.error} />
      ) : result.data ? (
        <div className={`space-y-3 transition ${result.loading ? "opacity-50" : ""}`}>
          {result.data.variants.length === 0 ? (
            <EmptyState
              title="No matching variants returned"
              message={`ClinVar returned no aggregate-classified records for ${symbol} in this category${result.error ? ` (${result.error})` : ""}.`}
            />
          ) : (
            result.data.variants.map((v) => (
              <Link
                key={v.uid}
                href={v.href || `/variants/${v.uid}`}
                className="card card-hover group flex gap-4 overflow-hidden p-4"
              >
                <span
                  className={`w-1.5 shrink-0 rounded-full ${
                    v.classification_group === "pathogenic"
                      ? "bg-rose-500"
                      : v.classification_group === "benign"
                      ? "bg-emerald-500"
                      : v.classification_group === "conflicting"
                      ? "bg-orange-500"
                      : "bg-amber-400"
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                      {shortLabel(v.title || v.variation_name || v.accession || v.uid, 90)}
                    </span>
                    <ClassificationBadge classification={v.classification} classificationGroup={v.classification_group} />
                    <ReviewStars stars={v.review_stars} />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    {v.protein_change ? <span className="mono font-semibold text-slate-700 dark:text-slate-200">{v.protein_change}</span> : null}
                    {v.chromosome ? (
                      <span className="mono">
                        chr{v.chromosome}:{v.position !== null ? v.position.toLocaleString() : "?"}
                        {v.stop !== null && v.stop !== v.position ? `–${v.stop.toLocaleString()}` : ""}
                        {v.band ? ` (${v.band})` : ""}
                      </span>
                    ) : null}
                    {v.accession ? <span className="mono">{v.accession}</span> : null}
                  </div>
                  {v.condition_names?.length ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {v.condition_names.slice(0, 3).map((c, i) => (
                        <span key={i} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">{c}</span>
                      ))}
                      {v.condition_names.length > 3 ? <span className="text-[11px] text-slate-400">+{v.condition_names.length - 3}</span> : null}
                    </div>
                  ) : null}
                </div>
                <ChevronRight size={18} className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
              </Link>
            ))
          )}

          {result.data.returned < Math.min(result.data.total, 50) && result.data.variants.length > 0 ? (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setLimit((l) => Math.min(50, l + 20))}
              >
                Load more variants
              </button>
            </div>
          ) : null}

          {result.data.notes?.length ? (
            <div className="space-y-2 pt-1">
              {result.data.notes.map((n, i) => (
                <p key={i} className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  <Info size={13} className="mt-0.5 shrink-0 text-slate-400" /> {n}
                </p>
              ))}
            </div>
          ) : null}
          <ProvenanceList provenance={result.data.provenance} warnings={result.data.warnings} cache={result.data.cache} title="ClinVar provenance" />
        </div>
      ) : null}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Diseases                                                                   */
/* -------------------------------------------------------------------------- */

function DiseasesTab({ geneId }: { geneId: string }) {
  const result = useApiData<GeneDiseaseResponse>(() => apiFetch(`/genes/${encodeURIComponent(geneId)}/diseases`), [geneId]);
  const [showAll, setShowAll] = useState(false);

  if (result.loading && !result.data) return <div className="card"><InlineLoading label="Loading gene–disease evidence…" /></div>;
  if (result.error && !result.data) return <ErrorState message={result.error} />;
  if (!result.data) return null;

  const curated = result.data.associations.filter((a) => a.evidence_type === "uniprot_curated_annotation");
  const aggregated = result.data.associations.filter((a) => a.evidence_type !== "uniprot_curated_annotation");
  const aggregatedShown = showAll ? aggregated : aggregated.slice(0, 18);

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <SectionTitle
          title="Gene–disease evidence"
          subtitle="Evidence types are kept separate: expert-curated UniProtKB disease annotations vs aggregated Ensembl phenotype evidence."
          icon={<HeartPulse size={18} />}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-teal-200/70 bg-teal-50/70 p-4 dark:border-teal-900/60 dark:bg-teal-950/30">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-teal-700 dark:text-teal-300">UniProt curated</div>
            <div className="mt-1 text-3xl font-bold text-teal-900 dark:text-teal-100">{formatCount(result.data.groups.uniprot_curated)}</div>
            <p className="mt-1 text-xs text-teal-800/80 dark:text-teal-300/80">Expert-reviewed disease comments (evidence level: curated)</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Ensembl aggregated</div>
            <div className="mt-1 text-3xl font-bold text-slate-800 dark:text-slate-100">{formatCount(result.data.groups.ensembl_phenotype)}</div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Aggregated phenotype annotations, often variant-level (evidence level: aggregated)</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phenotype annotations</div>
            <div className="mt-1 text-3xl font-bold text-slate-800 dark:text-slate-100">{formatCount(result.data.phenotype_annotations_shown)}</div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">of {formatCount(result.data.phenotype_annotations_total)} total underlying annotations</p>
          </div>
        </div>
      </div>

      <section>
        <SectionTitle title="UniProt curated annotations" subtitle="Higher-confidence, expert-curated gene–disease associations" icon={<ShieldCheck size={18} />} />
        {curated.length === 0 ? (
          <EmptyState title="No curated disease annotations" message="UniProtKB/Swiss-Prot has no curated disease comment for this protein." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {curated.map((a) => (
              <AssociationCard key={a.disease_id} a={a} accent="teal" />
            ))}
          </div>
        )}
      </section>

      <section>
        <SectionTitle
          title="Ensembl phenotype annotations"
          subtitle="Aggregated evidence (e.g. OMIM morbid, Orphanet, GWAS) — useful leads, not expert curation"
          icon={<Layers size={18} />}
          action={
            aggregated.length > 18 ? (
              <button type="button" onClick={() => setShowAll((s) => !s)} className="btn-secondary text-xs">
                {showAll ? "Show fewer" : `Show all ${aggregated.length}`}
              </button>
            ) : undefined
          }
        />
        {aggregated.length === 0 ? (
          <EmptyState title="No aggregated phenotype annotations" message="Ensembl returned no phenotype annotations for this gene." />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {aggregatedShown.map((a) => (
              <AssociationCard key={a.disease_id} a={a} accent="slate" compact />
            ))}
          </div>
        )}
      </section>

      <ProvenanceList provenance={result.data.provenance} warnings={result.data.warnings} notes={result.data.notes} sourceStatus={result.data.source_status} />
    </div>
  );
}

function AssociationCard({ a, accent, compact = false }: { a: DiseaseAssociation; accent: "teal" | "slate"; compact?: boolean }) {
  const annotations = (a.details as Record<string, unknown> | undefined)?.annotations;
  return (
    <Link
      href={a.href}
      className={`card card-hover group relative overflow-hidden p-4 ${compact ? "" : "border-teal-200/70 dark:border-teal-900/50"}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${accent === "teal" ? "bg-teal-500" : "bg-slate-300 dark:bg-slate-700"}`} />
      <div className="flex items-start justify-between gap-2 pl-2">
        <h3 className="font-semibold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">{a.name}</h3>
        <ChevronRight size={16} className="mt-0.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-2">
        <EvidenceLevelBadge level={a.evidence_level} type={a.evidence_type} />
        {typeof annotations === "number" ? <span className="chip">{annotations} annotations</span> : null}
      </div>
      {a.description ? (
        <p className="mt-2 line-clamp-2 pl-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{a.description}</p>
      ) : null}
      {(a.sources || []).length > 0 ? (
        <p className="mt-2 pl-2 text-[11px] text-slate-400 dark:text-slate-500">Sources: {(a.sources || []).join(", ")}</p>
      ) : null}
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/*  Pathways                                                                   */
/* -------------------------------------------------------------------------- */

function PathwaysTab({ geneId }: { geneId: string }) {
  const result = useApiData<GenePathwayResponse>(() => apiFetch(`/genes/${encodeURIComponent(geneId)}/pathways`), [geneId]);
  if (result.loading && !result.data) return <div className="card"><InlineLoading label="Loading Reactome pathways…" /></div>;
  if (result.error && !result.data) return <ErrorState message={result.error} />;
  if (!result.data) return null;
  const pathways = result.data.pathways || [];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <SectionTitle title="Reactome pathways" subtitle="Pathways annotated to this gene's protein product via Reactome's UniProt mapping." icon={<Activity size={18} />} />
          <div className="flex flex-wrap gap-2">
            <span className="chip"><span className="font-bold text-slate-800 dark:text-slate-100">{result.data.count}</span> pathways</span>
            <span className="chip"><span className="font-bold text-violet-700 dark:text-violet-300">{result.data.disease_pathway_count}</span> flagged as disease pathways</span>
          </div>
        </div>
        <PathwayGlyph className="h-20 w-auto" />
      </div>

      {pathways.length === 0 ? (
        <EmptyState title="No Reactome pathways" message="Reactome returned no pathway annotations for this protein." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {pathways.map((p: Pathway) => (
            <Link key={p.st_id} href={p.href || `/pathways/${p.st_id}`} className="card card-hover group flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="mono text-[11px] font-semibold text-slate-400 dark:text-slate-500">{p.db_id || p.st_id}</span>
                {p.is_in_disease ? <DiseasePathwayBadge /> : null}
              </div>
              <h3 className="mt-1.5 line-clamp-3 font-semibold leading-snug text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                {p.name}
              </h3>
              <div className="mt-auto flex items-center justify-between pt-3 text-xs text-slate-400 dark:text-slate-500">
                <span>{p.species || "Homo sapiens"}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-teal-700 opacity-0 transition group-hover:opacity-100 dark:text-teal-300">
                  Open <ArrowRight size={12} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <ProvenanceList provenance={result.data.provenance} warnings={result.data.warnings} notes={result.data.notes} sourceStatus={result.data.source_status} cache={result.data.cache} />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Therapeutics                                                               */
/* -------------------------------------------------------------------------- */

function TherapeuticsTab({ geneId }: { geneId: string }) {
  const result = useApiData<GeneTherapeuticResponse>(() => apiFetch(`/genes/${encodeURIComponent(geneId)}/therapeutics`), [geneId]);
  const [filter, setFilter] = useState<"all" | "approved" | "investigational">("all");

  if (result.loading && !result.data) {
    return (
      <div className="card">
        <InlineLoading label="Querying ChEMBL targets, mechanisms and indications… this can take up to a minute on first load." />
      </div>
    );
  }
  if (result.error && !result.data) return <ErrorState message={result.error} />;
  if (!result.data) return null;

  const drugs = (result.data.drugs || []).filter((d) => (filter === "all" ? true : d.approval_status === filter));

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <SectionTitle
            title="Therapeutics targeting this gene"
            subtitle="ChEMBL compounds with a recorded mechanism of action against the gene's protein target."
            icon={<Pill size={18} />}
          />
          <div className="flex flex-wrap items-center gap-2">
            {result.data.target ? (
              <span className="chip">
                <Target size={13} className="text-sky-600 dark:text-sky-400" />
                Target <span className="mono font-semibold">{result.data.target.chembl_id}</span>
                {result.data.target.pref_name ? <span className="text-slate-400">· {shortLabel(result.data.target.pref_name, 38)}</span> : null}
              </span>
            ) : (
              <span className="chip">No ChEMBL single-protein target resolved</span>
            )}
            <span className="chip"><span className="font-bold text-slate-800 dark:text-slate-100">{result.data.count}</span> drugs</span>
            <span className="chip"><span className="font-bold text-emerald-700 dark:text-emerald-300">{result.data.approved_count}</span> approved</span>
            <span className="chip"><span className="font-bold text-amber-700 dark:text-amber-300">{result.data.investigational_count}</span> investigational</span>
          </div>
        </div>
        <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {([
            { k: "all", label: `All (${result.data.count})` },
            { k: "approved", label: `Approved (${result.data.approved_count})` },
            { k: "investigational", label: `Investigational (${result.data.investigational_count})` },
          ] as const).map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => setFilter(f.k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === f.k ? "bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white" : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {result.data.drugs.length === 0 ? (
        <EmptyState
          title="No therapeutics found"
          message={
            result.data.target
              ? "ChEMBL lists no mechanism-of-action records for this protein target yet."
              : "No ChEMBL single-protein target could be resolved for this gene's UniProt accession, so drug mechanisms are unavailable. This is a data-coverage limitation, not evidence that no drugs exist."
          }
        />
      ) : drugs.length === 0 ? (
        <EmptyState title="No drugs in this category" message="Try another approval filter." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {drugs.map((d) => (
            <DrugCard key={d.chembl_id} drug={d} />
          ))}
        </div>
      )}

      <p className="flex items-start gap-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
        <Info size={13} className="mt-0.5 shrink-0" />
        ChEMBL max phase is a molecule-level property across indications; it is not specific to this gene or any genotype.
        Investigational drugs are not approved therapies.
      </p>
      <ProvenanceList provenance={result.data.provenance} warnings={result.data.warnings} notes={result.data.notes} sourceStatus={result.data.source_status} cache={result.data.cache} />
    </div>
  );
}

function DrugCard({ drug }: { drug: Drug }) {
  const indications = drug.indications || [];
  const mechanisms = drug.mechanisms || [];
  return (
    <Link href={drug.href || `/therapeutics/${drug.chembl_id}`} className="card card-hover group flex flex-col p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="line-clamp-2 font-bold leading-snug text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
            {drug.name}
          </h3>
          <p className="mono mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">{drug.chembl_id}</p>
        </div>
        <ApprovalBadge status={drug.approval_status} />
      </div>

      {drug.phase_label ? (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <FlaskConical size={13} className="text-slate-400" /> {drug.phase_label}
        </p>
      ) : null}

      {mechanisms.slice(0, 2).map((m, i) => (
        <p key={i} className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-800 dark:text-slate-100">{m.action_type || "Mechanism"}:</span>{" "}
          {shortLabel(m.mechanism_of_action || "—", 90)}
        </p>
      ))}

      {indications.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {indications.slice(0, 3).map((ind, i) => {
            const rec = ind as Record<string, unknown>;
            const label = String(rec.name || rec.mesh_heading || rec.efo_term || "Indication");
            return (
              <span key={i} className="max-w-full truncate rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {shortLabel(label, 34)}
              </span>
            );
          })}
          {indications.length > 3 ? <span className="text-[11px] text-slate-400">+{indications.length - 3}</span> : null}
        </div>
      ) : null}

      <div className="mt-auto flex items-center justify-between pt-3 text-xs">
        <span className="text-slate-400 dark:text-slate-500">{drug.molecule_type || "Molecule"}{drug.first_approval ? ` · first approval ${drug.first_approval}` : ""}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-teal-700 opacity-0 transition group-hover:opacity-100 dark:text-teal-300">
          Details <ChevronRight size={12} />
        </span>
      </div>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/*  Graph                                                                      */
/* -------------------------------------------------------------------------- */

const LEGEND: Array<{ type: string; label: string; color: string }> = [
  { type: "gene", label: "Gene (centre)", color: "#0d9488" },
  { type: "chromosome", label: "Chromosome", color: "#6366f1" },
  { type: "variant", label: "Variant (P/LP)", color: "#e11d48" },
  { type: "disease", label: "Disease", color: "#f59e0b" },
  { type: "pathway", label: "Pathway", color: "#8b5cf6" },
  { type: "drug", label: "Therapeutic", color: "#0ea5e9" },
];

function GraphTab({ geneId }: { geneId: string }) {
  const result = useApiData<GeneGraphResponse>(() => apiFetch(`/genes/${encodeURIComponent(geneId)}/graph`), [geneId]);
  const counts = result.data?.counts;
  const legend = useMemo(() => LEGEND, []);

  if (result.loading && !result.data) {
    return <div className="card"><InlineLoading label="Building knowledge graph (variants, diseases, pathways, therapeutics)…" /></div>;
  }
  if (result.error && !result.data) return <ErrorState message={result.error} />;
  if (!result.data) return null;

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <SectionTitle
          title="Knowledge graph neighbourhood"
          subtitle="One hop from the gene: chromosome, pathogenic variants, diseases, pathways and therapeutics. Edge colours and labels carry evidence meaning."
          icon={<Network size={18} />}
        />
        {counts ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {[
              { label: "Nodes", value: counts.nodes, color: "text-slate-800 dark:text-slate-100" },
              { label: "Edges", value: counts.edges, color: "text-slate-800 dark:text-slate-100" },
              { label: "Variants", value: counts.variants, color: "text-rose-600 dark:text-rose-400" },
              { label: "Diseases", value: counts.diseases, color: "text-amber-600 dark:text-amber-400" },
              { label: "Pathways", value: counts.pathways, color: "text-violet-600 dark:text-violet-400" },
              { label: "Drugs", value: counts.drugs, color: "text-sky-600 dark:text-sky-400" },
            ].map((s) => (
              <div key={s.label} className="rounded-xl bg-slate-50/80 px-3 py-2 dark:bg-slate-800/50">
                <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{s.label}</div>
              </div>
            ))}
          </div>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
          {legend.map((l) => (
            <span key={l.type} className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: l.color }} />
              {l.label}
            </span>
          ))}
        </div>
      </div>

      <GraphCanvas graph={result.data} />

      <ProvenanceList provenance={result.data.provenance} warnings={result.data.warnings} notes={result.data.notes} title="Graph provenance" />
    </div>
  );
}
