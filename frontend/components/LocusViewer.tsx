const ROD_BANDS = [
  "#f1f5f9",
  "#cbd5e1",
  "#f1f5f9",
  "#64748b",
  "#e2e8f0",
  "#fb7185",
  "#cbd5e1",
  "#f8fafc",
  "#94a3b8",
  "#e2e8f0",
  "#334155",
  "#f1f5f9",
];

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} Mb`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} kb`;
  return `${n} bp`;
}

/**
 * Illustrated genomic locus viewer: a miniature banded chromosome on the left
 * with zoom guides into a to-scale coordinate track on the right.
 */
export function LocusViewer({
  chromosome,
  start,
  end,
  title,
  band,
}: {
  chromosome?: string | null;
  start?: number | null;
  end?: number | null;
  title?: string;
  band?: string | null;
}) {
  if (start === null || start === undefined || end === null || end === undefined) {
    return <p className="text-sm text-slate-500">No coordinates available for this entity.</p>;
  }
  const x0 = Math.min(start, end);
  const x1 = Math.max(start, end);
  const point = x1 === x0;
  const W = 640;
  const H = 126;
  const plotL = 104;
  const plotR = W - 28;
  const plotW = plotR - plotL;
  const axisY = 72;
  const span = Math.max(1, x1 - x0);
  const xAt = (pos: number) => plotL + ((pos - x0) / span) * plotW;

  // Visual highlight interval. Point variants are shown as a pin at 45% of the track.
  const pinX = plotL + plotW * 0.45;
  const hx1 = point ? pinX - 7 : Math.min(xAt(x0), plotR - 14);
  const hx2 = point ? pinX + 7 : Math.max(xAt(x1), hx1 + 14);

  const tickMarks = point
    ? [0.25, 0.45, 0.65].map((t) => ({ x: plotL + t * plotW, label: "" }))
    : [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const pos = Math.round(x0 + (x1 - x0) * t);
        return { x: plotL + t * plotW, label: t === 0 || t === 1 ? compact(pos) : "" };
      });

  return (
    <div>
      {title ? (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{title}</p>
          <span className="chip mono !py-0.5 text-[11px]">
            chr{chromosome || "?"}
            {band ? ` · ${band}` : ""}
          </span>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-teal-50/60 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/30">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full"
          role="img"
          aria-label={`Genomic locus${chromosome ? ` on chromosome ${chromosome}` : ""}: ${start.toLocaleString()} to ${end.toLocaleString()}`}
        >
          <defs>
            <linearGradient id="lv-highlight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <linearGradient id="lv-sheen" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.18" />
            </linearGradient>
            <clipPath id="lv-rod-clip">
              <rect x="18" y="10" width="18" height="96" rx="9" />
            </clipPath>
            <filter id="lv-glow" x="-80%" y="-80%" width="260%" height="260%">
              <feGaussianBlur stdDeviation="5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Mini chromosome */}
          <g clipPath="url(#lv-rod-clip)">
            <rect x="18" y="10" width="18" height="96" fill="#f8fafc" />
            {ROD_BANDS.map((c, i) => (
              <rect
                key={i}
                x={i === 5 ? 22 : 18}
                y={10 + (i * 96) / ROD_BANDS.length}
                width={i === 5 ? 10 : 18}
                height={96 / ROD_BANDS.length + 0.5}
                fill={c}
              />
            ))}
            <rect x="18" y="10" width="18" height="96" fill="url(#lv-sheen)" />
          </g>
          <rect x="18" y="10" width="18" height="96" rx="9" fill="none" className="stroke-slate-400/80 dark:stroke-slate-500/80" strokeWidth="1.2" />
          <circle cx="27" cy="54" r="7" fill="none" stroke="#14b8a6" strokeWidth="2" className="animate-pulse-soft" />
          <circle cx="27" cy="54" r="3.2" fill="#0d9488" />
          <text x="27" y="121" textAnchor="middle" fontSize="9.5" fontWeight="700" className="fill-slate-500 dark:fill-slate-400">
            chr{chromosome || "?"}
          </text>

          {/* Zoom guides */}
          <path d="M27 47 C52 34, 74 60, 96 54" fill="none" className="stroke-teal-500/60 dark:stroke-teal-400/60" strokeWidth="1.4" strokeDasharray="2 4" />
          <path d="M27 61 C52 74, 74 84, 96 90" fill="none" className="stroke-teal-500/60 dark:stroke-teal-400/60" strokeWidth="1.4" strokeDasharray="2 4" />
          <path d="M92 54 H104" className="stroke-teal-500/60 dark:stroke-teal-400/60" strokeWidth="1.4" />

          {/* Track */}
          <rect x={plotL} y={axisY - 3} width={plotW} height="6" rx="3" className="fill-slate-200 dark:fill-slate-800" />
          {!point ? (
            <rect x={hx1} y={axisY - 10} width={hx2 - hx1} height="20" rx="10" fill="url(#lv-highlight)" filter="url(#lv-glow)" opacity="0.95" />
          ) : (
            <g>
              <line x1={pinX} y1={26} x2={pinX} y2={axisY} stroke="#14b8a6" strokeWidth="2" strokeDasharray="2 4" />
              <circle cx={pinX} cy={axisY} r="7" fill="url(#lv-highlight)" filter="url(#lv-glow)" />
              <circle cx={pinX} cy={axisY} r="2.6" fill="#ffffff" />
            </g>
          )}

          {/* Ticks */}
          {tickMarks.map((mark, i) => (
            <g key={i}>
              <line x1={mark.x} y1={axisY - 5} x2={mark.x} y2={axisY + 6} className="stroke-slate-400/70 dark:stroke-slate-500/70" strokeWidth="1" />
              {!point && mark.label ? (
                <text x={mark.x} y={axisY + 24} textAnchor={i === 0 ? "start" : i === tickMarks.length - 1 ? "end" : "middle"} fontSize="10" className="fill-slate-500 dark:fill-slate-400">
                  {mark.label}
                </text>
              ) : null}
            </g>
          ))}
          {point ? (
            <text x={pinX} y={axisY + 24} textAnchor="middle" fontSize="10" fontWeight="600" className="fill-slate-600 dark:fill-slate-300">
              chr{chromosome || "?"}:{x0.toLocaleString()}
            </text>
          ) : null}
          <text x={plotL} y={20} fontSize="9.5" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
            GRCh38 LOCUS
          </text>
          <text x={plotR} y={20} textAnchor="end" fontSize="9.5" fontWeight="600" className="fill-teal-600 dark:fill-teal-400">
            {point ? "single position" : `${span.toLocaleString()} bp span`}
          </text>
        </svg>
      </div>
    </div>
  );
}
