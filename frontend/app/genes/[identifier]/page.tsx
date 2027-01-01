import GenePageClient from "./GenePageClient";
import { staticParamsFor } from "../../../lib/static-params";
import { DISEASE_GENE_SYMBOLS } from "../../../data/disease-gene-index";

// Server wrapper. The static GitHub Pages export prerenders one page per
// cached gene identifier (symbol, Ensembl ID, Entrez ID); local full-stack
// builds render on demand so the live backend can resolve any gene.
export async function generateStaticParams() {
  return staticParamsFor((index) => Array.from(new Set([...index.genes.params, ...DISEASE_GENE_SYMBOLS])).map((identifier) => ({ identifier })));
}

export default function GenePage() {
  return <GenePageClient />;
}
