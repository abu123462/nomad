"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "@/lib/scroll";
import { CloudPuff } from "./Atmosphere";
import { CHAPTERS, Chars, ScrollCue } from "./shared";
import { scrollToTarget } from "@/lib/scroll";
import mountains from "../../../public/img/mountains.jpg";
import ocean from "../../../public/img/ocean.jpg";
import tropical from "../../../public/img/tropical.jpg";
import kyoto from "../../../public/img/kyoto.jpg";
import desert from "../../../public/img/desert.jpg";

const SCENES: { img: StaticImageData; alt: string; title: string; italic: string; body: string; accent: string }[] = [
  {
    img: ocean,
    alt: "Aerial view of white surf breaking on turquoise water",
    title: "Into the",
    italic: "Ocean",
    body: "Whales off the Azores, copper light at dusk and the quiet blue world beneath the surface.",
    accent: "text-lagoon",
  },
  {
    img: tropical,
    alt: "Aerial view of palm trees and a seaplane on a white-sand island",
    title: "Tropical",
    italic: "Paradise",
    body: "Baa Atoll, Maldives. Water at 28° all year, and a villa that opens straight onto the lagoon.",
    accent: "text-lagoon",
  },
  {
    img: kyoto,
    alt: "Lantern-lit lane leading to Yasaka pagoda in Kyoto",
    title: "Kyoto,",
    italic: "after dark",
    body: "Sannenzaka's cobbled lanes, the Yasaka pagoda and a tea house serving the same blend since 1717.",
    accent: "text-ember",
  },
  {
    img: desert,
    alt: "Golden Sahara dunes under a hazy sunset sky",
    title: "The",
    italic: "Sahara",
    body: "Erg Chebbi's 150-metre dunes and a camp lit only by lanterns. Silence, at last.",
    accent: "text-ember",
  },
];

export default function MobileJourney({ reduced, onReady }: { reduced: boolean; onReady: () => void }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    onReady();
    const ctx = gsap.context(() => {
      if (reduced) {
        gsap.set(".char, .line", { yPercent: 0, y: 0 });
        gsap.set("[data-hero-sub], [data-hero-cue]", { opacity: 1 });
        return;
      }
      gsap
        .timeline({ defaults: { ease: "expo.out" } })
        .fromTo("[data-m-hero-img]", { scale: 1.3 }, { scale: 1.08, duration: 3.2 }, 0)
        .fromTo("[data-hero-title] .char", { yPercent: 110 }, { yPercent: 0, duration: 1.8, stagger: 0.07 }, 0.3)
        .fromTo("[data-hero-sub]", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.4 }, 1)
        .fromTo("[data-hero-cue]", { opacity: 0 }, { opacity: 1, duration: 1 }, 1.6);

      gsap.to("[data-m-hero-img]", {
        yPercent: 18,
        ease: "none",
        scrollTrigger: { trigger: "[data-m-hero]", start: "top top", end: "bottom top", scrub: true },
      });
      gsap.to("[data-hero-title]", {
        yPercent: -60,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: "[data-m-hero]", start: "top top", end: "60% top", scrub: true },
      });

      gsap.utils.toArray<HTMLElement>("[data-m-scene]").forEach((scene) => {
        const frame = scene.querySelector("[data-m-frame]");
        const img = scene.querySelector("[data-m-img]");
        // the next chapter grows out of the frame of the previous — a "zoom through" on a phone budget
        gsap.fromTo(
          frame,
          { clipPath: "inset(18% 10% 18% 10% round 24px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            ease: "none",
            scrollTrigger: { trigger: scene, start: "top bottom", end: "top top", scrub: true },
          },
        );
        gsap.fromTo(
          img,
          { scale: 1.35 },
          { scale: 1.05, ease: "none", scrollTrigger: { trigger: scene, start: "top bottom", end: "bottom top", scrub: true } },
        );
        gsap.fromTo(
          scene.querySelectorAll(".line"),
          { yPercent: 105 },
          {
            yPercent: 0,
            stagger: 0.1,
            duration: 1.3,
            ease: "expo.out",
            scrollTrigger: { trigger: scene, start: "top 30%", toggleActions: "play none none reverse" },
          },
        );
      });
    }, root);
    return () => ctx.revert();
  }, [reduced, onReady]);

  return (
    <section id="journey" ref={root} aria-label="The NOMAD journey">
      <div data-m-hero className="relative h-[100svh] overflow-hidden">
        <div data-m-hero-img className="absolute inset-0 will-change-transform">
          <Image src={mountains} alt="Alpine peaks rising above a sea of clouds at sunset" fill priority sizes="100vw" placeholder="blur" className="object-cover" />
        </div>
        <div className="absolute inset-0 overflow-hidden">
          <CloudPuff className="animate-[drift_18s_ease-in-out_infinite_alternate]" style={{ left: "-30%", top: "62%", width: "120%", height: "30%", opacity: 0.55 }} />
          <CloudPuff className="animate-[drift_26s_ease-in-out_infinite_alternate-reverse]" style={{ left: "10%", top: "70%", width: "120%", height: "34%", opacity: 0.5 }} />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/70" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <h1 data-hero-title className="display text-[27vw] text-bone" aria-label="NOMAD">
            <Chars text="NOMAD" />
          </h1>
          <p data-hero-sub className="label mt-5 text-bone/80 opacity-0">
            The world is closer than you think
          </p>
        </div>
        <ScrollCue onClick={() => scrollToTarget("[data-m-scene]")} />
        <div className="absolute bottom-24 left-6 right-6 flex justify-between">
          <span className="label text-bone/50">{CHAPTERS[0].n} — {CHAPTERS[0].title}</span>
        </div>
      </div>

      {SCENES.map((s, i) => (
        <div key={s.italic} data-m-scene className="relative h-[130svh]">
          <div className="sticky top-0 h-[100svh] overflow-hidden">
            <div data-m-frame className="absolute inset-0 overflow-hidden">
              <div data-m-img className="absolute inset-0 will-change-transform">
                <Image src={s.img} alt={s.alt} fill sizes="100vw" className="object-cover" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30" />
            </div>
            <div className="absolute inset-x-6 bottom-[12svh]">
              <MLine><span className={`label ${s.accent}`}>Chapter {CHAPTERS[i + 1].n} — {CHAPTERS[i + 1].place}</span></MLine>
              <MLine><span className="display mt-4 block text-[16vw]">{s.title}</span></MLine>
              <MLine><span className="display block text-[16vw] italic text-sand">{s.italic}</span></MLine>
              <MLine><span className="mt-4 block max-w-sm text-sm leading-relaxed text-bone/80">{s.body}</span></MLine>
              <MLine><span className="mt-4 block font-mono text-[0.65rem] text-bone/50">{CHAPTERS[i + 1].coords}</span></MLine>
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

function MLine({ children }: { children: React.ReactNode }) {
  return (
    <span className="block overflow-hidden pb-[0.06em]">
      <span className="line block">{children}</span>
    </span>
  );
}
