"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { CommandPalette, PaletteButton, type PaletteLake } from "./CommandPalette";

const LINKS: { href: string; label: string; short?: string }[] = [
  { href: "/", label: "Map" },
  { href: "/lakes/", label: "Lakes" },
  { href: "/updates/", label: "Updates" },
  { href: "/methodology/", label: "Method" },
  { href: "/contribute/", label: "Contribute", short: "Join" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href.replace(/\/$/, ""));
}

const SEPS = ["✺", "◉", "✦", "◆", "❋", "▲"];

/**
 * A slow telemetry ticker: the monitored lakes in English and Kannada, the sensors, the coverage.
 * It is decorative (hidden from assistive tech; every fact in it is stated elsewhere), stops for
 * reduced motion, and has a pause button (WCAG 2.2.2) whenever it moves.
 */
function Ticker({ lakes }: { lakes: PaletteLake[] }) {
  const [paused, setPaused] = useState(false);
  const monitored = lakes.filter((l) => !l.mapped);
  const mapped = lakes.length - monitored.length;
  const items: { text: string; kn?: string | null }[] = [
    { text: "Sentinel-2 L2A · true colour, one overpass a month" },
    ...monitored.map((l) => ({ text: l.name.replace(" (Halasuru Kere)", ""), kn: l.name_kn })),
    { text: "Sentinel-1 radar · sees through monsoon cloud" },
    { text: `${mapped} mapped water bodies` },
    { text: "12.97°N 77.59°E · Bengaluru" },
    { text: "2016 → now" },
    { text: "Research, not an official assessment" },
  ];
  const run = (copy: number) =>
    items.map((it, i) => (
      <span key={`${copy}-${i}`}>
        <span className="sep">{SEPS[i % SEPS.length]}</span>
        {it.text}
        {it.kn ? <span className="kn" lang="kn">{it.kn}</span> : null}
      </span>
    ));
  return (
    <div className="ticker-band" data-paused={paused} data-testid="ticker">
      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">{run(0)}{run(1)}</div>
      </div>
      <button
        type="button"
        className="ticker-toggle"
        aria-pressed={paused}
        aria-label="Pause the moving banner"
        onClick={() => setPaused((p) => !p)}
      >
        {paused ? (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5v11l9-5.5z" fill="currentColor" /></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5h3v11H3zM8 1.5h3v11H8z" fill="currentColor" /></svg>
        )}
      </button>
    </div>
  );
}

export function SiteHeader({ lakes }: { lakes: PaletteLake[] }) {
  const pathname = usePathname() ?? "/";
  if (pathname.startsWith("/embed")) return null; // iframe panels carry no site chrome
  return (
    // Sticky at minus the ticker's height: the ticker scrolls away and the nav row stays pinned.
    <header className="sticky -top-11 z-50">
      <Ticker lakes={lakes} />
      <div className="bg-bg/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center justify-between gap-x-1 px-2 sm:gap-x-3 sm:px-6">
          <Link href="/" className="tap flex items-center gap-2 py-1" aria-label="Tidemark, home">
            <svg viewBox="0 0 34 34" aria-hidden="true" className="size-7 sm:size-[34px]">
              <circle cx="17" cy="17" r="15.5" fill="var(--sun)" stroke="var(--ink)" strokeWidth="2" />
              <path d="M5 16c3-4 5-4 8 0s5 4 8 0 5-4 8 0" fill="none" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" />
              <path d="M6 22c3-3.4 5-3.4 7.5 0s5 3.4 7.5 0 4.6-3.4 7 0" fill="none" stroke="var(--hot)" strokeWidth="2.2" strokeLinecap="round" />
              <circle cx="22.5" cy="9.5" r="2.4" fill="var(--ink)" />
            </svg>
            <span className="wordmark hidden min-[420px]:inline">Tidemark</span>
          </Link>
          <nav aria-label="Main">
            <ul className="flex items-center gap-0.5 sm:gap-1.5">
              {LINKS.map((l) => {
                const active = isActive(pathname, l.href);
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={active ? "page" : undefined}
                      className="navlink tap inline-flex items-center justify-center rounded-lg px-1 text-sm min-[400px]:px-1.5 sm:px-3"
                    >
                      {l.short ? <><span className="sm:hidden">{l.short}</span><span className="hidden sm:inline">{l.label}</span></> : l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <PaletteButton />
        </div>
      </div>
      <div className="bunting" aria-hidden="true" />
      <CommandPalette lakes={lakes} />
    </header>
  );
}
