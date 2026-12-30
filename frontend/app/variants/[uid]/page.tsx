import VariantDetailClient from "./VariantDetailClient";
import { staticParamsFor } from "../../../lib/static-params";

// Server wrapper. The static GitHub Pages export prerenders one page per
// ClinVar variant in the snapshot; local full-stack builds render on demand.
export async function generateStaticParams() {
  return staticParamsFor((index) => index.variants.map((uid) => ({ uid })));
}

export default function VariantDetailPage() {
  return <VariantDetailClient />;
}
