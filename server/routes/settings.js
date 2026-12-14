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
const PALETTE = ['#f1bd98', '#e8c4b8', '#e6d3b3', '#e4d48a', '#c5d5e4', '#c9d4c0', '#d4cbe0', '#e0d2a5'];

function loadCycle() {
  const o = readJson('overrides.json', {});
  const c = o.themeCycle && typeof o.themeCycle === 'object' ? o.themeCycle : null;
  const raw = c && Array.isArray(c.colors) ? c.colors : [];
  const colors = [...new Set(raw.map((x) => String(x).toLowerCase()).filter((h) => PALETTE.includes(h)))];
  let interval = c ? Number(c.intervalSec) : 60;
  if (!Number.isFinite(interval)) interval = 60;
  interval = Math.max(15, Math.min(600, Math.round(interval / 15) * 15 || 60));
  return {
    enabled: c ? c.enabled === true : true,
    intervalSec: interval,
    colors: colors.length >= 2 ? colors : PALETTE.slice(),
  };
}

function saveCycle(input) {
  const o = readJson('overrides.json', {});
  const colors = [...new Set((Array.isArray(input && input.colors) ? input.colors : []).map((x) => String(x).toLowerCase()).filter((h) => PALETTE.includes(h)))];
  let interval = Number(input && input.intervalSec);
  if (!Number.isFinite(interval)) interval = 60;
  interval = Math.max(15, Math.min(600, Math.round(interval / 15) * 15 || 60));
  o.themeCycle = {
    enabled: !!(input && input.enabled === true && colors.length >= 2),
    intervalSec: interval,
    colors: colors.length >= 2 ? colors : PALETTE.slice(),
  };
  writeJson('overrides.json', o);
  return o.themeCycle;
}


function createAdminRouter() {
  const router = express.Router();

  router.get('/', (_req, res) => {
    res.json({ ...load(), colorCycle: loadCycle(), palette: PALETTE });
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
    if (req.body.colorCycle) saveCycle(req.body.colorCycle);
    res.json({ ...next, colorCycle: loadCycle(), palette: PALETTE });
  });

  return router;
}

module.exports = { createAdminRouter, load, loadCycle, PALETTE };
