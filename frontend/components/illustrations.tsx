import type { ReactNode } from "react";

/* -------------------------------------------------------------------------- */
/*  Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

function helixPoints(
  xCenter: number,
  yStart: number,
  yEnd: number,
  amp: number,
  cycles: number,
  phase = 0,
  steps = 96
): Array<{ x: number; y: number }> {
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = yStart + (yEnd - yStart) * t;
    const x = xCenter + amp * Math.sin(t * cycles * 2 * Math.PI + phase);
    pts.push({ x, y });
  }
  return pts;
}

function toPath(pts: Array<{ x: number; y: number }>): string {
  return pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
}

const RUNG_COLORS = ["#38bdf8", "#f472b6", "#fbbf24", "#34d399", "#a78bfa"];

/** G-only double helix, meant to be embedded inside another <svg>. */
export function HelixStrands({
  xCenter,
  yStart,
  yEnd,
  amp = 36,
  cycles = 3,
  rungEvery = 9,
  strokeA = "#14b8a6",
  strokeB = "#818cf8",
  strokeWidth = 6,
  opacity = 1,
}: {
  xCenter: number;
  yStart: number;
  yEnd: number;
  amp?: number;
  cycles?: number;
  rungEvery?: number;
  strokeA?: string;
  strokeB?: string;
  strokeWidth?: number;
  opacity?: number;
}) {
  const a = helixPoints(xCenter, yStart, yEnd, amp, cycles, 0, 48);
  const b = helixPoints(xCenter, yStart, yEnd, amp, cycles, Math.PI, 48);
  const total = 220;
  const rungs: ReactNode[] = [];
  for (let i = 0; i <= total; i += rungEvery) {
    const t = i / total;
    const y = yStart + (yEnd - yStart) * t;
    const theta = t * cycles * 2 * Math.PI;
    const half = amp * Math.abs(Math.sin(theta));
    if (half < 5) continue;
    const x1 = xCenter - half;
    const x2 = xCenter + half;
    rungs.push(
      <line
        key={i}
        x1={x1.toFixed(1)}
        y1={y.toFixed(1)}
        x2={x2.toFixed(1)}
        y2={y.toFixed(1)}
        stroke={RUNG_COLORS[Math.round(t * 40) % RUNG_COLORS.length]}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.7}
      />
    );
  }
  return (
    <g opacity={opacity}>
      {rungs}
      <path d={toPath(a)} fill="none" stroke={strokeA} strokeWidth={strokeWidth} strokeLinecap="round" />
      <path d={toPath(b)} fill="none" stroke={strokeB} strokeWidth={strokeWidth} strokeLinecap="round" />
      {[0.08, 0.3, 0.55, 0.8, 0.96].map((t, i) => {
        const y = yStart + (yEnd - yStart) * t;
        const c = i % 2 === 0 ? strokeA : strokeB;
        const x = xCenter + amp * Math.sin(t * cycles * 2 * Math.PI + (i % 2 === 0 ? 0 : Math.PI));
        return <circle key={t} cx={x} cy={y} r={strokeWidth * 0.95} fill={c} opacity={0.9} />;
      })}
    </g>
  );
}

