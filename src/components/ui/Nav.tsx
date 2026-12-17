"use client";

import { useEffect, useState } from "react";
import { getLenis, scrollToTarget } from "@/lib/scroll";

const LINKS = [
  { label: "Destinations", href: "#destinations" },
  { label: "About", href: "#about" },
  { label: "Journal", href: "#journal" },
];

export default function Nav() {
  const [hidden, setHidden] = useState(false);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Track scroll direction and how far we've moved since it last changed. Comparing
    // per-event deltas flickered: Lenis eases out in tiny steps, so the header kept
    // re-showing between frames while scrolling down.
    let last = window.scrollY;
    let dir = 0;
    let anchor = last;
    const onScroll = () => {
      const y = window.scrollY;
      const d = y - last;
      last = y;
      if (d !== 0) {
        const nd = d > 0 ? 1 : -1;
        if (nd !== dir) {
          dir = nd;
          anchor = y;
        }
      }
      if (y <= 200) setHidden(false);
      else if (dir > 0 && y - anchor > 60) setHidden(true);
      else if (dir < 0 && anchor - y > 20) setHidden(false);
      const journey = document.getElementById("journey");
      setSolid(journey ? y > journey.offsetTop + journey.offsetHeight - 80 : y > 80);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (open) getLenis()?.stop();
    else getLenis()?.start();
  }, [open]);

  const go = (href: string) => {
    setOpen(false);
    // The open menu locks scrolling (overflow + Lenis stopped). Release it before scrolling:
    // a stopped Lenis ignores scrollTo, so the menu links used to do nothing on mobile.
    document.documentElement.style.overflow = "";
    getLenis()?.start();
    scrollToTarget(href);
  };

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,backdrop-filter] duration-700 ease-[var(--ease-expo)] ${
          hidden && !open ? "-translate-y-full" : "translate-y-0"
        } ${solid && !open ? "bg-ink/60 backdrop-blur-xl" : "bg-transparent"}`}
      >
        <nav className="flex items-center justify-between px-6 py-5 md:px-10" aria-label="Main">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              go("#top");
            }}
            className="font-serif text-2xl tracking-[0.18em] text-bone"
            aria-label="NOMAD — back to top"
          >
            NOMAD
          </a>
          <ul className="hidden items-center gap-10 md:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={(e) => {
                    e.preventDefault();
                    go(l.href);
                  }}
                  className="label group relative text-bone/80 transition-colors hover:text-bone"
                >
                  {l.label}
                  <span className="absolute -bottom-1.5 left-0 h-px w-full origin-right scale-x-0 bg-bone transition-transform duration-500 ease-[var(--ease-expo)] group-hover:origin-left group-hover:scale-x-100" />
                </a>
              </li>
            ))}
            <li>
              <a
                href="#book"
                onClick={(e) => {
                  e.preventDefault();
                  go("#book");
                }}
                className="label rounded-full border border-bone/40 px-5 py-2.5 text-bone transition-colors duration-500 hover:border-ember hover:bg-ember hover:text-ink"
              >
                Book a trip
              </a>
            </li>
          </ul>
          <button
            className="relative z-10 flex h-10 w-10 flex-col items-center justify-center gap-1.5 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <span className={`h-px w-7 bg-bone transition-transform duration-500 ${open ? "translate-y-[3.5px] rotate-45" : ""}`} />
            <span className={`h-px w-7 bg-bone transition-transform duration-500 ${open ? "-translate-y-[3.5px] -rotate-45" : ""}`} />
          </button>
        </nav>
      </header>

      <div
        id="mobile-menu"
        className={`fixed inset-0 z-40 flex flex-col justify-between bg-ink px-6 pb-10 pt-28 transition-[clip-path] duration-700 ease-[var(--ease-expo)] md:hidden ${
          open ? "[clip-path:inset(0_0_0_0)]" : "pointer-events-none [clip-path:inset(0_0_100%_0)]"
        }`}
        aria-hidden={!open}
      >
        <ul className="space-y-2">
          {[...LINKS, { label: "Book a trip", href: "#book" }].map((l, i) => (
            <li key={l.href} className="overflow-hidden">
              <a
                href={l.href}
                tabIndex={open ? 0 : -1}
                onClick={(e) => {
                  e.preventDefault();
                  go(l.href);
                }}
                className="display block text-6xl text-bone transition-transform duration-700 ease-[var(--ease-expo)]"
                style={{ transform: open ? "translateY(0)" : "translateY(110%)", transitionDelay: open ? `${120 + i * 70}ms` : "0ms" }}
              >
                <span className="label mr-3 align-middle text-bone/40">0{i + 1}</span>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="label text-bone/40">The world is closer than you think.</p>
      </div>
    </>
  );
}
