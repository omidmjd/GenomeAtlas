"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  Dna,
  FileSearch,
  Network,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";

const researchLinks = [
  { title: "Genome & chromosomes", description: "Explore GRCh38 chromosomes, cytobands and RefSeq gene models.", href: "/chromosomes", icon: Dna },
  { title: "Gene and variant discovery", description: "Investigate gene records, transcripts and ClinVar variant evidence.", href: "/search?q=BRCA1", icon: FileSearch },
  { title: "Prostate cancer genomics", description: "Explore selected DNA-repair, tumour-suppressor and mismatch-repair genes.", href: "/cancer-genomics", icon: Dna },
  { title: "Pathways and networks", description: "Follow gene relationships through Reactome pathways and knowledge graphs.", href: "/pathways", icon: Network },
];

const clinicalLinks = [
  { title: "Gene–disease evidence", description: "Review curated and aggregated gene–disease associations with their evidence labels.", href: "/diseases", icon: ShieldCheck },
  { title: "Variant evidence", description: "Inspect ClinVar classifications, review status and linked conditions on gene pages.", href: "/genes/BRCA1", icon: Activity },
  { title: "Therapeutic landscape", description: "Explore ChEMBL targets, mechanisms and approved or investigational status.", href: "/therapeutics", icon: Pill },
];

function WorkspaceCard({
  title,
  description,
  href,
  icon: Icon,
}: {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-teal-700"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900 dark:text-white">{title}</span>
        <span className="mt-1 block text-sm leading-relaxed text-slate-600 dark:text-slate-300">{description}</span>
      </span>
      <ArrowRight size={16} className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-teal-600" />
    </Link>
  );
}

export default function WorkspacesPage() {
  return (
    <div className="space-y-8 pb-8 pt-8">
      <section className="max-w-3xl">
        <p className="eyebrow">Choose your workflow</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          Explore genomics from two perspectives
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          GenomeAtlas brings research discovery and clinical evidence review into one connected knowledge platform.
          Choose a starting point below; both workspaces use the same underlying records and source provenance.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="card overflow-hidden p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <BookOpen size={23} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-violet-600 dark:text-violet-300">Research mode</p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Discover and connect</h2>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Start with a chromosome, gene or variant, then trace molecular functions, disease associations and biological pathways.
          </p>
          <div className="mt-5 space-y-3">
            {researchLinks.map((item) => <WorkspaceCard key={item.title} {...item} />)}
          </div>
        </section>

        <section className="card overflow-hidden p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
              <Stethoscope size={23} />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-teal-600 dark:text-teal-300">Clinical evidence mode</p>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Review the evidence</h2>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Review variant classifications, gene–disease evidence and therapeutic research while keeping source, review status and uncertainty visible.
          </p>
          <div className="mt-5 space-y-3">
            {clinicalLinks.map((item) => <WorkspaceCard key={item.title} {...item} />)}
          </div>
        </section>
      </div>

      <aside className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-200">
        <strong>Important:</strong> Clinical Evidence mode is an evidence-navigation and educational workspace, not a medical device.
        It does not interpret an individual patient's results or provide diagnosis or treatment recommendations.
      </aside>
    </div>
  );
}
