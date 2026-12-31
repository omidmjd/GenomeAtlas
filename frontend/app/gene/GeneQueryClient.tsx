"use client";

import { useSearchParams } from "next/navigation";
import GenePage from "../genes/[identifier]/GenePageClient";

export default function GeneQueryClient() {
  const params = useSearchParams();
  const identifier = params.get("identifier") || "";
  if (!identifier) {
    return <div className="pt-8 text-center text-sm text-slate-500">Choose a gene from the catalog or enter a gene identifier in search.</div>;
  }
  return <GenePage initialIdentifier={identifier} />;
}
