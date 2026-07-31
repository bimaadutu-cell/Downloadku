/* DownloadKu Telegram bot serverless webhook — Developed by BimzOfficial */
import { ApiError, getDownloadOptions, sanitizeUrl } from "./cobalt";

type BotMode = "auto" | "video" | "audio";
const chatMode = new Map<number, { mode: BotMode; platform: string; at: number }>();

function apiUrl(token: string, method: string) {
  return `https://api.telegram.org/bot${token}/${method}`;
}

async function tg(token: string, method: string, body: Record<string, unknown>) {
  const res = await fetch(apiUrl(token, method), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(data.description || `Telegram ${method} failed`);
  return data.result;
}

const mainText = `👋 Welcome to DownloadKu Bot!\n\nThank you for choosing DownloadKu.\n\nDownloadKu allows you to download videos and audio from multiple social media platforms quickly, securely, and in the highest quality available.\n\nPlease select one of the services below to get started.\n\n━━━━━━━━━━━━━━━━━━━━━━\n\n📥 DOWNLOADKU BOT\n\nChoose Your Downloader\n\n🟢 Bot Status: Online\n\nDeveloped by BimzOfficial`;

const mainKeyboard = {
  inline_keyboard: [
    [{ text: "Instagram Downloader", callback_data: "svc:instagram:video" }, { text: "TikTok Downloader", callback_data: "svc:tiktok:video" }],
    [{ text: "YouTube Video", callback_data: "svc:youtube:video" }, { text: "YouTube Music", callback_data: "svc:ytmusic:audio" }],
    [{ text: "Snapchat Downloader", callback_data: "svc:snapchat:video" }, { text: "Pinterest Downloader", callback_data: "svc:pinterest:auto" }],
    [{ text: "Blibli Downloader", callback_data: "svc:blibli:video" }, { text: "SnackVideo Downloader", callback_data: "svc:snackvideo:video" }],
    [{ text: "File to URL (/imgtourl)", callback_data: "svc:imgtourl:auto" }],
  ],
};

function serviceName(id: string) {
  const names: Record<string, string> = {
    instagram: "Instagram Downloader",
    tiktok: "TikTok Downloader",
    youtube: "YouTube Video",
    ytmusic: "YouTube Music",
    snapchat: "Snapchat Downloader",
    pinterest: "Pinterest Downloader",
    blibli: "Blibli Downloader",
    snackvideo: "SnackVideo Downloader",
    imgtourl: "File to URL",
  };
  return names[id] || "DownloadKu Downloader";
}

function promptText(platform: string, mode: BotMode) {
  if (platform === "imgtourl") return `📤 File to URL\n\nSend a photo, video, or audio with caption /imgtourl.\n\n🏠 Back to Main Menu`;
  const action = mode === "audio" ? "Download MP3" : platform === "pinterest" ? "Download" : "Download Video";
  return `📥 ${serviceName(platform)}\n\nEnter ${platform === "ytmusic" ? "YouTube" : serviceName(platform).replace(" Downloader", "")} URL\n\n${action}\n\nUse the button below to return.`;
}

async function sendMain(token: string, chatId: number) {
  await tg(token, "sendMessage", { chat_id: chatId, text: mainText, reply_markup: mainKeyboard });
}

async function answer(token: string, callbackId: string) {
  await tg(token, "answerCallbackQuery", { callback_query_id: callbackId }).catch(() => null);
}

function modeFromCommand(cmd: string): BotMode {
  if (/mp3|audio|music|ytmusic/i.test(cmd)) return "audio";
  return "video";
}

async function sendDownloadResult(token: string, chatId: number, url: string, mode: BotMode) {
  const status = await tg(token, "sendMessage", { chat_id: chatId, text: "⏳ Processing your link with DownloadKu..." });
  const result = await getDownloadOptions(url, mode === "auto" ? "auto" : mode);
  const buttons: Array<Array<Record<string, string>>> = [];
  if (result.video) buttons.push([{ text: "▶ Download Video", url: result.video }]);
  if (result.audio) buttons.push([{ text: "🎵 Download Audio", url: result.audio }]);
  if (result.photo) buttons.push([{ text: "🖼 Download Photo", url: result.photo }]);
  buttons.push([{ text: "🔄 Download Again", callback_data: `svc:${result.platform.id}:${mode}` }, { text: "🏠 Back to Main Menu", callback_data: "menu" }]);
  const text = `✅ Download ready\n\nPlatform: ${result.platform.name}\nQuality: highest available\n\nDeveloped by BimzOfficial`;
  await tg(token, "editMessageText", { chat_id: chatId, message_id: status.message_id, text, reply_markup: { inline_keyboard: buttons } });
}

function directTmpUrl(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname === "tmpfiles.org" && !u.pathname.startsWith("/dl/")) return `${u.origin}/dl${u.pathname}`;
  } catch {
    /* ignore */
  }
  return url;
}

