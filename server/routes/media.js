const fs = require('fs');
const express = require('express');
const path = require('path');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const { readJson, writeJson, UPLOADS_DIR, ensureDirs } = require('../store');

const FILE = 'media.json';
function cleanPos(v) {
  const s = String(v || "").replace(/[^0-9.% ]/g, " ").replace(/\s+/g, " ").trim();
  return /^\d{1,3}% \d{1,3}%$/.test(s) ? s : "";
}

const sharp = require('sharp');

function load() {
  return readJson(FILE, { items: [] });
}

function save(data) {
  writeJson(FILE, data);
}

function publicGallery() {
  return load().items.filter((m) => m.gallery);
}

function createUpload() {
  ensureDirs();
  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
    },
  });
  return multer({
    storage,
    limits: { fileSize: 30 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      if (!file.mimetype.startsWith('image/') && file.mimetype !== 'application/pdf') {
        return cb(new Error('Тільки зображення або PDF'));
      }
      cb(null, true);
    },
  });
}

function createAdminRouter() {
  const router = express.Router();
  const upload = createUpload();

  router.get('/', (_req, res) => {
    res.json({ items: load().items });
  });

  router.post('/upload', (req, res) => {
    upload.single('file')(req, res, async (err) => {
      if (err) return res.status(400).json({ error: err.message || 'Помилка завантаження' });
      if (!req.file) return res.status(400).json({ error: 'Файл не передано' });
      try {
        if (/^image\/(jpeg|png|webp)$/.test(req.file.mimetype)) {
          const sharp = require('sharp'); const fp = req.file.path; const tmp = fp + '.tmp';
          const img = sharp(fp).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true });
          await (req.file.mimetype === 'image/png' ? img.png({ compressionLevel: 9 }) : req.file.mimetype === 'image/webp' ? img.webp({ quality: 82 }) : img.jpeg({ quality: 82, mozjpeg: true })).toFile(tmp);
          if (fs.statSync(tmp).size < fs.statSync(fp).size) fs.renameSync(tmp, fp); else fs.unlinkSync(tmp);
        }
      } catch (e) { console.warn('[media] resize skipped:', e.message); }
      const data = load();
      const item = {
        id: uuidv4(),
        title: req.body.title || req.file.originalname,
        url: `/data/uploads/${req.file.filename}`,
        caption: req.body.caption || '',
        childrenOnPhoto: req.body.childrenOnPhoto === 'true' || req.body.childrenOnPhoto === true,
        gallery: req.body.gallery === 'true' || req.body.gallery === true,
        frame: req.body.frame || 'gallery',
        document: req.file.mimetype === 'application/pdf',
        source: 'upload',
        createdAt: new Date().toISOString(),
      };
      data.items.unshift(item);
      save(data);
      res.status(201).json(item);
    });
  });

  router.put('/:id', (req, res) => {
    const data = load();
    const idx = data.items.findIndex((m) => m.id === req.params.id);
    if (idx < 0) return res.status(404).json({ error: 'Не знайдено' });
    const prev = data.items[idx];
    data.items[idx] = {
      ...prev,
      title: req.body.title ?? prev.title,
      caption: req.body.caption ?? prev.caption,
      url: req.body.url ?? prev.url,
      childrenOnPhoto:
        req.body.childrenOnPhoto !== undefined ? !!req.body.childrenOnPhoto : prev.childrenOnPhoto,
      gallery: req.body.gallery !== undefined ? !!req.body.gallery : prev.gallery,
      frame: req.body.frame !== undefined ? String(req.body.frame || 'gallery') : prev.frame || 'gallery',
      pos: req.body.pos !== undefined ? cleanPos(req.body.pos) : (prev.pos || ''),
    };
    save(data);
    res.json(data.items[idx]);
  });

  router.delete('/:id', (req, res) => {
    const data = load();
    const it = data.items.find((m) => m.id === req.params.id);
    const next = data.items.filter((m) => m.id !== req.params.id);
    if (next.length === data.items.length) return res.status(404).json({ error: 'Не знайдено' });
    if (it) { try { require('../trash').trashPush('Медіа', FILE, it, req.user); } catch (e) { /* ignore */ } }
    save({ items: next });
    res.json({ ok: true });
  });

  router.post('/edit', async (req, res) => {
    try {
      const { url, operations } = req.body;
      if (!url || !operations) return res.status(400).json({ error: 'Не передано URL або операції' });

      const filename = path.basename(url);
      const srcPath = path.join(UPLOADS_DIR, filename);
      if (!fs.existsSync(srcPath)) return res.status(404).json({ error: 'Файл не знайдено на сервері' });

      const ext = path.extname(filename).toLowerCase();
      const outFilename = `${path.parse(filename).name}-edited-${Date.now()}${ext}`;
      const outPath = path.join(UPLOADS_DIR, outFilename);

      let pipeline = sharp(srcPath).rotate();

      for (const op of operations) {
        if (op.type === 'crop') {
          pipeline = pipeline.extract({ left: Math.round(op.x), top: Math.round(op.y), width: Math.round(op.width), height: Math.round(op.height) });
        } else if (op.type === 'resize') {
          pipeline = pipeline.resize({ width: op.width, height: op.height, fit: op.fit || 'inside', withoutEnlargement: op.withoutEnlargement !== false });
        } else if (op.type === 'flip') {
          if (op.horizontal) pipeline = pipeline.flop();
          if (op.vertical) pipeline = pipeline.flip();
        } else if (op.type === 'rotate') {
          pipeline = pipeline.rotate(op.angle || 0);
        }
      }

      if (ext === '.png') pipeline = pipeline.png({ compressionLevel: 9 });
      else if (ext === '.webp') pipeline = pipeline.webp({ quality: 82 });
      else pipeline = pipeline.jpeg({ quality: 85, mozjpeg: true });

      await pipeline.toFile(outPath);

      const data = load();
      const item = {
        id: uuidv4(),
        title: req.body.title || `Edited ${filename}`,
        url: `/data/uploads/${outFilename}`,
        caption: req.body.caption || '',
        childrenOnPhoto: false,
        gallery: false,
        frame: 'gallery',
        document: false,
        source: 'edit',
        createdAt: new Date().toISOString(),
      };
      data.items.unshift(item);
      save(data);

      res.status(201).json(item);
    } catch (err) {
      console.error('[media/edit]', err);
      res.status(500).json({ error: err.message || 'Помилка обробки зображення' });
    }
  });

  return router;
}

module.exports = { createAdminRouter, publicGallery, load, save };
