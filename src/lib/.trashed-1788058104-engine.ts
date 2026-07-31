/* ============================================================
   DownloadKu — Real Downloader Engine
   Multi-instance cobalt API client with automatic failover,
   real metadata fetching, and true streaming downloads.
   Developed by BimzOfficial
   ============================================================ */

export type Quality = "144" | "240" | "360" | "480" | "720" | "1080" | "1440" | "2160" | "4320" | "max";
export type AudioQuality = "64" | "96" | "128" | "192" | "256" | "320" | "best";

export interface Platform {
  id: string;
  name: string;
  engine: boolean; // true = supported by downloader engine
  note?: string;
}

export interface PickerItem {
  type: string;
  url: string;
  thumb?: string;
}

export interface EngineResponse {
  status: "tunnel" | "redirect" | "picker";
  url?: string;
  filename?: string;
  picker?: PickerItem[];
  audio?: string;
  audioFilename?: string;
  instance: string;
  ms: number;
}

export interface MediaMetadata {
  title?: string;
  author?: string;
  authorUrl?: string;
  thumbnail?: string;
  provider?: string;
  width?: number;
  height?: number;
}

export interface ProcessedResult {
  url: string;
  platform: Platform;
  metadata: MediaMetadata | null;
  engine: EngineResponse;
  processedAt: number;
}

export class EngineError extends Error {
  code: string;
  constructor(code: string, message?: string) {
    super(message || code);
    this.code = code;
  }
}

/* ---------------------------------------------------------- platforms */

const P = (id: string, name: string, engine = true, note?: string): Platform => ({ id, name, engine, note });

