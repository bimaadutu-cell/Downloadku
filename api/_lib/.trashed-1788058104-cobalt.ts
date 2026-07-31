/* DownloadKu serverless downloader engine — Developed by BimzOfficial */

export type DownloadMode = "video" | "audio" | "auto";

export interface PlatformInfo {
  id: string;
  name: string;
}

export interface DownloadOptions {
  platform: PlatformInfo;
  sourceUrl: string;
  video?: string;
  audio?: string;
  photo?: string;
  filenameVideo: string;
  filenameAudio: string;
  filenamePhoto: string;
  service?: string;
}

export class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const INSTANCES = [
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
];

const PATTERNS: Array<[RegExp, PlatformInfo]> = [
  [/music\.youtube\.com/i, { id: "ytmusic", name: "YouTube Music" }],
  [/(?:youtube\.com\/(?:watch|shorts|clip|live|embed)|youtu\.be\/)/i, { id: "youtube", name: "YouTube" }],
  [/(?:www\.|vm\.|vt\.|m\.)?tiktok\.com/i, { id: "tiktok", name: "TikTok" }],
  [/instagram\.com|instagr\.am/i, { id: "instagram", name: "Instagram" }],
  [/facebook\.com|fb\.watch|fb\.com/i, { id: "facebook", name: "Facebook" }],
  [/twitter\.com|(?:^|\.)x\.com|t\.co\//i, { id: "twitter", name: "X" }],
  [/threads\.net|threads\.com/i, { id: "threads", name: "Threads" }],
  [/reddit\.com|redd\.it/i, { id: "reddit", name: "Reddit" }],
  [/pinterest\.|pin\.it/i, { id: "pinterest", name: "Pinterest" }],
  [/snapchat\.com/i, { id: "snapchat", name: "Snapchat" }],
  [/vimeo\.com/i, { id: "vimeo", name: "Vimeo" }],
  [/dailymotion\.com|dai\.ly/i, { id: "dailymotion", name: "Dailymotion" }],
  [/soundcloud\.com|on\.soundcloud\.com/i, { id: "soundcloud", name: "SoundCloud" }],
  [/bilibili\.com|bilibili\.tv|b23\.tv/i, { id: "bilibili", name: "Bilibili" }],
  [/snackvideo\.com|sck\.io/i, { id: "snackvideo", name: "SnackVideo" }],
  [/blibli\.com/i, { id: "blibli", name: "Blibli" }],
];

export function sanitizeUrl(raw: string): string {
  const value = String(raw || "").trim().split(/\s+/)[0] || "";
  if (!value) throw new ApiError("empty_url", "Empty URL.");
  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    throw new ApiError("invalid_url", "Invalid URL. Please enter a supported link.");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) throw new ApiError("invalid_url", "Invalid URL. Please enter a supported link.");
  return parsed.toString();
}

export function detectPlatform(url: string): PlatformInfo {
  for (const [re, platform] of PATTERNS) if (re.test(url)) return platform;
  throw new ApiError("unsupported_url", "Invalid URL. Please enter a supported link.");
}

