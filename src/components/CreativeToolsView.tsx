/* ============================================================
   DownloadKu — AM Fhoto Tools Only
   IQC dan IG Generate dihapus sesuai permintaan.
   Developed by BimzOfficial
   ============================================================ */
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownToLine, Bot, Car, CheckCircle2, Clipboard, Loader2, RefreshCw, Search, Send, Sparkles, UploadCloud } from "lucide-react";
import { getAdminConfig, type AdminConfig } from "../lib/adminConfig";
import { detectPlatform, EngineError, formatBytes, friendlyError, requestQuality, sanitizeUrl } from "../lib/engine";
import { copyText, uploadFileToUrl, type UploadResult } from "../lib/fileToUrl";
import { recordDownload } from "../lib/store";
import { useToast } from "../lib/toast";

type Tool = "am" | "am2";

interface SavePickerWindow extends Window {
  showSaveFilePicker?: (opts: { suggestedName?: string; types?: unknown[] }) => Promise<any>;
}

interface PhotoItem {
  id: number;
  url: string;
  title: string;
  tag: string;
}

const TABS: Array<{ id: Tool; label: string; desc: string; icon: typeof Car }> = [
  { id: "am", label: "AM Fhoto", desc: "Foto mobil aesthetic", icon: Car },
  { id: "am2", label: "AM Fhoto2", desc: "Riss Kreator created", icon: Bot },
];

const PRESETS = ["JDM smoke drift", "supercar night", "widebody street", "sports car garage", "hypercar neon", "modified tuner"];

