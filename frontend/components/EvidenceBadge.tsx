import {
  BadgeCheck,
  CircleQuestionMark,
  FlaskConical,
  Layers,
  ShieldCheck,
  ShieldExclamationPoint,
  Star,
  TriangleExclamationPoint,
  Check,
} from "lucide-react";

export function ClassificationBadge({
  classification,
  classificationGroup,
  showLabel = true,
}: {
  classification?: string | null;
  classificationGroup?: string | null;
  showLabel?: boolean;
}) {
  let label = classification || "Unclassified";
  let icon = <CircleQuestionMark size={12} />;
  let classes = "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700";
  if (classificationGroup === "pathogenic") {
    label = "Pathogenic / Likely pathogenic";
    icon = <ShieldExclamationPoint size={12} />;
    classes = "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900";
  } else if (classificationGroup === "vus") {
    label = "Uncertain significance";
    icon = <CircleQuestionMark size={12} />;
    classes = "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900";
  } else if (classificationGroup === "benign") {
    label = "Benign / Likely benign";
    icon = <ShieldCheck size={12} />;
    classes = "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900";
  } else if (classificationGroup === "conflicting") {
    label = "Conflicting classifications";
    icon = <TriangleExclamationPoint size={12} />;
    classes = "bg-orange-50 text-orange-700 ring-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:ring-orange-900";
  }
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${classes}`}>
      {icon}
      {showLabel ? label : classification}
    </span>
  );
}

export function ReviewStars({ stars }: { stars: number | null | undefined }) {
  if (stars === null || stars === undefined) return null;
  const n = Math.max(0, Math.min(4, Math.round(stars)));
  return (
    <span
      className="inline-flex items-center gap-0.5 rounded-full bg-white/70 px-2 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200 dark:bg-slate-900/60 dark:text-slate-300 dark:ring-slate-700"
      title={`ClinVar review status: ${n} of 4 stars`}
    >
      {[0, 1, 2, 3].map((i) => (
        <Star key={i} size={11} className={i < n ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"} />
      ))}
      <span className="ml-0.5">{n}/4</span>
    </span>
  );
}

export function ApprovalBadge({ status }: { status: string | null | undefined }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900">
        <Check size={12} /> Approved
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900">
      <FlaskConical size={12} /> Investigational
    </span>
  );
}

export function EvidenceLevelBadge({ level, type }: { level: string; type?: string | null }) {
  const curated = level === "curated" || type === "uniprot_curated_annotation";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
        curated
          ? "bg-teal-50 text-teal-700 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:ring-teal-900"
          : "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700"
      }`}
    >
      {curated ? <BadgeCheck size={12} /> : <Layers size={12} />}
      {curated ? "UniProt curated annotation" : "Ensembl phenotype annotation"}
    </span>
  );
}

export function DiseasePathwayBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-900">
      Disease pathway
    </span>
  );
}
