/* ============================================================
   DownloadKu — Real MP3 Converter Engine
   ffmpeg.wasm dimuat on-demand dari CDN — konversi 100%
   berjalan nyata di perangkat pengguna. Developed by BimzOfficial
   ============================================================ */

export type ConvertStage = "idle" | "upload" | "analyze" | "convert" | "done" | "error";

let ffmpegInstance: any = null;
let loadingPromise: Promise<void> | null = null;

declare global {
  interface Window {
    FFmpeg?: any;
  }
}

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) return resolve();
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Gagal memuat converter engine dari CDN."));
    document.head.appendChild(s);
  });
}

/** Muat ffmpeg.wasm (lazy, hanya saat fitur convert dipakai) */
export async function ensureFFmpeg(onLog?: (msg: string) => void): Promise<any> {
  if (ffmpegInstance) return ffmpegInstance;
  if (!loadingPromise) {
    loadingPromise = (async () => {
      await injectScript("https://unpkg.com/@ffmpeg/ffmpeg@0.11.6/dist/ffmpeg.min.js");
      if (!window.FFmpeg) throw new Error("Converter engine tidak tersedia.");
      const { createFFmpeg } = window.FFmpeg;
      const ffmpeg = createFFmpeg({
        log: false,
        corePath: "https://unpkg.com/@ffmpeg/core@0.11.0/dist/ffmpeg-core.js",
      });
      await ffmpeg.load();
      onLog?.("engine ready");
      ffmpegInstance = ffmpeg;
    })();
  }
  await loadingPromise;
  return ffmpegInstance;
}

/** Validasi file media: tipe + ekstensi + ukuran maksimal */
export function validateMediaFile(file: File): { ok: boolean; error?: string } {
  const MAX = 2 * 1024 * 1024 * 1024; // 2 GB
  if (file.size > MAX) return { ok: false, error: "Ukuran file melebihi batas maksimal 2 GB." };
  if (file.size < 1024) return { ok: false, error: "File terlalu kecil / rusak." };

  const typeOk = /^(video|audio)\//.test(file.type);
  const extOk = /\.(mp4|mkv|webm|mov|avi|m4v|3gp|flv|ts|mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(file.name);
  if (!typeOk && !extOk)
    return { ok: false, error: "Format file tidak didukung. Gunakan file video atau audio." };
  return { ok: true };
}

/** Baca file ke memory dengan progress upload nyata */
export async function readFileWithProgress(
  file: File,
  onProgress: (ratio: number) => void
): Promise<Uint8Array> {
  const total = file.size;
  const reader = file.stream().getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    onProgress(Math.min(1, received / total));
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

/** Analisis durasi media asli via element probe */
export function probeMediaDuration(file: File): Promise<{ duration: number | null; mediaType: "video" | "audio" }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const isVideo = /^video\//.test(file.type) || /\.(mp4|mkv|webm|mov|avi|m4v|3gp|flv|ts)$/i.test(file.name);
    const el = document.createElement(isVideo ? "video" : "audio");
    el.preload = "metadata";
    const done = (duration: number | null) => {
      URL.revokeObjectURL(url);
      resolve({ duration: duration && isFinite(duration) ? duration : null, mediaType: isVideo ? "video" : "audio" });
    };
    el.onloadedmetadata = () => done(el.duration);
    el.onerror = () => done(null);
    el.src = url;
    setTimeout(() => done(Number.isFinite(el.duration) && el.duration > 0 ? el.duration : null), 6000);
  });
}

export interface ConvertResult {
  blob: Blob;
  filename: string;
  size: number;
}

/** Konversi nyata: file media → MP3 */
export async function convertToMp3(
  file: File,
  bitrate: string,
  onStage: (stage: ConvertStage, ratio: number) => void
): Promise<ConvertResult> {
  if (/audio\/mpeg/i.test(file.type) || /\.mp3$/i.test(file.name)) {
    onStage("upload", 1);
    onStage("done", 1);
    const blob = file.slice(0, file.size, "audio/mpeg");
    return { blob, filename: "Downloadku.Mp3", size: blob.size };
  }

  const ffmpeg = await ensureFFmpeg();

  onStage("upload", 0);
  const data = await readFileWithProgress(file, (r) => onStage("upload", r));

  onStage("analyze", 1);

  const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
  const inName = `input_${Date.now()}.${ext}`;
  const outName = `output_${Date.now()}.mp3`;

  try {
    ffmpeg.FS("writeFile", inName, data);
  } catch {
    throw new Error("Memori tidak cukup untuk memproses file ini. Coba file yang lebih kecil.");
  }

  onStage("convert", 0);
  ffmpeg.setProgress(({ ratio }: { ratio: number }) => {
    const r = isFinite(ratio) ? Math.max(0, Math.min(1, ratio)) : 0;
    onStage("convert", r);
  });

  try {
    await ffmpeg.run(
      "-hide_banner",
      "-loglevel", "error",
      "-i", inName,
      "-map", "0:a:0?",
      "-vn", "-sn", "-dn",
      "-threads", "0",
      "-codec:a", "libmp3lame",
      "-b:a", `${bitrate}k`,
      "-compression_level", "0",
      "-y", outName
    );
  } catch {
    cleanup(ffmpeg, inName, outName);
    throw new Error("Konversi gagal — codec sumber mungkin tidak didukung.");
  }

  let out: Uint8Array;
  try {
    out = ffmpeg.FS("readFile", outName);
  } catch {
    cleanup(ffmpeg, inName, outName);
    throw new Error("Hasil konversi tidak dapat dibaca.");
  }
  cleanup(ffmpeg, inName, outName);

  const blob = new Blob([out.buffer as ArrayBuffer], { type: "audio/mpeg" });
  onStage("done", 1);
  return { blob, filename: "Downloadku.Mp3", size: blob.size };
}

function cleanup(ffmpeg: any, ...names: string[]) {
  for (const n of names) {
    try {
      ffmpeg.FS("unlink", n);
    } catch {
      /* ignore */
    }
  }
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 8000);
}
