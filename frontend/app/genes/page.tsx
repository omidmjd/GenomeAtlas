"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Dna, Search, ArrowLeft } from "lucide-react";
import { DISEASE_GENE_SYMBOLS } from "../../data/disease-gene-index";
import { GeneLink } from "../../components/GeneLink";

export default function GenomeGenesIndexPage() {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toUpperCase();
    return DISEASE_GENE_SYMBOLS.filter((symbol) => !needle || symbol.includes(needle));
  }, [query]);

  return (
    <main className="space-y-6 pb-10 pt-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"><ArrowLeft size={16} /> GenomeAtlas home</Link>
      <header className="rounded-3xl border border-teal-200/70 bg-gradient-to-br from-white to-teal-50 p-6 dark:border-teal-900 dark:from-slate-900 dark:to-teal-950/30 sm:p-8">
        <div className="flex items-center gap-3 text-teal-700 dark:text-teal-300"><Dna size={22} /><span className="text-xs font-bold uppercase tracking-[0.18em]">Genome · Disease-linked gene index</span></div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Disease-associated genes</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300">A searchable index of human gene symbols referenced across the GenomeAtlas cancer and male-infertility disease catalogues. Select a symbol to open its integrated gene page when data are available, or follow the NCBI fallback for genes not included in the static snapshot.</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">{DISEASE_GENE_SYMBOLS.length} unique gene symbols</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">Human · GRCh38 focus</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">Cancer + male infertility</span></div>
      </header>
      <label className="relative block"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search gene symbol (e.g. BRCA1, DNAH1, VHL)…" className="input-base h-12 w-full pl-10" aria-label="Search disease-associated genes" /></label>
      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-bold text-slate-900 dark:text-white">Genome gene index</h2><span className="chip">{filtered.length} shown</span></div>
        {filtered.length ? <div className="flex flex-wrap gap-2">{filtered.map((symbol) => <GeneLink key={symbol} symbol={symbol} className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm font-bold text-teal-700 shadow-sm transition hover:border-teal-400 hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-950 dark:text-teal-300 dark:hover:bg-teal-950" />)}</div> : <p className="py-8 text-center text-sm text-slate-500">No gene symbols match this search.</p>}
      </section>
      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">This index is a discovery catalogue, not a validated diagnostic panel. Gene–disease validity and variant pathogenicity must be assessed independently; a gene-level association does not make every variant pathogenic.</aside>
    </main>
  );
}
