/* ============================================================
   DownloadKu — Riwayat & Favorit (Library Views)
   Data 100% lokal. Developed by BimzOfficial
   ============================================================ */
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine,
  BadgeCheck,
  CheckCircle2,
  Copy,
  FileMusic,
  Film,
  Heart,
  History as HistoryIcon,
  ImageIcon,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatBytes } from "../lib/engine";
import {
  clearHistory,
  formatDate,
  getFavorites,
  getHistory,
  isFavorite,
  removeFavorite,
  removeHistory,
  timeAgo,
  toggleFavorite,
  type FavEntry,
  type HistoryEntry,
} from "../lib/store";
import { useToast } from "../lib/toast";
import { brandIcon } from "./Brands";

function useLibrary() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [favs, setFavs] = useState<FavEntry[]>([]);
  useEffect(() => {
    const load = () => {
      setHistory(getHistory());
      setFavs(getFavorites());
    };
    load();
    window.addEventListener("dk:store", load);
    return () => window.removeEventListener("dk:store", load);
  }, []);
  return { history, favs };
}

const KindIcon = ({ kind }: { kind: HistoryEntry["kind"] }) =>
  kind === "audio" || kind === "convert" ? (
    <FileMusic size={13} className="text-zinc-300" />
  ) : kind === "image" ? (
    <ImageIcon size={13} className="text-zinc-300" />
  ) : (
    <Film size={13} className="text-zinc-300" />
  );

/* ============================================================ Riwayat */

