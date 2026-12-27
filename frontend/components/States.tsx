import type { ReactNode } from "react";
import { ExternalLink, Info, TriangleExclamationPoint, Database, Clock } from "lucide-react";
import type { ProvenanceItem } from "../lib/types";
import { EmptyArt, ErrorArt, HelixLoader } from "./illustrations";

export function EmptyState({
  title = "Nothing here yet",
  message,
}: {
  title?: string;
  message: string;
}) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <EmptyArt className="h-24 w-auto" />
      <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">{message}</p>
    </div>
  );
}

export function ErrorState({ message, title = "Something went wrong" }: { message: string; title?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-rose-200/80 bg-rose-50/80 px-6 py-8 text-center dark:border-rose-900/60 dark:bg-rose-950/30">
      <ErrorArt className="h-24 w-auto" />
      <h3 className="text-base font-semibold text-rose-800 dark:text-rose-200">{title}</h3>
      <p className="max-w-lg text-sm text-rose-700/90 dark:text-rose-300/90">{message}</p>
    </div>
  );
}

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="card">
      <HelixLoader label={label} />
    </div>
  );
}

export function InlineLoading({ label = "Loading…" }: { label?: string }) {
  return <HelixLoader label={label} />;
}

export function Disclaimer() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm leading-relaxed text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
        <Info size={15} />
      </span>
      <p>
        <strong className="font-semibold">Scientific accuracy note.</strong> GenomeAtlas aggregates public research
        knowledge. Variant classifications follow the submitting laboratories and do not constitute gene–disease
        validity, and no individual patient diagnosis is provided.
      </p>
    </div>
  );
}

export function ProvenanceList({
  provenance,
  warnings,
  notes,
  sourceStatus,
  cache,
  title = "Data provenance & uncertainty",
}: {
  provenance?: ProvenanceItem[] | null;
  warnings?: string[] | null;
  notes?: string[] | null;
  sourceStatus?: string | null;
  cache?: { hit?: boolean; fetched_at?: string | null; [key: string]: unknown } | null;
  title?: string;
}) {
  const hasWarnings = !!(warnings && warnings.length > 0);
  const hasNotes = !!(notes && notes.length > 0);
  const hasProv = !!(provenance && provenance.length > 0);
  if (!hasWarnings && !hasNotes && !hasProv) return null;

  return (
    <section className="space-y-3">
      {hasWarnings ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200/80 bg-amber-50/80 p-4 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <TriangleExclamationPoint size={17} className="mt-0.5 shrink-0" />
          <div>
            <strong className="font-semibold">Warnings.</strong>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {warnings!.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {hasNotes ? (
        <div className="flex items-start gap-3 rounded-2xl border border-sky-200/80 bg-sky-50/70 p-4 text-sm text-sky-900 dark:border-sky-900/50 dark:bg-sky-950/30 dark:text-sky-200">
          <Info size={17} className="mt-0.5 shrink-0" />
          <div>
            <strong className="font-semibold">Notes on interpretation.</strong>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {notes!.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {sourceStatus === "degraded" ? (
        <p className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
          <TriangleExclamationPoint size={13} /> Source status: degraded (serving cached or partial data)
        </p>
      ) : null}

      {hasProv || cache?.fetched_at ? (
        <details className="card group px-4 py-3 text-sm open:pb-4" open={false}>
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 text-slate-600 dark:text-slate-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <Database size={14} />
            </span>
            <span className="font-semibold">{title}</span>
            {hasProv ? (
              <span className="text-xs text-slate-400 dark:text-slate-500">{provenance!.length} source{provenance!.length === 1 ? "" : "s"}</span>
            ) : null}
            {cache?.fetched_at ? (
              <span className="inline-flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                <Clock size={12} /> cached {typeof cache.fetched_at === "string" ? cache.fetched_at.slice(0, 19).replace("T", " ") : ""}
              </span>
            ) : null}
            <span className="ml-auto text-xs font-medium text-teal-700 group-open:hidden dark:text-teal-300">Show</span>
            <span className="ml-auto hidden text-xs font-medium text-teal-700 group-open:inline dark:text-teal-300">Hide</span>
          </summary>
          {hasProv ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {provenance!.map((p, i) => (
                <li key={i} className="flex items-start gap-2 rounded-xl border border-slate-200/70 bg-slate-50/60 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50">
                  <ExternalLink size={13} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-400" />
                  <div className="min-w-0">
                    {p.url ? (
                      <a href={p.url} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 hover:underline dark:text-teal-300">
                        {p.source}
                      </a>
                    ) : (
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{p.source}</span>
                    )}
                    {p.note ? <p className="text-slate-500 dark:text-slate-400">{p.note}</p> : null}
                    {p.retrieved_at ? (
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">retrieved {p.retrieved_at.slice(0, 19).replace("T", " ")}</p>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </details>
      ) : null}
    </section>
  );
}

export function SectionTitle({
  icon,
  title,
  subtitle,
  action,
}: {
  icon?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-900 dark:text-white sm:text-xl">
          {icon ? <span className="text-teal-600 dark:text-teal-400">{icon}</span> : null}
          {title}
        </h2>
        {subtitle ? <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
