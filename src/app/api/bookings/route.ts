import { NextResponse } from "next/server";
import { estimate, validateBooking, type BookingInput } from "@/lib/booking";

export async function POST(req: Request) {
  let body: Partial<BookingInput>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  // Allow one day of timezone slack between the visitor and the server.
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const errors = validateBooking(body, 3, yesterday);
  if (Object.keys(errors).length) {
    return NextResponse.json({ errors }, { status: 422 });
  }
  const reference = `NMD-${Date.now().toString(36).slice(-4).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
  return NextResponse.json({ reference, total: estimate(body), receivedAt: new Date().toISOString() }, { status: 201 });
}
