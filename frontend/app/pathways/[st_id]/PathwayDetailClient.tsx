"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  ChevronRight,
  Dna,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Info,
  Sparkles,
} from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { useApiData } from "../../../lib/hooks";
import type { PathwayDetail } from "../../../lib/types";
import { DiseasePathwayBadge } from "../../../components/EvidenceBadge";
import { PageHeader } from "../../../components/PageHeader";
import { Disclaimer, EmptyState, ErrorState, LoadingState, ProvenanceList, SectionTitle } from "../../../components/States";
import { PathwaysArt, PathwayGlyph } from "../../../components/illustrations";
import { formatCount, formatDate, shortLabel } from "../../../lib/format";

interface LiteratureEntry {
  title?: string | null;
  url?: string | null;
  journal?: string | null;
  year?: number | string | null;
  [key: string]: unknown;
}

export default function PathwayDetailPage() {
  const params = useParams<{ st_id: string }>();
  const stId = String(params?.st_id || "");
  const result = useApiData<PathwayDetail>(() => apiFetch(`/pathways/${encodeURIComponent(stId)}`), [stId]);

  if (result.loading && !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="Reactome pathway"
          title="Loading pathway…"
          description="Fetching summary, literature, linked genes and diagram."
          back={{ href: "/pathways", label: "All pathways" }}
          art={<PathwaysArt className="h-36 w-auto" />}
        />
        <LoadingState label="Loading pathway…" />
      </div>
    );
  }

  if (result.error || !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="Reactome pathway"
          title="Pathway not found"
          description={`No Reactome pathway matched “${stId}”.`}
          back={{ href: "/pathways", label: "All pathways" }}
          art={<PathwaysArt className="h-36 w-auto" />}
        />
        <ErrorState title="Pathway not found" message={result.error || "This pathway is not in the local knowledge base."} />
      </div>
    );
  }

  const p = result.data;
  const summations = (p.summations || []).map((s) => (typeof s === "string" ? s : JSON.stringify(s))).filter(Boolean);
  const literature = (p.literature || []) as LiteratureEntry[];
  const genes = p.genes || [];

  return (
    <div className="space-y-6 pb-6 pt-6">
      <PageHeader
        back={{ href: "/pathways", label: "Pathway explorer" }}
        eyebrow={`Reactome pathway · ${p.species || "Homo sapiens"}`}
        title={p.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="chip mono">{p.st_id}</span>
            {p.is_in_disease ? <DiseasePathwayBadge /> : null}
            {p.release_date ? <span className="chip">Release {p.release_date}</span> : null}
            {p.last_updated ? (
              <span className="chip">
                <CalendarClock size={12} /> Updated {formatDate(p.last_updated)}
              </span>
            ) : null}
          </span>
        }
        art={<PathwaysArt className="h-36 w-auto sm:h-40" />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-6">
          {/* Summary */}
          <section className="card overflow-hidden">
            <div className="flex items-center gap-3 border-b border-slate-200/70 bg-gradient-to-r from-violet-50/80 via-white to-white px-5 py-4 dark:border-slate-800 dark:from-violet-950/30 dark:via-slate-900 dark:to-slate-900">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                <BookOpen size={17} />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Pathway summary</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Curated description text from Reactome</p>
              </div>
            </div>
            <div className="space-y-4 p-5">
              {summations.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">No summary text is available for this pathway.</p>
              ) : (
                summations.map((s, i) => (
                  <p key={i} className="whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {s}
                  </p>
                ))
              )}
            </div>
          </section>

          {/* Diagram */}
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                  <ImageIcon size={17} />
                </span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Reactome pathway diagram</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Molecular interaction diagram exported by Reactome</p>
                </div>
              </div>
              {p.reactome_url ? (
                <a href={p.reactome_url} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                  Open in Reactome <ArrowUpRight size={13} />
                </a>
              ) : null}
            </div>
            <div className="bg-gradient-to-b from-slate-50 to-white p-4 dark:from-slate-950/60 dark:to-slate-900 sm:p-5">
              {p.diagram_url ? <PathwayDiagram url={p.diagram_url} name={p.name} /> : <DiagramFallback name={p.name} />}
            </div>
          </section>

          {/* Genes */}
          <section>
            <SectionTitle
              title={`Linked genes in the local knowledge base (${formatCount(genes.length)})`}
              subtitle={p.genes_note || "Genes already linked to this pathway in the local knowledge base."}
              icon={<Dna size={18} />}
            />
            {genes.length === 0 ? (
              <EmptyState
                title="No local gene links yet"
                message="Explore a gene page whose Reactome annotations include this pathway to grow the local coverage."
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {genes.map((g) => (
                  <Link
                    key={g.id}
                    href={g.href || `/genes/${encodeURIComponent(g.symbol)}`}
                    className="card card-hover group flex items-center gap-3 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md shadow-teal-600/20">
                      <Dna size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">{g.symbol}</div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">{g.name || g.id}</div>
                    </div>
                    <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Literature */}
          {literature.length > 0 ? (
            <section className="card p-5">
              <SectionTitle
                title={`Key literature (${literature.length})`}
                subtitle="Selected publications cited by the Reactome pathway"
                icon={<FileText size={18} />}
              />
              <ol className="space-y-2.5">
                {literature.map((l, i) => {
                  const title = l.title ? String(l.title) : "Untitled reference";
                  const meta = [l.journal, l.year].filter(Boolean).join(" · ");
                  return (
                    <li key={i} className="flex items-start gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-[11px] font-bold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        {l.url ? (
                          <a href={String(l.url)} target="_blank" rel="noreferrer" className="text-sm font-semibold text-slate-800 hover:text-teal-700 hover:underline dark:text-slate-100 dark:hover:text-teal-300">
                            {title}
                          </a>
                        ) : (
                          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</span>
                        )}
                        {meta ? <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{meta}</p> : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ) : null}
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <section className="card p-5">
            <p className="eyebrow">Pathway facts</p>
            <dl className="mt-3 space-y-3 text-sm">
              <FactRow label="Reactome stable ID" value={p.st_id} mono />
              {p.db_id ? <FactRow label="Database ID" value={p.db_id} mono /> : null}
              <FactRow label="Species" value={p.species || "Homo sapiens"} />
              {p.release_date ? <FactRow label="Release date" value={String(p.release_date)} /> : null}
              {p.last_updated ? <FactRow label="Last updated" value={formatDate(p.last_updated)} /> : null}
              {p.doi ? <FactRow label="DOI" value={p.doi} mono /> : null}
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Disease pathway</dt>
                <dd className="mt-1">
                  {p.is_in_disease ? (
                    <DiseasePathwayBadge />
                  ) : (
                    <span className="text-sm text-slate-600 dark:text-slate-300">Not flagged as a disease pathway</span>
                  )}
                </dd>
              </div>
            </dl>
            {p.reactome_url ? (
              <a href={p.reactome_url} target="_blank" rel="noreferrer" className="btn-primary mt-4 w-full">
                Reactome record <ExternalLink size={14} />
              </a>
            ) : null}
          </section>

          {p.is_in_disease ? (
            <section className="rounded-2xl border border-violet-200/70 bg-violet-50/70 p-4 text-xs leading-relaxed text-violet-900 dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-200">
              <div className="mb-1.5 flex items-center gap-2 font-bold">
                <Sparkles size={14} /> Disease pathway
              </div>
              <p>
                Reactome curates this pathway as a disease pathway. The flag describes the pathway&rsquo;s role in disease
                biology, not a therapeutic claim or a diagnosis for any individual.
              </p>
            </section>
          ) : null}

          <section className="card flex items-start gap-3 p-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            <Info size={15} className="mt-0.5 shrink-0 text-sky-500" />
            <p>
              <span className="font-semibold text-slate-700 dark:text-slate-200">Coverage.</span> Gene lists reflect the
              local knowledge base and are expanded as gene pages are opened. Reactome diagrams are loaded from the Reactome
              Content Service.
            </p>
          </section>

          <div className="flex items-center justify-center rounded-2xl border border-slate-200/70 bg-white/60 p-4 dark:border-slate-800 dark:bg-slate-900/40">
            <PathwayGlyph className="h-24 w-auto" />
          </div>
        </aside>
      </div>

      <ProvenanceList provenance={p.provenance} warnings={p.warnings} notes={p.notes} sourceStatus={p.source_status} cache={p.cache} />
      <Disclaimer />
    </div>
  );
}

function FactRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</dt>
      <dd className={`mt-0.5 break-words text-slate-800 dark:text-slate-100 ${mono ? "mono text-xs" : "font-medium"}`}>{value}</dd>
    </div>
  );
}

function PathwayDiagram({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="space-y-2">
        <DiagramFallback name={name} />
        <p className="text-center text-[11px] text-slate-400">
          The diagram image could not be loaded from the Reactome Content Service (it may be temporarily unavailable).
        </p>
      </div>
    );
  }

  return (
    <figure className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={`Reactome pathway diagram for ${shortLabel(name, 80)}`}
        className="mx-auto max-h-[560px] w-auto max-w-full object-contain p-3"
        loading="lazy"
        onError={() => setFailed(true)}
      />
      <figcaption className="flex items-center justify-between gap-2 border-t border-slate-200/70 bg-slate-50/70 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Activity size={12} className="text-violet-500" /> Reactome Content Service diagram export
        </span>
        <span className="truncate font-mono">{shortLabel(url, 48)}</span>
      </figcaption>
    </figure>
  );
}

function DiagramFallback({ name }: { name: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
      <PathwayGlyph className="h-28 w-auto" />
      <div>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">Diagram preview unavailable</p>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          No diagram preview is available for “{shortLabel(name, 70)}”. The Reactome record may still host the full diagram.
        </p>
      </div>
    </div>
  );
}
