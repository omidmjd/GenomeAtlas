import "./globals.css";
import "@fontsource-variable/inter";
import Link from "next/link";
import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "../components/ThemeProvider";
import { Navbar } from "../components/Navbar";
import { LogoMark } from "../components/illustrations";

export const metadata: Metadata = {
  title: "GenomeAtlas — Genomic Knowledge Platform",
  description:
    "Interactive human genomics knowledge platform: chromosome → gene → variants → diseases → pathways → therapeutics, with evidence and uncertainty attached.",
  applicationName: "GenomeAtlas",
  appleWebApp: {
    capable: true,
    title: "GenomeAtlas",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false, email: false, address: false },
  other: {
    // Next emits the modern "mobile-web-app-capable" tag; older iOS versions also look for this one.
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fc" },
    { media: "(prefers-color-scheme: dark)", color: "#060b16" },
  ],
};

const FOOTER_LINKS: Array<{ href: string; label: string }> = [
  { href: "/chromosomes", label: "Chromosomes" },
  { href: "/genes/BRCA1", label: "BRCA1" },
  { href: "/genes/TP53", label: "TP53" },
  { href: "/diseases", label: "Diseases" },
  { href: "/pathways", label: "Pathways" },
  { href: "/therapeutics", label: "Therapeutics" },
  { href: "/infertility", label: "Male infertility" },
  { href: "/catalog", label: "Gene catalog" },
  { href: "/search", label: "Search" },
  { href: "/android", label: "Android app" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <Navbar />
          <main className="mx-auto max-w-7xl px-4 pb-16">{children}</main>
          <footer className="relative mt-6 border-t border-slate-200/80 bg-white/50 dark:border-slate-800/80 dark:bg-slate-950/40">
            <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between">
              <div className="max-w-md">
                <Link href="/" className="inline-flex items-center gap-2.5">
                  <LogoMark className="h-8 w-8" />
                  <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                    Genome<span className="text-gradient">Atlas</span>
                  </span>
                </Link>
                <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  A research and education knowledge platform connecting chromosomes, genes, variants, diseases, pathways
                  and therapeutics. Data are sourced from MyGene.info, Ensembl, UniProtKB, NCBI ClinVar, Reactome, ChEMBL
                  and UCSC hg38. Nothing here is a medical device and no individual diagnoses or treatment recommendations
                  are provided.
                </p>
              </div>
              <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                {FOOTER_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="font-medium text-slate-600 transition hover:text-teal-700 dark:text-slate-300 dark:hover:text-teal-300"
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            </div>
            <div className="border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-[11px] text-slate-400 dark:text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                <span>GenomeAtlas · GRCh38 reference assembly · Evidence &amp; uncertainty attached</span>
                <span>Illustrated genomics explorer · Research use only</span>
              </div>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
