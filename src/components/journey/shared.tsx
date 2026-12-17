"use client";

export const CHAPTERS = [
  { n: "01", title: "The Mountains", place: "Bernese Alps, Switzerland", coords: "46.55° N, 7.98° E" },
  { n: "02", title: "Into the Ocean", place: "Faial Channel, Azores", coords: "38.53° N, 28.62° W" },
  { n: "03", title: "Tropical Paradise", place: "Baa Atoll, Maldives", coords: "5.12° N, 73.07° E" },
  { n: "04", title: "Kyoto", place: "Higashiyama, Japan", coords: "34.99° N, 135.78° E" },
  { n: "05", title: "The Desert", place: "Erg Chebbi, Sahara", coords: "31.15° N, 4.00° W" },
] as const;

/** Splits text into masked characters for staggered reveals (targets: `.char`). */
export function Chars({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`inline-flex ${className}`} aria-hidden>
      {Array.from(text).map((c, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
          <span className="char inline-block will-change-transform">
            {c === " " ? "\u00A0" : c}
          </span>
        </span>
      ))}
    </span>
  );
}

export function ScrollCue({ onClick }: { onClick: () => void }) {
  return (
    <button
      data-hero-cue
      onClick={onClick}
      className="group pointer-events-auto absolute bottom-10 left-1/2 flex -translate-x-1/2 flex-col items-center gap-4 opacity-0"
      data-cursor="Explore"
    >
      <span className="label text-[0.6rem] text-bone/70 transition-colors group-hover:text-bone">Scroll to explore</span>
      <span className="relative h-14 w-px overflow-hidden bg-bone/15">
        <span className="absolute inset-0 bg-bone animate-[scrollcue_2.4s_var(--ease-expo)_infinite]" />
      </span>
    </button>
  );
}
