import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Dna } from "lucide-react";
import { INFERTILITY_GENES } from "../../../data/infertility-genes";

type Props = { params: Promise<{ symbol: string }> };

export function generateStaticParams() {
  return INFERTILITY_GENES.map((gene) => ({ symbol: gene.symbol }));
}

export async function generateMetadata({ params }: Props) {
  const { symbol } = await params;
  const gene = INFERTILITY_GENES.find((item) => item.symbol === symbol.toUpperCase());
  return { title: gene ? `${gene.symbol} | Male Infertility | GenomeAtlas` : "Gene not found | GenomeAtlas" };
}

export default async function InfertilityGeneDetailPage({ params }: Props) {
  const { symbol } = await params;
  const normalized = decodeURIComponent(symbol).toUpperCase();
  const gene = INFERTILITY_GENES.find((item) => item.symbol === normalized);
  if (!gene) notFound();

  const ncbi = `https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(`${gene.symbol}[Gene Name] AND Homo sapiens[Organism]`)}`;

  return (
    <main className="mx-auto max-w-4xl space-y-6 pb-12 pt-6">
      <Link href="/infertility" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"><ArrowLeft size={16} /> All male infertility genes</Link>
      <header className="rounded-3xl border border-teal-200/70 bg-gradient-to-br from-white to-teal-50 p-6 dark:border-teal-900 dark:from-slate-900 dark:to-teal-950/30 sm:p-8">
        <div className="flex items-center gap-3 text-teal-700 dark:text-teal-300"><Dna size={22} /><span className="text-xs font-bold uppercase tracking-[0.18em]">GenomeAtlas · Andrology genomics</span></div>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-900 dark:text-white">{gene.symbol}</h1>
        <p className="mt-2 text-lg font-semibold text-slate-700 dark:text-slate-200">{gene.phenotype}</p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold"><span className="rounded-full bg-white px-3 py-2 text-teal-800 dark:bg-slate-950 dark:text-teal-200">{gene.category}</span><span className="rounded-full bg-white px-3 py-2 text-slate-700 dark:bg-slate-950 dark:text-slate-200">{gene.inheritance}</span>{gene.evidenceLevel && <span className="rounded-full bg-sky-50 px-3 py-2 text-sky-700 dark:bg-sky-950 dark:text-sky-300">{gene.evidenceLevel}</span>}</div>
      </header>
      <section className="card space-y-3 p-6">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Clinical and biological context</h2>
        <p className="text-sm leading-7 text-slate-600 dark:text-slate-300">{gene.note}</p>{gene.evidenceLevel && <p className="text-xs text-slate-500 dark:text-slate-400">Evidence label reflects the cited gene–disease assessment; it is not a classification of any individual variant.</p>}
        <a href={ncbi} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">Open human NCBI Gene record <ExternalLink size={14} /></a>
      </section>
      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
        <strong>Evidence and interpretation.</strong> This page is a curated research index, not a diagnostic conclusion or a validated gene panel. Gene–disease validity, inheritance, penetrance and variant pathogenicity must be assessed independently using current clinical evidence, phenotype matching, segregation and genetic counselling. A gene-level association does not make every variant in that gene pathogenic.
      </aside>
    </main>
  );
}
