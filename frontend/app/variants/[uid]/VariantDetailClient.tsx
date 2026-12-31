"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowUpRight,
  ChevronRight,
  Dna,
  GitBranch,
  HeartPulse,
  Info,
  MapPin,
  ShieldExclamationPoint,
  ShieldCheck,
  FlaskConical,
  CalendarClock,
} from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { useApiData } from "../../../lib/hooks";
import type { Variant } from "../../../lib/types";
import { ClassificationBadge, ReviewStars } from "../../../components/EvidenceBadge";
import { LocusViewer } from "../../../components/LocusViewer";
import { PageHeader } from "../../../components/PageHeader";
import { Disclaimer, ErrorState, LoadingState, ProvenanceList } from "../../../components/States";
import { VariantPanelArt, VariantGlyph } from "../../../components/illustrations";
import { formatDate, shortLabel } from "../../../lib/format";
import { GeneLink } from "../../../components/GeneLink";

const GROUP_TONE: Record<string, { bar: string; glow: string; label: string; text: string }> = {
  pathogenic: {
    bar: "from-rose-500 to-red-500",
    glow: "bg-rose-400/30",
    label: "Pathogenic / Likely pathogenic",
    text: "text-rose-700 dark:text-rose-300",
  },
  vus: {
    bar: "from-amber-400 to-orange-400",
    glow: "bg-amber-300/30",
    label: "Uncertain significance",
    text: "text-amber-700 dark:text-amber-300",
  },
  benign: {
    bar: "from-emerald-500 to-teal-500",
    glow: "bg-emerald-400/30",
    label: "Benign / Likely benign",
    text: "text-emerald-700 dark:text-emerald-300",
  },
  conflicting: {
    bar: "from-orange-500 to-amber-500",
    glow: "bg-orange-400/30",
    label: "Conflicting classifications",
    text: "text-orange-700 dark:text-orange-300",
  },
};

