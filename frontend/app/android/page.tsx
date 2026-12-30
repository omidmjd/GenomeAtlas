"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Download,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  Wifi,
} from "lucide-react";
import { PageHeader } from "../../components/PageHeader";
import { Disclaimer } from "../../components/States";
import { withBasePath } from "../../lib/base-path";

const APK_URL = withBasePath("/downloads/GenomeAtlas-android.apk");
const APK_SIZE = "~340 KB";

function PhoneArt() {
  return (
    <svg
      viewBox="0 0 280 340"
      className="h-56 w-auto drop-shadow-sm sm:h-72"
      role="img"
      aria-label="Illustration of the GenomeAtlas app on an Android phone"
    >
      <defs>
        <linearGradient id="and-art-blob" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.6" />
          <stop offset="55%" stopColor="#7dd3fc" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#c7d2fe" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="and-art-screen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ecfeff" />
        </linearGradient>
        <linearGradient id="and-art-teal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#0ea5e9" />
        </linearGradient>
        <filter id="and-art-shadow" x="-30%" y="-20%" width="160%" height="150%">
          <feDropShadow dx="0" dy="10" stdDeviation="10" floodColor="#0f172a" floodOpacity="0.2" />
        </filter>
      </defs>

      <circle cx="140" cy="170" r="128" fill="url(#and-art-blob)" />
      <circle cx="140" cy="170" r="142" fill="none" stroke="#0ea5e9" strokeOpacity="0.18" strokeDasharray="2 8" strokeWidth="2" />

      <g filter="url(#and-art-shadow)">
        <rect x="78" y="30" width="124" height="252" rx="25" fill="#0f172a" />
        <rect x="84" y="36" width="112" height="240" rx="19.5" fill="url(#and-art-screen)" />
        <rect x="124" y="42" width="32" height="7" rx="3.5" fill="#0f172a" />

        {/* Mini app navbar */}
        <rect x="92" y="58" width="17" height="17" rx="5.5" fill="url(#and-art-teal)" />
        <path d="M97 62 C 101 64, 96 68, 100 71 M104 62 C 100 64, 105 68, 101 71" fill="none" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
        <text x="113" y="70.5" fontSize="8.5" fontWeight="800" fill="#0f172a">
          Genome<tspan fill="#0d9488">Atlas</tspan>
        </text>

        {/* Hero card */}
        <rect x="92" y="83" width="96" height="72" rx="10" fill="#ffffff" stroke="#e2e8f0" />
        <rect x="100" y="92" width="30" height="5" rx="2.5" fill="#0d9488" opacity="0.85" />
        <rect x="100" y="101" width="46" height="5" rx="2.5" fill="#cbd5e1" />
        <rect x="100" y="109" width="38" height="5" rx="2.5" fill="#cbd5e1" />
        <rect x="100" y="126" width="30" height="11" rx="5.5" fill="#0d9488" />
        <rect x="134" y="126" width="30" height="11" rx="5.5" fill="#e0f2fe" />
        <path d="M158 92 C 172 102, 146 112, 160 122 C 174 132, 148 140, 160 146" fill="none" stroke="#0d9488" strokeWidth="2.3" strokeLinecap="round" />
        <path d="M172 92 C 158 102, 184 112, 170 122 C 156 132, 182 140, 170 146" fill="none" stroke="#6366f1" strokeWidth="2.3" strokeLinecap="round" />
        <line x1="159" y1="99" x2="171" y2="99" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="161" y1="111" x2="170" y2="111" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="159" y1="124" x2="171" y2="124" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="161" y1="137" x2="170" y2="137" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" />

        {/* Stat tiles */}
        <rect x="92" y="162" width="46" height="28" rx="7" fill="#ffffff" stroke="#e2e8f0" />
        <rect x="142" y="162" width="46" height="28" rx="7" fill="#ffffff" stroke="#e2e8f0" />
        <rect x="92" y="196" width="46" height="28" rx="7" fill="#ffffff" stroke="#e2e8f0" />
        <rect x="142" y="196" width="46" height="28" rx="7" fill="#ffffff" stroke="#e2e8f0" />
        <circle cx="100" cy="172" r="4.5" fill="#ccfbf1" />
        <rect x="108" y="169.5" width="22" height="4" rx="2" fill="#64748b" />
        <circle cx="150" cy="172" r="4.5" fill="#dbeafe" />
        <rect x="158" y="169.5" width="22" height="4" rx="2" fill="#64748b" />
        <circle cx="100" cy="206" r="4.5" fill="#fef3c7" />
        <rect x="108" y="203.5" width="22" height="4" rx="2" fill="#64748b" />
        <circle cx="150" cy="206" r="4.5" fill="#ede9fe" />
        <rect x="158" y="203.5" width="22" height="4" rx="2" fill="#64748b" />

        {/* Bottom gesture bar */}
        <rect x="118" y="258" width="44" height="5" rx="2.5" fill="#0f172a" opacity="0.25" />
      </g>

      {/* Download badge */}
      <g filter="url(#and-art-shadow)">
        <circle cx="208" cy="252" r="30" fill="url(#and-art-teal)" />
        <path
          d="M208 237 v22 m-9 -9 l9 9 l9 -9 M194 269 h28"
          fill="none"
          stroke="#ffffff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>

      {/* Sparkles */}
      <path d="M52 76 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="#14b8a6" opacity="0.7" />
      <circle cx="48" cy="232" r="4" fill="#6366f1" opacity="0.55" />
      <circle cx="232" cy="82" r="5" fill="#0ea5e9" opacity="0.55" />
      <circle cx="244" cy="140" r="3" fill="#14b8a6" opacity="0.6" />
    </svg>
  );
}

