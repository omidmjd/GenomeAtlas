"use client";

import Link from "next/link";
import { ArrowRight, Dna, Layers, Ruler } from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useApiData } from "../../lib/hooks";
import type { Chromosome, IdeogramResponse } from "../../lib/types";
import { formatCount } from "../../lib/format";
import { Ideogram, MiniChromosome } from "../../components/Ideogram";
import { PageHeader } from "../../components/PageHeader";
import { ChromosomesArt } from "../../components/illustrations";
import { ErrorState, LoadingState } from "../../components/States";

export default function ChromosomesPage() {
  const result = useApiData<{ chromosomes: Chromosome[] }>(() => apiFetch("/chromosomes"), []);
  const ideogram = useApiData<IdeogramResponse>(() => apiFetch("/genome/ideogram"), []);

  return (
    <div className="space-y-8 pb-6 pt-6">
      <PageHeader
        eyebrow="Genome explorer · GRCh38"
        title="Chromosomes"
        description="Reference human chromosomes with G-banded cytogenetic ideograms and RefSeq Select gene models indexed from UCSC hg38."
        art={<ChromosomesArt className="h-36 w-auto sm:h-40" />}
      >
        <div className="flex flex-wrap gap-2">
          <span className="chip">
            <Layers size={13} className="text-teal-600 dark:text-teal-400" /> 25 chromosomes
          </span>
          <span className="chip">
            <Ruler size={13} className="text-indigo-500" /> GRCh38 assembly
          </span>
          <span className="chip">
            <Dna size={13} className="text-rose-500" /> RefSeq Select genes
          </span>
        </div>
      </PageHeader>

      {/* Karyotype illustration */}
      <section className="card overflow-hidden">
        <div className="border-b border-slate-200/70 px-6 py-5 dark:border-slate-800">
          <p className="eyebrow">Interactive karyotype</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white">Click a chromosome to explore</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Band positions are drawn to scale from real cytoband intervals. Hover for gene counts; click to open the
            full ideogram.
          </p>
        </div>
        <div className="px-4 py-6 sm:px-6">
          {ideogram.loading ? (
            <div className="skeleton h-72 w-full" />
          ) : ideogram.error ? (
            <ErrorState message={ideogram.error} />
          ) : ideogram.data ? (
            <Ideogram ideogram={ideogram.data} />
          ) : null}
        </div>
      </section>

      {/* Chromosome cards */}
      <section>
        <div className="mb-4">
          <p className="eyebrow">Reference chromosomes</p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white">Chromosome index</h2>
        </div>
        {result.loading ? (
          <LoadingState label="Loading chromosomes…" />
        ) : result.error ? (
          <ErrorState message={result.error} />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {(result.data?.chromosomes || []).map((c) => (
              <Link
                key={c.name}
                href={c.href || `/chromosomes/${c.slug}`}
                className="card card-hover group flex items-center gap-4 p-4"
              >
                <div className="flex h-24 w-10 shrink-0 items-center justify-center">
                  <MiniChromosome
                    bands={(ideogram.data?.chromosomes.find((x) => x.name === c.name)?.bands || [])}
                    length={c.length}
                    name={c.name}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                      {c.name}
                    </span>
                    <span className="truncate font-mono text-[10px] text-slate-400">{c.refseq_accession || "—"}</span>
                  </div>
                  <dl className="mt-2 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <div className="flex justify-between gap-2">
                      <dt>Length</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">
                        {c.length ? `${(c.length / 1_000_000).toFixed(1)} Mb` : "—"}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Cytobands</dt>
                      <dd className="font-semibold text-slate-700 dark:text-slate-200">{formatCount(c.band_count)}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>Genes</dt>
                      <dd className="font-semibold text-teal-700 dark:text-teal-300">{formatCount(c.gene_count)}</dd>
                    </div>
                  </dl>
                  <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 opacity-0 transition group-hover:opacity-100 dark:text-teal-300">
                    Open <ArrowRight size={12} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