/** Standalone decorative DNA helix. */
export function DnaHelixArt({ className = "h-40 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 260" className={className} role="img" aria-label="DNA double helix illustration">
      <circle cx="70" cy="130" r="60" className="fill-teal-500/10 dark:fill-teal-400/10" />
      <circle cx="70" cy="130" r="46" className="fill-indigo-500/10 dark:fill-indigo-400/10" />
      <HelixStrands xCenter={70} yStart={14} yEnd={246} amp={36} cycles={3} rungEvery={10} />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Hero illustration — "from chromosome to clinic"                            */
/* -------------------------------------------------------------------------- */

export function GenomeHeroArt({ className = "w-full" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 560 470"
      className={className}
      role="img"
      aria-label="Illustrated genome journey: chromosome, gene, variant, pathway, therapeutic and disease"
    >
      <defs>
        <linearGradient id="ga-hero-blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="ga-hero-blob2" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fda4af" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0.35" />
        </linearGradient>
        <filter id="ga-card-shadow" x="-30%" y="-30%" width="160%" height="180%">
          <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#0f172a" floodOpacity="0.14" />
        </filter>
        <filter id="ga-soft-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="8" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Ambient background shapes */}
      <ellipse cx="288" cy="232" rx="208" ry="196" fill="url(#ga-hero-blob)" />
      <ellipse cx="356" cy="120" rx="120" ry="96" fill="url(#ga-hero-blob2)" />
      <circle cx="288" cy="236" r="218" fill="none" className="stroke-slate-400/30 dark:stroke-slate-500/30" strokeDasharray="3 8" />
      <circle cx="288" cy="236" r="172" fill="none" className="stroke-slate-400/25 dark:stroke-slate-500/25" strokeDasharray="2 10" />

      {/* Dotted connectors between helix and cards */}
      <g fill="none" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="2 7" className="stroke-slate-400/60 dark:stroke-slate-500/60">
        <path d="M246 104 C210 104 188 76 148 72" />
        <path d="M246 214 C200 214 178 204 132 202" />
        <path d="M250 330 C216 330 190 338 162 338" />
        <path d="M330 106 C366 106 390 82 414 82" />
        <path d="M332 214 C374 214 402 210 442 210" />
        <path d="M326 334 C360 334 382 346 396 346" />
      </g>

      {/* DNA helix */}
      <g className="animate-float-slow" style={{ transformOrigin: "288px 235px" }}>
        <ellipse cx="288" cy="238" rx="70" ry="150" fill="#14b8a6" opacity="0.1" filter="url(#ga-soft-glow)" />
        <HelixStrands xCenter={288} yStart={58} yEnd={416} amp={40} cycles={3.25} rungEvery={7} strokeWidth={7} />
      </g>

      {/* Floating particles */}
      <g>
        <circle cx="212" cy="54" r="5" fill="#14b8a6" className="animate-pulse-soft" />
        <circle cx="372" cy="30" r="4" fill="#f472b6" className="animate-pulse-soft" />
        <circle cx="140" cy="264" r="4" fill="#fbbf24" />
        <circle cx="438" cy="278" r="5" fill="#818cf8" className="animate-pulse-soft" />
        <circle cx="352" cy="438" r="4" fill="#34d399" />
        <circle cx="206" cy="432" r="3" fill="#38bdf8" />
        <path d="M180 132 l4 -9 l4 9 l9 4 l-9 4 l-4 9 l-4 -9 l-9 -4 z" fill="#fbbf24" opacity="0.9" />
        <path d="M402 404 l3 -7 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 z" fill="#a78bfa" opacity="0.9" />
      </g>

      {/* Card: chromosome */}
      <g transform="translate(14 26) rotate(-5)" filter="url(#ga-card-shadow)">
        <rect width="132" height="94" rx="20" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.5" />
        <g transform="translate(16 12)">
          {[
            { x: 4, h: 50, w: 11 },
            { x: 24, h: 40, w: 10 },
            { x: 42, h: 56, w: 12 },
          ].map((c, i) => (
            <g key={i} transform={`translate(${c.x} ${62 - c.h})`}>
              <rect width={c.w} height={c.h} rx={c.w / 2} fill={i === 2 ? "#99f6e4" : "#e2e8f0"} />
              {Array.from({ length: 4 }).map((_, j) => (
                <rect
                  key={j}
                  x={1}
                  y={8 + j * (c.h / 5)}
                  width={c.w - 2}
                  height={3}
                  rx={1.5}
                  fill={j === 1 ? "#fb7185" : i === 2 && j === 2 ? "#14b8a6" : "#64748b"}
                  opacity={j === 1 ? 0.9 : 0.6}
                />
              ))}
            </g>
          ))}
        </g>
        <text x="92" y="40" fontSize="9" fontWeight="700" className="fill-slate-700 dark:fill-slate-200" letterSpacing="0.6">
          chr17
        </text>
        <text x="92" y="53" fontSize="8" className="fill-teal-600 dark:fill-teal-300" fontWeight="600">
          −5.6 Mb
        </text>
        <text x="16" y="82" fontSize="8" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
          CHROMOSOME
        </text>
      </g>

      {/* Card: gene */}
      <g transform="translate(0 156) rotate(3)" filter="url(#ga-card-shadow)">
        <rect width="132" height="94" rx="20" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.5" />
        <path d="M14 40 H118" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" />
        {[
          { x: 18, w: 18, h: 22 },
          { x: 44, w: 14, h: 18 },
          { x: 66, w: 24, h: 26 },
          { x: 98, w: 14, h: 18 },
        ].map((e, i) => (
          <rect
            key={i}
            x={e.x}
            y={40 - e.h / 2}
            width={e.w}
            height={e.h}
            rx="5"
            fill={i === 2 ? "#14b8a6" : "#5eead4"}
            stroke="#0d9488"
            strokeWidth="1"
          />
        ))}
        <path d="M104 22 l12 8 l-12 8" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="16" y="82" fontSize="8" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
          GENE
        </text>
        <text x="96" y="82" fontSize="8" fontWeight="700" className="fill-teal-600 dark:fill-teal-300">
          BRCA1
        </text>
      </g>

      {/* Card: variant */}
      <g transform="translate(26 294) rotate(-3)" filter="url(#ga-card-shadow)">
        <rect width="132" height="94" rx="20" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.5" />
        <circle cx="30" cy="38" r="15" fill="#fee2e2" />
        <text x="30" y="43" textAnchor="middle" fontSize="15" fontWeight="800" fill="#e11d48">
          A
        </text>
        <path d="M50 38 H80" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="1 6" />
        <path d="M80 32 l8 6 l-8 6" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="102" cy="38" r="15" fill="#ccfbf1" />
        <text x="102" y="43" textAnchor="middle" fontSize="15" fontWeight="800" fill="#0d9488">
          G
        </text>
        <text x="16" y="82" fontSize="8" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
          VARIANT
        </text>
        <text x="86" y="82" fontSize="8" fontWeight="700" className="fill-rose-500">
          c.5266
        </text>
      </g>

      {/* Card: pathway */}
      <g transform="translate(410 34) rotate(4)" filter="url(#ga-card-shadow)">
        <rect width="132" height="94" rx="20" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.5" />
        <g stroke="#94a3b8" strokeWidth="2" strokeLinecap="round">
          <line x1="26" y1="22" x2="58" y2="36" />
          <line x1="58" y1="36" x2="36" y2="54" />
          <line x1="58" y1="36" x2="94" y2="24" />
          <line x1="58" y1="36" x2="88" y2="54" />
          <line x1="94" y1="24" x2="108" y2="46" />
          <line x1="36" y1="54" x2="62" y2="60" />
        </g>
        <circle cx="26" cy="22" r="7" fill="#5eead4" stroke="#0d9488" strokeWidth="2" />
        <circle cx="58" cy="36" r="9" fill="#818cf8" stroke="#4f46e5" strokeWidth="2" />
        <circle cx="36" cy="54" r="6" fill="#fbbf24" stroke="#d97706" strokeWidth="2" />
        <circle cx="94" cy="24" r="7" fill="#f472b6" stroke="#db2777" strokeWidth="2" />
        <circle cx="88" cy="54" r="6" fill="#38bdf8" stroke="#0284c7" strokeWidth="2" />
        <circle cx="108" cy="46" r="4" fill="#c4b5fd" />
        <text x="16" y="82" fontSize="8" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
          PATHWAY
        </text>
        <text x="86" y="82" fontSize="8" fontWeight="700" className="fill-indigo-500 dark:fill-indigo-300">
          Reactome
        </text>
      </g>

      {/* Card: therapeutic */}
      <g transform="translate(438 166) rotate(-4)" filter="url(#ga-card-shadow)">
        <rect width="122" height="94" rx="20" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.5" />
        <g transform="translate(16 14) rotate(-38 40 26)">
          <rect x="8" y="17" width="64" height="20" rx="10" fill="#14b8a6" />
          <path d="M40 17 h22 a10 10 0 0 1 0 20 h-22 z" fill="#f8fafc" />
          <rect x="8" y="17" width="64" height="20" rx="10" fill="none" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="1.5" />
          <rect x="16" y="21" width="18" height="4" rx="2" fill="#ffffff" opacity="0.6" />
        </g>
        <g transform="translate(84 12)">
          <polygon points="14,2 25,8 25,21 14,27 3,21 3,8" fill="none" stroke="#818cf8" strokeWidth="2" />
          <circle cx="14" cy="14.5" r="3" fill="#818cf8" />
        </g>
        <text x="14" y="82" fontSize="8" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
          THERAPEUTIC
        </text>
      </g>

      {/* Card: disease */}
      <g transform="translate(394 302) rotate(3)" filter="url(#ga-card-shadow)">
        <rect width="132" height="94" rx="20" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.5" />
        <path
          d="M40 16 c14 -6 30 2 34 14 c8 4 12 14 8 22 c-4 10 -16 14 -28 12 c-10 4 -24 0 -28 -10 c-8 -6 -8 -18 0 -24 c2 -8 6 -12 14 -14 z"
          fill="#ffe4e6"
          stroke="#fb7185"
          strokeWidth="2"
        />
        <circle cx="56" cy="38" r="11" fill="#fb7185" opacity="0.75" />
        <circle cx="52" cy="34" r="4" fill="#be123c" opacity="0.55" />
        <circle cx="78" cy="28" r="3" fill="#f43f5e" />
        <circle cx="82" cy="50" r="3.5" fill="#f43f5e" />
        <circle cx="40" cy="52" r="2.5" fill="#f43f5e" />
        <text x="16" y="82" fontSize="8" fontWeight="700" letterSpacing="1.4" className="fill-slate-400 dark:fill-slate-500">
          DISEASE
        </text>
      </g>

      {/* Corner badges */}
      <g transform="translate(476 414)">
        <rect width="70" height="24" rx="12" className="fill-white stroke-slate-200 dark:fill-slate-900 dark:stroke-slate-700" strokeWidth="1.2" />
        <circle cx="13" cy="12" r="4" fill="#14b8a6" />
        <text x="24" y="15.5" fontSize="8" fontWeight="700" className="fill-slate-600 dark:fill-slate-300" letterSpacing="0.5">
          GRCh38
        </text>
      </g>
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Decorative chromosome glyph (stylised G-banding)                           */
/* -------------------------------------------------------------------------- */

const GLYPH_BANDS = [
  "#f1f5f9",
  "#cbd5e1",
  "#f1f5f9",
  "#64748b",
  "#e2e8f0",
  "#94a3b8",
  "#fb7185", // centromere
  "#cbd5e1",
  "#f1f5f9",
  "#334155",
  "#e2e8f0",
  "#94a3b8",
  "#f1f5f9",
];

const TONE_GLOW: Record<string, string> = {
  teal: "#5eead4",
  violet: "#c4b5fd",
  rose: "#fda4af",
  amber: "#fde68a",
  sky: "#7dd3fc",
  emerald: "#6ee7b7",
  indigo: "#a5b4fc",
};

export function ChromosomeGlyph({
  tone = "teal",
  className = "h-24 w-auto",
  glow = true,
}: {
  tone?: keyof typeof TONE_GLOW | string;
  className?: string;
  glow?: boolean;
}) {
  const glowColor = TONE_GLOW[tone] || TONE_GLOW.teal;
  return (
    <svg viewBox="0 0 60 144" className={className} role="img" aria-label="Chromosome illustration">
      <defs>
        <clipPath id="ga-glyph-clip">
          <rect x="21" y="8" width="18" height="128" rx="9" />
        </clipPath>
        <linearGradient id="ga-glyph-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.18" />
        </linearGradient>
      </defs>
      {glow ? <circle cx="30" cy="72" r="46" fill={glowColor} opacity="0.38" className="blur-xl" /> : null}
      <g clipPath="url(#ga-glyph-clip)">
        {GLYPH_BANDS.map((color, i) => (
          <rect key={i} x="21" y={8 + i * (128 / GLYPH_BANDS.length)} width="18" height={128 / GLYPH_BANDS.length + 0.6} fill={color} />
        ))}
        <rect x="21" y="8" width="18" height="128" fill="url(#ga-glyph-sheen)" />
      </g>
      <rect x="21" y="8" width="18" height="128" rx="9" fill="none" className="stroke-slate-400/70 dark:stroke-slate-500/70" strokeWidth="1.2" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Mini concept illustrations                                                 */
/* -------------------------------------------------------------------------- */

export function GeneGlyph({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 110" className={className} role="img" aria-label="Gene structure illustration">
      <defs>
        <linearGradient id="ga-gene-exon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="56" rx="74" ry="40" fill="#14b8a6" opacity="0.12" />
      <path d="M16 56 H164" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 56 l8 -5 v10 z M74 56 l8 -5 v10 z M140 56 l8 -5 v10 z" className="fill-slate-400 dark:fill-slate-500" />
      {[
        { x: 22, w: 24, h: 30 },
        { x: 54, w: 18, h: 24 },
        { x: 80, w: 34, h: 38 },
        { x: 122, w: 18, h: 24 },
        { x: 146, w: 18, h: 30 },
      ].map((e, i) => (
        <rect key={i} x={e.x} y={56 - e.h / 2} width={e.w} height={e.h} rx="7" fill="url(#ga-gene-exon)" stroke="#0d9488" strokeWidth="1.5" />
      ))}
      <text x="22" y="16" fontSize="10" fontWeight="700" className="fill-slate-400 dark:fill-slate-500">
        5′
      </text>
      <text x="152" y="16" fontSize="10" fontWeight="700" className="fill-slate-400 dark:fill-slate-500">
        3′
      </text>
    </svg>
  );
}

export function VariantGlyph({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 110" className={className} role="img" aria-label="Genetic variant illustration">
      <ellipse cx="90" cy="56" rx="74" ry="40" fill="#f43f5e" opacity="0.1" />
      <path d="M20 80 C50 50 70 96 92 60 C112 28 136 70 160 36" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <path d="M20 64 C50 34 70 80 92 44 C112 12 136 54 160 20" fill="none" stroke="#818cf8" strokeWidth="4" strokeLinecap="round" opacity="0.65" />
      <circle cx="56" cy="58" r="22" fill="#fee2e2" stroke="#fb7185" strokeWidth="2.5" />
      <text x="56" y="65" textAnchor="middle" fontSize="22" fontWeight="800" fill="#e11d48">
        A
      </text>
      <path d="M86 58 H110" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" />
      <path d="M108 51 l10 7 l-10 7" fill="none" className="stroke-slate-500 dark:stroke-slate-400" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="136" cy="58" r="22" fill="#ccfbf1" stroke="#2dd4bf" strokeWidth="2.5" />
      <text x="136" y="65" textAnchor="middle" fontSize="22" fontWeight="800" fill="#0d9488">
        G
      </text>
    </svg>
  );
}

export function DiseaseGlyph({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 110" className={className} role="img" aria-label="Disease cell illustration">
      <defs>
        <radialGradient id="ga-cell-grad" cx="0.4" cy="0.35" r="0.8">
          <stop offset="0%" stopColor="#fecdd3" />
          <stop offset="100%" stopColor="#fda4af" />
        </radialGradient>
      </defs>
      <ellipse cx="90" cy="56" rx="76" ry="42" fill="#fb7185" opacity="0.12" />
      <path
        d="M52 20 c22 -10 48 2 56 22 c14 6 22 22 14 36 c-8 16 -28 24 -46 20 c-16 6 -40 0 -46 -16 c-14 -10 -14 -30 0 -40 c4 -12 10 -18 22 -22 z"
        fill="url(#ga-cell-grad)"
        stroke="#fb7185"
        strokeWidth="2.5"
      />
      <circle cx="86" cy="58" r="22" fill="#e11d48" opacity="0.72" />
      <circle cx="79" cy="51" r="8" fill="#9f1239" opacity="0.5" />
      <circle cx="128" cy="36" r="5" fill="#f43f5e" />
      <circle cx="134" cy="68" r="6" fill="#f43f5e" />
      <circle cx="58" cy="76" r="4" fill="#f43f5e" />
      <circle cx="150" cy="52" r="3" fill="#fda4af" />
      <path d="M24 92 C46 84 66 100 92 90 C118 82 140 96 160 86" fill="none" stroke="#f472b6" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 8" opacity="0.7" />
    </svg>
  );
}

export function PathwayGlyph({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 110" className={className} role="img" aria-label="Biological pathway network illustration">
      <ellipse cx="90" cy="56" rx="74" ry="40" fill="#818cf8" opacity="0.12" />
      <g stroke="#94a3b8" strokeWidth="2.5" strokeLinecap="round" opacity="0.85">
        <line x1="34" y1="34" x2="72" y2="52" />
        <line x1="72" y1="52" x2="44" y2="80" />
        <line x1="72" y1="52" x2="110" y2="30" />
        <line x1="72" y1="52" x2="112" y2="74" />
        <line x1="110" y1="30" x2="144" y2="46" />
        <line x1="44" y1="80" x2="80" y2="88" />
        <line x1="112" y1="74" x2="144" y2="46" />
        <line x1="112" y1="74" x2="80" y2="88" />
      </g>
      <circle cx="34" cy="34" r="11" fill="#5eead4" stroke="#0d9488" strokeWidth="2.5" />
      <circle cx="72" cy="52" r="14" fill="#818cf8" stroke="#4f46e5" strokeWidth="2.5" />
      <circle cx="44" cy="80" r="9" fill="#fbbf24" stroke="#d97706" strokeWidth="2.5" />
      <circle cx="110" cy="30" r="10" fill="#f472b6" stroke="#db2777" strokeWidth="2.5" />
      <circle cx="112" cy="74" r="10" fill="#38bdf8" stroke="#0284c7" strokeWidth="2.5" />
      <circle cx="144" cy="46" r="8" fill="#c4b5fd" stroke="#7c3aed" strokeWidth="2.5" />
      <circle cx="80" cy="88" r="6" fill="#fda4af" stroke="#e11d48" strokeWidth="2.5" />
    </svg>
  );
}

export function DrugGlyph({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 110" className={className} role="img" aria-label="Therapeutic capsule illustration">
      <defs>
        <linearGradient id="ga-capsule" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <ellipse cx="90" cy="56" rx="74" ry="40" fill="#2dd4bf" opacity="0.12" />
      <g transform="translate(90 58) rotate(-32)">
        <rect x="-46" y="-20" width="92" height="40" rx="20" fill="url(#ga-capsule)" />
        <path d="M0 -20 h26 a20 20 0 0 1 0 40 h-26 z" className="fill-slate-50 dark:fill-slate-200" />
        <rect x="-46" y="-20" width="92" height="40" rx="20" fill="none" className="stroke-slate-300 dark:stroke-slate-500" strokeWidth="2" />
        <rect x="-34" y="-13" width="30" height="6" rx="3" fill="#ffffff" opacity="0.55" />
        <circle cx="22" cy="2" r="4" fill="#14b8a6" opacity="0.65" />
      </g>
      <g transform="translate(142 24)">
        <polygon points="12,0 22,6 22,18 12,24 2,18 2,6" fill="none" stroke="#818cf8" strokeWidth="2.5" />
        <circle cx="12" cy="12" r="3" fill="#818cf8" />
      </g>
      <circle cx="30" cy="82" r="4" fill="#f472b6" />
      <circle cx="44" cy="24" r="3" fill="#fbbf24" />
    </svg>
  );
}

export function SearchGlyph({ className = "h-24 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 110" className={className} role="img" aria-label="Search illustration">
      <ellipse cx="86" cy="54" rx="72" ry="40" fill="#38bdf8" opacity="0.12" />
      <circle cx="78" cy="48" r="32" fill="#e0f2fe" stroke="#0284c7" strokeWidth="5" />
      <circle cx="78" cy="48" r="25" fill="none" stroke="#7dd3fc" strokeWidth="1.5" strokeDasharray="3 4" />
      <path d="M102 72 l24 22" stroke="#0284c7" strokeWidth="8" strokeLinecap="round" />
      <g stroke="#0ea5e9" strokeWidth="2.5" strokeLinecap="round">
        <line x1="66" y1="36" x2="90" y2="36" />
        <line x1="62" y1="46" x2="94" y2="46" />
        <line x1="68" y1="56" x2="88" y2="56" />
      </g>
      <g stroke="#818cf8" strokeWidth="3" strokeLinecap="round">
        <line x1="66" y1="36" x2="90" y2="36" strokeDasharray="4 0" transform="rotate(12 78 46)" />
      </g>
      <circle cx="66" cy="36" r="3.5" fill="#14b8a6" />
      <circle cx="90" cy="36" r="3.5" fill="#f472b6" />
      <circle cx="62" cy="46" r="3.5" fill="#818cf8" />
      <circle cx="94" cy="46" r="3.5" fill="#fbbf24" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Composite "art panels" used in PageHeader                                  */
/* -------------------------------------------------------------------------- */

function ArtPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-hidden="true">
      <defs>
        <linearGradient id="ga-art-panel" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.55" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ddd6fe" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel)" />
      <circle cx="196" cy="38" r="16" fill="#fde68a" opacity="0.8" />
      <circle cx="36" cy="132" r="20" fill="#fbcfe8" opacity="0.65" />
      <circle cx="205" cy="122" r="7" fill="#5eead4" opacity="0.9" />
      <circle cx="46" cy="40" r="4" fill="#a5b4fc" opacity="0.9" />
      <path d="M176 132 l4 -8 l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 z" fill="#fbbf24" opacity="0.85" />
      {children}
    </svg>
  );
}

export function ChromosomesArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Chromosome illustration">
      <defs>
        <linearGradient id="ga-art-panel-c" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ddd6fe" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="ga-chr-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-c)" />
      <circle cx="42" cy="38" r="5" fill="#a5b4fc" opacity="0.85" />
      <circle cx="204" cy="126" r="7" fill="#5eead4" />
      <path d="M34 132 l4 -8 l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 z" fill="#fbbf24" opacity="0.9" />
      {[
        { x: 62, h: 104, w: 24, y: 34, tone: "#64748b", glow: "#5eead4" },
        { x: 108, h: 122, w: 28, y: 22, tone: "#475569", glow: "#818cf8" },
        { x: 158, h: 86, w: 22, y: 44, tone: "#64748b", glow: "#f472b6" },
      ].map((c, idx) => {
        const clip = `ga-chr-clip-${idx}`;
        const bandCount = 11;
        return (
          <g key={idx}>
            <ellipse cx={c.x + c.w / 2} cy={c.y + c.h / 2} rx={c.w * 1.5} ry={c.h * 0.56} fill={c.glow} opacity="0.3" className="blur-md" />
            <clipPath id={clip}>
              <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={c.w / 2} />
            </clipPath>
            <g clipPath={`url(#${clip})`}>
              <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="#f1f5f9" />
              {Array.from({ length: bandCount }).map((_, i) => {
                const isCentromere = i === Math.floor(bandCount * 0.42);
                const dark = [1, 3, 5, 8, 10].includes(i);
                return (
                  <rect
                    key={i}
                    x={c.x}
                    y={c.y + (i * c.h) / bandCount}
                    width={c.w}
                    height={c.h / bandCount + 0.6}
                    fill={isCentromere ? "#fb7185" : dark ? "#64748b" : i % 2 === 0 ? "#f8fafc" : "#cbd5e1"}
                  />
                );
              })}
              <rect x={c.x} y={c.y} width={c.w} height={c.h} fill="url(#ga-chr-sheen)" />
            </g>
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={c.w / 2} fill="none" className="stroke-slate-400/70 dark:stroke-slate-500/70" strokeWidth="1.4" />
          </g>
        );
      })}
    </svg>
  );
}

export function DiseasesArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Disease illustration">
      <defs>
        <linearGradient id="ga-art-panel-d" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fecdd3" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#fde68a" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ddd6fe" stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id="ga-art-cell" cx="0.4" cy="0.35" r="0.85">
          <stop offset="0%" stopColor="#ffe4e6" />
          <stop offset="100%" stopColor="#fda4af" />
        </radialGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-d)" />
      <circle cx="200" cy="40" r="6" fill="#5eead4" />
      <circle cx="38" cy="128" r="5" fill="#a5b4fc" />
      <g className="animate-float-slow">
        <path
          d="M82 30 c26 -12 58 4 66 26 c18 8 26 28 16 46 c-10 20 -36 30 -58 24 c-20 8 -48 0 -56 -20 c-18 -12 -18 -38 0 -50 c6 -14 16 -20 32 -26 z"
          fill="url(#ga-art-cell)"
          stroke="#fb7185"
          strokeWidth="2.5"
        />
        <circle cx="122" cy="78" r="26" fill="#e11d48" opacity="0.7" />
        <circle cx="113" cy="69" r="9" fill="#9f1239" opacity="0.5" />
        <circle cx="178" cy="48" r="6" fill="#f43f5e" />
        <circle cx="184" cy="88" r="7" fill="#f43f5e" />
        <circle cx="78" cy="104" r="5" fill="#f43f5e" />
        <circle cx="64" cy="70" r="4" fill="#fb7185" />
      </g>
      <path d="M46 132 C74 122 100 142 130 130 C158 120 182 136 202 122" fill="none" stroke="#f472b6" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="2 9" opacity="0.8" />
    </svg>
  );
}

