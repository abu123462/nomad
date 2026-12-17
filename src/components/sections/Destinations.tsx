"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { destinations, formatPrice, type Destination } from "@/data/destinations";
import { gsap, getLenis } from "@/lib/scroll";

const LAYOUT: Record<Destination["layout"], { wrap: string; frame: string; text: "below" | "overlay" | "side" }> = {
  tall: { wrap: "md:col-span-5 md:col-start-1", frame: "aspect-[3/4]", text: "below" },
  wide: { wrap: "md:col-span-6 md:col-start-7 md:mt-48", frame: "aspect-[16/11]", text: "below" },
  portrait: { wrap: "md:col-span-10 md:col-start-2 md:grid md:grid-cols-10 md:gap-12", frame: "aspect-[4/5]", text: "side" },
  landscape: { wrap: "md:col-span-8 md:col-start-5", frame: "aspect-[3/2]", text: "overlay" },
  square: { wrap: "md:col-span-6 md:col-start-1 md:mt-24", frame: "aspect-square", text: "overlay" },
  offset: { wrap: "md:col-span-4 md:col-start-9 md:mt-[-2rem]", frame: "aspect-[3/4]", text: "below" },
};

export default function Destinations({ onBook }: { onBook: (id: string) => void }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState<Destination | null>(null);
  const [filter, setFilter] = useState<"all" | "summer" | "winter">("all");

  const matches = (d: Destination) =>
    filter === "all" ||
    (filter === "summer" ? /Jun|Jul|Aug|May|Apr/.test(d.season) : /Oct|Nov|Dec|Jan|Feb|Mar|Sep/.test(d.season));

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-dest-heading] .row",
        { xPercent: (i) => (i % 2 ? 18 : -18) },
        {
          xPercent: (i) => (i % 2 ? -6 : 6),
          ease: "none",
          scrollTrigger: { trigger: "[data-dest-heading]", start: "top bottom", end: "bottom top", scrub: true },
        },
      );
      gsap.utils.toArray<HTMLElement>("[data-card]").forEach((card) => {
        const frame = card.querySelector("[data-card-frame]");
        const img = card.querySelector("[data-card-img]");
        gsap.fromTo(
          frame,
          { clipPath: "inset(100% 0% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 1.6,
            ease: "expo.inOut",
            scrollTrigger: { trigger: card, start: "top 85%" },
          },
        );
        gsap.fromTo(
          img,
          { yPercent: -10, scale: 1.25 },
          { yPercent: 10, scale: 1.1, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } },
        );
        gsap.fromTo(
          card.querySelectorAll("[data-card-text] > *"),
          { y: 40, opacity: 0 },
          { y: 0, opacity: 1, stagger: 0.08, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: card, start: "top 75%" } },
        );
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="destinations" ref={root} className="relative overflow-hidden bg-ink pb-40 pt-32 md:pt-48" aria-labelledby="dest-title">
      <div className="px-6 md:px-10">
        <p className="label text-ember">Chapter 06 — Choose your destination</p>
        <h2 id="dest-title" data-dest-heading className="display mt-8 text-[18vw] md:text-[12vw]">
          <span className="row block whitespace-nowrap">Six journeys,</span>
          <span className="row block whitespace-nowrap italic text-sand md:pl-[16vw]">one lifetime.</span>
        </h2>
        <div className="mt-14 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p className="max-w-md text-base leading-relaxed text-bone/70">
            Every NOMAD itinerary is built around a single local host, a handful of extraordinary nights and plenty of
            unscheduled time. Small groups, or entirely private.
          </p>
          <div className="flex gap-2" role="tablist" aria-label="Filter by season">
            {(["all", "summer", "winter"] as const).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`label rounded-full border px-4 py-2 transition-colors duration-500 ${
                  filter === f ? "border-bone bg-bone text-ink" : "border-bone/25 text-bone/70 hover:border-bone/60"
                }`}
              >
                {f === "all" ? "All seasons" : f === "summer" ? "Warm months" : "Cold months"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-24 grid grid-cols-1 gap-x-8 gap-y-24 px-6 md:grid-cols-12 md:px-10">
        {destinations.map((d, i) => (
          <Card key={d.id} d={d} index={i} dim={!matches(d)} onOpen={() => setActive(d)} />
        ))}
      </div>

      <DestinationDetail
        d={active}
        onClose={() => setActive(null)}
        onBook={(id) => {
          setActive(null);
          onBook(id);
        }}
      />
    </section>
  );
}

