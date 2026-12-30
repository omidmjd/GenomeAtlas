"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, ChevronRight, Dna, Layers, Ruler } from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { useApiData } from "../../../lib/hooks";
import type { ChromosomeDetail } from "../../../lib/types";
import { formatCount } from "../../../lib/format";
import { LocusViewer } from "../../../components/LocusViewer";
import { ChromosomeIdiogram } from "../../../components/ChromosomeIdiogram";
import { PageHeader } from "../../../components/PageHeader";
import { ChromosomesArt } from "../../../components/illustrations";
import { Disclaimer, EmptyState, ErrorState, LoadingState, ProvenanceList, SectionTitle } from "../../../components/States";

const PAGE_SIZE = 48;

export default function ChromosomeDetailPage() {
  const params = useParams<{ name: string }>();
  const name = String(params?.name || "");
  const result = useApiData<ChromosomeDetail>(() => apiFetch(`/chromosomes/${encodeURIComponent(name)}`), [name]);
  const [visible, setVisible] = useState(PAGE_SIZE);

  if (result.loading) return <div className="pt-6"><LoadingState label={`Loading chromosome ${name}…`} /></div>;
  if (result.error) {
    return (
      <div className="space-y-4 pt-6">
        <PageHeader
          eyebrow="Genome explorer"
          title={`Chromosome ${name}`}
          description="We could not load this chromosome."
          back={{ href: "/chromosomes", label: "All chromosomes" }}
          art={<ChromosomesArt className="h-36 w-auto" />}
        />
        <ErrorState message={result.error} />
      </div>
    );
  }
  if (!result.data) return null;
  const data = result.data;
  const genes = data.genes || [];
  const shown = genes.slice(0, visible);
  const lengthMb = data.length ? (data.length / 1_000_000).toFixed(1) : null;
  const spanStart = genes.length ? Math.min(...genes.map((g) => g.start)) : null;
  const spanEnd = genes.length ? Math.max(...genes.map((g) => g.end)) : null;

  return (
    <div className="space-y-8 pb-6 pt-6">
      <PageHeader
        back={{ href: "/chromosomes", label: "Chromosome explorer" }}
        eyebrow={`Reference chromosome · ${data.assembly || "GRCh38"}`}
        title={
          <span className="flex flex-wrap items-center gap-3">
            Chromosome {data.name}
            <span className="rounded-full bg-teal-100 px-3 py-1 text-sm font-semibold text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
              {formatCount(data.gene_count)} genes
            </span>
          </span>
        }
        description={
          <span className="flex flex-wrap gap-x-5 gap-y-1">
            <span className="mono">{data.refseq_accession || "—"}</span>
            {lengthMb ? <span>{lengthMb} Mb</span> : null}
            <span>{formatCount(data.bands?.length || 0)} cytobands</span>
          </span>
        }
        art={<ChromosomesArt className="h-36 w-auto sm:h-40" />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
        {/* Ideogram card */}
        <section className="card h-fit overflow-hidden lg:sticky lg:top-24">
          <div className="border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
            <p className="eyebrow">Cytogenetic ideogram</p>
            <h2 className="mt-0.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              G-banded chromosome {data.name}
            </h2>
          </div>
          <div className="bg-gradient-to-b from-white to-slate-50/80 px-2 py-3 dark:from-slate-900 dark:to-slate-950/60">
            <ChromosomeIdiogram name={data.name} bands={data.bands || []} length={data.length} className="mx-auto max-h-[560px] w-full" />
          </div>
          <dl className="grid grid-cols-2 gap-px border-t border-slate-200/70 bg-slate-200/70 text-sm dark:border-slate-800 dark:bg-slate-800">
            <Fact icon={<Ruler size={14} />} label="RefSeq accession" value={data.refseq_accession || "—"} mono />
            <Fact icon={<Layers size={14} />} label="Length" value={data.length ? `${data.length.toLocaleString()} bp` : "—"} />
            <Fact icon={<Dna size={14} />} label="Cytobands" value={formatCount(data.bands?.length || 0)} />
            <Fact icon={<Dna size={14} />} label="RefSeq Select genes" value={formatCount(data.gene_count)} />
          </dl>
        </section>

        {/* Genes + locus */}
        <div className="space-y-6">
          {spanStart !== null && spanEnd !== null ? (
            <section className="card p-5">
              <SectionTitle title="Locus overview" subtitle={`Span of the indexed gene models on chromosome ${data.name} (GRCh38)`} />
              <LocusViewer
                chromosome={data.name}
                start={spanStart}
                end={spanEnd}
                title={`${spanStart.toLocaleString()} – ${spanEnd.toLocaleString()} (first ${genes.length} genes)`}
              />
            </section>
          ) : null}

          <section>
            <SectionTitle
              title={`Genes on chromosome ${data.name}`}
              subtitle={`${formatCount(genes.length)} RefSeq Select gene models indexed${genes.length > shown.length ? ` · showing ${shown.length}` : ""}`}
            />
            {genes.length === 0 ? (
              <EmptyState
                title="No RefSeq Select gene models indexed"
                message={`No ncbiRefSeqSelect gene models were ingested for chromosome ${data.name}. Mitochondrial genes are curated separately in RefSeq.`}
              />
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {/* Chromosome pages list thousands of RefSeq gene models, while the
                      static snapshot only caches a handful of gene pages. Prefetching
                      them would fire hundreds of 404 requests on GitHub Pages. */}
                  {shown.map((g) => (
                    <Link
                      key={`${g.symbol}-${g.start}`}
                      href={`/genes/${encodeURIComponent(g.symbol)}`}
                      prefetch={false}
                      className="card card-hover group flex flex-col p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                            {g.symbol}
                          </div>
                          {g.refseq ? <div className="truncate font-mono text-[10px] text-slate-400">{g.refseq}</div> : null}
                        </div>
                        {g.cytoband ? (
                          <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:ring-indigo-900">
                            {g.cytoband}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="mono">
                          {(g.start / 1_000_000).toFixed(2)}–{(g.end / 1_000_000).toFixed(2)} Mb
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium">
                          {g.strand === -1 ? "− strand" : "+ strand"}
                          {g.exon_count ? <span className="text-slate-400">· {g.exon_count} exons</span> : null}
                        </span>
                      </div>
                      <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 opacity-0 transition group-hover:opacity-100 dark:text-teal-300">
                        Open gene page <ChevronRight size={12} />
                      </span>
                    </Link>
                  ))}
                </div>
                {genes.length > shown.length ? (
                  <div className="mt-4 flex justify-center">
                    <button type="button" onClick={() => setVisible((v) => v + PAGE_SIZE * 2)} className="btn-secondary">
                      Show more genes ({formatCount(genes.length - shown.length)} remaining) <ArrowRight size={15} />
                    </button>
                  </div>
                ) : null}
              </>
            )}
          </section>
        </div>
      </div>

      <ProvenanceList
        provenance={data.provenance}
        warnings={data.warnings}
        notes={(data as unknown as { notes?: string[] }).notes}
        sourceStatus={data.source_status}
      />
      <Disclaimer />
    </div>
  );
}

function Fact({ icon, label, value, mono = false }: { icon: React.ReactNode; label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-white/90 px-4 py-3 dark:bg-slate-900/80">
      <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
        {icon}
        {label}
      </dt>
      <dd className={`mt-0.5 break-words text-sm font-semibold text-slate-800 dark:text-slate-100 ${mono ? "mono text-xs" : ""}`}>{value}</dd>
    </div>
  );
}