export function PathwaysArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Pathway illustration">
      <defs>
        <linearGradient id="ga-art-panel-p" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#99f6e4" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-p)" />
      <g stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" opacity="0.9">
        <line x1="62" y1="56" x2="108" y2="82" />
        <line x1="108" y1="82" x2="72" y2="122" />
        <line x1="108" y1="82" x2="152" y2="46" />
        <line x1="108" y1="82" x2="160" y2="112" />
        <line x1="152" y1="46" x2="192" y2="70" />
        <line x1="72" y1="122" x2="116" y2="134" />
        <line x1="160" y1="112" x2="192" y2="70" />
        <line x1="160" y1="112" x2="116" y2="134" />
      </g>
      <g className="animate-float-slow">
        <circle cx="62" cy="56" r="14" fill="#5eead4" stroke="#0d9488" strokeWidth="3" />
        <circle cx="108" cy="82" r="18" fill="#818cf8" stroke="#4f46e5" strokeWidth="3" />
        <circle cx="72" cy="122" r="11" fill="#fbbf24" stroke="#d97706" strokeWidth="3" />
        <circle cx="152" cy="46" r="13" fill="#f472b6" stroke="#db2777" strokeWidth="3" />
        <circle cx="160" cy="112" r="13" fill="#38bdf8" stroke="#0284c7" strokeWidth="3" />
        <circle cx="192" cy="70" r="10" fill="#c4b5fd" stroke="#7c3aed" strokeWidth="3" />
        <circle cx="116" cy="134" r="8" fill="#fda4af" stroke="#e11d48" strokeWidth="3" />
      </g>
      <circle cx="196" cy="132" r="6" fill="#5eead4" />
      <circle cx="40" cy="32" r="5" fill="#fbbf24" />
    </svg>
  );
}

