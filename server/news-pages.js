// Живі новини на публічному сайті: HTML збирається на кожен запит з data/news.json.
// Кешу в пам'яті немає — правки з адмінки видно одразу, без перезапуску Node.js.
const fs = require('fs');
const path = require('path');
const newsRoutes = require('./routes/news');
const { wrapInShell } = require('./site-shell');
const { normalizeIndexHtmlLinks } = require('./clean-urls');

const ROOT = path.join(__dirname, '..');
const HOME_NEWS_LIMIT = 5;
const RESERVED_SLUGS = new Set([
  'news', 'admin', 'api', 'data', 'assets', 'server', 'scripts', 'docs', 'node_modules',
  'contacts', 'help-us', 'about-us', 'school-structure', 'nash-kalendar', 'batky', 'vypusknyky',
  'kindergarten', 'elementary-school', 'secondary-school', 'high-school',
  'correctional-treatment-block', 'seminar', 'rules', 'history', 'media',
  'methodical-materials', 'waldorf-pedagogy', 'feed', 'comments', 'r',
  'wp-content', 'wp-includes', 'wp-json', 'p',
]);

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function publicMediaUrl(u) {
  u = String(u || '').trim();
  if (!u) return '/wp-content/themes/waldorf/images/no-image.png';
  if (/^https?:\/\//i.test(u) || u.startsWith('/')) return u;
  if (u.startsWith('./')) return '/' + u.slice(2);
  return '/' + u.replace(/^(\.\.\/)+/, '');
}

function formatDate(iso) {
  const [y, m, d] = String(iso || '').slice(0, 10).split('-');
  if (!y || !m || !d) return String(iso || '');
  return `${d}.${m}.${y}`;
}

function posAttr(pos) {
  const s = String(pos || '');
  if (!/^\d{1,3}% \d{1,3}%$/.test(s)) return '';
  return ` style="object-position:${s} !important"`;
}

function newsHref(item) {
  return '/' + encodeURIComponent(item.slug) + '/';
}

function publishedList() {
  return newsRoutes.publicList();
}

function findBySlug(slug) {
  const key = String(slug || '');
  if (!key) return null;
  return (newsRoutes.load().items || []).find((n) => n && n.slug === key) || null;
}

function publishedBySlug(slug) {
  const item = findBySlug(slug);
  return item && item.status === 'published' ? item : null;
}

function isLegacyNewsSlug(slug) {
  if (!slug || RESERVED_SLUGS.has(slug) || !/^[a-z0-9-]+$/i.test(slug)) return false;
  const fp = path.join(ROOT, slug, 'index.html');
  if (!fp.startsWith(ROOT) || !fs.existsSync(fp)) return false;
  try {
    const html = fs.readFileSync(fp, 'utf8');
    return /href="\/news\/"|class="post post-post current-item"|Новини Категорія/.test(html);
  } catch {
    return false;
  }
}

function articleSlugFromPath(urlPath) {
  const p = String(urlPath || '').split(/[?#]/)[0];
  let m = p.match(/^\/p\/([a-z0-9-]+)\/?$/i) || p.match(/^\/p\/([a-z0-9-]+)\/index\.html$/i);
  if (m) return { slug: m[1], kind: 'cms' };
  m = p.match(/^\/([a-z0-9-]+)\/?$/i) || p.match(/^\/([a-z0-9-]+)\/index\.html$/i);
  if (m) return { slug: m[1], kind: 'root' };
  return null;
}

function renderHomeCards(items) {
  return (items || []).slice(0, HOME_NEWS_LIMIT).map((n) => `<a href="${esc(newsHref(n))}" class="new flex">
					<img src="${esc(publicMediaUrl(n.cover))}" alt=""${posAttr(n.coverPos)}>
					<div class="title">${esc(n.title)}</div>
					<div class="date">${esc(formatDate(n.date))}</div>
					<div class="info">${esc(n.excerpt || '')}</div>
					<div class="btn">Читати далі</div>
				</a>`).join('\n');
}

function renderListCards(items) {
  if (!(items || []).length) {
    return '<p class="st-intro">Наразі опублікованих новин немає.</p>';
  }
  return items.map((n) => `<a href="${esc(newsHref(n))}" class="new flex">
							<img src="${esc(publicMediaUrl(n.cover))}" alt=""${posAttr(n.coverPos)}>
							<div class="right flex">
								<div class="title">${esc(n.title)}</div>
								<div class="date">${esc(formatDate(n.date))}</div>
								<div class="info">${esc(n.excerpt || '')}</div>
								<div class="btn orange">Читати далі</div>
							</div>
						</a>`).join('\n');
}

function replaceNewsBox(html, inner) {
  const start = html.search(/<div\b[^>]*\bdata-cms="news"[^>]*>/);
  if (start < 0) return html;
  const openEnd = html.indexOf('>', start);
  if (openEnd < 0) return html;
  let i = openEnd + 1;
  let depth = 1;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose < 0) return html;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth++;
      i = nextOpen + 4;
    } else {
      depth--;
      if (depth === 0) {
        const openTag = html.slice(start, openEnd + 1).replace(/\sdata-ssr-news="[^"]*"/, '');
        const marked = openTag.replace(/>$/, ' data-ssr-news="1">');
        return html.slice(0, start) + marked + '\n' + inner + '\n\t\t\t' + html.slice(nextClose);
      }
      i = nextClose + 6;
    }
  }
  return html;
}

function applyHomeNews(html) {
  const cards = renderHomeCards(publishedList());
  const inner = `\t\t\t\t<h2>Новини</h2>\n${cards}\n\t\t\t\t<div class="all-news">\n\t\t\t\t\t<a href="/news/" class="btn orange">Всі новини</a>\n\t\t\t\t</div>`;
  return replaceNewsBox(html, inner);
}

