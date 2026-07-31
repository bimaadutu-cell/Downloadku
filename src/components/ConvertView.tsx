/* ============================================================
   DownloadKu — Convert Video to MP3 (Real Engine)
   Upload → Analisa → Konversi → Download dengan progress nyata
   via ffmpeg.wasm. Developed by BimzOfficial
   ============================================================ */
import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AudioLines,
  CheckCircle2,
  FileAudio,
  FileUp,
  FolderOpen,
  Gauge,
  HardDrive,
  Loader2,
  Music4,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Timer,
  UploadCloud,
  XCircle,
} from "lucide-react";
import {
  convertToMp3,
  ensureFFmpeg,
  probeMediaDuration,
  saveBlob,
  validateMediaFile,
  type ConvertStage,
} from "../lib/ffmpeg";
import { formatBytes } from "../lib/engine";
import { addHistory, recordDownload } from "../lib/store";
import { useToast } from "../lib/toast";

const BITRATES = ["64", "128", "192", "256", "320"];
const MAX_GB = 2;

const STAGE_META: Record<Exclude<ConvertStage, "idle" | "error">, string> = {
  upload: "Mengunggah File",
  analyze: "Menganalisa Media",
  convert: "Mengkonversi ke MP3",
  done: "Selesai",
};

const STAGE_ORDER: Array<Exclude<ConvertStage, "idle" | "error">> = ["upload", "analyze", "convert", "done"];

