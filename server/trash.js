// Кошик: видалені записи можна відновити (останні 200).
const { readJson, writeJson } = require('./store');

const TRASH_FILE = '_trash.json';
const MAX = 200;

function trashList() {
  try {
    return readJson(TRASH_FILE, { items: [] }).items || [];
  } catch (e) {
    return [];
  }
}

/** Перемістити запис у кошик: kind — людська назва, collection — імʼя json-файлу. */
function trashPush(kind, collection, item, user) {
  if (!item || !collection) return;
  const d = readJson(TRASH_FILE, { items: [] });
  d.items = d.items || [];
  d.items.unshift({
    id: 'trash-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    kind,
    collection,
    item,
    deletedAt: new Date().toISOString(),
    by: (user && user.username) || null,
  });
  d.items = d.items.slice(0, MAX);
  writeJson(TRASH_FILE, d);
}

function trashRestore(id) {
  const d = readJson(TRASH_FILE, { items: [] });
  const hit = (d.items || []).find((x) => x.id === id);
  if (!hit) return { ok: false, error: 'Запис не знайдено' };
  const doc = readJson(hit.collection, { items: [] });
  doc.items = doc.items || [];
  if (!doc.items.some((x) => x.id === hit.item.id)) doc.items.push(hit.item);
  writeJson(hit.collection, doc);
  d.items = (d.items || []).filter((x) => x.id !== id);
  writeJson(TRASH_FILE, d);
  return { ok: true, collection: hit.collection };
}

function trashPurge(id) {
  const d = readJson(TRASH_FILE, { items: [] });
  d.items = (d.items || []).filter((x) => x.id !== id);
  writeJson(TRASH_FILE, d);
  return { ok: true };
}

module.exports = { trashList, trashPush, trashRestore, trashPurge };