async function uploadTelegramFile(token: string, msg: any) {
  const photo = Array.isArray(msg.photo) ? msg.photo[msg.photo.length - 1] : null;
  const media = msg.document || msg.video || msg.audio || msg.voice || photo;
  if (!media?.file_id) throw new Error("Send a photo/video/audio with caption /imgtourl.");
  const info = await tg(token, "getFile", { file_id: media.file_id });
  const fileUrl = `https://api.telegram.org/file/bot${token}/${info.file_path}`;
  const blob = await fetch(fileUrl).then((r) => r.blob());
  const ext = String(info.file_path || "file.bin").split(".").pop() || "bin";
  const form = new FormData();
  form.append("file", blob, `Downloadku_telegram.${ext}`);
  const uploaded = await fetch("https://tmpfiles.org/api/v1/upload", { method: "POST", body: form }).then((r) => r.json());
  if (uploaded.status !== "success") throw new Error("Upload to URL failed.");
  return directTmpUrl(uploaded.data.url);
}

export async function handleTelegramUpdate(token: string, update: any) {
  const cb = update.callback_query;
  if (cb?.message?.chat?.id) {
    const chatId = cb.message.chat.id;
    const data = String(cb.data || "");
    await answer(token, cb.id);
    if (data === "menu") {
      await sendMain(token, chatId);
      return;
    }
    const svc = data.match(/^svc:([^:]+):([^:]+)$/);
    if (svc) {
      const platform = svc[1];
      const mode = svc[2] as BotMode;
      chatMode.set(chatId, { mode, platform, at: Date.now() });
      await tg(token, "sendMessage", {
        chat_id: chatId,
        text: promptText(platform, mode),
        reply_markup: { inline_keyboard: [[{ text: "🏠 Back to Main Menu", callback_data: "menu" }]] },
      });
    }
    return;
  }

  const msg = update.message || update.edited_message;
  if (!msg?.chat?.id) return;
  const chatId = msg.chat.id;
  const text = String(msg.text || msg.caption || "").trim();

  if (/^\/start/i.test(text)) {
    await sendMain(token, chatId);
    return;
  }
  if (/^\/help/i.test(text)) {
    await tg(token, "sendMessage", { chat_id: chatId, text: "Use the buttons in /start. Commands also work: /ig URL, /tiktok URL, /youtube URL, /mp3 URL, /imgtourl as file caption." });
    return;
  }
  if (/^\/imgtourl/i.test(text)) {
    const url = await uploadTelegramFile(token, msg);
    await tg(token, "sendMessage", { chat_id: chatId, text: `✅ URL DownloadKu:\n${url}` });
    return;
  }
  if (msg.document || msg.video || msg.audio || msg.photo) {
    await tg(token, "sendMessage", { chat_id: chatId, text: "For File to URL, send media with caption /imgtourl." });
    return;
  }

  const command = text.match(/^\/(ig|instagram|tiktok|tt|youtube|yt|ytmusic|music|snapchat|pinterest|pin|blibli|snackvideo|facebook|fb|x|twitter|threads|reddit|soundcloud|sc|vimeo|dailymotion|bilibili|download|mp3|audio)(?:@\w+)?\s+(.+)/i);
  if (command) {
    await sendDownloadResult(token, chatId, sanitizeUrl(command[2]), modeFromCommand(command[1]));
    return;
  }
  try {
    const modeState = chatMode.get(chatId);
    await sendDownloadResult(token, chatId, sanitizeUrl(text), modeState?.mode || "auto");
  } catch (e) {
    if (e instanceof ApiError && e.code === "empty_url") await tg(token, "sendMessage", { chat_id: chatId, text: "Empty URL. Please enter a supported link." });
    else await tg(token, "sendMessage", { chat_id: chatId, text: "Invalid URL. Please enter a supported link." });
  }
}

export async function setupWebhook(token: string, origin: string) {
  const webhookUrl = `${origin.replace(/\/$/, "")}/api/telegram/webhook?token=${encodeURIComponent(token)}`;
  await tg(token, "setWebhook", {
    url: webhookUrl,
    allowed_updates: ["message", "edited_message", "callback_query"],
    drop_pending_updates: false,
  });
  return { webhookUrl, me: await tg(token, "getMe", {}) };
}

export async function deleteWebhook(token: string) {
  await tg(token, "deleteWebhook", { drop_pending_updates: false });
  return await tg(token, "getWebhookInfo", {});
}

export async function webhookInfo(token: string) {
  return await tg(token, "getWebhookInfo", {});
}