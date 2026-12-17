"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { destinations, formatPrice } from "@/data/destinations";
import { estimate, nightsBetween, todayISO, validateBooking, type BookingErrors, type BookingInput } from "@/lib/booking";
import { gsap, scrollToTarget } from "@/lib/scroll";
import bg from "../../../public/img/booking.jpg";

const STEPS = ["Destination", "Dates & travellers", "Your details", "Review"] as const;

const EMPTY: BookingInput = {
  destination: "",
  start: "",
  end: "",
  adults: 2,
  children: 0,
  style: "small-group",
  name: "",
  email: "",
  phone: "",
  notes: "",
};

type Confirmation = { reference: string; total: number };

export default function Booking({ preselect }: { preselect: { id: string; nonce: number } | null }) {
  const root = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<BookingInput>(EMPTY);
  const [errors, setErrors] = useState<BookingErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");
  const [done, setDone] = useState<Confirmation | null>(null);
  // read the clock after mount, not during prerender
  const [today, setToday] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- clock must be read on the client
  useEffect(() => setToday(todayISO()), []);

  // A destination chosen elsewhere on the page jumps straight to step 2
  useEffect(() => {
    if (!preselect) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing an external selection
    setData((d) => ({ ...d, destination: preselect.id }));
    setDone(null);
    setStep(1);
    setErrors({});
  }, [preselect]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-book-bg]",
        { yPercent: -12, scale: 1.2 },
        { yPercent: 12, scale: 1.05, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } },
      );
      gsap.fromTo(
        "[data-book-title] .row",
        { yPercent: 105 },
        { yPercent: 0, stagger: 0.12, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: root.current, start: "top 60%" } },
      );
    }, root);
    return () => ctx.revert();
  }, []);

  const set = <K extends keyof BookingInput>(k: K, v: BookingInput[K]) => {
    setData((d) => ({ ...d, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const next = () => {
    const e = validateBooking(data, Math.min(step, 2) as 0 | 1 | 2, today || todayISO());
    setErrors(e);
    if (Object.keys(e).length) {
      root.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setStep((s) => Math.min(s + 1, 3));
  };

  const submit = async () => {
    const e = validateBooking(data, 3, today || todayISO());
    if (Object.keys(e).length) {
      setErrors(e);
      setStep(e.destination ? 0 : e.start || e.end || e.adults || e.children ? 1 : 2);
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.errors) setErrors(json.errors);
        throw new Error(json.error ?? "Validation failed");
      }
      setDone({ reference: json.reference, total: json.total });
      setStatus("idle");
      try {
        const saved = JSON.parse(localStorage.getItem("nomad:bookings") ?? "[]");
        localStorage.setItem("nomad:bookings", JSON.stringify([...saved, { ...data, ...json }]));
      } catch {
        /* storage unavailable — booking still confirmed */
      }
    } catch {
      setStatus("error");
    }
  };

  const reset = () => {
    setData(EMPTY);
    setStep(0);
    setDone(null);
    setErrors({});
  };

  const dest = destinations.find((d) => d.id === data.destination);
  const nights = nightsBetween(data.start, data.end);
  const total = estimate(data);

  return (
    <section id="book" ref={root} className="relative overflow-hidden py-28 md:py-40" aria-labelledby="book-title">
      <div data-book-bg className="absolute inset-0 will-change-transform">
        <Image src={bg} alt="" fill sizes="100vw" className="object-cover" placeholder="blur" />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-ink via-ink/75 to-ink" />

      <div className="relative mx-auto grid max-w-7xl gap-14 px-6 md:grid-cols-12 md:px-10">
        <div className="md:col-span-5">
          <p className="label text-ember">Chapter 07 — Book your journey</p>
          <h2 id="book-title" data-book-title className="display mt-6 text-7xl md:text-[7.5rem]">
            <span className="block overflow-hidden pb-2"><span className="row block">Your</span></span>
            <span className="block overflow-hidden pb-2"><span className="row block italic text-sand">journey</span></span>
            <span className="block overflow-hidden pb-2"><span className="row block">starts here.</span></span>
          </h2>
          <p className="mt-8 max-w-sm leading-relaxed text-bone/70">
            Tell us where and when. A NOMAD travel designer replies within 24 hours with a personal itinerary — no payment
            until you&apos;re certain.
          </p>

          {/* Live summary */}
          <div className="mt-12 hidden rounded-3xl border border-bone/10 bg-ink/40 p-6 backdrop-blur-xl md:block" aria-live="polite">
            <p className="label text-bone/40">Your journey</p>
            <p className="display mt-3 text-4xl">{dest ? dest.name : "—"}</p>
            <p className="mt-1 text-sm text-bone/60">{dest ? dest.country : "Choose a destination"}</p>
            <dl className="mt-6 grid grid-cols-3 gap-4 text-sm">
              <div>
                <dt className="label text-bone/40">Nights</dt>
                <dd className="mt-1">{nights > 0 ? nights : "—"}</dd>
              </div>
              <div>
                <dt className="label text-bone/40">Guests</dt>
                <dd className="mt-1">{data.adults + data.children}</dd>
              </div>
              <div>
                <dt className="label text-bone/40">Estimate</dt>
                <dd className="mt-1">{total ? formatPrice(total) : "—"}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="md:col-span-7">
          <div className="rounded-[2rem] border border-bone/10 bg-coal/70 p-6 backdrop-blur-2xl md:p-12">
            {done ? (
              <ConfirmationView data={data} done={done} onReset={reset} />
            ) : (
              <>
                <ol className="flex gap-2" aria-label="Booking steps">
                  {STEPS.map((s, i) => (
                    <li key={s} className="flex-1">
                      <button
                        type="button"
                        disabled={i > step}
                        onClick={() => i < step && setStep(i)}
                        className="w-full text-left disabled:cursor-default"
                        aria-current={i === step ? "step" : undefined}
                      >
                        <span className="block h-px w-full overflow-hidden bg-bone/15">
                          <span
                            className="block h-full bg-ember transition-transform duration-700 ease-[var(--ease-expo)]"
                            style={{ transform: `scaleX(${i <= step ? 1 : 0})`, transformOrigin: "left" }}
                          />
                        </span>
                        <span className={`label mt-3 hidden text-[0.6rem] sm:block ${i === step ? "text-bone" : "text-bone/40"}`}>
                          0{i + 1} {s}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
                <p className="label mt-6 text-bone/50 sm:hidden">
                  Step {step + 1} / 4 — {STEPS[step]}
                </p>

                <form
                  className="mt-10"
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (step < 3) next();
                    else submit();
                  }}
                >
                  <div key={step} className="animate-[fadeUp_0.7s_var(--ease-expo)_both]">
                    {step === 0 && (
                      <fieldset>
                        <legend className="display text-4xl md:text-5xl">Where to?</legend>
                        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
                          {destinations.map((d) => {
                            const sel = data.destination === d.id;
                            return (
                              <label
                                key={d.id}
                                className={`group relative block aspect-[4/5] cursor-pointer overflow-hidden rounded-2xl ring-1 transition-all duration-500 ${
                                  sel ? "ring-2 ring-ember" : "ring-bone/10 hover:ring-bone/40"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="destination"
                                  value={d.id}
                                  checked={sel}
                                  onChange={() => set("destination", d.id)}
                                  className="peer sr-only"
                                />
                                <Image
                                  src={d.image}
                                  alt=""
                                  fill
                                  sizes="200px"
                                  className={`object-cover transition-transform duration-700 ${sel ? "scale-105" : "group-hover:scale-105"}`}
                                />
                                <span className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                                <span className="absolute inset-x-3 bottom-3">
                                  <span className="label block text-[0.55rem] text-bone/70">{d.country}</span>
                                  <span className="mt-1 block font-serif text-xl leading-tight">{d.name}</span>
                                  <span className="mt-1 block text-xs text-bone/60">from {formatPrice(d.price)}</span>
                                </span>
                                <span
                                  className={`absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full border text-xs transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ember ${
                                    sel ? "border-ember bg-ember text-ink" : "border-bone/50"
                                  }`}
                                  aria-hidden
                                >
                                  {sel ? "✓" : ""}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <ErrorText msg={errors.destination} />
                      </fieldset>
                    )}

                    {step === 1 && (
                      <fieldset className="space-y-8">
                        <legend className="display text-4xl md:text-5xl">When, and who?</legend>
                        <div className="grid gap-8 sm:grid-cols-2">
                          <Field label="Departure" error={errors.start} id="start">
                            <input
                              id="start"
                              type="date"
                              className="field"
                              min={today || undefined}
                              value={data.start}
                              onChange={(e) => set("start", e.target.value)}
                              aria-invalid={!!errors.start}
                            />
                          </Field>
                          <Field label="Return" error={errors.end} id="end">
                            <input
                              id="end"
                              type="date"
                              className="field"
                              min={data.start || today || undefined}
                              value={data.end}
                              onChange={(e) => set("end", e.target.value)}
                              aria-invalid={!!errors.end}
                            />
                          </Field>
                        </div>
                        <div className="grid gap-8 sm:grid-cols-2">
                          <Stepper label="Adults" value={data.adults} min={1} max={12} onChange={(v) => set("adults", v)} error={errors.adults} />
                          <Stepper label="Children" value={data.children} min={0} max={8} onChange={(v) => set("children", v)} error={errors.children} />
                        </div>
                        <div>
                          <p className="label text-bone/50">Travel style</p>
                          <div className="mt-3 grid grid-cols-2 gap-3">
                            {(
                              [
                                ["small-group", "Small group", "Up to 8 guests, shared host"],
                                ["private", "Private", "Just you, your own guide (+18%)"],
                              ] as const
                            ).map(([v, t, s]) => (
                              <label
                                key={v}
                                className={`cursor-pointer rounded-2xl border p-4 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ember ${
                                  data.style === v ? "border-ember bg-ember/10" : "border-bone/15 hover:border-bone/40"
                                }`}
                              >
                                <input type="radio" name="style" className="sr-only" checked={data.style === v} onChange={() => set("style", v)} />
                                <span className="block font-serif text-2xl">{t}</span>
                                <span className="mt-1 block text-xs text-bone/60">{s}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      </fieldset>
                    )}

                    {step === 2 && (
                      <fieldset className="space-y-8">
                        <legend className="display text-4xl md:text-5xl">How do we reach you?</legend>
                        <Field label="Full name" error={errors.name} id="name">
                          <input
                            id="name"
                            className="field"
                            autoComplete="name"
                            placeholder="Amelia Earhart"
                            value={data.name}
                            onChange={(e) => set("name", e.target.value)}
                            aria-invalid={!!errors.name}
                          />
                        </Field>
                        <div className="grid gap-8 sm:grid-cols-2">
                          <Field label="Email" error={errors.email} id="email">
                            <input
                              id="email"
                              type="email"
                              className="field"
                              autoComplete="email"
                              placeholder="you@example.com"
                              value={data.email}
                              onChange={(e) => set("email", e.target.value)}
                              aria-invalid={!!errors.email}
                            />
                          </Field>
                          <Field label="Phone (optional)" error={errors.phone} id="phone">
                            <input
                              id="phone"
                              type="tel"
                              className="field"
                              autoComplete="tel"
                              placeholder="+44 20 7946 0000"
                              value={data.phone}
                              onChange={(e) => set("phone", e.target.value)}
                              aria-invalid={!!errors.phone}
                            />
                          </Field>
                        </div>
                        <Field label="Anything we should know?" error={errors.notes} id="notes">
                          <textarea
                            id="notes"
                            rows={3}
                            className="field resize-none"
                            placeholder="Anniversary, dietary needs, a dream you've had since childhood…"
                            value={data.notes}
                            onChange={(e) => set("notes", e.target.value)}
                            aria-invalid={!!errors.notes}
                          />
                        </Field>
                      </fieldset>
                    )}

                    {step === 3 && dest && (
                      <div>
                        <h3 className="display text-4xl md:text-5xl">Everything look right?</h3>
                        <div className="mt-8 flex gap-5 rounded-2xl border border-bone/10 p-4">
                          <div className="relative h-28 w-24 shrink-0 overflow-hidden rounded-xl">
                            <Image src={dest.image} alt="" fill sizes="96px" className="object-cover" />
                          </div>
                          <div>
                            <p className="label text-bone/50">{dest.country}</p>
                            <p className="font-serif text-3xl">{dest.name}</p>
                            <p className="mt-1 text-sm text-bone/60">
                              {fmtDate(data.start)} → {fmtDate(data.end)} · {nights} nights
                            </p>
                          </div>
                        </div>
                        <dl className="mt-6 divide-y divide-bone/10 text-sm">
                          {[
                            ["Travellers", `${data.adults} adult${data.adults > 1 ? "s" : ""}${data.children ? `, ${data.children} child${data.children > 1 ? "ren" : ""}` : ""}`],
                            ["Style", data.style === "private" ? "Private" : "Small group"],
                            ["Lead traveller", data.name],
                            ["Contact", [data.email, data.phone].filter(Boolean).join(" · ")],
                          ].map(([k, v]) => (
                            <div key={k} className="flex justify-between gap-6 py-3">
                              <dt className="text-bone/50">{k}</dt>
                              <dd className="text-right">{v}</dd>
                            </div>
                          ))}
                          <div className="flex items-baseline justify-between py-4">
                            <dt className="text-bone/50">Estimated total</dt>
                            <dd className="font-serif text-4xl text-sand">{formatPrice(total)}</dd>
                          </div>
                        </dl>
                        {status === "error" && (
                          <p className="mt-4 rounded-xl bg-[#f0806a]/10 p-4 text-sm text-[#f7a593]" role="alert">
                            We couldn&apos;t send your request. Check your details and try again.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="mt-12 flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setStep((s) => Math.max(0, s - 1))}
                      className={`label px-2 py-3 text-bone/60 transition-opacity hover:text-bone ${step === 0 ? "pointer-events-none opacity-0" : ""}`}
                      tabIndex={step === 0 ? -1 : 0}
                    >
                      ← Back
                    </button>
                    <button
                      type="submit"
                      disabled={status === "sending"}
                      className="label group relative overflow-hidden rounded-full bg-bone px-8 py-4 text-ink transition-colors duration-500 hover:bg-ember disabled:opacity-60"
                    >
                      {step < 3 ? "Continue →" : status === "sending" ? "Sending…" : "Confirm request"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ConfirmationView({ data, done, onReset }: { data: BookingInput; done: Confirmation; onReset: () => void }) {
  const dest = destinations.find((d) => d.id === data.destination)!;
  const ics = () => {
    const d = (s: string) => s.replaceAll("-", "");
    const body = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//NOMAD//Journeys//EN",
      "BEGIN:VEVENT",
      `UID:${done.reference}@nomad`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART;VALUE=DATE:${d(data.start)}`,
      `DTEND;VALUE=DATE:${d(data.end)}`,
      `SUMMARY:NOMAD — ${dest.name}, ${dest.country}`,
      `DESCRIPTION:Booking request ${done.reference}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([body], { type: "text/calendar" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `nomad-${done.reference}.ics` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="animate-[fadeUp_0.9s_var(--ease-expo)_both] text-center" role="status">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-ember">
        <svg viewBox="0 0 24 24" className="h-8 w-8 text-ember" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" className="[stroke-dasharray:24] [stroke-dashoffset:24] animate-[draw_1s_0.3s_var(--ease-expo)_forwards]" />
        </svg>
      </div>
      <p className="label mt-8 text-ember">Request received</p>
      <h3 className="display mt-4 text-5xl md:text-6xl">
        Pack lightly, <em className="text-sand">{data.name.split(" ")[0]}</em>.
      </h3>
      <p className="mx-auto mt-6 max-w-md leading-relaxed text-bone/70">
        Your travel designer is shaping {dest.name}, {dest.country} around you. Expect a personal itinerary at{" "}
        <span className="text-bone">{data.email}</span> within 24 hours.
      </p>
      <dl className="mx-auto mt-10 grid max-w-md grid-cols-2 gap-6 rounded-2xl border border-bone/10 p-6 text-left">
        <div>
          <dt className="label text-bone/40">Reference</dt>
          <dd className="mt-2 font-mono text-lg">{done.reference}</dd>
        </div>
        <div>
          <dt className="label text-bone/40">Estimate</dt>
          <dd className="mt-2 font-serif text-2xl">{formatPrice(done.total)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="label text-bone/40">Dates</dt>
          <dd className="mt-2">
            {fmtDate(data.start)} → {fmtDate(data.end)}
          </dd>
        </div>
      </dl>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button onClick={ics} className="label rounded-full border border-bone/30 px-6 py-3.5 hover:border-bone">
          Add to calendar
        </button>
        <button onClick={onReset} className="label rounded-full bg-bone px-6 py-3.5 text-ink hover:bg-ember">
          Plan another journey
        </button>
        <button onClick={() => scrollToTarget("#journal")} className="label px-6 py-3.5 text-bone/60 hover:text-bone">
          Read the journal
        </button>
      </div>
    </div>
  );
}

function Field({ label, error, id, children }: { label: string; error?: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label text-bone/50">
        {label}
      </label>
      {children}
      <ErrorText msg={error} id={`${id}-err`} />
    </div>
  );
}

function ErrorText({ msg, id }: { msg?: string; id?: string }) {
  return (
    <p id={id} className={`mt-2 min-h-5 text-xs text-[#f7a593] transition-opacity ${msg ? "opacity-100" : "opacity-0"}`} role={msg ? "alert" : undefined}>
      {msg}
    </p>
  );
}

function Stepper({
  label,
  value,
  min,
  max,
  onChange,
  error,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  error?: string;
}) {
  return (
    <div>
      <p className="label text-bone/50" id={`${label}-l`}>
        {label}
      </p>
      <div className="mt-2 flex items-center justify-between border-b border-bone/20 py-2" role="group" aria-labelledby={`${label}-l`}>
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-bone/20 text-lg hover:border-bone disabled:opacity-30"
          aria-label={`Fewer ${label.toLowerCase()}`}
        >
          −
        </button>
        <span className="font-serif text-4xl tabular-nums" aria-live="polite">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-bone/20 text-lg hover:border-bone disabled:opacity-30"
          aria-label={`More ${label.toLowerCase()}`}
        >
          +
        </button>
      </div>
      <ErrorText msg={error} />
    </div>
  );
}

function fmtDate(s: string) {
  if (!s) return "—";
  return new Date(`${s}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
