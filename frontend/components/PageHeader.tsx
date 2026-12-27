import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function PageHeader({
  eyebrow,
  title,
  description,
  art,
  children,
  back,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  art?: ReactNode;
  children?: ReactNode;
  back?: { href: string; label: string };
}) {
  return (
    <header className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-teal-50/70 shadow-soft dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40">
      <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-40 dark:opacity-20" />
      <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/15" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-indigo-300/20 blur-3xl dark:bg-indigo-500/15" />
      <div className="relative flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 max-w-3xl">
          {back ? (
            <Link
              href={back.href}
              className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300"
            >
              <ChevronRight size={13} className="rotate-180" />
              {back.label}
            </Link>
          ) : null}
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">{title}</h1>
          {description ? (
            <div className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">{description}</div>
          ) : null}
          {children ? <div className="mt-4">{children}</div> : null}
        </div>
        {art ? <div className="shrink-0 self-center md:self-auto">{art}</div> : null}
      </div>
    </header>
  );
}
