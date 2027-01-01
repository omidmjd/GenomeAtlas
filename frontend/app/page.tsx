"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowRight,
  BadgeInfo,
  ChevronRight,
  CircleQuestionMark,
  Dna,
  FlaskConical,
  GitBranch,
  HeartPulse,
  Layers,
  Pill,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "../lib/api";
import { useApiData } from "../lib/hooks";
import type { StatsResponse, IdeogramResponse } from "../lib/types";
import { Ideogram } from "../components/Ideogram";
import { formatCount } from "../lib/format";
import {
  ChromosomeGlyph,
  DiseaseGlyph,
  DrugGlyph,
  GeneGlyph,
  GenomeHeroArt,
  PathwayGlyph,
  VariantGlyph,
} from "../components/illustrations";
import { Disclaimer } from "../components/States";
import { GeneLink } from "../components/GeneLink";

const JOURNEY = [
  {
    step: "01",
    title: "Chromosomes",
    href: "/chromosomes",
    text: "GRCh38 chromosomes with G-banded cytogenetic ideograms and 19k+ RefSeq Select gene models.",
    art: <ChromosomeGlyph tone="violet" className="h-24 w-auto" />,
    tint: "from-indigo-50 to-white dark:from-indigo-950/40 dark:to-slate-900",
  },
  {
    step: "02",
    title: "Genes",
    href: "/genes/BRCA1",
    text: "Ensembl gene models, exon–intron structure, canonical transcripts and UniProt protein function.",
    art: <GeneGlyph className="h-24 w-auto" />,
    tint: "from-teal-50 to-white dark:from-teal-950/40 dark:to-slate-900",
  },
  {
    step: "03",
    title: "Variants",
    href: "/genes/TP53",
    text: "ClinVar variant records filtered by aggregate classification, with review status and GRCh38 loci.",
    art: <VariantGlyph className="h-24 w-auto" />,
    tint: "from-rose-50 to-white dark:from-rose-950/40 dark:to-slate-900",
  },
  {
    step: "04",
    title: "Diseases",
    href: "/diseases",
    text: "Gene–disease evidence kept separate: UniProt curated annotations vs Ensembl phenotype evidence.",
    art: <DiseaseGlyph className="h-24 w-auto" />,
    tint: "from-amber-50 to-white dark:from-amber-950/30 dark:to-slate-900",
  },
  {
    step: "05",
    title: "Pathways",
    href: "/pathways",
    text: "Reactome pathways per gene with diagrams, summaries and disease-pathway flags.",
    art: <PathwayGlyph className="h-24 w-auto" />,
    tint: "from-violet-50 to-white dark:from-violet-950/40 dark:to-slate-900",
  },
  {
    step: "06",
    title: "Therapeutics",
    href: "/therapeutics",
    text: "ChEMBL drugs by protein target with mechanisms, indications and approved vs investigational labels.",
    art: <DrugGlyph className="h-24 w-auto" />,
    tint: "from-sky-50 to-white dark:from-sky-950/40 dark:to-slate-900",
  },
];

const POPULAR = [
  { symbol: "BRCA1", label: "DNA repair · chr17", tone: "teal" },
  { symbol: "TP53", label: "Tumour suppressor · chr17", tone: "violet" },
  { symbol: "EGFR", label: "Receptor kinase · chr7", tone: "sky" },
  { symbol: "BRAF", label: "MAPK signalling · chr7", tone: "amber" },
  { symbol: "ERBB2", label: "HER2 receptor · chr17", tone: "rose" },
];

