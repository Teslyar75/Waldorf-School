const { readJson, writeJson } = require("./store");

const FILE = "tuition-access.json";
const SOURCE_RE = /<h2[^>]*>\s*Вартість навчання та додаткові послуги\s*<\/h2>[\s\S]*?(?=<h2[\s>]|$)/i;
const PUBLIC_RE = /<section class="st-tsec">\s*<h3>\s*Вартість навчання та додаткові послуги\s*<\/h3>[\s\S]*?<\/section>/gi;
const NOTE = "Це повідомлення продубльовано на телефон і пошту.";

function load() {
  const data = readJson(FILE, { ips: [] });
  if (!Array.isArray(data.ips)) data.ips = [];
  return data;
}

function clientIp(req) {
  const raw = typeof req === "string" ? req : (req && (req.ip || (req.socket && req.socket.remoteAddress))) || "";
  let ip = String(raw).trim().replace(/^::ffff:/, "");
  if (ip === "::1") ip = "127.0.0.1";
  return ip;
}

function allowed(req) {
  const ip = clientIp(req);
  if (!ip) return false;
  return load().ips.includes(ip);
}

function forget(req) {
  const ip = clientIp(req);
  const data = load();
  const before = data.ips.length;
  if (ip) data.ips = data.ips.filter((item) => item !== ip);
  writeJson(FILE, data);
  return { ip, cleared: before !== data.ips.length };
}

function remember(req) {
  const ip = clientIp(req);
  if (!ip) return "";
  const data = load();
  if (!data.ips.includes(ip)) data.ips.push(ip);
  writeJson(FILE, data);
  return ip;
}

function pageBody() {
  try {
    const pages = readJson("pages.json", { items: [] });
    const page = (pages.items || []).find((p) => p.slug === "vstup");
    return (page && page.body) || "";
  } catch {
    return "";
  }
}

function sourceSection() {
  const match = pageBody().match(SOURCE_RE);
  return match ? match[0] : "";
}

function stripSource(html) {
  return String(html || "").replace(SOURCE_RE, "");
}

function stripPublic(html) {
  return stripSource(html).replace(PUBLIC_RE, "");
}

function plainNotice() {
  const section = sourceSection();
  const text = section
    .replace(/<h2[^>]*>[\s\S]*?<\/h2>/i, "")
    .replace(/<h3[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n• ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return text ? text + "\n\n" + NOTE : NOTE;
}

function tuitionInner() {
  const section = sourceSection();
  return section.replace(/^<h2[^>]*>[\s\S]*?<\/h2>/i, "").trim();
}
function cardLead() {
  return '<div class="st-tuition" data-tuition="1"><h3>Вартість навчання та додаткові послуги</h3>' + tuitionInner() + '</div><!--/st-tuition-->';
}
function sectionHtml() {
  return '<div class="st-tuition" data-tuition="1"><h3>Вартість навчання та додаткові послуги</h3>' + tuitionInner() + "</div>";
}

function placedSection() {
  const section = sourceSection();
  const inner = section.replace(/^<h2[^>]*>[\s\S]*?<\/h2>/i, "").trim();
  return '<h2>Вартість навчання та додаткові послуги</h2><div data-tuition-slot="1">' + inner + "</div>";
}
module.exports = { allowed, remember, forget, clientIp, stripSource, stripPublic, plainNotice, sectionHtml, placedSection, cardLead };
