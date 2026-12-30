"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Activity, AlertTriangle, ArrowLeft, ExternalLink, Network, RefreshCw } from "lucide-react";
import { apiFetch } from "../../../lib/api";
import type { GeneGraphResponse, GraphEdge, GraphNode, ProvenanceItem } from "../../../lib/types";
import { GraphCanvas } from "../../../components/GraphCanvas";
import { PageHeader } from "../../../components/PageHeader";
import { InlineLoading } from "../../../components/States";

const GENE_OPTIONS = [
  { symbol: "BRCA2", group: "DNA repair" },
  { symbol: "BRCA1", group: "DNA repair" },
  { symbol: "ATM", group: "DNA repair" },
  { symbol: "PALB2", group: "DNA repair" },
  { symbol: "CDK12", group: "DNA repair" },
  { symbol: "TP53", group: "Tumour suppressor" },
  { symbol: "PTEN", group: "Tumour suppressor" },
  { symbol: "RB1", group: "Tumour suppressor" },
  { symbol: "MLH1", group: "Mismatch repair" },
  { symbol: "MSH2", group: "Mismatch repair" },
  { symbol: "MSH6", group: "Mismatch repair" },
  { symbol: "PMS2", group: "Mismatch repair" },
];

const NODE_TYPES = [
  { type: "gene", label: "Gene", color: "#0d9488" },
  { type: "variant", label: "ClinVar variant", color: "#e11d48" },
  { type: "disease", label: "Disease", color: "#f59e0b" },
  { type: "pathway", label: "Reactome pathway", color: "#8b5cf6" },
  { type: "drug", label: "Drug / target", color: "#0ea5e9" },
  { type: "chromosome", label: "Chromosome", color: "#6366f1" },
];

