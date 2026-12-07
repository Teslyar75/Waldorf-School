// Огляд адмінки: швидкий пошук по контенту, стрічка останніх змін, перевірки стану.
const express = require('express');
const path = require('path');
const fs = require('fs');
const { readJson, BACKUP_DIR } = require('../store');
const trash = require('../trash');

const ROOT = path.join(__dirname, '..', '..');

function list(file) {
  try {
    const d = readJson(file, { items: [] });
    return Array.isArray(d.items) ? d.items : [];
  } catch (e) {
    return [];
  }
}

/** Виправляє типову «кракозябру» (UTF-8, прочитаний як cp1251) у назвах файлів. */
function fixMojibake(v) {
  const t = String(v || '');
  if (!/[\u00C0-\u00FF\u0400-\u04FF]/.test(t)) return t;
  if (!/Ð|Ñ/.test(t)) return t;
  try {
    const buf = Buffer.from(t, 'latin1');
    const decoded = buf.toString('utf8');
    if (decoded.includes('\uFFFD')) return t;
    return decoded;
  } catch (e) {
    return t;
  }
}

function strip(html) {
  return String(html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}

function pick(haystack, needle) {
  return String(haystack || '').toLowerCase().includes(needle);
}

function pageMtime(urlPath) {
  try {
    let p = String(urlPath || '/').split('?')[0];
    if (p.endsWith('/')) p += 'index.html';
    if (!p.endsWith('.html')) return null;
    const fp = path.join(ROOT, p);
    if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) return null;
    return fs.statSync(fp).mtime.toISOString();
  } catch (e) {
    return null;
  }
}

function searchContent(q, limit) {
  const max = limit || 40;
  const needle = String(q || '').trim().toLowerCase();
  if (needle.length < 2) return [];
  const out = [];
  const push = (item) => { if (out.length < max) out.push(item); };

  let pages = [];
  try { pages = require('../content').listPages(); } catch (e) { pages = []; }
  for (const p of pages) {
    if (pick(p.title, needle) || pick(p.path, needle)) {
      push({ kind: 'page', title: p.title, subtitle: p.path, tab: 'editor', path: p.path, updatedAt: pageMtime(p.path) });
    }
  }

  for (const n of list('news.json')) {
    if (pick(n.title, needle) || pick(n.excerpt, needle) || pick(strip(n.body), needle)) {
      push({ kind: 'news', title: n.title, subtitle: n.status === 'draft' ? 'чернетка' : 'новина', tab: 'news', id: n.id, updatedAt: n.updatedAt || n.date });
    }
  }

  for (const s of list('staff.json')) {
    if (pick(s.name, needle) || pick(s.role, needle) || pick(s.qualification, needle)) {
      push({ kind: 'staff', title: s.name, subtitle: s.role || 'педагог', tab: 'staff', id: s.id, image: s.photo });
    }
  }

  for (const m of list('media.json')) {
    if (pick(m.title, needle) || pick(m.caption, needle) || pick(m.url, needle)) {
      push({ kind: 'media', title: fixMojibake(m.title) || m.url, subtitle: m.document ? 'документ' : 'фото', tab: 'media', id: m.id, image: m.url });
    }
  }

  for (const b of list('books.json')) {
    if (pick(b.title, needle) || pick(b.author, needle) || pick(b.description, needle)) {
      push({ kind: 'book', title: b.title, subtitle: b.author || 'книга', tab: 'books', id: b.id, image: b.cover });
    }
  }

  for (const d of list('documents.json')) {
    if (pick(d.title, needle) || pick(d.section, needle) || pick(d.note, needle)) {
      push({ kind: 'document', title: d.title, subtitle: d.section || 'документ', tab: 'documents', id: d.id });
    }
  }

  for (const d of list('screens-learning.json')) {
    if (pick(d.title, needle) || pick(d.short, needle) || pick(strip(d.detail), needle)) {
      push({ kind: 'material', title: d.title, subtitle: d.kind || 'матеріал', tab: 'screens', id: d.id, image: d.image });
    }
  }

  for (const c of list('clubs.json')) {
    if (pick(c.title, needle) || pick(c.short, needle) || pick(c.leader, needle)) {
      push({ kind: 'club', title: c.title, subtitle: c.kind || 'гурток', tab: 'clubs', id: c.id, image: c.image });
    }
  }

  for (const e of list('events.json')) {
    if (pick(e.title, needle) || pick(e.season, needle) || pick(strip(e.description), needle)) {
      push({ kind: 'event', title: e.title, subtitle: e.season || 'подія', tab: 'events', id: e.id, image: e.image });
    }
  }

  for (const sc of list('schools.json')) {
    if (pick(sc.title, needle) || pick(sc.country, needle) || pick(sc.description, needle)) {
      push({ kind: 'school', title: sc.title, subtitle: sc.country || 'школа світу', tab: 'schools', id: sc.id, image: sc.image });
    }
  }

  return out;
}

