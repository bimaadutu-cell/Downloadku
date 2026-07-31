/* ============================================================
   DownloadKu — Hero + Downloader Form + Platform Marquee
   Developed by BimzOfficial
   ============================================================ */
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine,
  Link2,
  ClipboardPaste,
  X,
  Search,
  Clock,
  Trash2,
  Zap,
  BadgeCheck,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { SUPPORTED_LIST, sanitizeUrl } from "../lib/engine";
import { addRecent, clearRecents, getRecents } from "../lib/store";
import { useToast } from "../lib/toast";
import ResultCard from "./ResultCard";
import { brandIcon } from "./Brands";
import type { Job } from "../App";

const FEATURES = [
  { icon: Zap, title: "Tanpa Watermark", desc: "Hasil mengikuti kualitas terbaik yang disediakan sumber." },
  { icon: BadgeCheck, title: "Kualitas Asli", desc: "Original quality tanpa kompresi ulang jika tidak diperlukan." },
  { icon: RefreshCw, title: "Convert MP3", desc: "Konversi file lokal & tautan langsung menjadi MP3." },
  { icon: ShieldCheck, title: "Privasi Lokal", desc: "Riwayat & favorit hanya tersimpan di perangkat Anda." },
];

interface Props {
  job: Job;
  engineOk: boolean;
  onProcess: (url: string) => void;
  onReset: () => void;
}

