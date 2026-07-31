import { deleteWebhook, setupWebhook, webhookInfo } from "../_lib/telegram";
import { json } from "../_lib/cobalt";

export default async function handler(req: any, res: any) {
  try {
    const body = req.method === "POST" ? req.body || {} : req.query || {};
    const token = String(body.token || process.env.DOWNLOADKU_BOT_TOKEN || "").trim();
    const action = String(body.action || "setup");
    if (!token) return json(res, 400, { ok: false, error: "Missing Telegram bot token" });
    if (action === "delete") return json(res, 200, { ok: true, result: await deleteWebhook(token) });
    if (action === "status") return json(res, 200, { ok: true, result: await webhookInfo(token) });
    const origin = String(body.origin || req.headers.origin || `https://${req.headers.host}`);
    return json(res, 200, { ok: true, result: await setupWebhook(token, origin) });
  } catch (e) {
    return json(res, 500, { ok: false, error: e instanceof Error ? e.message : "Webhook setup failed" });
  }
}