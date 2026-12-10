const { readJson, writeJson } = require("./store");

const LOG_FILE = "sms-log.json";

function appendLog(entry) {
  const data = readJson(LOG_FILE, { items: [] });
  data.items.unshift(entry);
  data.items = data.items.slice(0, 500);
  writeJson(LOG_FILE, data);
}

function digits(phone) {
  let n = String(phone || "").replace(/\D/g, "");
  if (n.length === 10 && n.startsWith("0")) n = "38" + n;
  if (n.length === 11 && n.startsWith("80")) n = "3" + n;
  return n;
}

async function sendSms(opts) {
  const to = digits(opts.to);
  const text = String(opts.text || "").trim();
  if (!to || !text) return { ok: false, error: "Потрібні номер і текст" };
  const provider = (process.env.SMS_PROVIDER || "stub").toLowerCase();
  const entry = {
    id: "sms-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
    at: new Date().toISOString(),
    provider,
    to,
    text,
    status: "queued",
    error: null,
  };
  if (provider === "turbosms" && process.env.TURBOSMS_TOKEN) {
    try {
      const res = await fetch("https://api.turbosms.ua/message/send.json", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + process.env.TURBOSMS_TOKEN,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipients: [to],
          sms: { sender: process.env.TURBOSMS_SENDER || "Stupeni", text },
        }),
      });
      const body = await res.text();
      if (!res.ok) {
        entry.status = "error";
        entry.error = body.slice(0, 500);
        appendLog(entry);
        return { ok: false, error: entry.error, entry };
      }
      entry.status = "sent";
      appendLog(entry);
      return { ok: true, entry };
    } catch (err) {
      entry.status = "error";
      entry.error = String(err.message || err);
      appendLog(entry);
      return { ok: false, error: entry.error, entry };
    }
  }
  entry.status = "stub";
  appendLog(entry);
  return { ok: true, stub: true, entry };
}

module.exports = { sendSms };
