"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Dna, ExternalLink, ArrowLeft } from "lucide-react";
import { GeneLink } from "../../components/GeneLink";
import { INFERTILITY_GENES } from "../../data/infertility-genes";

const GENES = INFERTILITY_GENES;
const CATEGORIES = ["All", ...Array.from(new Set(GENES.map((g) => g.category)))];

export default function InfertilityGenesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const filtered = useMemo(() => GENES.filter((g) =>
    (category === "All" || g.category === category) &&
    [g.symbol, g.phenotype, g.inheritance, g.note].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [query, category]);

  return (
    <main className="space-y-7 pb-10 pt-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"><ArrowLeft size={16} /> GenomeAtlas home</Link>
      <header className="rounded-3xl border border-teal-200/70 bg-gradient-to-br from-white to-teal-50 p-6 dark:border-teal-900 dark:from-slate-900 dark:to-teal-950/30 sm:p-8">
        <div className="flex items-center gap-3 text-teal-700 dark:text-teal-300"><Dna size={22} /><span className="text-xs font-bold uppercase tracking-[0.18em]">Andrology genomics</span></div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Male infertility genes</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300">A curated starting catalogue covering spermatogenesis, Y-chromosome microdeletions, sperm motility and morphology, fertilisation, ductal abnormalities and endocrine causes.</p>
        <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">{GENES.length} genes / gene symbols</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">GRCh38-compatible gene pages</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">Evidence-aware annotations</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">2025 systematic review integrated</span></div>
      </header>

      <section className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search gene, phenotype or inheritance…" className="input-base h-11 w-full pl-10" aria-label="Search infertility genes" /></label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-base h-11 sm:w-72" aria-label="Filter by gene category">{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      </section>

      <section className="card space-y-4 p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">Interactive gene network</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Select a gene node to explore</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Genes are grouped by biological role. Every gene symbol is an active link; on the static public site, genes without a locally generated detail page open their NCBI Gene record instead of showing a 404.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CATEGORIES.filter((c) => c !== "All").map((group) => {
            const members = filtered.filter((g) => g.category === group);
            if (members.length === 0) return null;
            return (
              <div key={group} className="rounded-2xl border border-teal-100 bg-teal-50/60 p-3 dark:border-teal-900/70 dark:bg-slate-900/70">
                <h3 className="text-xs font-bold leading-relaxed text-slate-700 dark:text-slate-200">{group}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {members.map((g) => (
                    <GeneLink
                      key={g.symbol}
                      symbol={g.symbol}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-bold text-teal-700 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-950 dark:text-teal-300 dark:hover:bg-teal-950"
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        {filtered.map((g) => (
          <article key={g.symbol} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><GeneLink symbol={g.symbol} className="text-xl font-bold tracking-tight text-teal-700 hover:underline dark:text-teal-300" /><p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{g.category}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{g.inheritance}</span>{g.evidenceLevel && <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700 dark:bg-sky-950 dark:text-sky-300">{g.evidenceLevel}</span>}</div>
            <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{g.phenotype}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{g.note}</p>
            <a href={`https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(g.symbol)}%5BGene%20Name%5D%20AND%20Homo%20sapiens%5BOrganism%5D`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">NCBI Gene <ExternalLink size={12} /></a>
          </article>
        ))}
      </section>
      {filtered.length === 0 && <p className="card p-8 text-center text-sm text-slate-500">No genes match this search.</p>}

      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
        <strong>Clinical interpretation note.</strong> This is a curated discovery catalogue, not a diagnostic panel or a claim that every listed gene has definitive clinical validity. Gene–disease validity, variant pathogenicity, inheritance, penetrance and phenotype must be assessed separately using current ClinGen/ClinVar/OMIM evidence and the patient's clinical context. Y-chromosome AZF deletions are structural findings and should not be inferred from single-gene sequencing alone. Genetic counselling is recommended before and after testing.
      </aside>
    </main>
  );
}