const STAT_CARDS: Array<{
  key: string;
  label: string;
  icon: React.ReactNode;
  tint: string;
  format?: "count" | "text";
}> = [
  { key: "genes", label: "Genes resolved", icon: <Dna size={18} />, tint: "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300" },
  { key: "variants", label: "ClinVar variants", icon: <GitBranch size={18} />, tint: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300" },
  { key: "diseases", label: "Diseases", icon: <HeartPulse size={18} />, tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300" },
  { key: "pathways", label: "Reactome pathways", icon: <Activity size={18} />, tint: "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300" },
  { key: "therapeutics", label: "Drugs (ChEMBL)", icon: <Pill size={18} />, tint: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300" },
  { key: "chromosome_genes", label: "RefSeq Select genes", icon: <Layers size={18} />, tint: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300" },
];

export default function Dashboard() {
  const router = useRouter();
  const stats = useApiData<StatsResponse>(() => apiFetch("/meta/stats"), []);
  const ideogram = useApiData<IdeogramResponse>(() => apiFetch("/genome/ideogram"), []);
  const [q, setQ] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div className="space-y-10 pb-4 pt-6">
      {/* -------------------------------- Hero -------------------------------- */}
      <section className="relative overflow-hidden rounded-[2rem] border border-slate-200/70 bg-gradient-to-br from-white via-white to-teal-50/70 shadow-soft dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-40 dark:opacity-20" />
        <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/10" />
        <div className="relative grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/80 bg-white/80 px-3 py-1 text-xs font-semibold text-teal-700 shadow-sm dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300">
              <Sparkles size={13} /> Human genomics knowledge platform · GRCh38
            </span>
            <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight text-slate-900 dark:text-white sm:text-5xl">
              Explore the human genome, from{" "}
              <span className="text-gradient">chromosome to cure</span>.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Travel from a banded chromosome to a gene, its variants, associated diseases, pathways and
              therapeutics — with provenance, evidence level and uncertainty attached to every step.
            </p>

            <form onSubmit={submit} className="mt-6 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search genes, diseases, drugs…"
                  aria-label="Search GenomeAtlas"
                  className="input-base h-12 pl-11 text-base shadow-sm"
                />
              </div>
              <button type="submit" className="btn-primary h-12 px-6 text-base">
                Search <ArrowRight size={16} />
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span className="mr-1 font-medium">Try:</span>
              {POPULAR.map((p) => (
                <GeneLink
                  key={p.symbol}
                  symbol={p.symbol}
                  className="rounded-full border border-slate-200/80 bg-white/70 px-2.5 py-1 font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
                />
              ))}
              <Link
                href="/search?q=breast%20cancer"
                className="rounded-full border border-slate-200/80 bg-white/70 px-2.5 py-1 font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
              >
                breast cancer
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/chromosomes" className="btn-secondary">
                <Layers size={16} /> Explore chromosomes
              </Link>
              <Link href="/genes" className="btn-secondary">
                <Dna size={16} /> Browse disease-linked genes
              </Link>
              <GeneLink symbol="BRCA1" className="btn-secondary">
                <Dna size={16} /> Open a gene page
              </GeneLink>
              <Link href="/therapeutics" className="btn-secondary">
                <Pill size={16} /> Browse therapeutics
              </Link>
              <Link href="/infertility" className="btn-secondary">
                <Dna size={16} /> Male infertility genes
              </Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[520px]">
            <GenomeHeroArt className="h-auto w-full drop-shadow-sm" />
          </div>
        </div>

        {/* Stats strip */}
        <div className="relative border-t border-slate-200/70 bg-white/60 px-4 py-5 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/40 sm:px-8">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {STAT_CARDS.map((c) => (
              <div key={c.key} className="flex items-center gap-2.5 rounded-2xl border border-slate-200/70 bg-white/80 px-2.5 py-2.5 shadow-sm dark:border-slate-800 dark:bg-slate-900/60 sm:gap-3 sm:px-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:h-9 sm:w-9 ${c.tint}`}>{c.icon}</span>
                <div className="min-w-0">
                  {stats.data ? (
                    <div className="truncate text-lg font-bold leading-tight text-slate-900 dark:text-white">
                      {formatCount(stats.data.counts[c.key] ?? 0)}
                    </div>
                  ) : (
                    <div className="skeleton my-1 h-5 w-14" />
                  )}
                  <div className="text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">{c.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------- Journey ------------------------------- */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">Bidirectional navigation</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Follow the evidence, step by step
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-500 dark:text-slate-400">
              Every entity links to its neighbours. Start anywhere — a chromosome band, a gene symbol, a variant,
              a disease, a pathway or a drug — and move across the knowledge graph.
            </p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {JOURNEY.map((j) => (
            <Link
              key={j.title}
              href={j.href}
              className={`card card-hover group relative overflow-hidden bg-gradient-to-br p-5 ${j.tint}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] font-semibold tracking-widest text-teal-600/80 dark:text-teal-400/80">
                    STEP {j.step}
                  </span>
                  <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">{j.title}</h3>
                </div>
                <div className="flex h-24 w-32 shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  {j.art}
                </div>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{j.text}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 dark:text-teal-300">
                Explore <ChevronRight size={15} className="transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ---------------------------- Karyotype ------------------------------ */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/70 px-6 py-5 dark:border-slate-800">
          <div>
            <p className="eyebrow">Reference assembly · GRCh38</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              The human karyotype, illustrated
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              25 chromosomes drawn from real UCSC hg38 cytobands. Click any chromosome to open its ideogram and
              RefSeq Select genes.
            </p>
          </div>
          <Link href="/chromosomes" className="btn-secondary text-sm">
            Chromosome explorer <ArrowRight size={15} />
          </Link>
        </div>
        <div className="px-4 py-6 sm:px-6">
          {ideogram.loading ? (
            <div className="skeleton h-64 w-full" />
          ) : ideogram.error ? (
            <p className="text-sm text-rose-600 dark:text-rose-400">{ideogram.error}</p>
          ) : ideogram.data ? (
            <Ideogram ideogram={ideogram.data} />
          ) : null}
        </div>
      </section>

      {/* -------------------------- Popular genes ---------------------------- */}
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="eyebrow">Curated starting points</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Popular genes</h2>
          </div>
          <Link href="/search?q=cancer" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
            Search all genes <ArrowRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {POPULAR.map((g) => (
            <article key={g.symbol} className="card card-hover group flex flex-col items-center px-4 py-6 text-center">
              <ChromosomeGlyph tone={g.tone} className="h-24 w-auto transition-transform duration-300 group-hover:scale-105" />
              <GeneLink symbol={g.symbol} className="mt-3 text-lg font-bold tracking-tight text-slate-900 hover:text-teal-700 hover:underline dark:text-white dark:hover:text-teal-300" />
              <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{g.label}</span>
            </article>
          ))}
        </div>
      </section>

      {/* --------------------------- Recent genes ---------------------------- */}
      {stats.data?.recent?.genes?.length ? (
        <section>
          <div className="mb-4">
            <p className="eyebrow">Knowledge base activity</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Recently resolved genes</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.data.recent.genes.slice(0, 8).map((g: Record<string, unknown>) => (
              <article key={String(g.id)} className="card card-hover flex items-start gap-3 p-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md shadow-teal-600/20">
                  <Dna size={19} />
                </span>
                <div className="min-w-0">
                  <GeneLink symbol={String(g.symbol || g.id)} className="font-bold text-slate-900 hover:text-teal-700 hover:underline dark:text-white" />
                  <p className="line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {g.name ? String(g.name) : "Human gene"}
                  </p>
                  {g.chromosome ? (
                    <p className="mt-1 text-[11px] font-medium text-teal-700 dark:text-teal-300">Chromosome {String(g.chromosome)}</p>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* ------------------------ Accuracy principles ------------------------ */}
      <section className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: <ShieldCheck size={20} />,
            title: "Evidence is never flattened",
            text: "Gene–disease associations keep UniProt curated annotations separate from Ensembl aggregated phenotype evidence. ClinVar variant classifications stay variant-level.",
            tint: "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
          },
          {
            icon: <CircleQuestionMark size={20} />,
            title: "Uncertainty is visible",
            text: "Review stars, search-vs-aggregate count caveats, degraded-source warnings and provenance links accompany the data they describe.",
            tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
          },
          {
            icon: <FlaskConical size={20} />,
            title: "Investigational stays labelled",
            text: "ChEMBL max phase is a molecule-level property. Approved and investigational drugs are labelled explicitly and never presented as genotype-specific recommendations.",
            tint: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
          },
        ].map((f) => (
          <div key={f.title} className="card p-5">
            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${f.tint}`}>{f.icon}</span>
            <h3 className="mt-3 font-bold text-slate-900 dark:text-white">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{f.text}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
          <BadgeInfo size={14} className="text-teal-600 dark:text-teal-400" /> Connected sources
        </span>
        <span>MyGene.info</span>
        <span>Ensembl REST</span>
        <span>UniProtKB/Swiss-Prot</span>
        <span>NCBI ClinVar</span>
        <span>Reactome</span>
        <span>ChEMBL</span>
        <span>UCSC Genome Browser (hg38)</span>
      </div>

      <Disclaimer />
    </div>
  );
}
