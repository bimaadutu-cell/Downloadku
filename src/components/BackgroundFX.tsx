/* ============================================================
   DownloadKu — Ambient Background FX
   Particle neon + garis digital + cahaya berjalan.
   Canvas ringan, adaptif, high-refresh friendly (120/144Hz).
   Developed by BimzOfficial
   ============================================================ */
import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  tw: number; // twinkle phase
}

export default function BackgroundFX() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true });
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let lastFrame = performance.now();
    let particles: Particle[] = [];
    const DPR = Math.min(window.devicePixelRatio || 1, 1.25);

    // glow sprite pra-render agar blur tidak dihitung tiap frame
    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 64;
    const sctx = sprite.getContext("2d")!;
    const grad = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,0.9)");
    grad.addColorStop(0.25, "rgba(255,255,255,0.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    sctx.fillStyle = grad;
    sctx.fillRect(0, 0, 64, 64);

    const build = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * DPR);
      canvas.height = Math.floor(h * DPR);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const count = Math.min(64, Math.max(22, Math.floor((w * h) / 33000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.18 - 0.05,
        r: 3 + Math.random() * 7,
        tw: Math.random() * Math.PI * 2,
      }));
    };

    const LINK = 110;
    const draw = (t: number) => {
      const dt = Math.min(2, Math.max(0.5, (t - lastFrame) / 16.67));
      lastFrame = t;
      ctx.clearRect(0, 0, w, h);

      // garis digital antar partikel
      ctx.lineWidth = 0.6;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const alpha = (1 - Math.sqrt(d2) / LINK) * 0.1;
            ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // partikel neon
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.tw += 0.015 * dt;
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;
        const alpha = 0.35 + Math.sin(p.tw + t * 0.0004) * 0.3;
        ctx.globalAlpha = Math.max(0.05, alpha);
        const s = p.r * 4;
        ctx.drawImage(sprite, p.x - s / 2, p.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    build();
    raf = requestAnimationFrame(draw);

    const onResize = () => build();
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    };
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden bg-[#050505]" aria-hidden>
      {/* mesh glow lembut */}
      <div className="absolute left-1/2 top-[-30%] -translate-x-1/2 size-[900px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.07),transparent_62%)]" />
      <div className="absolute right-[-15%] bottom-[-25%] size-[700px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.05),transparent_60%)]" />
      <div className="absolute left-[-20%] top-[30%] size-[500px] rounded-full bg-[radial-gradient(circle,rgba(148,163,184,0.06),transparent_60%)]" />

      {/* grid digital */}
      <div className="absolute inset-0 grid-overlay" />

      {/* garis cahaya berjalan */}
      <div className="absolute top-[8%] left-1/2 -translate-x-1/2 w-[130%] h-px overflow-visible opacity-60">
        <div className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse-glow" />
      </div>
      <div className="absolute inset-y-0 left-[12%] w-px bg-gradient-to-b from-transparent via-white/20 to-transparent animate-pulse-glow" style={{ animationDelay: "1.4s" }} />
      <div className="absolute inset-y-0 right-[8%] w-px bg-gradient-to-b from-transparent via-white/15 to-transparent animate-pulse-glow" style={{ animationDelay: "2.6s" }} />

      {/* beam miring */}
      <div className="absolute inset-x-[-20%] top-[22%] h-40 bg-gradient-to-r from-transparent via-white/[0.05] to-transparent animate-beam" />
      <div className="absolute inset-x-[-20%] top-[64%] h-40 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent animate-beam-late" />

      <canvas ref={canvasRef} className="absolute inset-0" />

      <div className="absolute inset-0 vignette" />
    </div>
  );
}
