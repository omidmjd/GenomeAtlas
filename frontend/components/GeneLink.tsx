"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  symbol: string;
  className?: string;
  children?: ReactNode;
  title?: string;
};

// GitHub Pages is a static export. Only identifiers listed in the bundled
// route manifest have an internal prerendered detail page; other symbols
// should open a reliable NCBI Gene search rather than a guaranteed 404.
const STATIC_GENE_SYMBOLS = new Set([
  "ASMTL", "BRAF", "BRCA1", "CSF2RA", "EGFR", "ERBB2",
  "FGFR3", "FGFRL1", "IL3RA", "OR4F5", "SLC25A6", "TP53",
]);

export function GeneLink({ symbol, className, children, title }: Props) {
  const normalized = symbol.trim().toUpperCase();
  const staticExport = process.env.NEXT_PUBLIC_STATIC_API === "1";
  const localAvailable = !staticExport || STATIC_GENE_SYMBOLS.has(normalized);
  const label = children ?? normalized;
  const classes = className || "font-semibold text-teal-700 underline-offset-2 hover:underline dark:text-teal-300";

  if (localAvailable) {
    return (
      <Link href={`/genes/${encodeURIComponent(normalized)}`} className={classes} title={title || `Open ${normalized} gene page`}>
        {label}
      </Link>
    );
  }

  const query = encodeURIComponent(`${normalized}[Gene Name] AND Homo sapiens[Organism]`);
  return (
    <a
      href={`https://www.ncbi.nlm.nih.gov/gene/?term=${query}`}
      target="_blank"
      rel="noreferrer"
      className={classes}
      title={title || `Open NCBI Gene record for ${normalized}`}
    >
      {label}
    </a>
  );
}
