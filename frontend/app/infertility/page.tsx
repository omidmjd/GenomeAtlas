"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Dna, ExternalLink, ArrowLeft } from "lucide-react";
import { GeneLink } from "../../components/GeneLink";

type Gene = { symbol: string; category: string; phenotype: string; inheritance: string; note: string };
const GENES: Gene[] = [
  { symbol: "CFTR", category: "Obstructive / ductal", phenotype: "Congenital bilateral absence of the vas deferens (CBAVD)", inheritance: "Autosomal recessive", note: "Evaluate in the context of CFTR-related disorder; partner testing and genetic counselling are important." },
  { symbol: "ADGRG2", category: "Obstructive / ductal", phenotype: "X-linked congenital absence of the vas deferens", inheritance: "X-linked", note: "Associated with isolated congenital absence of the vas deferens." },
  { symbol: "SLC9A3", category: "Obstructive / ductal", phenotype: "CFTR-negative congenital absence of the vas deferens (reported)", inheritance: "Autosomal recessive (reported)", note: "Evidence and penetrance are less established; interpret cautiously." },
  { symbol: "USP9Y", category: "Y chromosome / AZF", phenotype: "Spermatogenic failure; AZFa-region deletions", inheritance: "Y-linked", note: "Interpret with the complete Y-chromosome microdeletion pattern; isolated-gene findings are uncommon." },
  { symbol: "DDX3Y", category: "Y chromosome / AZF", phenotype: "Spermatogenic failure; AZFa-region deletions", inheritance: "Y-linked", note: "AZFa deletions have major implications for sperm retrieval prognosis." },
  { symbol: "RBMY1", category: "Y chromosome / AZF", phenotype: "Spermatogenic failure; AZFb-region deletions", inheritance: "Y-linked", note: "Usually assessed as part of Y-chromosome microdeletion testing." },
  { symbol: "DAZ1", category: "Y chromosome / AZF", phenotype: "Spermatogenic failure; AZFc-region deletions", inheritance: "Y-linked", note: "AZFc deletion is associated with a variable spectrum, from oligozoospermia to azoospermia." },
  { symbol: "DAZ2", category: "Y chromosome / AZF", phenotype: "Spermatogenic failure; AZFc-region deletions", inheritance: "Y-linked", note: "DAZ copy-number and deletion findings require specialised interpretation." },
  { symbol: "TEX11", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia / meiotic arrest", inheritance: "X-linked", note: "A recognised cause of meiotic arrest in a subset of affected men." },
  { symbol: "NR5A1", category: "Gonadal development", phenotype: "46,XY differences of sex development and variable spermatogenic impairment", inheritance: "Autosomal dominant (often de novo)", note: "Phenotype ranges widely; assess endocrine and developmental context." },
  { symbol: "DMRT1", category: "Gonadal development", phenotype: "Testicular development disorders and spermatogenic failure", inheritance: "Variable; dosage-sensitive", note: "Copy-number and sequence variants have been reported; clinical interpretation is phenotype-dependent." },
  { symbol: "SYCP3", category: "Spermatogenesis / meiosis", phenotype: "Meiotic arrest / non-obstructive azoospermia (reported)", inheritance: "Autosomal dominant or recessive (variant-dependent)", note: "Evidence is variant- and family-dependent; avoid treating every variant as causal." },
  { symbol: "M1AP", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia", inheritance: "Autosomal recessive", note: "Associated with meiotic-stage spermatogenic failure." },
  { symbol: "STAG3", category: "Spermatogenesis / meiosis", phenotype: "Gonadal failure; spermatogenic impairment", inheritance: "Autosomal recessive", note: "Meiosis-related gene; reported phenotypes include gonadal failure." },
  { symbol: "MEI1", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia / meiotic arrest", inheritance: "Autosomal recessive", note: "Meiosis-associated gene with reported human infertility variants." },
  { symbol: "CATSPER1", category: "Sperm function / motility", phenotype: "Male infertility due to impaired sperm motility and hyperactivation", inheritance: "Autosomal recessive", note: "A sperm-specific calcium-channel component." },
  { symbol: "CATSPER2", category: "Sperm function / motility", phenotype: "Sperm motility disorder; may occur with contiguous-gene deletion", inheritance: "Autosomal recessive", note: "Deletions involving CATSPER2 and STRC can cause deafness-infertility syndrome." },
  { symbol: "DNAH1", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of the sperm flagella (MMAF)", inheritance: "Autosomal recessive", note: "Associated with severe flagellar structural and motility defects." },
  { symbol: "CFAP43", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of the sperm flagella", inheritance: "Autosomal recessive", note: "Flagellar assembly/function gene; phenotype and evidence should be reviewed per variant." },
  { symbol: "CFAP44", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of the sperm flagella", inheritance: "Autosomal recessive", note: "Associated with sperm flagellar defects." },
  { symbol: "SPEF2", category: "Sperm flagellum / motility", phenotype: "Sperm flagellar abnormalities and impaired motility", inheritance: "Autosomal recessive", note: "Also relevant to motile-cilia biology; phenotype-specific interpretation is needed." },
  { symbol: "DPY19L2", category: "Sperm morphology / acrosome", phenotype: "Globozoospermia", inheritance: "Autosomal recessive", note: "A major known genetic cause of complete globozoospermia." },
  { symbol: "SPATA16", category: "Sperm morphology / acrosome", phenotype: "Globozoospermia", inheritance: "Autosomal recessive", note: "Reported in families with globozoospermia; confirm variant-level evidence." },
  { symbol: "PICK1", category: "Sperm morphology / acrosome", phenotype: "Globozoospermia (reported)", inheritance: "Autosomal recessive", note: "Rare reported cause; evidence should be assessed at variant and family level." },
  { symbol: "PLCZ1", category: "Fertilisation / oocyte activation", phenotype: "Failure of oocyte activation / fertilisation after ICSI", inheritance: "Autosomal recessive (reported)", note: "Relevant to selected cases of fertilisation failure; not a general screening gene." },
  { symbol: "AR", category: "Androgen action", phenotype: "Androgen insensitivity and variable spermatogenic impairment", inheritance: "X-linked", note: "Interpret with endocrine profile, genital phenotype and receptor functional evidence." },
  { symbol: "HSD17B3", category: "Steroidogenesis", phenotype: "46,XY differences of sex development; possible fertility consequences", inheritance: "Autosomal recessive", note: "Testosterone biosynthesis disorder; not a common isolated adult male-infertility gene." },
  { symbol: "SRD5A2", category: "Steroidogenesis", phenotype: "46,XY differences of sex development; possible fertility consequences", inheritance: "Autosomal recessive", note: "Dihydrotestosterone synthesis disorder; phenotype-dependent reproductive implications." },
  { symbol: "FSHR", category: "Endocrine / gonadotropin signalling", phenotype: "Variable spermatogenic dysfunction", inheritance: "Autosomal recessive (classically)", note: "Consider with FSH and testicular phenotype; not all variants are pathogenic." },
  { symbol: "LHCGR", category: "Endocrine / gonadotropin signalling", phenotype: "Leydig-cell dysfunction and 46,XY differences of sex development", inheritance: "Autosomal recessive", note: "Hormonal and developmental phenotype guides interpretation." },
  { symbol: "GNRHR", category: "Endocrine / gonadotropin signalling", phenotype: "Congenital hypogonadotropic hypogonadism", inheritance: "Autosomal recessive (common pattern)", note: "Potentially treatable endocrine cause; assess the full hypogonadotropic hypogonadism phenotype." },
  { symbol: "TEX14", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia associated with failed germ-cell development", inheritance: "Autosomal recessive (reported)", note: "Meiotic / germ-cell gene; evaluate the strength of variant-level evidence and phenotype match." },
  { symbol: "KLHL10", category: "Spermatogenesis / meiosis", phenotype: "Severe oligozoospermia or azoospermia in reported families", inheritance: "Autosomal dominant or recessive reports; variant-dependent", note: "Rare reported associations; clinical validity should be checked for each variant." },
  { symbol: "SUN5", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome", inheritance: "Autosomal recessive", note: "A recognised cause of severe sperm head-tail attachment defects." },
  { symbol: "SPATA6", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome / sperm head-tail junction defects", inheritance: "Autosomal recessive", note: "Associated with sperm head-tail coupling apparatus abnormalities." },
  { symbol: "DZIP1", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome in reported families", inheritance: "Autosomal recessive (reported)", note: "Rare reported cause; interpret with phenotype and segregation." },
  { symbol: "TDRD9", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia in reported cases", inheritance: "Autosomal recessive (reported)", note: "Evidence is evolving; confirm current gene–disease validity before clinical use." },
  { symbol: "DNAH17", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of the sperm flagella", inheritance: "Autosomal recessive", note: "Associated with flagellar structural defects and impaired sperm motility." },
  { symbol: "CFAP69", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of the sperm flagella", inheritance: "Autosomal recessive (reported)", note: "Review current evidence and variant classification for the specific phenotype." },
  { symbol: "WDR66", category: "Sperm flagellum / motility", phenotype: "Sperm flagellar dysfunction and asthenozoospermia", inheritance: "Autosomal recessive (reported)", note: "Emerging gene–phenotype evidence; do not infer pathogenicity from a rare variant alone." },
  { symbol: "QRICH2", category: "Sperm morphology / acrosome", phenotype: "Teratozoospermia and sperm flagellar abnormalities", inheritance: "Autosomal recessive", note: "Reported in men with severe sperm morphology and motility defects." },
  { symbol: "AKAP4", category: "Sperm flagellum / motility", phenotype: "Sperm fibrous-sheath defects and impaired motility", inheritance: "X-linked (reported)", note: "Candidate / emerging clinical evidence; assess inheritance and variant-specific support." },
  { symbol: "SEPTIN12", category: "Sperm morphology / head-tail attachment", phenotype: "Abnormal sperm morphology and impaired fertility", inheritance: "Autosomal dominant or recessive reports; uncertain", note: "Evidence is variable; treat as a research association unless supported by current clinical curation." },

  { symbol: "SHOC1", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia; meiotic recombination defect", inheritance: "Autosomal recessive", note: "Moderate gene–disease evidence reported in recent systematic assessment; confirm current curation." },
  { symbol: "SLC26A8", category: "Sperm function / motility", phenotype: "Asthenoteratozoospermia and sperm functional defects", inheritance: "Autosomal dominant (reported)", note: "Reported in recent systematic review; assess variant-level and family evidence." },
  { symbol: "SPATA22", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia / meiotic arrest", inheritance: "Autosomal recessive", note: "Meiosis-associated gene with moderate evidence in recent systematic assessment." },
  { symbol: "TERB1", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia; meiotic telomere function", inheritance: "Autosomal recessive", note: "Reported gene–disease relationship; interpret with phenotype and segregation." },
  { symbol: "TKTL1", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia / spermatogenic failure", inheritance: "X-linked", note: "Recent systematic assessment reports moderate evidence; verify current clinical validity." },
  { symbol: "TTC12", category: "Sperm flagellum / motility", phenotype: "Primary ciliary dyskinesia with possible male infertility", inheritance: "Autosomal recessive", note: "Motile-cilia disorder gene; infertility association is syndromic and phenotype-dependent." },
  { symbol: "CEP112", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm head-tail junction defects; evaluate the evidence for each variant." },
  { symbol: "BRDT", category: "Sperm morphology / head development", phenotype: "Abnormal sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm head abnormalities; clinical evidence should be checked." },
  { symbol: "DNAH6", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of sperm flagella (MMAF)", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm-tail defects; distinguish reproductive findings from ciliary phenotypes." },
  { symbol: "PMFBP1", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome", inheritance: "Autosomal recessive", note: "Associated with head-tail coupling apparatus defects." },
  { symbol: "TSGA10", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome / sperm head-tail defects", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm head-tail attachment abnormalities." },
  { symbol: "SPATA20", category: "Sperm morphology / head-tail attachment", phenotype: "Acephalic spermatozoa syndrome", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm head-tail defects; confirm current evidence." },
  { symbol: "AURKC", category: "Sperm morphology / head development", phenotype: "Macrozoospermia", inheritance: "Autosomal recessive", note: "Established phenotype association; evaluate ploidy and sperm morphology context." },
  { symbol: "WDR12", category: "Sperm morphology / head development", phenotype: "Tapered sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported morphology association; variant-level evidence remains important." },
  { symbol: "RNF220", category: "Sperm morphology / head development", phenotype: "Small sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm-head phenotype literature; treat according to evidence strength." },
  { symbol: "ADCY10", category: "Sperm function / motility", phenotype: "Sperm motility defects and small sperm head in reported cases", inheritance: "Autosomal recessive (reported)", note: "Reported reproductive phenotypes; distinguish biallelic disease variants from common polymorphisms." },
  { symbol: "AMZ2", category: "Sperm morphology / head development", phenotype: "Vacuolated sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Emerging phenotype association reported in morphology-focused review." },
  { symbol: "CC2D1B", category: "Sperm morphology / head development", phenotype: "Pyriform sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm-head morphology studies; evidence requires variant-level review." },
  { symbol: "KIAA1210", category: "Sperm morphology / head development", phenotype: "Pyriform sperm head and acrosomal abnormalities", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm-head morphology literature." },
  { symbol: "SEPT14", category: "Sperm morphology / acrosome", phenotype: "Amorphous sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported morphology association; clinical validity should be reviewed." },
  { symbol: "ZPBP1", category: "Sperm morphology / acrosome", phenotype: "Abnormal acrosome and sperm-head morphology", inheritance: "Autosomal recessive (reported)", note: "Acrosomal protein with reported human infertility associations." },
  { symbol: "FBXO43", category: "Sperm morphology / head development", phenotype: "Amorphous sperm head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported in morphology-focused studies; interpret as evidence-dependent." },
  { symbol: "ZCWPW1", category: "Spermatogenesis / meiosis", phenotype: "Non-obstructive azoospermia / meiotic defects", inheritance: "Autosomal recessive (reported)", note: "Meiosis-associated gene reported in human infertility cohorts." },
  { symbol: "KATNAL2", category: "Sperm morphology / head development", phenotype: "Abnormal sperm-head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm morphology literature; confirm current gene–disease validity." },
  { symbol: "PNLDC1", category: "Spermatogenesis / piRNA pathway", phenotype: "Spermatogenic failure and abnormal sperm morphology", inheritance: "Autosomal recessive (reported)", note: "piRNA pathway gene with reported human infertility associations." },
  { symbol: "CCIN", category: "Sperm morphology / head development", phenotype: "Amorphous sperm-head morphology", inheritance: "Autosomal recessive (reported)", note: "Reported in morphology-focused literature; variant-level evidence required." },
  { symbol: "SEPT12", category: "Sperm morphology / acrosome", phenotype: "Abnormal sperm morphology and acrosome formation", inheritance: "Autosomal dominant (reported)", note: "Reported human infertility association; evaluate inheritance and segregation." },
  { symbol: "RBMX", category: "Sperm morphology / acrosome", phenotype: "Acrosomal and sperm-head abnormalities", inheritance: "X-linked (reported)", note: "Reported in sperm morphology studies; clinical validity requires review." },
  { symbol: "ACTL7A", category: "Sperm morphology / acrosome", phenotype: "Acrosome and sperm-head abnormalities; fertilisation failure", inheritance: "Autosomal recessive (reported)", note: "Reported in human fertilisation and sperm morphology phenotypes." },
  { symbol: "DNAH2", category: "Sperm flagellum / motility", phenotype: "Multiple morphological abnormalities of sperm flagella (MMAF)", inheritance: "Autosomal recessive (reported)", note: "Reported in sperm-tail defect cohorts; assess phenotype-specific evidence." },
];

const CATEGORIES = ["All", ...Array.from(new Set(GENES.map((g) => g.category)))];

export default function InfertilityGenesPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const filtered = useMemo(() => GENES.filter((g) =>
    (category === "All" || g.category === category) &&
    [g.symbol, g.phenotype, g.inheritance, g.note].join(" ").toLowerCase().includes(query.toLowerCase())
  ), [query, category]);

  return (
    <main className="space-y-7 pb-10 pt-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300"><ArrowLeft size={16} /> GenomeAtlas home</Link>
      <header className="rounded-3xl border border-teal-200/70 bg-gradient-to-br from-white to-teal-50 p-6 dark:border-teal-900 dark:from-slate-900 dark:to-teal-950/30 sm:p-8">
        <div className="flex items-center gap-3 text-teal-700 dark:text-teal-300"><Dna size={22} /><span className="text-xs font-bold uppercase tracking-[0.18em]">Andrology genomics</span></div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Male infertility genes</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300">A curated starting catalogue covering spermatogenesis, Y-chromosome microdeletions, sperm motility and morphology, fertilisation, ductal abnormalities and endocrine causes.</p>
        <div className="mt-5 flex flex-wrap gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300"><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">{GENES.length} genes / gene symbols</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">GRCh38-compatible gene pages</span><span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">Evidence-aware annotations</span></div>
      </header>

      <section className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search gene, phenotype or inheritance…" className="input-base h-11 w-full pl-10" aria-label="Search infertility genes" /></label>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="input-base h-11 sm:w-72" aria-label="Filter by gene category">{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
      </section>

      <section className="card space-y-4 p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-700 dark:text-teal-300">Interactive gene network</p>
          <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Select a gene node to explore</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Genes are grouped by biological role. Every gene symbol is an active link; on the static public site, genes without a locally generated detail page open their NCBI Gene record instead of showing a 404.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {CATEGORIES.filter((c) => c !== "All").map((group) => {
            const members = filtered.filter((g) => g.category === group);
            if (members.length === 0) return null;
            return (
              <div key={group} className="rounded-2xl border border-teal-100 bg-teal-50/60 p-3 dark:border-teal-900/70 dark:bg-slate-900/70">
                <h3 className="text-xs font-bold leading-relaxed text-slate-700 dark:text-slate-200">{group}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {members.map((g) => (
                    <GeneLink
                      key={g.symbol}
                      symbol={g.symbol}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1.5 text-xs font-bold text-teal-700 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50 dark:border-teal-800 dark:bg-slate-950 dark:text-teal-300 dark:hover:bg-teal-950"
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        {filtered.map((g) => (
          <article key={g.symbol} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-2"><div><GeneLink symbol={g.symbol} className="text-xl font-bold tracking-tight text-teal-700 hover:underline dark:text-teal-300" /><p className="mt-1 text-xs font-semibold text-slate-500 dark:text-slate-400">{g.category}</p></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{g.inheritance}</span></div>
            <h2 className="mt-3 text-sm font-semibold text-slate-900 dark:text-white">{g.phenotype}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{g.note}</p>
            <a href={`https://www.ncbi.nlm.nih.gov/gene/?term=${encodeURIComponent(g.symbol)}%5BGene%20Name%5D%20AND%20Homo%20sapiens%5BOrganism%5D`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">NCBI Gene <ExternalLink size={12} /></a>
          </article>
        ))}
      </section>
      {filtered.length === 0 && <p className="card p-8 text-center text-sm text-slate-500">No genes match this search.</p>}

      <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
        <strong>Clinical interpretation note.</strong> This is a curated discovery catalogue, not a diagnostic panel or a claim that every listed gene has definitive clinical validity. Gene–disease validity, variant pathogenicity, inheritance, penetrance and phenotype must be assessed separately using current ClinGen/ClinVar/OMIM evidence and the patient's clinical context. Y-chromosome AZF deletions are structural findings and should not be inferred from single-gene sequencing alone. Genetic counselling is recommended before and after testing.
      </aside>
    </main>
  );
}
