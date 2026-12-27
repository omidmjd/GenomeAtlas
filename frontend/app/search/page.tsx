"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Dna,
  GitBranch,
  HeartPulse,
  MapPin,
  Pill,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useApiData } from "../../lib/hooks";
import type { SearchResponse } from "../../lib/types";
import { PageHeader } from "../../components/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "../../components/States";
import { SearchArt, SearchGlyph } from "../../components/illustrations";

const SUGGESTIONS: Array<{ q: string; label: string; href?: string }> = [
  { q: "BRCA1", label: "BRCA1" },
  { q: "TP53", label: "TP53" },
  { q: "EGFR", label: "EGFR" },
  { q: "BRAF", label: "BRAF" },
  { q: "ERBB2", label: "ERBB2" },
  { q: "breast cancer", label: "breast cancer" },
  { q: "melanoma", label: "melanoma" },
  { q: "DNA repair", label: "DNA repair" },
  { q: "kinase", label: "kinase" },
  { q: "apoptosis", label: "apoptosis" },
];

const TYPE_META: Record<string, { icon: React.ReactNode; tint: string; label: string }> = {
  disease: {
    icon: <HeartPulse size={16} />,
    tint: "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    label: "Diseases",
  },
  pathway: {
    icon: <Activity size={16} />,
    tint: "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
    label: "Pathways",
  },
  therapeutic: {
    icon: <Pill size={16} />,
    tint: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    label: "Therapeutics",
  },
  drug: {
    icon: <Pill size={16} />,
    tint: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    label: "Therapeutics",
  },
  variant: {
    icon: <GitBranch size={16} />,
    tint: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    label: "Variants",
  },
};

const FALLBACK_TYPE = {
  icon: <Dna size={16} />,
  tint: "bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
  label: "Other entities",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-6">
          <LoadingState label="Loading search…" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}

function SearchContent() {
  const params = useSearchParams();
  const router = useRouter();
  const q0 = params.get("q") || "";
  const [q, setQ] = useState(q0);
  const [debounced, setDebounced] = useState(q0);

  useEffect(() => {
    setQ(q0);
    setDebounced(q0);
  }, [q0]);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q.trim()), 320);
    return () => clearTimeout(t);
  }, [q]);

  const active = debounced.length >= 2;
  const result = useApiData<SearchResponse>(
    () => apiFetch("/search", { params: { q: debounced, limit: 10 } }),
    [debounced],
    active
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    if (term) router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const genes = result.data?.genes || [];
  const entities = result.data?.entities || [];

  const grouped = useMemo(() => {
    const map = new Map<string, typeof entities>();
    entities.forEach((e) => {
      const key = e.type || "other";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    });
    return Array.from(map.entries());
  }, [entities]);

  const total = (result.data?.counts?.genes || 0) + (result.data?.counts?.entities || 0);

  return (
    <div className="space-y-8 pb-6 pt-6">
      <PageHeader
        eyebrow="Global search"
        title="Search GenomeAtlas"
        description="Find genes, diseases, pathways, therapeutics and variants across the local knowledge base and MyGene.info."
        art={<SearchArt className="h-36 w-auto sm:h-40" />}
      >
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search genes, diseases, pathways, drugs…"
              aria-label="Search GenomeAtlas"
              autoFocus
              className="input-base h-12 pl-11 pr-10 text-base shadow-sm"
            />
            {q ? (
              <button
                type="button"
                onClick={() => setQ("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
              >
                <X size={15} />
              </button>
            ) : null}
          </div>
          <button type="submit" className="btn-primary h-12 px-6 text-base">
            Search <ArrowRight size={16} />
          </button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="mr-1 inline-flex items-center gap-1 font-medium">
            <Sparkles size={12} className="text-teal-500" /> Try:
          </span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s.q}
              type="button"
              onClick={() => {
                setQ(s.q);
                router.push(`/search?q=${encodeURIComponent(s.q)}`);
              }}
              className="rounded-full border border-slate-200/80 bg-white/70 px-2.5 py-1 font-semibold text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
            >
              {s.label}
            </button>
          ))}
        </div>
      </PageHeader>

      {!active ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
          <SearchGlyph className="h-28 w-auto" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Start typing to search</h2>
          <p className="max-w-md text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Enter at least two characters — a gene symbol (BRCA1), a disease name (breast cancer), a pathway keyword
            (apoptosis), a drug name, or a ClinVar variation.
          </p>
        </div>
      ) : result.loading && !result.data ? (
        <LoadingState label={`Searching for “${debounced}”…`} />
      ) : result.error && !result.data ? (
        <ErrorState title="Search failed" message={result.error} />
      ) : result.data ? (
        <div className={`space-y-8 transition ${result.loading ? "opacity-60" : ""}`}>
          <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-slate-900 dark:text-white">{total}</span> results for{" "}
            <span className="rounded-lg bg-teal-50 px-2 py-0.5 font-semibold text-teal-700 dark:bg-teal-950/50 dark:text-teal-300">
              “{result.data.query || debounced}”
            </span>
            <span className="chip">{result.data.counts.genes} genes</span>
            <span className="chip">{result.data.counts.entities} knowledge entities</span>
          </div>

          {total === 0 ? (
            <EmptyState
              title="No matches found"
              message={`Nothing matched “${result.data.query || debounced}”. Check the spelling, try a gene symbol such as BRCA1, or browse chromosomes, diseases, pathways and therapeutics.`}
            />
          ) : null}

          {/* Genes */}
          {genes.length > 0 ? (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                  <Dna size={16} />
                </span>
                <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">Genes</h2>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  {result.data.counts.genes}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {genes.map((g) => {
                  const symbol = String(g.symbol || "");
                  const href = String(g.href || `/genes/${encodeURIComponent(symbol)}`);
                  return (
                    <Link key={String(g.ensembl_id || symbol)} href={href} className="card card-hover group flex items-start gap-3 p-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md shadow-teal-600/20">
                        <Dna size={17} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">{symbol}</span>
                          {g.chromosome ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                              <MapPin size={10} /> chr{String(g.chromosome)}
                              {g.location ? ` · ${String(g.location)}` : ""}
                            </span>
                          ) : null}
                          {g.biotype ? <span className="chip !py-0.5 text-[10px]">{String(g.biotype).replace(/_/g, " ")}</span> : null}
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">{g.name ? String(g.name) : "Human gene"}</p>
                        {g.ensembl_id ? <p className="mono mt-1 text-[10px] text-slate-400">{String(g.ensembl_id)}</p> : null}
                      </div>
                      <ChevronRight size={16} className="mt-1 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
                    </Link>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Entities grouped by type */}
          {grouped.map(([type, items]) => {
            const meta = TYPE_META[type] || FALLBACK_TYPE;
            return (
              <section key={type}>
                <div className="mb-3 flex items-center gap-2">
                  <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${meta.tint}`}>{meta.icon}</span>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">{meta.label}</h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {items.length}
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map((e, i) => (
                    <Link
                      key={`${e.type}-${e.id}-${i}`}
                      href={e.href}
                      className="card card-hover group flex items-center gap-3 p-4"
                    >
                      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.tint}`}>{meta.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                          {e.label}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                          {e.sublabel || e.type}
                          {e.id ? <span className="mono ml-2 text-[10px] text-slate-400">{e.id}</span> : null}
                        </div>
                      </div>
                      <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}

          {(result.data.warnings || []).length > 0 ? (
            <div className="space-y-2">
              {result.data.warnings.map((w, i) => (
                <p key={i} className="rounded-2xl border border-amber-200/80 bg-amber-50/80 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
                  {w}
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
