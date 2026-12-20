// Редагування статичних сторінок дзеркала без зміни файлів:
// правки зберігаються в data/overrides.json і накладаються сервером під час віддачі HTML.
// Також тут — динамічні блоки: книги (методичні матеріали) і документи.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { readJson, writeJson } = require('./store');
const { applyRhythmYear, syncRhythmEvent } = require('./rhythm-year');
const { normalizeIndexHtmlLinks } = require('./clean-urls');

const ROOT = path.join(__dirname, '..');
const OV_FILE = 'overrides.json';
const SKIP = /^\/(admin|api|data|p|wp-content|wp-includes|wp-json|assets|server|scripts|docs|node_modules)(\/|$)/;
const ITEM_RE = /<(h1|h2|h3|p)\b([^>]*)>([\s\S]*?)<\/\1>|<img\b[^>]*>|url\('([^']+)'\)/g;

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hash = (s) => crypto.createHash('md5').update(s).digest('hex').slice(0, 10);
const loadOv = () => readJson(OV_FILE, { pages: {} });
const BN_FILE = 'banners.json';
const loadBn = () => readJson(BN_FILE, { pages: {} });
const BANNER_RE = /(<div class="banner[^"]*"[^>]*style=")([^"]*)(")/;
// Банер (шапка-фото) сторінки: data/banners.json { pages: { "/path/": { src, pos } } }
function applyBanner(html, urlPath) {
  const b = (loadBn().pages || {})[canonicalPath(urlPath || '/')];
  if (!b || !b.src) return html;
  const pos = b.pos || 'center';
  // Theme CSS sets background-position with !important (incl. .focus-*), so inline must use !important too.
  return html.replace(
    /(<div class=")(banner[^"]*)("[^>]*style=")([^"]*)(")/,
    (_m, a, cls, mid, _old, c) => {
      const cleaned = String(cls).replace(/\bfocus-[\w-]+\b/g, '').replace(/\s+/g, ' ').trim();
      return `${a}${cleaned}${mid}background: url('${esc(b.src)}') no-repeat; background-size: cover !important; background-position: ${esc(pos)} !important;${c}`;
    }
  );
}
// Меню з ОДНОГО джерела (data/nav.json): підменю всіх пунктів з дітьми перебудовуються на сервері для кожної сторінки.
function navHref(h) { h = String(h || '').trim(); if (/^(https?:|mailto:|tel:)/.test(h)) return h; h = h.replace(/^(\.\.\/|\.\/)+/, '/'); if (!h.startsWith('/')) h = '/' + h; return h.replace(/index\.html(?=$|#|\?)/, '').replace(/^\/p\/([^/#?]+)$/, '/p/$1/'); }
function applyNav(html, urlPath) {
  html = String(html).replace(/<link\b[^>]*href="[^"]*(?:\/feed\/|wp-json|xmlrpc\.php)[^"]*"[^>]*>\s*/gi, ''); // dead WP head links (feed, oEmbed, REST, RSD)
  let nav; try { nav = readJson('nav.json', { left: [], right: [] }); } catch { return html; }
  const cp = canonicalPath(urlPath || '/');
  for (const top of [...(nav.left || []), ...(nav.right || [])]) {
    const kids = (top.children || []).filter((c) => c.visible !== false); if (!kids.length) continue;
    const lis = kids.map((c) => { const href = navHref(c.href); const cur = href === cp; return `\t<li class="menu-item menu-item-cms${cur ? ' current-menu-item' : ''}"><a href="${esc(href)}"${cur ? ' aria-current="page"' : ''} itemprop="url" class="navigate">${esc(c.label)}</a></li>`; }).join('\n');
    const lbl = top.label.replace(/[.*+?^${}()|[\]\\]/g, '\\function currentBanner(');
    html = html.replace(new RegExp('(>' + lbl + '</a>\\s*<ul class="sub-menu">)[\\s\\S]*?(</ul>)', 'g'), (_m, a, b) => `${a}\n${lis}\n${b}`);
  }
  html = applyUnified(html);
  return html.replace(/(<span class="st-copy-year">)\d{4}(<\/span>)/g, `$1${new Date().getFullYear()}$2`); // st-copy-year
}
function currentBanner(html) { const m = html.match(BANNER_RE); return m ? ((m[2].match(/url\(['"]?([^'")]+)/) || [])[1] || '') : ''; }

function fileFor(urlPath) {
  let p = decodeURIComponent(urlPath);
  if (p.endsWith('/')) p += 'index.html';
  if (!p.endsWith('.html')) return null;
  const fp = path.join(ROOT, p);
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) return null;
  return fp;
}
function canonicalPath(urlPath) { let p = String(urlPath || '/').split(/[?#]/)[0].replace(/index\.html$/, ''); if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/'; return p; }

function region(html) {
  const s = html.indexOf('<main'); const e = html.indexOf('</main>');
  return s >= 0 && e > s ? [s, e] : [0, 0];
}

function listItems(html) {
  const [s, e] = region(html); const part = html.slice(s, e); const out = []; let n = 0; let m;
  ITEM_RE.lastIndex = 0;
  while ((m = ITEM_RE.exec(part))) {
    const id = 'e' + n++;
    if (m[1]) {
      const text = m[3].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!text || text.length < 2) continue;
      out.push({ id, type: 'text', tag: m[1], html: m[3].trim(), text, h: hash(m[0]) });
    } else if (m[4]) {
      out.push({ id, type: 'bg', src: m[4], h: hash(m[0]) });
    } else {
      const src = (m[0].match(/(?:data-flickity-lazyload|src)=["']([^"']+)/) || [])[1];
      if (!src || /\.svg$/.test(src)) continue;
      out.push({ id, type: 'img', src, alt: (m[0].match(/alt="([^"]*)"/) || [])[1] || '', h: hash(m[0]) });
    }
  }
  return out;
}

function divBounds(html, tagStart) {
  const openEnd = html.indexOf('>', tagStart);
  if (openEnd < 0) return null;
  let i = openEnd + 1;
  let depth = 1;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) { depth++; i = nextOpen + 4; }
    else {
      depth--;
      if (depth === 0) return { start: tagStart, openEnd, end: nextClose };
      i = nextClose + 6;
    }
  }
  return null;
}

function parentOf(html, pos) {
  let i = pos;
  while (i > 0) {
    const prev = html.lastIndexOf('<div', i - 1);
    if (prev < 0) return null;
    const b = divBounds(html, prev);
    if (b && prev < pos && b.openEnd < pos && b.end > pos) return { tag: html.slice(prev, b.openEnd + 1), start: prev };
    i = prev;
  }
  return null;
}

/** Каруселі всередині <main>. Вчителі лишаються окремим списком. */
function findCarousels(html) {
  const [s, e] = region(html);
  if (!e) return [];
  const main = html.slice(s, e);
  const re = /<div\b[^>]*class="([^"]*)"[^>]*>/g;
  const out = [];
  let m;
  let anon = 0;
  while ((m = re.exec(main))) {
    if (!m[1].split(/\s+/).includes('carousel')) continue;
    const abs = s + m.index;
    const bounds = divBounds(html, abs);
    const parent = parentOf(html, abs);
    if (!bounds || !parent) continue;
    if (/id="teachers"/.test(parent.tag)) continue;
    const h2 = (html.slice(parent.start, abs).match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/) || [])[1];
    const label = h2 ? h2.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : 'Карусель';
    let id;
    let kind = 'photo';
    if (/id="gallery"|data-cms="gallery"/.test(parent.tag)) id = 'gallery';
    else if (/rhythm-year|data-cms="events"/.test(parent.tag)) { id = 'rhythm'; kind = 'events'; }
    else id = 'c' + anon++;
    const inner = html.slice(bounds.openEnd + 1, bounds.end);
    const slides = [];
    const cellRe = /<div\b[^>]*class="[^"]*\bcarousel-cell\b[^"]*"[^>]*>/g;
    let c;
    while ((c = cellRe.exec(inner))) {
      const cb = divBounds(inner, c.index);
      if (!cb) continue;
      const cell = inner.slice(c.index, cb.end + 6);
      const src = (cell.match(/(?:data-flickity-lazyload|src)=["']([^"']+)/) || [])[1] || '';
      if (!src || /\.svg(\?|$)/i.test(src)) continue;
      const alt = (cell.match(/\balt="([^"]*)"/) || [])[1] || '';
      const title = ((cell.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      const pos = ((cell.match(/object-position:\s*([^;"'!]+)/) || [])[1] || '').trim();
      slides.push({ src, alt, title, pos });
    }
    out.push({ id, kind, label, start: bounds.start, openEnd: bounds.openEnd, end: bounds.end, slides, itemIds: [] });
  }
  return out;
}

function carouselImageHits(html, cars) {
  const [s, e] = region(html);
  const part = html.slice(s, e);
  ITEM_RE.lastIndex = 0;
  let n = 0;
  let m;
  const hits = [];
  while ((m = ITEM_RE.exec(part))) {
    const id = 'e' + n++;
    if (m[1] || m[4]) continue;
    const abs = s + m.index;
    const car = cars.find((c) => abs >= c.start && abs < c.end);
    if (!car) continue;
    const src = (m[0].match(/(?:data-flickity-lazyload|src)=["']([^"']+)/) || [])[1];
    if (!src || /\.svg(\?|$)/i.test(src)) continue;
    hits.push({
      carId: car.id,
      id,
      h: hash(m[0]),
      src,
      alt: (m[0].match(/\balt="([^"]*)"/) || [])[1] || '',
    });
  }
  return hits;
}

function cleanSlides(slides) {
  if (!Array.isArray(slides)) return [];
  const out = [];
  for (const s of slides.slice(0, 200)) {
    let src = String((s && s.src) || '').trim().replace(/\\/g, '/').replace(/^(\.\.\/|\.\/)+/, '/').replace(/\?.*$/, '');
    if (!src.startsWith('/')) src = '/' + src;
    if (!/^\/(data\/uploads|wp-content)\//.test(src)) continue;
    const pos = String((s && s.pos) || '').replace(/[^0-9.% ]/g, '').slice(0, 20);
    out.push({
      src,
      alt: String((s && s.alt) || '').slice(0, 300),
      title: String((s && s.title) || '').slice(0, 200),
      pos: /^\d{1,3}% \d{1,3}%$/.test(pos) ? pos : '',
    });
  }
  return out;
}

function pageCarousels(html, ov, urlPath) {
  const cars = findCarousels(html);
  const hits = carouselImageHits(html, cars);
  const savedPage = ((loadOv().carousels || {})[canonicalPath(urlPath || '/')]) || {};
  for (const c of cars) {
    const imgs = hits.filter((h) => h.carId === c.id);
    c.itemIds = imgs.map((h) => h.id);
    if (c.kind !== 'photo') continue;
    c.slides = imgs.map((h, i) => {
      const base = c.slides[i] || {};
      const o = ov && ov[h.id] && ov[h.id].h === h.h ? ov[h.id] : null;
      return {
        src: (o && o.src) || h.src || base.src || '',
        alt: o && o.alt !== undefined ? o.alt : (h.alt || base.alt || ''),
        title: base.title || '',
        pos: (o && o.pos) || base.pos || '',
      };
    });
    if (Array.isArray(savedPage[c.id])) {
      c.slides = savedPage[c.id];
      c.custom = true;
    }
  }
  return cars;
}

function renderCarouselInner(slides) {
  return cleanSlides(slides).map((s) => {
    const pos = s.pos ? ` style="object-position:${esc(s.pos)} !important"` : '';
    return `<div class="carousel-cell"><img class="carousel-cell-image" src="${esc(s.src)}" data-flickity-lazyload="${esc(s.src)}" alt="${esc(s.alt)}"${pos}></div>`;
  }).join('\n');
}

function applyCarouselLists(html, lists) {
  if (!lists || !Object.keys(lists).length) return html;
  const cars = findCarousels(html).filter((c) => c.kind === 'photo' && Array.isArray(lists[c.id]));
  cars.sort((a, b) => b.start - a.start);
  for (const c of cars) {
    html = html.slice(0, c.openEnd + 1) + '\n' + renderCarouselInner(lists[c.id]) + '\n' + html.slice(c.end);
  }
  return html;
}

function applyCarousels(html, urlPath) {
  const lists = (loadOv().carousels || {})[canonicalPath(urlPath || '/')] || null;
  return applyCarouselLists(html, lists);
}

function normMediaUrl(u) {
  return String(u || '').replace(/\\/g, '/').replace(/^(\.\.\/|\.\/)+/, '/').replace(/\?.*$/, '');
}
/** Якщо замінили фото з галереї «Наша школа» — оновити відповідний запис у media.json (cms-bridge читає саме його). */
function syncGalleryMedia(prevSrc, nextSrc) {
  if (!prevSrc || !nextSrc) return;
  try {
    const media = require('./routes/media');
    const data = media.load();
    const prev = normMediaUrl(prevSrc);
    const next = normMediaUrl(nextSrc);
    let hit = false;
    for (const it of data.items || []) {
      if (!it.gallery) continue;
      if (normMediaUrl(it.url) !== prev) continue;
      it.url = next.startsWith('/') ? next : '/' + next.replace(/^\/+/, '');
      it.updatedAt = new Date().toISOString();
      hit = true;
    }
    if (hit) { if (typeof media.save === 'function') media.save(data); else require('./store').writeJson('media.json', data); }
  } catch (e) {
    console.warn('[content] syncGalleryMedia:', e.message);
  }
}

function applyOverrides(html, ov) {
  if (!ov || !Object.keys(ov).length) return html;
  const [s, e] = region(html); if (!e) return html;
  let n = 0;
  const part = html.slice(s, e).replace(ITEM_RE, (m0, tag, attrs, inner, bg) => {
    const id = 'e' + n++; const o = ov[id];
    if (!o || o.h !== hash(m0)) return m0;
    if (tag) return `<${tag}${attrs}>${o.html}</${tag}>`;
    if (bg) return `url('${o.src || bg}')` + (o.pos ? `; background-position: ${o.pos} !important; background-size: cover !important` : '');
    let out = m0;
    if (o.src) out = out.replace(/(data-flickity-lazyload|src)=["'][^"']+["']/, `$1="${esc(o.src)}"`);
    if (o.alt !== undefined) out = /alt="/.test(out) ? out.replace(/alt="[^"]*"/, `alt="${esc(o.alt)}"`) : out.replace(/<img/, `<img alt="${esc(o.alt)}"`);
    if (o.pos) out = out.replace(/<img/, `<img style="object-position:${esc(o.pos)} !important"`);
    return out;
  });
  return html.slice(0, s) + part + html.slice(e);
}

// ---------- Динамічні блоки
function renderBooks(books) {
  const card = (b, i) => {
    const cover = b.cover
      ? (/\/books\/hq\/[\w-]+\.jpg$/.test(b.cover) ? `<picture class="st-cover"><source srcset="${esc(b.cover.replace(/\.jpg$/, '.webp'))}" type="image/webp">` : '<picture class="st-cover">') + `<img src="${esc(b.cover)}" width="600" height="900" alt="Обкладинка книги «${esc(b.title)}»${b.author ? ', ' + esc(b.author) : ''}" loading="lazy"></picture>`
      : `<div class="st-book-placeholder"><span>${esc(b.title)}</span></div>`;
    const badge = b.available ? `<p class="st-badge">Є в наявності на прохідній школи${b.price ? ' · ' + esc(b.price) : ''}</p>` : '';
    const links = (b.links || []).map((l) => `<a href="${esc(l.url)}" class="btn orange" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' ');
    return `
			<div class="level flex" id="book-${i + 1}">
				<div class="level-photo">${cover}</div>
				<div class="info">
					<h3>${esc(b.title)}</h3>
					<div class="desc">
						${badge}
						<p><strong>${esc(b.author)}</strong>${b.original ? ' · <em>' + esc(b.original) + '</em>' : ''}${b.language ? ' · ' + esc(b.language) : ''}</p>
						<p>${esc(b.description)}</p>
					</div>
					<div>${links}</div>
				</div>
			</div>`;
  };
  return `<div class="levels rel flex" id="levels">
			<h2>Методичні матеріали</h2>
			<div class="st-intro">
				<p>Добірка книжок про вальдорфську педагогіку для батьків і вчителів: українські та російські видання, а також класика англійською, якої поки немає в перекладі.</p>
				<p><strong>Багато книжок можна придбати на прохідній школи</strong> — запитайте на рецепції. Книжки, які зараз є в наявності, позначені відповідною позначкою.</p>
			</div>
${books.map(card).join('\n')}
			<figure class="st-book-show" id="st-book-show">
				<div class="st-book-show__frame">
					<img class="is-on" src="/data/uploads/1796892534171-ab307319.jpg" alt="Рудольф Штайнер. Методика навчання та передумови виховання">
					<img src="/data/uploads/1796892534313-91430df7.jpg" alt="Рон Джерман. Преподавание математики">
					<img src="/data/uploads/1796892534637-64a2a0ab.jpg" alt="Вальдорфська педагогіка в Україні. З повагою до дитини">
					<img src="/data/uploads/1796892535023-37fa7de7.jpg" alt="Полиця з методичними книжками на рецепції школи">
					<img src="/data/uploads/1796892534473-b437045f.jpg" alt="Вальдорфські школи: запитання й відповіді та інші видання">
					<img src="/data/uploads/1796892534800-a385965b.jpg" alt="Тетяна Сотнікова. Поет та його сонячна школа">
				</div>
				<figcaption>Методичні матеріали можна купити прямо у школи</figcaption>
			</figure>
			<script>
			(function () {
				var box = document.getElementById('st-book-show');
				if (!box) return;
				var imgs = box.querySelectorAll('img');
				if (imgs.length < 2) return;
				var i = 0;
				setInterval(function () {
					imgs[i].classList.remove('is-on');
					i = (i + 1) % imgs.length;
					imgs[i].classList.add('is-on');
				}, 4000);
			})();
			</script>
			<p class="st-intro">Більше про підхід — на сторінці <a href="/about-us/waldorf-pedagogy/">«Вальдорфська педагогіка»</a>.</p>
		</div>`;
}

function renderDocuments(html, docs) {
  const pdfs = docs.filter((d) => /\.pdf(\?|$)/i.test(d.url));
  const viewer = pdfs.map((d) => ({ id: d.id, title: d.title, note: d.note || '', src: d.url }));
  html = html.replace(/var docs = \[[\s\S]*?\];/, () => 'var docs = ' + JSON.stringify(viewer) + ';');
  if (pdfs[0]) {
    html = html.replace(/(<p class="school-docs__counter" id="docs-counter">)[^<]*/, `$11 / ${pdfs.length}`)
      .replace(/(<h3 id="docs-title">)[^<]*/, () => `<h3 id="docs-title">${esc(pdfs[0].title)}`)
      .replace(/(<p class="school-docs__note" id="docs-note">)[^<]*/, () => `<p class="school-docs__note" id="docs-note">${esc(pdfs[0].note || '')}`)
      .replace(/(id="docs-open" href=")[^"]*/, `$1./viewer.html?src=${encodeURIComponent(pdfs[0].url)}`)
      .replace(/(id="docs-download" href=")[^"]*/, `$1${pdfs[0].url}`);
  }
  html = html.replace(/<div class="school-docs__thumbs"[\s\S]*?<\/div>(?=\s*<section class="school-docs__cards")/, () =>
    `<div class="school-docs__thumbs" role="tablist" aria-label="Список документів">\n${pdfs.map((d, i) => `<button type="button" class="school-docs__thumb" data-index="${i}" aria-label="${esc(d.title)}"><span class="school-docs__thumb-num">${i + 1}</span><span class="school-docs__thumb-title">${esc(d.title)}</span></button>`).join('\n')}\n</div>`);
  const sections = [];
  for (const d of docs) { const s = d.section || 'Документи'; let g = sections.find((x) => x.name === s); if (!g) sections.push((g = { name: s, items: [] })); g.items.push(d); }
  const cardFor = (d) => {
    const href = d.url || d.originalUrl || '#';
    const original = d.originalUrl || (/\.docx?(\?|$)/i.test(d.url || '') ? d.url : '');
    if (/\.(jpe?g|png|webp)(\?|$)/i.test(d.url || '')) {
      return '<a class="cms-doc cms-doc--img" href="' + esc(d.url) + '" target="_blank" rel="noopener"><img src="' + esc(d.url) + '" alt="' + esc(d.title) + '" loading="lazy"><span class="cms-doc-title">' + esc(d.title) + '</span><span class="cms-doc-open">Відкрити повний розмір →</span></a>';
    }
    const isPdf = /\.pdf(\?|$)/i.test(d.url || '') || /\.pdf(\?|$)/i.test(original || '');
    const isDoc = /\.docx?(\?|$)/i.test(href) || /\.docx?(\?|$)/i.test(original || '');
    const isPage = !/\.(pdf|docx?|jpe?g|png|webp|gif)(\?|$)/i.test(href);
    const icon = isPdf ? 'PDF' : (isDoc ? 'DOC' : (isPage ? 'WWW' : 'DOC'));
    const openLabel = isPage ? 'Читати на сайті →' : (original && !/\.pdf(\?|$)/i.test(href) ? 'Переглянути / оригінал →' : 'Відкрити / завантажити →');
    const origLink = original ? '<a class="cms-doc-orig" href="' + esc(original) + '" download>Завантажити оригінал</a>' : '';
    const blank = isPage || /\.html(\?|$)/i.test(href) ? '' : ' target="_blank" rel="noopener"';
    return '<div class="cms-doc"><a href="' + esc(href) + '"' + blank + '><span class="cms-doc-icon">' + icon + '</span><span class="cms-doc-title">' + esc(d.title) + '</span>' + (d.note ? '<span class="muted">' + esc(d.note) + '</span>' : '') + '<span class="cms-doc-open">' + openLabel + '</span></a>' + origLink + '</div>';
  };
  const cards = sections.map((g) => '<h2 class="docs-section-title">' + esc(g.name) + '</h2>\n<div class="cms-docs-grid">' + g.items.map(cardFor).join('\n') + '</div>').join('\n');
  html = html.replace(/<section class="school-docs__cards"[\s\S]*?<\/section>/, () => `<section class="school-docs__cards" aria-label="Документи для перегляду та завантаження">\n${cards}\n</section>`);
  return html;
}

function layoutFor(urlPath) {
  const row = ((loadOv().layout || {})[canonicalPath(urlPath || '/')]) || {};
  return {
    hidden: Array.isArray(row.hidden) ? row.hidden.map(String) : [],
    blocks: cleanBlocks(row.blocks),
  };
}
function cleanBlocks(blocks) {
  if (!Array.isArray(blocks)) return [];
  const out = [];
  for (const b of blocks.slice(0, 80)) {
    const type = ['text', 'photo', 'news'].includes(b && b.type) ? b.type : 'text';
    let src = String((b && b.src) || '').trim().replace(/\\/g, '/').replace(/^(\.\.\/|\.\/)+/, '/').replace(/\?.*$/, '');
    if (src && !src.startsWith('/')) src = '/' + src;
    if (src && !/^\/(data\/uploads|wp-content)\//.test(src)) src = '';
    let href = String((b && b.href) || '').trim().slice(0, 300);
    if (href && !/^(\/|https?:)/.test(href)) href = '';
    out.push({
      id: String((b && b.id) || ('b' + out.length)).replace(/[^\w-]/g, '').slice(0, 40) || ('b' + out.length),
      type,
      title: String((b && b.title) || '').slice(0, 200),
      text: String((b && b.text) || '').slice(0, 8000).replace(/<script[\s\S]*?<\/script>/gi, ''),
      src,
      alt: String((b && b.alt) || '').slice(0, 300),
      date: String((b && b.date) || '').slice(0, 10),
      href,
    });
  }
  return out;
}
function renderExtraBlocks(blocks) {
  const cards = cleanBlocks(blocks).map((b) => {
    if (b.type === 'photo') return '<section class="st-extra st-extra-photo"><h2>' + esc(b.title) + '</h2>' + (b.src ? '<img src="' + esc(b.src) + '" alt="' + esc(b.alt || b.title) + '">' : '') + '<p>' + esc(b.text) + '</p></section>';
    if (b.type === 'news') return '<article class="st-extra st-extra-news"><p class="date">' + esc(b.date) + '</p><h2>' + esc(b.title) + '</h2>' + (b.src ? '<img src="' + esc(b.src) + '" alt="">' : '') + '<p>' + esc(b.text) + '</p>' + (b.href ? '<a class="btn orange" href="' + esc(b.href) + '">Читати далі</a>' : '') + '</article>';
    return '<section class="st-extra"><h2>' + esc(b.title) + '</h2><div class="st-extra-text">' + b.text + '</div></section>';
  }).join('\n');
  return '<div class="st-extra-blocks">' + cards + '</div>';
}
function hideLayoutItems(html, urlPath) {
  const hidden = layoutFor(urlPath).hidden;
  if (!hidden.length) return html;
  const set = new Set(hidden);
  const [s, e] = region(html);
  if (!e) return html;
  let n = 0;
  ITEM_RE.lastIndex = 0;
  const part = html.slice(s, e).replace(ITEM_RE, (m0) => {
    const id = 'e' + n++;
    return set.has(id) ? '' : m0;
  });
  return html.slice(0, s) + part + html.slice(e);
}
function insertLayoutBlocks(html, urlPath) {
  const blocks = layoutFor(urlPath).blocks;
  if (!blocks.length) return html;
  const chunk = renderExtraBlocks(blocks);
  const [ms, me] = region(html);
  const scope = me ? html.slice(ms, me) : html;
  const base = me ? ms : 0;
  const re = /<div\b[^>]*class="([^"]*)"[^>]*>/g;
  let m;
  while ((m = re.exec(scope))) {
    if (!m[1].split(/\s+/).includes('levels')) continue;
    const bounds = divBounds(html, base + m.index);
    if (bounds) return html.slice(0, bounds.end) + chunk + html.slice(bounds.end);
  }
  const end = html.indexOf('</main>');
  if (end >= 0) return html.slice(0, end) + chunk + html.slice(end);
  return html + chunk;
}
function applyThemeColors(html) {
  let paper = '#f1bd98';
  let frame = '#f1bd98';
  try {
    const theme = require('./routes/settings').load();
    if (/^#[0-9a-fA-F]{6}$/.test(theme.paperColor || '')) paper = theme.paperColor;
    if (/^#[0-9a-fA-F]{6}$/.test(theme.frameColor || '')) frame = theme.frameColor;
  } catch { /* defaults */ }
  const css = '<style id="st-colors">:root{--st-paper-tone:' + paper + ';--st-photo-tone:' + frame + '}'
    + 'main .levels,main.page.school-dokumenty .docs-wrap,main.page.school-calendar .cal-wrap{background-color:var(--st-paper-tone)!important}'
    + 'main .levels .level-photo{background-color:var(--st-photo-tone)!important}'
    + 'main .levels .level .level-photo::after{background:var(--st-photo-tone)!important;-webkit-mask:url(/wp-content/themes/waldorf/images/border-levels-home.png) center/100% 100% no-repeat;mask:url(/wp-content/themes/waldorf/images/border-levels-home.png) center/100% 100% no-repeat}'
    + 'main .rhythm-year .carousel-cell::before,main .teachers .carousel-cell::before,main .gallery .carousel-cell::after{display:none!important;background:none!important;opacity:0!important}'
    + 'main .teachers .carousel:not(.is-fullscreen) .carousel-cell img,main .rhythm-year .carousel-cell img,main .gallery .carousel:not(.is-fullscreen) .carousel-cell-image,main .gallery .carousel:not(.is-fullscreen) .carousel-cell>img{-webkit-mask-image:url(/wp-content/themes/waldorf/images/mask-torn-photo.png)!important;mask-image:url(/wp-content/themes/waldorf/images/mask-torn-photo.png)!important;-webkit-mask-size:100% 100%!important;mask-size:100% 100%!important;-webkit-mask-repeat:no-repeat!important;mask-repeat:no-repeat!important;-webkit-mask-position:center!important;mask-position:center!important}'
    + 'main .gallery{min-height:0!important;height:auto!important}main .levels{height:auto!important}.st-extra-blocks{display:flex;flex-direction:column;gap:1.6vw;width:100%;margin-top:2vw}.st-extra{background:#fff7ee;padding:1.4vw 1.6vw;box-sizing:border-box}.st-extra h2{font-family:BaarLemuria,Georgia,serif;margin:0 0 .6vw}.st-extra img{max-width:min(100%,520px);height:auto;display:block;margin:.4vw 0}' + '</style>';
  let cycleBlock = '';
  try {
    const cycle = require('./routes/settings').loadCycle();
    if (cycle.enabled && cycle.colors.length >= 2) {
      const fade = Math.max(1.2, Math.min(cycle.intervalSec * 0.45, 12));
      cycleBlock = '<style id="st-color-fade">main .levels,main .levels.st-page,main.page.school-dokumenty .docs-wrap,main.page.school-calendar .cal-wrap,main .levels .level-photo,main .levels .level .level-photo::after{transition:background-color ' + fade + 's ease,background ' + fade + 's ease}</style>'
        + '<script id="st-color-cycle">(function(){var colors=' + JSON.stringify(cycle.colors) + ';var i=0;var root=document.documentElement;function paint(){var hex=colors[i%colors.length];i++;root.style.setProperty("--st-paper-tone",hex);root.style.setProperty("--st-photo-tone",hex);}paint();setInterval(paint,' + (cycle.intervalSec * 1000) + ');})();</script>';
    }
  } catch { /* static colors */ }
  const injected = css + cycleBlock;
  if (html.includes('id="st-colors"')) return html;
  if (html.includes('</head>')) return html.replace('</head>', injected + '</head>');
  return injected + html;
}

function injectAdminLink(html) {
  // Завжди абсолютний /admin/ зі слешем: без нього браузер резолвить ./app.js від /admin → /app.js (404).
  if (html.includes('st-admin-link')) {
    return html.replace(/<a\b([^>]*\bclass="[^"]*\bst-admin-link\b[^"]*"[^>]*)>/i, (full, attrs) => {
      const cleaned = /\bhref\s*=/.test(attrs)
        ? attrs.replace(/\bhref\s*=\s*(["']).*?\1/i, 'href="/admin/"')
        : `${attrs} href="/admin/"`;
      return `<a${cleaned}>`;
    });
  }
  if (!html.includes('logo-footer.png')) return html;
  const block = '<a class="st-admin-link" href="/admin/">Вхід в адмінку</a>';
  if (html.includes('class="st-footer-pay"')) {
    return html.replace(/(<div class="st-footer-pay">[\s\S]*?<\/div>)/, '$1' + block);
  }
  return html.replace(/(<img[^>]+logo-footer\.png[^>]*>[\s\S]*?<a[^>]*class="bottom"[^>]*>[\s\S]*?<\/a>)/, '$1' + block);
}

function injectFooterPay(html) {
  if (html.includes('st-footer-pay')) return html;
  if (!html.includes('logo-footer.png') && !html.includes('class="logo flex"')) return html;
  const block = '<div class="st-footer-pay"><img src="/wp-content/uploads/help/qr-ukrsibbank.png" alt="QR-код для оплати" width="240" height="240"><a href="/wp-content/uploads/dokumenty/rekvizyty-ukrsibbank.jpg" target="_blank" rel="noopener">Реквізити для оплати</a></div>';
  const replaced = html.replace(/(<img[^>]+logo-footer\.png[^>]*>[\s\S]*?<a[^>]*class="bottom"[^>]*>[\s\S]*?<\/a>)/, '$1' + block);
  return replaced;
}
function createMiddleware({ books, documents }) {
  return (req, res, next) => {
    if (req.method !== 'GET' || SKIP.test(req.path)) return next();
    const fp = fileFor(req.path); if (!fp) return next();
    let html = fs.readFileSync(fp, 'utf8');
    const cp = canonicalPath(req.path);
    try {
      const newsPages = require('./news-pages');
      if (cp === '/') html = newsPages.applyHomeNews(html);
      if (cp === '/news/') html = newsPages.applyNewsList(html);
      const article = newsPages.articleSlugFromPath(req.path);
      if (article && article.kind === 'root') {
        const item = newsPages.publishedBySlug(article.slug);
        if (item) html = newsPages.patchStaticArticle(html, item);
      }
    } catch (e) {
      console.warn('[content] news render:', e.message);
    }
    if (cp === '/about-us/methodical-materials/') {
      html = html.replace(/<div class="levels rel flex" id="levels">[\s\S]*?(?=\s*<\/main>)/, () => renderBooks(books.publicList()));
    }
    if (cp === '/about-us/dokumenty/') {
      const docs = documents.publicList();
      if (docs.length) html = renderDocuments(html, docs);
    }
    html = applyOverrides(html, (loadOv().pages || {})[cp]);
    html = hideLayoutItems(html, cp);
    html = applyRhythmYear(html);
    html = applyCarousels(html, cp);
    html = applyBanner(html, cp);
    html = applyNav(html, cp);
    html = applyThemeColors(html);
    html = insertLayoutBlocks(html, cp);
    html = injectFooterPay(html);
    html = injectAdminLink(html);
    try {
      html = require('./seo').applyPageSeo(html, { urlPath: cp });
    } catch { /* SEO optional */ }
    const tuitionAccess = require('./tuition-access');
    if (!tuitionAccess.allowed(req)) html = tuitionAccess.stripPublic(html);
    html = normalizeIndexHtmlLinks(html);
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(html);
  };
}

function listPages() {
  const out = [];
  const skipDir = /^(admin|docs|wp-content|wp-includes|wp-json|_debug-header|node_modules|server|scripts|data|assets|r|feed|comments)$/;
  (function walk(d) {
    for (const e of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) {
      if (e.isDirectory()) { if (!skipDir.test(e.name) && !e.name.startsWith('.')) walk(d ? d + '/' + e.name : e.name); }
      else if (e.name === 'index.html') {
        const html = fs.readFileSync(path.join(ROOT, d, e.name), 'utf8');
        if (!html.includes('<main')) continue;
        const title = ((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1] || d || 'Головна').replace(/<[^>]+>/g, '').trim();
        out.push({ path: '/' + (d ? d + '/' : ''), title: d ? title : 'Головна сторінка' });
      }
    }
  })('');
  const dup = /^\/(kindergarten|elementary-school|secondary-school|high-school|correctional-treatment-block|seminar|rules|history|media|methodical-materials|waldorf-pedagogy)\/$/;
  return out.filter((p) => !dup.test(p.path)).sort((a, b) => a.path.localeCompare(b.path));
}

function createAdminRouter() {
  const r = express.Router();
  r.get('/pages', (_q, res) => res.json({ items: listPages() }));
  r.get('/page', (q, res) => {
    const p = String(q.query.path || '/'); const fp = fileFor(p); if (!fp) return res.status(404).json({ error: 'Сторінку не знайдено' });
    const cp = canonicalPath(p);
    const ov = (loadOv().pages || {})[cp] || {};
    const html = fs.readFileSync(fp, 'utf8');
    const cars = pageCarousels(html, ov, cp);
    const hidden = new Set(cars.flatMap((c) => c.itemIds));
    const items = listItems(html).filter((it) => !hidden.has(it.id)).map((it) => ({ ...it, override: ov[it.id] && ov[it.id].h === it.h ? ov[it.id] : null }));
    const carousels = cars.map((c) => ({ id: c.id, kind: c.kind, label: c.label, slides: c.slides, custom: !!c.custom }));
    const lay = layoutFor(cp);
    const dropped = new Set(lay.hidden);
    const withRemoved = items.map((it) => ({ ...it, removed: dropped.has(it.id) }));
    res.json({ path: cp, items: withRemoved, carousels, layout: lay });
  });
  r.put('/carousel', (q, res) => {
    const p = canonicalPath(String(q.body.path || ''));
    const fp = fileFor(p);
    if (!fp) return res.status(404).json({ error: 'Сторінку не знайдено' });
    const id = String(q.body.id || '');
    const car = findCarousels(fs.readFileSync(fp, 'utf8')).find((c) => c.id === id && c.kind === 'photo');
    if (!car) return res.status(404).json({ error: 'Карусель не знайдено' });
    const slides = cleanSlides(q.body.slides);
    const d = loadOv();
    d.carousels = d.carousels || {};
    d.carousels[p] = d.carousels[p] || {};
    d.carousels[p][id] = slides;
    writeJson(OV_FILE, d);
    res.json({ ok: true, count: slides.length, slides });
  });
  r.delete('/carousel', (q, res) => {
    const p = canonicalPath(String(q.query.path || ''));
    const id = String(q.query.id || '');
    const d = loadOv();
    if (d.carousels && d.carousels[p]) delete d.carousels[p][id];
    writeJson(OV_FILE, d);
    res.json({ ok: true });
  });
  r.put('/layout', (q, res) => {
    const p = canonicalPath(String(q.body.path || ''));
    if (!fileFor(p)) return res.status(404).json({ error: 'Сторінку не знайдено' });
    const hidden = Array.isArray(q.body.hidden) ? [...new Set(q.body.hidden.map(String))].slice(0, 500) : [];
    const blocks = cleanBlocks(q.body.blocks);
    const d = loadOv();
    d.layout = d.layout || {};
    d.layout[p] = { hidden, blocks };
    writeJson(OV_FILE, d);
    res.json({ ok: true, hidden, blocks, count: blocks.length });
  });
  r.put('/page', (q, res) => {
    const p = canonicalPath(String(q.body.path || '')); const fp = fileFor(p); if (!fp) return res.status(404).json({ error: 'Сторінку не знайдено' });
    const it = listItems(fs.readFileSync(fp, 'utf8')).find((x) => x.id === q.body.id); if (!it) return res.status(404).json({ error: 'Елемент не знайдено' });
    const d = loadOv(); d.pages = d.pages || {}; d.pages[p] = d.pages[p] || {};
    const o = { h: it.h, updatedAt: new Date().toISOString(), by: q.user && q.user.username };
    if (it.type === 'text') o.html = String(q.body.html ?? it.html).slice(0, 20000).replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
    else {
      if (q.body.src) {
        o.src = String(q.body.src);
        const prevSrc = (d.pages[p][it.id] && d.pages[p][it.id].src) || it.src;
        syncGalleryMedia(prevSrc, o.src);
        syncRhythmEvent(fs.readFileSync(fp, 'utf8'), prevSrc, o.src, it.src);
      }
      if (q.body.pos) o.pos = String(q.body.pos).replace(/[^0-9.% ]/g, '');
      if (q.body.alt !== undefined) o.alt = String(q.body.alt);
    }
    d.pages[p][it.id] = o; writeJson(OV_FILE, d); res.json({ ok: true, override: o });
  });
  r.delete('/page', (q, res) => {
    const p = canonicalPath(String(q.query.path || '')); const d = loadOv();
    if (d.pages && d.pages[p]) delete d.pages[p][String(q.query.id)];
    writeJson(OV_FILE, d); res.json({ ok: true });
  });
  r.get('/banners', (_q, res) => {
    const bn = loadBn().pages || {};
    const items = listPages().map((p) => {
      const fp = fileFor(p.path); const cur = fp ? currentBanner(fs.readFileSync(fp, 'utf8')) : '';
      return { ...p, kind: 'static', original: cur.replace(/^(\.\.\/|\.\/)+/, '/'), override: bn[p.path] || null };
    });
    let cms = []; try { cms = (readJson('pages.json', { items: [] }).items || []); } catch { /* */ }
    for (const c of cms) if (c.slug && !fileFor((c.path || '/p/' + c.slug).replace(/\/?$/, '/'))) { const pth = '/p/' + c.slug + '/'; items.push({ path: pth, title: c.title || c.slug, kind: 'cms', original: '/wp-content/themes/waldorf/images/banner.jpg', override: bn[pth] || null }); }
    for (const pth of ['/batky/', '/vypusknyky/']) if (!items.find((x) => x.path === pth)) items.push({ path: pth, title: pth, kind: 'generated', original: '/wp-content/themes/waldorf/images/banner.jpg', override: bn[pth] || null });
    res.json({ items });
  });
  r.put('/banner', (q, res) => {
    const p = canonicalPath(String(q.body.path || '')); const src = String(q.body.src || '').trim().replace(/^(\.\.\/|\.\/)+/, '/');
    if (!p.startsWith('/') || !/^\/(data\/uploads|wp-content)\//.test(src)) return res.status(400).json({ error: 'Оберіть зображення з медіатеки' });
    const pos = String(q.body.pos || '50% 50%').replace(/[^0-9.% ]/g, '').slice(0, 20);
    const d = loadBn(); d.pages = d.pages || {}; d.pages[p] = { src, pos, updatedAt: new Date().toISOString(), by: q.user && q.user.username };
    writeJson(BN_FILE, d); res.json({ ok: true, override: d.pages[p] });
  });
  r.delete('/banner', (q, res) => { const d = loadBn(); if (d.pages) delete d.pages[canonicalPath(String(q.query.path || ''))]; writeJson(BN_FILE, d); res.json({ ok: true }); });
  return r;
}

module.exports = { applyNav, createMiddleware, createAdminRouter, listItems, applyOverrides, applyBanner, listPages, pageCarousels, applyCarouselLists, findCarousels, cleanSlides, applyThemeColors, injectFooterPay, injectAdminLink };


/* UNIFIED-LEGACY: старі WP-сторінки й записи → стиль «Структури школи».
   Хлібні крихти лишаються в .content, решта вмісту переноситься в персикову рвану підкладку
   (.levels.st-page) з читабельною кремовою карткою (.st-textcard) або широким блоком для списку новин. */
function applyUnified(html) {
  const mStart = html.search(/<main class="page[^"]*">/);
  if (mStart < 0) return html;
  const cIdx = html.indexOf('<div class="content">', mStart);
  const mEnd = html.indexOf('</main>', mStart);
  if (cIdx < 0 || mEnd < 0 || cIdx > mEnd) return html;
  // кінець .content — балансування div
  const re = /<\/?div\b[^>]*>/g; re.lastIndex = cIdx; let depth = 0, cEnd = -1, m;
  while ((m = re.exec(html))) { depth += m[0][1] === '/' ? -1 : 1; if (depth === 0) { cEnd = m.index; break; } if (m.index > mEnd) break; }
  if (cEnd < 0 || cEnd > mEnd) { cEnd = html.lastIndexOf('</div>', mEnd); if (cEnd <= cIdx) return html; } // незбалансовані div у дзеркалі
  const inner = html.slice(cIdx + '<div class="content">'.length, cEnd);
  const bc = inner.match(/^\s*<div class="breadcrumbs"[\s\S]*?<\/div>/);
  const rest = bc ? inner.slice(bc[0].length) : inner;
  if (!rest.replace(/<[^>]+>/g, '').trim() && !/<img|<iframe/.test(rest)) return html;
  if (/class="(levels|cms-body|cal-|school-docs|cms-hub|contacts|st-)/.test(rest) || /class="levels/.test(html.slice(cEnd, mEnd))) return html;
  const t = (html.slice(mStart, cIdx).match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ''])[1].trim();
  const wide = /class="news-list/.test(rest);
  const body = wide ? '<div class="st-wide st-news">' + rest + '</div>' : '<div class="st-textcard st-legacy-text">' + rest + '</div>';
  const panel = '<div class="levels rel flex st-page st-page--text st-legacy" id="st-page">' + (t ? '<h2>' + t + '</h2>' : '') + body + '</div>';
  return html.slice(0, cIdx) + '<div class="content">' + (bc ? bc[0] : '') + '</div>' + panel + html.slice(cEnd + 6);
}
module.exports.applyUnified = applyUnified;
