// «Екрани, гаджети і навчання»: data/screens-learning.json
const express = require('express');
const { createCollection } = require('./routes/collection');
const { wrapInShell, escapeHtml: esc } = require('./site-shell');
const { readJson, writeJson } = require('./store');

const BASE = '/about-us/ekrany-gadzhety-navchannya/';
const FILE = 'screens-learning.json';

const itemsCol = createCollection({
  file: FILE,
  fields: {
    title: 's', slug: 's', kind: 's', short: 's', detail: 's', image: 's', imagePos: 's',
    sourceUrl: 's', sourceLabel: 's', lang: 's', order: 'number', visible: 'bool', hasPage: 'bool',
  },
});

const paras = (t) => String(t || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
const md = (t) => paras(t).map((l) => (l.startsWith('## ') ? `<h3>${esc(l.slice(3))}</h3>` : `<p>${esc(l)}</p>`)).join('\n');
const url = (it) => BASE + encodeURIComponent(it.slug) + '/';

function publicList() {
  return itemsCol.publicList().sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.title || '').localeCompare(String(b.title || ''), 'uk'));
}

function photo(it) {
  if (it.image) {
    const pos = it.imagePos ? ` style="object-position:${esc(it.imagePos)}"` : '';
    return `<img src="${esc(it.image)}" alt="${esc(it.title)}" loading="lazy"${pos}>`;
  }
  return `<div class="st-club-ph" role="img" aria-label="Ілюстрація"><span class="st-club-ph__icon">✦</span><b>${esc(it.title)}</b></div>`;
}

/** Прев'ю для картки: короткий опис і 1–2 перші абзаци тексту (до 3 абзаців). */
function cardExcerpt(it) {
  const out = [];
  if (it.short) out.push(it.short);
  for (const p of paras(it.detail).filter((l) => !l.startsWith('## '))) {
    if (out.length >= 3) break;
    out.push(p);
  }
  return out.slice(0, 3).map((p) => `<p>${esc(p)}</p>`).join('\n');
}

function renderList() {
  const raw = readJson(FILE, { intro: '', items: [] });
  const intro = raw.intro || '';
  const items = publicList();
  const uk = items.filter((x) => x.lang !== 'foreign');
  const foreign = items.filter((x) => x.lang === 'foreign');

  const card = (it) => `
			<div class="level flex st-club st-screen-card" id="${esc(it.slug)}">
				<div class="level-photo">${photo(it)}</div>
				<div class="info">
					<p class="st-club-kind">${esc(it.kind || (it.lang === 'foreign' ? 'Іноземне джерело' : 'Матеріал'))}</p>
					<h3>${esc(it.title)}</h3>
					<div class="desc st-screen-excerpt">${cardExcerpt(it)}</div>
					<div class="st-actions">
						${it.hasPage !== false ? `<a class="btn orange" href="${url(it)}">Детальніше →</a>` : ''}
						${it.sourceUrl ? `<a class="btn" href="${esc(it.sourceUrl)}" target="_blank" rel="noopener">Оригінал${it.sourceLabel ? ': ' + esc(it.sourceLabel) : ''}</a>` : ''}
					</div>
				</div>
			</div>`;

  const block = (title, list) => list.length
    ? `<h3 class="docs-section-title" style="width:100%;margin-top:2rem">${esc(title)}</h3>\n${list.map(card).join('\n')}`
    : '';

  return `<div class="levels rel flex" id="levels">
			<h2>Екрани, гаджети і навчання</h2>
			<div class="st-intro">${paras(intro).map((p) => `<p>${esc(p)}</p>`).join('\n')}
			<p>Див. також позицію школи: <a href="/about-us/media/">«Медіа в освітньому процесі»</a>.</p></div>
${block('Матеріали українською та з українських джерел', uk)}
${block('Іноземні джерела', foreign)}
		</div>`;
}

/** CRUD для адмінки: вступ + матеріали (окремий підшлях /items). */
function createAdminRouter() {
  const router = express.Router();
  router.get('/', (_q, res) => {
    const d = readJson(FILE, { intro: '', items: [] });
    const items = [...(d.items || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
    res.json({ intro: d.intro || '', items });
  });
  router.put('/intro', (q, res) => {
    if (!q.body || typeof q.body.intro !== 'string') {
      return res.status(400).json({ error: 'Не передано текст вступу' });
    }
    const d = readJson(FILE, { intro: '', items: [] });
    d.intro = q.body.intro.trim();
    writeJson(FILE, d);
    res.json({ ok: true, intro: d.intro });
  });
  router.use('/items', itemsCol.createAdminRouter());
  return router;
}

function mount(app) {
  const slash = (q, res, next) => (q.originalUrl.split('?')[0].endsWith('/') ? next() : res.redirect(301, q.originalUrl.split('?')[0] + '/'));

  app.get('/about-us/ekrany-gadzhety-navchannya', slash);
  app.get('/about-us/ekrany-gadzhety-navchannya/', (_q, res) => {
    const html = wrapInShell({
      title: 'Екрани, гаджети і навчання',
      urlPath: BASE,
      crumbs: [['Про нас', '/about-us/']],
      description: 'Добірка матеріалів про смартфони в школах, екранний час, письмо від руки та повернення до паперових підручників.',
      bodyHtml: '',
      after: renderList(),
    });
    res.type('html').send(html);
  });

  app.get('/about-us/ekrany-gadzhety-navchannya/:slug', slash);
  app.get('/about-us/ekrany-gadzhety-navchannya/:slug/', (q, res, next) => {
    const it = publicList().find((x) => x.slug === q.params.slug && x.hasPage !== false);
    if (!it) return next();
    const body = `<div class="st-club-page st-screen-page">
	<div class="st-club-hero">${photo(it)}</div>
	<p class="st-club-kind">${esc(it.kind || 'Матеріал')}</p>
	${it.short ? `<p class="st-club-lead">${esc(it.short)}</p>` : ''}
	${md(it.detail || '')}
	<div class="st-actions">
		${it.sourceUrl ? `<a class="btn orange" href="${esc(it.sourceUrl)}" target="_blank" rel="noopener">Читати оригінал${it.sourceLabel ? ' — ' + esc(it.sourceLabel) : ''}</a>` : ''}
		<a class="btn" href="${BASE}">← Усі матеріали</a>
	</div>
</div>`;
    res.type('html').send(wrapInShell({
      title: it.title,
      urlPath: url(it),
      crumbs: [['Про нас', '/about-us/'], ['Екрани, гаджети і навчання', BASE]],
      description: it.short || it.title,
      bodyHtml: body,
    }));
  });
}

module.exports = { mount, publicList, createAdminRouter };