function inferKind(url?: string, fallback: "video" | "audio" | "photo" = "video") {
  const v = String(url || "").toLowerCase();
  if (/\.(mp3|m4a|aac|wav|ogg|opus|flac)(\?|#|$)/.test(v)) return "audio" as const;
  if (/\.(jpg|jpeg|png|webp|gif|avif)(\?|#|$)/.test(v)) return "photo" as const;
  if (/\.(mp4|webm|mkv|mov|m4v|avi|3gp|ts)(\?|#|$)/.test(v)) return "video" as const;
  return fallback;
}

function inferUrlIntent(url: string, platformId: string): "video" | "audio" | "photo" | "unknown" {
  const byExt = inferKind(url, "video");
  if (/\.(mp3|m4a|aac|wav|ogg|opus|flac)(\?|#|$)/i.test(url)) return "audio";
  if (/\.(jpg|jpeg|png|webp|gif|avif)(\?|#|$)/i.test(url)) return "photo";
  if (/\.(mp4|webm|mkv|mov|m4v|avi|3gp|ts)(\?|#|$)/i.test(url)) return "video";
  let path = "";
  try { path = new URL(url).pathname.toLowerCase(); } catch { path = url.toLowerCase(); }
  if (platformId === "ytmusic" || platformId === "soundcloud") return "audio";
  if (["youtube", "tiktok", "snapchat", "vimeo", "dailymotion", "bilibili", "snackvideo", "facebook", "twitter", "threads", "reddit"].includes(platformId)) return "video";
  if (platformId === "instagram" && /\/(reel|tv|stories)\//.test(path)) return "video";
  return byExt === "video" ? "unknown" : byExt;
}

async function cobalt(body: Record<string, unknown>) {
  let last: unknown = null;
  for (const base of INSTANCES.slice(0, 6)) {
    try {
      const res = await fetch(`${base}/`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(8500),
      });
      const data = await res.json().catch(() => null);
      if (!data) throw new Error("empty engine response");
      if (data.status === "error") throw new ApiError(data?.error?.code || "engine_error", data?.error?.code || "Downloader engine failed", 502);
      if (data.status === "tunnel" || data.status === "redirect" || data.status === "picker") return data;
      throw new Error("unexpected engine response");
    } catch (e) {
      last = e;
      if (e instanceof ApiError && /link|content|service/.test(e.code)) throw e;
    }
  }
  throw last instanceof ApiError ? last : new ApiError("engine_unreachable", "Downloader engine is currently unreachable.", 503);
}

function optionsFor(url: string, mode: DownloadMode, platformId: string) {
  const base: Record<string, unknown> = {
    url,
    filenameStyle: "pretty",
    disableMetadata: false,
    alwaysProxy: true,
    youtubeVideoCodec: "h264",
    youtubeVideoContainer: "mp4",
  };
  if (mode === "audio") return { ...base, downloadMode: "audio", audioFormat: "mp3", audioBitrate: "128", tiktokFullAudio: platformId === "tiktok" };
  return { ...base, downloadMode: "auto", videoQuality: "720", audioFormat: "mp3", allowH265: false };
}

function applyResponse(out: DownloadOptions, response: any, preferred: "video" | "audio") {
  if (!response) return;
  const intent = inferUrlIntent(out.sourceUrl, out.platform.id);
  if (response.status === "picker") {
    for (const item of response.picker || []) {
      const kind = /photo|image/i.test(item.type) ? "photo" : /audio/i.test(item.type) ? "audio" : "video";
      if (kind === "photo" && !out.photo) out.photo = item.url;
      if (kind === "video" && !out.video) out.video = item.url;
      if (kind === "audio" && !out.audio) out.audio = item.url;
    }
    if (response.audio && !out.audio) out.audio = response.audio;
    return;
  }
  const target = response.url || response.audio;
  if (!target) return;
  let kind = inferKind(response.filename || target, preferred === "audio" ? "audio" : "video");
  if (preferred === "video" && intent === "video") kind = "video";
  if (preferred === "audio" && intent === "audio") kind = "audio";
  if (kind === "photo") out.photo = target;
  else if (kind === "audio") out.audio = target;
  else out.video = target;
}

export async function getDownloadOptions(rawUrl: string, mode: DownloadMode = "auto"): Promise<DownloadOptions> {
  const url = sanitizeUrl(rawUrl);
  const platform = detectPlatform(url);
  const out: DownloadOptions = {
    platform,
    sourceUrl: url,
    filenameVideo: "Downloadku.mp4",
    filenameAudio: "Downloadku.Mp3",
    filenamePhoto: "Downloadku.jpg",
  };

  if (mode === "audio") {
    applyResponse(out, await cobalt(optionsFor(url, "audio", platform.id)), "audio");
  } else if (mode === "video") {
    applyResponse(out, await cobalt(optionsFor(url, "video", platform.id)), "video");
  } else {
    const [video, audio] = await Promise.allSettled([
      cobalt(optionsFor(url, "video", platform.id)),
      cobalt(optionsFor(url, "audio", platform.id)),
    ]);
    if (video.status === "fulfilled") applyResponse(out, video.value, "video");
    if (audio.status === "fulfilled") applyResponse(out, audio.value, "audio");
    if (!out.video && !out.audio && !out.photo && video.status === "rejected") throw video.reason;
  }
  return out;
}

export function json(res: any, status: number, data: unknown) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(data));
}

export async function downloadApiHandler(req: any, res: any, forcedPlatform?: string) {
  try {
    const body = req.method === "POST" ? req.body || {} : req.query || {};
    const url = String(body.url || "");
    const mode = (String(body.mode || "auto") as DownloadMode) || "auto";
    const result = await getDownloadOptions(url, mode);
    if (forcedPlatform && result.platform.id !== forcedPlatform) throw new ApiError("wrong_platform", `URL is not ${forcedPlatform}.`);
    json(res, 200, { ok: true, result });
  } catch (e) {
    const err = e instanceof ApiError ? e : new ApiError("server_error", e instanceof Error ? e.message : "Unknown error", 500);
    json(res, err.status, { ok: false, code: err.code, error: err.message });
  }
}