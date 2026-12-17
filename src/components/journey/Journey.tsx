"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, scrollToTarget } from "@/lib/scroll";
import { hasWebGL } from "@/lib/hooks";
import { CloudPuff, Dunes, Particles } from "./Atmosphere";
import { CHAPTERS, Chars, ScrollCue } from "./shared";
import mountains from "../../../public/img/mountains.jpg";
import ocean from "../../../public/img/ocean.jpg";
import tropical from "../../../public/img/tropical.jpg";
import kyoto from "../../../public/img/kyoto.jpg";
import torii from "../../../public/img/torii.jpg";
import desert from "../../../public/img/desert.jpg";

const WorldCanvas = dynamic(() => import("./WorldCanvas"), { ssr: false });

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

// Timeline is authored on a 0–100 scale; each unit maps to an equal slice of scroll.
const T = { world: 40, tropical: 40, japan: 60, torii: 72, desert: 80, end: 100 };

export default function Journey({ onReady }: { onReady: () => void }) {
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [chapter, setChapter] = useState(0);
  const [worldActive, setWorldActive] = useState(true);
  const [webgl] = useState(() => (typeof window === "undefined" ? true : hasWebGL()));
  const [compiled, setReady] = useState(false);
  const ready = compiled || !webgl;

  const handleReady = useCallback(() => setReady(true), []);

  // If WebGL is unavailable (or slow to compile), never block the intro.
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 4500);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (ready) onReady();
  }, [ready, onReady]);

  // Intro choreography — plays once the world is rendering
  useEffect(() => {
    if (!ready) return;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
      tl.fromTo("[data-hero-cover]", { opacity: 1 }, { opacity: 0, duration: 2.4, ease: "power2.inOut" })
        .fromTo(
          "[data-hero-title] .char",
          { yPercent: 110, rotate: 6 },
          { yPercent: 0, rotate: 0, duration: 2, stagger: 0.08 },
          0.5,
        )
        .fromTo("[data-hero-sub]", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, stagger: 0.12 }, 1.3)
        .fromTo("[data-hero-cue]", { opacity: 0 }, { opacity: 1, duration: 1.2 }, 2)
        .fromTo("[data-hud]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1.2 }, 2.2);
    }, root);
    return () => ctx.revert();
  }, [ready]);

  // Master scroll timeline
  useIsoLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const proxy = { p: 0 };
      const tl = gsap.timeline({ defaults: { ease: "none" } });

      // ── 3D world: mountains → clouds → ocean → underwater
      tl.to(proxy, { p: 1, duration: T.world, onUpdate: () => (progress.current = proxy.p) }, 0);

      // Hero type: the camera flies *through* the wordmark
      tl.to("[data-hero-title]", { scale: 2.6, opacity: 0, filter: "blur(12px)", duration: 6, ease: "power2.in" }, 0)
        .to("[data-hero-out]", { opacity: 0, y: -40, duration: 3 }, 0);

      // Ch.01 caption
      tl.fromTo("[data-cap='alps'] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.6, duration: 2.5, ease: "power3.out" }, 6)
        .to("[data-cap='alps']", { opacity: 0, y: -60, duration: 3 }, 13);

      // Through the clouds
      tl.fromTo("[data-cap='clouds']", { opacity: 0, letterSpacing: "0.6em" }, { opacity: 1, letterSpacing: "0.2em", duration: 4 }, 15.5)
        .to("[data-cap='clouds']", { opacity: 0, duration: 2 }, 20.5);

      // Ch.02 Ocean
      tl.fromTo("[data-ocean-title] .char", { yPercent: 120 }, { yPercent: 0, stagger: 0.35, duration: 3, ease: "power3.out" }, 22.5)
        .fromTo("[data-ocean-meta]", { opacity: 0, x: -30 }, { opacity: 1, x: 0, duration: 2 }, 24)
        .to("[data-ocean-title]", { scale: 1.25, yPercent: -30, opacity: 0, duration: 4, ease: "power1.in" }, 27)
        .to("[data-ocean-meta]", { opacity: 0, duration: 2 }, 27);

      tl.fromTo("[data-cap='deep'] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.5, duration: 2.5, ease: "power3.out" }, 33)
        .to("[data-cap='deep']", { opacity: 0, duration: 2 }, 37.5);

      // Fallback world (no WebGL) driven by the same timeline
      if (!webgl) tl.fromTo("[data-fb='mountains']", { scale: 1.05 }, { scale: 1.7, duration: 22 }, 0)
        .to("[data-fb='mountains']", { opacity: 0, duration: 4 }, 16)
        .fromTo("[data-fb='ocean']", { scale: 1.4, opacity: 0 }, { scale: 1, opacity: 1, duration: 12 }, 16)
        .to("[data-fb='ocean']", { scale: 1.6, duration: 12 }, 28);
      // hide every masked line until its moment (avoids SSR flash, then the timeline owns them)
      gsap.set("[data-hero-title] .char", { yPercent: 110 });

      // ── Surfacing flash → Tropical aerial
      tl.fromTo("[data-flash]", { opacity: 0 }, { opacity: 1, duration: 3, ease: "power2.in" }, T.world - 3)
        .set("[data-scene='tropical']", { autoAlpha: 1 }, T.world)
        .set("[data-world]", { autoAlpha: 0 }, T.world + 0.5)
        .to("[data-flash]", { opacity: 0, duration: 4, ease: "power2.out" }, T.world);

      // Camera rises from the water into a tilted aerial view; clouds stream past in true CSS 3D
      tl.fromTo(
        "[data-aerial]",
        { rotateX: 55, scale: 1.7, yPercent: 8 },
        { rotateX: 10, scale: 1, yPercent: 0, duration: 14, ease: "power1.out" },
        T.world,
      )
        .fromTo("[data-tcloud]", { z: -600 }, { z: 900, duration: 16, stagger: 0.25, ease: "none" }, T.world)
        .fromTo("[data-trop-title] .char", { yPercent: 110 }, { yPercent: 0, stagger: 0.25, duration: 3, ease: "power3.out" }, T.world + 3)
        .fromTo("[data-trop-info] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.4, duration: 2.5, ease: "power3.out" }, T.world + 6)
        .to("[data-trop-title]", { yPercent: -40, opacity: 0, duration: 4 }, T.world + 13)
        .to("[data-trop-info]", { opacity: 0, y: -40, duration: 3 }, T.world + 13);

      // ── Dusk zoom → KYOTO wordmark → fly through the letters
      tl.to("[data-aerial]", { scale: 2.4, rotateX: 0, duration: 6, ease: "power2.in" }, T.japan - 6)
        .to("[data-dusk]", { opacity: 1, duration: 5, ease: "power1.in" }, T.japan - 5)
        .fromTo("[data-scene='japan']", { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.5 }, T.japan - 1.5)
        .fromTo("[data-kmask]", { scale: 1.25 }, { scale: 1, duration: 3, ease: "power2.out" }, T.japan - 1.5)
        .set("[data-scene='tropical']", { autoAlpha: 0 }, T.japan + 1)
        .to("[data-kmask]", { scale: 34, duration: 6, ease: "power3.in" }, T.japan + 1.5)
        .to("[data-kmask]", { opacity: 0, duration: 2 }, T.japan + 5.5)
        .fromTo("[data-kyoto-img]", { scale: 1.35 }, { scale: 1.05, duration: 12, ease: "power1.out" }, T.japan + 1.5)
        .fromTo("[data-kyoto-img]", { xPercent: 0 }, { xPercent: -4, duration: 12 }, T.japan + 1.5)
        .fromTo("[data-kyoto-kanji] .char", { yPercent: 105 }, { yPercent: 0, stagger: 0.5, duration: 2.5, ease: "power3.out" }, T.japan + 6)
        .fromTo("[data-kyoto-info] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.4, duration: 2.5, ease: "power3.out" }, T.japan + 7)
        .to("[data-kyoto-kanji], [data-kyoto-info]", { opacity: 0, y: -40, duration: 2.5 }, T.torii - 2.5);

      // ── Through the torii gates
      tl.set("[data-torii]", { autoAlpha: 1 }, T.torii - 1).fromTo(
        "[data-torii]",
        { clipPath: "inset(34% 40% 34% 40%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: 4, ease: "power2.inOut", immediateRender: false },
        T.torii - 1,
      )
        .fromTo("[data-torii-img]", { scale: 1.5 }, { scale: 2.4, duration: 9, ease: "power1.in" }, T.torii - 1)
        .fromTo("[data-cap='torii'] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.4, duration: 2 }, T.torii + 1)
        .to("[data-cap='torii']", { opacity: 0, duration: 1.5 }, T.torii + 5)
        .to("[data-ember]", { opacity: 1, duration: 3, ease: "power2.in" }, T.desert - 3);

      // ── Horizon opens onto the Sahara
      tl.set("[data-scene='desert']", { autoAlpha: 1 }, T.desert - 0.5)
        .fromTo(
          "[data-desert]",
          { clipPath: "inset(49.5% 0% 49.5% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 4, ease: "expo.inOut" },
          T.desert - 0.5,
        )
        .set("[data-scene='japan']", { autoAlpha: 0 }, T.desert + 3.6)
        .to("[data-ember]", { opacity: 0, duration: 2 }, T.desert + 1)
        .fromTo("[data-desert-img]", { xPercent: 0, scale: 1.25 }, { xPercent: -14, scale: 1.08, duration: 20 }, T.desert - 0.5)
        .fromTo("[data-dune='1']", { xPercent: 0, yPercent: 30 }, { xPercent: -10, yPercent: 0, duration: 16 }, T.desert)
        .fromTo("[data-dune='2']", { xPercent: 0, yPercent: 50 }, { xPercent: -22, yPercent: 0, duration: 16 }, T.desert)
        .fromTo("[data-dune='3']", { xPercent: 0, yPercent: 70 }, { xPercent: -36, yPercent: 0, duration: 16 }, T.desert)
        .fromTo("[data-sahara]", { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 8, ease: "power2.out" }, T.desert + 2)
        .fromTo("[data-desert-info] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.4, duration: 2.5, ease: "power3.out" }, T.desert + 8)
        .to("[data-sahara]", { letterSpacing: "0.04em", duration: 8 }, T.desert + 8)
        .to("[data-desert-outro]", { opacity: 1, duration: 4, ease: "power2.in" }, T.end - 4)
        .fromTo("[data-next] .line", { yPercent: 105 }, { yPercent: 0, stagger: 0.3, duration: 2 }, T.end - 3);

      ScrollTrigger.create({
        trigger: root.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.8,
        animation: tl,
        onUpdate: (self) => {
          const t = self.progress * T.end;
          const c = t < 16 ? 0 : t < T.world ? 1 : t < T.japan ? 2 : t < T.desert ? 3 : 4;
          setChapter((prev) => (prev === c ? prev : c));
          const wa = t < T.world + 1;
          setWorldActive((prev) => (prev === wa ? prev : wa));
        },
        onToggle: (self) => {
          if (!self.isActive) setWorldActive(self.direction < 0);
        },
      });
    }, root);
    return () => ctx.revert();
  }, [webgl]);

  const ch = CHAPTERS[chapter];

  return (
    <section id="journey" ref={root} className="relative" style={{ height: "1150vh" }} aria-label="The NOMAD journey">
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-ink">
        {/* ── World (WebGL or photographic fallback) */}
        <div data-world className="absolute inset-0">
          {webgl ? (
            <WorldCanvas progress={progress} active={worldActive} onReady={handleReady} />
          ) : (
            <div className="absolute inset-0 overflow-hidden">
              <div data-fb="mountains" className="absolute inset-0">
                <Image src={mountains} alt="" fill priority sizes="100vw" className="object-cover" placeholder="blur" />
              </div>
              <div data-fb="ocean" className="absolute inset-0 opacity-0">
                <Image src={ocean} alt="" fill sizes="100vw" className="object-cover" />
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.55))]" />
        </div>

        {/* Hero wordmark */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <h1
            data-hero-title
            className="display select-none text-[23vw] leading-none text-bone/95 will-change-transform"
            aria-label="NOMAD"
          >
            <Chars text="NOMAD" />
          </h1>
          {/* data-hero-out is driven by scroll, data-hero-sub/cue by the intro: separate elements so the tweens never fight */}
          <div data-hero-out>
            <p data-hero-sub className="label mt-6 text-bone/80 opacity-0">
              The world is closer than you think
            </p>
          </div>
        </div>
        <div className="absolute left-6 top-1/2 hidden -translate-y-1/2 md:block">
          <div data-hero-out>
            <div data-hero-sub className="opacity-0">
              <p className="label text-bone/60 [writing-mode:vertical-rl] rotate-180">Est. 2014 — Slow journeys, worldwide</p>
            </div>
          </div>
        </div>
        <div data-hero-out className="pointer-events-none absolute inset-0">
          <ScrollCue onClick={() => scrollToTarget(window.innerHeight * 2.2)} />
        </div>

        {/* Ch.01 caption */}
        <Caption id="alps" className="left-[8vw] bottom-[18vh]">
          <span className="label block text-ember">Chapter 01 — The Mountains</span>
          <span className="display mt-3 block text-[7vw]">Above the</span>
          <span className="display block text-[7vw] italic text-sand">sea of clouds</span>
        </Caption>

        <p data-cap="clouds" className="label absolute inset-x-0 top-1/2 text-center text-ink/70 opacity-0">
          Through the clouds
        </p>

        {/* Ch.02 Ocean */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <h2 data-ocean-title className="display text-[17vw] text-bone will-change-transform" aria-label="Ocean">
            <Chars text="Ocean" />
          </h2>
        </div>
        <div data-ocean-meta className="absolute bottom-[14vh] right-[8vw] max-w-xs text-right opacity-0">
          <span className="label block text-lagoon">Chapter 02 — Into the Ocean</span>
          <p className="mt-3 text-sm leading-relaxed text-bone/80">
            Off the Azores, sperm whales surface beside the boat and the Atlantic glows like molten copper at dusk.
          </p>
        </div>
        <Caption id="deep" className="left-[8vw] top-[20vh]">
          <span className="label block text-lagoon">Light reflections · −12 m</span>
          <span className="display mt-3 block text-[6vw] italic">Beneath the surface,</span>
          <span className="display block text-[6vw]">the world goes quiet.</span>
        </Caption>

        {/* ── Tropical */}
        <div data-scene="tropical" className="invisible absolute inset-0 opacity-0 [perspective:1100px]">
          <div className="absolute inset-0 bg-[#0d5c6b]" />
          <div
            data-aerial
            className="absolute left-[-50vw] top-[-80vh] h-[260vh] w-[200vw] will-change-transform [transform-origin:50%_50%]"
          >
            <Image src={tropical} alt="Aerial view of a palm-lined island and turquoise lagoon" fill sizes="200vw" className="object-cover" />
          </div>
          <div className="absolute inset-0 [perspective:900px] [transform-style:preserve-3d]">
            {[
              [8, 20, 520],
              [62, 12, 680],
              [30, 58, 600],
              [78, 66, 560],
              [-6, 70, 640],
              [48, 34, 700],
              [86, 30, 500],
            ].map(([l, t, w], i) => (
              <CloudPuff
                key={i}
                className="will-change-transform"
                style={{ left: `${l}%`, top: `${t}%`, width: w, height: w * 0.5, opacity: 0.75 }}
                data-tcloud=""
              />
            ))}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/50" />
          <div className="pointer-events-none absolute inset-x-0 top-[16vh] text-center">
            <h2 data-trop-title className="display text-[15vw] text-bone drop-shadow-[0_10px_40px_rgba(0,0,0,0.25)]" aria-label="Maldives">
              <Chars text="Maldives" />
            </h2>
          </div>
          <div data-trop-info className="absolute bottom-[10vh] left-[8vw] grid max-w-3xl grid-cols-3 gap-10">
            <Info k="Chapter 03" v="Tropical Paradise" accent="text-lagoon" />
            <Info k="Water temp." v="28° C, all year" />
            <Info k="From" v="€5,600 · 9 nights" />
          </div>
          <div data-dusk className="absolute inset-0 bg-ink opacity-0" />
        </div>

        {/* ── Japan */}
        <div data-scene="japan" className="invisible absolute inset-0 opacity-0">
          <div className="absolute inset-0 overflow-hidden">
            <div data-kyoto-img className="absolute inset-[-4%] will-change-transform">
              <Image src={kyoto} alt="Lantern-lit lane leading to Yasaka pagoda in Kyoto" fill sizes="110vw" className="object-cover" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/40" />
            <Particles active={chapter === 3} color="#ffb36b" count={46} wind={0.05} rise={-0.25} maxSize={3.2} glow />
          </div>
          <div data-kyoto-kanji className="absolute right-[7vw] top-[14vh] overflow-hidden">
            <p className="display text-[11vw] leading-[0.9] text-bone [writing-mode:vertical-rl]" lang="ja" aria-label="Kyoto in Japanese">
              <Chars text="京都" />
            </p>
          </div>
          <div data-kyoto-info className="absolute bottom-[11vh] left-[8vw] max-w-md">
            <Line><span className="label text-ember">Chapter 04 — Higashiyama, Kyoto</span></Line>
            <Line><span className="display mt-4 block text-6xl">Where lanterns</span></Line>
            <Line><span className="display block text-6xl italic text-sand">outnumber stars.</span></Line>
            <Line>
              <span className="mt-5 block text-sm leading-relaxed text-bone/75">
                Cobbled lanes of Sannenzaka, the five-storey Yasaka pagoda, a tea house that has served the same blend since 1717.
              </span>
            </Line>
          </div>

          {/* KYOTO wordmark: dark plate with letters knocked out, then we fly through it */}
          <div data-kmask className="pointer-events-none absolute inset-0 will-change-transform [transform-origin:50%_52%]">
            <svg className="h-full w-full" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
              <defs>
                <mask id="kyoto-mask">
                  <rect width="1600" height="900" fill="white" />
                  <text
                    x="800"
                    y="560"
                    textAnchor="middle"
                    style={{ fontFamily: "var(--font-instrument), Georgia, serif" }}
                    fontSize="430"
                    letterSpacing="-14"
                    fill="black"
                  >
                    KYOTO
                  </text>
                </mask>
              </defs>
              <rect width="1600" height="900" fill="#0b0b0a" mask="url(#kyoto-mask)" />
            </svg>
          </div>

          {/* Torii tunnel */}
          <div data-torii className="invisible absolute inset-0 overflow-hidden opacity-0" style={{ clipPath: "inset(50% 50% 50% 50%)" }}>
            <div data-torii-img className="absolute inset-0 will-change-transform">
              <Image src={torii} alt="Tunnel of vermilion torii gates at Fushimi Inari" fill sizes="100vw" className="object-cover" />
            </div>
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.6))]" />
          </div>
          <Caption id="torii" className="inset-x-0 bottom-[16vh] text-center">
            <span className="label block text-ember">10,000 gates · Fushimi Inari</span>
            <span className="display mt-3 block text-[5vw] italic">Walk until the city disappears.</span>
          </Caption>
          <div data-ember className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_60%,#ffd29a,#e8743b_45%,#3a1408)] opacity-0" />
        </div>

        {/* ── Desert */}
        <div data-scene="desert" className="invisible absolute inset-0 opacity-0">
          <div data-desert className="absolute inset-0 overflow-hidden" style={{ clipPath: "inset(49.5% 0% 49.5% 0%)" }}>
            <div data-desert-img className="absolute inset-y-0 left-0 w-[125%] will-change-transform">
              <Image src={desert} alt="Golden Sahara dunes under a hazy sunset sky" fill sizes="130vw" className="object-cover" />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-[#e8743b]/25 via-transparent to-transparent mix-blend-soft-light" />
            <div className="pointer-events-none absolute inset-x-0 top-[22vh] text-center">
              <h2 data-sahara className="display text-[22vw] tracking-[-0.04em] text-[#fff1df] opacity-0 will-change-transform">
                Sahara
              </h2>
            </div>
            <div data-dune="1" className="absolute bottom-[-6vh] left-0 h-[46vh] w-[160%] will-change-transform">
              <Dunes className="h-full w-full" fill="#7a3e1c" seed={1.3} base={260} amp={70} />
            </div>
            <div data-dune="2" className="absolute bottom-[-8vh] left-0 h-[36vh] w-[180%] will-change-transform">
              <Dunes className="h-full w-full" fill="#4a2410" seed={4.1} base={300} amp={90} />
            </div>
            <div data-dune="3" className="absolute bottom-[-10vh] left-0 h-[26vh] w-[200%] will-change-transform">
              <Dunes className="h-full w-full" fill="#24110a" seed={2.7} base={320} amp={110} />
            </div>
            <Particles active={chapter === 4} color="#ffd7a8" count={110} wind={1.1} rise={-0.02} maxSize={1.6} />
            <div data-desert-info className="absolute bottom-[9vh] right-[7vw] grid max-w-xl grid-cols-2 gap-x-10 gap-y-2 text-right">
              <div className="col-span-2">
                <Line><span className="label text-ember">Chapter 05 — Erg Chebbi, Morocco</span></Line>
              </div>
              <div className="col-span-2">
                <Line>
                  <span className="mt-3 block text-sm leading-relaxed text-bone/85">
                    Dunes rising 150 metres, a camp lit only by lanterns, and a silence so complete you can hear the sand move.
                  </span>
                </Line>
              </div>
            </div>
          </div>
          <div data-desert-outro className="absolute inset-0 flex flex-col items-center justify-center bg-ink opacity-0">
            <div data-next className="text-center">
              <Line><span className="label block text-sand">End of the prologue</span></Line>
              <Line><span className="display mt-5 block text-[9vw]">Where to next?</span></Line>
            </div>
          </div>
        </div>

        <div data-flash className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,#ffffff,#c9f3ee_40%,#3fb3b5)] opacity-0" />

        {/* HUD */}
        <div data-hud className="pointer-events-none absolute bottom-6 left-6 right-6 flex items-end justify-between opacity-0 md:bottom-8 md:left-10 md:right-10">
          <div key={ch.n} className="animate-[fadeUp_0.9s_var(--ease-expo)_both]">
            <p className="label text-bone/50">
              {ch.n} <span className="text-bone/25">/ 05</span>
            </p>
            <p className="mt-1 text-sm text-bone/90">{ch.title}</p>
          </div>
          <div key={`${ch.n}-c`} className="hidden text-right animate-[fadeUp_0.9s_var(--ease-expo)_both] md:block">
            <p className="label text-bone/50">{ch.place}</p>
            <p className="mt-1 font-mono text-xs text-bone/70">{ch.coords}</p>
          </div>
        </div>

        <div data-hero-cover className="pointer-events-none absolute inset-0 bg-ink" />
      </div>
    </section>
  );
}

function Caption({ id, className, children }: { id: string; className: string; children: React.ReactNode }) {
  const items = Array.isArray(children) ? children : [children];
  return (
    <div data-cap={id} className={`pointer-events-none absolute ${className}`}>
      {items.map((c, i) => (
        <Line key={i}>{c}</Line>
      ))}
    </div>
  );
}

function Line({ children }: { children: React.ReactNode }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <span className="line block will-change-transform">
        {children}
      </span>
    </span>
  );
}

function Info({ k, v, accent = "text-bone/60" }: { k: string; v: string; accent?: string }) {
  return (
    <div>
      <Line><span className={`label ${accent}`}>{k}</span></Line>
      <Line><span className="mt-2 block font-serif text-2xl text-bone">{v}</span></Line>
    </div>
  );
}
