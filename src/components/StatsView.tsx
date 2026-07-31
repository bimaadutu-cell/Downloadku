/* ============================================================
   DownloadKu — Dashboard Statistik Realtime
   Developed by BimzOfficial
   ============================================================ */
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDownToLine,
  BarChart3,
  CalendarClock,
  Cpu,
  Gauge,
  Globe2,
  Music4,
  RefreshCw,
  Server,
  Signal,
  Trophy,
  Zap,
} from "lucide-react";
import { engineInfo, getTelemetry, probeInstance } from "../lib/engine";
import { getHistory, getStats, type Stats } from "../lib/store";
import { useToast } from "../lib/toast";
import { brandIcon } from "./Brands";

/* ---------------------------------------------------------- count up 120fps */

function useCountUp(target: number, duration = 900) {
  const [val, setVal] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now();
    const initial = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(initial + (target - initial) * eased);
      setVal(v);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

const Counter = ({ value }: { value: number }) => {
  const v = useCountUp(value);
  return <span className="tabular-nums">{v.toLocaleString("id-ID")}</span>;
};

/* ---------------------------------------------------------- */

interface Probe {
  url: string;
  ok: boolean;
  ms: number;
}

export default function StatsView() {
  const toast = useToast();
  const [stats, setStats] = useState<Stats>(() => getStats());
  const [probe, setProbe] = useState<Probe | null>(null);
  const [telemetryAt, setTelemetryAt] = useState(0);
  const [testing, setTesting] = useState(false);

  const refresh = () => setStats(getStats());

  useEffect(() => {
    const onStore = () => refresh();
    const onEngine = () => setTelemetryAt(Date.now());
    window.addEventListener("dk:store", onStore);
    window.addEventListener("dk:engine", onEngine);
    return () => {
      window.removeEventListener("dk:store", onStore);
      window.removeEventListener("dk:engine", onEngine);
    };
  }, []);

  const runProbe = async (notify = false) => {
    setTesting(true);
    const p = await probeInstance();
    setProbe(p);
    setTesting(false);
    if (notify)
      toast.push(
        p.ok ? "success" : "error",
        p.ok ? "Engine Merespons" : "Engine Tidak Merespons",
        `${new URL(p.url).hostname} — ${p.ms} ms`
      );
  };

  useEffect(() => {
    runProbe();
    const iv = setInterval(() => runProbe(), 20000);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const telemetry = getTelemetry();
  const info = engineInfo();
  const platforms = Object.entries(stats.platforms).sort((a, b) => b[1] - a[1]);
  const maxPlat = platforms[0]?.[1] ?? 1;
  const topPlatform = platforms[0]?.[0];

  // aktivitas 7 hari dari riwayat asli
  const history = getHistory();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return {
      key,
      label: d.toLocaleDateString("id-ID", { weekday: "short" }),
      count: history.filter((h) => new Date(h.date).toISOString().slice(0, 10) === key).length,
    };
  });
  const maxDay = Math.max(1, ...days.map((d) => d.count));

  const cards = [
    { icon: CalendarClock, label: "Unduhan Hari Ini", value: stats.todayCount, glow: true },
    { icon: ArrowDownToLine, label: "Total Unduhan", value: stats.total },
    { icon: Music4, label: "Konversi MP3", value: stats.converts },
    {
      icon: Trophy,
      label: "Platform Teratas",
      value: null as number | null,
      custom: topPlatform ? topPlatform.toUpperCase() : "—",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 chip rounded-full px-4 py-1.5 mb-5">
          <Activity size={11} className="text-zinc-300" />
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-zinc-400">
            Dashboard Realtime
          </span>
        </div>
        <h2 className="font-display font-bold text-4xl md:text-5xl text-gradient text-glow">Statistik</h2>
        <p className="text-sm text-zinc-400 mt-4">
          Data nyata dari aktivitas unduhan & status backend engine — diperbarui langsung.
        </p>
      </div>

      {/* counter cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="neon-card rounded-2xl p-5"
          >
            <div className="size-9 rounded-xl grid place-items-center border border-white/15 bg-white/[0.05] mb-4">
              <c.icon size={16} className="text-white" />
            </div>
            <p className="font-display font-bold text-[26px] md:text-3xl text-white leading-none">
              {c.value !== null ? <Counter value={c.value} /> : c.custom}
            </p>
            <p className="text-[10px] tracking-[0.18em] uppercase text-zinc-500 mt-2">{c.label}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-3 mt-3">
        {/* platform usage */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.55 }}
          className="neon-card rounded-2xl p-5 md:p-6"
        >
          <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 flex items-center gap-2 mb-5">
            <BarChart3 size={12} /> Distribusi Platform
          </p>
          {platforms.length === 0 ? (
            <div className="py-10 text-center">
              <Globe2 size={26} className="mx-auto text-zinc-700 mb-3" />
              <p className="text-xs text-zinc-500">
                Belum ada data — statistik terisi otomatis setelah unduhan pertama.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {platforms.slice(0, 7).map(([name, count]) => {
                const Icon = brandIcon(name);
                return (
                  <div key={name} className="flex items-center gap-3">
                    <div className="size-7 rounded-lg grid place-items-center border border-white/10 bg-white/[0.04] shrink-0">
                      <Icon size={12} className="text-zinc-300" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-[11px] mb-1.5">
                        <span className="text-zinc-300 font-medium capitalize">{name}</span>
                        <span className="font-mono text-zinc-500 tabular-nums">{count}×</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                        <motion.div
                          key={count}
                          initial={{ width: 0 }}
                          animate={{ width: `${(count / maxPlat) * 100}%` }}
                          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full bg-gradient-to-r from-zinc-500 to-white shadow-[0_0_10px_rgba(255,255,255,0.6)]"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* backend status */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.55 }}
          className="neon-card neon-line-top rounded-2xl p-5 md:p-6"
        >
          <div className="flex items-center justify-between mb-5">
            <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 flex items-center gap-2">
              <Server size={12} /> Status Backend Engine
            </p>
            <button
              onClick={() => runProbe(true)}
              disabled={testing}
              className="btn-ghost rounded-lg px-3 py-1.5 text-[10px] font-semibold text-white flex items-center gap-1.5"
            >
              <RefreshCw size={11} className={testing ? "animate-spin" : ""} /> Tes Koneksi
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between chip rounded-xl px-3.5 py-3">
              <span className="text-[11px] text-zinc-400 flex items-center gap-2">
                <Signal size={12} /> Status API
              </span>
              <span className="flex items-center gap-2 text-[11px] font-mono">
                <span className="relative flex size-2">
                  {probe?.ok && (
                    <span className="absolute inline-flex size-full rounded-full bg-white opacity-60 animate-ping" />
                  )}
                  <span
                    className={`relative inline-flex size-2 rounded-full ${
                      probe?.ok ? "bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" : "bg-zinc-600"
                    }`}
                  />
                </span>
                <span className={probe?.ok ? "text-white" : "text-zinc-500"}>
                  {probe === null ? "MEMERIKSA…" : probe.ok ? "ONLINE" : "OFFLINE"}
                </span>
              </span>
            </div>

            <div className="flex items-center justify-between chip rounded-xl px-3.5 py-3">
              <span className="text-[11px] text-zinc-400 flex items-center gap-2">
                <Gauge size={12} /> Latensi Server
              </span>
              <span className="text-[11px] font-mono text-white tabular-nums">
                {probe ? `${probe.ms} ms` : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between chip rounded-xl px-3.5 py-3">
              <span className="text-[11px] text-zinc-400 flex items-center gap-2">
                <Zap size={12} /> Respon Terakhir
              </span>
              <span className="text-[11px] font-mono text-white tabular-nums">
                {telemetryAt ? `${telemetry.ms} ms` : "—"}
              </span>
            </div>

            <div className="chip rounded-xl px-3.5 py-3">
              <span className="text-[11px] text-zinc-400 flex items-center gap-2">
                <Cpu size={12} /> Instance Aktif
              </span>
              <span className="block text-[11px] font-mono text-zinc-200 mt-1.5 truncate">
                {probe ? new URL(probe.url).hostname : "—"}
              </span>
            </div>

            <div className="flex items-center justify-between chip rounded-xl px-3.5 py-3">
              <span className="text-[11px] text-zinc-400 flex items-center gap-2">
                <Globe2 size={12} /> Node Terdeteksi
              </span>
              <span className="text-[11px] font-mono text-white tabular-nums">{info.poolSize} node</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* aktivitas mingguan */}
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.55 }}
        className="neon-card rounded-2xl p-5 md:p-6 mt-3"
      >
        <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 flex items-center gap-2 mb-6">
          <CalendarClock size={12} /> Aktivitas 7 Hari Terakhir
        </p>
        <div className="flex items-end justify-between gap-2 h-32">
          {days.map((d, i) => (
            <div key={d.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <span className="text-[9px] font-mono text-zinc-500 tabular-nums">{d.count || ""}</span>
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(4, (d.count / maxDay) * 100)}%` }}
                transition={{ delay: 0.45 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className={`w-full max-w-9 rounded-t-lg ${
                  d.count > 0
                    ? "bg-gradient-to-t from-zinc-600/60 to-white shadow-[0_0_16px_-2px_rgba(255,255,255,0.5)]"
                    : "bg-white/8"
                }`}
              />
              <span className="text-[9px] text-zinc-600 uppercase">{d.label}</span>
            </div>
          ))}
        </div>
      </motion.div>

      <p className="text-[11px] text-zinc-600 text-center mt-6">
        Seluruh statistik dihitung dari data lokal perangkat & telemetri engine secara realtime.
      </p>
    </div>
  );
}
