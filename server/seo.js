// SEO: SITE_URL, мета-теги, Open Graph, Schema.org, технічні хости CityHost.
const SITE_URL = (process.env.SITE_URL || 'https://stupeni.od.ua').replace(/\/$/, '');
const SITE_NAME = 'Вальдорфський ліцей «Ступені»';
const SITE_TITLE_SUFFIX = '"Ступені" Вальдорфський ліцей і дитячий садок';
const DEFAULT_OG_IMAGE = '/wp-content/uploads/2023/08/logo.png';
const HOME_DESCRIPTION =
  'Вальдорфська школа «Ступені» в Одесі — вальдорфський ліцей і дитячий садок. Приймаємо дітей від садочка до старшої школи.';

// Реальні контакти зі сторінки /contacts/ (і дефолтів settings.js) — без вигаданих даних.
const ORG = {
  name: 'Вальдорфський ліцей «Ступені»',
  alternateName: 'Вальдорфська школа «Ступені»',
  streetAddress: "вул. Сім'ї Глодан, 31-А",
  addressLocality: 'Одеса',
  postalCode: '65104',
  addressCountry: 'UA',
  addressText: "Україна 65104, м. Одеса, вул. Сім'ї Глодан, 31-А (колишня вул. Ільфа та Петрова)",
  emails: ['stupeni@waldorf-school.org', 'waldorf.stupeni@gmail.com'],
  telephones: ['+380487997024', '+380487997025', '+380487156622'],
  sameAs: [
    'https://www.facebook.com/waldorf.stupeni',
    'https://www.instagram.com/waldorf.stupeni/',
    'https://www.youtube.com/@WaldorfStupeni',
    'https://www.tiktok.com/@stupeni_school',
  ],
};

