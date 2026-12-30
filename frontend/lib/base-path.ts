// Path prefix for sub-path deployments such as GitHub Pages project sites
// (e.g. "/GenomeAtlas"). Empty for normal local use at the site root.
// Next.js applies this automatically to <Link>, the router and /_next assets;
// use withBasePath() for raw href/src attributes and public-snapshot files.
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

/** Prefix a root-relative public asset path with the deployment base path. */
export function withBasePath(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}