export function TherapeuticsArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Therapeutics illustration">
      <defs>
        <linearGradient id="ga-art-panel-t" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#fbcfe8" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="ga-art-capsule" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-t)" />
      <circle cx="200" cy="38" r="6" fill="#fbbf24" />
      <circle cx="40" cy="132" r="6" fill="#a5b4fc" />
      <g className="animate-float-slow" transform="translate(112 82) rotate(-32)">
        <rect x="-60" y="-26" width="120" height="52" rx="26" fill="url(#ga-art-capsule)" />
        <path d="M0 -26 h34 a26 26 0 0 1 0 52 h-34 z" className="fill-slate-50 dark:fill-slate-200" />
        <rect x="-60" y="-26" width="120" height="52" rx="26" fill="none" className="stroke-slate-300 dark:stroke-slate-500" strokeWidth="2.5" />
        <rect x="-44" y="-17" width="38" height="8" rx="4" fill="#ffffff" opacity="0.55" />
        <circle cx="28" cy="3" r="5" fill="#14b8a6" opacity="0.6" />
      </g>
      <g transform="translate(186 104)">
        <polygon points="16,0 30,8 30,24 16,32 2,24 2,8" fill="none" stroke="#818cf8" strokeWidth="3" />
        <circle cx="16" cy="16" r="4" fill="#818cf8" />
      </g>
      <g transform="translate(40 32)">
        <polygon points="12,0 22,6 22,18 12,24 2,18 2,6" fill="none" stroke="#f472b6" strokeWidth="2.5" />
        <circle cx="12" cy="12" r="3" fill="#f472b6" />
      </g>
    </svg>
  );
}

