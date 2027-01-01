"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  Dna,
  HeartPulse,
  Layers,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useApiData } from "../../lib/hooks";
import { formatCount } from "../../lib/format";
import { PageHeader } from "../../components/PageHeader";
import { Disclaimer, EmptyState, ErrorState } from "../../components/States";
import { DiseasesArt } from "../../components/illustrations";
import { CancerDiseaseCatalog } from "../../components/CancerDiseaseCatalog";

interface DiseaseListItem {
  id: string;
  name: string;
  source: string;
  gene_count: number;
  has_description: boolean;
  href: string;
}

async function fetchAllDiseases(): Promise<DiseaseListItem[]> {
  const items: DiseaseListItem[] = [];
  let offset = 0;
  let total = Infinity;
  while (items.length < total && offset < 2000) {
    const page = await apiFetch<{ total: number; items: DiseaseListItem[] }>("/diseases", {
      params: { limit: 100, offset },
    });
    total = page.total;
    const batch = page.items || [];
    items.push(...batch);
    offset += 100;
    if (batch.length === 0) break;
  }
  return items;
}

type SourceFilter = "all" | "curated" | "aggregated";
type SortMode = "genes" | "az";

function isCurated(source: string): boolean {
  return /uniprot/i.test(source);
}

export default function DiseasesPage() {
  const result = useApiData<DiseaseListItem[]>(() => fetchAllDiseases(), []);
  const [q, setQ] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [sort, setSort] = useState<SortMode>("genes");

  const all = result.data || [];
  const curatedCount = useMemo(() => all.filter((d) => isCurated(d.source)).length, [all]);
  const aggregatedCount = all.length - curatedCount;

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = all.filter((d) => {
      if (sourceFilter === "curated" && !isCurated(d.source)) return false;
      if (sourceFilter === "aggregated" && isCurated(d.source)) return false;
      if (needle && !d.name.toLowerCase().includes(needle)) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      sort === "genes"
        ? b.gene_count - a.gene_count || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name)
    );
  }, [all, q, sourceFilter, sort]);

  return (
    <div className="space-y-8 pb-6 pt-6">
      <PageHeader
        eyebrow="Disease knowledge base"
        title="Diseases"
        description="Disease entities aggregated from expert-curated UniProtKB/Swiss-Prot disease comments and Ensembl phenotype annotations. Evidence classes are kept separate and never merged into a single certainty score."
        art={<DiseasesArt className="h-36 w-auto sm:h-40" />}
      >
        <div className="flex flex-wrap gap-2">
          <span className="chip">
            <HeartPulse size={13} className="text-rose-500" /> {formatCount(result.data ? all.length : null)} diseases
          </span>
          <span className="chip">
            <ShieldCheck size={13} className="text-teal-600 dark:text-teal-400" /> {formatCount(result.data ? curatedCount : null)} with UniProt curated evidence
          </span>
          <span className="chip">
            <Layers size={13} className="text-slate-500" /> {formatCount(result.data ? aggregatedCount : null)} Ensembl aggregated
          </span>
        </div>
      </PageHeader>

      <CancerDiseaseCatalog />

      {/* Controls */}
      <section className="card p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter diseases by name…"
              aria-label="Filter diseases"
              className="input-base pl-10 pr-9"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear filter"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { k: "all", label: "All sources" },
                { k: "curated", label: "UniProt curated" },
                { k: "aggregated", label: "Ensembl aggregated" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setSourceFilter(f.k)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  sourceFilter === f.k
                    ? "bg-gradient-to-r from-teal-600 to-sky-600 text-white shadow-md shadow-teal-600/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {f.label}
              </button>
            ))}
            <span className="mx-1 hidden h-6 w-px bg-slate-200 dark:bg-slate-700 sm:block" />
            <button
              type="button"
              onClick={() => setSort((s) => (s === "genes" ? "az" : "genes"))}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
            >
              Sort: {sort === "genes" ? "Most genes first" : "A → Z"}
            </button>
          </div>
        </div>
        {result.data ? (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{formatCount(filtered.length)}</span> of{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">{formatCount(all.length)}</span> diseases
            {q.trim() ? ` matching “${q.trim()}”` : ""}.
          </p>
        ) : null}
      </section>

      {result.loading && !result.data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="skeleton h-9 w-9 rounded-xl" />
              <div className="skeleton mt-4 h-5 w-3/4" />
              <div className="skeleton mt-2 h-3 w-1/2" />
              <div className="skeleton mt-5 h-3 w-1/3" />
            </div>
          ))}
        </div>
      ) : result.error && !result.data ? (
        <ErrorState title="Could not load diseases" message={result.error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No diseases match your filters"
          message="Try a different name, or clear the source filter to see all disease entities."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => {
            const curated = isCurated(d.source);
            return (
              <Link key={d.id} href={d.href} className="card card-hover group relative flex flex-col overflow-hidden p-5">
                <span
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                    curated ? "from-teal-500 to-emerald-400" : "from-slate-300 to-slate-400 dark:from-slate-700 dark:to-slate-600"
                  }`}
                />
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      curated
                        ? "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
                        : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                    }`}
                  >
                    {curated ? <BadgeCheck size={18} /> : <HeartPulse size={18} />}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${
                      curated
                        ? "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-900"
                        : "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                    }`}
                  >
                    {curated ? "UniProt curated" : "Ensembl aggregated"}
                  </span>
                </div>
                <h2 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                  {d.name}
                </h2>
                <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{d.source}</p>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    <Dna size={12} className="text-teal-600 dark:text-teal-400" />
                    {formatCount(d.gene_count)} {d.gene_count === 1 ? "gene" : "genes"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition group-hover:gap-1.5 dark:text-teal-300">
                    Explore <ArrowRight size={13} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-white/60 p-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
        <ChevronRight size={14} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-400" />
        <p>
          <span className="font-semibold text-slate-700 dark:text-slate-200">Evidence caveat.</span> A gene appearing under a
          disease means a curated or aggregated annotation links them in the source database. It does not establish clinical
          validity for any specific variant, and aggregated Ensembl phenotype evidence is generally lower confidence than
          expert-curated UniProt disease comments.
        </p>
      </div>
      <Disclaimer />
    </div>
  );
}
