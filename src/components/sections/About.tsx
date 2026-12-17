"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/scroll";
import boat from "../../../public/img/about-boat.jpg";

const MANIFESTO =
  "We believe travel should change the shape of your year, not just fill a week of it. So we go slower, stay longer, and trust the people who were there first.";

const STATS = [
  { n: 64, suffix: "", label: "Countries explored" },
  { n: 212, suffix: "", label: "Local hosts" },
  { n: 12, suffix: "k", label: "Journeys designed" },
  { n: 100, suffix: "%", label: "Carbon removed, verified" },
];

export default function About() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set("[data-word]", { opacity: 1 });
        return;
      }
      gsap.fromTo(
        "[data-word]",
        { opacity: 0.12 },
        { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: "[data-manifesto]", start: "top 75%", end: "bottom 45%", scrub: true } },
      );
      gsap.fromTo(
        "[data-about-img]",
        { clipPath: "inset(12% 18% 12% 18% round 999px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: "[data-about-media]", start: "top bottom", end: "center center", scrub: true },
        },
      );
      gsap.fromTo(
        "[data-about-img] img",
        { scale: 1.3 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: "[data-about-media]", start: "top bottom", end: "bottom top", scrub: true } },
      );
      gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
        const end = Number(el.dataset.count);
        const o = { v: 0 };
        gsap.to(o, {
          v: end,
          duration: 2.2,
          ease: "expo.out",
          scrollTrigger: { trigger: el, start: "top 85%" },
          onUpdate: () => (el.textContent = Math.round(o.v).toString()),
        });
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="about" ref={root} className="relative bg-bone py-32 text-ink md:py-48" aria-labelledby="about-title">
      <div className="px-6 md:px-10">
        <div className="flex items-baseline justify-between">
          <p id="about-title" className="label text-clay">About NOMAD</p>
          <p className="label hidden text-ink/40 md:block">Est. 2014 · Lisbon &amp; Kyoto</p>
        </div>
        <p data-manifesto className="display mt-12 max-w-[18ch] text-5xl leading-[0.95] md:text-[6.5vw]">
          {MANIFESTO.split(" ").map((w, i) => (
            <span key={i} data-word className="inline-block opacity-100">
              {w}&nbsp;
            </span>
          ))}
        </p>
      </div>

      <div data-about-media className="mt-24 h-[80svh] px-0 md:mt-32">
        <div data-about-img className="relative h-full w-full overflow-hidden">
          <Image src={boat} alt="Wooden boat gliding across an alpine lake" fill sizes="100vw" className="object-cover" placeholder="blur" />
          <p className="label absolute bottom-6 left-6 text-bone md:bottom-10 md:left-10">Lago di Braies — field notes, 2026</p>
        </div>
      </div>

      <div className="mt-24 grid grid-cols-2 gap-y-14 px-6 md:grid-cols-4 md:px-10">
        {STATS.map((s) => (
          <div key={s.label} className="border-t border-ink/15 pt-6">
            <p className="display text-7xl md:text-8xl">
              <span data-count={s.n}>{s.n}</span>
              {s.suffix}
            </p>
            <p className="label mt-4 text-ink/50">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-24 grid gap-12 px-6 md:grid-cols-3 md:px-10">
        {[
          ["One host, start to finish", "A single travel designer who has walked every path on your itinerary, reachable 24/7 while you're away."],
          ["Places, not products", "We partner with family-run inns and local guides, and pay them first. Around 70% of what you spend stays local."],
          ["Unscheduled time", "Every NOMAD itinerary leaves whole afternoons empty. The best stories happen in the gaps."],
        ].map(([t, b], i) => (
          <div key={t}>
            <p className="font-serif text-2xl text-clay">0{i + 1}</p>
            <h3 className="mt-4 font-serif text-3xl">{t}</h3>
            <p className="mt-3 max-w-sm leading-relaxed text-ink/65">{b}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
