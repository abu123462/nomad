import { destinations } from "@/data/destinations";

export type BookingInput = {
  destination: string;
  start: string;
  end: string;
  adults: number;
  children: number;
  style: "private" | "small-group";
  name: string;
  email: string;
  phone?: string;
  notes?: string;
};

export type BookingErrors = Partial<Record<keyof BookingInput, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

export function nightsBetween(start: string, end: string) {
  if (!start || !end) return 0;
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
}

/** Shared validation, used by the form (per step) and by the API route (all fields). */
export function validateBooking(b: Partial<BookingInput>, step: 0 | 1 | 2 | 3 = 3, today = todayISO()): BookingErrors {
  const e: BookingErrors = {};
  if (step >= 0 && !destinations.some((d) => d.id === b.destination)) e.destination = "Choose where you'd like to go.";
  if (step >= 1) {
    if (!b.start) e.start = "Pick a departure date.";
    else if (b.start < today) e.start = "Departure can't be in the past.";
    if (!b.end) e.end = "Pick a return date.";
    else if (b.start && nightsBetween(b.start, b.end) < 2) e.end = "Journeys are at least 2 nights.";
    else if (b.start && nightsBetween(b.start, b.end) > 60) e.end = "For journeys over 60 nights, talk to us directly.";
    const adults = Number(b.adults);
    if (!Number.isInteger(adults) || adults < 1 || adults > 12) e.adults = "Between 1 and 12 adults.";
    const kids = Number(b.children ?? 0);
    if (!Number.isInteger(kids) || kids < 0 || kids > 8) e.children = "Up to 8 children.";
  }
  if (step >= 2) {
    if (!b.name || b.name.trim().length < 2) e.name = "Tell us your full name.";
    if (!b.email || !EMAIL.test(b.email.trim())) e.email = "Enter a valid email address.";
    if (b.phone && !/^[+()\d\s-]{6,20}$/.test(b.phone)) e.phone = "That phone number looks off.";
    if (b.notes && b.notes.length > 800) e.notes = "Keep notes under 800 characters.";
  }
  return e;
}

export function estimate(b: Partial<BookingInput>) {
  const d = destinations.find((x) => x.id === b.destination);
  if (!d) return 0;
  const nights = Math.max(nightsBetween(b.start ?? "", b.end ?? ""), d.nights);
  const perPerson = Math.round((d.price / d.nights) * nights);
  const adults = Number(b.adults) || 0;
  const kids = Number(b.children) || 0;
  const base = perPerson * adults + Math.round(perPerson * 0.6) * kids;
  return b.style === "private" ? Math.round(base * 1.18) : base;
}
