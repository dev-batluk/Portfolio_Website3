/**
 * Local Telegram long-polling forwarder for testing real Bot updates locally.
 * Run: npm run tg:poll (with TELEGRAM_BOT_TOKEN in .env.local and Next.js dev server running)
 */
import fs from "node:fs";
import path from "node:path";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvLocal();

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET || "";
const PORT = process.env.PORT || "3000";
const LOCAL_WEBHOOK_URL =
  process.env.LOCAL_WEBHOOK_URL || `http://localhost:${PORT}/api/telegram/webhook`;

if (!TOKEN) {
  console.error("TELEGRAM_BOT_TOKEN is not set in .env.local");
  process.exit(1);
}

async function initPoller() {
  try {
    const meRes = await fetch(`https://api.telegram.org/bot${TOKEN}/getMe`);
    const meJson = await meRes.json();
    if (meJson?.ok && meJson?.result) {
      console.log(
        `Bot connected: @${meJson.result.username ?? "unknown"} (${meJson.result.first_name ?? ""})`,
      );
    }

    await fetch(
      `https://api.telegram.org/bot${TOKEN}/deleteWebhook?drop_pending_updates=false`,
    );
  } catch (err) {
    console.warn("Initial Telegram handshake warning:", err);
  }
}

async function poll() {
  await initPoller();

  let offset = 0;
  console.log(`AFINA Telegram local poller started -> ${LOCAL_WEBHOOK_URL}`);

  while (true) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${TOKEN}/getUpdates?timeout=25&offset=${offset}`,
      );
      const data = await res.json();

      if (data?.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          const fwdRes = await fetch(LOCAL_WEBHOOK_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(WEBHOOK_SECRET
                ? { "x-telegram-bot-api-secret-token": WEBHOOK_SECRET }
                : {}),
            },
            body: JSON.stringify(update),
          });
          console.log(
            `Forwarded update #${update.update_id} -> HTTP ${fwdRes.status}`,
          );
        }
      }
    } catch (err) {
      console.error("Poll error:", err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

void poll();
