"use client";

import { useState } from "react";
import { scrollToTarget } from "@/lib/scroll";

export default function Footer() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");

  return (
    <footer className="relative overflow-hidden bg-ink px-6 pb-8 pt-28 md:px-10">
      <div className="grid gap-16 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="label text-ember">Letters from the road</p>
          <p className="display mt-6 text-5xl md:text-6xl">One email a month. Places worth the detour.</p>
          <form
            className="mt-10 flex max-w-md items-end gap-4"
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              setState(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "done" : "error");
            }}
          >
            <label className="flex-1">
              <span className="sr-only">Email address</span>
              <input
                type="email"
                className="field"
                placeholder="Your email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setState("idle");
                }}
                aria-invalid={state === "error"}
                disabled={state === "done"}
              />
            </label>
            <button type="submit" className="label shrink-0 rounded-full border border-bone/30 px-6 py-3.5 hover:border-ember hover:bg-ember hover:text-ink disabled:opacity-50" disabled={state === "done"}>
              {state === "done" ? "Subscribed ✓" : "Subscribe"}
            </button>
          </form>
          <p className="mt-3 min-h-5 text-xs text-bone/50" role="status">
            {state === "error" ? "Please enter a valid email." : state === "done" ? "Welcome aboard. Your first letter arrives next month." : ""}
          </p>
        </div>
        <nav className="grid grid-cols-2 gap-10 md:col-span-5 md:col-start-8" aria-label="Footer">
          <div>
            <p className="label text-bone/40">Explore</p>
            <ul className="mt-5 space-y-3">
              {[
                ["The journey", "#journey"],
                ["Destinations", "#destinations"],
                ["About", "#about"],
                ["Journal", "#journal"],
                ["Book a trip", "#book"],
              ].map(([l, h]) => (
                <li key={h}>
                  <a href={h} onClick={(e) => { e.preventDefault(); scrollToTarget(h); }} className="text-bone/80 hover:text-bone">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="label text-bone/40">Contact</p>
            <ul className="mt-5 space-y-3 text-bone/80">
              <li><a href="mailto:hello@nomad.travel" className="hover:text-bone">hello@nomad.travel</a></li>
              <li><a href="tel:+351210000000" className="hover:text-bone">+351 21 000 0000</a></li>
              <li className="text-bone/50">Rua das Flores 28, Lisbon</li>
            </ul>
          </div>
        </nav>
      </div>
      <p className="display mt-24 select-none text-center text-[27vw] leading-[0.75] text-bone/[0.06]" aria-hidden>
        NOMAD
      </p>
      <div className="mt-6 flex flex-col justify-between gap-3 border-t border-bone/10 pt-6 text-xs text-bone/40 md:flex-row">
        <p>© 2026 NOMAD Journeys. A concept experience.</p>
        <p>Photography via Unsplash.</p>
        <button onClick={() => scrollToTarget(0)} className="label text-left text-bone/60 hover:text-bone">Back to the mountains ↑</button>
      </div>
    </footer>
  );
}