export function SearchArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Search illustration">
      <defs>
        <linearGradient id="ga-art-panel-s" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#c7d2fe" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#99f6e4" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-s)" />
      <circle cx="198" cy="124" r="6" fill="#fbbf24" />
      <circle cx="46" cy="36" r="4" fill="#f472b6" />
      <g className="animate-float-slow">
        <circle cx="106" cy="78" r="46" fill="#f0f9ff" stroke="#0284c7" strokeWidth="7" />
        <circle cx="106" cy="78" r="36" fill="none" stroke="#7dd3fc" strokeWidth="2" strokeDasharray="4 5" />
        <path d="M140 112 l36 34" stroke="#0284c7" strokeWidth="11" strokeLinecap="round" />
        <g stroke="#38bdf8" strokeWidth="4" strokeLinecap="round">
          <line x1="88" y1="62" x2="124" y2="62" />
          <line x1="82" y1="78" x2="130" y2="78" />
          <line x1="90" y1="94" x2="122" y2="94" />
        </g>
        <circle cx="88" cy="62" r="6" fill="#14b8a6" />
        <circle cx="124" cy="62" r="6" fill="#f472b6" />
        <circle cx="82" cy="78" r="6" fill="#818cf8" />
        <circle cx="130" cy="78" r="6" fill="#fbbf24" />
        <circle cx="90" cy="94" r="6" fill="#38bdf8" />
        <circle cx="122" cy="94" r="6" fill="#fb7185" />
      </g>
    </svg>
  );
}