function Card({ d, index, dim, onOpen }: { d: Destination; index: number; dim: boolean; onOpen: () => void }) {
  const L = LAYOUT[d.layout];
  const tilt = useRef<HTMLDivElement>(null);

  const onMove = (e: React.PointerEvent) => {
    const el = tilt.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(1200px) rotateY(${x * 6}deg) rotateX(${-y * 6}deg)`;
  };
  const reset = () => {
    if (tilt.current) tilt.current.style.transform = "";
  };

  const meta = (
    <dl className="grid grid-cols-3 gap-4 border-t border-bone/15 pt-4 text-sm">
      <div>
        <dt className="label text-bone/40">Duration</dt>
        <dd className="mt-1 text-bone/90">{d.duration}</dd>
      </div>
      <div>
        <dt className="label text-bone/40">Season</dt>
        <dd className="mt-1 text-bone/90">{d.season.split(" · ")[0]}</dd>
      </div>
      <div>
        <dt className="label text-bone/40">From</dt>
        <dd className="mt-1 text-bone/90">{formatPrice(d.price)}</dd>
      </div>
    </dl>
  );

  return (
    <article
      data-card
      className={`group relative transition-opacity duration-700 ${L.wrap} ${
        dim ? "opacity-25" : "opacity-100"
      }`}
      aria-label={`${d.country} — ${d.name}`}
    >
      <button
        onClick={onOpen}
        onPointerMove={onMove}
        onPointerLeave={reset}
        data-cursor="Explore"
        className={`relative block w-full text-left ${L.text === "side" ? "md:col-span-4" : ""}`}
        aria-label={`Explore ${d.country}: ${d.name}`}
      >
        <div ref={tilt} className="transition-transform duration-700 ease-[var(--ease-expo)] will-change-transform">
          <div data-card-frame className={`relative overflow-hidden ${L.frame} ${d.layout === "square" ? "rounded-[2rem]" : d.layout === "portrait" ? "rounded-t-full" : ""}`}>
            <div data-card-img className="absolute inset-0 will-change-transform">
              <Image
                src={d.image}
                alt={`${d.name}, ${d.country}`}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                placeholder="blur"
                className="object-cover transition-[filter] duration-700 group-hover:saturate-[1.15]"
              />
            </div>
            <div className="absolute inset-0 bg-ink/0 transition-colors duration-700 group-hover:bg-ink/10" />
            {L.text === "overlay" && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
                <div data-card-text className="absolute inset-x-6 bottom-6 md:inset-x-10 md:bottom-10">
                  <p className="label" style={{ color: d.accent }}>
                    {String(index + 1).padStart(2, "0")} · {d.country}
                  </p>
                  <h3 className="display mt-3 text-5xl md:text-7xl">{d.name}</h3>
                  <p className="mt-3 max-w-sm text-sm text-bone/80">{d.tagline}</p>
                  <div className="mt-6 hidden max-w-md md:block">{meta}</div>
                </div>
              </>
            )}
            <span className="label absolute right-5 top-5 rounded-full bg-ink/40 px-3 py-1.5 text-bone/90 backdrop-blur-md">
              {d.coords}
            </span>
          </div>
        </div>
      </button>

      {L.text !== "overlay" && (
        <div data-card-text className={`mt-7 ${L.text === "side" ? "md:col-span-5 md:col-start-6 md:mt-0 md:self-end md:pb-6" : ""}`}>
          <p className="label" style={{ color: d.accent }}>
            {String(index + 1).padStart(2, "0")} · {d.country} · {d.region}
          </p>
          <h3 className={`display mt-3 ${d.layout === "tall" ? "text-6xl md:text-8xl" : "text-5xl md:text-6xl"}`}>
            {d.layout === "offset" ? <em>{d.name}</em> : d.name}
          </h3>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-bone/65">{d.description}</p>
          <div className="mt-6 max-w-md">{meta}</div>
          <button onClick={onOpen} className="label group/btn mt-7 inline-flex items-center gap-3 text-bone" aria-label={`Explore ${d.country}`}>
            Explore destination
            <span className="inline-block h-px w-10 bg-bone transition-all duration-500 group-hover/btn:w-16 group-hover/btn:bg-ember" />
          </button>
        </div>
      )}
      {L.text === "overlay" && (
        <div className="mt-5 md:hidden">
          {meta}
          <button onClick={onOpen} className="label mt-5 inline-flex items-center gap-3 text-bone">
            Explore destination <span className="h-px w-10 bg-bone" />
          </button>
        </div>
      )}
    </article>
  );
}

function DestinationDetail({ d, onClose, onBook }: { d: Destination | null; onClose: () => void; onBook: (id: string) => void }) {
  const panel = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState<Destination | null>(d);
  const open = !!d;

  useEffect(() => {
    // keep the last destination mounted while the panel animates out
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (d) setShown(d);
  }, [d]);

  useEffect(() => {
    if (!open) return;
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("[data-close]")?.focus(), 50);
    return () => {
      lenis?.start();
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [open, onClose]);

  return (
    <div
      className={`fixed inset-0 z-[70] transition-[visibility] ${open ? "visible" : "invisible delay-700"}`}
      role="dialog"
      aria-modal="true"
      aria-label={shown ? `${shown.name}, ${shown.country}` : "Destination"}
    >
      <button
        className={`absolute inset-0 bg-ink/70 backdrop-blur-sm transition-opacity duration-700 ${open ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
        aria-label="Close destination"
        tabIndex={-1}
      />
      <div
        ref={panel}
        className={`absolute inset-y-0 right-0 flex w-full flex-col overflow-y-auto bg-coal transition-transform duration-[900ms] ease-[var(--ease-expo)] md:w-[min(1100px,88vw)] md:flex-row md:overflow-hidden ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
        data-lenis-prevent
      >
        {shown && (
          <>
            <div className="relative h-[52svh] shrink-0 overflow-hidden md:h-auto md:w-1/2">
              <Image
                src={shown.image}
                alt={`${shown.name}, ${shown.country}`}
                fill
                sizes="(min-width: 768px) 50vw, 100vw"
                className={`object-cover transition-transform duration-[1600ms] ease-[var(--ease-expo)] ${open ? "scale-100" : "scale-125"}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-coal via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-coal/40" />
              <p className="label absolute bottom-6 left-6 text-bone/90">{shown.coords}</p>
            </div>
            <div className="relative flex flex-1 flex-col p-6 md:overflow-y-auto md:p-12" data-lenis-prevent>
              <button
                data-close
                onClick={onClose}
                className="label absolute right-6 top-6 flex items-center gap-3 text-bone/70 hover:text-bone"
                aria-label="Close"
              >
                Close <span className="text-xl leading-none">×</span>
              </button>
              <p className="label mt-10 md:mt-6" style={{ color: shown.accent }}>
                {shown.country} · {shown.region}
              </p>
              <h3 className="display mt-4 text-6xl md:text-8xl">{shown.name}</h3>
              <p className="mt-4 font-serif text-2xl italic text-sand">{shown.tagline}</p>
              <p className="mt-6 max-w-lg leading-relaxed text-bone/75">{shown.description}</p>

              <dl className="mt-10 grid grid-cols-2 gap-6 border-y border-bone/10 py-6 md:grid-cols-4">
                {[
                  ["Duration", shown.duration],
                  ["Best season", shown.season],
                  ["Group", "2 — 8 guests"],
                  ["From", `${formatPrice(shown.price)} pp`],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="label text-bone/40">{k}</dt>
                    <dd className="mt-2 text-sm text-bone">{v}</dd>
                  </div>
                ))}
              </dl>

              <h4 className="label mt-10 text-bone/50">Moments we&apos;ve planned for you</h4>
              <ol className="mt-5 space-y-4">
                {shown.highlights.map((h, i) => (
                  <li key={h} className="flex items-baseline gap-5 border-b border-bone/10 pb-4">
                    <span className="font-serif text-xl text-bone/40">0{i + 1}</span>
                    <span className="text-lg text-bone/90">{h}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-auto flex flex-wrap items-center gap-4 pt-12">
                <button
                  onClick={() => onBook(shown.id)}
                  className="label rounded-full bg-bone px-8 py-4 text-ink transition-colors duration-500 hover:bg-ember"
                  data-cursor="Book"
                >
                  Book this journey
                </button>
                <button onClick={onClose} className="label px-4 py-4 text-bone/70 hover:text-bone">
                  Keep exploring
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
