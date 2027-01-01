"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Dna,
  FlaskConical,
  Info,
  Pill,
  Search,
  Target,
  X,
} from "lucide-react";
import { apiFetch } from "../../lib/api";
import { useApiData } from "../../lib/hooks";
import { formatCount } from "../../lib/format";
import { PageHeader } from "../../components/PageHeader";
import { ApprovalBadge } from "../../components/EvidenceBadge";
import { Disclaimer, EmptyState, ErrorState } from "../../components/States";
import { DrugGlyph, TherapeuticsArt } from "../../components/illustrations";
import { GeneLink } from "../../components/GeneLink";

interface TherapeuticListItem {
  chembl_id: string;
  name: string;
  max_phase: string | null;
  approval_status: string;
  phase_label: string | null;
  molecule_type: string | null;
  genes: Array<{ id: string; symbol: string; href: string }>;
  gene_count: number;
  href: string;
}

async function fetchAllTherapeutics(): Promise<TherapeuticListItem[]> {
  const items: TherapeuticListItem[] = [];
  let offset = 0;
  let total = Infinity;
  while (items.length < total && offset < 2000) {
    const page = await apiFetch<{ total: number; items: TherapeuticListItem[] }>("/therapeutics", {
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

type StatusFilter = "all" | "approved" | "investigational";

export default function TherapeuticsPage() {
  const result = useApiData<TherapeuticListItem[]>(() => fetchAllTherapeutics(), []);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [geneFilter, setGeneFilter] = useState<string>("all");

  const all = result.data || [];
  const approvedCount = useMemo(() => all.filter((d) => d.approval_status === "approved").length, [all]);
  const investigationalCount = all.length - approvedCount;

  const geneOptions = useMemo(() => {
    const map = new Map<string, string>();
    all.forEach((d) => (d.genes || []).forEach((g) => map.set(g.symbol, g.symbol)));
    return Array.from(map.values()).sort();
  }, [all]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((d) => {
      if (status !== "all" && d.approval_status !== status) return false;
      if (geneFilter !== "all" && !(d.genes || []).some((g) => g.symbol === geneFilter)) return false;
      if (needle) {
        const hay = `${d.name} ${d.chembl_id} ${(d.genes || []).map((g) => g.symbol).join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [all, q, status, geneFilter]);

  return (
    <div className="space-y-8 pb-6 pt-6">
      <PageHeader
        eyebrow="Therapeutic knowledge · ChEMBL"
        title="Therapeutics"
        description="ChEMBL compounds with recorded mechanisms of action against protein targets of genes in the local knowledge base. Approved drugs and investigational agents are labelled explicitly — a molecule-level max phase is not a recommendation for any genotype."
        art={<TherapeuticsArt className="h-36 w-auto sm:h-40" />}
      >
        <div className="flex flex-wrap gap-2">
          <span className="chip">
            <Pill size={13} className="text-sky-500" /> {formatCount(result.data ? all.length : null)} drugs
          </span>
          <span className="chip">
            <Check size={13} className="text-emerald-600 dark:text-emerald-400" /> {formatCount(result.data ? approvedCount : null)} approved
          </span>
          <span className="chip">
            <FlaskConical size={13} className="text-amber-600 dark:text-amber-400" /> {formatCount(result.data ? investigationalCount : null)} investigational
          </span>
        </div>
      </PageHeader>

      {/* Controls */}
      <section className="card flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by drug name, ChEMBL ID or gene…"
            aria-label="Filter therapeutics"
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
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { k: "all", label: `All (${all.length})` },
              { k: "approved", label: `Approved (${approvedCount})` },
              { k: "investigational", label: `Investigational (${investigationalCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.k}
              type="button"
              onClick={() => setStatus(f.k)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                status === f.k
                  ? "bg-gradient-to-r from-teal-600 to-sky-600 text-white shadow-md shadow-teal-600/20"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {f.label}
            </button>
          ))}
          <label className="sr-only" htmlFor="gene-filter">
            Filter by gene
          </label>
          <select
            id="gene-filter"
            value={geneFilter}
            onChange={(e) => setGeneFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 outline-none transition focus:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="all">All target genes</option>
            {geneOptions.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </section>

      {result.data ? (
        <p className="-mt-3 text-xs text-slate-500 dark:text-slate-400">
          Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{formatCount(filtered.length)}</span> of{" "}
          <span className="font-semibold text-slate-700 dark:text-slate-200">{formatCount(all.length)}</span> compounds
          {geneFilter !== "all" ? (
            <>
              {" "}
              targeting <span className="font-semibold text-teal-700 dark:text-teal-300">{geneFilter}</span>
            </>
          ) : null}
          .
        </p>
      ) : null}

      {result.loading && !result.data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="card p-5">
              <div className="skeleton h-5 w-20 rounded-full" />
              <div className="skeleton mt-3 h-5 w-3/4" />
              <div className="skeleton mt-2 h-3 w-1/2" />
              <div className="skeleton mt-5 h-6 w-full" />
            </div>
          ))}
        </div>
      ) : result.error && !result.data ? (
        <ErrorState title="Could not load therapeutics" message={result.error} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No compounds match your filters"
          message="Try another drug name or gene, or clear the approval-status filter."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((d) => {
            const approved = d.approval_status === "approved";
            return (
              <article
                key={d.chembl_id}
                className={`card card-hover group relative flex flex-col overflow-hidden p-5 ${
                  approved ? "" : "border-amber-200/70 dark:border-amber-900/40"
                }`}
              >
                <span
                  className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${
                    approved ? "from-emerald-500 via-teal-400 to-sky-400" : "from-amber-400 via-orange-400 to-rose-400"
                  }`}
                />
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      approved
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                        : "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                    }`}
                  >
                    {approved ? <Pill size={18} /> : <FlaskConical size={18} />}
                  </span>
                  <ApprovalBadge status={d.approval_status} />
                </div>

                <Link href={d.href || `/therapeutics/${d.chembl_id}`} className="mt-3 block">
                  <h2 className="line-clamp-2 text-base font-bold leading-snug text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">
                    {d.name}
                  </h2>
                </Link>
                <p className="mono mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                  {d.chembl_id}
                  {d.molecule_type ? ` · ${d.molecule_type}` : ""}
                </p>

                {d.phase_label ? (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <FlaskConical size={13} className="mt-0.5 shrink-0 text-slate-400" />
                    <span>{d.phase_label}</span>
                  </p>
                ) : null}

                <div className="mt-3">
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    <Target size={11} /> Target genes
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(d.genes || []).slice(0, 4).map((g) => (
                      <GeneLink
                        key={g.id}
                        symbol={g.symbol}
                        className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-inset ring-teal-200/80 transition hover:bg-teal-100 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-900"
                      >
                        <Dna size={10} /> {g.symbol}
                      </GeneLink>
                    ))}
                    {(d.genes || []).length > 4 ? (
                      <span className="text-[11px] text-slate-400">+{(d.genes || []).length - 4}</span>
                    ) : null}
                    {(d.genes || []).length === 0 ? <span className="text-[11px] text-slate-400">No local gene link</span> : null}
                  </div>
                </div>

                <Link
                  href={d.href || `/therapeutics/${d.chembl_id}`}
                  className="mt-auto flex items-center justify-between pt-4 text-xs font-semibold text-teal-700 dark:text-teal-300"
                >
                  <span>Mechanisms, indications &amp; targets</span>
                  <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                </Link>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="card flex flex-1 items-start gap-3 p-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <Info size={15} className="mt-0.5 shrink-0 text-amber-500" />
          <p>
            <span className="font-semibold text-slate-700 dark:text-slate-200">Investigational labelling.</span> ChEMBL max
            phase is a molecule-level property across indications, not specific to a gene or genotype. Investigational drugs
            are experimental and are not established therapy; nothing here is a treatment recommendation.
          </p>
        </div>
        <DrugGlyph className="hidden h-20 w-auto shrink-0 sm:block" />
      </div>

      <section className="space-y-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">Genitourinary oncology · gene-based medicines</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">Gene therapy &amp; oncolytic viral therapies</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            A separate, source-linked catalogue for engineered vectors that deliver genetic material or selectively replicate in tumour cells.
            These are not interchangeable with targeted small molecules, antibody-drug conjugates or ordinary immunotherapies.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <article className="card relative overflow-hidden p-5">
            <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">FDA-approved · United States</span>
              <span className="text-xs text-slate-500">Bladder · NMIBC</span>
            </div>
            <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">Nadofaragene firadenovec-vncg (Adstiladrin)</h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">Non-replicating adenoviral vector · IFNα2b gene delivery</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Delivers a gene encoding human interferon alfa-2b to bladder urothelial cells, producing transient local IFNα2b expression.
              Indicated for adults with high-risk BCG-unresponsive non-muscle-invasive bladder cancer with carcinoma in situ, with or without papillary tumours.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="text-xs font-semibold text-teal-700 underline dark:text-teal-300" href="https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5ca20ed4-da4f-463c-ac2a-ccd6ab3774fa" target="_blank" rel="noreferrer">Official prescribing information</a>
              <a className="text-xs font-semibold text-teal-700 underline dark:text-teal-300" href="https://www.cancer.gov/about-cancer/treatment/drugs/nadofaragene-firadenovec-vncg" target="_blank" rel="noreferrer">NCI drug summary</a>
            </div>
          </article>
          <article className="card relative overflow-hidden border-amber-200/70 p-5 dark:border-amber-900/40">
            <span className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">Investigational · Phase 3 programme</span>
              <span className="text-xs text-slate-500">Bladder · NMIBC</span>
            </div>
            <h3 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">Cretostimogene grenadenorepvec (CG0070)</h3>
            <p className="mt-1 text-xs font-semibold text-slate-500">Conditionally replicating oncolytic adenovirus · GM-CSF transgene</p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Engineered adenovirus designed to replicate preferentially in retinoblastoma–E2F pathway-altered tumour cells, lyse cancer cells
              and express GM-CSF to stimulate anti-tumour immunity. It remains investigational; clinical-trial participation is not equivalent to an approved treatment.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a className="text-xs font-semibold text-teal-700 underline dark:text-teal-300" href="https://clinicaltrials.gov/study/NCT04452591" target="_blank" rel="noreferrer">BOND-003 · NCT04452591</a>
              <a className="text-xs font-semibold text-teal-700 underline dark:text-teal-300" href="https://www.cancer.gov/publications/dictionaries/cancer-drug/def/cretostimogene-grenadenorepvec" target="_blank" rel="noreferrer">NCI mechanism summary</a>
            </div>
          </article>
        </div>
        <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-300">
          <strong className="text-slate-800 dark:text-slate-100">Scope note.</strong> As of this catalogue update, Adstiladrin is the clearly established FDA-approved gene-transfer product specifically for a urologic malignancy. Cretostimogene is an investigational oncolytic viral gene-based therapy. DNA vaccines and ordinary targeted drugs are intentionally not mislabeled as gene therapy.
        </div>
      </section>
      <Disclaimer />
    </div>
  );
}
