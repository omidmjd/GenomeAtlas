import type { BandRow } from "../lib/types";
import { stainFill } from "./Ideogram";

/**
 * Large, labelled cytogenetic ideogram (G-banding) for a single chromosome.
 * Band positions are drawn to scale from real UCSC hg38 cytoBand intervals.
 */
export function ChromosomeIdiogram({
  name,
  bands,
  length,
  className = "w-full",
}: {
  name: string;
  bands: BandRow[];
  length: number | null;
  className?: string;
}) {
  const H = 600;
  const W = 380;
  const rodX = 178;
  const rodW = 28;
  const top = 26;
  const bottom = H - 26;
  const rodH = bottom - top;
  const safeId = name.replace(/[^a-zA-Z0-9]/g, "");

  if (name === "MT" || !bands || bands.length === 0) {
    const cx = W / 2;
    const cy = H / 2;
    const r = 128;
    const circumference = 2 * Math.PI * r;
    const arcs = [
      { color: "#0d9488", dash: circumference * 0.34, offset: 0 },
      { color: "#0ea5e9", dash: circumference * 0.18, offset: circumference * 0.36 },
      { color: "#8b5cf6", dash: circumference * 0.16, offset: circumference * 0.56 },
      { color: "#f59e0b", dash: circumference * 0.13, offset: circumference * 0.74 },
      { color: "#f43f5e", dash: circumference * 0.1, offset: circumference * 0.89 },
    ];
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={`Circular mitochondrial genome ${name}`}>
        <defs>
          <radialGradient id={`mt-glow-${safeId}`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#5eead4" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={190} fill={`url(#mt-glow-${safeId})`} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#e2e8f0" strokeWidth="26" />
        {arcs.map((a, i) => (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={a.color}
            strokeWidth="26"
            strokeDasharray={`${a.dash} ${circumference - a.dash}`}
            strokeDashoffset={-a.offset}
            transform={`rotate(-90 ${cx} ${cy})`}
            strokeLinecap="butt"
          />
        ))}
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#0f172a" strokeOpacity="0.15" strokeWidth="1" />
        {Array.from({ length: 60 }).map((_, i) => {
          const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const r1 = r - 22;
          const r2 = i % 5 === 0 ? r - 34 : r - 28;
          return (
            <line
              key={i}
              x1={cx + Math.cos(angle) * r1}
              y1={cy + Math.sin(angle) * r1}
              x2={cx + Math.cos(angle) * r2}
              y2={cy + Math.sin(angle) * r2}
              className="stroke-slate-400 dark:stroke-slate-500"
              strokeWidth={i % 5 === 0 ? 2 : 1}
            />
          );
        })}
        <text x={cx} y={cy - 6} textAnchor="middle" fontSize="40" fontWeight="800" className="fill-slate-800 dark:fill-slate-100">
          MT
        </text>
        <text x={cx} y={cy + 20} textAnchor="middle" fontSize="13" className="fill-slate-500 dark:fill-slate-400">
          Mitochondrial genome
        </text>
        <text x={cx} y={cy + 40} textAnchor="middle" fontSize="12" fontWeight="600" className="fill-teal-600 dark:fill-teal-300">
          {length ? `${length.toLocaleString()} bp` : "16,569 bp"}
        </text>
      </svg>
    );
  }

  const total = length || bands[bands.length - 1]?.end || 1;
  const sorted = [...bands].sort((a, b) => a.start - b.start);
  const clipId = `ideo-clip-${safeId}`;
  const sheenId = `ideo-sheen-${safeId}`;
  const glowId = `ideo-glow-${safeId}`;

  // Label placement: alternate sides, skip labels that would collide.
  interface Label {
    text: string;
    y: number;
    side: "left" | "right";
  }
  const labels: Label[] = [];
  let lastLeft = -100;
  let lastRight = -100;
  sorted.forEach((b, i) => {
    const y = top + ((b.start + b.end) / 2 / total) * rodH;
    const side: "left" | "right" = b.stain === "acen" ? (b.name.startsWith("p") ? "left" : "right") : i % 2 === 0 ? "left" : "right";
    const last = side === "left" ? lastLeft : lastRight;
    if (y - last >= 14.5) {
      labels.push({ text: b.name, y, side });
      if (side === "left") lastLeft = y;
      else lastRight = y;
    }
  });

  const centromeres = sorted.filter((b) => b.stain === "acen");
  const centromereY =
    centromeres.length > 0
      ? top + ((centromeres[0].start + centromeres[centromeres.length - 1].end) / 2 / total) * rodH
      : top + rodH * 0.42;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className={className}
      role="img"
      aria-label={`Cytogenetic ideogram of chromosome ${name} with ${sorted.length} G-bands`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect x={rodX} y={top} width={rodW} height={rodH} rx={rodW / 2} />
        </clipPath>
        <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={glowId} cx="0.5" cy="0.45" r="0.6">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.45" />
          <stop offset="60%" stopColor="#7dd3fc" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* soft backdrop */}
      <ellipse cx={W / 2} cy={H / 2} rx={150} ry={H * 0.46} fill={`url(#${glowId})`} />
      <circle cx={W / 2} cy={H / 2} r={252} fill="none" className="stroke-slate-400/25 dark:stroke-slate-500/25" strokeDasharray="2 9" />

      {/* dotted alignment guides */}
      <line x1={rodX - 56} y1={centromereY} x2={rodX + rodW + 56} y2={centromereY} className="stroke-rose-400/50" strokeWidth="1" strokeDasharray="2 5" />

      {/* banded rod */}
      <g clipPath={`url(#${clipId})`}>
        <rect x={rodX} y={top} width={rodW} height={rodH} fill="#f8fafc" />
        {sorted.map((b, i) => {
          const y1 = top + (b.start / total) * rodH;
          const y2 = top + (b.end / total) * rodH;
          const acen = b.stain === "acen";
          return (
            <rect
              key={`${b.name}-${i}`}
              x={acen ? rodX + 5 : rodX}
              y={y1}
              width={acen ? rodW - 10 : rodW}
              height={Math.max(1.1, y2 - y1 + 0.4)}
              fill={stainFill(b.stain)}
            />
          );
        })}
        <rect x={rodX} y={top} width={rodW} height={rodH} fill={`url(#${sheenId})`} />
      </g>
      <rect
        x={rodX}
        y={top}
        width={rodW}
        height={rodH}
        rx={rodW / 2}
        fill="none"
        className="stroke-slate-500/60 dark:stroke-slate-400/60"
        strokeWidth="1.4"
      />

      {/* arm labels */}
      <text x={rodX + rodW / 2} y={top - 10} textAnchor="middle" fontSize="11" fontWeight="700" className="fill-slate-400 dark:fill-slate-500">
        p
      </text>
      <text x={rodX + rodW / 2} y={bottom + 20} textAnchor="middle" fontSize="11" fontWeight="700" className="fill-slate-400 dark:fill-slate-500">
        q
      </text>

      {/* band labels */}
      {labels.map((l, i) => {
        const left = l.side === "left";
        const x1 = left ? rodX - 2 : rodX + rodW + 2;
        const x2 = left ? rodX - 14 : rodX + rodW + 14;
        const textX = left ? x2 - 5 : x2 + 5;
        const isCentromere = sorted.some((b) => b.stain === "acen" && b.name === l.text);
        return (
          <g key={`${l.text}-${i}`}>
            <line x1={x1} y1={l.y} x2={x2} y2={l.y} className="stroke-slate-400/80 dark:stroke-slate-500/80" strokeWidth="1" />
            <circle cx={x1} cy={l.y} r="1.8" className={isCentromere ? "fill-rose-500" : "fill-slate-400 dark:fill-slate-500"} />
            <text
              x={textX}
              y={l.y + 3.5}
              textAnchor={left ? "end" : "start"}
              fontSize="11"
              fontWeight={isCentromere ? 700 : 500}
              className={isCentromere ? "fill-rose-500 dark:fill-rose-300" : "fill-slate-500 dark:fill-slate-400"}
            >
              {l.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
