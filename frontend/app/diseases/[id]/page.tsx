"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Dna,
  ExternalLink,
  GitBranch,
  HeartPulse,
  Info,
  Layers,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { useApiData } from "../../../lib/hooks";
import type { DiseaseDetail } from "../../../lib/types";
import { ClassificationBadge, EvidenceLevelBadge, ReviewStars } from "../../../components/EvidenceBadge";
import { PageHeader } from "../../../components/PageHeader";
import { Disclaimer, EmptyState, ErrorState, LoadingState, ProvenanceList, SectionTitle } from "../../../components/States";
import { DiseasesArt } from "../../../components/illustrations";
import { formatCount, shortLabel } from "../../../lib/format";

function flattenExternalIds(obj: Record<string, unknown> | null | undefined): Array<{ key: string; value: string }> {
  if (!obj) return [];
  const out: Array<{ key: string; value: string }> = [];
  for (const [key, raw] of Object.entries(obj)) {
    if (raw === null || raw === undefined) continue;
    if (Array.isArray(raw)) {
      raw.forEach((v) => {
        if (v !== null && v !== undefined && String(v).trim()) out.push({ key, value: String(v) });
      });
    } else if (typeof raw === "object") {
      out.push({ key, value: JSON.stringify(raw) });
    } else if (String(raw).trim()) {
      out.push({ key, value: String(raw) });
    }
  }
  return out;
}

