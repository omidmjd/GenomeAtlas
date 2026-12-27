import type { Exon } from "../lib/types";

/**
 * Exon / intron diagram for an Ensembl transcript, drawn from real exon
 * coordinates (GRCh38). Exons are placed to scale; each exon has a small
 * minimum width so that short exons remain visible.
 */
export function TranscriptDiagram({
  exons,
  strand,
  transcriptId,
  className = "w-full",
  height = 76,
}: {
  exons: Exon[];
  strand?: number | null;
  transcriptId?: string | null;
  className?: string;
  height?: number;
}) {
  if (!exons || exons.length === 0) return null;
  const sorted = [...exons].sort((a, b) => a.start - b.start);
  const txStart = sorted[0].start;
  const txEnd = sorted[sorted.length - 1].end;
  const span = Math.max(1, txEnd - txStart);
  const W = 640;
  const H = height;
  const pad = 26;
  const usable = W - pad * 2;
  const yMid = H / 2 + 4;
  const minus = strand === -1;
  const xOf = (pos: number) => pad + ((pos - txStart) / span) * usable;

  // Direction chevrons spread across the transcript.
  const chevrons: Array<number> = [];
  const step = usable / Math.max(4, Math.floor(usable / 34));
  for (let x = pad + step * 0.5; x < W - pad; x += step) {
    // skip positions inside exons so arrows only sit on introns/backbone gaps
    const inside = sorted.some((e) => {
      const x1 = xOf(e.start);
      const x2 = Math.max(x1 + 3, xOf(e.end));
      return x >= x1 - 4 && x <= x2 + 4;
    });
    if (!inside) chevrons.push(x);
  }

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label={`Exon-intron structure${transcriptId ? ` of ${transcriptId}` : ""}: ${sorted.length} exons`}
    >
      <defs>
        <linearGradient id="tx-exon-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
        <linearGradient id="tx-exon-grad-2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>

      {/* intron backbone */}
      <line x1={pad} y1={yMid} x2={W - pad} y2={yMid} className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" />

      {/* strand chevrons */}
      {chevrons.map((x, i) => (
        <path
          key={i}
          d={minus ? `M${x + 4} ${yMid - 4.5} L${x - 2} ${yMid} L${x + 4} ${yMid + 4.5}` : `M${x - 4} ${yMid - 4.5} L${x + 2} ${yMid} L${x - 4} ${yMid + 4.5}`}
          fill="none"
          className="stroke-slate-400 dark:stroke-slate-500"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}

      {/* exons */}
      {sorted.map((e, i) => {
        const x1 = xOf(e.start);
        const w = Math.max(3.2, xOf(e.end) - x1);
        const isFirst = i === 0;
        const isLast = i === sorted.length - 1;
        const exonH = isFirst || isLast ? 30 : 24;
        return (
          <g key={`${e.start}-${i}`}>
            <rect
              x={x1}
              y={yMid - exonH / 2}
              width={w}
              height={exonH}
              rx={Math.min(5, w / 2)}
              fill={isFirst ? "url(#tx-exon-grad-2)" : "url(#tx-exon-grad)"}
              className="drop-shadow-sm"
            >
              <title>{`Exon ${i + 1}: ${e.start.toLocaleString()}–${e.end.toLocaleString()} (${(e.end - e.start).toLocaleString()} bp)`}</title>
            </rect>
            <rect x={x1 + 0.8} y={yMid - exonH / 2 + 2} width={Math.max(0, w - 1.6)} height={3} rx={1.5} fill="#ffffff" opacity="0.35" />
          </g>
        );
      })}

      {/* 5' / 3' labels */}
      <text x={pad - 6} y={yMid + 4} textAnchor="end" fontSize="11" fontWeight="700" className="fill-slate-400 dark:fill-slate-500">
        {minus ? "3′" : "5′"}
      </text>
      <text x={W - pad + 6} y={yMid + 4} textAnchor="start" fontSize="11" fontWeight="700" className="fill-slate-400 dark:fill-slate-500">
        {minus ? "5′" : "3′"}
      </text>
    </svg>
  );
}
