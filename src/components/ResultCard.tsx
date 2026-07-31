/* ============================================================
   DownloadKu — Result Card (V2 Real Engine)
   • Preview video ASLI diputar langsung dari link (streaming)
   • Durasi & resolusi dibaca dari file media yang sebenarnya
   • Unduhan tersimpan langsung ke memori perangkat realtime
     (File System Access API, fallback streaming→blob)
   • Kecepatan & ETA nyata. Developed by BimzOfficial
   ============================================================ */
import { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownToLine,
  AudioLines,
  BadgeCheck,
  Calendar,
  Clapperboard,
  Cpu,
  Film,
  Gauge,
  HardDriveDownload,
  Heart,
  ImageIcon,
  LayoutGrid,
  Loader2,
  MonitorPlay,
  PlayCircle,
  Timer,
  User,
  X,
  Zap,
} from "lucide-react";
import {
  AUDIO_QUALITIES,
  VIDEO_QUALITIES,
  downloadToDevice,
  EngineError,
  formatBytes,
  formatDuration,
  formatEta,
  formatSpeed,
  friendlyError,
  requestQuality,
  startBrowserDownload,
  type AudioQuality,
  type ProcessedResult,
  type Quality,
} from "../lib/engine";
import { addHistory, isFavorite, recordDownload, toggleFavorite } from "../lib/store";
import { useToast } from "../lib/toast";
import { brandIcon } from "./Brands";

interface DlState {
  key: string;
  phase: "request" | "transfer";
  pct: number;
  received: number;
  total: number;
  bps: number;
  eta: number | null;
}

interface RealMeta {
  duration: number;
  width: number;
  height: number;
}

interface Props {
  result: ProcessedResult;
  onReset: () => void;
}

const fadeUp = (i: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay: 0.08 + i * 0.06, ease: [0.22, 1, 0.36, 1] as const },
});

function probeRemoteMedia(url: string): Promise<RealMeta | null> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    let done = false;
    const finish = (meta: RealMeta | null) => {
      if (done) return;
      done = true;
      video.removeAttribute("src");
      video.load();
      resolve(meta);
    };
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;
    video.onloadedmetadata = () =>
      finish({
        duration: isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
      });
    video.onerror = () => finish(null);
    video.src = url;
    setTimeout(() => finish(null), 7000);
  });
}

type MediaKind = "video" | "audio" | "image" | "mixed" | "unknown";
type MediaTab = "video" | "audio" | "photo";

