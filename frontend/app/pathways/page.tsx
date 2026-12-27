"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Dna,
  Image as ImageIcon,
  Info,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useApiData } from "../../lib/hooks";
import { formatCount } from "../../lib/format";
import type { Pathway } from "../../lib/types";
import { PageHeader } from "../../components/PageHeader";
import { DiseasePathwayBadge } from "../../components/EvidenceBadge";
import { Disclaimer, EmptyState, ErrorState } from "../../components/States";
import { PathwaysArt, PathwayGlyph } from "../../components/illustrations";

interface PathwayListItem extends Pathway {
  gene_count: number;
  has_diagram: boolean;
}

async function fetchAllPathways(): Promise<PathwayListItem[]> {
  const items: PathwayListItem[] = [];
  let offset = 0;
  let total = Infinity;
  while (items.length < total && offset < 2000) {
    const page = await apiFetch<{ total: number; items: PathwayListItem[] }>("/pathways", {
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

export default function PathwaysPage() {
  const result = useApiData<PathwayListItem[]>(() => fetchAllPathways(), []);
  const [q, setQ] = useState("");
  const [onlyDisease, setOnlyDisease] = useState(false);

  const all = result.data || [];
  const diseaseCount = useMemo(() => all.filter((p) => p.is_in_disease).length, [all]);
  const linkedGenes = useMemo(() => all.reduce((sum, p) => sum + (p.gene_count || 0), 0), [all]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((p) => {
      if (onlyDisease && !p.is_in_disease) return false;
      if (needle) {
        const hay = `${p.name} ${p.st_id} ${p.db_id || ""}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [all, q, onlyDisease]);

  return (
    <div className="space-y-8 pb-6 pt-6">
      <PageHeader
        eyebrow="Reactome pathway knowledge"
        title="Pathways"
        description="Human biological pathways annotated to genes in the local knowledge base via Reactome's protein mapping. Disease-flagged pathways follow Reactome curation and are labelled explicitly."
        art={<PathwaysArt className="h-36 w-auto sm:h-40" />}
      >
        <div className="flex flex-wrap gap-2">
          <span className="chip">
            <Activity size={13} className="text-violet-500" /> {formatCount(result.data ? all.length : null)} pathways
          </span>
          <span className="chip">
            <Sparkles size={13} className="text-rose-500" /> {formatCount(result.data ? diseaseCount : null)} flagged as disease pathways
          </span>
          <span className="chip">
            <Dna size={13} className="text-teal-600 dark:text-teal-400" /> {formatCount(result.data ? linkedGenes : null)} local gene links
          </span>
        </div>
      </PageHeader>

      {/* Controls */}
      <section className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter pathways by name or Reactome ID…"
            aria-label="Filter pathways"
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
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyDisease(false)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              !onlyDisease
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            All pathways
          </button>
          <button
            type="button"
            onClick={() => setOnlyDisease(true)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              onlyDisease
                ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/20"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            Disease pathways
          </button>
        </div>
        {result.data ? (
          <span className="text-xs text-slate-500 dark:text-slate-400 sm:ml-2">
            {formatCount(filtered.length)} shown
          </span>
        ) : null}
      </section>

      {result.loading && !result.data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="skeleton h-4 w-24" />
              <div className="skeleton mt-3 h-5 w-full" />
              <div className="skeleton mt-2 h-5 w-2/3" />
              <div className="skeleton mt-6 h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : result.error && !result.data ? (
        <ErrorState title="Could not load pathways" message={result.error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No pathways match your filters"
          message="Try a different pathway name or Reactome stable ID, or switch off the disease-pathway filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => (
            <Link key={p.st_id} href={p.href || `/pathways/${p.st_id}`} className="card card-hover group relative flex flex-col overflow-hidden p-5">
              <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-violet-500 via-indigo-400 to-sky-400" />
              <div className="flex items-start justify-between gap-2">
                <span className="mono text-[11px] font-semibold text-slate-400 dark:text-slate-500">{p.st_id}</span>
                {p.is_in_disease ? <DiseasePathwayBadge /> : null}
              </div>
              <div className="mt-3 flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 transition group-hover:scale-105 dark:bg-violet-950/60 dark:text-violet-300">
                  <Activity size={18} />
                </span>
                <h2 className="line-clamp-3 text-[15px] font-bold leading-snug text-slate-900 group-hover:text-violet-700 dark:text-white dark:group-hover:text-violet-300">
                  {p.name}
                </h2>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium dark:bg-slate-800">{p.species || "Homo sapiens"}</span>
                {p.db_id ? <span className="mono rounded-md bg-slate-100 px-2 py-0.5 dark:bg-slate-800">db {p.db_id}</span> : null}
                {p.has_diagram ? (
                  <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-medium text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                    <ImageIcon size={11} /> diagram
                  </span>
                ) : null}
              </div>
              <div className="mt-auto flex items-center justify-between pt-4">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Dna size={13} className="text-teal-600 dark:text-teal-400" />
                  {formatCount(p.gene_count)} local {p.gene_count === 1 ? "gene" : "genes"}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 transition group-hover:gap-1.5 dark:text-violet-300">
                  Open <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="card flex flex-1 items-start gap-3 p-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <Info size={15} className="mt-0.5 shrink-0 text-violet-500" />
          <p>
            <span className="font-semibold text-slate-700 dark:text-slate-200">Coverage note.</span> Gene links reflect the
            pathways already stored in the local knowledge base and grow as more gene pages are explored. A small gene count
            is a coverage limitation, not evidence that a pathway has few participants.
          </p>
        </div>
        <PathwayGlyph className="hidden h-20 w-auto shrink-0 sm:block" />
      </div>
      <Disclaimer />
    </div>
  );
}