export default function DownloaderSection({ job, engineOk, onProcess, onReset }: Props) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [recents, setRecents] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  useEffect(() => {
    setRecents(getRecents());
    const h = () => setRecents(getRecents());
    window.addEventListener("dk:store", h);
    return () => window.removeEventListener("dk:store", h);
  }, []);

  const filtered = recents.filter((r) =>
    value.trim() ? r.toLowerCase().includes(value.toLowerCase()) : true
  );

  const submit = (raw: string) => {
    const clean = sanitizeUrl(raw);
    if (!clean.url) {
      toast.push("warning", "Tautan Tidak Valid", clean.error);
      return;
    }
    addRecent(clean.url);
    setFocused(false);
    onProcess(clean.url);
  };

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setValue(text);
        inputRef.current?.focus();
        toast.push("success", "Tautan Ditempel", "Tekan tombol Download untuk memproses.");
      } else {
        toast.push("warning", "Clipboard Kosong", "Salin tautan video terlebih dahulu.");
      }
    } catch {
      toast.push("warning", "Akses Clipboard Ditolak", "Tempel manual dengan menekan lama kolom input.");
      inputRef.current?.focus();
    }
  };

  const loading = job.phase === "loading";

  return (
    <section id="downloader" className="relative pt-32 md:pt-40 px-4 md:px-6">
      <div className="max-w-3xl mx-auto text-center">
        {/* eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          className="inline-flex items-center gap-2 chip rounded-full px-4 py-1.5 mb-6"
        >
          <span className={`size-1.5 rounded-full ${engineOk ? "bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" : "bg-zinc-500"} animate-blink`} />
          <span className="text-[10px] md:text-[11px] font-mono tracking-[0.3em] uppercase text-zinc-400">
            Realtime Engine — Tanpa Simulasi
          </span>
        </motion.div>

        {/* logo besar */}
        <motion.h1
          initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.18 }}
          className="font-display font-bold tracking-tight text-6xl md:text-8xl leading-none"
        >
          <span className="text-gradient text-glow">DownloadKu</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.34 }}
          className="mt-3 text-[11px] md:text-xs tracking-[0.42em] uppercase text-zinc-500"
        >
          Developed by <span className="text-zinc-200">BimzOfficial</span>
        </motion.p>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.42 }}
          className="mt-5 text-sm md:text-base text-zinc-400 max-w-xl mx-auto leading-relaxed"
        >
          Tempel tautan video dari 21+ platform — preview video asli langsung diputar dari
          sumber, dan file tersimpan nyata ke memori perangkat Anda secara realtime.
        </motion.p>
      </div>

      {/* ------------------------------------------------ form */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.5 }}
        className="max-w-3xl mx-auto mt-10 relative"
      >
        <div className="neon-card neon-line-top rounded-[26px] p-2.5 md:p-3">
          <label className="block text-[10px] tracking-[0.3em] uppercase text-zinc-500 px-4 pt-2 pb-1">
            Tempel Link Video Disini
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="input-neon relative flex-1 flex items-center gap-2 rounded-2xl bg-black/50 border border-white/12 transition-all duration-300">
              <Link2 size={17} className="ml-4 shrink-0 text-zinc-500" />
              <input
                ref={inputRef}
                type="url"
                value={value}
                disabled={loading}
                onChange={(e) => setValue(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 160)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submit(value);
                  if (e.key === "Escape") setFocused(false);
                }}
                placeholder="Masukkan URL Instagram, TikTok, YouTube, Telegram, Terabox, Snapchat, Pinterest, CapCut dan media sosial lainnya"
                className="w-full bg-transparent outline-none text-sm text-white placeholder:text-zinc-600 py-4 pr-2 disabled:opacity-50"
                spellCheck={false}
                autoComplete="off"
              />
              {value ? (
                <button
                  onClick={() => setValue("")}
                  className="shrink-0 mr-2 size-8 grid place-items-center rounded-xl text-zinc-500 hover:text-white hover:bg-white/5 transition-all"
                  aria-label="Bersihkan"
                >
                  <X size={15} />
                </button>
              ) : (
                <button
                  onClick={paste}
                  className="shrink-0 mr-2 size-8 grid place-items-center rounded-xl text-zinc-500 hover:text-white hover:bg-white/5 transition-all"
                  aria-label="Tempel dari clipboard"
                >
                  <ClipboardPaste size={15} />
                </button>
              )}
            </div>
            <button
              onClick={() => submit(value)}
              disabled={loading || !value.trim()}
              className="btn-primary rounded-2xl px-8 py-4 font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 sm:min-w-[170px]"
            >
              <span className="shine" />
              {loading ? (
                <>
                  <span className="size-4 rounded-full border-2 border-black/25 border-t-black animate-spin" />
                  Memproses
                </>
              ) : (
                <>
                  <ArrowDownToLine size={17} strokeWidth={2.4} />
                  Download
                </>
              )}
            </button>
          </div>
        </div>

        {/* suggestions / recent search */}
        <AnimatePresence>
          {focused && filtered.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="absolute z-30 inset-x-2 top-full mt-2 glass-deep rounded-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
                <p className="text-[9px] tracking-[0.3em] uppercase text-zinc-500 flex items-center gap-1.5">
                  <Clock size={10} /> Pencarian Terakhir
                </p>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    clearRecents();
                    toast.push("success", "Riwayat Pencarian Dihapus");
                  }}
                  className="text-zinc-600 hover:text-white transition-colors"
                  aria-label="Hapus pencarian"
                >
                  <Trash2 size={12} />
                </button>
              </div>
              {filtered.slice(0, 5).map((r) => (
                <button
                  key={r}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setValue(r);
                    submit(r);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/[0.05] transition-colors group"
                >
                  <Search size={13} className="text-zinc-600 group-hover:text-white transition-colors shrink-0" />
                  <span className="text-xs text-zinc-400 group-hover:text-white transition-colors truncate">
                    {r}
                  </span>
                </button>
              ))}
              <div className="h-2" />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ------------------------------------------------ platform marquee */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1, delay: 0.7 }}
        className="max-w-4xl mx-auto mt-8"
      >
        <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
          <div className="flex w-max animate-marquee gap-2.5 py-1">
            {[...SUPPORTED_LIST, ...SUPPORTED_LIST].map((p, i) => {
              const Icon = brandIcon(p.id);
              return (
                <div
                  key={`${p.id}-${i}`}
                  className="chip rounded-xl px-3.5 py-2 flex items-center gap-2 shrink-0"
                >
                  <Icon size={13} className={p.engine ? "text-zinc-300" : "text-zinc-600"} />
                  <span className={`text-[11px] font-medium whitespace-nowrap ${p.engine ? "text-zinc-300" : "text-zinc-600"}`}>
                    {p.name}
                  </span>
                  {!p.engine && (
                    <span className="text-[8px] font-mono text-zinc-600 border border-white/10 rounded px-1 py-px">
                      SOON
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>

      {/* ------------------------------------------------ hasil / status */}
      <div id="dk-result" className="max-w-4xl mx-auto mt-10 scroll-mt-28">
        <AnimatePresence mode="wait">
          {job.phase === "loading" && (
            <motion.div
              key="skeleton"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4 }}
              className="neon-card rounded-[26px] overflow-hidden relative"
            >
              <div className="absolute inset-x-0 h-24 animate-scan pointer-events-none">
                <div className="h-full bg-gradient-to-b from-transparent via-white/[0.06] to-transparent" />
              </div>
              <div className="p-5 md:p-7 grid md:grid-cols-[300px_1fr] gap-6">
                <div className="skeleton aspect-video rounded-2xl" />
                <div className="space-y-3.5 py-1">
                  <div className="skeleton h-6 rounded-lg w-4/5" />
                  <div className="skeleton h-4 rounded-lg w-2/5" />
                  <div className="grid grid-cols-3 gap-2.5 pt-2">
                    {[...Array(6)].map((_, i) => (
                      <div key={i} className="skeleton h-10 rounded-xl" />
                    ))}
                  </div>
                  <div className="skeleton h-11 rounded-xl w-full !mt-5" />
                </div>
              </div>
              <div className="px-5 md:px-7 pb-6 flex items-center justify-center gap-3 text-[11px] font-mono text-zinc-500 tracking-widest">
                <span className="size-3.5 rounded-full border-2 border-white/15 border-t-white animate-spin" />
                MEMPROSES URL — MENGAMBIL METADATA ASLI DARI ENGINE…
              </div>
            </motion.div>
          )}

          {job.phase === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              className="neon-card rounded-[26px] p-8 md:p-10 text-center"
            >
              <div className="mx-auto size-14 rounded-2xl grid place-items-center border border-white/15 bg-white/[0.04] mb-5">
                <AlertCircle size={24} className="text-zinc-300" />
              </div>
              <h3 className="font-display font-bold text-lg text-white">{job.errorTitle}</h3>
              <p className="text-sm text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">{job.errorDesc}</p>
              {job.errorCode && (
                <p className="mt-3 text-[10px] font-mono text-zinc-600">{job.errorCode}</p>
              )}
              <button
                onClick={onReset}
                className="btn-ghost rounded-xl px-6 py-3 mt-6 text-sm font-semibold text-white inline-flex items-center gap-2"
              >
                <RotateCcw size={15} /> Coba Lagi
              </button>
            </motion.div>
          )}

          {job.phase === "ready" && job.result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <ResultCard result={job.result} onReset={onReset} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ------------------------------------------------ fitur */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-4xl mx-auto mt-14 grid grid-cols-2 md:grid-cols-4 gap-3"
      >
        {FEATURES.map((f, i) => (
          <div
            key={f.title}
            className={`neon-card rounded-2xl p-4 md:p-5 ${i % 2 === 0 ? "animate-float" : "animate-float-late"}`}
            style={{ animationDelay: `${i * 0.5}s` }}
          >
            <div className="size-9 rounded-xl grid place-items-center border border-white/15 bg-white/[0.05] mb-3 shadow-[0_0_18px_-4px_rgba(255,255,255,0.4)]">
              <f.icon size={16} className="text-white" />
            </div>
            <p className="font-display font-semibold text-[13px] text-white">{f.title}</p>
            <p className="text-[11px] text-zinc-500 leading-relaxed mt-1.5">{f.desc}</p>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
