"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleCheck,
  Dna,
  FlaskConical,
  Info,
  Pill,
  Target,
  TriangleExclamationPoint,
} from "lucide-react";
import { apiFetch } from "../../../lib/api";
import { useApiData } from "../../../lib/hooks";
import type { Drug } from "../../../lib/types";
import { ApprovalBadge } from "../../../components/EvidenceBadge";
import { PageHeader } from "../../../components/PageHeader";
import { Disclaimer, EmptyState, ErrorState, LoadingState, ProvenanceList, SectionTitle } from "../../../components/States";
import { DrugGlyph, TherapeuticsArt } from "../../../components/illustrations";
import { formatCount } from "../../../lib/format";

interface IndicationEntry {
  name?: string | null;
  mesh_id?: string | null;
  efo_id?: string | null;
  mesh_heading?: string | null;
  efo_term?: string | null;
  phase?: string | number | null;
  max_phase_for_ind?: string | number | null;
  [key: string]: unknown;
}

interface TargetEntry {
  gene_id?: string | null;
  symbol?: string | null;
  gene_href?: string | null;
  mechanism_of_action?: string | null;
  action_type?: string | null;
  target_chembl_id?: string | null;
  target_name?: string | null;
  direct_interaction?: boolean | null;
  disease_efficacy?: boolean | null;
  mechanism_refs?: string[];
}

function phaseNumber(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v));
  return Number.isFinite(n) ? n : null;
}

function phaseWord(n: number | null): string {
  if (n === null) return "—";
  if (n >= 4) return "Approved";
  if (n >= 3) return "Phase III";
  if (n >= 2) return "Phase II";
  if (n >= 1) return "Phase I";
  return "Preclinical / early";
}

const ACTION_STYLES: Record<string, string> = {
  INHIBITOR: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-900",
  ANTAGONIST: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-900",
  AGONIST: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900",
  ACTIVATOR: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900",
  MODULATOR: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-900",
  BINDING_AGENT: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-900",
  BLOCKER: "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:ring-orange-900",
};

