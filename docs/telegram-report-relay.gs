/**
 * MusePrime Free Direct Report -> Telegram Relay (Google Apps Script)
 *
 * 60-Second Setup (100% Free Forever, Zero Credit Card, Zero Secrets in Repo):
 * 1. Create a Telegram bot via @BotFather -> copy BOT_TOKEN.
 * 2. Message @userinfobot (or your bot) -> copy your numeric CHAT_ID.
 * 3. Go to https://script.google.com -> New Project -> paste this entire file.
 * 4. Replace BOT_TOKEN and CHAT_ID below.
 * 5. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 6. Copy the resulting https://script.google.com/macros/s/.../exec URL
 *    and save it in GitHub Repo Settings -> Secrets -> Actions as:
 *      MUSEPRIME_REPORT_WEBHOOK_URL
 */

const BOT_TOKEN = "PASTE_YOUR_TELEGRAM_BOT_TOKEN_HERE";
const CHAT_ID = "PASTE_YOUR_TELEGRAM_CHAT_ID_HERE";

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const kind = data.kind === "feature" ? "✨ Feature Idea" : "🐞 Bug Report";
    const title = String(data.title || "MusePrime User Report").slice(0, 180);
    const details = String(data.details || "(No details)").slice(0, 1800);
    const contact = String(data.contact || "Anonymous").slice(0, 120);
    const appVer = String(data.appVersion || "unknown").slice(0, 40);
    const platform = String(data.platform || "unknown").slice(0, 40);
    const diag = String(data.diagnostics || "").slice(0, 800);

    const text =
      `${kind}\n` +
      `━━━━━━━━━━━━━━\n` +
      `📌 ${title}\n\n` +
      `📝 ${details}\n\n` +
      `👤 Contact: ${contact}\n` +
      `📱 Platform: ${platform} · v${appVer}\n` +
      `━━━━━━━━━━━━━━\n` +
      `${diag}`;

    const tgUrl = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
    UrlFetchApp.fetch(tgUrl, {
      method: "post",
      contentType: "application/json",
      payload: JSON.stringify({
        chat_id: CHAT_ID,
        text: text,
        disable_web_page_preview: true,
      }),
      muteHttpExceptions: true,
    });

    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
      ContentService.MimeType.JSON
    );
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, error: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  }
}
