"use client";

import { useEffect, useRef, useState } from "react";
import type { GraphResponse } from "../lib/types";
import { EmptyArt } from "./illustrations";

const TYPE_COLORS: Record<string, string> = {
  gene: "#0d9488",
  chromosome: "#6366f1",
  variant: "#e11d48",
  disease: "#f59e0b",
  pathway: "#8b5cf6",
  drug: "#0ea5e9",
};

const TYPE_ICONS: Record<string, string> = {
  gene: "★",
  chromosome: "▮",
  variant: "◆",
  disease: "●",
  pathway: "⬡",
  drug: "✚",
};

function lighten(hex: string, amount: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 0xff) + (255 - ((n >> 16) & 0xff)) * amount));
  const g = Math.min(255, Math.round(((n >> 8) & 0xff) + (255 - ((n >> 8) & 0xff)) * amount));
  const b = Math.min(255, Math.round((n & 0xff) + (255 - (n & 0xff)) * amount));
  return `rgb(${r}, ${g}, ${b})`;
}

export function GraphCanvas({ graph }: { graph: GraphResponse }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!graph || !graph.nodes || graph.nodes.length === 0) return;
    let disposed = false;
    let cy: any = null;
    const container = containerRef.current;
    if (!container) return;

    const mount = async () => {
      try {
        const mod = await import("cytoscape");
        if (disposed || !container.isConnected) return;
        const Cytoscape = (mod as any).default ?? mod;
        const isDark = document.documentElement.classList.contains("dark");
        const labelColor = isDark ? "#e2e8f0" : "#1e293b";
        const edgeColor = isDark ? "#475569" : "#94a3b8";
        const outlineColor = isDark ? "#0f172a" : "#ffffff";

        cy = Cytoscape({
          container,
          elements: [
            ...(graph.nodes || []).map((n) => ({
              data: {
                id: n.id,
                label: n.label,
                sublabel: n.sublabel,
                type: n.type,
                href: n.href,
                center: !!n.center,
                icon: TYPE_ICONS[n.type] || "•",
              },
            })),
            ...(graph.edges || []).map((e) => ({
              data: { id: e.id, source: e.source, target: e.target, label: e.label, kind: e.kind },
            })),
          ],
          style: [
            {
              selector: "node",
              style: {
                "background-color": "data(col)",
                width: 46,
                height: 46,
                "border-width": 3,
                "border-color": isDark ? "#0f172a" : "#ffffff",
                label: "data(label)",
                color: labelColor,
                "font-size": 10,
                "font-weight": 600,
                "text-wrap": "wrap",
                "text-max-width": 96,
                "text-valign": "bottom",
                "text-margin-y": 7,
                "text-outline-color": outlineColor,
                "text-outline-width": 2,
                "overlay-opacity": 0,
                "transition-property": "width height border-color border-width",
                "transition-duration": "150ms",
                "shadow-blur": 14,
                "shadow-color": "#0f172a",
                "shadow-opacity": isDark ? 0.5 : 0.18,
                "shadow-offset-y": 4,
              },
            },
            ...Object.keys(TYPE_COLORS).map((type) => ({
              selector: `node[type="${type}"]`,
              style: { "background-color": TYPE_COLORS[type] },
            })),
            {
              selector: 'node[type="gene"]',
              style: {
                width: 76,
                height: 76,
                "border-width": 5,
                "border-color": lighten("#0d9488", 0.65),
                "font-size": 13,
                "font-weight": 700,
                "text-max-width": 120,
                "text-margin-y": 8,
              },
            },
            {
              selector: 'node[type="chromosome"]',
              style: { shape: "round-rectangle", width: 42, height: 56 },
            },
            { selector: 'node[type="variant"]', style: { shape: "diamond", width: 44, height: 44 } },
            { selector: 'node[type="pathway"]', style: { shape: "hexagon", width: 52, height: 52 } },
            { selector: 'node[type="drug"]', style: { shape: "round-rectangle", width: 56, height: 40 } },
            { selector: 'node[type="disease"]', style: { shape: "ellipse", width: 48, height: 48 } },
            {
              selector: "node:active, node:selected",
              style: { "border-color": "#14b8a6", "border-width": 6 },
            },
            {
              selector: "edge",
              style: {
                width: 1.7,
                "line-color": edgeColor,
                "target-arrow-color": edgeColor,
                "target-arrow-shape": "triangle",
                "arrow-scale": 0.9,
                "curve-style": "bezier",
                opacity: 0.75,
                label: "",
                "font-size": 8,
                color: labelColor,
                "text-outline-color": outlineColor,
                "text-outline-width": 2,
                "text-rotation": "autorotate",
                "text-background-opacity": 1,
                "text-background-color": outlineColor,
                "text-background-padding": "3px",
                "text-background-shape": "roundrectangle",
              },
            },
            { selector: "edge.hover", style: { label: "data(label)", opacity: 1, width: 2.6, "line-color": "#14b8a6", "target-arrow-color": "#14b8a6" } },
          ],
          layout: { name: "grid", rows: 1, avoidOverlap: true, fit: false },
          minZoom: 0.3,
          maxZoom: 2.5,
          wheelSensitivity: 0.25,
        });

        cy.layout({
          name: "cose",
          idealEdgeLength: () => 96,
          nodeOverlap: 18,
          gravity: 0.4,
          numIter: 900,
          randomize: false,
          componentSpacing: 70,
          padding: 36,
          animate: false,
        }).run();
        cy.fit(undefined, 40);
        cy.on("tap", "node", (ev: any) => {
          const node = ev.target;
          const href: string | undefined = node.data("href");
          const type: string = node.data("type");
          const label = String(node.data("label") || "").trim();
          if (type === "gene" && label) {
            const symbol = label.toUpperCase();
            const staticExport = process.env.NEXT_PUBLIC_STATIC_API === "1";
            const localSymbols = new Set([
              "ASMTL", "BRAF", "BRCA1", "CSF2RA", "EGFR", "ERBB2",
              "FGFR3", "FGFRL1", "IL3RA", "OR4F5", "SLC25A6", "TP53",
            ]);
            if (staticExport && !localSymbols.has(symbol)) {
              const query = encodeURIComponent(`${symbol}[Gene Name] AND Homo sapiens[Organism]`);
              window.location.assign(`https://www.ncbi.nlm.nih.gov/gene/?term=${query}`);
              return;
            }
            const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
            window.location.assign(`${basePath}/genes/${encodeURIComponent(symbol)}/`);
            return;
          }
          if (href) window.location.assign(href);
        });
        cy.on("mouseover", "node", (ev: any) => {
          ev.target.style({ "border-color": "#14b8a6", "border-width": 6 });
          container.style.cursor = "pointer";
        });
        cy.on("mouseout", "node", (ev: any) => {
          ev.target.removeStyle("border-color border-width");
          container.style.cursor = "grab";
        });
        cy.on("mouseover", "edge", (ev: any) => ev.target.addClass("hover"));
        cy.on("mouseout", "edge", (ev: any) => ev.target.removeClass("hover"));
      } catch (err) {
        console.error("Cytoscape failed to initialize", err);
        if (!disposed) setFailed(true);
      }
    };

    mount();

    const observer = new MutationObserver(() => {
      // Re-mount with theme-appropriate label / outline colours.
      try {
        cy?.destroy();
      } catch {
        /* ignore */
      }
      cy = null;
      mount();
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      disposed = true;
      observer.disconnect();
      try {
        cy?.destroy();
      } catch {
        /* ignore */
      }
    };
  }, [graph]);

  if (!graph || !graph.nodes || graph.nodes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-300 py-10 text-center dark:border-slate-700">
        <EmptyArt className="h-20 w-auto" />
        <p className="text-sm text-slate-500 dark:text-slate-400">No graph nodes available for this gene yet.</p>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300">
        The interactive graph could not be initialized in this browser.
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-slate-50 via-white to-teal-50/50 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-teal-950/30">
      <div className="pointer-events-none absolute inset-0 bg-line-grid opacity-60 dark:opacity-30" />
      <div ref={containerRef} className="relative h-[540px] w-full" style={{ cursor: "grab" }} />
      <p className="pointer-events-none absolute bottom-3 left-4 text-[11px] text-slate-400 dark:text-slate-500">
        Drag to pan · scroll to zoom · hover an edge for its label · click a node to open it
      </p>
    </div>
  );
}