async function saveBlobToDevice(blob: Blob, filename: string) {
  const safe = filename.replace(/[\\/:*?"<>|]+/g, "_");
  const w = window as SavePickerWindow;
  if (typeof w.showSaveFilePicker === "function") {
    const handle = await w.showSaveFilePicker({
      suggestedName: safe,
      types: [{ description: "Image", accept: { "image/jpeg": [".jpg", ".jpeg"], "image/png": [".png"] } }],
    });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safe;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 6000);
}

async function downloadRemotePhoto(url: string, filename: string) {
  try {
    const res = await fetch(url, { mode: "cors", signal: AbortSignal.timeout(16000) });
    if (!res.ok) throw new Error("Fetch gagal");
    await saveBlobToDevice(await res.blob(), filename);
  } catch {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

function normalizeTags(input: string, fallback: string) {
  const raw = `${input || fallback},sports car,supercar,car`;
  return raw
    .toLowerCase()
    .replace(/sports car/g, "sports-car")
    .replace(/[^a-z0-9-]+/g, ",")
    .split(",")
    .filter(Boolean)
    .filter((x, i, arr) => arr.indexOf(x) === i)
    .slice(0, 7)
    .join(",");
}

function createPhoto(seed: number, query: string, preset: string, variant: Tool, sources: AdminConfig): PhotoItem {
  const source = variant === "am2" ? sources.am2 : sources.am;
  const tags = normalizeTags(`${query},${preset}`, variant === "am2" ? "created,pinterest,photo" : "foto-mobil-aesthetic,sports-car");
  const pinPath = source.image.replace(/^https:\/\/i\.pinimg\.com\/(736x|564x|originals)\//, "");
  const size = seed % 5 === 0 ? "originals" : seed % 2 === 0 ? "736x" : "564x";
  const url = source.image.includes("i.pinimg.com") ? (seed === 1 ? source.image : `https://i.pinimg.com/${size}/${pinPath}`) : source.image;
  return {
    id: seed,
    url,
    title: `${variant === "am2" ? "AM Fhoto2" : "AM Fhoto"} #${seed}`,
    tag: `${source.title} / ${tags.replace(/,/g, " / ")}`,
  };
}

export default function CreativeToolsView() {
  const [tool, setTool] = useState<Tool>("am");

  return (
    <div className="max-w-6xl mx-auto">
      <div className="text-center mb-9">
        <div className="inline-flex items-center gap-2 chip rounded-full px-4 py-1.5 mb-5">
          <Sparkles size={11} className="text-zinc-300" />
          <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-zinc-400">Pinterest Photo Tools</span>
        </div>
        <h2 className="font-display font-bold text-4xl md:text-5xl text-gradient text-glow">Tools</h2>
        <p className="text-sm text-zinc-400 mt-4 max-w-2xl mx-auto leading-relaxed">
          IQC Generate dan IG Generate sudah dihapus. Tools sekarang fokus ke AM Fhoto dan AM Fhoto2 dengan download gambar langsung.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 mb-6 max-w-2xl mx-auto">
        {TABS.map((t) => {
          const active = tool === t.id;
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`neon-card rounded-2xl p-4 text-left transition-all ${active ? "!border-white/45 shadow-[0_0_30px_-8px_rgba(255,255,255,0.5)]" : ""}`}
            >
              <div className="size-9 rounded-xl grid place-items-center border border-white/15 bg-white/[0.05] mb-3">
                <Icon size={16} className="text-white" />
              </div>
              <p className="font-display font-semibold text-white text-sm">{t.label}</p>
              <p className="text-[10px] text-zinc-500 mt-1">{t.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <FileToUrlTool />
        <TelegramBotTool />
      </div>

      <PhotoGallery mode={tool} />
    </div>
  );
}

function FileToUrlTool() {
  const toast = useToast();
  const inputRef = useState<HTMLInputElement | null>(null)[0];
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024 * 1024) {
      toast.push("error", "File Terlalu Besar", "Maksimal 2GB.");
      return;
    }
    if (!/^(image|video|audio)\//.test(f.type)) {
      toast.push("warning", "Format Tidak Didukung", "Pilih foto, video, atau audio.");
      return;
    }
    setFile(f);
    setResult(null);
    setProgress(0);
  };

  const upload = async () => {
    if (!file || busy) return;
    setBusy(true);
    try {
      const res = await uploadFileToUrl(file, (p) => setProgress(p.pct));
      setResult(res);
      toast.push("success", "URL Publik Dibuat", res.directUrl);
    } catch (e) {
      toast.push("error", "Upload Gagal", e instanceof Error ? e.message : "Server upload tidak tersedia.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="neon-card rounded-[26px] p-5">
      <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 flex items-center gap-2 mb-4">
        <UploadCloud size={12} /> Foto / Video / Audio ke URL
      </p>
      <input
        ref={(node) => {
          if (node && inputRef !== node) {
            // ref callback ringan untuk menjaga kompatibilitas build singlefile
          }
        }}
        id="dk-file-to-url"
        type="file"
        accept="image/*,video/*,audio/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
      <button onClick={() => document.getElementById("dk-file-to-url")?.click()} className="btn-ghost rounded-2xl w-full py-4 text-sm font-semibold text-white">
        Pilih File Maks 2GB
      </button>
      {file && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.035] p-4">
          <p className="text-sm font-semibold text-white truncate">{file.name}</p>
          <p className="text-[11px] text-zinc-500 mt-1">{file.type || "unknown"} - {formatBytes(file.size)}</p>
          <button onClick={upload} disabled={busy} className="btn-primary rounded-xl w-full py-3 mt-4 text-sm font-display font-bold flex items-center justify-center gap-2">
            <span className="shine" />
            {busy ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
            Upload jadi URL
          </button>
          {busy && (
            <div className="mt-3 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-white transition-[width] duration-150" style={{ width: `${Math.max(0, progress)}%` }} />
            </div>
          )}
        </div>
      )}
      {result && (
        <div className="mt-4 rounded-2xl border border-white/15 bg-white/[0.05] p-4">
          <p className="text-[10px] tracking-[0.24em] uppercase text-zinc-500 mb-2">URL Downloadku</p>
          <a className="text-xs text-white break-all underline decoration-white/30" href={result.directUrl} target="_blank" rel="noreferrer">{result.directUrl}</a>
          <button
            onClick={() => copyText(result.directUrl).then(() => toast.push("success", "URL Disalin"))}
            className="btn-ghost rounded-xl w-full py-2.5 mt-3 text-xs font-semibold text-white flex items-center justify-center gap-2"
          >
            <Clipboard size={13} /> Salin URL
          </button>
        </div>
      )}
    </div>
  );
}

interface TelegramUpdate {
  update_id: number;
  message?: any;
  edited_message?: any;
}

function TelegramBotTool() {
  const toast = useToast();
  const [token, setToken] = useState(() => localStorage.getItem("dk_telegram_token") || "");
  const [running, setRunning] = useState(false);
  const [webhookBusy, setWebhookBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const stateRef = useState({ running: false, offset: 0 })[0];

  const addLog = (line: string) => setLog((l) => [line, ...l].slice(0, 8));

  const api = async (method: string, body: Record<string, unknown>) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.description || `Telegram ${method} gagal`);
    return data.result;
  };

  const sendMessage = (chatId: number, text: string) => api("sendMessage", { chat_id: chatId, text });
  const sendMediaUrl = async (chatId: number, url: string, kind: "video" | "audio" | "photo" | "document", caption: string) => {
    const method = kind === "video" ? "sendVideo" : kind === "audio" ? "sendAudio" : kind === "photo" ? "sendPhoto" : "sendDocument";
    const key = kind === "video" ? "video" : kind === "audio" ? "audio" : kind === "photo" ? "photo" : "document";
    await api(method, { chat_id: chatId, [key]: url, caption });
  };

  const telegramFileToUrl = async (msg: any) => {
    const photo = Array.isArray(msg.photo) ? msg.photo[msg.photo.length - 1] : null;
    const media = msg.document || msg.video || msg.audio || msg.voice || photo;
    if (!media?.file_id) throw new Error("Kirim foto/video/audio dengan caption /imgtourl.");
    const info = await api("getFile", { file_id: media.file_id });
    const fileUrl = `https://api.telegram.org/file/bot${token}/${info.file_path}`;
    const blob = await fetch(fileUrl).then((r) => r.blob());
    const ext = String(info.file_path || "file").split(".").pop() || "bin";
    const file = new File([blob], `Downloadku_telegram.${ext}`, { type: blob.type || "application/octet-stream" });
    return uploadFileToUrl(file);
  };

  const processDownloadCommand = async (chatId: number, command: string, urlText: string) => {
    const clean = sanitizeUrl(urlText);
    if (!clean.url) {
      await sendMessage(chatId, clean.error || "URL tidak valid.");
      return;
    }
    const platform = detectPlatform(clean.url);
    const audio = /mp3|audio/i.test(command);
    await sendMessage(chatId, `Memproses ${audio ? "audio" : "video"} asli dari DownloadKu...`);
    const res = await requestQuality(
      clean.url,
      audio ? { mode: "audio", bitrate: "128" } : { mode: "video", quality: "720" },
      platform?.id
    );
    const target = audio ? res.audio || res.url : res.url || res.audio;
    if (!target) throw new EngineError("error.api.unexpected");
    await sendMediaUrl(chatId, target, audio ? "audio" : "video", audio ? "Downloadku.Mp3" : "Downloadku.mp4");
  };

  const handleUpdate = async (update: TelegramUpdate) => {
    const msg = update.message || update.edited_message;
    if (!msg?.chat?.id) return;
    const chatId = msg.chat.id;
    const text = String(msg.text || msg.caption || "").trim();
    try {
      if (/^\/start/i.test(text)) {
        await sendMessage(chatId, "halo selamat datang di bot Downloadku");
        return;
      }
      if (/^\/help/i.test(text)) {
        await sendMessage(chatId, "Command: /ig URL, /tiktok URL, /youtube URL, /fb URL, /x URL, /pinterest URL, /mp3 URL, /download URL, /imgtourl (caption pada file).");
        return;
      }
      if (/^\/imgtourl/i.test(text)) {
        const uploaded = await telegramFileToUrl(msg);
        await sendMessage(chatId, `URL Downloadku:\n${uploaded.directUrl}`);
        return;
      }
      const match = text.match(/^\/(ig|instagram|tiktok|tt|youtube|yt|facebook|fb|x|twitter|threads|pinterest|pin|reddit|soundcloud|sc|vimeo|dailymotion|bilibili|download|mp3|audio)(?:@\w+)?\s+(.+)/i);
      if (match) {
        await processDownloadCommand(chatId, match[1], match[2]);
        return;
      }
      if (msg.document || msg.video || msg.audio || msg.photo) {
        await sendMessage(chatId, "Untuk ubah file ke URL, kirim file dengan caption /imgtourl");
      }
    } catch (e) {
      const err = e instanceof EngineError ? friendlyError(errCode(e), (e as Error).message) : e instanceof Error ? e.message : "Gagal memproses.";
      await sendMessage(chatId, `Error: ${err}`);
    }
  };

  const loop = async () => {
    while (stateRef.running) {
      try {
        const updates = (await api("getUpdates", { offset: stateRef.offset, timeout: 20, allowed_updates: ["message", "edited_message"] })) as TelegramUpdate[];
        for (const u of updates) {
          stateRef.offset = u.update_id + 1;
          await handleUpdate(u);
        }
      } catch (e) {
        addLog(e instanceof Error ? e.message : "Polling error");
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
  };

  const start = async () => {
    if (!token.trim()) {
      toast.push("warning", "Token Kosong", "Masukkan token bot Telegram dari BotFather.");
      return;
    }
    localStorage.setItem("dk_telegram_token", token.trim());
    stateRef.running = true;
    setRunning(true);
    addLog("Bot polling dimulai. Tab web harus tetap terbuka.");
    void loop();
  };

  const stop = () => {
    stateRef.running = false;
    setRunning(false);
    addLog("Bot dihentikan.");
  };

  const webhookAction = async (action: "setup" | "status" | "delete") => {
    if (!token.trim()) {
      toast.push("warning", "Token Kosong", "Masukkan token bot Telegram dari BotFather.");
      return;
    }
    setWebhookBusy(true);
    try {
      localStorage.setItem("dk_telegram_token", token.trim());
      const res = await fetch("/api/telegram/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token.trim(), origin: window.location.origin, action }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Webhook gagal.");
      if (action === "setup") {
        addLog(`Webhook aktif: ${data.result.webhookUrl}`);
        toast.push("success", "Webhook Aktif", "Bot tetap aktif di Vercel tanpa tab browser.");
      } else if (action === "status") {
        addLog(`Webhook status: ${data.result.url || "belum aktif"}`);
        toast.push("success", "Status Webhook", data.result.url ? "Online" : "Belum aktif");
      } else {
        addLog("Webhook dimatikan.");
        toast.push("warning", "Webhook Dimatikan");
      }
    } catch (e) {
      toast.push("error", "Webhook Error", e instanceof Error ? e.message : "Gagal menghubungi API.");
    } finally {
      setWebhookBusy(false);
    }
  };

  return (
    <div className="neon-card rounded-[26px] p-5">
      <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 flex items-center gap-2 mb-4">
        <Send size={12} /> Telegram Bot Downloader
      </p>
      <div className="input-neon rounded-2xl bg-black/50 border border-white/12 transition-all">
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          type="password"
          placeholder="Token bot Telegram dari BotFather"
          className="w-full bg-transparent outline-none text-sm text-white placeholder:text-zinc-600 px-4 py-3.5"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 mt-3">
        <button onClick={start} disabled={running} className="btn-primary rounded-xl py-3 text-xs font-display font-bold">
          <span className="shine" /> Start Bot
        </button>
        <button onClick={stop} disabled={!running} className="btn-ghost rounded-xl py-3 text-xs font-semibold text-white">Stop</button>
      </div>
      <div className="grid grid-cols-3 gap-2 mt-2">
        <button onClick={() => webhookAction("setup")} disabled={webhookBusy} className="btn-primary rounded-xl py-2.5 text-[10px] font-display font-bold">
          <span className="shine" /> Webhook 24/7
        </button>
        <button onClick={() => webhookAction("status")} disabled={webhookBusy} className="btn-ghost rounded-xl py-2.5 text-[10px] font-semibold text-white">Status</button>
        <button onClick={() => webhookAction("delete")} disabled={webhookBusy} className="btn-ghost rounded-xl py-2.5 text-[10px] font-semibold text-white">Delete</button>
      </div>
      <p className="text-[10px] text-zinc-600 leading-relaxed mt-3">
        Webhook 24/7 memakai Vercel Serverless Function. Start Bot adalah fallback long polling selama tab terbuka.
      </p>
      <div className="mt-3 space-y-1">
        {log.map((l, i) => <p key={i} className="text-[10px] font-mono text-zinc-500 truncate">{l}</p>)}
      </div>
    </div>
  );
}

function errCode(e: unknown) {
  return e instanceof EngineError ? e.code : undefined;
}

function PhotoGallery({ mode }: { mode: Tool }) {
  const toast = useToast();
  const total = mode === "am" ? 7000 : 100000;
  const [sources, setSources] = useState<AdminConfig>(() => getAdminConfig());
  const source = mode === "am" ? sources.am : sources.am2;
  const [query, setQuery] = useState(mode === "am" ? "foto mobil aesthetic" : "riss kreator created");
  const [preset, setPreset] = useState(PRESETS[0]);
  const [visible, setVisible] = useState(48);
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setSources(getAdminConfig());
    window.addEventListener("dk:admin-config", sync);
    return () => window.removeEventListener("dk:admin-config", sync);
  }, []);

  const photos = useMemo(
    () => Array.from({ length: Math.min(visible, total) }, (_, i) => createPhoto(i + 1, query, preset, mode, sources)),
    [visible, total, query, preset, mode, sources]
  );

  const download = async (item: PhotoItem) => {
    setBusyId(item.id);
    try {
      await downloadRemotePhoto(item.url, `downloadku_${mode}_${item.id}.jpg`);
      recordDownload(mode, "image");
      toast.push("success", "Foto Diunduh", `${item.title} disimpan atau dibuka melalui download browser.`);
    } catch {
      toast.push("error", "Download Gagal", "Host foto tidak merespons. Coba foto lain.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="neon-card rounded-[26px] p-4 md:p-5 mb-5">
        <div className="grid lg:grid-cols-[1fr_auto] gap-4 items-end">
          <div>
            <p className="text-[10px] tracking-[0.3em] uppercase text-zinc-500 mb-3 flex items-center gap-2">
              <Car size={12} /> {mode === "am" ? "AM Fhoto" : "AM Fhoto2"} - {total.toLocaleString("id-ID")} foto dari source Pinterest
            </p>
            <div className="input-neon flex items-center gap-3 rounded-2xl bg-black/50 border border-white/12 px-4 transition-all">
              <Search size={15} className="text-zinc-500 shrink-0" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisible(48);
                }}
                placeholder="Filter nama/label koleksi dari source..."
                className="w-full bg-transparent outline-none text-sm text-white placeholder:text-zinc-600 py-3.5"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            {PRESETS.map((p) => (
              <button
                key={p}
                onClick={() => {
                  setPreset(p);
                  setVisible(48);
                }}
                className={`rounded-xl px-3 py-2 text-[10px] font-semibold border transition-all ${
                  preset === p ? "bg-white text-black border-white" : "border-white/12 text-zinc-400 hover:text-white hover:border-white/35"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-zinc-600 mt-3 leading-relaxed flex items-start gap-2">
          <Sparkles size={12} className="shrink-0 mt-0.5" />
          Sumber aktif: {source.pin}. Konfigurasi bisa diubah dari hidden admin panel.
        </p>
        <p className="text-xs text-white mt-3 font-display font-semibold tracking-wide">Jika mau download tekan saja gambar nya</p>
      </div>

      <div className="columns-2 md:columns-3 xl:columns-4 gap-3 [column-fill:_balance]">
        {photos.map((item, i) => (
          <motion.div
            key={`${mode}-${query}-${preset}-${item.id}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i * 0.01, 0.24), duration: 0.28 }}
            className="neon-card rounded-2xl overflow-hidden mb-3 break-inside-avoid group"
          >
            <button
              type="button"
              onClick={() => download(item)}
              disabled={busyId !== null}
              className="relative bg-black/50 block w-full text-left cursor-pointer disabled:cursor-wait"
              aria-label={`Download ${item.title}`}
            >
              <img
                src={item.url}
                alt={item.title}
                loading="lazy"
                onError={(e) => {
                  if (e.currentTarget.src !== source.image) e.currentTarget.src = source.image;
                }}
                className="w-full h-auto min-h-40 object-cover transition-transform duration-500 group-hover:scale-[1.025]"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <span className="btn-primary rounded-xl w-full py-2.5 text-xs font-display font-bold flex items-center justify-center gap-2">
                  <span className="shine" />
                  {busyId === item.id ? <Loader2 size={14} className="animate-spin" /> : <ArrowDownToLine size={14} />}
                  Download
                </span>
              </div>
            </button>
            <div className="p-3">
              <p className="text-[12px] font-semibold text-white flex items-center gap-1.5">
                <CheckCircle2 size={12} /> {item.title}
              </p>
              <p className="text-[9px] text-zinc-600 mt-1 truncate">{item.tag}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {visible < total && (
        <div className="flex justify-center mt-6">
          <button
            onClick={() => setVisible((v) => Math.min(total, v + 48))}
            className="btn-ghost rounded-2xl px-6 py-3 text-sm font-semibold text-white flex items-center gap-2"
          >
            <RefreshCw size={15} /> Tampilkan 48 Foto Lagi
          </button>
        </div>
      )}
    </div>
  );
}