export function GenePanelArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Gene illustration">
      <defs>
        <linearGradient id="ga-art-panel-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.65" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ddd6fe" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="ga-art-exon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5eead4" />
          <stop offset="100%" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-g)" />
      <circle cx="198" cy="42" r="6" fill="#fbbf24" />
      <circle cx="42" cy="128" r="5" fill="#f472b6" />
      <g className="animate-float-slow">
        <path d="M40 86 H200" className="stroke-slate-300 dark:stroke-slate-500" strokeWidth="4" strokeLinecap="round" />
        <path d="M64 86 l10 -6 v12 z M122 86 l10 -6 v12 z M186 86 l10 -6 v12 z" className="fill-slate-400 dark:fill-slate-500" />
        {[
          { x: 48, w: 26, h: 40 },
          { x: 86, w: 20, h: 32 },
          { x: 112, w: 32, h: 48 },
          { x: 156, w: 22, h: 34 },
          { x: 180, w: 18, h: 28 },
        ].map((e, i) => (
          <rect key={i} x={e.x} y={86 - e.h / 2} width={e.w} height={e.h} rx="9" fill="url(#ga-art-exon)" stroke="#0d9488" strokeWidth="2" />
        ))}
      </g>
    </svg>
  );
}

export function VariantPanelArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Variant illustration">
      <defs>
        <linearGradient id="ga-art-panel-v" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fecdd3" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#ddd6fe" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-v)" />
      <g className="animate-float-slow">
        <path d="M42 132 C78 96 106 144 130 104 C152 68 180 96 202 62" fill="none" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        <path d="M42 112 C78 76 106 124 130 84 C152 48 180 76 202 42" fill="none" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" opacity="0.6" />
        <circle cx="82" cy="88" r="27" fill="#ffe4e6" stroke="#fb7185" strokeWidth="3" />
        <text x="82" y="98" textAnchor="middle" fontSize="28" fontWeight="800" fill="#e11d48">
          A
        </text>
        <path d="M118 88 H146" className="stroke-slate-400 dark:stroke-slate-400" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="1 8" />
        <path d="M144 80 l11 8 l-11 8" fill="none" className="stroke-slate-500 dark:stroke-slate-300" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="174" cy="88" r="27" fill="#ccfbf1" stroke="#2dd4bf" strokeWidth="3" />
        <text x="174" y="98" textAnchor="middle" fontSize="28" fontWeight="800" fill="#0d9488">
          G
        </text>
      </g>
      <circle cx="196" cy="132" r="6" fill="#fbbf24" />
      <circle cx="42" cy="36" r="5" fill="#5eead4" />
    </svg>
  );
}