export default function ProstateCancerNetworkPage() {
  const [selected, setSelected] = useState<string[]>(["BRCA2", "ATM", "TP53", "PTEN"]);
  const [graphs, setGraphs] = useState<GeneGraphResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeTypes, setActiveTypes] = useState<string[]>(NODE_TYPES.map((item) => item.type));
  const [activeKinds, setActiveKinds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!selected.length) {
      setGraphs([]);
      setErrors([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrors([]);
    Promise.all(selected.map(async (symbol) => {
      try {
        const result = await apiFetch<GeneGraphResponse>(`/genes/${encodeURIComponent(symbol)}/graph`, {
          params: refreshKey ? { refresh: true } : undefined,
        });
        return { symbol, result, error: null as string | null };
      } catch (error) {
        return { symbol, result: null, error: error instanceof Error ? error.message : String(error) };
      }
    })).then((results) => {
      if (cancelled) return;
      setGraphs(results.flatMap((item) => item.result ? [item.result] : []));
      setErrors(results.flatMap((item) => item.error ? [`${item.symbol}: ${item.error}`] : []));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [selected, refreshKey]);

  const graph = useMemo(() => {
    const nodes = new Map<string, GraphNode>();
    const edges = new Map<string, GraphEdge>();
    const provenance = new Map<string, ProvenanceItem>();
    const warnings: string[] = [];
    for (const item of graphs) {
      for (const node of item.nodes || []) nodes.set(node.id, node);
      for (const edge of item.edges || []) edges.set(edge.id, edge);
      for (const source of item.provenance || []) {
        provenance.set(`${source.source}|${source.url || ""}`, source);
      }
      warnings.push(...(item.warnings || []));
    }
    const nodeList = [...nodes.values()];
    const edgeList = [...edges.values()].filter((edge) => nodes.has(edge.source) && nodes.has(edge.target));
    return {
      gene: { id: "prostate-cancer-network", symbol: "Prostate cancer", name: "Multi-gene evidence network", href: "/cancer-genomics" },
      nodes: nodeList,
      edges: edgeList,
      counts: {
        nodes: nodeList.length,
        edges: edgeList.length,
        variants: nodeList.filter((node) => node.type === "variant").length,
        diseases: nodeList.filter((node) => node.type === "disease").length,
        pathways: nodeList.filter((node) => node.type === "pathway").length,
        drugs: nodeList.filter((node) => node.type === "drug").length,
      },
      warnings: [...new Set(warnings)],
      provenance: [...provenance.values()],
      notes: ["This network combines per-gene evidence neighbourhoods returned by GenomeAtlas APIs.", "Shared nodes are merged by their source identifiers; an edge indicates the relationship reported by the relevant source service."],
    };
  }, [graphs]);

  const availableKinds = useMemo(() => [...new Set(graph.edges.map((edge) => edge.kind))].sort(), [graph.edges]);
  const filteredGraph = useMemo(() => ({
    ...graph,
    nodes: graph.nodes.filter((node) => activeTypes.includes(node.type)),
    edges: graph.edges.filter((edge) => (activeKinds.length === 0 || activeKinds.includes(edge.kind)) &&
      activeTypes.includes(graph.nodes.find((node) => node.id === edge.source)?.type || "") &&
      activeTypes.includes(graph.nodes.find((node) => node.id === edge.target)?.type || "")),
  }), [graph, activeTypes, activeKinds]);
  const selectedEdge = filteredGraph.edges.find((edge) => edge.id === selectedEdgeId) || null;
  useEffect(() => {
    if (selectedEdgeId && !filteredGraph.edges.some((edge) => edge.id === selectedEdgeId)) {
      setSelectedEdgeId(null);
    }
  }, [filteredGraph.edges, selectedEdgeId]);

  const selectedEdgeSources = useMemo(() => {
    if (!selectedEdge) return [];
    const sourceTerms: Record<string, string[]> = {
      variant: ["clinvar"],
      disease: ["uniprot", "ensembl"],
      pathway: ["reactome"],
      drug: ["chembl"],
      location: [],
    };
    const terms = sourceTerms[selectedEdge.kind] || [];
    return graph.provenance.filter((item) =>
      terms.some((term) => item.source.toLowerCase().includes(term)),
    );
  }, [graph.provenance, selectedEdge]);

  function toggleGene(symbol: string) {
    setSelected((current) => current.includes(symbol) ? current.filter((item) => item !== symbol) : [...current, symbol]);
  }

  return (
    <div className="space-y-6 pb-8 pt-6">
      <PageHeader
        eyebrow="Cancer genomics knowledge platform"
        title="Prostate cancer evidence network"
        description="Explore a connected view of genes, ClinVar variants, disease associations, Reactome pathways and ChEMBL drug mechanisms. Nodes and relationships are sourced from the GenomeAtlas evidence services."
        art={<Network className="h-32 w-32 text-teal-500/70" />}
      >
        <div className="flex flex-wrap gap-2">
          <Link href="/cancer-genomics" className="btn-secondary"><ArrowLeft size={14} /> Gene catalogue</Link>
          <button type="button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading || selected.length === 0} className="btn-secondary disabled:opacity-50"><RefreshCw size={14} /> Refresh source data</button>
        </div>
      </PageHeader>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-bold text-slate-900 dark:text-white">Select genes to include</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Choose a focused set. Each selected gene is resolved through the live API or the available static snapshot.</p></div>
          <span className="chip">{selected.length} selected</span>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {["DNA repair", "Tumour suppressor", "Mismatch repair"].map((group) => (
            <div key={group}>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{group}</p>
              <div className="flex flex-wrap gap-2">
                {GENE_OPTIONS.filter((gene) => gene.group === group).map((gene) => {
                  const active = selected.includes(gene.symbol);
                  return <button key={gene.symbol} type="button" aria-pressed={active} onClick={() => toggleGene(gene.symbol)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${active ? "border-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200" : "border-slate-200 bg-white text-slate-600 hover:border-teal-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"}`}>{gene.symbol}</button>;
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Nodes", value: graph.counts.nodes },
          { label: "Relationships", value: graph.counts.edges },
          { label: "ClinVar variants", value: graph.counts.variants },
          { label: "Reactome pathways", value: graph.counts.pathways },
          { label: "Drug records", value: graph.counts.drugs },
        ].map((item) => <div key={item.label} className="card p-4"><p className="text-xs text-slate-500 dark:text-slate-400">{item.label}</p><p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">{item.value}</p></div>)}
      </section>

      <section className="card overflow-hidden p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="font-bold text-slate-900 dark:text-white">Interactive molecular network</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Drag nodes to explore · scroll to zoom · hover edges for relationship labels · select a node to open its record</p></div>
          {loading ? <span className="chip"><Activity size={13} className="animate-pulse" /> Loading evidence…</span> : <span className="chip">{graphs.length} / {selected.length} gene networks loaded</span>}
        </div>
        {loading && graphs.length === 0 ? <InlineLoading label="Retrieving ClinVar, Reactome and connected evidence…" /> : <GraphCanvas graph={filteredGraph} />}
        {errors.length > 0 && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/20 dark:text-amber-200"><div className="flex items-center gap-2 font-semibold"><AlertTriangle size={15} /> Some gene records could not be loaded</div><ul className="mt-2 list-disc space-y-1 pl-5">{errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
        {graph.warnings.length > 0 && <div className="mt-3 rounded-xl border border-slate-200 p-3 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"><strong>Source warnings</strong><ul className="mt-1 list-disc space-y-1 pl-4">{graph.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></div>}
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="font-bold text-slate-900 dark:text-white">Evidence filters</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Filter visible node classes and relationship categories without changing source records.</p></div>
          <button type="button" className="btn-secondary" onClick={() => { setActiveTypes(NODE_TYPES.map((item) => item.type)); setActiveKinds([]); }}>Reset filters</button>
        </div>
        <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Node classes</p><div className="flex flex-wrap gap-2">{NODE_TYPES.map((item) => {
          const active = activeTypes.includes(item.type);
          return <button key={item.type} type="button" aria-pressed={active} onClick={() => setActiveTypes((current) => active ? current.filter((value) => value !== item.type) : [...current, item.type])} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${active ? "border-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200" : "border-slate-200 text-slate-500 dark:border-slate-700"}`}>{item.label}</button>;
        })}</div></div>
        <div className="mt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Relationship categories</p><div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={activeKinds.length === 0} onClick={() => setActiveKinds([])} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${activeKinds.length === 0 ? "border-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200" : "border-slate-200 text-slate-500 dark:border-slate-700"}`}>All categories</button>
          {availableKinds.map((kind) => { const active = activeKinds.includes(kind); return <button key={kind} type="button" aria-pressed={active} onClick={() => setActiveKinds((current) => active ? current.filter((value) => value !== kind) : [...current, kind])} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${active ? "border-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/50 dark:text-teal-200" : "border-slate-200 text-slate-500 dark:border-slate-700"}`}>{kind}</button>; })}
        </div></div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Showing {filteredGraph.nodes.length} of {graph.nodes.length} nodes and {filteredGraph.edges.length} of {graph.edges.length} relationships.</p>
      </section>

      <section className="card p-5">
        <h2 className="font-bold text-slate-900 dark:text-white">Relationship evidence</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Select a relationship to inspect the evidence context supplied by its source service.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">{filteredGraph.edges.map((edge) => <button key={edge.id} type="button" onClick={() => setSelectedEdgeId(edge.id)} className={`rounded-xl border p-3 text-left ${selectedEdgeId === edge.id ? "border-teal-500 bg-teal-50/70 dark:bg-teal-950/30" : "border-slate-200 hover:border-teal-300 dark:border-slate-700"}`}>
          <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{graph.nodes.find((node) => node.id === edge.source)?.label || edge.source} → {graph.nodes.find((node) => node.id === edge.target)?.label || edge.target}</span>
          <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{edge.label} · {edge.kind}</span>
        </button>)}</div>
        {selectedEdge && <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4 text-sm dark:border-teal-900 dark:bg-teal-950/20">
          <h3 className="font-semibold text-slate-900 dark:text-white">Selected relationship</h3>
          <p className="mt-1 text-slate-700 dark:text-slate-200">{selectedEdge.label} ({selectedEdge.kind})</p>
          {typeof selectedEdge.evidence === "string" && <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">Evidence context: {selectedEdge.evidence}</p>}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[{ title: "Source entity", node: graph.nodes.find((node) => node.id === selectedEdge.source) }, { title: "Target entity", node: graph.nodes.find((node) => node.id === selectedEdge.target) }].map(({ title, node }) => <div key={title} className="rounded-lg border border-teal-100 bg-white/70 p-3 dark:border-teal-900 dark:bg-slate-900/50">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">{title}</p>
              <p className="mt-1 font-semibold text-slate-800 dark:text-slate-100">{node?.label || "Unknown entity"}</p>
              <p className="text-xs text-slate-500">{node?.sublabel || node?.type || "No additional description"}</p>
              {node?.href && <Link href={node.href} className="mt-2 inline-flex text-xs font-semibold text-teal-700 hover:underline dark:text-teal-300">Open entity record</Link>}
              {node?.meta && Object.keys(node.meta).length > 0 && <dl className="mt-2 space-y-1 border-t border-slate-100 pt-2 text-xs dark:border-slate-700">{Object.entries(node.meta).map(([key, value]) => <div key={key} className="flex flex-wrap justify-between gap-2"><dt className="text-slate-500">{key.replaceAll("_", " ")}</dt><dd className="font-medium text-slate-700 dark:text-slate-200">{typeof value === "string" || typeof value === "number" || typeof value === "boolean" ? String(value) : Array.isArray(value) ? value.join(", ") : value == null ? "Not supplied" : JSON.stringify(value)}</dd></div>)}</dl>}
            </div>)}
          </div>
          <div className="mt-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Related source provenance</p>
            {selectedEdgeSources.length > 0 ? <ul className="mt-2 space-y-2">{selectedEdgeSources.map((source, index) => <li key={source.source + index} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-300">{source.source}{source.retrieved_at ? ` · retrieved ${source.retrieved_at}` : ""}</span>
              {source.url && <a href={source.url} target="_blank" rel="noreferrer" className="font-semibold text-teal-700 hover:underline dark:text-teal-300">Open source <ExternalLink size={11} className="inline" /></a>}
            </li>)}</ul> : <p className="mt-1 text-xs text-slate-500">No matching source URL was supplied for this relationship in the current response.</p>}
          </div>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Source context is not an independently assigned evidence grade. ClinVar classification is variant-level; ChEMBL target mechanisms do not establish clinical benefit or treatment eligibility.</p>
        </div>}
        {filteredGraph.edges.length === 0 && <p className="mt-3 text-sm text-slate-500">No relationships match the current filters.</p>}
      </section>

      <section className="card p-5">
        <h2 className="font-bold text-slate-900 dark:text-white">Network legend</h2>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-3">{NODE_TYPES.map((item) => <span key={item.type} className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />{item.label}</span>)}</div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">The graph shows source-reported relationships, not proof of causality, clinical actionability or treatment response. Variant classifications apply to specific variant–condition submissions and must not be interpreted as a gene-level diagnosis.</p>
      </section>

      {graph.provenance.length > 0 && <section className="card p-5"><h2 className="font-bold text-slate-900 dark:text-white">Data provenance</h2><div className="mt-3 space-y-2">{graph.provenance.map((item, index) => <div key={`${item.source}-${index}`} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 text-xs last:border-0 dark:border-slate-800"><span className="font-medium text-slate-700 dark:text-slate-200">{item.source}</span>{item.url ? <a href={item.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-teal-700 hover:underline dark:text-teal-300">Source <ExternalLink size={11} /></a> : null}<span className="text-slate-400">{item.retrieved_at || "Retrieval date not supplied"}</span></div>)}</div></section>}
    </div>
  );
}