function inferKind(text?: string, fallback: MediaKind = "unknown"): MediaKind {
  const value = (text || "").toLowerCase();
  if (/\.(mp4|webm|mkv|mov|m4v|avi|3gp|ts)(\?|#|$)/.test(value)) return "video";
  if (/\.(mp3|m4a|aac|wav|ogg|opus|flac)(\?|#|$)/.test(value)) return "audio";
  if (/\.(jpg|jpeg|png|webp|gif|avif)(\?|#|$)/.test(value)) return "image";
  return fallback;
}

function normalizePickerType(type?: string): MediaKind {
  const t = (type || "").toLowerCase();
  if (t.includes("video")) return "video";
  if (t.includes("audio")) return "audio";
  if (t.includes("photo") || t.includes("image")) return "image";
  return "unknown";
}

function inferUrlIntent(url: string, platformId: string): MediaKind {
  const byExt = inferKind(url);
  if (byExt !== "unknown") return byExt;
  let path = "";
  try {
    path = new URL(url).pathname.toLowerCase();
  } catch {
    path = url.toLowerCase();
  }
  if (platformId === "ytmusic" || platformId === "soundcloud") return "audio";
  if (platformId === "youtube" || platformId === "tiktok" || platformId === "snapchat" || platformId === "vimeo" || platformId === "dailymotion" || platformId === "bilibili" || platformId === "snackvideo") return "video";
  if (platformId === "facebook" || platformId === "twitter" || platformId === "threads" || platformId === "reddit") return "video";
  if (platformId === "instagram" && /\/(reel|tv|stories)\//.test(path)) return "video";
  return "unknown";
}

function inferEngineKind(engine: ProcessedResult["engine"], platformId: string, sourceUrl: string): MediaKind {
  const intent = inferUrlIntent(sourceUrl, platformId);
  if (intent === "audio") return "audio";
  if (intent === "video") return "video";
  if (engine.status === "picker") {
    const kinds = new Set((engine.picker ?? []).map((x) => normalizePickerType(x.type)));
    if (engine.audio) kinds.add("audio");
    if (kinds.has("video")) return kinds.has("image") ? "mixed" : "video";
    if (kinds.size > 1) return "mixed";
    return kinds.values().next().value || "unknown";
  }
  const byFile = inferKind(engine.filename || engine.url);
  if (byFile !== "unknown") return byFile;
  if (platformId === "soundcloud" || platformId === "ytmusic") return "audio";
  return "video";
}

async function browserNotice(title: string, body: string) {
  if (!("Notification" in window)) return;
  try {
    if (Notification.permission === "default") await Notification.requestPermission();
    if (Notification.permission === "granted") new Notification(title, { body, icon: "/icons/icon-512.png" });
  } catch {
    /* browser bisa menolak notifikasi */
  }
}

export default function ResultCard({ result, onReset }: Props) {
  const toast = useToast();
  const initialKind = inferEngineKind(result.engine, result.platform.id, result.url);
  const [tab, setTab] = useState<MediaTab>(initialKind === "image" ? "photo" : initialKind === "audio" ? "audio" : "video");
  const [dl, setDl] = useState<DlState | null>(null);
  const [fav, setFav] = useState(() => isFavorite(result.url));
  const [thumbOk, setThumbOk] = useState(true);
  const [previewErr, setPreviewErr] = useState(false);
  const [realMeta, setRealMeta] = useState<RealMeta | null>(null);
  const lastPaint = useRef(0);

  const { metadata, engine, platform } = result;
  const title =
    metadata?.title ||
    engine.filename?.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_-]+/g, " ") ||
    "Media dari " + platform.name;
  const creator = metadata?.author;
  const thumb = metadata?.thumbnail;
  const isPicker = engine.status === "picker" && (engine.picker?.length ?? 0) > 0;
  const urlIntent = inferUrlIntent(result.url, platform.id);
  const mediaKind = inferEngineKind(engine, platform.id, result.url);
  const hasPickerVideo = (engine.picker ?? []).some((item) => normalizePickerType(item.type) === "video");
  const hasPickerPhoto = (engine.picker ?? []).some((item) => normalizePickerType(item.type) === "image");
  const noWatermark = ["tiktok", "snapchat", "likee", "kwai", "snackvideo", "capcut"].includes(platform.id);
  const Brand = brandIcon(platform.id);

  const isAudioOut = mediaKind === "audio";
  const isImageOut = mediaKind === "image";

  /* unduhan utama (kualitas yang berhasil diambil engine) untuk preview asli */
  const previewSrc = !isPicker && engine.url ? engine.url : null;
  const fallbackPreviewSrc = result.url;

  const ratio = useMemo(() => {
    const w = realMeta?.width || metadata?.width;
    const h = realMeta?.height || metadata?.height;
    if (!w || !h) return undefined;
    const r = w / h;
    if (r > 1.2) return "16:9 Landscape";
    if (r < 0.8) return "9:16 Portrait";
    return "1:1 Persegi";
  }, [realMeta, metadata]);

  const metaChips = useMemo(() => {
    const chips: Array<{ icon: typeof Cpu; label: string; value: string; live?: boolean }> = [];
    if (creator) chips.push({ icon: User, label: "Creator", value: creator });
    chips.push({ icon: LayoutGrid, label: "Platform", value: platform.name });
    if (realMeta && realMeta.duration > 0)
      chips.push({ icon: Timer, label: "Durasi Asli", value: formatDuration(realMeta.duration), live: true });
    if (realMeta && realMeta.width > 0)
      chips.push({
        icon: MonitorPlay,
        label: "Resolusi Asli",
        value: `${realMeta.width}×${realMeta.height}`,
        live: true,
      });
    else if (metadata?.width && metadata?.height)
      chips.push({ icon: MonitorPlay, label: "Resolusi Sumber", value: `${metadata.width}×${metadata.height}` });
    if (ratio) chips.push({ icon: Film, label: "Rasio", value: ratio });
    chips.push({ icon: Cpu, label: "Engine", value: new URL(engine.instance).hostname });
    chips.push({ icon: Gauge, label: "Respon", value: `${engine.ms} ms` });
    chips.push({
      icon: Calendar,
      label: "Diproses",
      value: new Date(result.processedAt).toLocaleTimeString("id-ID"),
    });
    return chips;
  }, [creator, metadata, platform, engine, ratio, result.processedAt, realMeta]);

  /* ---------------------------------------------------------- unduhan nyata */

  const runDownload = async (
    key: string,
    label: string,
    opts: { mode: "video"; quality: Quality } | { mode: "audio"; bitrate: AudioQuality }
  ) => {
    if (dl) return;
    setDl({ key, phase: "request", pct: 0, received: 0, total: 0, bps: 0, eta: null });
    browserNotice(
      opts.mode === "video" ? "Video sedang di-download" : "Audio sedang di-download",
      "DownloadKu sedang menyiapkan file asli dari link."
    );
    try {
      const res = await requestQuality(result.url, opts, platform.id);
      let target = opts.mode === "audio" ? res.audio || res.url : res.url || res.audio;
      let responseKind = inferKind(res.filename || target, opts.mode === "audio" ? "audio" : "video");
      if (opts.mode === "video" && urlIntent === "video") responseKind = "video";
      if (opts.mode === "audio" && urlIntent === "audio") responseKind = "audio";
      if (!target && res.status === "picker") {
        const wanted = opts.mode === "audio" ? "audio" : "video";
        const picked = (res.picker ?? []).find((item) => normalizePickerType(item.type) === wanted);
        target = opts.mode === "audio" ? res.audio || picked?.url : picked?.url;
        responseKind = wanted;
      }
      if (!target) throw new EngineError("error.api.unexpected");

      if (opts.mode === "video" && responseKind === "image") {
        toast.push("warning", "URL Ini Foto", "Engine mendeteksi media ini sebagai foto. Gunakan pilihan Foto untuk mengunduh gambar asli.");
        return;
      }
      if (opts.mode === "audio" && responseKind === "image") {
        toast.push("warning", "Audio Tidak Tersedia", "Media ini berupa foto sehingga tidak memiliki audio untuk diunduh.");
        return;
      }
      const fname = opts.mode === "video" ? "Downloadku.mp4" : "Downloadku.Mp3";

      let verifiedLabel = label;
      if (opts.mode === "video" && responseKind === "video") {
        const meta = await probeRemoteMedia(target);
        const requested = Number(opts.quality);
        if (meta?.height) {
          verifiedLabel = `${label} • actual ${meta.height}p`;
          if (Number.isFinite(requested) && meta.height + 24 < requested) {
            toast.push(
              "warning",
              "Kualitas Sumber Terbatas",
              `Anda memilih ${requested}p, file asli yang tersedia dari sumber adalah ${meta.width}×${meta.height}.`
            );
          } else {
            toast.push("success", "Kualitas Diverifikasi", `File asli ${meta.width}×${meta.height} siap disimpan.`);
          }
        }
      }

      setDl({ key, phase: "transfer", pct: -1, received: 0, total: 0, bps: 0, eta: null });
      toast.push(
        "success",
        opts.mode === "video" ? "Video Sedang Di-download" : "Audio Sedang Di-download",
        "Browser akan menampilkan proses unduhan asli dan menyimpan file ke memori perangkat."
      );
      startBrowserDownload(target, fname);
      browserNotice(
        opts.mode === "video" ? "Video sedang di-download" : "Audio sedang di-download",
        `${fname} sedang diproses oleh browser.`
      );

      addHistory({
        title,
        platform: platform.name,
        quality: verifiedLabel,
        size: 0,
        thumb,
        url: result.url,
        kind: opts.mode === "audio" ? "audio" : "video",
      });
      recordDownload(platform.id, opts.mode);
      toast.push(
        "success",
        "Unduhan Browser Dimulai",
        `${fname} sedang diunduh oleh browser agar file tetap asli dan bisa dibuka.`
      );
    } catch (e) {
      const err = e instanceof EngineError ? e : new EngineError("error.api.unexpected");
      if (err.code === "download.cancelled") {
        toast.push("warning", "Unduhan Dibatalkan", "Anda membatalkan pemilihan lokasi penyimpanan.");
      } else {
        toast.push("error", "Unduhan Gagal", friendlyError(err.code, err.message));
      }
    } finally {
      setDl(null);
    }
  };

  const downloadDirectPhoto = async () => {
    if (!engine.url || dl) return;
    const key = "photo-original";
    setDl({ key, phase: "transfer", pct: 0, received: 0, total: 0, bps: 0, eta: null });
    try {
      const name = "Downloadku.jpg";
      const { bytes, method } = await downloadToDevice(engine.url, name, (p) => {
        const now = performance.now();
        if (now - lastPaint.current > 100) {
          lastPaint.current = now;
          setDl({
            key,
            phase: "transfer",
            pct: p.total > 0 ? Math.round((p.received / p.total) * 100) : -1,
            received: p.received,
            total: p.total,
            bps: p.bps,
            eta: p.eta,
          });
        }
      });
      addHistory({ title, platform: platform.name, quality: "PHOTO", size: bytes, thumb, url: result.url, kind: "image" });
      recordDownload(platform.id, "image");
      toast.push("success", "Foto Diunduh", method === "direct" ? "Dialihkan ke download browser." : `${formatBytes(bytes)} tersimpan.`);
    } catch (e) {
      const err = e instanceof EngineError ? e : new EngineError("error.api.unexpected");
      if (err.code !== "download.cancelled") toast.push("error", "Download Foto Gagal", friendlyError(err.code, err.message));
    } finally {
      setDl(null);
    }
  };

  const downloadPickerItem = async (idx: number, url: string, type: string) => {
    if (dl) return;
    const kind = type === "photo" ? "image" : type === "audio" ? "audio" : "video";
    const key = `picker-${idx}`;
    setDl({ key, phase: "transfer", pct: 0, received: 0, total: 0, bps: 0, eta: null });
    try {
      if (kind === "video" || kind === "audio") {
        const name = kind === "audio" ? "Downloadku.Mp3" : "Downloadku.mp4";
        startBrowserDownload(url, name);
        addHistory({ title, platform: platform.name, quality: type.toUpperCase(), size: 0, thumb, url: result.url, kind });
        recordDownload(platform.id, kind === "audio" ? "audio" : "video");
        toast.push("success", kind === "video" ? "Video Sedang Di-download" : "Audio Sedang Di-download", `${name} diproses oleh browser.`);
        return;
      }
      const { bytes, method } = await downloadToDevice(url, "Downloadku.jpg", (p) => {
        const now = performance.now();
        if (now - lastPaint.current > 100) {
          lastPaint.current = now;
          setDl({
            key,
            phase: "transfer",
            pct: p.total > 0 ? Math.round((p.received / p.total) * 100) : -1,
            received: p.received,
            total: p.total,
            bps: p.bps,
            eta: p.eta,
          });
        }
      });
      addHistory({
        title,
        platform: platform.name,
        quality: type.toUpperCase(),
        size: bytes,
        thumb,
        url: result.url,
        kind,
      });
      recordDownload(platform.id, "image");
      toast.push(
        "success",
        `Item ${idx + 1} Tersimpan`,
        method === "direct" ? "Dialihkan ke unduhan langsung browser." : `${formatBytes(bytes)} ke memori perangkat.`
      );
    } catch (e) {
      const err = e instanceof EngineError ? e : new EngineError("error.api.unexpected");
      if (err.code !== "download.cancelled")
        toast.push("error", "Unduhan Gagal", friendlyError(err.code, err.message));
    } finally {
      setDl(null);
    }
  };

  const onVideoMeta = (el: HTMLVideoElement | HTMLAudioElement) => {
    const v = el as HTMLVideoElement;
    setRealMeta({
      duration: isFinite(el.duration) ? el.duration : 0,
      width: v.videoWidth || 0,
      height: v.videoHeight || 0,
    });
  };

  const onFav = () => {
    const added = toggleFavorite({ title, platform: platform.name, url: result.url, thumb });
    setFav(added);
    toast.push(added ? "success" : "warning", added ? "Ditambahkan ke Favorit" : "Dihapus dari Favorit", title);
  };

  /* ---------------------------------------------------------- render */

  return (
    <div className="neon-card neon-line-top rounded-[26px] overflow-hidden">
      {/* header */}
      <div className="flex items-start justify-between gap-3 p-5 md:p-6 pb-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="size-9 rounded-xl grid place-items-center border border-white/15 bg-white/[0.05] shrink-0 shadow-[0_0_16px_-4px_rgba(255,255,255,0.4)]">
            <Brand size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-[9px] tracking-[0.3em] uppercase text-zinc-500">Hasil Pemrosesan Realtime</p>
            <p className="text-xs text-zinc-300 font-medium truncate">
              {platform.name} — preview & file asli dari sumber
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onFav}
            className={`size-9 grid place-items-center rounded-xl border transition-all duration-300 ${
              fav
                ? "border-white/60 bg-white/10 shadow-[0_0_20px_-2px_rgba(255,255,255,0.5)]"
                : "border-white/12 bg-white/[0.03] hover:border-white/40"
            }`}
            aria-label="Favorit"
          >
            <Heart size={15} className={fav ? "text-white fill-white" : "text-zinc-400"} />
          </button>
          <button
            onClick={onReset}
            className="size-9 grid place-items-center rounded-xl border border-white/12 bg-white/[0.03] text-zinc-400 hover:text-white hover:border-white/40 transition-all"
            aria-label="Tutup hasil"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      <div className="p-5 md:p-6 grid lg:grid-cols-[340px_1fr] gap-6">
        {/* ------------------------------------------------ preview asli */}
        <motion.div {...fadeUp(0)}>
          <div className="relative rounded-2xl overflow-hidden border border-white/12 bg-black/70 group">
            {previewSrc && !previewErr ? (
              isImageOut ? (
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={previewSrc}
                    alt={title}
                    loading="lazy"
                    onError={() => setPreviewErr(true)}
                    className="w-full h-full object-contain bg-black"
                  />
                </div>
              ) : isAudioOut ? (
                <div>
                  <div className="relative aspect-video overflow-hidden">
                    {thumb && thumbOk ? (
                      <img
                        src={thumb}
                        alt={title}
                        loading="lazy"
                        onError={() => setThumbOk(false)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.09),transparent_65%)]">
                        <AudioLines size={40} className="text-zinc-600" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  </div>
                  <div className="p-3 border-t border-white/10">
                    <p className="text-[8px] font-mono tracking-[0.25em] text-zinc-500 uppercase mb-2 flex items-center gap-1.5">
                      <PlayCircle size={9} /> Preview Audio Asli
                    </p>
                    <audio
                      src={previewSrc}
                      controls
                      preload="metadata"
                      className="w-full h-8 [color-scheme:dark]"
                      onLoadedMetadata={(e) => onVideoMeta(e.currentTarget)}
                      onError={() => setPreviewErr(true)}
                    />
                  </div>
                </div>
              ) : (
                <div className="relative aspect-video">
                  {/* VIDEO ASLI DARI LINK — streaming langsung, bisa diputar */}
                  <video
                    src={previewSrc}
                    controls
                    playsInline
                    preload="metadata"
                    poster={thumbOk ? thumb : undefined}
                    className="w-full h-full object-contain bg-black"
                    onLoadedMetadata={(e) => onVideoMeta(e.currentTarget)}
                    onError={() => setPreviewErr(true)}
                  />
                </div>
              )
            ) : (
              <div className="relative aspect-video">
                {thumb && thumbOk ? (
                  <img
                    src={thumb}
                    alt={title}
                    loading="lazy"
                    onError={() => setThumbOk(false)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full grid place-items-center bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.09),transparent_65%)]">
                    <Brand size={44} className="text-zinc-600" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />
                {previewErr && (
                  <a
                    href={fallbackPreviewSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute bottom-2 inset-x-2 text-center text-[9px] text-zinc-300 bg-black/70 rounded-lg px-2 py-2 backdrop-blur border border-white/10"
                  >
                    Preview langsung diblokir platform. Tekan untuk buka sumber asli.
                  </a>
                )}
              </div>
            )}

            {/* badges */}
            <div className="absolute top-2.5 left-2.5 flex gap-1.5 pointer-events-none">
              <span className="chip rounded-lg px-2 py-1 text-[9px] font-mono tracking-widest text-white bg-black/50 backdrop-blur-md">
                {platform.name.toUpperCase()}
              </span>
              {previewSrc && !previewErr && (
                <span className="chip rounded-lg px-2 py-1 text-[9px] font-semibold text-white bg-black/50 backdrop-blur-md flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-white animate-blink shadow-[0_0_6px_rgba(255,255,255,0.9)]" />
                  PREVIEW ASLI
                </span>
              )}
            </div>
            {noWatermark && (
              <div className="absolute top-2.5 right-2.5 chip rounded-lg px-2 py-1 text-[9px] font-semibold text-white bg-black/50 backdrop-blur-md flex items-center gap-1 pointer-events-none">
                <Zap size={9} /> NO WM
              </div>
            )}
          </div>

          {/* metadata chips — durasi/resolusi dibaca dari file asli */}
          <div className="grid grid-cols-2 gap-2 mt-4">
            {metaChips.map((c) => (
              <div
                key={c.label}
                className={`chip rounded-xl px-3 py-2.5 min-w-0 ${c.live ? "!border-white/30 bg-white/[0.06]" : ""}`}
              >
                <p className="text-[9px] tracking-[0.18em] uppercase text-zinc-500 flex items-center gap-1.5">
                  <c.icon size={9} /> {c.label}
                  {c.live && (
                    <span className="size-1 rounded-full bg-white shadow-[0_0_5px_rgba(255,255,255,0.9)] animate-blink" />
                  )}
                </p>
                <p className="text-[11px] font-medium text-zinc-200 mt-1 truncate" title={c.value}>
                  {c.value}
                </p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ------------------------------------------------ detail + opsi */}
        <div className="min-w-0">
          <motion.h3 {...fadeUp(1)} className="font-display font-bold text-lg md:text-xl text-white leading-snug">
            {title}
          </motion.h3>
          {creator && (
            <motion.p {...fadeUp(2)} className="text-sm text-zinc-400 mt-1.5 flex items-center gap-1.5">
              <BadgeCheck size={14} className="text-zinc-300" /> {creator}
            </motion.p>
          )}

          {isPicker ? (
            <motion.div {...fadeUp(3)} className="mt-5">
              <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 mb-3 flex items-center gap-2">
                <ImageIcon size={11} /> {engine.picker!.length} Item Media Asli Terdeteksi
                {hasPickerVideo ? " • video tersedia" : ""}{hasPickerPhoto ? " • foto tersedia" : ""}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {engine.picker!.map((item, i) => (
                  <div
                    key={i}
                    className="relative rounded-xl overflow-hidden border border-white/12 group aspect-square bg-black/40"
                  >
                    {item.type === "video" ? (
                      <video
                        src={item.url}
                        preload="metadata"
                        playsInline
                        muted
                        className="w-full h-full object-cover"
                        poster={item.thumb}
                      />
                    ) : item.thumb ? (
                      <img src={item.thumb} alt={`Item ${i + 1}`} loading="lazy" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full grid place-items-center">
                        <ImageIcon size={20} className="text-zinc-600" />
                      </div>
                    )}
                    <button
                      onClick={() => downloadPickerItem(i, item.url, item.type)}
                      disabled={!!dl}
                      className="absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity duration-300 grid place-items-center disabled:opacity-100"
                    >
                      {dl?.key === `picker-${i}` ? (
                        <span className="text-[11px] font-mono text-white flex items-center gap-1.5">
                          <Loader2 size={13} className="animate-spin" />
                          {dl.pct >= 0 ? `${dl.pct}%` : formatBytes(dl.received)}
                        </span>
                      ) : (
                        <span className="size-10 grid place-items-center rounded-full bg-white text-black shadow-[0_0_24px_rgba(255,255,255,0.6)]">
                          <ArrowDownToLine size={17} />
                        </span>
                      )}
                    </button>
                    <span className="absolute top-1.5 left-1.5 text-[8px] font-mono px-1.5 py-0.5 rounded bg-black/60 text-zinc-300 uppercase">
                      {item.type}
                    </span>
                  </div>
                ))}
              </div>
              {engine.audio && (
                <button
                  onClick={() => downloadPickerItem(999, engine.audio!, "audio")}
                  disabled={!!dl}
                  className="btn-ghost rounded-xl w-full mt-3 py-3 text-xs font-semibold text-white flex items-center justify-center gap-2"
                >
                  <AudioLines size={14} /> Unduh Audio Tersendiri (MP3)
                </button>
              )}
            </motion.div>
          ) : (
            <>
              {/* tabs */}
              <motion.div {...fadeUp(3)} className="flex gap-1 mt-5 border-b border-white/10">
                {(
                  [
                    ...(mediaKind !== "image" ? [{ id: "video", label: "VIDEO MP4", icon: Clapperboard } as const] : []),
                    ...(mediaKind !== "image" ? [{ id: "audio", label: "AUDIO MP3", icon: AudioLines } as const] : []),
                    ...(mediaKind === "image" ? [{ id: "photo", label: "FOTO", icon: ImageIcon } as const] : []),
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setTab(t.id)}
                    className={`relative px-4 py-2.5 text-[11px] font-display font-bold tracking-widest flex items-center gap-2 transition-colors ${
                      tab === t.id ? "text-white" : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    <t.icon size={13} />
                    {t.label}
                    {tab === t.id && (
                      <motion.span
                        layoutId="tab-underline"
                        className="absolute inset-x-2 -bottom-px h-[2px] bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)] rounded-full"
                      />
                    )}
                  </button>
                ))}
              </motion.div>

              {/* quality grid */}
              <motion.div {...fadeUp(4)} className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                {tab === "photo" ? (
                  <button
                    disabled={!!dl}
                    onClick={downloadDirectPhoto}
                    className="relative rounded-xl border px-4 py-4 text-left transition-all duration-300 disabled:cursor-wait group col-span-2 sm:col-span-4 border-white/12 bg-white/[0.03] hover:border-white/40 hover:bg-white/[0.06]"
                  >
                    <p className="text-[13px] font-display font-bold text-white flex items-center justify-between gap-1">
                      Foto Original
                      {dl?.key === "photo-original" ? <Loader2 size={13} className="animate-spin text-white" /> : <ArrowDownToLine size={13} className="text-zinc-500 group-hover:text-white transition-colors" />}
                    </p>
                    <p className="text-[10px] text-zinc-500 mt-1">Download gambar asli dari URL ini</p>
                  </button>
                ) : (tab === "video" ? VIDEO_QUALITIES : AUDIO_QUALITIES).map((q) => {
                  const key = `${tab}-${q.id}`;
                  const active = dl?.key === key;
                  return (
                    <button
                      key={q.id}
                      disabled={!!dl}
                      onClick={() =>
                        tab === "video"
                          ? runDownload(key, `${q.tag} ${q.label}`, { mode: "video", quality: q.id as Quality })
                          : runDownload(key, `${q.tag}`, { mode: "audio", bitrate: q.id as AudioQuality })
                      }
                      className={`relative rounded-xl border px-3 py-3 text-left transition-all duration-300 disabled:cursor-wait group ${
                        active
                          ? "border-white/60 bg-white/10 shadow-[0_0_24px_-4px_rgba(255,255,255,0.5)]"
                          : "border-white/12 bg-white/[0.03] hover:border-white/40 hover:bg-white/[0.06] hover:shadow-[0_0_18px_-6px_rgba(255,255,255,0.4)]"
                      } ${q.id === "max" || q.id === "best" ? "col-span-2 sm:col-span-2" : ""}`}
                    >
                      <p className="text-[12px] font-display font-bold text-white flex items-center justify-between gap-1">
                        {q.tag}
                        {active ? (
                          <Loader2 size={12} className="animate-spin text-white" />
                        ) : (
                          <ArrowDownToLine size={12} className="text-zinc-500 group-hover:text-white transition-colors" />
                        )}
                      </p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{q.label}</p>
                      {(q.id === "1080" || q.id === "720" || q.id === "2160" || q.id === "320") && (
                        <span className="absolute -top-1.5 right-2 text-[7.5px] font-mono tracking-wider bg-white text-black px-1.5 py-px rounded-full font-bold">
                          {q.id === "320" ? "HQ" : q.id === "2160" ? "4K" : "HD"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </motion.div>

              <motion.p {...fadeUp(5)} className="mt-4 text-[11px] text-zinc-500 leading-relaxed flex items-start gap-2">
                <HardDriveDownload size={13} className="shrink-0 mt-px text-zinc-400" />
                File asli langsung tersimpan ke memori perangkat Anda — di desktop Anda dapat
                memilih lokasi penyimpanan. Kualitas mengikuti stream terbaik dari sumber, audio
                tetap sinkron.
                {noWatermark ? " Platform ini diunduh tanpa watermark." : ""}
              </motion.p>
            </>
          )}

          {/* progress unduhan realtime */}
          {dl && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 rounded-2xl border border-white/15 bg-black/40 p-4"
            >
              <div className="flex items-center justify-between text-[11px] mb-2.5 gap-2">
                <span className="font-mono text-zinc-300 tracking-wider flex items-center gap-2 truncate">
                  <Loader2 size={12} className="animate-spin shrink-0" />
                  {dl.phase === "request" ? "MEMINTA FILE ASLI KE ENGINE…" : "MENYIMPAN KE MEMORI PERANGKAT…"}
                </span>
                <span className="font-mono text-white tabular-nums shrink-0">
                  {dl.pct >= 0 ? `${dl.pct}%` : formatBytes(dl.received)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                {dl.pct >= 0 ? (
                  <div
                    className="h-full bg-white rounded-full shadow-[0_0_14px_rgba(255,255,255,0.8)] transition-[width] duration-200 ease-out"
                    style={{ width: `${dl.pct}%` }}
                  />
                ) : (
                  <div className="h-full w-1/3 bg-white rounded-full shadow-[0_0_14px_rgba(255,255,255,0.8)] animate-[shimmer_1.2s_ease-in-out_infinite]" />
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-zinc-500 mt-2 font-mono">
                <span className="tabular-nums">
                  {formatBytes(dl.received)}
                  {dl.total > 0 ? ` / ${formatBytes(dl.total)}` : ""}
                </span>
                <span className="tabular-nums text-zinc-400">
                  {dl.bps > 0 ? formatSpeed(dl.bps) : "—"} {dl.eta !== null ? `• ETA ${formatEta(dl.eta)}` : ""}
                </span>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
