/* ============================================================
   DownloadKu — Footer
   Developed by BimzOfficial
   ============================================================ */
import { ArrowDownToLine, Mail, ShieldCheck, Info, Heart } from "lucide-react";
import type { View, InfoKind } from "../App";

interface Props {
  onNavigate: (v: View) => void;
  onInfo: (k: InfoKind) => void;
}

export default function Footer({ onNavigate, onInfo }: Props) {
  const menu: Array<{ label: string; action: () => void }> = [
    { label: "Home", action: () => onNavigate("home") },
    { label: "Downloader", action: () => onNavigate("home") },
    { label: "Convert MP3", action: () => onNavigate("convert") },
    { label: "Tools Generator", action: () => onNavigate("tools") },
    { label: "Riwayat", action: () => onNavigate("history") },
    { label: "Statistik", action: () => onNavigate("stats") },
    { label: "Tentang", action: () => onInfo("about") },
    { label: "Kebijakan Privasi", action: () => onInfo("privacy") },
    { label: "Kontak", action: () => onInfo("contact") },
  ];

  return (
    <footer className="relative mt-28 mb-20 md:mb-0">
      <div className="hairline max-w-6xl mx-auto" />
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-14">
        <div className="grid md:grid-cols-[1.4fr_1fr_1fr] gap-10">
          {/* brand */}
          <div>
            <div className="flex items-center gap-3">
              <div className="size-11 grid place-items-center rounded-2xl border border-white/20 bg-white/[0.05] shadow-[0_0_30px_-6px_rgba(255,255,255,0.5)]">
                <ArrowDownToLine size={19} className="text-white" />
              </div>
              <div>
                <p className="font-display font-bold text-lg text-white leading-none">DownloadKu</p>
                <p className="text-[10px] text-zinc-500 mt-1 tracking-[0.24em] uppercase">
                  Universal Media Downloader
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-500 leading-relaxed mt-5 max-w-sm">
              Unduh video dan audio tanpa watermark dari 21+ platform dengan engine realtime.
              Metadata asli, kualitas asli, tanpa simulasi. Cepat, aman, dan berjalan di semua
              perangkat sebagai PWA.
            </p>
            <div className="flex items-center gap-2 mt-5 text-[10px] text-zinc-500">
              <ShieldCheck size={12} className="text-zinc-400" />
              Data riwayat & favorit tersimpan lokal di perangkat Anda.
            </div>
          </div>

          {/* menu */}
          <div>
            <p className="text-[10px] tracking-[0.35em] uppercase text-zinc-500 mb-4 flex items-center gap-2">
              <Info size={11} /> Menu
            </p>
            <ul className="grid grid-cols-2 md:grid-cols-1 gap-2">
              {menu.map((m) => (
                <li key={m.label}>
                  <button
                    onClick={m.action}
                    className="text-[13px] text-zinc-400 hover:text-white hover:translate-x-1 transition-all duration-300 inline-block"
                  >
                    {m.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* credits */}
          <div>
            <p className="text-[10px] tracking-[0.35em] uppercase text-zinc-500 mb-4 flex items-center gap-2">
              <Mail size={11} /> Kredit
            </p>
            <div className="space-y-2 text-xs text-zinc-400">
              <p>
                Developer & Founder —{" "}
                <span className="text-white font-semibold">BimzOfficial</span>
              </p>
              <p>
                UI/UX & System Architecture —{" "}
                <span className="text-white font-semibold">BimzOfficial</span>
              </p>
              <p className="text-zinc-600 leading-relaxed pt-2">
                Unauthorized copying, modification, redistribution, or claiming this project as
                your own without permission is prohibited.
              </p>
            </div>
          </div>
        </div>

        <div className="hairline mt-12" />
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6">
          <p className="text-[11px] text-zinc-500">
            <span className="text-zinc-300 font-display font-semibold">DownloadKu</span> — Developed
            by <span className="text-white font-semibold">BimzOfficial</span>
          </p>
          <p className="text-[11px] text-zinc-600 flex items-center gap-1.5">
            Hak cipta © 2026 — dibuat dengan
            <Heart size={11} className="text-white fill-white" />
            untuk pengalaman mengunduh terbaik
          </p>
        </div>
      </div>
    </footer>
  );
}
