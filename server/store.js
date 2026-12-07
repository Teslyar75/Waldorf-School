const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.CMS_DATA_DIR ? path.resolve(process.env.CMS_DATA_DIR) : path.join(__dirname, '..', 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function filePath(name) {
  return path.join(DATA_DIR, name);
}

function readJson(name, fallback) {
  ensureDirs();
  const fp = filePath(name);
  if (!fs.existsSync(fp)) {
    writeJson(name, fallback);
    return structuredClone(fallback);
  }
  try {
    return JSON.parse(fs.readFileSync(fp, 'utf8'));
  } catch (e) {
    // Пошкоджений JSON не перезаписуємо — відкладаємо копію для ручного відновлення
    try {
      fs.mkdirSync(BACKUP_DIR, { recursive: true });
      fs.copyFileSync(fp, path.join(BACKUP_DIR, 'CORRUPT-' + name.replace(/[\\/]/g, '__')));
      console.warn('[store] пошкоджений JSON:', name, e.message);
    } catch (_) { /* ignore */ }
    return structuredClone(fallback);
  }
}

const BACKUP_DIR = path.join(DATA_DIR, '_backups');
const MAX_BACKUPS = 30;
const BACKUP_MIN_GAP = 5 * 60 * 1000;
const lastBackup = new Map();

/** Атомарний запис: спочатку тимчасовий файл, потім rename (не залишає обрізаний JSON). */
function writeJson(name, data) {
  ensureDirs();
  const fp = filePath(name);
  const payload = JSON.stringify(data, null, 2);

  // Резервна копія попередньої версії (не частіше ніж раз на 5 хв на файл)
  try {
    if (fs.existsSync(fp)) {
      const now = Date.now();
      const prev = lastBackup.get(name) || 0;
      if (now - prev > BACKUP_MIN_GAP) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        const base = String(name).replace(/[\\/]/g, '__').replace(/\.json$/, '');
        fs.copyFileSync(fp, path.join(BACKUP_DIR, base + '.' + stamp + '.json'));
        lastBackup.set(name, now);
        const mine = fs.readdirSync(BACKUP_DIR).filter((f) => f.startsWith(base + '.')).sort();
        for (const old of mine.slice(0, Math.max(0, mine.length - MAX_BACKUPS))) {
          try { fs.unlinkSync(path.join(BACKUP_DIR, old)); } catch (e) { /* ignore */ }
        }
      }
    }
  } catch (e) {
    console.warn('[store] backup skip:', e.message);
  }

  const tmp = fp + '.tmp';
  fs.writeFileSync(tmp, payload, 'utf8');
  fs.renameSync(tmp, fp);
}

function slugify(text) {
  const map = {
    а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ye', ж: 'zh',
    з: 'z', и: 'y', і: 'i', ї: 'yi', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n',
    о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
    ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'yu', я: 'ya', "'": '', '’': '',
  };
  return String(text || '')
    .toLowerCase()
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || `item-${Date.now()}`;
}

module.exports = {
  DATA_DIR,
  BACKUP_DIR,
  UPLOADS_DIR,
  ensureDirs,
  readJson,
  writeJson,
  slugify,
};
