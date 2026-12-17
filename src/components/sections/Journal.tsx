"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";
import { getLenis } from "@/lib/scroll";
import tent from "../../../public/img/journal-tent.jpg";
import hike from "../../../public/img/journal-hike.jpg";
import balloons from "../../../public/img/journal-balloons.jpg";
import maya from "../../../public/img/maya.jpg";

type Post = { id: string; img: StaticImageData; tag: string; title: string; read: string; date: string; body: string[] };

const POSTS: Post[] = [
  {
    id: "tent",
    img: tent,
    tag: "Field notes",
    title: "Waking up in the Norwegian woods",
    read: "6 min",
    date: "Nov 2026",
    body: [
      "The first thing you notice is the quiet. Not silence — the forest is full of small sounds — but the absence of anything human.",
      "We spent four nights moving between lean-tos along the Rondane trail, carrying little more than a stove and a good sleeping bag. By the third morning nobody checked the time.",
      "Practical note: September brings the colours and the first frosts. Pack a wool base layer and a book you've been meaning to finish.",
    ],
  },
  {
    id: "balloons",
    img: balloons,
    tag: "Guides",
    title: "Cappadocia at dawn, without the crowds",
    read: "4 min",
    date: "Oct 2026",
    body: [
      "Two hundred balloons lift off before sunrise most mornings. The trick is not to be in one of them.",
      "Our hosts take guests to a ridge above Love Valley, where you watch the whole spectacle with a thermos of Turkish tea and nobody else around.",
      "Go in late October: thinner crowds, softer light, and the vineyards are being harvested.",
    ],
  },
  {
    id: "hike",
    img: hike,
    tag: "Slow travel",
    title: "Why we stopped selling 7-countries-in-10-days",
    read: "8 min",
    date: "Sep 2026",
    body: [
      "In 2019 our bestselling trip crossed seven countries in ten days. Guests loved it on paper, and came home exhausted.",
      "So we cut it. Today the average NOMAD itinerary visits a single region, with at least three nights in every place you sleep.",
      "Satisfaction scores went up. So did the stories people told us when they got home.",
    ],
  },
  {
    id: "maya",
    img: maya,
    tag: "Ocean",
    title: "Reef-safe: how islands are rewilding their bays",
    read: "5 min",
    date: "Aug 2026",
    body: [
      "Maya Bay closed to visitors for almost four years. Blacktip reef sharks came back within months.",
      "We now partner exclusively with operators that cap daily visitors and fund coral nurseries — and we send our guests at the quiet ends of the day.",
      "Bring a mineral sunscreen; leave the drone at home.",
    ],
  },
];

export default function Journal() {
  const [open, setOpen] = useState<Post | null>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    getLenis()?.stop();
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => {
      getLenis()?.start();
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const scrollBy = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.7, behavior: "smooth" });
  };

  return (
    <section id="journal" className="bg-ink py-32 md:py-44" aria-labelledby="journal-title">
      <div className="flex flex-col gap-8 px-6 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <p className="label text-ember">The Journal</p>
          <h2 id="journal-title" className="display mt-6 text-7xl md:text-9xl">
            Stories from <em className="text-sand">the road</em>
          </h2>
        </div>
        <div className="flex gap-3">
          <button onClick={() => scrollBy(-1)} className="flex h-14 w-14 items-center justify-center rounded-full border border-bone/25 hover:border-bone" aria-label="Previous stories">
            ←
          </button>
          <button onClick={() => scrollBy(1)} className="flex h-14 w-14 items-center justify-center rounded-full border border-bone/25 hover:border-bone" aria-label="Next stories">
            →
          </button>
        </div>
      </div>

      <div
        ref={track}
        className="mt-16 flex snap-x snap-mandatory gap-6 overflow-x-auto px-6 pb-6 [scrollbar-width:none] md:gap-10 md:px-10 [&::-webkit-scrollbar]:hidden"
        data-lenis-prevent-horizontal
      >
        {POSTS.map((p, i) => (
          <article key={p.id} className={`group w-[82vw] shrink-0 snap-start sm:w-[46vw] lg:w-[30vw] ${i % 2 ? "lg:mt-20" : ""}`}>
            <button onClick={() => setOpen(p)} className="block w-full text-left" data-cursor="Read">
              <div className={`relative overflow-hidden ${i % 2 ? "aspect-[4/5]" : "aspect-[3/4]"}`}>
                <Image src={p.img} alt="" fill sizes="(min-width: 1024px) 30vw, 82vw" className="object-cover transition-transform duration-[1400ms] ease-[var(--ease-expo)] group-hover:scale-110" />
                <span className="label absolute left-4 top-4 rounded-full bg-ink/50 px-3 py-1.5 backdrop-blur-md">{p.tag}</span>
              </div>
              <p className="label mt-6 text-bone/40">
                {p.date} · {p.read} read
              </p>
              <h3 className="mt-3 font-serif text-3xl leading-tight transition-colors group-hover:text-sand md:text-4xl">{p.title}</h3>
            </button>
          </article>
        ))}
      </div>

      <div
        className={`fixed inset-0 z-[70] overflow-y-auto bg-ink transition-[opacity,visibility] duration-700 ${open ? "visible opacity-100" : "invisible opacity-0"}`}
        role="dialog"
        aria-modal="true"
        aria-label={open?.title ?? "Article"}
        data-lenis-prevent
      >
        {open && (
          <article className="mx-auto max-w-3xl px-6 pb-32 pt-24">
            <button onClick={() => setOpen(null)} className="label fixed right-6 top-6 z-10 rounded-full bg-bone px-5 py-3 text-ink" autoFocus>
              Close ×
            </button>
            <p className="label text-ember">
              {open.tag} · {open.date}
            </p>
            <h2 className="display mt-6 text-6xl md:text-8xl">{open.title}</h2>
            <div className="relative mt-12 aspect-[16/10] overflow-hidden">
              <Image src={open.img} alt="" fill sizes="(min-width: 768px) 768px, 100vw" className="object-cover" />
            </div>
            {open.body.map((para, i) => (
              <p key={i} className={`mt-8 text-lg leading-relaxed text-bone/80 ${i === 0 ? "first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-7xl first-letter:leading-none first-letter:text-sand" : ""}`}>
                {para}
              </p>
            ))}
          </article>
        )}
      </div>
    </section>
  );
}
