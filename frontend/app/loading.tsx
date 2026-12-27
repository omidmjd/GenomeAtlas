import { HelixLoader } from "../components/illustrations";

export default function Loading() {
  return (
    <div className="space-y-6 pb-6 pt-6">
      <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-teal-50/70 p-6 shadow-soft dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40 sm:p-8">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-40 dark:opacity-20" />
        <div className="relative max-w-xl space-y-3">
          <div className="skeleton h-3 w-32" />
          <div className="skeleton h-9 w-2/3" />
          <div className="skeleton h-4 w-full" />
          <div className="skeleton h-4 w-4/5" />
        </div>
      </div>
      <div className="card">
        <HelixLoader label="Loading GenomeAtlas…" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card p-5">
            <div className="skeleton h-9 w-9 rounded-xl" />
            <div className="skeleton mt-4 h-5 w-3/4" />
            <div className="skeleton mt-2 h-3 w-full" />
            <div className="skeleton mt-1.5 h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}
