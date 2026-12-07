// Перевірка цілісності фото: чи всі файли, на які посилається сайт, існують.
// Запуск: node scripts/check-assets.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8')); } catch (e) { return null; } };

const FILE_KEYS = new Set(['url', 'src', 'image', 'cover', 'photo', 'cardImage', 'banner', 'original', 'originalUrl', 'file']);
const IMG_RE = /\.(jpe?g|png|webp|gif|avif|svg|pdf)$/i;

const refs = new Map(); // абсолютний шлях від кореня -> Set(звідки)

/** Приводить посилання до шляху від кореня проєкту. baseDir — тека файлу-джерела. */
const resolve = (raw, baseDir) => {
  let s = String(raw || '').trim().split('?')[0].split('#')[0];
  if (!s || !IMG_RE.test(s)) return null;
  if (/^(https?:)?\/\//i.test(s) || s.startsWith('data:')) return null; // зовнішнє
  if (s.startsWith('/')) {
    // абсолютний шлях від кореня сайту
    return s.replace(/^\/+/, '');
  }
  const abs = path.resolve(ROOT, baseDir || '', s);
  return path.relative(ROOT, abs).replace(/\\/g, '/');
};

const add = (raw, baseDir, where) => {
  const key = resolve(raw, baseDir);
  if (!key || key.startsWith('..')) return; // поза проєктом — окремо не рахуємо
  if (!refs.has(key)) refs.set(key, new Set());
  refs.get(key).add(where);
};

// JSON-дані: шляхи завжди від кореня сайту
const walk = (node, where) => {
  if (!node) return;
  if (Array.isArray(node)) return node.forEach((x) => walk(x, where));
  if (typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === 'string' && FILE_KEYS.has(k)) add(v, '', where);
      else walk(v, where + '.' + k);
    }
  }
};
for (const f of fs.readdirSync(path.join(ROOT, 'data'))) {
  if (!f.endsWith('.json') || f.startsWith('_')) continue;
  walk(readJson(f), f);
}

// HTML/CSS: шляхи відносні до теки файлу
const scanText = (dir, depth) => {
  if (depth > 12) return;
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents) {
    if (e.name.startsWith('.') || ['node_modules', '_trash', 'data', 'admin', 'scripts', 'docs'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { scanText(p, depth + 1); continue; }
    if (!/\.(html|css)$/i.test(e.name)) continue;
    const txt = fs.readFileSync(p, 'utf8');
    const baseDir = path.relative(ROOT, path.dirname(p));
    const where = path.relative(ROOT, p).replace(/\\/g, '/');
    const re = /(?:src|href|data-flickity-lazyload)\s*=\s*["']([^"']+?\.(?:jpe?g|png|webp|gif|avif|svg|pdf))["']|url\(\s*["']?([^"')]+?\.(?:jpe?g|png|webp|gif|avif|svg))["']?\s*\)/gi;
    let m;
    while ((m = re.exec(txt))) add(m[1] || m[2], baseDir, where);
  }
};
scanText(ROOT, 0);

// Мініатюри, які генерує код (clubs.js: rizba-xxx.jpg -> rizba-xxx-sm.webp)
const generated = new Map();
for (const r of refs.keys()) {
  const m = r.match(/^data\/uploads\/rizba\/([\w-]+)\.jpg$/);
  if (m) generated.set('data/uploads/rizba/' + m[1] + '-sm.webp', r);
}

const missing = [...refs.keys()].filter((r) => !fs.existsSync(path.join(ROOT, r)));
const missingGen = [...generated.keys()].filter((r) => !fs.existsSync(path.join(ROOT, r)));

console.log('Посилань на файли:', refs.size, '| згенерованих мініатюр:', generated.size);

if (!missing.length && !missingGen.length) {
  console.log('\n✓ OK: усі файли на місці — проєкт можна забирати з репозиторію.');
  process.exit(0);
}

console.log('\n✗ ВІДСУТНІ файли (' + missing.length + '):');
const byDir = {};
for (const m of missing) (byDir[path.dirname(m)] = byDir[path.dirname(m)] || []).push(m);
for (const [d, list] of Object.entries(byDir).sort((a, b) => b[1].length - a[1].length)) {
  console.log('\n  ' + d + '  (' + list.length + ')');
  for (const x of list.slice(0, 5)) {
    const from = [...(refs.get(x) || [])].slice(0, 2).join(', ');
    console.log('    !', path.basename(x), ' ←', from);
  }
  if (list.length > 5) console.log('    … ще ' + (list.length - 5));
}
if (missingGen.length) console.log('\n✗ Відсутні мініатюри: ' + missingGen.length);
process.exit(1);