export default function VariantPage() {
  const params = useParams<{ uid: string }>();
  const uid = String(params?.uid || "");
  const result = useApiData<Variant>(() => apiFetch(`/variants/${encodeURIComponent(uid)}`), [uid]);

  if (result.loading && !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="ClinVar variant"
          title="Resolving variant record…"
          description="Fetching the ClinVar variant summary and GRCh38 locus."
          art={<VariantPanelArt className="h-36 w-auto" />}
        />
        <LoadingState label="Loading variant…" />
      </div>
    );
  }

  if (result.error || !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="ClinVar variant"
          title={`Variant ${uid}`}
          description="We could not load this variant record."
          back={{ href: "/search", label: "Search GenomeAtlas" }}
          art={<VariantPanelArt className="h-36 w-auto" />}
        />
        <ErrorState title="Variant not found" message={result.error || `No ClinVar record matched “${uid}”.`} />
      </div>
    );
  }

  const v = result.data;
  const tone = GROUP_TONE[v.classification_group || ""] || {
    bar: "from-slate-400 to-slate-500",
    glow: "bg-slate-300/30",
    label: "Unclassified",
    text: "text-slate-600 dark:text-slate-300",
  };
  const positionLabel =
    v.position !== null && v.position !== undefined
      ? `chr${v.chromosome || "?"}:${v.position.toLocaleString()}${v.stop && v.stop !== v.position ? `–${v.stop.toLocaleString()}` : ""}`
      : "—";

  return (
    <div className="space-y-6 pb-6 pt-6">
      <PageHeader
        back={v.gene?.href ? { href: v.gene.href, label: v.gene.symbol ? `Back to ${v.gene.symbol}` : "Linked gene" } : { href: "/search", label: "Search" }}
        eyebrow={`ClinVar variant · ${v.assembly || "GRCh38"}`}
        title={<span className="break-words">{shortLabel(v.title || v.variation_name || v.accession || v.uid, 110)}</span>}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <ClassificationBadge classification={v.classification} classificationGroup={v.classification_group} />
            <ReviewStars stars={v.review_stars} />
            {v.accession ? <span className="chip mono">{v.accession}</span> : null}
            {v.band ? <span className="chip">Band {v.band}</span> : null}
          </span>
        }
        art={<VariantPanelArt className="h-36 w-auto sm:h-40" />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {/* Allele change illustration */}
          <section className="card overflow-hidden">
            <div className="relative flex flex-col items-center gap-4 border-b border-slate-200/70 bg-gradient-to-br from-white via-white to-rose-50/60 px-5 py-6 dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-rose-950/20 sm:flex-row sm:justify-between">
              <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-30 dark:opacity-15" />
              <div className="relative flex flex-wrap items-center gap-3">
                <div className="rounded-2xl border border-rose-200/80 bg-white/90 px-4 py-3 shadow-sm dark:border-rose-900/50 dark:bg-slate-900/80">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">cDNA change</div>
                  <div className="mono mt-1 text-xl font-bold text-rose-700 dark:text-rose-300">{v.cdna_change || "—"}</div>
                </div>
                <ChevronRight size={20} className="text-slate-300 dark:text-slate-600" />
                <div className="rounded-2xl border border-teal-200/80 bg-white/90 px-4 py-3 shadow-sm dark:border-teal-900/50 dark:bg-slate-900/80">
                  <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Protein change</div>
                  <div className="mono mt-1 max-w-[260px] truncate text-sm font-bold leading-6 text-teal-700 dark:text-teal-300" title={v.protein_change || ""}>
                    {shortLabel(v.protein_change || "—", 46)}
                  </div>
                </div>
              </div>
              <VariantGlyph className="relative h-24 w-auto shrink-0" />
            </div>
            <div className="grid gap-px bg-slate-200/70 dark:bg-slate-800 sm:grid-cols-2 lg:grid-cols-3">
              <Fact label="Accession" value={v.accession || "—"} mono />
              <Fact label="Variation name" value={shortLabel(v.variation_name || "—", 52)} />
              <Fact label="Molecular consequences" value={(v.consequences || []).join(", ") || "—"} />
              <Fact label="Genomic position" value={positionLabel} mono />
              <Fact label="Cytogenetic band" value={v.band || "—"} />
              <Fact label="Last evaluated" value={v.last_evaluated || "—"} />
            </div>
          </section>

          {/* Locus */}
          <section className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                <MapPin size={16} />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Genomic locus</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{v.assembly || "GRCh38"} coordinates from ClinVar</p>
              </div>
            </div>
            {v.position !== null && v.chromosome ? (
              <LocusViewer
                chromosome={v.chromosome}
                start={v.position}
                end={v.stop ?? v.position}
                band={v.band}
                title={`${v.uid} · ${positionLabel}`}
              />
            ) : (
              <p className="text-sm text-slate-500">Genomic coordinates are not available for this variant.</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {v.chromosome ? (
                <Link href={`/chromosomes/${encodeURIComponent(v.chromosome)}`} className="btn-secondary text-xs">
                  <Dna size={14} /> Chromosome {v.chromosome} ideogram
                </Link>
              ) : null}
              {v.genes?.map((g) => (
                <GeneLink key={g} symbol={g} className="btn-secondary text-xs">
                  <GitBranch size={14} /> {g} gene page
                </GeneLink>
              ))}
            </div>
          </section>

          {/* Conditions */}
          <section className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                <HeartPulse size={16} />
              </span>
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Reported conditions</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Conditions submitted to ClinVar alongside this variant &mdash; not a diagnosis.
                </p>
              </div>
            </div>
            {(v.conditions || []).length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No condition information was reported.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {v.conditions.map((c, i) => (
                  <li key={`${c.name}-${i}`} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="flex items-start gap-2">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-100">{c.name}</div>
                        {(c.xrefs || []).length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {c.xrefs.map((x, j) => (
                              <span key={j} className="mono rounded-md bg-white px-1.5 py-0.5 text-[10px] text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700">
                                {x.source ? `${x.source}:` : ""}
                                {x.id}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <section className="card relative overflow-hidden p-5">
            <div className={`pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full blur-2xl ${tone.glow}`} />
            <div className="relative">
              <p className="eyebrow">Aggregate classification</p>
              <div className={`mt-2 bg-gradient-to-r ${tone.bar} bg-clip-text text-2xl font-extrabold tracking-tight text-transparent`}>
                {tone.label}
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-700 dark:text-slate-200">{v.classification || "Not classified"}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <ReviewStars stars={v.review_stars} />
                {v.last_evaluated ? (
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                    <CalendarClock size={12} /> {formatDate(v.last_evaluated)}
                  </span>
                ) : null}
              </div>
              {v.review_status ? (
                <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-800/60 dark:text-slate-300 dark:ring-slate-700">
                  <span className="font-semibold">Review status:</span> {v.review_status}
                </p>
              ) : null}
              <div className="mt-4 grid gap-2">
                <a href={v.clinvar_url} target="_blank" rel="noreferrer" className="btn-primary w-full">
                  View on ClinVar <ArrowUpRight size={15} />
                </a>
                {v.gene?.href ? (
                  <Link href={v.gene.href} className="btn-secondary w-full">
                    <GitBranch size={15} /> Open {v.gene.symbol || "linked gene"}
                  </Link>
                ) : null}
              </div>
            </div>
          </section>

          {/* Linked gene */}
          <section className="card p-5">
            <p className="eyebrow">Linked gene</p>
            {v.gene?.href ? (
              <Link href={v.gene.href} className="group mt-2 flex items-center gap-3 rounded-2xl border border-slate-200/80 p-3 transition hover:border-teal-300 dark:border-slate-800 dark:hover:border-teal-700">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 text-white">
                  <GitBranch size={17} />
                </span>
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                    {v.gene.symbol || v.gene.id}
                  </div>
                  <div className="truncate text-xs text-slate-500 dark:text-slate-400">{v.gene.name || v.gene.id}</div>
                </div>
                <ChevronRight size={16} className="ml-auto shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
              </Link>
            ) : (
              <p className="mt-2 text-sm text-slate-500">No linked gene record.</p>
            )}
            {(v.genes || []).length > 1 ? (
              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Also mapped to: {(v.genes || []).join(", ")}</p>
            ) : null}
          </section>

          {/* Interpretation caveat */}
          <section className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="mb-1.5 flex items-center gap-2 font-bold">
              <Info size={14} /> How to read this classification
            </div>
            <p>
              {v.classification_group === "pathogenic" ? (
                <>
                  <ShieldExclamationPoint size={12} className="mr-1 inline" />
                  A pathogenic or likely pathogenic ClinVar classification describes this variant in relation to one or more
                  conditions. It is not a gene&ndash;disease validity assertion and does not imply any individual has a
                  condition.
                </>
              ) : v.classification_group === "vus" ? (
                <>
                  <Info size={12} className="mr-1 inline" />
                  A variant of uncertain significance has insufficient or conflicting evidence for classification. It should
                  not be treated as pathogenic or benign.
                </>
              ) : v.classification_group === "benign" ? (
                <>
                  <ShieldCheck size={12} className="mr-1 inline" />
                  A benign or likely benign classification means the variant is not expected to cause disease on its own; it
                  is still reported as found in ClinVar.
                </>
              ) : (
                <>
                  <FlaskConical size={12} className="mr-1 inline" />
                  Classifications are aggregate ClinVar submissions and can change as evidence accrues.
                </>
              )}
            </p>
          </section>
        </aside>
      </div>

      <ProvenanceList
        provenance={v.provenance}
        warnings={v.warnings}
        notes={(v as Variant & { notes?: string[] }).notes}
        sourceStatus={v.source_status}
      />
      <Disclaimer />
    </div>
  );
}

function Fact({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-white/90 px-4 py-3 dark:bg-slate-900/80">
      <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">{label}</div>
      <div className={`mt-0.5 break-words text-sm font-semibold text-slate-800 dark:text-slate-100 ${mono ? "mono" : ""}`}>{value}</div>
    </div>
  );
}