const STEPS: Array<{ title: string; body: string }> = [
  {
    title: "Download the app",
    body: "Tap the download button above. If Chrome warns that the file may be harmful, tap Download anyway — it is the app installer served by this PC.",
  },
  {
    title: "Open the file and allow installs",
    body: "Open GenomeAtlas.apk from Downloads (or the notification bar). If Android asks, allow Chrome to install unknown apps: Settings → Apps → Chrome → Install unknown apps → Allow from this source.",
  },
  {
    title: "Install and open",
    body: "Tap Install, then Open. The GenomeAtlas icon appears in your app drawer and on the Home screen, and opens full-screen.",
  },
];

export default function AndroidPage() {
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  return (
    <div className="space-y-6 pb-6 pt-6">
      <PageHeader
        eyebrow="Android app"
        title={
          <>
            GenomeAtlas <span className="text-gradient">for Android</span>
          </>
        }
        description="Install GenomeAtlas as a full-screen Android app. It connects live to the GenomeAtlas server running on this PC — the same sourced data, evidence labels and uncertainty notes as the website."
        art={<PhoneArt />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        {/* Download + steps */}
        <section className="card relative overflow-hidden p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-teal-300/25 blur-3xl dark:bg-teal-500/15" />
          <div className="relative">
            <p className="eyebrow">Download</p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Get the app on your Android phone
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Scan the QR code from the <strong className="font-semibold text-slate-800 dark:text-slate-100">GenomeAtlas on Android</strong>{" "}
              desktop shortcut, or open this page in Chrome on the phone, then download the installer below.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a href={APK_URL} download className="btn-primary px-6 py-3.5 text-base">
                <Download size={18} />
                Download GenomeAtlas.apk
              </a>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Version 1.0 · {APK_SIZE} · Android 7.0 or newer
              </span>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-300" />
              <p>
                The installer is built and signed on this PC (self-signed development key, not distributed through Google
                Play). Only install it from your own GenomeAtlas server.
                {origin ? (
                  <>
                    {" "}
                    Source: <span className="mono break-all text-slate-700 dark:text-slate-200">{origin}{APK_URL}</span>
                  </>
                ) : null}
              </p>
            </div>

            <ol className="mt-7 space-y-5">
              {STEPS.map((step, i) => (
                <li key={step.title} className="flex gap-3.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-sky-600 text-sm font-bold text-white shadow-md shadow-teal-600/25">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-teal-200/80 bg-teal-50/70 p-4 text-sm leading-relaxed text-teal-900 dark:border-teal-900/50 dark:bg-teal-950/30 dark:text-teal-200">
              <CircleCheck size={18} className="mt-0.5 shrink-0 text-teal-600 dark:text-teal-300" />
              <p>
                After installing, the phone shows the same live GenomeAtlas as this browser window — chromosomes, genes,
                variants, diseases, pathways, therapeutics and the knowledge graph.
              </p>
            </div>
          </div>
        </section>

        {/* Right column */}
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300">
                <Wifi size={18} />
              </span>
              Before you start
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              <li className="flex gap-2.5">
                <CircleCheck size={16} className="mt-1 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  Keep the PC switched on with GenomeAtlas running (double-click the <strong className="font-semibold text-slate-800 dark:text-slate-100">GenomeAtlas</strong> icon on the Desktop).
                </span>
              </li>
              <li className="flex gap-2.5">
                <CircleCheck size={16} className="mt-1 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>Connect the phone to the same Wi-Fi network as the PC, or to the PC’s iPhone hotspot.</span>
              </li>
              <li className="flex gap-2.5">
                <CircleCheck size={16} className="mt-1 shrink-0 text-teal-600 dark:text-teal-300" />
                <span>
                  The app talks directly to this PC over the local network. It is not reachable over mobile data when the
                  phone is away from the PC.
                </span>
              </li>
            </ul>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                <RefreshCw size={17} />
              </span>
              If the PC’s address changes
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              The PC’s Wi-Fi address can change when it joins a different network. If the app can’t connect, double-click{" "}
              <strong className="font-semibold text-slate-800 dark:text-slate-100">GenomeAtlas on Android</strong> on the PC’s
              Desktop to see the current address, then type it into the app’s connection screen and tap Connect. The app
              remembers it for next time.
            </p>
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <MonitorSmartphone size={18} />
              </span>
              No install? Use Chrome
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              You can also open GenomeAtlas in Chrome on the phone and choose <strong className="font-semibold text-slate-800 dark:text-slate-100">⋮ → Add to Home screen</strong>. The APK
              gives a cleaner full-screen window with its own app icon, splash screen and connection recovery.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/" className="btn-secondary">
                Open the web app
                <ArrowRight size={15} />
              </Link>
            </div>
          </section>
        </div>
      </div>

      <Disclaimer />
    </div>
  );
}
