import PathwayDetailClient from "./PathwayDetailClient";
import { staticParamsFor } from "../../../lib/static-params";

// Server wrapper. The static GitHub Pages export prerenders one page per
// Reactome pathway in the snapshot; local full-stack builds render on demand.
export async function generateStaticParams() {
  return staticParamsFor((index) => index.pathways.map((st_id) => ({ st_id })));
}

export default function PathwayDetailPage() {
  return <PathwayDetailClient />;
}