export default function ConvertView() {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [bitrate, setBitrate] = useState("128");
  const [stage, setStage] = useState<ConvertStage>("idle");
  const [ratio, setRatio] = useState(0);
  const [result, setResult] = useState<{ blob: Blob; filename: string; size: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const busy = stage === "upload" || stage === "analyze" || stage === "convert";
  const stageIdx = STAGE_ORDER.indexOf(stage as never);

  const pickFile = useCallback(
    async (f: File | null | undefined) => {
      if (!f) return;
      const check = validateMediaFile(f);
      if (!check.ok) {
        toast.push("error", "File Ditolak", check.error);
        return;
      }
      setFile(f);
      setResult(null);
      setError(null);
      setStage("idle");
      setRatio(0);
      const probe = await probeMediaDuration(f);
      setDuration(probe.duration);
      void ensureFFmpeg().catch(() => {
        /* engine akan dicoba lagi saat konversi */
      });
      if (probe.duration === null)
        toast.push("warning", "Durasi Tidak Terbaca", "File tetap dapat dikonversi — metadata tidak lengkap.");
    },
    [toast]
  );

  const start = async () => {
    if (!file || busy) return;
    setError(null);
    setResult(null);
    let loadToast: number | null = null;
    try {
      loadToast = toast.loading("Menyiapkan Engine Konversi", "ffmpeg.wasm dimuat pertama kali (≈30 MB)…");
      const res = await convertToMp3(file, bitrate, (s, r) => {
        if (s !== "idle") {
          if (loadToast !== null) {
            toast.resolve(loadToast, "success", "Engine Siap", "Konversi berjalan di perangkat Anda.");
            loadToast = null;
          }
          setStage(s);
          setRatio(r);
        }
      });
      setResult(res);
      setStage("done");
      setRatio(1);
      addHistory({
        title: res.filename,
        platform: "Converter Lokal",
        quality: `${bitrate} kbps`,
        size: res.size,
        url: `local://${res.filename}`,
        kind: "convert",
      });
      recordDownload("converter", "convert");
      toast.push("success", "Konversi Selesai", `${res.filename} — ${formatBytes(res.size)}`);
      saveBlob(res.blob, res.filename);
    } catch (e) {
      if (loadToast !== null) toast.dismiss(loadToast);
      const msg = e instanceof Error ? e.message : "Konversi gagal.";
      setError(msg);
      setStage("error");
      toast.push("error", "Konversi Gagal", msg);
    }
  };

  const reset = () => {
    setFile(null);
    setDuration(null);
    setStage("idle");
    setRatio(0);
    setResult(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
    if (galleryInputRef.current) galleryInputRef.current.value = "";
  };

  const pct = Math.round(ratio * 100);
  const C = 2 * Math.PI * 54;

  return (
    <div className="max-w-3xl mx-auto">
      {/* heading */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 chip rounded-full px-4 py-1.5 mb-5">
          <RefreshCw size={11} className="text-zinc-300" />
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-zinc-400">
            Real Converter — WebAssembly
          </span>
        </div>
        <h2 className="font-display font-bold text-4xl md:text-5xl text-gradient text-glow">
          Convert Video to MP3
        </h2>
        <p className="text-sm text-zinc-400 mt-4 max-w-lg mx-auto leading-relaxed">
          Konversi 100% berjalan nyata di perangkat Anda — tanpa antrian server, tanpa unggahan ke
          cloud, progres dihitung dari proses sesungguhnya.
        </p>
        <div className="flex items-center justify-center gap-4 mt-4 text-[10px] font-mono text-zinc-500">
          <span className="flex items-center gap-1.5"><HardDrive size={10} /> MAKS {MAX_GB} GB</span>
          <span className="flex items-center gap-1.5"><ShieldCheck size={10} /> 100% PRIVAT</span>
          <span className="flex items-center gap-1.5"><Gauge size={10} /> TANPA ANTRIAN</span>
        </div>
      </div>

      {/* dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pickFile(e.dataTransfer.files?.[0]);
        }}
        className={`relative neon-card rounded-[26px] p-8 md:p-10 text-center transition-all duration-500 overflow-hidden ${
          drag ? "border-white/60 shadow-[0_0_60px_-10px_rgba(255,255,255,0.45)] scale-[1.01]" : ""
        }`}
      >
        <div className="absolute inset-x-0 top-0 hairline" />
        <input
          ref={galleryInputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
        <input
          ref={inputRef}
          type="file"
          accept="video/*,audio/*,.mkv,.flv,.ts,.m4a,.aac,.ogg,.opus,.flac"
          className="hidden"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />

        {!file ? (
          <>
            <motion.div
              animate={drag ? { scale: 1.12, rotate: 4 } : { scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
              className="size-16 mx-auto rounded-2xl grid place-items-center border border-white/20 bg-white/[0.05] shadow-[0_0_36px_-6px_rgba(255,255,255,0.5)] mb-5"
            >
              <UploadCloud size={26} className="text-white" />
            </motion.div>
            <p className="font-display font-semibold text-white">Tarik & letakkan file di sini</p>
            <p className="text-xs text-zinc-500 mt-1.5">
              Video atau audio — MP4, MKV, WEBM, MOV, MP3, WAV, FLAC…
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-7">
              <button
                onClick={() => galleryInputRef.current?.click()}
                className="btn-primary rounded-xl px-6 py-3 text-sm font-display font-bold flex items-center gap-2"
              >
                <span className="shine" />
                <FolderOpen size={16} /> Pilih dari Galeri
              </button>
              <button
                onClick={() => inputRef.current?.click()}
                className="btn-ghost rounded-xl px-6 py-3 text-sm font-semibold text-white flex items-center gap-2"
              >
                <FileUp size={15} /> File Manager
              </button>
            </div>
          </>
        ) : (
          <div className="text-left">
            {/* file chip */}
            <div className="flex items-center gap-4">
              <div className="size-12 rounded-xl grid place-items-center border border-white/15 bg-white/[0.05] shrink-0">
                <FileAudio size={20} className="text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-white truncate">{file.name}</p>
                <p className="text-[11px] text-zinc-500 mt-0.5 flex items-center gap-2.5">
                  <span>{formatBytes(file.size)}</span>
                  {duration !== null && (
                    <span className="flex items-center gap-1">
                      <Timer size={9} /> {Math.floor(duration / 60)}:{String(Math.floor(duration % 60)).padStart(2, "0")}
                    </span>
                  )}
                </p>
              </div>
              {!busy && (
                <button
                  onClick={reset}
                  className="size-9 grid place-items-center rounded-xl border border-white/12 text-zinc-400 hover:text-white hover:border-white/40 transition-all"
                  aria-label="Ganti file"
                >
                  <RotateCcw size={14} />
                </button>
              )}
            </div>

            {/* bitrate */}
            <div className="mt-6">
              <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 mb-2.5">
                Kualitas MP3
              </p>
              <div className="grid grid-cols-5 gap-2">
                {BITRATES.map((b) => (
                  <button
                    key={b}
                    disabled={busy}
                    onClick={() => setBitrate(b)}
                    className={`rounded-xl py-2.5 text-xs font-display font-bold transition-all duration-300 border ${
                      bitrate === b
                        ? "bg-white text-black border-white shadow-[0_0_24px_-4px_rgba(255,255,255,0.6)]"
                        : "border-white/12 text-zinc-400 hover:border-white/40 hover:text-white bg-white/[0.03]"
                    }`}
                  >
                    {b}
                    <span className="block text-[8px] font-mono font-normal opacity-60">kbps</span>
                  </button>
                ))}
              </div>
            </div>

            {/* progress lingkaran */}
            <AnimatePresence>
              {(busy || stage === "done" || stage === "error") && (
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mt-8 flex flex-col items-center"
                >
                  <div className="relative size-36">
                    <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                      <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
                      <circle
                        cx="60"
                        cy="60"
                        r="54"
                        fill="none"
                        stroke="#fff"
                        strokeWidth="5"
                        strokeLinecap="round"
                        strokeDasharray={C}
                        strokeDashoffset={C - C * (stage === "done" ? 1 : ratio)}
                        style={{
                          transition: "stroke-dashoffset 0.25s ease-out",
                          filter: "drop-shadow(0 0 8px rgba(255,255,255,0.8))",
                        }}
                      />
                    </svg>
                    <div className="absolute inset-0 grid place-items-center">
                      {stage === "error" ? (
                        <XCircle size={30} className="text-zinc-300" />
                      ) : stage === "done" ? (
                        <CheckCircle2 size={30} className="text-white" />
                      ) : (
                        <div className="text-center">
                          <p className="font-display font-bold text-2xl text-white tabular-nums">{pct}%</p>
                          <p className="text-[8px] font-mono tracking-[0.25em] uppercase text-zinc-500 mt-0.5">
                            realtime
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* stages */}
                  <div className="grid grid-cols-4 gap-2 mt-6 w-full max-w-md">
                    {STAGE_ORDER.map((s, i) => {
                      const done = stage === "done" || stageIdx > i;
                      const active = stage === s && busy;
                      return (
                        <div
                          key={s}
                          className={`rounded-xl border px-2 py-2.5 text-center transition-all duration-400 ${
                            active
                              ? "border-white/50 bg-white/[0.07] shadow-[0_0_18px_-4px_rgba(255,255,255,0.45)]"
                              : done
                              ? "border-white/25 bg-white/[0.04]"
                              : "border-white/8"
                          }`}
                        >
                          {done ? (
                            <CheckCircle2 size={13} className="mx-auto text-white" />
                          ) : active ? (
                            <Loader2 size={13} className="mx-auto text-white animate-spin" />
                          ) : (
                            <span className="block mx-auto size-3 rounded-full border border-zinc-600" />
                          )}
                          <p className={`text-[9px] mt-1.5 font-medium ${active || done ? "text-white" : "text-zinc-600"}`}>
                            {STAGE_META[s]}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {error && <p className="text-xs text-zinc-400 mt-4 text-center max-w-sm">{error}</p>}
                </motion.div>
              )}
            </AnimatePresence>

            {/* result */}
            {result && stage === "done" && (
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 rounded-2xl border border-white/20 bg-white/[0.05] p-4 flex items-center gap-4"
              >
                <div className="size-11 rounded-xl grid place-items-center bg-white text-black shrink-0 shadow-[0_0_24px_rgba(255,255,255,0.5)]">
                  <Music4 size={18} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white truncate">{result.filename}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-2">
                    <AudioLines size={10} /> MP3 • {bitrate} kbps • {formatBytes(result.size)}
                  </p>
                </div>
                <button
                  onClick={() => saveBlob(result.blob, result.filename)}
                  className="btn-primary rounded-xl px-5 py-2.5 text-xs font-display font-bold shrink-0"
                >
                  Download MP3
                </button>
              </motion.div>
            )}

            {/* action */}
            <div className="flex gap-3 mt-7">
              <button
                onClick={start}
                disabled={busy || stage === "done"}
                className="btn-primary rounded-xl flex-1 py-3.5 font-display font-bold text-sm flex items-center justify-center gap-2"
              >
                <span className="shine" />
                {busy ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Sedang Memproses…
                  </>
                ) : stage === "done" ? (
                  <>Konversi Selesai</>
                ) : (
                  <>
                    <RefreshCw size={16} /> Mulai Konversi
                  </>
                )}
              </button>
              {(stage === "done" || stage === "error") && (
                <button
                  onClick={reset}
                  className="btn-ghost rounded-xl px-5 py-3.5 text-sm font-semibold text-white"
                >
                  File Baru
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] text-zinc-600 text-center mt-6 leading-relaxed max-w-md mx-auto">
        Engine ffmpeg berjalan sebagai WebAssembly di browser — file tidak pernah meninggalkan
        perangkat Anda. File besar membutuhkan waktu lebih lama pada perangkat low-end.
      </p>
    </div>
  );
}
