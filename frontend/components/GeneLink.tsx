"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  symbol: string;
  className?: string;
  children?: ReactNode;
  title?: string;
};

// Every male-infertility catalogue symbol has a statically generated local detail page.

export function GeneLink({ symbol, className, children, title }: Props) {
  const normalized = symbol.trim().toUpperCase();
  const label = children ?? normalized;
  const classes = className || "font-semibold text-teal-700 underline-offset-2 hover:underline dark:text-teal-300";

  return (
    <Link href={`/infertility/${encodeURIComponent(normalized)}`} className={classes} title={title || `Open ${normalized} gene page`}>
      {label}
    </Link>
  );
}
