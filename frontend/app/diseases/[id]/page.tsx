import DiseaseDetailClient from "./DiseaseDetailClient";
import { staticParamsFor } from "../../../lib/static-params";

// Server wrapper. The static GitHub Pages export prerenders one page per
// disease in the snapshot; local full-stack builds render on demand.
export async function generateStaticParams() {
  return staticParamsFor((index) => index.diseases.map((id) => ({ id })));
}

export default function DiseaseDetailPage() {
  return <DiseaseDetailClient />;
}
