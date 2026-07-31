import { handleTelegramUpdate } from "../_lib/telegram";
import { json } from "../_lib/cobalt";

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") return json(res, 200, { ok: true, status: "DownloadKu Bot webhook" });
  const token = String(req.query?.token || process.env.DOWNLOADKU_BOT_TOKEN || "");
  if (!token) return json(res, 401, { ok: false, error: "Missing bot token" });
  try {
    await handleTelegramUpdate(token, req.body || {});
    return json(res, 200, { ok: true });
  } catch (e) {
    console.error("DownloadKu Telegram webhook error", e);
    return json(res, 200, { ok: true, handled: false });
  }
}