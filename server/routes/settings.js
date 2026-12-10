const express = require('express');
const { readJson, writeJson } = require('../store');

const FILE = 'settings.json';
const PAPER = '#f1bd98';
const FRAME = '#f1bd98';

function cleanHex(v, fallback) {
  const s = String(v || '').trim();
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : fallback;
}

function load() {
  const data = readJson(FILE, {
    phone: '+380 48 799-70-24',
    address: "Україна 65104, м. Одеса, вул. Сім'ї Глодан, 31-А (колишня вул. Ільфа та Петрова)",
    siteTitle: 'Ступені — Вальдорфський ліцей і дитячий садок',
  });
  data.paperColor = cleanHex(data.paperColor, PAPER);
  data.frameColor = cleanHex(data.frameColor, FRAME);
  if (!data.email) data.email = 'stupeni@waldorf-school.org';
  return data;
}

function save(data) {
  writeJson(FILE, data);
}

function createAdminRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json(load());
  });

  router.put('/', (req, res) => {
    const prev = load();
    const next = { ...prev };
    if (req.body.phone !== undefined) next.phone = String(req.body.phone).slice(0, 80);
    if (req.body.address !== undefined) next.address = String(req.body.address).slice(0, 400);
    if (req.body.siteTitle !== undefined) next.siteTitle = String(req.body.siteTitle).slice(0, 200);
    if (req.body.paperColor !== undefined) next.paperColor = cleanHex(req.body.paperColor, prev.paperColor);
    if (req.body.frameColor !== undefined) next.frameColor = cleanHex(req.body.frameColor, prev.frameColor);
    save(next);
    res.json(next);
  });

  return router;
}

module.exports = { createAdminRouter, load };