export function GeneArt({ className = "h-36 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 170" className={className} role="img" aria-label="Gene illustration">
      <defs>
        <linearGradient id="ga-art-panel-gene" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#bae6fd" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#ddd6fe" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <rect x="14" y="12" width="212" height="146" rx="34" fill="url(#ga-art-panel-gene)" />
      <g transform="translate(120 90)">
        <HelixStrands xCenter={0} yStart={-58} yEnd={58} amp={24} cycles={2} rungEvery={12} strokeWidth={5} />
      </g>
      <circle cx="202" cy="34" r="6" fill="#fbbf24" />
      <circle cx="40" cy="130" r="5" fill="#f472b6" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  States                                                                      */
/* -------------------------------------------------------------------------- */

export function EmptyArt({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} role="img" aria-label="Empty results illustration">
      <ellipse cx="100" cy="68" rx="78" ry="48" fill="#94a3b8" opacity="0.12" />
      <circle cx="92" cy="60" r="32" fill="none" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="5" />
      <path d="M116 84 l22 22" className="stroke-slate-400 dark:stroke-slate-500" strokeWidth="7" strokeLinecap="round" />
      <path d="M76 60 h32 M84 50 h16 M86 70 h12" className="stroke-slate-300 dark:stroke-slate-600" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="160" cy="34" r="5" fill="#5eead4" />
      <circle cx="36" cy="98" r="4" fill="#a5b4fc" />
    </svg>
  );
}

export function ErrorArt({ className = "h-28 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 130" className={className} role="img" aria-label="Error illustration">
      <ellipse cx="100" cy="68" rx="78" ry="48" fill="#fb7185" opacity="0.12" />
      <path d="M100 26 L146 74 L100 108 L54 74 Z" fill="#ffe4e6" stroke="#fb7185" strokeWidth="4" strokeLinejoin="round" />
      <path d="M100 52 v24" stroke="#e11d48" strokeWidth="6" strokeLinecap="round" />
      <circle cx="100" cy="88" r="4" fill="#e11d48" />
      <path d="M36 40 l10 6 M164 48 l-10 6 M44 100 l8 -6" className="stroke-rose-400" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function NotFoundArt({ className = "h-56 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 220" className={className} role="img" aria-label="Not found illustration">
      <defs>
        <linearGradient id="ga-404-blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="115" rx="140" ry="96" fill="url(#ga-404-blob)" />
      <g opacity="0.9">
        <HelixStrands xCenter={160} yStart={30} yEnd={190} amp={34} cycles={2.3} rungEvery={11} strokeWidth={5} opacity={0.35} />
      </g>
      <text x="160" y="128" textAnchor="middle" fontSize="64" fontWeight="800" className="fill-slate-800 dark:fill-slate-100" letterSpacing="2">
        404
      </text>
      <circle cx="58" cy="56" r="7" fill="#fbbf24" />
      <circle cx="268" cy="170" r="8" fill="#f472b6" />
      <circle cx="252" cy="48" r="5" fill="#5eead4" />
    </svg>
  );
}

export function HelixLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10 text-sm text-slate-500 dark:text-slate-400">
      <div className="flex items-end gap-1.5" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="block w-2 rounded-full bg-gradient-to-t from-teal-500 to-indigo-400 animate-pulse-soft"
            style={{ height: `${14 + ((i * 7) % 18)}px`, animationDelay: `${i * 140}ms` }}
          />
        ))}
      </div>
      <span>{label}</span>
    </div>
  );
}

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 44" className={className} role="img" aria-label="GenomeAtlas logo">
      <defs>
        <linearGradient id="ga-logo-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="55%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="13" fill="url(#ga-logo-grad)" />
      <circle cx="34" cy="10" r="10" fill="#ffffff" opacity="0.12" />
      <g transform="translate(22 22)">
        <path d="M-8 -13 C 8 -6, -8 6, 8 13" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M8 -13 C -8 -6, 8 6, -8 13" fill="none" stroke="#bbf7d0" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="-6" y1="-6" x2="6" y2="-6" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <line x1="-3" y1="0" x2="3" y2="0" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
        <line x1="-6" y1="6" x2="6" y2="6" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      </g>
    </svg>
  );
}
