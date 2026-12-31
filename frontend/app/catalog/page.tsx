"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, Database, Download, ExternalLink, RefreshCw, Search } from "lucide-react";
import { API_BASE, apiFetch } from "../../lib/api";

type CatalogGene = {
  hgnc_id: string; symbol: string; name: string | null; status: string | null;
  locus_type: string | null; chromosome: string | null; location: string | null;
  ensembl_gene_id: string | null; entrez_id: string | null;
};
type CatalogStatus = { source: string; status: string; record_count: number; retrieved_at: string | null; source_url?: string };
type CatalogResult = { total: number; catalog_total: number; offset: number; limit: number; genes: CatalogGene[]; status: string };

export default function GeneCatalogPage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [status, setStatus] = useState<CatalogStatus | null>(null);
  const [result, setResult] = useState<CatalogResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshingSymbol, setRefreshingSymbol] = useState<string | null>(null);
  const [sourceMessage, setSourceMessage] = useState<string | null>(null);

  const load = useCallback(async (q: string) => {
    setBusy(true); setError(null);
    try {
      const [catalog, catalogStatus] = await Promise.all([
        apiFetch<CatalogResult>("/catalog/genes", { params: { q, limit: 50, offset: 0 } }),
        apiFetch<CatalogStatus>("/catalog/status"),
      ]);
      setResult(catalog); setStatus(catalogStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setBusy(false); }
  }, []);

  useEffect(() => { void load(""); }, [load]);

  const refresh = async () => {
    setBusy(true); setError(null);
    try {
      const response = await fetch(API_BASE.replace(/\/+$/, "") + "/catalog/hgnc/refresh", { method: "POST", headers: { Accept: "application/json" } });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.detail?.message || "HGNC catalog update failed.");
      await load(submittedQuery);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e)); setBusy(false);
    }
  };

  const refreshEvidence = async (symbol: string) => {
    setRefreshingSymbol(symbol); setSourceMessage(null); setError(null);
    try {
      const url = `${API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE}/genes/${encodeURIComponent(symbol)}/graph?refresh=true`;
      const response = await fetch(url, { headers: { Accept: "application/json" } });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.detail?.message || `Could not refresh evidence for ${symbol}.`);
      const warningCount = Array.isArray(body?.warnings) ? body.warnings.length : 0;
      setSourceMessage(`${symbol}: refreshed gene, ClinVar, Reactome and ChEMBL evidence. ${body?.counts?.nodes ?? 0} graph nodes, ${body?.counts?.edges ?? 0} links${warningCount ? `; ${warningCount} source warning(s)` : ""}.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally { setRefreshingSymbol(null); }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault(); setSubmittedQuery(query.trim()); void load(query.trim());
  };

  return (
    <div className="space-y-7 pb-12 pt-8">
      <section className="rounded-3xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-teal-50 p-6 shadow-soft dark:border-slate-800 dark:from-slate-900 dark:to-slate-950 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Human reference gene catalog</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white">HGNC gene catalog</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Search the locally stored official HGNC complete set. This reference catalog is distinct from the
              annotation cache: a listed gene does not imply that its variants, pathways or clinical evidence are cached.
            </p>
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"><Database size={27} /></div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500">Local catalog records</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{status?.record_count?.toLocaleString() ?? "—"}</div>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500">Catalog status</div>
            <div className="mt-1 text-lg font-bold capitalize text-slate-900 dark:text-white">{status?.status?.replaceAll("_", " ") ?? "Checking…"}</div>
          </div>
          <div className="rounded-2xl border border-slate-200/70 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-900/70">
            <div className="text-xs text-slate-500">Last refresh</div>
            <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">{status?.retrieved_at ? new Date(status.retrieved_at).toLocaleString() : "Not downloaded"}</div>
          </div>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <form onSubmit={submit} className="flex min-w-0 flex-1 gap-2">
            <div className="relative min-w-0 flex-1">
              <Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search symbol, name, HGNC ID, Ensembl ID…" className="input-base h-11 w-full pl-10" />
            </div>
            <button className="btn-primary h-11 px-5" type="submit">Search</button>
          </form>
          <button type="button" disabled={busy} onClick={() => void refresh()} className="btn-secondary h-11 justify-center disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? <RefreshCw size={16} className="animate-spin" /> : <Download size={16} />}
            Download / update HGNC
          </button>
        </div>
        {status?.source_url ? <a href={status.source_url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-xs text-teal-700 hover:underline dark:text-teal-300">Official HGNC source <ExternalLink size={12} /></a> : null}
      </section>

      {sourceMessage ? <div role="status" className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">{sourceMessage}</div> : null}
      {error ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">{error}</div> : null}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-bold text-slate-900 dark:text-white">Reference genes</h2>
            <p className="text-xs text-slate-500">{result ? `${result.total.toLocaleString()} matches · ${result.catalog_total.toLocaleString()} catalog records` : "Waiting for local catalog…"}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Activity size={13} /> Local SQLite search</span>
        </div>
        {busy && !result ? <div className="p-8 text-sm text-slate-500">Loading local catalog…</div> : null}
        {result?.genes?.length ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {result.genes.map((gene) => (
              <div key={gene.hgnc_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="min-w-0">
                  <Link href={`/gene?identifier=${encodeURIComponent(gene.symbol)}`} className="font-semibold text-teal-700 hover:underline dark:text-teal-300">{gene.symbol}</Link>
                  <p className="mt-0.5 text-sm text-slate-700 dark:text-slate-200">{gene.name || "Approved gene symbol"}</p>
                  <p className="mt-1 text-xs text-slate-500">{gene.hgnc_id} · {gene.locus_type || "Locus type unavailable"}{gene.location ? ` · ${gene.location}` : ""}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  {gene.ensembl_gene_id ? <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">Ensembl: {gene.ensembl_gene_id}</span> : null}
                  {gene.entrez_id ? <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">Entrez: {gene.entrez_id}</span> : null}
                  {gene.chromosome ? <span className="rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-800">Chr {gene.chromosome}</span> : null}
                  <button type="button" disabled={Boolean(refreshingSymbol)} onClick={() => void refreshEvidence(gene.symbol)} className="inline-flex items-center gap-1 rounded-full border border-teal-200 px-2.5 py-1 font-semibold text-teal-700 hover:bg-teal-50 disabled:opacity-50 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950/60">
                    <RefreshCw size={12} className={refreshingSymbol === gene.symbol ? "animate-spin" : ""} />
                    {refreshingSymbol === gene.symbol ? "Refreshing…" : "Refresh sources"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-slate-500">
            {result?.status === "not_downloaded" ? "The HGNC catalog has not been downloaded yet. Connect to the internet and select Download / update HGNC." : "No matching genes were found."}
          </div>
        )}
      </section>
      <p className="text-xs leading-relaxed text-slate-500">Research reference data only. HGNC symbols and names are identifiers, not clinical interpretations. Gene annotations and variant evidence are retrieved and cached separately from this catalog.</p>
    </div>
  );
}
