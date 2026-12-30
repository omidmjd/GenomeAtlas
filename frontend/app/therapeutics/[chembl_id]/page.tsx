import TherapeuticDetailClient from "./TherapeuticDetailClient";
import { staticParamsFor } from "../../../lib/static-params";

// Server wrapper. The static GitHub Pages export prerenders one page per
// ChEMBL therapeutic in the snapshot; local full-stack builds render on demand.
export async function generateStaticParams() {
  return staticParamsFor((index) => index.therapeutics.map((chembl_id) => ({ chembl_id })));
}

export default function TherapeuticDetailPage() {
  return <TherapeuticDetailClient />;
}
