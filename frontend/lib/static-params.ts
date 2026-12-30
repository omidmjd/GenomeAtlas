import fs from "node:fs";
import path from "node:path";

/**
 * Build-time reader for the route manifest of the static snapshot.
 *
 * The dynamic detail pages are prerendered for every entity listed in
 * `public/api-snapshot/index.json` (written by
 * `scripts/build_static_snapshot.py`). Only canonical, case-safe identifiers
 * are listed so the exported directories never collide on case-insensitive
 * filesystems.
 */
export interface SnapshotRouteIndex {
  genes: { params: string[] };
  chromosome_params: string[];
  disease_params?: string[];
  diseases: string[];
  pathways: string[];
  therapeutics: string[];
  variants: string[];
}

const EMPTY_INDEX: SnapshotRouteIndex = {
  genes: { params: [] },
  chromosome_params: [],
  diseases: [],
  pathways: [],
  therapeutics: [],
  variants: [],
};

let cached: SnapshotRouteIndex | null = null;

export function readSnapshotIndex(): SnapshotRouteIndex {
  if (cached) return cached;
  try {
    const file = path.join(process.cwd(), "public", "api-snapshot", "index.json");
    const parsed = JSON.parse(fs.readFileSync(file, "utf8")) as SnapshotRouteIndex;
    cached = {
      ...EMPTY_INDEX,
      ...parsed,
      genes: { ...EMPTY_INDEX.genes, ...(parsed.genes || {}) },
    };
  } catch {
    // Local full-stack development can run without a generated snapshot.
    cached = EMPTY_INDEX;
  }
  return cached;
}

/** True only while building the static GitHub Pages export (see next.config.mjs). */
export function isStaticExportBuild(): boolean {
  return process.env.STATIC_EXPORT === "1" || process.env.NEXT_PUBLIC_STATIC_API === "1";
}

/**
 * Enumerate snapshot params for the static export build only. A normal local
 * build returns [] so dynamic detail pages stay on-demand and keep resolving
 * any entity through the live FastAPI backend, including ones that are not in
 * the bundled snapshot.
 */
export function staticParamsFor<T>(build: (index: SnapshotRouteIndex) => T[]): T[] {
  if (!isStaticExportBuild()) return [];
  return build(readSnapshotIndex());
}
