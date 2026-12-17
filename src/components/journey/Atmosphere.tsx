"use client";

import { useEffect, useMemo, useRef } from "react";

/** Procedural dune ridgeline as an SVG path (sum of sines, deterministic). */
export function dunePath(seed: number, base: number, amp: number, width = 2400, height = 600) {
  const pts: string[] = [`M0 ${height}`];
  for (let x = 0; x <= width; x += 24) {
    const y =
      base +
      Math.sin(x * 0.0021 + seed) * amp +
      Math.sin(x * 0.0057 + seed * 2.3) * amp * 0.38 +
      Math.sin(x * 0.013 + seed * 0.7) * amp * 0.08;
    pts.push(`L${x} ${y.toFixed(1)}`);
  }
  pts.push(`L${width} ${height} Z`);
  return pts.join(" ");
}

export function Dunes({ className, fill, seed, base, amp }: { className?: string; fill: string; seed: number; base: number; amp: number }) {
  const d = useMemo(() => dunePath(seed, base, amp), [seed, base, amp]);
  return (
    <svg className={className} viewBox="0 0 2400 600" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`dg${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={fill} stopOpacity="0.92" />
          <stop offset="1" stopColor="#0b0b0a" />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#dg${seed})`} />
    </svg>
  );
}

/** Lightweight 2D particle field (dust, lantern bokeh). Pauses when inactive. */
export function Particles({
  active,
  color,
  count = 90,
  wind = 0.4,
  rise = -0.05,
  maxSize = 2.2,
  glow = false,
  className = "",
}: {
  active: boolean;
  color: string;
  count?: number;
  wind?: number;
  rise?: number;
  maxSize?: number;
  glow?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const startRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const ps = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      s: 0.4 + Math.random() * maxSize,
      v: 0.3 + Math.random(),
      o: 0.2 + Math.random() * 0.6,
      ph: Math.random() * Math.PI * 2,
    }));
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      // Stop scheduling frames while the scene is off-screen; `active` restarts the loop.
      if (!activeRef.current) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(loop);
      const dt = last ? Math.min((now - last) / 16.67, 3) : 1;
      last = now;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      if (glow) ctx.shadowColor = color;
      for (const p of ps) {
        p.x += (wind * p.v + Math.sin(now * 0.0006 + p.ph) * 0.15) * dt;
        p.y += (rise * p.v + Math.cos(now * 0.0005 + p.ph) * 0.08) * dt;
        if (p.x > w + 10) p.x = -10;
        if (p.x < -10) p.x = w + 10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
        ctx.globalAlpha = p.o * (0.6 + 0.4 * Math.sin(now * 0.002 + p.ph));
        if (glow) ctx.shadowBlur = p.s * 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    startRef.current = () => {
      if (!raf) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    };
    if (activeRef.current) startRef.current();
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      startRef.current = () => {};
      ro.disconnect();
    };
  }, [color, count, wind, rise, maxSize, glow]);

  useEffect(() => {
    activeRef.current = active;
    if (active) startRef.current();
  }, [active]);

  return <canvas ref={ref} className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} aria-hidden />;
}

/** Soft volumetric-looking puff built from layered radial gradients. */
export function CloudPuff({ className = "", style, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      aria-hidden
      className={`pointer-events-none absolute rounded-full ${className}`}
      style={{
        background:
          "radial-gradient(closest-side at 35% 55%, rgba(255,255,255,0.85), rgba(255,255,255,0) 70%), radial-gradient(closest-side at 62% 45%, rgba(255,255,255,0.7), rgba(255,255,255,0) 72%), radial-gradient(closest-side at 50% 60%, rgba(240,248,250,0.6), rgba(255,255,255,0) 80%)",
        filter: "blur(6px)",
        ...style,
      }}
    />
  );
}
