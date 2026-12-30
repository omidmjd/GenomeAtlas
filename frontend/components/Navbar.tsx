"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { LogoMark } from "./illustrations";

const LINKS: Array<{ href: string; label: string; match: (p: string) => boolean }> = [
  { href: "/", label: "Dashboard", match: (p) => p === "/" },
  { href: "/workspaces", label: "Workspaces", match: (p) => p.startsWith("/workspaces") },
  { href: "/cancer-genomics", label: "Cancer Genomics", match: (p) => p.startsWith("/cancer-genomics") },
  { href: "/chromosomes", label: "Chromosomes", match: (p) => p.startsWith("/chromosomes") },
  { href: "/diseases", label: "Diseases", match: (p) => p.startsWith("/diseases") },
  { href: "/pathways", label: "Pathways", match: (p) => p.startsWith("/pathways") },
  { href: "/therapeutics", label: "Therapeutics", match: (p) => p.startsWith("/therapeutics") },
];

export function Navbar() {
  const { theme, toggle } = useTheme();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      setOpen(false);
    }
  };

  return (
    <header className="glass-bar sticky top-0 z-50">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5">
        <Link href="/" className="group flex items-center gap-2.5">
          <LogoMark className="h-9 w-9 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105" />
          <span className="leading-tight">
            <span className="flex items-center gap-1.5 text-[17px] font-bold tracking-tight text-slate-900 dark:text-white">
              <span>
                Genome<span className="text-gradient">Atlas</span>
              </span>
              <span className="rounded-full bg-gradient-to-r from-teal-500 to-sky-500 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-widest text-white shadow-sm">
                Beta
              </span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500 sm:block">
              Genomic knowledge
            </span>
          </span>
        </Link>

        <nav className="ml-4 hidden items-center gap-0.5 lg:flex">
          {LINKS.map((l) => {
            const active = l.match(pathname);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <form className="ml-auto hidden items-center gap-2 md:flex" onSubmit={submit}>
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search genes, diseases, drugs…"
              aria-label="Global search"
              className="w-52 rounded-xl border border-slate-200/80 bg-white/80 py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:w-64 focus:border-teal-400 focus:ring-4 focus:ring-teal-500/10 dark:border-slate-700 dark:bg-slate-900/70 xl:w-64 xl:focus:w-72"
            />
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle dark mode"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="rounded-xl border border-slate-200/80 bg-white/80 p-2 text-slate-600 transition hover:border-teal-300 hover:text-teal-700 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:border-teal-700 dark:hover:text-teal-300"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </form>

        {/* Mobile / tablet controls */}
        <div className="ml-auto flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggle}
            aria-label="Toggle dark mode"
            className="rounded-xl border border-slate-200/80 bg-white/80 p-2 text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            className="rounded-xl border border-slate-200/80 bg-white/80 p-2 text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-slate-200/70 bg-white/95 px-4 pb-4 pt-3 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/95 md:hidden">
          <form onSubmit={submit} className="mb-3 flex gap-2">
            <div className="relative flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search genes, diseases, drugs…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-400 dark:border-slate-700 dark:bg-slate-900"
              />
            </div>
            <button type="submit" className="btn-primary px-3 py-2">
              Go
            </button>
          </form>
          <nav className="grid grid-cols-2 gap-1.5">
            {LINKS.map((l) => {
              const active = l.match(pathname);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`rounded-xl px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
