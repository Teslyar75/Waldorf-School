const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readJson, writeJson } = require('../store');

const FILE = 'events.json';
function cleanPos(v) {
  const s = String(v || "").replace(/[^0-9.% ]/g, " ").replace(/\s+/g, " ").trim();
  return /^\d{1,3}% \d{1,3}%$/.test(s) ? s : "";
}


function load() {
  return readJson(FILE, { items: [] });
}

function save(data) {
  writeJson(FILE, data);
}

function publicList() {
  return load()
    .items.filter((e) => e.published !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

// Слайдшоу «Ритм року»: підмножина подій календаря з власним порядком.
function isRhythmEligible(e) {
  return e.showInRhythm !== false && e.type !== 'vacation' && e.type !== 'epoch';
}

function hasRhythmOrder(e) {
  return Number.isFinite(Number(e.rhythmOrder));
}

function rhythmCompare(a, b) {
  const ar = hasRhythmOrder(a);
  const br = hasRhythmOrder(b);
  if (ar && br) return Number(a.rhythmOrder) - Number(b.rhythmOrder);
  if (ar) return -1;
  if (br) return 1;
  return (a.order ?? 0) - (b.order ?? 0);
}

function rhythmList() {
  return load()
    .items.filter((e) => e.published !== false && isRhythmEligible(e))
    .sort(rhythmCompare);
}

/** Призначає rhythmOrder слайдам, які його ще не мають (нові події — у кінець). */
function normalizeRhythmOrder() {
  const data = load();
  const slides = data.items.filter(isRhythmEligible);
  const assigned = slides.filter(hasRhythmOrder).sort(rhythmCompare);
  const unassigned = slides
    .filter((e) => !hasRhythmOrder(e))
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  if (!unassigned.length) return;
  let next = assigned.length ? Math.max(...assigned.map((e) => Number(e.rhythmOrder))) + 1 : 0;
  unassigned.forEach((e) => { e.rhythmOrder = next++; });
  save(data);
}

function nextRhythmOrder(items, excludeId) {
  const nums = items
    .filter((e) => isRhythmEligible(e) && e.id !== excludeId)
    .map((e) => Number(e.rhythmOrder))
    .filter(Number.isFinite);
  return nums.length ? Math.max(...nums) + 1 : 0;
}


function normImageUrl(u) {
  return String(u || '').replace(/\\/g, '/').replace(/^(\.\.\/|\.\/)+/, '/').replace(/\?.*$/, '');
}

function storeImageUrl(u) {
  const n = normImageUrl(u);
  if (/^https?:\/\//i.test(u)) return String(u);
  return n.startsWith('/') ? n : '/' + n.replace(/^\/+/, '');
}

function syncImage(prevSrc, nextSrc, titleHint) {
  if (!prevSrc || !nextSrc) return false;
  const data = load();
  const prev = normImageUrl(prevSrc);
  const next = storeImageUrl(nextSrc);
  const candidates = data.items.filter((e) => normImageUrl(e.image) === prev);
  if (!candidates.length) return false;
  let targets = candidates;
  const hint = String(titleHint || '').toLowerCase().trim();
  if (hint && candidates.length > 1) {
    const better = candidates.filter((e) => {
      const et = String(e.title || '').toLowerCase();
      return et === hint || et.includes(hint) || hint.includes(et);
    });
    if (better.length) targets = better;
  }
  if (targets.length > 1) {
    const rhythm = targets.filter((e) => e.showInRhythm !== false && e.type !== 'vacation' && e.type !== 'epoch');
    if (rhythm.length) targets = rhythm;
  }
  for (const item of targets) {
    item.image = next;
    item.updatedAt = new Date().toISOString();
  }
  save(data);
  return true;
}

function createAdminRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    const items = load().items.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    res.json({ items });
  });

  router.post('/', (req, res) => {
    const data = load();
    const title = String(req.body.title || '').trim();
    if (!title) return res.status(400).json({ error: 'Потрібна назва' });
    const item = {
      id: uuidv4(),
      title,
      date: req.body.date || '',
      dateEnd: req.body.dateEnd || req.body.date || '',
      season: req.body.season || '',
      type: req.body.type || 'holiday',
      description: req.body.description || '',
      grades: req.body.grades || '',
      responsible: req.body.responsible || '',
      image: req.body.image || './wp-content/themes/waldorf/images/no-image.png',
      imagePos: cleanPos(req.body.imagePos),
      order: Number.isFinite(Number(req.body.order)) ? Number(req.body.order) : data.items.length,
      published: req.body.published !== false,
      showInRhythm: req.body.showInRhythm !== false,
      rhythmOrder: req.body.showInRhythm !== false ? nextRhythmOrder(data.items) : undefined,
      updatedAt: new Date().toISOString(),
    };
    data.items.push(item);
    save(data);
    res.status(201).json(item);
  });

  router.put('/:id', (req, res) => {
    const data = load();
    const idx = data.items.findIndex((e) => e.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Не знайдено' });
    const prev = data.items[idx];
    const showInRhythm = req.body.showInRhythm !== undefined ? !!req.body.showInRhythm : prev.showInRhythm;
    const rhythmOrder = req.body.rhythmOrder !== undefined
      ? Number(req.body.rhythmOrder)
      : (showInRhythm && prev.rhythmOrder === undefined ? nextRhythmOrder(data.items, prev.id) : prev.rhythmOrder);
    data.items[idx] = {
      ...prev,
      title: req.body.title ?? prev.title,
      date: req.body.date ?? prev.date,
      dateEnd: req.body.dateEnd ?? prev.dateEnd,
      season: req.body.season ?? prev.season,
      type: req.body.type ?? prev.type,
      description: req.body.description ?? prev.description,
      grades: req.body.grades ?? prev.grades,
      responsible: req.body.responsible ?? prev.responsible,
      image: req.body.image ?? prev.image,
      imagePos: req.body.imagePos !== undefined ? cleanPos(req.body.imagePos) : (prev.imagePos || ''),
      order: req.body.order !== undefined ? Number(req.body.order) : prev.order,
      published: req.body.published !== undefined ? !!req.body.published : prev.published,
      showInRhythm,
      rhythmOrder,
      updatedAt: new Date().toISOString(),
    };
    save(data);
    res.json(data.items[idx]);
  });

  router.delete('/:id', (req, res) => {
    const data = load();
    const it = data.items.find((e) => e.id === req.params.id);
    const next = data.items.filter((e) => e.id !== req.params.id);
    if (next.length === data.items.length) return res.status(404).json({ error: 'Не знайдено' });
    if (it) { try { require('../trash').trashPush('Подія', FILE, it, req.user); } catch (err) { /* ignore */ } }
    save({ items: next });
    res.json({ ok: true });
  });

  router.post('/reorder', (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    const data = load();
    const map = new Map(data.items.map((e) => [e.id, e]));
    const ordered = [];
    ids.forEach((id, i) => {
      const item = map.get(id);
      if (item) {
        item.order = i;
        ordered.push(item);
        map.delete(id);
      }
    });
    for (const rest of map.values()) {
      rest.order = ordered.length;
      ordered.push(rest);
    }
    save({ items: ordered });
    res.json({ items: ordered });
  });

  return router;
}

/** Окремий API для слайдшоу «Ритм року» на головній. */
function createRhythmRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    normalizeRhythmOrder();
    const items = rhythmList();
    const inRhythm = new Set(items.map((e) => e.id));
    const candidates = load().items
      .filter((e) => e.published !== false && !inRhythm.has(e.id) && e.type !== 'vacation' && e.type !== 'epoch')
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    res.json({ items, candidates });
  });

  router.put('/reorder', (req, res) => {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    const data = load();
    const byId = new Map(data.items.map((e) => [e.id, e]));
    const placed = new Set();
    let next = 0;
    for (const id of ids) {
      const item = byId.get(id);
      if (!item || placed.has(id)) continue;
      item.rhythmOrder = next++;
      placed.add(id);
    }
    const rest = data.items
      .filter((e) => isRhythmEligible(e) && !placed.has(e.id))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    rest.forEach((e) => { e.rhythmOrder = next++; });
    save(data);
    res.json({ items: rhythmList() });
  });

  return router;
}

module.exports = { createAdminRouter, createRhythmRouter, publicList, rhythmList, load, save, syncImage };
