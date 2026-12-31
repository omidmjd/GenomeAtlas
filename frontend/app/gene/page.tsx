import { Suspense } from "react";
import GeneQueryClient from "./GeneQueryClient";

export default function GeneQueryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading gene…</div>}>
      <GeneQueryClient />
    </Suspense>
  );
}