function recentChanges(limit) {
  const max = limit || 12;
  const rows = [];
  const add = (kind, items, titleOf, subtitleOf, tab, dateOf) => {
    for (const it of items) {
      const date = dateOf ? dateOf(it) : (it.updatedAt || it.createdAt);
      if (!date) continue;
      const t = Date.parse(date);
      if (!Number.isFinite(t)) continue;
      rows.push({ kind, title: titleOf(it), subtitle: subtitleOf(it), tab, id: it.id, at: new Date(t).toISOString() });
    }
  };
  add('news', list('news.json'), (x) => x.title, (x) => (x.status === 'draft' ? 'чернетка' : 'новина'), 'news', (x) => x.updatedAt || x.date);
  add('event', list('events.json'), (x) => x.title, () => 'подія', 'events');
  add('staff', list('staff.json'), (x) => x.name, (x) => x.role || 'педагог', 'staff');
  add('media', list('media.json'), (x) => fixMojibake(x.title) || x.url, () => 'медіа', 'media');
  add('book', list('books.json'), (x) => x.title, () => 'книга', 'books');
  add('document', list('documents.json'), (x) => x.title, () => 'документ', 'documents');
  add('club', list('clubs.json'), (x) => x.title, () => 'гурток', 'clubs');
  add('material', list('screens-learning.json'), (x) => x.title, () => 'матеріал', 'screens');
  rows.sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  return rows.slice(0, max);
}

function healthChecks() {
  const issues = [];
  const media = list('media.json');
  const checkPath = (url) => {
    const u = String(url || '').trim();
    if (!u || /^https?:/i.test(u)) return true;
    const rel = u.replace(/^\.\//, '/').replace(/^\//, '');
    const fp = path.join(ROOT, rel);
    return fp.startsWith(ROOT) && fs.existsSync(fp);
  };

  // Тільки те, що справді ламає сайт: биті посилання на файли
  const brokenMedia = media.filter((m) => !checkPath(m.url));
  if (brokenMedia.length) {
    issues.push({ level: 'warn', text: 'Файлів у медіатеці немає на диску: ' + brokenMedia.length, tab: 'media', action: 'Перевірити' });
  }

  const brokenNews = list('news.json').filter((n) => n.cover && !checkPath(n.cover));
  if (brokenNews.length) {
    issues.push({ level: 'warn', text: 'У новин відсутнє фото обкладинки: ' + brokenNews.length, tab: 'news', action: 'Виправити' });
  }

  // Незаповнені дані — інформаційно, без шуму
  const noPhotoStaff = list('staff.json').filter((s) => s.visible !== false && !s.photo);
  if (noPhotoStaff.length) {
    issues.push({ level: 'info', text: 'Педагогів без фото: ' + noPhotoStaff.length, tab: 'staff', action: 'Додати' });
  }

  const draftNews = list('news.json').filter((n) => n.status === 'draft');
  if (draftNews.length) {
    issues.push({ level: 'info', text: 'Новин у чернетках: ' + draftNews.length, tab: 'news', action: 'Опублікувати' });
  }

  const noCoverBooks = list('books.json').filter((b) => b.visible !== false && !b.cover);
  if (noCoverBooks.length) {
    issues.push({ level: 'info', text: 'Книг без обкладинки: ' + noCoverBooks.length, tab: 'books', action: 'Додати' });
  }

  return issues;
}

function backupList() {
  try {
    if (!fs.existsSync(BACKUP_DIR)) return [];
    const out = [];
    for (const f of fs.readdirSync(BACKUP_DIR)) {
      if (!/\.json$/.test(f) || f.startsWith('CORRUPT-')) continue;
      const m = f.match(/^(.+)\.(\d{4}-\d{2}-\d{2}T[\d-]+Z)\.json$/);
      if (!m) continue;
      const fp = path.join(BACKUP_DIR, f);
      out.push({ file: f, target: m[1] + '.json', at: m[2], size: fs.statSync(fp).size });
    }
    out.sort((a, b) => String(b.file).localeCompare(String(a.file)));
    return out.slice(0, 60);
  } catch (e) {
    return [];
  }
}

function createAdminRouter() {
  const router = express.Router();
  router.get('/search', (req, res) => res.json({ items: searchContent(req.query.q, Number(req.query.limit) || 40) }));
  router.get('/recent', (_req, res) => res.json({ items: recentChanges(12) }));
  router.get('/health', (_req, res) => res.json({ items: healthChecks() }));
  router.get('/trash', (_req, res) => res.json({ items: trash.trashList() }));
  router.post('/trash/restore', (req, res) => {
    const r = trash.trashRestore(String(req.body.id || ''));
    if (!r.ok) return res.status(404).json({ error: r.error });
    res.json(r);
  });
  router.delete('/trash/:id', (req, res) => res.json(trash.trashPurge(req.params.id)));
  router.get('/backups', (_req, res) => res.json({ items: backupList() }));
  return router;
}

module.exports = { createAdminRouter, searchContent, recentChanges, healthChecks, backupList, fixMojibake };