export function HistoryView({ onReprocess }: { onReprocess: (url: string) => void }) {
  const toast = useToast();
  const { history } = useLibrary();
  const [q, setQ] = useState("");

  const filtered = useMemo(
    () =>
      history.filter(
        (h) =>
          !q.trim() ||
          h.title.toLowerCase().includes(q.toLowerCase()) ||
          h.platform.toLowerCase().includes(q.toLowerCase())
      ),
    [history, q]
  );

  const totalBytes = history.reduce((s, h) => s + (h.size || 0), 0);

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.push("success", "Tautan Disalin");
    } catch {
      toast.push("error", "Gagal Menyalin");
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 chip rounded-full px-4 py-1.5 mb-5">
          <HistoryIcon size={11} className="text-zinc-300" />
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-zinc-400">
            Penyimpanan Lokal
          </span>
        </div>
        <h2 className="font-display font-bold text-4xl md:text-5xl text-gradient text-glow">Riwayat</h2>
        <p className="text-sm text-zinc-400 mt-4">
          {history.length} unduhan tercatat • total {formatBytes(totalBytes)} tersimpan
        </p>
      </div>

      {/* search */}
      <div className="input-neon flex items-center gap-3 rounded-2xl bg-black/50 border border-white/12 px-4 mb-5 transition-all">
        <Search size={16} className="text-zinc-500 shrink-0" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Pencarian cepat — judul atau platform…"
          className="w-full bg-transparent outline-none text-sm text-white placeholder:text-zinc-600 py-3.5"
          spellCheck={false}
        />
        {history.length > 0 && (
          <button
            onClick={() => {
              clearHistory();
              toast.push("warning", "Riwayat Dikosongkan");
            }}
            className="shrink-0 text-[10px] font-mono tracking-wider text-zinc-500 hover:text-white transition-colors flex items-center gap-1.5"
          >
            <Trash2 size={11} /> HAPUS SEMUA
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <EmptyState
          icon={<HistoryIcon size={26} className="text-zinc-600" />}
          title="Belum Ada Riwayat"
          desc="File yang berhasil Anda unduh akan tercatat di sini otomatis."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Search size={26} className="text-zinc-600" />}
          title="Tidak Ditemukan"
          desc={`Tidak ada hasil untuk "${q}".`}
        />
      ) : (
        <div className="space-y-2.5">
          <AnimatePresence initial={false}>
            {filtered.map((h, i) => (
              <motion.div
                key={h.id}
                layout
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -40, filter: "blur(4px)" }}
                transition={{ duration: 0.35, delay: Math.min(i * 0.03, 0.3), ease: [0.22, 1, 0.36, 1] }}
                className="neon-card rounded-2xl p-3.5 flex items-center gap-3.5 group"
              >
                <div className="relative size-14 md:size-16 rounded-xl overflow-hidden border border-white/10 bg-black/50 shrink-0">
                  {h.thumb ? (
                    <img src={h.thumb} alt="" loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full grid place-items-center">
                      <KindIcon kind={h.kind} />
                    </div>
                  )}
                  <div className="absolute bottom-0.5 right-0.5 size-4 rounded-full bg-black/70 grid place-items-center">
                    <KindIcon kind={h.kind} />
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-white truncate">{h.title}</p>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-[10px] text-zinc-500">
                    <span className="flex items-center gap-1 text-zinc-400">
                      <CheckCircle2 size={9} className="text-white" /> Berhasil
                    </span>
                    <span className="capitalize">{h.platform}</span>
                    <span className="font-mono">{h.quality}</span>
                    <span className="font-mono">{formatBytes(h.size)}</span>
                    <span title={formatDate(h.date)}>{timeAgo(h.date)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300">
                  {!h.url.startsWith("local://") && (
                    <>
                      <button
                        onClick={() => onReprocess(h.url)}
                        className="size-8 grid place-items-center rounded-lg border border-white/12 text-zinc-400 hover:text-white hover:border-white/45 transition-all"
                        title="Unduh lagi"
                      >
                        <ArrowDownToLine size={13} />
                      </button>
                      <button
                        onClick={() => copy(h.url)}
                        className="size-8 grid place-items-center rounded-lg border border-white/12 text-zinc-400 hover:text-white hover:border-white/45 transition-all"
                        title="Salin tautan"
                      >
                        <Copy size={13} />
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      removeHistory(h.id);
                      toast.push("warning", "Entri Dihapus");
                    }}
                    className="size-8 grid place-items-center rounded-lg border border-white/12 text-zinc-500 hover:text-white hover:border-white/45 transition-all"
                    title="Hapus"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* ============================================================ Favorit */

export function FavoritesView({ onReprocess }: { onReprocess: (url: string) => void }) {
  const toast = useToast();
  const { favs } = useLibrary();

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <div className="inline-flex items-center gap-2 chip rounded-full px-4 py-1.5 mb-5">
          <Sparkles size={11} className="text-zinc-300" />
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-zinc-400">
            Koleksi Pribadi
          </span>
        </div>
        <h2 className="font-display font-bold text-4xl md:text-5xl text-gradient text-glow">Favorit</h2>
        <p className="text-sm text-zinc-400 mt-4">{favs.length} media tersimpan sebagai favorit</p>
      </div>

      {favs.length === 0 ? (
        <EmptyState
          icon={<Heart size={26} className="text-zinc-600" />}
          title="Belum Ada Favorit"
          desc="Tekan ikon hati pada hasil unduhan untuk menyimpannya di sini."
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          <AnimatePresence initial={false}>
            {favs.map((f, i) => {
              const Icon = brandIcon(f.platform.toLowerCase());
              return (
                <motion.div
                  key={f.id}
                  layout
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.35, delay: Math.min(i * 0.04, 0.3), ease: [0.22, 1, 0.36, 1] }}
                  className="neon-card rounded-2xl p-4 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="size-14 rounded-xl overflow-hidden border border-white/10 bg-black/50 shrink-0 grid place-items-center">
                      {f.thumb ? (
                        <img src={f.thumb} alt="" loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        <Icon size={18} className="text-zinc-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-white leading-snug line-clamp-2">{f.title}</p>
                      <p className="text-[10px] text-zinc-500 mt-1 flex items-center gap-2">
                        <span className="capitalize text-zinc-400">{f.platform}</span>•<span>{timeAgo(f.date)}</span>
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        const stillFav = isFavorite(f.url);
                        if (stillFav) toggleFavorite({ title: f.title, platform: f.platform, url: f.url, thumb: f.thumb });
                        removeFavorite(f.id);
                        toast.push("warning", "Dihapus dari Favorit");
                      }}
                      className="size-8 grid place-items-center rounded-lg border border-white/15 bg-white/[0.05] shrink-0 hover:border-white/50 transition-all"
                      title="Hapus favorit"
                    >
                      <Heart size={13} className="text-white fill-white" />
                    </button>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => onReprocess(f.url)}
                      className="btn-primary rounded-xl flex-1 py-2.5 text-[11px] font-display font-bold flex items-center justify-center gap-1.5"
                    >
                      <span className="shine" />
                      <ArrowDownToLine size={13} /> Unduh Lagi
                    </button>
                  </div>
                  <p className="mt-2.5 text-[9px] text-zinc-600 flex items-center gap-1">
                    <BadgeCheck size={9} /> Diproses ulang via engine realtime saat diunduh
                  </p>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* ============================================================ empty */

function EmptyState({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="neon-card rounded-3xl py-16 px-8 text-center"
    >
      <div className="size-16 mx-auto rounded-2xl grid place-items-center border border-white/10 bg-white/[0.03] mb-5 animate-breathe">
        {icon}
      </div>
      <p className="font-display font-semibold text-white">{title}</p>
      <p className="text-xs text-zinc-500 mt-2 max-w-xs mx-auto leading-relaxed">{desc}</p>
    </motion.div>
  );
}
