import Link from "next/link";
import type { BandRow, IdeogramResponse } from "../lib/types";

export const STAIN_FILL: Record<string, string> = {
  gneg: "#f8fafc",
  gpos25: "#cbd5e1",
  gpos50: "#94a3b8",
  gpos75: "#64748b",
  gpos100: "#334155",
  acen: "#fb7185",
  gvar: "#c4b5fd",
  stalk: "#fcd34d",
};

export const STAIN_LEGEND: Array<{ stain: string; label: string }> = [
  { stain: "gneg", label: "G-negative (light)" },
  { stain: "gpos25", label: "G-positive 25" },
  { stain: "gpos50", label: "G-positive 50" },
  { stain: "gpos75", label: "G-positive 75" },
  { stain: "gpos100", label: "G-positive 100" },
  { stain: "acen", label: "Centromere" },
  { stain: "gvar", label: "Variable" },
  { stain: "stalk", label: "Stalk" },
];

export function stainFill(stain: string | null | undefined): string {
  if (!stain) return STAIN_FILL.gneg;
  return STAIN_FILL[stain] || "#cbd5e1";
}

const ROD_X = 12;
const ROD_W = 20;
const ROD_Y = 8;
const ROD_H = 128;
const CELL_W = 44;
const CELL_H = 148;

/** A single banded chromosome rendered as a vertical ideogram rod. */
export function MiniChromosome({
  bands,
  length,
  name,
}: {
  bands: BandRow[];
  length: number | null;
  name: string;
}) {
  if (name === "MT") {
    // Circular mitochondrial genome
    const r = 24;
    return (
      <svg viewBox={`0 0 ${CELL_W} ${CELL_H}`} className="h-full w-full" aria-hidden="true">
        <circle cx={CELL_W / 2} cy={CELL_H / 2} r={r} fill="none" stroke="#14b8a6" strokeWidth="8" />
        <circle cx={CELL_W / 2} cy={CELL_H / 2} r={r} fill="none" stroke="#5eead4" strokeWidth="8" strokeDasharray="9 7" />
        <circle cx={CELL_W / 2} cy={CELL_H / 2} r={r - 10} fill="none" stroke="#94a3b8" strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
      </svg>
    );
  }
  if (!bands || bands.length === 0) {
    // Bands not loaded yet — neutral striped placeholder rod
    return (
      <svg viewBox={`0 0 ${CELL_W} ${CELL_H}`} className="h-full w-full animate-pulse" aria-hidden="true">
        <rect x={ROD_X} y={ROD_Y} width={ROD_W} height={ROD_H} rx={ROD_W / 2} className="fill-slate-200 dark:fill-slate-700" />
        {[0.18, 0.36, 0.52, 0.7, 0.84].map((f, i) => (
          <rect key={i} x={ROD_X} y={ROD_Y + f * ROD_H} width={ROD_W} height={7} className="fill-slate-300 dark:fill-slate-600" />
        ))}
      </svg>
    );
  }
  const total = length || bands[bands.length - 1]?.end || 1;
  const sorted = [...bands].sort((a, b) => a.start - b.start);
  const clipId = `karyo-clip-${name.replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg viewBox={`0 0 ${CELL_W} ${CELL_H}`} className="h-full w-full" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <rect x={ROD_X} y={ROD_Y} width={ROD_W} height={ROD_H} rx={ROD_W / 2} />
        </clipPath>
        <linearGradient id={`karyo-sheen-${name}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x={ROD_X} y={ROD_Y} width={ROD_W} height={ROD_H} fill="#f8fafc" />
        {sorted.map((b, i) => {
          const y1 = ROD_Y + (b.start / total) * ROD_H;
          const y2 = ROD_Y + (b.end / total) * ROD_H;
          const acen = b.stain === "acen";
          const x = acen ? ROD_X + 4 : ROD_X;
          const w = acen ? ROD_W - 8 : ROD_W;
          return (
            <rect
              key={`${b.name}-${i}`}
              x={x}
              y={y1}
              width={w}
              height={Math.max(0.9, y2 - y1 + 0.5)}
              fill={stainFill(b.stain)}
            />
          );
        })}
        <rect x={ROD_X} y={ROD_Y} width={ROD_W} height={ROD_H} fill={`url(#karyo-sheen-${name})`} />
      </g>
      <rect
        x={ROD_X}
        y={ROD_Y}
        width={ROD_W}
        height={ROD_H}
        rx={ROD_W / 2}
        fill="none"
        className="stroke-slate-400/70 dark:stroke-slate-500/70"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function Ideogram({
  ideogram,
  showLegend = true,
}: {
  ideogram: IdeogramResponse;
  showLegend?: boolean;
}) {
  const chroms = ideogram.chromosomes || [];
  if (chroms.length === 0) {
    return <p className="text-sm text-slate-500">No ideogram data available.</p>;
  }
  return (
    <div>
      <div className="grid grid-cols-6 gap-x-1 gap-y-5 sm:grid-cols-8 lg:grid-cols-12">
        {chroms.map((c) => (
          <Link
            key={c.name}
            href={c.href || `/chromosomes/${c.slug || c.name}`}
            className="group flex flex-col items-center rounded-2xl px-1 py-2 transition hover:bg-teal-50/70 dark:hover:bg-teal-950/30"
            title={`Chromosome ${c.name} · ${c.length ? (c.length / 1_000_000).toFixed(1) + " Mb" : "—"} · ${c.gene_count} RefSeq Select genes`}
          >
            <div className="h-[122px] w-[38px] transition-transform duration-200 group-hover:scale-[1.08] sm:h-[136px] sm:w-[42px]">
              <MiniChromosome bands={c.bands || []} length={c.length} name={c.name} />
            </div>
            <span className="mt-1 text-sm font-semibold text-slate-700 group-hover:text-teal-700 dark:text-slate-200 dark:group-hover:text-teal-300">
              {c.name}
            </span>
            <span className="text-[10px] leading-tight text-slate-400 dark:text-slate-500">
              {c.length ? `${(c.length / 1_000_000).toFixed(0)} Mb` : "—"}
            </span>
            <span className="text-[10px] leading-tight text-slate-400 dark:text-slate-500">
              {c.gene_count > 0 ? `${c.gene_count} genes` : "—"}
            </span>
          </Link>
        ))}
      </div>

      {showLegend ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200/70 pt-4 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">G-banding</span>
          {STAIN_LEGEND.map((s) => (
            <span key={s.stain} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 rounded-[3px] ring-1 ring-slate-300/70 dark:ring-slate-600"
                style={{ backgroundColor: STAIN_FILL[s.stain] }}
              />
              {s.label}
            </span>
          ))}
          <span className="ml-auto hidden items-center gap-1.5 sm:inline-flex">
            <span className="inline-block h-3 w-3 rounded-full border-[3px] border-teal-500" />
            Mitochondrial genome (circular)
          </span>
        </div>
      ) : null}
    </div>
  );
}
