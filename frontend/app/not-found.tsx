import Link from "next/link";
import { ArrowRight, Compass, Dna, Search } from "lucide-react";
import { NotFoundArt } from "../components/illustrations";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center px-4 pb-10 pt-10 text-center">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-[2rem] border border-slate-200/80 bg-gradient-to-br from-white via-white to-teal-50/70 p-8 shadow-soft dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40 sm:p-10">
        <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-40 dark:opacity-20" />
        <div className="relative flex flex-col items-center">
          <NotFoundArt className="h-52 w-auto" />
          <p className="eyebrow mt-4">Sequence not found</p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            This locus isn&rsquo;t on the map
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            The page you requested does not exist in GenomeAtlas. It may have moved, or the identifier may be incomplete.
            Try one of these entry points instead:
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-primary">
              <Compass size={16} /> Dashboard
            </Link>
            <Link href="/chromosomes" className="btn-secondary">
              <Dna size={16} /> Chromosomes
            </Link>
            <Link href="/search" className="btn-secondary">
              <Search size={16} /> Search <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