function escapeHtml(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripTags(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalPath(urlPath) {
  let p = String(urlPath || '/').split(/[?#]/)[0];
  if (!p.startsWith('/')) p = '/' + p;
  p = p.replace(/index\.html$/i, '');
  if (p !== '/' && !p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  return p || '/';
}

function absoluteUrl(pathOrUrl) {
  const s = String(pathOrUrl || '').trim();
  if (!s) return SITE_URL + DEFAULT_OG_IMAGE;
  if (/^https?:\/\//i.test(s)) return s.replace(/^https?:\/\/[^/]+/i, SITE_URL);
  return SITE_URL + (s.startsWith('/') ? s : '/' + s);
}

function isTechnicalHost(hostHeader) {
  const host = String(hostHeader || '')
    .split(':')[0]
    .toLowerCase();
  return host === 'chost.com.ua' || host.endsWith('.chost.com.ua');
}

function matchAttr(html, re) {
  const m = html.match(re);
  return m ? stripTags(m[1] || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>') : '';
}

function pageTitle(title) {
  const t = stripTags(title || '').trim();
  if (!t) return SITE_TITLE_SUFFIX;
  if (t.includes('Ступені') && /ліцей|школа|садочок|садок/i.test(t)) return t;
  return `${t} | ${SITE_TITLE_SUFFIX}`;
}

function resolveDescription(urlPath, provided, html) {
  const path = canonicalPath(urlPath);
  if (provided) return stripTags(provided).slice(0, 300);
  const existing = matchAttr(html, /<meta\s+name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)
    || matchAttr(html, /<meta\s+content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
  if (path === '/') {
    // Старе дзеркало обрізає цитату Рудольфа — для головної даємо повноцінний опис.
    if (!existing || /благоговінням|Rudolf|Рудольф|…$|\.{3}$/.test(existing)) return HOME_DESCRIPTION;
  }
  if (existing && existing.length > 40 && !/…$|\.{3}$/.test(existing.trim())) return existing.slice(0, 300);
  if (existing) {
    // Обрізаний опис зі старого дзеркала — доповнюємо ключовими словами школи.
    const base = existing.replace(/[….]+\s*$/, '').trim();
    const suffix = ' Вальдорфська школа «Ступені», Одеса.';
    return (base + suffix).slice(0, 300);
  }
  const h1 = matchAttr(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) return `${h1} — вальдорфський ліцей і дитячий садок «Ступені» в Одесі.`.slice(0, 300);
  return HOME_DESCRIPTION;
}

function resolveTitle(urlPath, provided, html) {
  if (provided) return pageTitle(provided);
  const existing = matchAttr(html, /<title>([\s\S]*?)<\/title>/i);
  if (existing) return existing;
  const h1 = matchAttr(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i);
  return pageTitle(h1 || (canonicalPath(urlPath) === '/' ? SITE_TITLE_SUFFIX : 'Сторінка'));
}

function replaceOrInsert(html, pattern, tag) {
  if (pattern.test(html)) return html.replace(pattern, () => tag);
  // Нові SEO-теги ставимо поруч із canonical / існуючими OG, а не в кінець <head>.
  const anchors = [
    /(<meta\s+property=["']og:[a-z_:]+["'][^>]*>)/i,
    /(<link\s+rel=["']canonical["'][^>]*>)/i,
    /(<meta\s+name=["']description["'][^>]*>)/i,
    /(<title>[\s\S]*?<\/title>)/i,
  ];
  for (const re of anchors) {
    if (re.test(html)) {
      // Вставляємо ПІСЛЯ останнього підходящого якоря в <head>
      let last = null;
      const find = new RegExp(re.source, 'gi');
      let m;
      while ((m = find.exec(html))) last = m;
      if (last) {
        const at = last.index + last[0].length;
        return html.slice(0, at) + '\n' + tag + html.slice(at);
      }
    }
  }
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${tag}\n</head>`);
  return tag + html;
}

function buildOrgJsonLd() {
  let settings = {};
  try {
    settings = require('./routes/settings').load() || {};
  } catch {
    /* defaults */
  }
  const email = String(settings.email || ORG.emails[0]).trim() || ORG.emails[0];
  const emails = [...new Set([email, ...ORG.emails].filter(Boolean))];
  const logo = absoluteUrl(DEFAULT_OG_IMAGE);
  const data = {
    '@context': 'https://schema.org',
    '@type': ['School', 'EducationalOrganization'],
    name: ORG.name,
    alternateName: ORG.alternateName,
    url: SITE_URL + '/',
    logo,
    image: logo,
    email: emails.length === 1 ? emails[0] : emails,
    telephone: ORG.telephones,
    address: {
      '@type': 'PostalAddress',
      streetAddress: ORG.streetAddress,
      addressLocality: ORG.addressLocality,
      postalCode: ORG.postalCode,
      addressCountry: ORG.addressCountry,
    },
    sameAs: ORG.sameAs,
  };
  return data;
}

function jsonLdTag() {
  const json = JSON.stringify(buildOrgJsonLd()).replace(/</g, '\\u003c');
  return `<script type="application/ld+json" id="st-org-jsonld">${json}</script>`;
}

/**
 * Оновлює SEO-мета без дублювання тегів: canonical, description, повний набір OG, JSON-LD.
 * @param {string} html
 * @param {{ urlPath?: string, title?: string, description?: string, image?: string }} [opts]
 */
function applyPageSeo(html, opts = {}) {
  if (!html || typeof html !== 'string' || !/<html[\s>]/i.test(html)) return html;
  const urlPath = canonicalPath(opts.urlPath || '/');
  const pageUrl = SITE_URL + (urlPath === '/' ? '/' : urlPath);
  const title = resolveTitle(urlPath, opts.title, html);
  const ogTitle = stripTags(opts.ogTitle || opts.title || title)
    .replace(/\s*\|\s*&quot;Ступені&quot;.*$/i, '')
    .replace(/\s*\|\s*"Ступені".*$/i, '')
    .trim() || title;
  const description = resolveDescription(urlPath, opts.description, html);
  const ogImage = absoluteUrl(opts.image || DEFAULT_OG_IMAGE);
  const escTitle = escapeHtml(title);
  const escOgTitle = escapeHtml(ogTitle);
  const escDesc = escapeHtml(description);
  const escUrl = escapeHtml(pageUrl);
  const escImg = escapeHtml(ogImage);
  const escSite = escapeHtml(SITE_NAME);

  let out = html;
  out = replaceOrInsert(out, /<title>[\s\S]*?<\/title>/i, `<title>${escTitle}</title>`);
  out = replaceOrInsert(out, /<link\s+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${escUrl}" />`);
  out = replaceOrInsert(
    out,
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escDesc}" />`
  );
  // name=description у зворотному порядку атрибутів
  out = out.replace(/<meta\s+content=["'][^"']*["']\s+name=["']description["'][^>]*>/i, () => `<meta name="description" content="${escDesc}" />`);

  out = replaceOrInsert(out, /<meta\s+property=["']og:type["'][^>]*>/i, `<meta property="og:type" content="website" />`);
  out = replaceOrInsert(out, /<meta\s+property=["']og:locale["'][^>]*>/i, `<meta property="og:locale" content="uk_UA" />`);
  out = replaceOrInsert(out, /<meta\s+property=["']og:site_name["'][^>]*>/i, `<meta property="og:site_name" content="${escSite}" />`);
  out = replaceOrInsert(out, /<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${escOgTitle}" />`);
  out = replaceOrInsert(out, /<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${escDesc}" />`);
  out = replaceOrInsert(out, /<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${escUrl}" />`);
  out = replaceOrInsert(out, /<meta\s+property=["']og:image["'][^>]*>/i, `<meta property="og:image" content="${escImg}" />`);

  if (/id=["']st-org-jsonld["']/.test(out)) {
    out = out.replace(/<script\b[^>]*id=["']st-org-jsonld["'][^>]*>[\s\S]*?<\/script>/i, () => jsonLdTag());
  } else {
    out = replaceOrInsert(out, /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/i, jsonLdTag());
    if (!/id=["']st-org-jsonld["']/.test(out)) {
      out = out.replace(/<\/head>/i, `${jsonLdTag()}\n</head>`);
    }
  }

  // Старі абсолютні URL дзеркала в SEO-тегах → SITE_URL (якщо лишилися поза canonical/og)
  out = out.replace(/https?:\/\/(www\.)?waldorf-stupeni\.school/gi, SITE_URL);
  return out;
}

/**
 * CityHost передає PORT як шлях Unix-сокета; локально — число.
 * @returns {{ mode: 'socket', path: string } | { mode: 'tcp', port: number, host: string }}
 */
function resolveListenTarget() {
  const raw = process.env.PORT;
  if (raw != null && String(raw).trim() !== '') {
    const s = String(raw).trim();
    if (!/^\d+$/.test(s)) return { mode: 'socket', path: s };
    const port = Number(s);
    if (Number.isFinite(port) && port > 0) {
      return { mode: 'tcp', port, host: process.env.HOST || '127.0.0.1' };
    }
  }
  return { mode: 'tcp', port: 5180, host: process.env.HOST || '127.0.0.1' };
}

module.exports = {
  SITE_URL,
  SITE_NAME,
  SITE_TITLE_SUFFIX,
  DEFAULT_OG_IMAGE,
  HOME_DESCRIPTION,
  ORG,
  escapeHtml,
  canonicalPath,
  absoluteUrl,
  isTechnicalHost,
  applyPageSeo,
  buildOrgJsonLd,
  jsonLdTag,
  pageTitle,
  resolveListenTarget,
};
