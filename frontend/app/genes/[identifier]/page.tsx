import GenePageClient from "./GenePageClient";
import { staticParamsFor } from "../../../lib/static-params";

// Server wrapper. The static GitHub Pages export prerenders one page per
// cached gene identifier (symbol, Ensembl ID, Entrez ID); local full-stack
// builds render on demand so the live backend can resolve any gene.
export async function generateStaticParams() {
  return staticParamsFor((index) => index.genes.params.map((identifier) => ({ identifier })));
}

export default function GenePage() {
  return <GenePageClient />;
}
