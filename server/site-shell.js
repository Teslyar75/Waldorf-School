// Спільна оболонка сайту (шапка, меню, банер, футер) для згенерованих сторінок.
// Береться з існуючої внутрішньої сторінки дзеркала, щоб стиль був єдиним.
const fs = require('fs');
const path = require('path');
const { SITE_URL, applyPageSeo, escapeHtml } = require('./seo');


const ROOT = path.join(__dirname, '..');
const TEMPLATE = path.join(ROOT, 'about-us', 'history', 'index.html');

/**
 * @param {object} o
 * @param {string} o.title       Заголовок сторінки (банер + <title>)
 * @param {string} o.bodyHtml    Вміст під банером (всередині .content)
 * @param {string} o.urlPath     Шлях сторінки для canonical, напр. "/p/vstup"
 * @param {Array<[string,string]>} [o.crumbs] Хлібні крихти [[label, href], ...] (без «Головна» і поточної)
 * @param {string} [o.description]
 * @param {string} [o.image]     OG image (шлях або абсолютний URL)
 * @param {string} [o.extraHead] Додатковий HTML у <head>
 * @param {string} [o.scripts]   HTML скриптів перед </body>
 * @param {string} [o.after]     HTML після .content (напр. блоки .levels)
 */
function wrapInShell(o) {
  let tpl;
  try { tpl = fs.readFileSync(TEMPLATE, 'utf8'); } catch { return null; }
  const plain = String(o.bodyHtml || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const description = o.description || plain.slice(0, 155) || `${o.title} — Вальдорфський ліцей «Ступені»`;
  const crumbs = [['Головна', '/'], ...(o.crumbs || [])]
    .map(([l, h]) => `<a href="${escapeHtml(h)}">${escapeHtml(l)}</a>`)
    .concat([`<span class="current-item">${escapeHtml(o.title)}</span>`])
    .join(' &gt; ');
  const main = `<main class="page">
		<div class="banner rel" style="background: url('/wp-content/themes/waldorf/images/banner.jpg') center no-repeat; background-size: 100%;">
			<div class="info-bg"><div class="info rel flex"><h1>${escapeHtml(o.title)}</h1></div></div>
		</div>
		<div class="content">
			<div class="breadcrumbs">${crumbs}</div>
			<div class="cms-body">${o.bodyHtml || ''}</div>
		</div>
		${o.after || ''}
	</main>`;
  let html = tpl
    .replace(/<main class="page">[\s\S]*?<\/main>/, () => main)
    .replace(/ current-menu-item| current_page_item| current-menu-parent| current-menu-ancestor| current-page-ancestor| current_page_parent| current_page_ancestor| current-page-parent/g, '')
    .replace(/ aria-current="page"/g, '')
    .replace(/(src|href)="\.\.\/\.\.\//g, '$1="/')
    .replace(/(src|href)="\.\.\//g, '$1="/about-us/')
    .replace(/(src|href)="\.\//g, '$1="/about-us/history/')
    /* SQ-PATHS: те саме для одинарних лапок і url() */
    .replace(/(src|href)='\.\.\/\.\.\//g, "$1='/")
    .replace(/(src|href)='\.\.\//g, "$1='/about-us/")
    .replace(/(src|href)='\.\//g, "$1='/about-us/history/")
    .replace(/url\((['"]?)\.\.\/\.\.\//g, 'url($1/');
  html = applyPageSeo(html, {
    urlPath: o.urlPath || '/',
    title: o.title,
    description,
    image: o.image,
  });
  if (o.extraHead) html = html.replace('</head>', o.extraHead + '\n</head>');
  if (o.scripts) html = html.replace(/<\/body>/i, o.scripts + '\n</body>');
  try { const content = require('./content'); html = content.applyBanner(html, o.urlPath); html = content.applyNav(html, o.urlPath); html = content.applyThemeColors(html); html = content.injectFooterPay(html); html = content.injectAdminLink(html); } catch { /* */ }
  try { html = require('./clean-urls').normalizeIndexHtmlLinks(html); } catch { /* */ }
  return html;
}

module.exports = { wrapInShell, escapeHtml, SITE_URL };
