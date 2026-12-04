// Слайдшоу «Ритм року» на головній: джерело правди — data/events.json.
// Правки з редактора сторінок синхронізуються з календарем, а HTML підставляється на сервері.

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function publicMediaUrl(u) {
  u = String(u || '').trim();
  if (!u) return u;
  if (/^https?:\/\//i.test(u) || u.startsWith('/')) return u;
  if (u.startsWith('./')) return '/' + u.slice(2);
  return '/' + u.replace(/^(\.\.\/)+/, '');
}

function rhythmBlockRange(html) {
  const start = html.search(/<div class="rhythm-year\b/);
  if (start < 0) return null;
  const openEnd = html.indexOf('>', start);
  if (openEnd < 0) return null;
  let i = openEnd + 1;
  let depth = 1;
  while (i < html.length && depth > 0) {
    const nextOpen = html.indexOf('<div', i);
    const nextClose = html.indexOf('</div>', i);
    if (nextClose < 0) return null;
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth++;
      i = nextOpen + 4;
    } else {
      depth--;
      if (depth === 0) return { start, end: nextClose + 6 };
      i = nextClose + 6;
    }
  }
  return null;
}

function normMediaPath(u) {
  return String(u || '').replace(/\\/g, '/').replace(/^(\.\.\/|\.\/)+/, '/').replace(/\?.*$/, '');
}

function isInsideRhythmYear(html, imgSrc) {
  const range = rhythmBlockRange(html);
  if (!range) return { inRhythm: false, title: '' };
  const block = html.slice(range.start, range.end);
  const target = normMediaPath(imgSrc);
  const re = /<div class="carousel-cell\b[^>]*>[\s\S]*?<\/div>/g;
  let m;
  while ((m = re.exec(block))) {
    const cell = m[0];
    const src = (cell.match(/(?:data-flickity-lazyload|src)=["']([^"']+)/) || [])[1];
    if (normMediaPath(src) === target) {
      const title = ((cell.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/) || [])[1] || '').replace(/<[^>]+>/g, '').trim();
      return { inRhythm: true, title };
    }
  }
  const loose = target && (block.includes(imgSrc) || block.includes(target));
  return { inRhythm: !!loose, title: '' };
}

function renderRhythmSlides() {
  let items = [];
  try {
    items = require('./routes/events').publicList() || [];
  } catch {
    items = [];
  }
  const rhythm = items.filter((e) => e.showInRhythm !== false && e.type !== 'vacation' && e.type !== 'epoch');
  const list = rhythm.length ? rhythm : items;
  return list
    .map(
      (e) =>
        '\t\t\t\t\t<div class="carousel-cell flex">\n' +
        '\t\t\t\t\t\t<img src="' + esc(publicMediaUrl(e.image)) + '" alt="' + esc(e.title || '') + '">\n' +
        '\t\t\t\t\t\t<h3>' + esc(e.title || '') + '</h3>\n' +
        '\t\t\t\t\t</div>'
    )
    .join('\n');
}

function applyRhythmYear(html) {
  const start = html.search(/<div class="rhythm-year\b/);
  if (start < 0) return html;
  const car = html.indexOf('<div class="carousel"', start);
  if (car < 0) return html;
  const openEnd = html.indexOf('>', car);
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
        return html.slice(0, openEnd + 1) + '\n' + renderRhythmSlides() + '\n\t\t\t' + html.slice(nextClose);
      }
      i = nextClose + 6;
    }
  }
  return html;
}

function syncRhythmEvent(html, prevSrc, nextSrc, originalSrc) {
  const info = isInsideRhythmYear(html, originalSrc || prevSrc);
  if (!info.inRhythm || !nextSrc) return false;
  try {
    const ev = require('./routes/events');
    ev.syncImage(prevSrc, nextSrc, info.title);
    if (originalSrc && originalSrc !== prevSrc) ev.syncImage(originalSrc, nextSrc, info.title);
    return true;
  } catch (e) {
    console.warn('[content] syncRhythmEvent:', e.message);
    return false;
  }
}

module.exports = { applyRhythmYear, syncRhythmEvent, isInsideRhythmYear, publicMediaUrl };
