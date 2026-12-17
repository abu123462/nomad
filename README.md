# NOMAD — immersive cinematic travel experience

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · GSAP + ScrollTrigger · Lenis · Three.js / React Three Fiber.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## How it's put together

- `src/components/journey/Journey.tsx` — desktop journey. One sticky stage and one GSAP master timeline, scrubbed over ~11 screens of scroll.
  - **Chapters 01–02 are real WebGL** (`WorldCanvas.tsx` + `shaders.ts`): ridged-noise procedural mountains, a sunset sky dome, sprite clouds, a wave/fresnel ocean shader, and an underwater seabed with caustics, light shafts and floating particles. One camera follows a Catmull-Rom path driven by scroll progress.
  - **Chapters 03–05 are photographic** with real CSS 3D and masks: a tilted aerial plane that clouds fly past (Maldives), a knocked-out KYOTO wordmark you fly through, a torii-gate doorway push-in, and a horizon-opening reveal of the Sahara with procedural SVG dune parallax and dust.
- `MobileJourney.tsx` — the touch/small-screen version: sticky chapters that open from framed cards, with light parallax. Also used for `prefers-reduced-motion`, where it shows no scroll animation.
- No WebGL → a photographic fallback driven by the same timeline.
- `src/components/sections/*` — Destinations (six different layouts, season filter, detail panel), About, Journal (article reader), Booking (4-step form, shared validation, `.ics` export) and Footer (newsletter).
- `src/app/api/bookings/route.ts` — checks booking requests on the server and returns a reference. It doesn't store anything yet; connect a database or email service to make it persist.

Photography: Unsplash. It's stored locally in `public/img` and served through `next/image`.