export default function TherapeuticDetailPage() {
  const params = useParams<{ chembl_id: string }>();
  const id = String(params?.chembl_id || "");
  const result = useApiData<Drug>(() => apiFetch(`/therapeutics/${encodeURIComponent(id)}`), [id]);

  if (result.loading && !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="Therapeutic · ChEMBL"
          title="Loading therapeutic…"
          description="Resolving mechanisms, indications and protein targets."
          back={{ href: "/therapeutics", label: "All therapeutics" }}
          art={<TherapeuticsArt className="h-36 w-auto" />}
        />
        <LoadingState label="Loading therapeutic…" />
      </div>
    );
  }

  if (result.error || !result.data) {
    return (
      <div className="space-y-6 pt-6">
        <PageHeader
          eyebrow="Therapeutic · ChEMBL"
          title="Therapeutic not found"
          description={`No ChEMBL compound record matched “${id}”.`}
          back={{ href: "/therapeutics", label: "All therapeutics" }}
          art={<TherapeuticsArt className="h-36 w-auto" />}
        />
        <ErrorState title="Therapeutic not found" message={result.error || "This compound is not in the local knowledge base."} />
      </div>
    );
  }

  const d = result.data;
  const approved = d.approval_status === "approved";
  const indications = (d.indications || []) as IndicationEntry[];
  const targets = (d.targets || []) as TargetEntry[];
  const maxPhaseNum = phaseNumber(d.max_phase);
  const reached = maxPhaseNum === null ? -1 : Math.floor(maxPhaseNum);
  const chemblUrl = d.chembl_url || d.url;
  const notes = (d as Drug & { notes?: string[] }).notes;

  const stages = [
    { label: "Phase I", caption: "Safety / dosing", done: reached >= 1 },
    { label: "Phase II", caption: "Efficacy signals", done: reached >= 2 },
    { label: "Phase III", caption: "Confirmatory trials", done: reached >= 3 },
    { label: "Approved", caption: "Regulatory approval", done: reached >= 4 },
  ];

  return (
    <div className="space-y-6 pb-6 pt-6">
      <PageHeader
        back={{ href: "/therapeutics", label: "Therapeutic explorer" }}
        eyebrow={`Therapeutic · ChEMBL · ${d.molecule_type || "Molecule"}`}
        title={d.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <ApprovalBadge status={d.approval_status} />
            {d.phase_label ? <span className="chip">{d.phase_label}</span> : null}
            <span className="chip mono">{d.chembl_id}</span>
            {d.first_approval ? <span className="chip">First approval {d.first_approval}</span> : null}
            {d.withdrawn_flag ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-800 ring-1 ring-inset ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-900">
                <TriangleExclamationPoint size={12} /> Withdrawn
              </span>
            ) : null}
          </span>
        }
        art={<TherapeuticsArt className="h-36 w-auto sm:h-40" />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-6">
          {/* Development stage rail */}
          <section className="card overflow-hidden p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Clinical development stage</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Molecule-level ChEMBL max phase across all indications &mdash; not specific to any gene or genotype.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  approved
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                }`}
              >
                {approved ? <Check size={13} /> : <FlaskConical size={13} />}
                {approved ? "Approved" : "Investigational"} · {phaseWord(maxPhaseNum)}
              </span>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-4 hidden h-1 rounded-full bg-slate-200 dark:bg-slate-800 sm:block" />
              <div
                className="pointer-events-none absolute left-[12.5%] top-4 hidden h-1 rounded-full bg-gradient-to-r from-teal-500 via-sky-500 to-emerald-500 transition-all sm:block"
                style={{ width: `${Math.max(0, Math.min(3, reached - 1)) * 25}%` }}
              />
              {stages.map((s, i) => {
                const current = reached >= 1 && i === Math.min(3, reached - 1);
                return (
                  <div key={s.label} className="relative flex flex-col items-center text-center">
                    <span
                      className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                        s.done
                          ? "border-transparent bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md shadow-teal-600/25"
                          : "border-slate-300 bg-white text-slate-400 dark:border-slate-700 dark:bg-slate-900"
                      } ${current ? "ring-4 ring-teal-500/20" : ""}`}
                    >
                      {s.done ? <Check size={15} /> : i + 1}
                    </span>
                    <span className={`mt-2 text-xs font-bold ${s.done ? "text-slate-800 dark:text-slate-100" : "text-slate-400 dark:text-slate-500"}`}>
                      {s.label}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">{s.caption}</span>
                  </div>
                );
              })}
            </div>

            {!approved ? (
              <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <FlaskConical size={15} className="mt-0.5 shrink-0" />
                <p>
                  <span className="font-bold">Investigational agent.</span> This compound has not reached regulatory approval
                  at the molecule level in ChEMBL. It is experimental and is not established therapy.
                </p>
              </div>
            ) : null}
          </section>

          {/* Targets & mechanisms */}
          <section>
            <SectionTitle
              title={`Protein targets & mechanisms (${formatCount(targets.length)})`}
              subtitle="ChEMBL mechanism-of-action records against protein targets linked to genes in the local knowledge base."
              icon={<Target size={18} />}
            />
            {targets.length === 0 ? (
              <EmptyState
                title="No target mechanisms recorded"
                message="No mechanism-of-action record links this compound to a gene in the local knowledge base."
              />
            ) : (
              <div className="grid gap-4">
                {targets.map((t, i) => {
                  const actionKey = (t.action_type || "").toUpperCase().replace(/\s+/g, "_");
                  const actionClass = ACTION_STYLES[actionKey] || "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
                  return (
                    <article key={`${t.target_chembl_id || t.gene_id || i}`} className="card card-hover group overflow-hidden p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-start gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-md shadow-teal-600/20">
                            <Target size={19} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {t.gene_href ? (
                                <Link
                                  href={t.gene_href}
                                  className="inline-flex items-center gap-1.5 text-lg font-bold tracking-tight text-slate-900 hover:text-teal-700 dark:text-white dark:hover:text-teal-300"
                                >
                                  <Dna size={15} className="text-teal-600 dark:text-teal-400" />
                                  {t.symbol || t.gene_id}
                                </Link>
                              ) : (
                                <span className="text-lg font-bold text-slate-900 dark:text-white">{t.symbol || t.gene_id || "Target"}</span>
                              )}
                              {t.action_type ? (
                                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ring-1 ring-inset ${actionClass}`}>
                                  {t.action_type.replace(/_/g, " ")}
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{t.target_name || "Protein target"}</p>
                            {t.mechanism_of_action ? (
                              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                                <span className="font-semibold">Mechanism:</span> {t.mechanism_of_action}
                              </p>
                            ) : null}
                          </div>
                        </div>
                        {t.gene_href ? (
                          <Link href={t.gene_href} className="btn-secondary shrink-0 self-start text-xs">
                            Gene page <ChevronRight size={13} />
                          </Link>
                        ) : null}
                      </div>
                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3 text-[11px] dark:border-slate-800">
                        {t.target_chembl_id ? <span className="chip mono !py-0.5">Target {t.target_chembl_id}</span> : null}
                        {t.direct_interaction === true ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 font-semibold text-teal-700 ring-1 ring-inset ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-900">
                            <CircleCheck size={11} /> Direct interaction
                          </span>
                        ) : null}
                        {t.disease_efficacy === true ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 font-semibold text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-900">
                            <Check size={11} /> Disease efficacy
                          </span>
                        ) : null}
                        {(t.mechanism_refs || []).length > 0 ? (
                          <span className="text-slate-400">{(t.mechanism_refs || []).length} mechanism reference{(t.mechanism_refs || []).length === 1 ? "" : "s"}</span>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Indications */}
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                  <Pill size={17} />
                </span>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">Indications ({formatCount(indications.length)})</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">ChEMBL drug-indication records for this molecule</p>
                </div>
              </div>
            </div>
            {indications.length === 0 ? (
              <div className="p-5">
                <EmptyState title="No indications recorded" message="ChEMBL lists no drug-indication records for this compound." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-400 dark:bg-slate-950/40 dark:text-slate-500">
                    <tr>
                      <th className="px-5 py-2.5 font-semibold">Indication</th>
                      <th className="px-3 py-2.5 font-semibold">Identifiers</th>
                      <th className="px-5 py-2.5 text-right font-semibold">Max phase (indication)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indications.map((ind, i) => {
                      const name = String(ind.name || ind.mesh_heading || ind.efo_term || "Indication");
                      const indPhase = phaseNumber(ind.max_phase_for_ind);
                      return (
                        <tr key={`${name}-${i}`} className="border-t border-slate-200/70 dark:border-slate-800">
                          <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">{name}</td>
                          <td className="px-3 py-3">
                            <div className="flex flex-wrap gap-1.5">
                              {ind.mesh_id ? <span className="mono rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">{ind.mesh_id}</span> : null}
                              {ind.efo_id ? <span className="mono rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">{ind.efo_id}</span> : null}
                              {!ind.mesh_id && !ind.efo_id ? <span className="text-xs text-slate-400">—</span> : null}
                            </div>
                          </td>
                          <td className="px-5 py-3 text-right">
                            {indPhase !== null ? (
                              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                {phaseWord(indPhase)} ({indPhase.toFixed(1)})
                              </span>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-4">
          <section className="card p-5">
            <p className="eyebrow">Compound facts</p>
            <dl className="mt-3 space-y-3 text-sm">
              <Fact label="ChEMBL ID" value={d.chembl_id} mono />
              <Fact label="Molecule type" value={d.molecule_type || "—"} />
              <Fact label="Highest phase" value={phaseWord(maxPhaseNum)} />
              <Fact label="Approval status" value={approved ? "Approved" : "Investigational"} />
              <Fact label="First approval" value={d.first_approval ? String(d.first_approval) : "—"} />
              <Fact label="Indication class" value={d.indication_class || "—"} />
              <Fact label="Target count" value={String(d.target_count ?? targets.length)} />
              <Fact label="Withdrawn" value={d.withdrawn_flag ? "Yes" : "No"} />
            </dl>
            <div className="mt-4 grid gap-2">
              {chemblUrl ? (
                <a href={chemblUrl} target="_blank" rel="noreferrer" className="btn-primary w-full">
                  View on ChEMBL <ArrowUpRight size={15} />
                </a>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <div className="mb-1.5 flex items-center gap-2 font-bold">
              <Info size={14} /> Molecule-level labels only
            </div>
            <p>
              ChEMBL approval status and max phase describe the molecule across all indications. They do not mean the drug is
              approved for, or effective in, any particular gene-defined population or genotype. Investigational agents are
              not established therapy.
            </p>
          </section>

          <div className="flex items-center justify-center rounded-2xl border border-slate-200/70 bg-white/60 p-4 dark:border-slate-800 dark:bg-slate-900/40">
            <DrugGlyph className="h-24 w-auto" />
          </div>

          {notes && notes.length > 0 ? (
            <section className="card p-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              <p className="mb-1.5 font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Interpretation notes</p>
              <ul className="list-disc space-y-1.5 pl-4">
                {notes.map((n, i) => (
                  <li key={i}>{n}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </aside>
      </div>

      <ProvenanceList
        provenance={d.provenance}
        warnings={d.warnings}
        sourceStatus={(d as Drug & { source_status?: string }).source_status}
        cache={(d as Drug & { cache?: { hit?: boolean; fetched_at?: string | null } }).cache}
      />
      <Disclaimer />
    </div>
  );
}

function Fact({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-slate-200/70 pb-2 last:border-0 last:pb-0 dark:border-slate-800">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</dt>
      <dd className={`text-right text-slate-800 dark:text-slate-100 ${mono ? "mono text-xs" : "text-sm font-medium"}`}>{value}</dd>
    </div>
  );
}
