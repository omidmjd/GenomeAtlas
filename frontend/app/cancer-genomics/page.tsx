"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen, Dna, ExternalLink, Microscope, ShieldCheck } from "lucide-react";
import { PageHeader } from "../../components/PageHeader";

const geneGroups = [
  {
    title: "DNA repair and homologous recombination",
    description: "Genes frequently discussed in prostate cancer molecular profiling and DNA-repair biology.",
    genes: [
      { symbol: "BRCA2", role: "Homologous recombination repair" },
      { symbol: "BRCA1", role: "Homologous recombination repair" },
      { symbol: "ATM", role: "DNA-damage signalling" },
      { symbol: "PALB2", role: "BRCA complex partner" },
      { symbol: "CHEK2", role: "DNA-damage checkpoint" },
      { symbol: "CDK12", role: "Transcription and DNA repair" },
    ],
  },
  {
    title: "Tumour suppressors and cell-cycle control",
    description: "Genes involved in growth regulation, genomic stability and tumour progression.",
    genes: [
      { symbol: "TP53", role: "Tumour suppressor" },
      { symbol: "PTEN", role: "PI3K–AKT pathway regulation" },
      { symbol: "RB1", role: "Cell-cycle regulation" },
    ],
  },
  {
    title: "Mismatch repair",
    description: "Core mismatch-repair genes relevant to evaluating microsatellite instability and hereditary cancer biology.",
    genes: [
      { symbol: "MLH1", role: "Mismatch repair" },
      { symbol: "MSH2", role: "Mismatch repair" },
      { symbol: "MSH6", role: "Mismatch repair" },
      { symbol: "PMS2", role: "Mismatch repair" },
    ],
  },
];

const resources = [
  { name: "NCBI ClinVar", detail: "Variant submissions, classifications and review status", href: "https://www.ncbi.nlm.nih.gov/clinvar/" },
  { name: "NCI – Prostate Cancer Genetics", detail: "Patient-facing and professional cancer genetics information", href: "https://www.cancer.gov/types/prostate" },
  { name: "PubMed", detail: "Primary literature and systematic reviews", href: "https://pubmed.ncbi.nlm.nih.gov/?term=prostate+cancer+genomics" },
  { name: "COSMIC", detail: "Somatic mutation catalogue and cancer gene context", href: "https://cancer.sanger.ac.uk/cosmic" },
];

export default function CancerGenomicsPage() {
  return (
    <div className="space-y-8 pb-8 pt-6">
      <PageHeader
        eyebrow="Focused molecular exploration"
        title="Prostate cancer genomics"
        description="A gene-centred starting point for exploring prostate cancer biology, variant records, disease associations and therapeutic research across GenomeAtlas."
        art={<Dna className="h-32 w-32 text-teal-500/70" />}
      >
        <div className="flex flex-wrap gap-2">
          <span className="chip"><Microscope size={13} /> Research explorer</span>
          <span className="chip"><ShieldCheck size={13} /> Evidence-aware navigation</span>
        </div>
      </PageHeader>

      <section className="card flex flex-col gap-3 border-teal-200/80 bg-teal-50/50 p-5 dark:border-teal-900/60 dark:bg-teal-950/20 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-xs font-bold uppercase tracking-wide text-teal-700 dark:text-teal-300">Explore relationships</p><h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Open the interactive prostate cancer knowledge graph</h2><p className="mt-1 max-w-2xl text-sm text-slate-600 dark:text-slate-300">Combine selected gene networks and inspect source-linked variants, pathways, disease associations and drug records.</p></div>
        <Link href="/cancer-genomics/network" className="btn-primary shrink-0">Open evidence network <ArrowUpRight size={15} /></Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { title: "Gene discovery", body: "Open a gene record and review its annotations, transcripts and linked evidence.", icon: Dna },
          { title: "Variant evidence", body: "Where available, inspect ClinVar classifications and submitter review status.", icon: ShieldCheck },
          { title: "Pathways & targets", body: "Connect molecular biology with Reactome pathways and ChEMBL target records.", icon: Microscope },
        ].map((item) => {
          const Icon = item.icon;
          return <article key={item.title} className="card p-5"><Icon className="text-teal-600 dark:text-teal-300" size={21} /><h2 className="mt-3 font-bold text-slate-900 dark:text-white">{item.title}</h2><p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{item.body}</p></article>;
        })}
      </section>

      <section className="space-y-4">
        <div><p className="eyebrow">Gene catalogue</p><h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">Explore selected genes</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Select a gene to search the GenomeAtlas gene index. Availability depends on the active live API or static snapshot.</p></div>
        {geneGroups.map((group) => (
          <article key={group.title} className="card p-5">
            <h3 className="font-bold text-slate-900 dark:text-white">{group.title}</h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{group.description}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {group.genes.map((gene) => (
                <Link key={gene.symbol} href={`/search?q=${encodeURIComponent(gene.symbol)}`} className="group flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/70 p-3 transition hover:border-teal-300 hover:bg-teal-50/50 dark:border-slate-700 dark:bg-slate-950/40 dark:hover:border-teal-800">
                  <span><span className="block font-bold text-teal-700 dark:text-teal-300">{gene.symbol}</span><span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{gene.role}</span></span>
                  <ArrowUpRight size={16} className="text-slate-400 group-hover:text-teal-600" />
                </Link>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="card p-5">
        <div className="flex items-center gap-2"><BookOpen size={19} className="text-teal-600" /><h2 className="font-bold text-slate-900 dark:text-white">Primary evidence resources</h2></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {resources.map((resource) => <a key={resource.name} href={resource.href} target="_blank" rel="noreferrer" className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 p-3 transition hover:border-teal-300 dark:border-slate-700 dark:hover:border-teal-800"><span><span className="block text-sm font-semibold text-slate-900 dark:text-white">{resource.name}</span><span className="mt-1 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{resource.detail}</span></span><ExternalLink size={15} className="mt-0.5 shrink-0 text-slate-400" /></a>)}
        </div>
      </section>

      <aside className="rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-900/70 dark:bg-amber-950/20 dark:text-amber-200">
        <strong>Scope and limitations:</strong> This page is a research navigation index, not a clinical decision-support tool. Gene inclusion does not imply pathogenicity, actionability or treatment eligibility. Variant interpretation requires transcript/build context, current source review, phenotype and expert assessment. No patient-specific recommendation is provided.
      </aside>
    </div>
  );
}
