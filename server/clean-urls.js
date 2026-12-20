// CityHost Nginx отдаёт любой URL, оканчивающийся на .html, как статику с диска
// и полностью обходит Node/Express. Поэтому внутренние ссылки на index.html
// нужно приводить к «чистым» адресам со слэшем: /about-us/, ../, /#gallery.

const INDEX_HTML_RE = /(^|\/)index\.html$/i;

function splitUrl(url) {
  const raw = String(url ?? '');
  const hashPos = raw.indexOf('#');
  const hash = hashPos >= 0 ? raw.slice(hashPos) : '';
  const beforeHash = hashPos >= 0 ? raw.slice(0, hashPos) : raw;
  const qPos = beforeHash.indexOf('?');
  const query = qPos >= 0 ? beforeHash.slice(qPos) : '';
  const pathPart = qPos >= 0 ? beforeHash.slice(0, qPos) : beforeHash;
  return { pathPart, query, hash };
}

function isExternalOrSpecial(url) {
  const s = String(url || '').trim();
  if (!s) return true;
  if (s.startsWith('#') || s.startsWith('?')) return true;
  return /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(s);
}

/**
 * ./index.html → ./
 * ./about-us/index.html → ./about-us/
 * ../index.html → ../
 * /foo/index.html#bar → /foo/#bar
 * /index.html → /
 * query и hash сохраняются; внешние ссылки и прочие файлы не трогаем.
 */
function cleanIndexHtmlUrl(url) {
  const raw = String(url ?? '');
  if (isExternalOrSpecial(raw)) return raw;
  const { pathPart, query, hash } = splitUrl(raw);
  if (!INDEX_HTML_RE.test(pathPart)) return raw;
  let next = pathPart.replace(/index\.html$/i, '');
  if (next === '') next = './';
  return next + query + hash;
}

function rewriteQuotedAttr(html, attr) {
  const re = new RegExp('\\b' + attr + '\\s*=\\s*(["\'])([^"\']*)\\1', 'gi');
  return html.replace(re, (full, quote, value) => {
    const cleaned = cleanIndexHtmlUrl(value);
    return cleaned === value ? full : `${attr}=${quote}${cleaned}${quote}`;
  });
}

function rewriteJsNav(html) {
  return html.replace(
    /\b((?:window\.)?location\.(?:replace|assign)\(\s*|(?:window\.)?location\.href\s*=\s*)(["'])([^"']*)\2/gi,
    (full, pre, quote, value) => {
      const cleaned = cleanIndexHtmlUrl(value);
      return cleaned === value ? full : `${pre}${quote}${cleaned}${quote}`;
    }
  );
}

/** Нормализует внутренние href/action и JS-переходы в HTML, который отдаёт Express. */
function normalizeIndexHtmlLinks(html) {
  if (!html || typeof html !== 'string') return html;
  let out = rewriteQuotedAttr(html, 'href');
  out = rewriteQuotedAttr(out, 'action');
  out = rewriteJsNav(out);
  return out;
}

/** /about-us/index.html → /about-us/ ; /index.html → / */
function indexHtmlRedirectTarget(reqPath) {
  const p = String(reqPath || '');
  if (!/\/index\.html$/i.test(p)) return null;
  return p.replace(/index\.html$/i, '') || '/';
}

module.exports = {
  cleanIndexHtmlUrl,
  normalizeIndexHtmlLinks,
  indexHtmlRedirectTarget,
};