function replaceBalancedDiv(html, openRe, inner) {
  const m = html.match(openRe);
  if (!m) return html;
  const start = m.index;
  const openEnd = html.indexOf('>', start);
  if (openEnd < 0) return html;
  let i = openEnd + 1;
  let depth = 1;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose < 0) return html;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth++;
      i = nextOpen + 4;
    } else {
      depth--;
      if (depth === 0) {
        return html.slice(0, openEnd + 1) + '\n' + inner + '\n\t\t\t\t\t' + html.slice(nextClose);
      }
      i = nextClose + 6;
    }
  }
  return html;
}

function applyNewsList(html) {
  return replaceBalancedDiv(html, /<div class="news-list">/, renderListCards(publishedList()));
}

function patchStaticArticle(html, item) {
  const cover = publicMediaUrl(item.cover);
  html = html.replace(
    /(<div class="banner[^"]*"[^>]*style="[^"]*background:\s*url\(')[^']+('\))/i,
    `$1${cover}$2`
  );
  html = html.replace(
    /(<div class="banner[^"]*"[^>]*style="[^"]*background:\s*url\(")[^"]+("\))/i,
    `$1${cover}$2`
  );
  html = html.replace(/(<div class="info rel flex">\s*<h1>)[\s\S]*?(<\/h1>)/, `$1\n\t\t\t\t\t${esc(item.title)}\t\t\t\t\t$2`);
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${esc(item.title)}</title>`);
  html = html.replace(
    /(<span property="name" class="post post-post current-item">)[\s\S]*?(<\/span>)/,
    `$1${esc(item.title)}$2`
  );
  const dateHtml = item.date ? `<p class="date">${esc(formatDate(item.date))}</p>\n` : '';
  const body = String(item.body || '');
  const cIdx = html.indexOf('<div class="content">');
  if (cIdx < 0) return html;
  const bcIdx = html.indexOf('<div class="breadcrumbs"', cIdx);
  if (bcIdx < 0) return html;
  const bcEnd = html.indexOf('</div>', bcIdx);
  if (bcEnd < 0) return html;
  const contentOpenEnd = html.indexOf('>', cIdx);
  // Балансуємо .content, щоб замінити лише текст новини і зберегти галерею після нього.
  let depth = 1;
  let contentEnd = -1;
  let pos = contentOpenEnd + 1;
  while (pos < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', pos);
    const nextClose = html.indexOf('</div>', pos);
    if (nextClose < 0) break;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth++;
      pos = nextOpen + 4;
    } else {
      depth--;
      if (depth === 0) contentEnd = nextClose;
      pos = nextClose + 6;
    }
  }
  if (contentEnd < 0) return html;
  return html.slice(0, bcEnd + 6) + '\n' + dateHtml + body + '\n\t\t' + html.slice(contentEnd);
}

function renderGeneratedArticle(item, urlPath) {
  const pageStyle = require('./page-style');
  const cover = publicMediaUrl(item.cover);
  const showCover = cover && !/no-image\.png(?:\?|$)/i.test(cover);
  const dateHtml = item.date ? `<p class="date">${esc(formatDate(item.date))}</p>` : '';
  const coverHtml = showCover
    ? `<p><img src="${esc(cover)}" alt="${esc(item.title)}"${posAttr(item.coverPos)}></p>`
    : '';
  const body = `${dateHtml}${coverHtml}${item.body || ''}<p><a class="btn orange" href="/news/">← До новин</a></p>`;
  const plain = String(item.excerpt || item.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  let html = wrapInShell({
    title: item.title,
    urlPath: urlPath || newsHref(item),
    crumbs: [['Новини', '/news/']],
    bodyHtml: '',
    description: plain.slice(0, 155) || item.title,
    image: showCover ? cover : undefined,
    extraHead: '<style>.st-news-article img,.st-page .st-textcard img{display:block;max-width:100%;height:auto;margin:0.8em auto}</style>',
    after: pageStyle.renderStyled({ slug: item.slug, title: item.title, body }),
  });
  if (!html) return null;
  html = html.replace('<main class="page">', '<main class="page st-news-article">');
  return normalizeIndexHtmlLinks(html);
}

function sendHtml(res, html) {
  res.set('Cache-Control', 'no-cache');
  return res.type('html').send(html);
}

function createArticleMiddleware({ sendNotFound }) {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    const hit = articleSlugFromPath(req.path);
    if (!hit) return next();
    if (hit.kind === 'root' && RESERVED_SLUGS.has(hit.slug)) return next();
    if (hit.kind === 'cms') {
      try {
        const pagesRoutes = require('./routes/pages');
        if (pagesRoutes.publicBySlug(hit.slug)) return next();
      } catch { /* pages optional */ }
    }
    const item = findBySlug(hit.slug);
    const published = item && item.status === 'published' ? item : null;
    const legacy = hit.kind === 'root' && isLegacyNewsSlug(hit.slug);
    if (published) {
      if (hit.kind === 'root' && legacy) return next();
      const html = renderGeneratedArticle(published, hit.kind === 'cms' ? '/p/' + published.slug + '/' : newsHref(published));
      if (!html) return sendNotFound(req, res);
      return sendHtml(res, html);
    }
    if (item || legacy) return sendNotFound(req, res);
    return next();
  };
}

module.exports = {
  HOME_NEWS_LIMIT,
  publishedList,
  publishedBySlug,
  findBySlug,
  isLegacyNewsSlug,
  articleSlugFromPath,
  applyHomeNews,
  applyNewsList,
  patchStaticArticle,
  renderGeneratedArticle,
  createArticleMiddleware,
  newsHref,
};
