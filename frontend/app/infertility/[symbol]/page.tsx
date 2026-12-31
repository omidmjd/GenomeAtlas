import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Dna, Network, GitBranch, Activity, Database } from "lucide-react";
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

  const geneQuery = encodeURIComponent(gene.symbol + "[Gene Name] AND Homo sapiens[Organism]");
  const ncbi = "https://www.ncbi.nlm.nih.gov/gene/?term=" + geneQuery;
  const clinvar = "https://www.ncbi.nlm.nih.gov/clinvar/?term=" + encodeURIComponent(gene.symbol + "[gene]");
  const reactome = "https://reactome.org/content/query?q=" + encodeURIComponent(gene.symbol);
  const ensembl = "https://www.ensembl.org/Homo_sapiens/Search/Results?q=" + encodeURIComponent(gene.symbol);
  const hasLiveBackend = process.env.NEXT_PUBLIC_STATIC_API !== "1";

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
        <div className="grid gap-3 sm:grid-cols-2">
          <SourceLink href={ncbi} icon={<Database size={16} />} title="NCBI Gene" description="Gene identity, genomic location and reference records" />
          <SourceLink href={clinvar} icon={<GitBranch size={16} />} title="ClinVar" description="Search gene-linked clinical variant submissions" />
          <SourceLink href={reactome} icon={<Activity size={16} />} title="Reactome" description="Molecular pathways and biological processes" />
          <SourceLink href={ensembl} icon={<Dna size={16} />} title="Ensembl" description="Genome coordinates, transcripts and gene models" />
        </div>
        {hasLiveBackend ? (
          <Link href={"/gene?identifier=" + encodeURIComponent(gene.symbol)} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-sky-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-teal-600/20 transition hover:brightness-105">
            <Network size={17} /> Open integrated gene knowledge graph <ExternalLink size={14} />
          </Link>
        ) : (
          <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            The GitHub Pages demo uses a static data snapshot. External source links above remain available; the live integrated graph requires the full-stack backend.
          </p>
        )}
      </section>
      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
        <strong>Evidence and interpretation.</strong> This page is a curated research index, not a diagnostic conclusion or a validated gene panel. Gene–disease validity, inheritance, penetrance and variant pathogenicity must be assessed independently using current clinical evidence, phenotype matching, segregation and genetic counselling. A gene-level association does not make every variant in that gene pathogenic.
      </aside>
    </main>
  );
}


function SourceLink({ href, icon, title, description }: { href: string; icon: React.ReactNode; title: string; description: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-white/80 p-4 transition hover:border-teal-300 hover:bg-teal-50/50 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:border-teal-800 dark:hover:bg-teal-950/20">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">{icon}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">{title}<ExternalLink size={12} /></span>
        <span className="mt-1 block text-xs leading-relaxed text-slate-500 dark:text-slate-400">{description}</span>
      </span>
    </a>
  );
}