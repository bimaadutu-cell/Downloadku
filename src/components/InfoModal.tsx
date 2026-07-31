/* ============================================================
   DownloadKu — Info Modal (Tentang / Privasi / Kontak)
   Developed by BimzOfficial
   ============================================================ */
import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine,
  BadgeCheck,
  Copy,
  Database,
  Heart,
  Info,
  Lock,
  Mail,
  Scale,
  ShieldCheck,
  X,
} from "lucide-react";
import type { InfoKind } from "../App";
import { useToast } from "../lib/toast";

interface Props {
  kind: InfoKind | null;
  onClose: () => void;
}

const TITLES: Record<InfoKind, { title: string; sub: string }> = {
  about: { title: "Tentang DownloadKu", sub: "Official Statement" },
  privacy: { title: "Kebijakan Privasi", sub: "Transparan & aman" },
  contact: { title: "Kontak", sub: "Hubungi developer" },
};

export default function InfoModal({ kind, onClose }: Props) {
  const toast = useToast();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {kind && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-md grid place-items-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 34, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-deep rounded-3xl w-full max-w-lg max-h-[80svh] overflow-y-auto no-scrollbar relative"
          >
            <div className="sticky top-0 glass-deep z-10 flex items-center justify-between px-6 py-4 border-b border-white/8">
              <div>
                <p className="text-[9px] tracking-[0.3em] uppercase text-zinc-500">{TITLES[kind].sub}</p>
                <h3 className="font-display font-bold text-white">{TITLES[kind].title}</h3>
              </div>
              <button
                onClick={onClose}
                className="size-9 grid place-items-center rounded-xl border border-white/12 text-zinc-400 hover:text-white hover:border-white/40 transition-all"
                aria-label="Tutup"
              >
                <X size={15} />
              </button>
            </div>

            <div className="px-6 py-6 text-sm text-zinc-400 leading-relaxed space-y-4">
              {kind === "about" && (
                <>
                  <div className="flex items-center gap-3 pb-2">
                    <div className="size-11 grid place-items-center rounded-2xl border border-white/20 bg-white/[0.05] shrink-0">
                      <ArrowDownToLine size={18} className="text-white" />
                    </div>
                    <div>
                      <p className="font-display font-bold text-white">DownloadKu v1.0.0</p>
                      <p className="text-[10px] text-zinc-500 tracking-wider uppercase">
                        Universal Media Downloader
                      </p>
                    </div>
                  </div>
                  <p>
                    DownloadKu merupakan platform Universal Media Downloader yang dirancang untuk
                    memberikan pengalaman mengunduh media yang cepat, modern, aman, dan mudah
                    digunakan — dengan fokus pada performa tinggi, tampilan premium, serta
                    pengalaman pengguna terbaik di berbagai perangkat.
                  </p>
                  <p>
                    Setiap URL diproses langsung oleh downloader engine secara realtime — metadata,
                    thumbnail, dan file unduhan berasal dari sumber asli tanpa data simulasi.
                  </p>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-1.5 text-xs">
                    <p className="text-zinc-300 font-semibold flex items-center gap-2">
                      <BadgeCheck size={13} /> Official Statement
                    </p>
                    <p>
                      DownloadKu dikembangkan dengan mengutamakan kualitas, keamanan, performa, dan
                      kemudahan penggunaan. Setiap pembaruan difokuskan pada peningkatan pengalaman
                      pengguna, stabilitas sistem, dan kompatibilitas platform.
                    </p>
                  </div>
                  <p className="text-xs text-zinc-500 flex items-center gap-1.5">
                    Developed with <Heart size={11} className="text-white fill-white" /> by
                    <span className="text-white font-semibold">BimzOfficial</span> — © 2026 All Rights Reserved.
                  </p>
                </>
              )}

              {kind === "privacy" && (
                <>
                  {[
                    {
                      icon: Database,
                      t: "Penyimpanan Lokal",
                      d: "Riwayat unduhan, favorit, statistik, dan pencarian tersimpan 100% di browser perangkat Anda (localStorage). Tidak ada database akun atau pelacakan pengguna.",
                    },
                    {
                      icon: Lock,
                      t: "Pemrosesan URL",
                      d: "URL yang Anda tempel dikirim hanya ke downloader engine untuk mengambil metadata dan file. DownloadKu tidak menyimpan, membagikan, atau mengaitkan URL dengan identitas Anda.",
                    },
                    {
                      icon: ShieldCheck,
                      t: "Konversi MP3",
                      d: "Fitur convert berjalan sepenuhnya di perangkat Anda menggunakan WebAssembly — file media tidak pernah diunggah ke server manapun.",
                    },
                    {
                      icon: Scale,
                      t: "Tanggung Jawab Pengguna",
                      d: "Hormati ketentuan layanan dan hak cipta masing-masing platform. Gunakan unduhan untuk kepentingan pribadi yang sah. Jika platform membatasi konten, hasil mengikuti kemampuan resmi sumber.",
                    },
                  ].map((x) => (
                    <div key={x.t} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                      <p className="text-zinc-200 font-semibold text-xs flex items-center gap-2 mb-1.5">
                        <x.icon size={13} /> {x.t}
                      </p>
                      <p className="text-xs text-zinc-500 leading-relaxed">{x.d}</p>
                    </div>
                  ))}
                </>
              )}

              {kind === "contact" && (
                <>
                  <p>
                    DownloadKu dikembangkan dan dikelola secara penuh oleh satu developer. Untuk
                    pertanyaan, laporan bug, atau permintaan fitur, hubungi:
                  </p>
                  <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 text-center">
                    <div className="size-12 mx-auto grid place-items-center rounded-full border border-white/20 bg-white/[0.05] mb-3">
                      <Mail size={18} className="text-white" />
                    </div>
                    <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500">
                      Developer & Founder
                    </p>
                    <p className="font-display font-bold text-xl text-white mt-1 text-glow">
                      BimzOfficial
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-1">
                      Project Director • Lead Developer • UI/UX • System Architecture
                    </p>
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText("BimzOfficial");
                          toast.push("success", "ID Developer Disalin", "BimzOfficial");
                        } catch {
                          toast.push("error", "Gagal menyalin");
                        }
                      }}
                      className="btn-ghost rounded-xl px-5 py-2.5 mt-4 text-xs font-semibold text-white inline-flex items-center gap-2"
                    >
                      <Copy size={13} /> Salin ID Developer
                    </button>
                  </div>
                  <p className="text-xs text-zinc-600 text-center flex items-center justify-center gap-1.5">
                    <Info size={11} /> Respon pembaruan & dukungan dikelola langsung oleh BimzOfficial.
                  </p>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
