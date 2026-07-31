/* ============================================================
   DownloadKu — Official Credits Intro
   Satu kotak, tombol X = jangan tampilkan lagi.
   Developed by BimzOfficial
   ============================================================ */
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownToLine, ShieldCheck, X } from "lucide-react";

const CREDITS: Array<[string, string]> = [
  ["Project Name", "DownloadKu"],
  ["Version", "Version 1.0.0"],
  ["Developer & Founder", "BimzOfficial"],
  ["Project Director", "BimzOfficial"],
  ["Lead Developer", "BimzOfficial"],
  ["Frontend Development", "BimzOfficial"],
  ["Backend Development", "BimzOfficial"],
  ["UI/UX Design", "BimzOfficial"],
  ["System Architecture", "BimzOfficial"],
  ["API Integration", "BimzOfficial"],
  ["Performance Optimization", "BimzOfficial"],
  ["Security & Maintenance", "BimzOfficial"],
  ["Quality Assurance", "BimzOfficial"],
];

const DURATION = 12000;

export default function IntroCredits({ onDone }: { onDone: (hideForever: boolean) => void }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / DURATION);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else onDone(false);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <motion.div
      className="fixed inset-0 z-[300] bg-[#050505]/96 backdrop-blur-xl grid place-items-center px-4 py-8 overflow-y-auto no-scrollbar"
      exit={{ opacity: 0, filter: "blur(14px)", scale: 1.03 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="fixed inset-0 grid-overlay pointer-events-none opacity-80" />
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-[620px] rounded-full bg-white/[0.05] blur-[120px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.96, filter: "blur(10px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative neon-card neon-line-top rounded-[30px] w-full max-w-2xl p-6 md:p-8 shadow-[0_0_80px_-18px_rgba(255,255,255,0.5)]"
      >
        <button
          onClick={() => onDone(true)}
          className="absolute top-4 right-4 size-10 grid place-items-center rounded-2xl border border-white/15 bg-white/[0.05] text-zinc-400 hover:text-white hover:border-white/45 transition-all"
          aria-label="Tutup dan jangan tampilkan lagi"
          title="Tutup dan jangan tampilkan lagi"
        >
          <X size={16} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="relative mb-5">
            <div className="absolute -inset-5 rounded-full border border-white/10 animate-rotate-slow" style={{ borderTopColor: "rgba(255,255,255,0.7)" }} />
            <div className="size-16 rounded-full grid place-items-center border border-white/25 bg-white/[0.05] shadow-[0_0_46px_-6px_rgba(255,255,255,0.55)]">
              <ArrowDownToLine size={25} strokeWidth={1.9} className="text-white" />
            </div>
          </div>

          <p className="text-[10px] tracking-[0.46em] uppercase text-zinc-500 mb-3">Official Credits</p>
          <h1 className="font-display text-5xl md:text-6xl font-bold text-gradient text-glow">DownloadKu</h1>
          <p className="mt-3 text-xs md:text-sm text-zinc-400 max-w-lg leading-relaxed">
            Universal Media Downloader premium, cepat, realtime, aman, dan siap PWA.
            Dikembangkan penuh oleh BimzOfficial.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2.5 mt-8">
          {CREDITS.map(([role, name], i) => (
            <motion.div
              key={role}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.035, duration: 0.35 }}
              className="flex items-baseline justify-between gap-3 border-b border-white/[0.06] pb-2"
            >
              <span className="text-[11px] text-zinc-500">{role}</span>
              <span className="text-xs font-display font-semibold text-white">{name}</span>
            </motion.div>
          ))}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 mt-6">
          <p className="text-xs text-zinc-400 leading-relaxed flex gap-2">
            <ShieldCheck size={14} className="shrink-0 mt-0.5 text-zinc-300" />
            DownloadKu dikembangkan dengan mengutamakan kualitas, keamanan, performa,
            kompatibilitas platform, dan pengalaman pengguna terbaik.
          </p>
        </div>

        <div className="flex items-center gap-3 mt-5">
          <div className="h-px bg-white/10 rounded overflow-hidden flex-1">
            <div className="h-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]" style={{ width: `${progress * 100}%` }} />
          </div>
          <span className="text-[10px] font-mono text-zinc-500 tabular-nums">{Math.round(progress * 100)}%</span>
        </div>

        <button
          onClick={() => onDone(false)}
          className="btn-primary rounded-2xl w-full py-3.5 mt-5 text-sm font-display font-bold"
        >
          <span className="shine" />
          Masuk ke DownloadKu
        </button>

        <p className="text-[10px] text-zinc-600 text-center mt-3">
          Tekan X untuk menutup dan jangan tampilkan lagi.
        </p>
      </motion.div>
    </motion.div>
  );
}