export default function DiseaseDetailPage() {
  const params = useParams<{ id: string }>();
  const id = String(params?.id || "");
  const result = useApiData<DiseaseDetail>(() => apiFetch(`/diseases/${encodeURIComponent(id)}`), [id]);

  if (result.loading && !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="Disease entity"
          title="Loading disease…"
          description="Resolving associated genes and evidence from the local knowledge base."
          back={{ href: "/diseases", label: "All diseases" }}
          art={<DiseasesArt className="h-36 w-auto" />}
        />
        <LoadingState label="Loading disease…" />
      </div>
    );
  }

  if (result.error || !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="Disease entity"
          title="Disease not found"
          description={`No disease record matched “${id}”.`}
          back={{ href: "/diseases", label: "All diseases" }}
          art={<DiseasesArt className="h-36 w-auto" />}
        />
        <ErrorState title="Disease not found" message={result.error || "This disease identifier is not in the local knowledge base."} />
      </div>
    );
  }

  const d = result.data;
  const curated = /uniprot/i.test(d.source || "");
  const extIds = flattenExternalIds(d.external_ids);
  const genes = d.genes || [];
  const variants = d.variants || [];

  return (
    <div className="space-y-6 pb-6 pt-6">
      <PageHeader
        back={{ href: "/diseases", label: "Disease explorer" }}
        eyebrow="Disease entity"
        title={d.name}
        description={
          <span className="space-y-2">
            {d.description ? <span className="block max-w-3xl">{d.description}</span> : null}
            <span className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset ${
                  curated
                    ? "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-900"
                    : "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
                }`}
              >
                {curated ? <ShieldCheck size={12} /> : <Layers size={12} />}
                {d.source}
              </span>
              <span className="chip">
                <Dna size={13} className="text-teal-600 dark:text-teal-400" /> {formatCount(d.gene_count)} associated {d.gene_count === 1 ? "gene" : "genes"}
              </span>
              {(d.sources || []).map((s) => (
                <span key={s} className="chip">{s}</span>
              ))}
            </span>
          </span>
        }
        art={<DiseasesArt className="h-36 w-auto sm:h-40" />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-6">
          {/* Evidence mix summary */}
          <section className="grid gap-3 sm:grid-cols-3">
            <SummaryTile
              icon={<ShieldCheck size={18} />}
              tint="bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"
              value={formatCount(genes.filter((g) => (g.evidence || []).some((e) => e.evidence_level === "curated" || e.evidence_type === "uniprot_curated_annotation")).length)}
              label="Genes with UniProt curated evidence"
            />
            <SummaryTile
              icon={<Layers size={18} />}
              tint="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              value={formatCount(genes.filter((g) => (g.evidence || []).some((e) => e.evidence_level !== "curated" && e.evidence_type !== "uniprot_curated_annotation")).length)}
              label="Genes with Ensembl aggregated evidence"
            />
            <SummaryTile
              icon={<GitBranch size={18} />}
              tint="bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
              value={formatCount(variants.length)}
              label="Cached ClinVar variants shown"
            />
          </section>

          {/* Associated genes */}
          <section>
            <SectionTitle
              title={`Associated genes (${formatCount(d.gene_count)})`}
              subtitle="Each gene lists the evidence types linking it to this disease — curated annotations and aggregated phenotype evidence stay distinct."
              icon={<Dna size={18} />}
            />
            {genes.length === 0 ? (
              <EmptyState
                title="No associated genes in the local knowledge base"
                message="No indexed gene currently links to this disease entity."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {genes.map((g) => (
                  <article key={g.id} className="card card-hover group relative flex flex-col overflow-hidden p-5">
                    <span className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-teal-500 to-sky-500" />
                    <div className="flex items-start justify-between gap-3 pl-2">
                      <div className="min-w-0">
                        <Link
                          href={g.href || `/genes/${encodeURIComponent(g.symbol)}`}
                          className="text-lg font-bold tracking-tight text-slate-900 hover:text-teal-700 dark:text-white dark:hover:text-teal-300"
                        >
                          {g.symbol}
                        </Link>
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{g.name || "—"}</p>
                      </div>
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md shadow-teal-600/20">
                        <Dna size={16} />
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 pl-2">
                      {g.chromosome ? (
                        <span className="chip !py-0.5 text-[11px]">
                          <MapPin size={11} className="text-teal-600 dark:text-teal-400" /> chr{g.chromosome}
                          {g.map_location ? ` · ${g.map_location}` : ""}
                        </span>
                      ) : null}
                      {g.biotype ? <span className="chip !py-0.5 text-[11px]">{g.biotype.replace(/_/g, " ")}</span> : null}
                    </div>

                    <div className="mt-4 space-y-2 pl-2">
                      {(g.evidence || []).length === 0 ? (
                        <p className="text-xs text-slate-400">No evidence details recorded.</p>
                      ) : (
                        (g.evidence || []).map((ev, i) => {
                          const annotations = (ev.details as Record<string, unknown> | undefined)?.annotations;
                          const srcs = (ev.sources as string[] | undefined) || [];
                          return (
                            <div key={i} className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/50">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <EvidenceLevelBadge level={String(ev.evidence_level || "")} type={String(ev.evidence_type || "")} />
                                {typeof annotations === "number" ? (
                                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">{annotations} annotations</span>
                                ) : null}
                              </div>
                              {srcs.length > 0 ? (
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Source: {srcs.join(", ")}</p>
                              ) : null}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <Link
                      href={g.href || `/genes/${encodeURIComponent(g.symbol)}`}
                      className="mt-4 inline-flex items-center gap-1 pl-2 text-xs font-semibold text-teal-700 dark:text-teal-300"
                    >
                      Open gene page <ChevronRight size={13} className="transition group-hover:translate-x-0.5" />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Variants */}
          <section className="card p-5">
            <SectionTitle
              title="ClinVar variants linked to this disease"
              subtitle="Only variants already cached for associated gene pages whose reported condition matches this disease name are shown."
              icon={<GitBranch size={18} />}
            />
            {variants.length === 0 ? (
              <div className="flex items-start gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-4 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400">
                <Info size={16} className="mt-0.5 shrink-0" />
                <p>{d.variants_note || "No matching cached ClinVar variants are available for this disease."}</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {variants.map((v) => (
                  <Link
                    key={v.uid}
                    href={v.href || `/variants/${v.uid}`}
                    className="group flex items-center gap-3 rounded-2xl border border-slate-200/80 p-3.5 transition hover:border-teal-300 hover:bg-teal-50/40 dark:border-slate-800 dark:hover:border-teal-700 dark:hover:bg-teal-950/20"
                  >
                    <span
                      className={`w-1.5 self-stretch rounded-full ${
                        v.classification_group === "pathogenic"
                          ? "bg-rose-500"
                          : v.classification_group === "benign"
                          ? "bg-emerald-500"
                          : "bg-amber-400"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-slate-800 group-hover:text-teal-700 dark:text-slate-100 dark:group-hover:text-teal-300">
                        {shortLabel(v.title || v.variation_name || v.accession || v.uid, 92)}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        {v.protein_change ? <span className="mono">{shortLabel(v.protein_change, 38)}</span> : null}
                        {v.accession ? <span className="mono">{v.accession}</span> : null}
                        {v.chromosome && v.position !== null ? (
                          <span className="mono">chr{v.chromosome}:{v.position.toLocaleString()}</span>
                        ) : null}
                      </div>
                    </div>
                    <ClassificationBadge classification={v.classification} classificationGroup={v.classification_group} showLabel={false} />
                    <ReviewStars stars={v.review_stars} />
                    <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-500" />
                  </Link>
                ))}
                <p className="pt-1 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">{d.variants_note}</p>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <section className="card p-5">
            <p className="eyebrow">Disease facts</p>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Source</dt>
                <dd className="mt-0.5 font-medium text-slate-800 dark:text-slate-100">{d.source}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Contributing databases</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {(d.sources || []).length > 0 ? (d.sources || []).map((s) => <span key={s} className="chip !py-0.5 text-[11px]">{s}</span>) : <span className="text-slate-400">—</span>}
                </dd>
              </div>
              {extIds.length > 0 ? (
                <div>
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">External identifiers</dt>
                  <dd className="mt-1.5 flex flex-wrap gap-1.5">
                    {extIds.map((x, i) => (
                      <span key={`${x.key}-${x.value}-${i}`} className="mono rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {x.value}
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">Internal ID</dt>
                <dd className="mono mt-0.5 break-all text-xs text-slate-500 dark:text-slate-400">{d.id}</dd>
              </div>
            </dl>
          </section>

          {(d.external_links || []).length > 0 ? (
            <section className="card p-5">
              <p className="eyebrow">External resources</p>
              <div className="mt-3 grid gap-2">
                {(d.external_links || []).map((l) => (
                  <a
                    key={l.url}
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center gap-2.5 rounded-xl border border-slate-200/80 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-800 dark:text-slate-200 dark:hover:border-teal-700 dark:hover:text-teal-300"
                  >
                    <ExternalLink size={13} className="shrink-0 text-teal-600 dark:text-teal-400" />
                    <span className="min-w-0 flex-1 truncate">{l.label}</span>
                    <ArrowUpRight size={13} className="shrink-0 text-slate-300 transition group-hover:text-teal-500" />
                  </a>
                ))}
              </div>
            </section>
          ) : null}

          <section className="rounded-2xl border border-teal-200/70 bg-teal-50/70 p-4 text-xs leading-relaxed text-teal-900 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-200">
            <div className="mb-1.5 flex items-center gap-2 font-bold">
              <BookOpen size={14} /> Reading gene–disease evidence
            </div>
            <ul className="list-disc space-y-1.5 pl-4">
              <li><span className="font-semibold">UniProt curated:</span> expert-reviewed disease comments in UniProtKB/Swiss-Prot; evidence level “curated”.</li>
              <li><span className="font-semibold">Ensembl aggregated:</span> phenotype annotations aggregated from sources such as OMIM morbid, Orphanet or GWAS; evidence level “aggregated”.</li>
              <li>Neither is a clinical diagnosis, and variant-level ClinVar classifications are separate from gene–disease validity.</li>
            </ul>
          </section>

          <div className="flex items-center gap-2 rounded-2xl border border-slate-200/70 bg-white/60 px-4 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
            <HeartPulse size={14} className="text-rose-500" />
            Looking for therapies? Open an associated gene and switch to its Therapeutics tab.
          </div>
        </aside>
      </div>

      <ProvenanceList provenance={d.provenance} warnings={d.warnings} notes={d.notes} sourceStatus={d.source_status} />
      <Disclaimer />
    </div>
  );
}

function SummaryTile({
  icon,
  tint,
  value,
  label,
}: {
  icon: React.ReactNode;
  tint: string;
  value: string;
  label: string;
}) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tint}`}>{icon}</span>
      <div className="min-w-0">
        <div className="text-xl font-bold leading-tight text-slate-900 dark:text-white">{value}</div>
        <div className="text-[11px] font-medium leading-snug text-slate-500 dark:text-slate-400">{label}</div>
      </div>
    </div>
  );
}
