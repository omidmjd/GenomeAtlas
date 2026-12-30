import ChromosomeDetailClient from "./ChromosomeDetailClient";
import { staticParamsFor } from "../../../lib/static-params";

// Server wrapper. The static GitHub Pages export prerenders one page per
// chromosome in the snapshot; local full-stack builds render on demand.
export async function generateStaticParams() {
  return staticParamsFor((index) => index.chromosome_params.map((name) => ({ name })));
}

export default function ChromosomeDetailPage() {
  return <ChromosomeDetailClient />;
}
