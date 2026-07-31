/* ============================================================
   DownloadKu — Header + Mobile Tab Bar
   Developed by BimzOfficial
   ============================================================ */
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownToLine,
  Home,
  RefreshCw,
  History,
  Heart,
  BarChart3,
  Download,
  Activity,
  Palette,
} from "lucide-react";
import type { View } from "../App";

interface Props {
  view: View;
  onNavigate: (v: View) => void;
  engineOk: boolean;
  onInstall?: (() => void) | null;
  onBrandSecret?: () => void;
}

const NAV: Array<{ id: View; label: string; icon: typeof Home }> = [
  { id: "home", label: "Beranda", icon: Home },
  { id: "convert", label: "Convert", icon: RefreshCw },
  { id: "tools", label: "Tools", icon: Palette },
  { id: "history", label: "Riwayat", icon: History },
  { id: "favorites", label: "Favorit", icon: Heart },
  { id: "stats", label: "Statistik", icon: BarChart3 },
];

export const Logo = ({ size = 34 }: { size?: number }) => (
  <div
    className="relative grid place-items-center rounded-full border border-white/25 bg-white/[0.05] shadow-[0_0_28px_-4px_rgba(255,255,255,0.5)]"
    style={{ width: size, height: size }}
  >
    <ArrowDownToLine size={size * 0.5} strokeWidth={2} className="text-white" />
  </div>
);

export default function Header({ view, onNavigate, engineOk, onInstall, onBrandSecret }: Props) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* -------- desktop / tablet header -------- */}
      <motion.header
        initial={{ y: -70, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        className={`fixed top-0 inset-x-0 z-[120] transition-all duration-500 ${
          scrolled ? "glass-deep" : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => onNavigate("home")}
            className="flex items-center gap-2.5 group"
            aria-label="DownloadKu Beranda"
          >
            <Logo />
            <div className="text-left leading-none">
              <p
                onClick={(e) => {
                  e.stopPropagation();
                  onBrandSecret?.();
                  onNavigate("home");
                }}
                className="font-display font-bold text-white text-[15px] tracking-tight group-hover:text-glow transition-shadow"
              >
                DownloadKu
              </p>
              <p className="text-[9px] text-zinc-500 tracking-[0.22em] uppercase mt-1">v1.0.0</p>
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = view === n.id;
              return (
                <button
                  key={n.id}
                  onClick={() => onNavigate(n.id)}
                  className={`relative px-4 py-2 rounded-xl text-[13px] font-medium transition-colors duration-300 ${
                    active ? "text-white" : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-xl border border-white/20 bg-white/[0.06] shadow-[0_0_22px_-4px_rgba(255,255,255,0.35)]"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative">{n.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-2 chip rounded-full px-3 py-1.5">
              <span className="relative flex size-2">
                <span
                  className={`absolute inline-flex size-full rounded-full ${
                    engineOk ? "bg-white" : "bg-zinc-600"
                  } opacity-60 animate-ping`}
                />
                <span
                  className={`relative inline-flex size-2 rounded-full ${
                    engineOk ? "bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" : "bg-zinc-600"
                  }`}
                />
              </span>
              <span className="text-[10px] font-mono text-zinc-400 tracking-wider">
                {engineOk ? "ENGINE ONLINE" : "ENGINE IDLE"}
              </span>
            </div>
            {onInstall && (
              <button
                onClick={onInstall}
                className="btn-ghost rounded-xl px-3.5 py-2 text-xs font-semibold text-white flex items-center gap-1.5"
              >
                <Download size={13} /> <span className="hidden sm:inline">Install App</span>
              </button>
            )}
          </div>
        </div>
      </motion.header>

      {/* -------- mobile bottom tab bar -------- */}
      <motion.nav
        initial={{ y: 90, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className="md:hidden fixed bottom-0 inset-x-0 z-[120] glass-deep border-t border-white/10 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-6 h-16">
          {NAV.map((n) => {
            const active = view === n.id;
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => onNavigate(n.id)}
                className="relative flex flex-col items-center justify-center gap-1"
              >
                {active && (
                  <motion.span
                    layoutId="tab-glow"
                    className="absolute -top-px left-1/2 -translate-x-1/2 w-10 h-[2px] bg-white shadow-[0_0_14px_rgba(255,255,255,0.9)] rounded-full"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                <Icon
                  size={17}
                  strokeWidth={active ? 2.2 : 1.7}
                  className={active ? "text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.6)]" : "text-zinc-500"}
                />
                <span
                  className={`text-[8px] font-medium tracking-wide ${
                    active ? "text-white" : "text-zinc-600"
                  }`}
                >
                  {n.label}
                </span>
              </button>
            );
          })}
        </div>
      </motion.nav>

      {/* engine ticker mobile */}
      <div className="md:hidden fixed top-16 inset-x-0 z-[110] flex justify-center pointer-events-none">
        <div className="chip rounded-full px-3 py-1 flex items-center gap-1.5 backdrop-blur-md bg-black/40">
          <Activity size={10} className={engineOk ? "text-white" : "text-zinc-600"} />
          <span className="text-[9px] font-mono text-zinc-400 tracking-widest">
            {engineOk ? "REALTIME ENGINE" : "ENGINE STANDBY"}
          </span>
        </div>
      </div>
    </>
  );
}
