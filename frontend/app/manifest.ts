import type { MetadataRoute } from "next";
import { withBasePath } from "../lib/base-path";

// Required for `output: "export"` (GitHub Pages static build): the manifest is
// emitted as a static file at build time. Also fine for the normal server build.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: withBasePath("/"),
    name: "GenomeAtlas — Genomic Knowledge Platform",
    short_name: "GenomeAtlas",
    description:
      "Interactive human genomics knowledge platform connecting chromosomes, genes, variants, diseases, pathways and therapeutics.",
    lang: "en",
    dir: "ltr",
    start_url: withBasePath("/"),
    scope: withBasePath("/"),
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#f6f8fc",
    theme_color: "#0d9488",
    categories: ["education", "medical", "reference"],
    icons: [
      { src: withBasePath("/icons/icon-180.png"), sizes: "180x180", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: withBasePath("/icons/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: withBasePath("/icons/icon.svg"), sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      {
        name: "Search genes, diseases, drugs",
        short_name: "Search",
        url: withBasePath("/search"),
        icons: [{ src: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Chromosome explorer",
        short_name: "Chromosomes",
        url: withBasePath("/chromosomes"),
        icons: [{ src: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Therapeutics",
        short_name: "Therapeutics",
        url: withBasePath("/therapeutics"),
        icons: [{ src: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
