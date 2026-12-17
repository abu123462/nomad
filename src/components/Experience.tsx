"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useMedia } from "@/lib/hooks";
import { ScrollTrigger, scrollToTarget } from "@/lib/scroll";
import SmoothScroll from "./ui/SmoothScroll";
import Nav from "./ui/Nav";
import Cursor from "./ui/Cursor";
import ScrollProgress from "./ui/ScrollProgress";
import Destinations from "./sections/Destinations";
import Booking from "./sections/Booking";
import About from "./sections/About";
import Journal from "./sections/Journal";
import Footer from "./sections/Footer";

const Journey = dynamic(() => import("./journey/Journey"), { ssr: false });
const MobileJourney = dynamic(() => import("./journey/MobileJourney"), { ssr: false });

export default function Experience() {
  const desktop = useMedia("(min-width: 900px) and (hover: hover) and (pointer: fine)");
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  const [ready, setReady] = useState(false);
  const [preselect, setPreselect] = useState<{ id: string; nonce: number } | null>(null);

  const decided = desktop !== null && reduced !== null;
  const cinematic = !!desktop && !reduced;

  const onReady = useCallback(() => setReady(true), []);

  // Recalculate trigger positions once the journey (which sets the page height) is in place
  useEffect(() => {
    if (!ready) return;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [ready, cinematic]);

  const book = useCallback((id: string) => {
    setPreselect({ id, nonce: Date.now() });
    requestAnimationFrame(() => scrollToTarget("#book"));
  }, []);

  return (
    <>
      <SmoothScroll enabled={decided && !reduced} />
      <Nav />
      <Cursor />
      <ScrollProgress />
      <main id="top">
        {!decided ? (
          <div className="h-[100svh] bg-ink" />
        ) : cinematic ? (
          <Journey onReady={onReady} />
        ) : (
          <MobileJourney reduced={!!reduced} onReady={onReady} />
        )}
        <Destinations onBook={book} />
        <About />
        <Journal />
        <Booking preselect={preselect} />
      </main>
      <Footer />
      <Loader done={ready} />
    </>
  );
}

/** A brief brand mark while WebGL compiles — never longer than the scene needs. */
function Loader({ done }: { done: boolean }) {
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[90] flex items-center justify-center bg-ink transition-opacity duration-1000 ${
        done ? "opacity-0" : "opacity-100"
      }`}
      aria-hidden={done}
      role="status"
    >
      <div className="text-center">
        <p className="font-serif text-xl tracking-[0.4em] text-bone/80">NOMAD</p>
        <div className="mx-auto mt-5 h-px w-24 overflow-hidden bg-bone/15">
          <div className="h-full w-full origin-left animate-[loadbar_1.6s_var(--ease-expo)_infinite] bg-bone" />
        </div>
        <span className="sr-only">{done ? "Loaded" : "Loading the journey"}</span>
      </div>
    </div>
  );
}