const PATTERNS: Array<[RegExp, Platform]> = [
  [/music\.youtube\.com/i, P("ytmusic", "YouTube Music")],
  [/(?:youtube\.com\/(?:watch|shorts|clip|live|embed)|youtu\.be\/)/i, P("youtube", "YouTube")],
  [/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com/i, P("tiktok", "TikTok")],
  [/instagram\.com|instagr\.am/i, P("instagram", "Instagram")],
  [/facebook\.com|fb\.watch|fb\.com/i, P("facebook", "Facebook")],
  [/twitter\.com|(?:^|\.)x\.com|t\.co\//i, P("twitter", "X (Twitter)")],
  [/threads\.net|threads\.com/i, P("threads", "Threads")],
  [/reddit\.com|redd\.it/i, P("reddit", "Reddit")],
  [/pinterest\.|pin\.it/i, P("pinterest", "Pinterest")],
  [/snapchat\.com/i, P("snapchat", "Snapchat")],
  [/vimeo\.com/i, P("vimeo", "Vimeo")],
  [/dailymotion\.com|dai\.ly/i, P("dailymotion", "Dailymotion")],
  [/soundcloud\.com|on\.soundcloud\.com/i, P("soundcloud", "SoundCloud")],
  [/bilibili\.com|bilibili\.tv|b23\.tv/i, P("bilibili", "Bilibili")],
  [/twitch\.tv/i, P("twitch", "Twitch")],
  [/t\.me\/|telegram\./i, P("telegram", "Telegram", false, "Konten Telegram bersifat privat dan dibatasi API resmi.")],
  [/terabox\.|1024tera\./i, P("terabox", "Terabox", false, "Terabox memerlukan autentikasi cookie privat.")],
  [/capcut\.com/i, P("capcut", "CapCut", false, "CapCut belum membuka akses media publik.")],
  [/likee\.video|likee\.com|l\.likee/i, P("likee", "Likee", false, "Likee belum didukung engine publik.")],
  [/lemon8-app\.com|lemon8/i, P("lemon8", "Lemon8", false, "Lemon8 belum membuka akses media publik.")],
  [/snackvideo\.com|sck\.io/i, P("snackvideo", "SnackVideo", false, "SnackVideo belum didukung engine publik.")],
  [/kwai\.com|kwa\.li/i, P("kwai", "Kwai", false, "Kwai belum membuka akses media publik.")],
];

export const SUPPORTED_LIST: Platform[] = PATTERNS.map(([, p]) => p);

export function detectPlatform(url: string): Platform | null {
  for (const [re, p] of PATTERNS) if (re.test(url)) return p;
  return null;
}

/* ---------------------------------------------------------- url security */

export function sanitizeUrl(raw: string): { url?: string; error?: string } {
  const trimmed = raw.trim().split(/\s+/)[0] ?? "";
  if (!trimmed) return { error: "Kolom tautan masih kosong. Tempel tautan video terlebih dahulu." };
  if (trimmed.length > 2048) return { error: "Tautan terlalu panjang untuk diproses." };
  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return { error: "Format URL tidak valid. Periksa kembali tautan yang ditempel." };
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:")
    return { error: "Protokol tidak didukung. Gunakan tautan http/https." };
  if (parsed.username || parsed.password)
    return { error: "Tautan dengan kredensial tidak diizinkan demi keamanan." };
  if (!parsed.hostname.includes(".")) return { error: "Domain tidak valid." };
  return { url: parsed.toString() };
}

/* ---------------------------------------------------------- instance pool */

const DISCOVERY_URL = "https://instances.cobalt.best/api/instances.json";
const STATIC_POOL = [
  "https://cobalt-api.meowing.de",
  "https://cobalt-backend.canine.tools",
  "https://kityune.imput.net",
  "https://downloadapi.stuff.solutions",
  "https://cobalt.api.timelessnesses.me",
  "https://co.otomir23.me",
  "https://cobalt-api.kwiatekmiki.com",
  "https://dl.khyernet.xyz",
  "https://capi.3kh0.net",
  "https://cobalt-api.ayo.tf",
  "https://api.dl.ixhby.dev",
  "https://api.cobalt.tools",
];

let pool: string[] = [...STATIC_POOL];
let discoveredTotal = 0;
let lastGood: string | null = null;

try {
  lastGood = localStorage.getItem("dk_good_instance");
  if (lastGood && pool.includes(lastGood)) {
    pool = [lastGood, ...pool.filter((u) => u !== lastGood)];
  }
} catch { /* ignore */ }

export async function initEngine(): Promise<void> {
  try {
    const res = await fetch(DISCOVERY_URL, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return;
    const data = await res.json();
    const arr: unknown[] = Array.isArray(data) ? data : (data?.instances ?? []);
    const apis = arr
      .map((x) => (x as { api?: unknown })?.api)
      .filter((u): u is string => typeof u === "string" && u.startsWith("https://"))
      .map((u) => u.replace(/\/+$/, ""));
    discoveredTotal = apis.length;
    if (apis.length) {
      const preferred = pool.filter((u) => apis.includes(u));
      const rest = apis.filter((u) => !pool.includes(u));
      pool = [...preferred, ...rest, ...pool.filter((u) => !apis.includes(u))].slice(0, 30);
    }
  } catch {
    /* discovery gagal — gunakan pool statis */
  }
}

export const engineInfo = () => ({ poolSize: pool.length, discoveredTotal, active: lastGood });

/* ---------------------------------------------------------- telemetry */

export interface Telemetry {
  instance: string;
  ms: number;
  ok: boolean;
  at: number;
}
let telemetry: Telemetry = { instance: "—", ms: 0, ok: false, at: 0 };
export const getTelemetry = () => telemetry;
const emitEngine = () => {
  telemetry = { ...telemetry };
  window.dispatchEvent(new CustomEvent("dk:engine"));
};

/* ---------------------------------------------------------- cobalt client */

const RATE_GAP = 0;
let lastCall = 0;

const nonRetryable = (code: string) =>
  code.startsWith("error.api.link") ||
  code.startsWith("error.api.service") ||
  code.startsWith("error.api.content") ||
  code.includes("no_data") ||
  code.includes("text_post");

async function hitInstance(
  base: string,
  body: Record<string, unknown>
): Promise<EngineResponse> {
  const t0 = performance.now();
  const res = await fetch(`${base}/`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(14000),
  });
  const data = await res.json().catch(() => null);
  const ms = Math.round(performance.now() - t0);

  if (!data) throw new EngineError("network.unreachable");
  if (data.status === "error") {
    const code: string = data?.error?.code || "error.api.unknown";
    throw new EngineError(code);
  }
  if (!res.ok) throw new EngineError(`http.${res.status}`);
  if (data.status === "tunnel" || data.status === "redirect" || data.status === "picker") {
    lastGood = base;
    try { localStorage.setItem("dk_good_instance", base); } catch { /* ignore */ }
    return { ...data, instance: base, ms } as EngineResponse;
  }
  throw new EngineError("error.api.unexpected");
}

export async function cobaltRequest(body: Record<string, unknown>): Promise<EngineResponse> {
  // client-side rate limiting — proteksi spam
  const now = Date.now();
  const wait = RATE_GAP - (now - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  let lastErr: EngineError = new EngineError("network.all_failed");
  const ordered = [
    ...(lastGood && pool.includes(lastGood) ? [lastGood] : []),
    ...pool.filter((u) => u !== lastGood),
  ];

  for (let i = 0; i < Math.min(ordered.length, 7); i++) {
    const base = ordered[i];
    try {
      const result = await hitInstance(base, body);
      telemetry = { instance: base, ms: result.ms, ok: true, at: Date.now() };
      emitEngine();
      return result;
    } catch (e) {
      const err = e instanceof EngineError ? e : new EngineError("network.unreachable");
      lastErr = err;
      telemetry = { instance: base, ms: 0, ok: false, at: Date.now() };
      emitEngine();
      if (nonRetryable(err.code)) throw err; // kesalahan konten — nyata, bukan masalah server
      continue; // coba instance berikutnya
    }
  }
  throw lastErr;
}

/* ---------------------------------------------------------- metadata (real oEmbed) */

async function fetchMetadata(url: string): Promise<MediaMetadata | null> {
  try {
    const res = await fetch(`https://noembed.com/embed?url=${encodeURIComponent(url)}`, {
      signal: AbortSignal.timeout(2500),
    });
    const data = await res.json();
    if (!data || data.error) return null;
    return {
      title: data.title || undefined,
      author: data.author_name || undefined,
      authorUrl: data.author_url || undefined,
      thumbnail: data.thumbnail_url || undefined,
      provider: data.provider_name || undefined,
      width: data.thumbnail_width || data.width || undefined,
      height: data.thumbnail_height || data.height || undefined,
    };
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------- high level flows */

export async function processMediaUrl(raw: string): Promise<ProcessedResult> {
  const clean = sanitizeUrl(raw);
  if (!clean.url) throw new EngineError("validation", clean.error);

  const platform = detectPlatform(clean.url);
  if (!platform)
    throw new EngineError(
      "platform.unknown",
      "Platform tidak dikenali. Pastikan tautan berasal dari platform yang didukung."
    );
  if (!platform.engine)
    throw new EngineError(
      "platform.unsupported",
      `${platform.name} terdeteksi, tetapi engine publik belum dapat memproses platform ini. ${platform.note ?? ""}`.trim()
    );

  const [metadata, engine] = await Promise.all([
    fetchMetadata(clean.url),
    cobaltRequest({
      url: clean.url,
      videoQuality: "720",
      audioFormat: "mp3",
      filenameStyle: "pretty",
      downloadMode: "auto",
      disableMetadata: false,
      alwaysProxy: true,
      youtubeVideoCodec: "h264",
      youtubeVideoContainer: "mp4",
    }),
  ]);

  return { url: clean.url, platform, metadata, engine, processedAt: Date.now() };
}

export async function requestQuality(
  url: string,
  opts: { mode: "video"; quality: Quality } | { mode: "audio"; bitrate: AudioQuality },
  platformId?: string
): Promise<EngineResponse> {
  const body: Record<string, unknown> = {
    url,
    filenameStyle: "pretty",
    disableMetadata: false,
    alwaysProxy: true,
  };
  if (opts.mode === "video") {
    body.videoQuality = opts.quality;
    body.downloadMode = "auto";
  } else {
    body.downloadMode = "audio";
    body.audioFormat = opts.bitrate === "best" ? "best" : "mp3";
    body.audioBitrate = opts.bitrate === "best" ? "320" : opts.bitrate;
  }
  // opsi khusus platform — memaksimalkan keberhasilan nyata per layanan
  if (platformId === "tiktok" && opts.mode === "audio") body.tiktokFullAudio = true;
  if (platformId === "tiktok") body.allowH265 = false;
  if (platformId === "twitter") body.convertGif = true;
  if (platformId === "youtube" || platformId === "ytmusic") {
    body.youtubeVideoCodec = "h264";
    body.youtubeVideoContainer = "mp4";
  }

  try {
    return await cobaltRequest(body);
  } catch (e) {
    // percobaan kedua untuk YouTube: paksa codec/kontainer yang paling kompatibel
    if ((platformId === "youtube" || platformId === "ytmusic") && e instanceof EngineError) {
      return await cobaltRequest({
        ...body,
        youtubeVideoCodec: "h264",
        youtubeVideoContainer: "mp4",
      });
    }
    throw e;
  }
}

/* ---------------------------------------------------------- real streaming download */

export interface DownloadProgress {
  received: number;
  total: number;
  bps: number; // kecepatan nyata (bytes/detik, EMA)
  eta: number | null; // estimasi sisa detik
  mode: "memory" | "direct";
}

export type DownloadMethod = "fs" | "stream" | "direct" | "cancelled";

export function startBrowserDownload(url: string, filename: string): void {
  const safeName = filename.replace(/[\\/:*?"<>|]+/g, "_").slice(0, 120) || "downloadku_media";
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

interface FSPickerWindow extends Window {
  showSaveFilePicker?: (opts: { suggestedName?: string }) => Promise<any>;
}

/**
 * Mengunduh file ASLI ke memori perangkat secara realtime.
 * 1) File System Access API — pengguna memilih lokasi, stream ditulis
 *    langsung ke memori/disk (progress = byte yang benar-benar tersimpan).
 * 2) Fallback: streaming → blob → save (progress byte nyata).
 * 3) Fallback terakhir: unduhan langsung via browser (tetap file asli).
 */
export async function downloadToDevice(
  url: string,
  filename: string,
  onProgress?: (p: DownloadProgress) => void
): Promise<{ bytes: number; method: DownloadMethod }> {
  const safeName = filename.replace(/[\\/:*?"<>|]+/g, "_").slice(0, 120) || "downloadku_media";

  let received = 0;
  let bps = 0;
  let lastT = performance.now();
  let lastR = 0;
  const report = (total: number, force = false) => {
    const now = performance.now();
    if (!force && now - lastT < 220) return;
    const dt = now - lastT;
    if (dt > 0) {
      const inst = ((received - lastR) * 1000) / dt;
      if (inst >= 0) bps = bps ? bps * 0.55 + inst * 0.45 : inst;
    }
    lastT = now;
    lastR = received;
    onProgress?.({
      received,
      total,
      bps,
      eta: total > 0 && bps > 0 ? (total - received) / bps : null,
      mode: "memory",
    });
  };

  /* ---- jalur 1: File System Access API (tulis langsung ke memori perangkat) */
  const w = window as FSPickerWindow;
  if (typeof w.showSaveFilePicker === "function") {
    let handle: any = null;
    try {
      handle = await w.showSaveFilePicker({ suggestedName: safeName });
    } catch (e) {
      if ((e as Error)?.name === "AbortError") throw new EngineError("download.cancelled", "Unduhan dibatalkan.");
    }
    if (handle) {
      const writable = await handle.createWritable();
      try {
        const res = await fetch(url, { signal: AbortSignal.timeout(15 * 60 * 1000) });
        if (!res.ok || !res.body) throw new Error("bad response");
        const total = Number(res.headers.get("content-length")) || 0;
        const reader = res.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          await writable.write(value);
          received += value.byteLength;
          report(total);
        }
        await writable.close();
        report(total, true);
        return { bytes: received, method: "fs" };
      } catch (e) {
        try { await writable.abort(); } catch { /* ignore */ }
        throw new EngineError("error.api.fetch.fail", "Koneksi terputus saat menyimpan ke perangkat.");
      }
    }
  }

  /* ---- jalur 2: streaming → blob → save */
  received = 0;
  bps = 0;
  lastT = performance.now();
  lastR = 0;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15 * 60 * 1000) });
    if (!res.ok || !res.body) throw new Error("bad response");
    const total = Number(res.headers.get("content-length")) || 0;
    const type = res.headers.get("content-type") || "application/octet-stream";
    const reader = res.body.getReader();
    const chunks: BlobPart[] = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
      report(total);
    }
    report(total, true);
    const blob = new Blob(chunks, { type });
    const obj = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = obj;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(obj), 8000);
    return { bytes: received, method: "stream" };
  } catch {
    /* ---- jalur 3: unduhan langsung browser (tetap file asli dari engine) */
    startBrowserDownload(url, safeName);
    return { bytes: 0, method: "direct" };
  }
}

/* ---------------------------------------------------------- instance health probe */

export async function probeInstance(): Promise<{ url: string; ok: boolean; ms: number }> {
  const base = lastGood || pool[0];
  const t0 = performance.now();
  try {
    await fetch(`${base}/`, { method: "GET", signal: AbortSignal.timeout(6000) });
    return { url: base, ok: true, ms: Math.round(performance.now() - t0) };
  } catch {
    return { url: base, ok: false, ms: Math.round(performance.now() - t0) };
  }
}

/* ---------------------------------------------------------- error translation */

export function friendlyError(code?: string, fallback?: string): string {
  if (!code) return fallback || "Terjadi kesalahan yang tidak diketahui.";
  if (code === "validation" || code === "platform.unknown" || code === "platform.unsupported")
    return fallback || "Tautan tidak dapat diproses.";
  if (code.includes("link.invalid") || code.includes("invalid"))
    return "Tautan tidak valid atau tidak mengandung media yang dapat diunduh.";
  if (code.includes("service.unsupported"))
    return "Layanan ini belum didukung oleh engine.";
  if (code.includes("fetch.empty") || code.includes("no_data"))
    return "Tidak ada media yang ditemukan pada tautan ini.";
  if (code.includes("fetch.fail"))
    return "Platform menolak pengambilan data. Konten mungkin privat, dihapus, atau dibatasi wilayah.";
  if (code.includes("rate"))
    return "Batas permintaan tercapai. Tunggu beberapa detik lalu coba lagi.";
  if (code.includes("youtube.login") || code.includes("bot"))
    return "YouTube meminta verifikasi pada server engine. Coba lagi sebentar lagi.";
  if (code.includes("content.video.age"))
    return "Konten dibatasi usia oleh platform sumber.";
  if (code.includes("content.post.private") || code.includes("private"))
    return "Konten ini bersifat privat dan tidak dapat diakses engine.";
  if (code.includes("content.post.unavailable"))
    return "Konten sudah tidak tersedia di platform sumber.";
  if (code.includes("text_post"))
    return "Postingan ini hanya berisi teks — tidak ada media untuk diunduh.";
  if (code.includes("auth") || code.includes("jwt") || code.includes("key") || code.includes("turnstile"))
    return "Semua instance publik sedang memerlukan verifikasi. Coba lagi beberapa saat lagi.";
  if (code.includes("all_failed") || code.includes("unreachable"))
    return "Semua server engine tidak merespons. Periksa koneksi internet Anda lalu coba lagi.";
  if (code.startsWith("http.429"))
    return "Terlalu banyak permintaan. Tunggu sebentar lalu ulangi.";
  return fallback || `Engine mengembalikan kesalahan (${code.replace(/^error\.api\./, "")}).`;
}

/* ---------------------------------------------------------- quality tables */

export const VIDEO_QUALITIES: Array<{ id: Quality; label: string; tag: string }> = [
  { id: "2160", label: "4K UHD", tag: "2160p" },
  { id: "1440", label: "2K QHD", tag: "1440p" },
  { id: "1080", label: "Full HD", tag: "1080p" },
  { id: "720", label: "HD", tag: "720p" },
  { id: "480", label: "SD", tag: "480p" },
  { id: "360", label: "SD", tag: "360p" },
  { id: "240", label: "Hemat", tag: "240p" },
  { id: "max", label: "Kualitas Asli", tag: "MAX" },
];

export const AUDIO_QUALITIES: Array<{ id: AudioQuality; label: string; tag: string }> = [
  { id: "320", label: "Studio", tag: "320 kbps" },
  { id: "256", label: "Tinggi", tag: "256 kbps" },
  { id: "192", label: "Bagus", tag: "192 kbps" },
  { id: "128", label: "Standar", tag: "128 kbps" },
  { id: "64", label: "Hemat", tag: "64 kbps" },
  { id: "best", label: "Lossless", tag: "Best" },
];

export const formatBytes = (b: number): string => {
  if (!b || b <= 0) return "—";
  const u = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(u.length - 1, Math.floor(Math.log(b) / Math.log(1024)));
  return `${(b / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${u[i]}`;
};

export const formatSpeed = (bps: number): string => (bps > 0 ? `${formatBytes(bps)}/s` : "—");

export const formatEta = (s: number | null): string => {
  if (s === null || !isFinite(s) || s < 0) return "—";
  if (s < 60) return `${Math.ceil(s)} dtk`;
  return `${Math.floor(s / 60)}m ${Math.ceil(s % 60)}dtk`;
};

export const formatDuration = (sec: number): string => {
  if (!isFinite(sec) || sec <= 0) return "—";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
};
