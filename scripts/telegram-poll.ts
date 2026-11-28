/**
 * Local Telegram long-polling forwarder for testing both Client & Admin bots locally.
 * Run: npm run tg:poll (with bot tokens in .env.local and Next.js dev server running)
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

const PORT = process.env.PORT || "3000";

const bots = [
  {
    label: "client",
    token: process.env.TELEGRAM_BOT_TOKEN || "",
    secret: process.env.TELEGRAM_WEBHOOK_SECRET || "",
    webhookUrl:
      process.env.LOCAL_WEBHOOK_URL || `http://localhost:${PORT}/api/telegram/webhook`,
  },
  {
    label: "admin",
    token: process.env.TELEGRAM_ADMIN_BOT_TOKEN || "",
    secret:
      process.env.TELEGRAM_ADMIN_WEBHOOK_SECRET ||
      process.env.TELEGRAM_WEBHOOK_SECRET ||
      "",
    webhookUrl:
      process.env.LOCAL_ADMIN_WEBHOOK_URL ||
      `http://localhost:${PORT}/api/telegram/admin-webhook`,
  },
].filter((b) => Boolean(b.token));

if (bots.length === 0) {
  console.error(
    "Neither TELEGRAM_BOT_TOKEN nor TELEGRAM_ADMIN_BOT_TOKEN is set in .env.local",
  );
  process.exit(1);
}

void Promise.all(
  bots.map(async (bot) => {
    try {
      const meRes = await fetch(`https://api.telegram.org/bot${bot.token}/getMe`);
      const meJson = await meRes.json();
      if (meJson?.ok && meJson?.result) {
        console.log(
          `[${bot.label}] Bot connected: @${meJson.result.username ?? "unknown"} (${meJson.result.first_name ?? ""})`,
        );
      }

      await fetch(
        `https://api.telegram.org/bot${bot.token}/deleteWebhook?drop_pending_updates=false`,
      );
    } catch (err) {
      console.warn(`[${bot.label}] Initial Telegram handshake warning:`, err);
    }

    let offset = 0;
    console.log(`[${bot.label}] Local poller started -> ${bot.webhookUrl}`);

    while (true) {
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${bot.token}/getUpdates?timeout=25&offset=${offset}`,
        );
        const data = await res.json();

        if (data?.ok && Array.isArray(data.result)) {
          for (const update of data.result) {
            offset = update.update_id + 1;
            const fwdRes = await fetch(bot.webhookUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                ...(bot.secret
                  ? { "x-telegram-bot-api-secret-token": bot.secret }
                  : {}),
              },
              body: JSON.stringify(update),
            });
            console.log(
              `[${bot.label}] Forwarded update #${update.update_id} -> HTTP ${fwdRes.status}`,
            );
          }
        }
      } catch (err) {
        console.error(`[${bot.label}] Poll error:`, err);
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }),
);
