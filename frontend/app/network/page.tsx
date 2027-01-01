"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, AlertCircle, ArrowLeft, Database, Search, Wifi } from "lucide-react";
import { GraphCanvas } from "../../components/GraphCanvas";
import type { GraphResponse, GraphNode, GraphEdge } from "../../lib/types";

type OfflineGraphFile = {
  generated_at?: string;
  assembly?: string;
  catalogue_gene_symbols?: string[];
  resolved_graph_count?: number;
  node_count?: number;
  edge_count?: number;
  nodes?: GraphNode[];
  edges?: GraphEdge[];
  provenance?: Array<{ source?: string; url?: string | null; retrieved_at?: string | null }>;
  warnings?: string[];
  failures?: Array<{ symbol: string; error: string }>;
};

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

export default function NetworkPage() {
  const [data, setData] = useState<OfflineGraphFile | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${BASE_PATH}/api-snapshot/offline_knowledge_graph.json`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error(response.status === 404 ? "missing" : `HTTP ${response.status}`);
        return response.json() as Promise<OfflineGraphFile>;
      })
      .then((payload) => {
        setData(payload);
        const firstGene = (payload.nodes || []).find((node) => node.type === "gene");
        setSelectedId(firstGene?.id || "");
        setStatus("ready");
      })
      .catch((error: Error) => {
        if (error.name === "AbortError") return;
        setStatus(error.message === "missing" ? "missing" : "error");
      });
    return () => controller.abort();
  }, []);

  const genes = useMemo(
    () => (data?.nodes || []).filter((node) => node.type === "gene").sort((a, b) => a.label.localeCompare(b.label)),
    [data]
  );
  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? genes.filter((gene) => gene.label.toLowerCase().includes(needle)).slice(0, 100) : genes.slice(0, 100);
  }, [genes, query]);
  const selected = genes.find((gene) => gene.id === selectedId) || genes[0];

  const graph = useMemo<GraphResponse | null>(() => {
    if (!data || !selected) return null;
    const connectedEdges = (data.edges || []).filter(
      (edge) => edge.source === selected.id || edge.target === selected.id
    );
    const ids = new Set([selected.id]);
    connectedEdges.forEach((edge) => {
      ids.add(edge.source);
      ids.add(edge.target);
    });
    const nodes = (data.nodes || []).filter((node) => ids.has(node.id));
    const count = (type: string) => nodes.filter((node) => node.type === type).length;
    return {
      gene: { id: selected.id.replace(/^gene:/, ""), symbol: selected.label, name: selected.sublabel || null, href: selected.href || null },
      nodes,
      edges: connectedEdges,
      counts: {
        nodes: nodes.length,
        edges: connectedEdges.length,
        variants: count("variant"),
        diseases: count("disease"),
        pathways: count("pathway"),
        drugs: count("drug"),
      },
      warnings: data.warnings || [],
      provenance: [],
      notes: [],
    };
  }, [data, selected]);

  return (
    <main className="space-y-6 pb-12 pt-6">
      <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
        <ArrowLeft size={16} /> GenomeAtlas home
      </Link>
      <header className="rounded-3xl border border-teal-200/70 bg-gradient-to-br from-white to-teal-50 p-6 dark:border-teal-900 dark:from-slate-900 dark:to-teal-950/30 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
          <Activity size={17} /> Offline knowledge graph
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">Global gene network</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300">
          Explore the locally stored union of gene neighbourhoods and their ClinVar variants, disease annotations,
          Reactome pathways and ChEMBL targets. Select a gene to inspect its direct evidence-linked neighbourhood.
        </p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900"><Database size={13} className="mr-1 inline" /> {data?.node_count ?? "—"} nodes</span>
          <span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">{data?.edge_count ?? "—"} relationships</span>
          <span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900">{genes.length || "—"} gene centres</span>
          <span className="rounded-full bg-white px-3 py-1.5 dark:bg-slate-900"><Wifi size={13} className="mr-1 inline" /> Local snapshot</span>
        </div>
      </header>

      {status === "loading" && <div className="card p-8 text-sm text-slate-500">Loading the offline graph snapshot…</div>}
      {status === "missing" && (
        <div className="card flex items-start gap-3 p-6">
          <AlertCircle className="mt-0.5 text-amber-600" />
          <div>
            <h2 className="font-semibold text-slate-900 dark:text-white">Offline graph has not been generated yet</h2>
            <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Run scripts/build_offline_knowledge_graph.py against the local API, then rebuild the desktop package.
              The current installer does not contain the expanded graph dataset.
            </p>
            <Link href="/infertility" className="mt-3 inline-flex text-sm font-semibold text-teal-700 hover:underline dark:text-teal-300">
              Open the curated male-infertility catalogue
            </Link>
          </div>
        </div>
      )}
      {status === "error" && <div className="card p-6 text-sm text-rose-600">The offline graph file could not be read. Check the package data and rebuild the installer.</div>}

      {status === "ready" && (
        <>
          <section className="card grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_minmax(260px,360px)] md:items-end">
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Find a gene in the global snapshot</span>
              <span className="relative block">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search gene symbol…" className="input-base h-11 w-full pl-9" />
              </span>
            </label>
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Selected gene</span>
              <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)} className="input-base h-11 w-full">
                {matches.map((gene) => <option key={gene.id} value={gene.id}>{gene.label}</option>)}
              </select>
            </label>
          </section>
          {selected && graph && (
            <section className="card space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">Gene neighbourhood</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{selected.label}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{selected.sublabel}</p>
                </div>
                <span className="text-xs text-slate-500">{graph.counts.nodes} nodes · {graph.counts.edges} edges</span>
              </div>
              <GraphCanvas graph={graph} />
            </section>
          )}
          <section className="card p-5">
            <h2 className="font-semibold text-slate-900 dark:text-white">Dataset provenance and quality</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
              Snapshot generated: {data?.generated_at ? new Date(data.generated_at).toLocaleString() : "not recorded"} · Assembly: {data?.assembly || "GRCh38"}.
              Relationships are merged from source API graph responses; this software does not infer new biological relationships.
            </p>
            {(data?.warnings || []).map((warning, index) => <p key={index} className="mt-2 text-xs text-amber-700 dark:text-amber-300">{warning}</p>)}
            {!!data?.failures?.length && (
              <p className="mt-2 text-xs text-rose-600">{data.failures.length} gene requests failed. Review the graph JSON failures list before interpreting completeness.</p>
            )}
          </section>
        </>
      )}
    </main>
  );
}
