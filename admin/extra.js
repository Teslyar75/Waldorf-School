/* Прапори для «Шкіл світу»: вибір країни за кодом ISO (SVG flag-icons, MIT) */
const FLAG_CODES = 'ad,ae,af,ag,ai,al,am,ao,aq,ar,arab,as,asean,at,au,aw,ax,az,ba,bb,bd,be,bf,bg,bh,bi,bj,bl,bm,bn,bo,bq,br,bs,bt,bv,bw,by,bz,ca,cc,cd,cefta,cf,cg,ch,ci,ck,cl,cm,cn,co,cp,cr,cu,cv,cw,cx,cy,cz,de,dg,dj,dk,dm,do,dz,eac,ec,ee,eg,eh,er,es-ct,es-ga,es-pv,es,et,eu,fi,fj,fk,fm,fo,fr,ga,gb-eng,gb-nir,gb-sct,gb-wls,gb,gd,ge,gf,gg,gh,gi,gl,gm,gn,gp,gq,gr,gs,gt,gu,gw,gy,hk,hm,hn,hr,ht,hu,ic,id,ie,il,im,in,io,iq,ir,is,it,je,jm,jo,jp,ke,kg,kh,ki,km,kn,kp,kr,kw,ky,kz,la,lb,lc,li,lk,lr,ls,lt,lu,lv,ly,ma,mc,md,me,mf,mg,mh,mk,ml,mm,mn,mo,mp,mq,mr,ms,mt,mu,mv,mw,mx,my,mz,na,nc,ne,nf,ng,ni,nl,no,np,nr,nu,nz,om,pa,pc,pe,pf,pg,ph,pk,pl,pm,pn,pr,ps,pt,pw,py,qa,re,ro,rs,ru,rw,sa,sb,sc,sd,se,sg,sh-ac,sh-hl,sh-ta,sh,si,sj,sk,sl,sm,sn,so,sr,ss,st,sv,sx,sy,sz,tc,td,tf,tg,th,tj,tk,tl,tm,tn,to,tr,tt,tv,tw,tz,ua,ug,um,un,us,uy,uz,va,vc,ve,vg,vi,vn,vu,wf,ws,xk,xx,ye,yt,za,zm,zw'.split(',');
function flagNorm(v) { const t = String(v || '').trim(); if (/^[a-z]{2}(-[a-z]+)?$/i.test(t)) return t.toLowerCase(); if (t === 'world' || /\u{1F30D}|\u{1F30E}|\u{1F30F}/u.test(t)) return 'world'; const c = [...t].map((x) => x.codePointAt(0)).filter((x) => x >= 0x1F1E6 && x <= 0x1F1FF); return c.length === 2 ? String.fromCharCode(...c.map((x) => x - 0x1F1E6 + 97)) : ''; }
function flagSrc(v) { const c = flagNorm(v); return !c ? '' : c === 'world' ? '/assets/flags/world.svg' : '/assets/flags/4x3/' + c + '.svg'; }
function flagName(c) { if (c === 'world') return 'Міжнародна (глобус)'; try { const n = new Intl.DisplayNames(['uk'], { type: 'region' }).of(c.toUpperCase()); if (n && n.toUpperCase() !== c.toUpperCase()) return n; } catch (_) { /* */ } return c.toUpperCase(); }
function flagOptions(v) { const cur = flagNorm(v); const list = ['world', ...FLAG_CODES].map((c) => [c, flagName(c)]).sort((a, b) => (a[0] === 'world' ? -1 : b[0] === 'world' ? 1 : a[1].localeCompare(b[1], 'uk'))); return '<option value="">— без прапора —</option>' + list.map(([c, n]) => '<option value="' + c + '"' + (c === cur ? ' selected' : '') + '>' + n + ' (' + c.toUpperCase() + ')</option>').join(''); }
document.addEventListener('change', (ev) => { if (ev.target && ev.target.id === 'f-flag') { const i = document.getElementById('f-flag-img'); if (i) i.src = flagSrc(ev.target.value); } });
/* Ступені CMS — додаткові вкладки: Головна, Банери, Редактор сторінок, Документи, Книги. */
(() => {
  const A = () => window.StupeniAdmin;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const e = (s) => A().escapeHtml(s);
  let dirty = false;
  let dirtyHooks = [];
  const dirtyBar = () => {
    let bar = document.getElementById('x-dirty-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'x-dirty-bar';
      bar.className = 'x-dirty-bar hidden';
      bar.innerHTML = '<span>Є незбережені зміни</span><button type="button" class="btn small" id="x-dirty-save">Зберегти</button>';
      document.body.appendChild(bar);
    }
    return bar;
  };
  const syncDirtyBar = () => {
    const bar = dirtyBar();
    bar.classList.toggle('hidden', !dirty);
    const btn = document.getElementById('x-dirty-save');
    if (btn) btn.onclick = () => {
      // Натискає «Зберегти» у формі, що зараз відкрита
      const known = ['#n-save', '#e-save', '#s-save', '#f-save', '#c-intro-save', '#nav-save', '#bn-save', '[data-save]'];
      let target = null;
      for (const sel of known) {
        const el = [...document.querySelectorAll(sel)].find((b) => b.offsetParent !== null);
        if (el) { target = el; break; }
      }
      if (!target) target = [...document.querySelectorAll('#content button')].find((b) => b.offsetParent !== null && /^зберегти/i.test((b.textContent || '').trim()));
      if (target) target.click();
      else A().toast('Спочатку відкрийте форму редагування');
    };
  };
  const markDirty = (root) => root.addEventListener('input', () => { if (!dirty) { dirty = true; syncDirtyBar(); } }, { once: false });
  const setDirty = () => { if (!dirty) { dirty = true; syncDirtyBar(); } };
  const clean = () => { dirty = false; syncDirtyBar(); };

  /* Будь-яка зміна в полях редакторів позначає форму як «незбережену». */
  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (!t || !t.closest) return;
    if (!t.closest('#content')) return;
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if (t.type === 'search' || t.type === 'checkbox' || t.type === 'radio') return;
    setDirty();
  }, true);
  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (!t || !t.closest || !t.closest('#content')) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) setDirty();
  }, true);
  window.StupeniDirty = { set: setDirty, clear: clean, isDirty: () => dirty };
  window.StupeniAdminGuard = () => !dirty || (confirm('Є незбережені зміни. Вийти без збереження?') && (clean(), true));
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 's') {
      ev.preventDefault();
      const btn = dirtyBar();
      const save = document.getElementById('x-dirty-save');
      if (!dirty) { A().toast('Немає незбережених змін'); return; }
      if (save) save.click();
    }
  });
  window.addEventListener('beforeunload', (ev) => { if (dirty) { ev.preventDefault(); ev.returnValue = ''; } });
  const view = (p) => `<a class="btn ghost small" href="${e(p)}" target="_blank" rel="noopener">Переглянути на сайті ↗</a>`;

  /* ——— завантаження з drag&drop ——— */
  async function upload(file, extra = {}) {
    const fd = new FormData(); fd.append('file', file); for (const [k, v] of Object.entries(extra)) fd.append(k, v);
    return A().api('/api/admin/media/upload', { method: 'POST', body: fd });
  }
  function dropzone(el, onFiles) {
    el.addEventListener('dragover', (ev) => { ev.preventDefault(); el.classList.add('drag'); });
    el.addEventListener('dragleave', () => el.classList.remove('drag'));
    el.addEventListener('drop', (ev) => { ev.preventDefault(); el.classList.remove('drag'); if (ev.dataTransfer.files.length) onFiles([...ev.dataTransfer.files]); });
  }

  /* ——— вибір файлу з медіатеки (пошук + завантаження) ——— */
  async function pickMedia({ accept = 'image', allowEdit = false, editorOptions = {} } = {}) {
    const { items } = await A().api('/api/admin/media');
    return new Promise((resolve) => {
      const ov = document.createElement('div'); ov.className = 'x-modal';
      ov.innerHTML = `<div class="x-modal-box"><div class="toolbar"><h3>Медіатека</h3><button class="btn secondary" data-x>Закрити</button></div>
        <div class="x-drop" id="x-drop">Перетягніть файл сюди або <label class="link">оберіть на комп’ютері<input type="file" hidden accept="${accept === 'pdf' ? 'application/pdf' : 'image/*'}"></label><br><small>Фото автоматично зменшуються до 2000 px і стискаються.</small></div>
        <input class="x-search" placeholder="Пошук за назвою…"><div class="x-media-grid"></div></div>`;
      document.body.appendChild(ov);
      const grid = $('.x-media-grid', ov);
      const ok = (m) => (accept === 'pdf' ? /\.pdf$/i.test(m.url) : A().isImageUrl(m.url));
      const draw = (q = '') => { grid.innerHTML = items.filter(ok).filter((m) => !q || `${m.title} ${m.caption}`.toLowerCase().includes(q)).slice(0, 200).map((m) => `<button type="button" class="x-media" data-url="${e(m.url)}"${allowEdit && accept !== 'pdf' ? ` data-edit="1"` : ''}>${accept === 'pdf' ? '<span class="x-pdf">PDF</span>' : `<img loading="lazy" src="${e(A().mediaUrl(m.url))}" alt="">`}<span>${e(m.title)}</span>${allowEdit && accept !== 'pdf' ? '<i class="x-media-edit" title="Редагувати">✎</i>' : ''}</button>`).join('') || '<p class="muted">Нічого не знайдено</p>'; };
      draw();
      $('.x-search', ov).oninput = (ev) => draw(ev.target.value.toLowerCase().trim());
      const done = (v) => { ov.remove(); resolve(v); };
      $('[data-x]', ov).onclick = () => done(null);
      grid.onclick = async (ev) => {
        const b = ev.target.closest('.x-media');
        if (!b) return;
        const url = A().mediaUrl(b.dataset.url);
        if (b.dataset.edit && allowEdit && accept !== 'pdf') {
          ev.stopPropagation();
          const edited = await openImageEditor(url, editorOptions);
          if (edited) done(edited.url);
        } else {
          done(url);
        }
      };
      const up = async (files) => { try { const it = await upload(files[0]); A().toast('Завантажено'); done(it.url); } catch (err) { A().toast(err.message); } };
      $('input[type=file]', ov).onchange = (ev) => ev.target.files[0] && up([...ev.target.files]);
      dropzone($('#x-drop', ov), up);
    });
  }

  /* ——— точка фокусу ——— */
  function focusPicker(box, src, pos, onChange) {
    const [x, y] = String(pos || '50% 50%').split(' ').map((v) => parseFloat(v) || 50);
    box.innerHTML = `<div class="x-focus"><img src="${e(A().mediaUrl(src))}" alt=""><i style="left:${x}%;top:${y}%"></i></div><small class="muted">Клацніть на найважливішу частину фото — вона завжди буде в кадрі.</small>`;
    const wrap = $('.x-focus', box);
    wrap.onclick = (ev) => { const r = wrap.getBoundingClientRect(); const nx = Math.round(((ev.clientX - r.left) / r.width) * 100); const ny = Math.round(((ev.clientY - r.top) / r.height) * 100); $('i', wrap).style.left = nx + '%'; $('i', wrap).style.top = ny + '%'; setDirty(); onChange(`${nx}% ${ny}%`); };
  }

  /* ——— редактор зображень (canvas) ——— */
  function openImageEditor(src, options = {}) {
    return new Promise((resolve) => {
      const { aspectRatio, minWidth, minHeight, showFocus = true, title = 'Редактор зображення' } = options;
      const ov = document.createElement('div'); ov.className = 'x-modal x-img-editor-modal';
      ov.innerHTML = `<div class="x-modal-box x-img-editor-box">
        <div class="toolbar"><h3>${e(title)}</h3><div class="x-ie-tools"><button class="btn ghost small" data-ie-undo title="Скасувати (Ctrl+Z)">↶</button><button class="btn ghost small" data-ie-redo title="Повторити (Ctrl+Y)">↷</button><span class="x-ie-sep"></span><button class="btn ghost small" data-ie-fit>Вписати</button><button class="btn ghost small" data-ie-fill>Заповнити</button><span class="x-ie-sep"></span><button class="btn ghost small" data-ie-rotate-l title="Повернути ліворуч">↺</button><button class="btn ghost small" data-ie-rotate-r title="Повернути праворуч">↻</button><span class="x-ie-sep"></span><button class="btn ghost small" data-ie-flip-h title="Віддзеркалити по горизонталі">↔</button><button class="btn ghost small" data-ie-flip-v title="Віддзеркалити по вертикалі">↕</button></div><button class="btn secondary" data-x>Закрити</button></div>
        <div class="x-ie-image-wrap">
          <div class="x-ie-stage">
            <img class="x-ie-image" src="" alt="">
            <div class="x-ie-crop-overlay"><div class="x-ie-crop-box"><div class="x-ie-crop-handle nw"></div><div class="x-ie-crop-handle ne"></div><div class="x-ie-crop-handle sw"></div><div class="x-ie-crop-handle se"></div><div class="x-ie-crop-handle n"></div><div class="x-ie-crop-handle s"></div><div class="x-ie-crop-handle w"></div><div class="x-ie-crop-handle e"></div></div></div>
            ${showFocus ? '<div class="x-ie-focus-marker" title="Точка фокусу (центр інтересу)"></div>' : ''}
          </div>
        </div>
        <div class="x-ie-info"><span class="x-ie-dims"></span><span class="x-ie-zoom">100%</span><span class="x-ie-hint">Shift — зберегти пропорції · Alt — від центру · Колесо — масштаб</span></div>
        <div class="x-ie-presets"><label>Швидкі пропорції: </label><select class="x-ie-ratio"><option value="free">Вільні</option><option value="16:9">16:9 (банер)</option><option value="4:3">4:3</option><option value="1:1">1:1 (квадрат)</option><option value="3:4">3:4 (портрет)</option><option value="9:16">9:16 (сторіз)</option></select></div>
        <div class="x-actions"><button class="btn" data-ie-save>Застосувати і зберегти</button><button class="btn secondary" data-ie-cancel>Скасувати</button></div>
      </div>`;
      document.body.appendChild(ov);

      const imageEl = $('.x-ie-image', ov);
      const cropBox = $('.x-ie-crop-box', ov);
      const overlay = $('.x-ie-crop-overlay', ov);
      const focusMarker = $('.x-ie-focus-marker', ov);
      const dimsEl = $('.x-ie-dims', ov);
      const zoomEl = $('.x-ie-zoom', ov);
      const ratioSel = $('.x-ie-ratio', ov);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      let imgLoaded = false;
      let zoom = 1;
      let rotation = 0;
      let flipH = false, flipV = false;
      let crop = { x: 0, y: 0, w: 0, h: 0 };
      let focusPos = { x: 50, y: 50 };
      let history = [], historyIndex = -1;
      let dragState = null;

      function pushHistory() {
        const state = { crop: { ...crop }, rotation, flipH, flipV, focusPos: { ...focusPos }, zoom };
        history = history.slice(0, historyIndex + 1);
        history.push(state);
        historyIndex = history.length - 1;
        if (history.length > 30) { history.shift(); historyIndex--; }
        updateUndoRedo();
      }

      function updateUndoRedo() {
        $('[data-ie-undo]', ov).disabled = historyIndex <= 0;
        $('[data-ie-redo]', ov).disabled = historyIndex >= history.length - 1;
      }

      function applyHistory(idx) {
        if (idx < 0 || idx >= history.length) return;
        historyIndex = idx;
        const s = history[historyIndex];
        crop = { ...s.crop };
        rotation = s.rotation;
        flipH = s.flipH;
        flipV = s.flipV;
        focusPos = { ...s.focusPos };
        zoom = s.zoom;
        render();
        updateUndoRedo();
      }

      function render() {
        if (!imgLoaded) return;
        const wrap = $('.x-ie-image-wrap', ov);
        const overlay = $('.x-ie-crop-overlay', ov);
        const iw = rotation % 180 === 0 ? img.naturalWidth : img.naturalHeight;
        const ih = rotation % 180 === 0 ? img.naturalHeight : img.naturalWidth;

        // Display size with zoom
        const displayW = iw * zoom;
        const displayH = ih * zoom;

        // Apply transform to image
        const transforms = [];
        if (rotation) transforms.push(`rotate(${rotation}deg)`);
        if (flipH || flipV) transforms.push(`scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`);
        imageEl.style.transform = transforms.join(' ') || 'none';
        imageEl.style.transformOrigin = 'center center';
        const stage = $('.x-ie-stage', ov);
        stage.style.width = displayW + 'px';
        stage.style.height = displayH + 'px';
        imageEl.style.width = '100%';
        imageEl.style.height = '100%';

        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.left = '0';
        overlay.style.top = '0';

        // Crop box position (relative to overlay = image)
        const cw = crop.w * zoom;
        const ch = crop.h * zoom;
        const cx = (displayW / 2) + (crop.x * zoom) - (cw / 2);
        const cy = (displayH / 2) + (crop.y * zoom) - (ch / 2);

        cropBox.style.left = cx + 'px';
        cropBox.style.top = cy + 'px';
        cropBox.style.width = cw + 'px';
        cropBox.style.height = ch + 'px';

        if (focusMarker) {
          focusMarker.style.left = focusPos.x + '%';
          focusMarker.style.top = focusPos.y + '%';
        }

        dimsEl.textContent = `${Math.round(crop.w)} × ${Math.round(crop.h)} px`;
        zoomEl.textContent = Math.round(zoom * 100) + '%';
      }

      function initCrop() {
        const iw = rotation % 180 === 0 ? img.naturalWidth : img.naturalHeight;
        const ih = rotation % 180 === 0 ? img.naturalHeight : img.naturalWidth;
        if (aspectRatio) {
          const targetRatio = typeof aspectRatio === 'number' ? aspectRatio : eval(aspectRatio.replace(':', '/'));
          if (iw / ih > targetRatio) {
            crop.h = ih * 0.9;
            crop.w = crop.h * targetRatio;
          } else {
            crop.w = iw * 0.9;
            crop.h = crop.w / targetRatio;
          }
        } else {
          crop.w = iw * 0.8;
          crop.h = ih * 0.8;
        }
        if (minWidth && crop.w < minWidth) { crop.w = minWidth; if (aspectRatio) crop.h = crop.w / (typeof aspectRatio === 'number' ? aspectRatio : eval(aspectRatio.replace(':', '/'))); }
        if (minHeight && crop.h < minHeight) { crop.h = minHeight; if (aspectRatio) crop.w = crop.h * (typeof aspectRatio === 'number' ? aspectRatio : eval(aspectRatio.replace(':', '/'))); }
        crop.x = 0;
        crop.y = 0;
        zoom = 1;
      }

      img.onload = () => {
        imgLoaded = true;
        imageEl.src = A().mediaUrl(src);
        initCrop();
        pushHistory();
        render();
        if (showFocus) focusMarker.hidden = false;
      };
      img.src = A().mediaUrl(src);

      // Wheel zoom on wrap
      const wrap = $('.x-ie-image-wrap', ov);
      wrap.addEventListener('wheel', (e) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        zoom = Math.max(0.1, Math.min(5, zoom * delta));
        render();
      }, { passive: false });

      function getImageCoords(e) {
        const overlay = $('.x-ie-crop-overlay', ov);
        const r = overlay.getBoundingClientRect();
        // Convert client coords to image-center-based coords (in original pixels)
        return { 
          x: ((e.clientX - r.left) - r.width / 2) / zoom, 
          y: ((e.clientY - r.top) - r.height / 2) / zoom 
        };
      }

      function startDrag(e, type, handle, keepRatio, fromCenter) {
        e.preventDefault();
        const pos = getImageCoords(e);
        dragState = { type, handle, keepRatio, fromCenter, startX: pos.x, startY: pos.y, startCrop: { ...crop }, startFocus: { ...focusPos } };
        document.addEventListener('mousemove', onDrag);
        document.addEventListener('mouseup', endDrag);
      }

      function onDrag(e) {
        if (!dragState) return;
        const pos = getImageCoords(e);
        const dx = pos.x - dragState.startX;
        const dy = pos.y - dragState.startY;
        const iw = rotation % 180 === 0 ? img.naturalWidth : img.naturalHeight;
        const ih = rotation % 180 === 0 ? img.naturalHeight : img.naturalWidth;
        const targetRatio = (dragState.keepRatio || aspectRatio) ? (typeof aspectRatio === 'number' ? aspectRatio : eval(aspectRatio.replace(':', '/'))) : null;

        if (dragState.type === 'crop') {
          let { x, y, w, h } = dragState.startCrop;
          const hnd = dragState.handle;
          const cx = dragState.startCrop.x;
          const cy = dragState.startCrop.y;
          const cw = dragState.startCrop.w;
          const ch = dragState.startCrop.h;

          if (hnd === 'e') { w = Math.max(10, cw + dx); x = cx + dx / 2; }
          else if (hnd === 'w') { w = Math.max(10, cw - dx); x = cx + dx / 2; }
          else if (hnd.includes('e')) w = Math.max(10, cw + dx);
          else if (hnd.includes('w')) { w = Math.max(10, cw - dx); x = cx + (cw - w); }

          if (hnd === 's') { h = Math.max(10, ch + dy); y = cy + dy / 2; }
          else if (hnd === 'n') { h = Math.max(10, ch - dy); y = cy + dy / 2; }
          else if (hnd.includes('s')) h = Math.max(10, ch + dy);
          else if (hnd.includes('n')) { h = Math.max(10, ch - dy); y = cy + (ch - h); }

          if (dragState.fromCenter) {
            if (hnd.includes('e') || hnd.includes('w')) { x = cx - (w - cw) / 2; }
            if (hnd.includes('n') || hnd.includes('s')) { y = cy - (h - ch) / 2; }
          }

          if (targetRatio) {
            if (hnd.includes('e') || hnd.includes('w')) h = w / targetRatio;
            else w = h * targetRatio;
            if (dragState.fromCenter) { x = cx - (w - cw) / 2; y = cy - (h - ch) / 2; }
          }
          if (minWidth && w < minWidth) { w = minWidth; if (targetRatio) h = w / targetRatio; }
          if (minHeight && h < minHeight) { h = minHeight; if (targetRatio) w = h * targetRatio; }
          x = Math.max(-iw / 2 + w / 2, Math.min(iw / 2 - w / 2, x));
          y = Math.max(-ih / 2 + h / 2, Math.min(ih / 2 - h / 2, y));
          crop = { x, y, w, h };
        } else if (dragState.type === 'move') {
          crop.x = Math.max(-iw / 2 + crop.w / 2, Math.min(iw / 2 - crop.w / 2, dragState.startCrop.x + dx));
          crop.y = Math.max(-ih / 2 + crop.h / 2, Math.min(ih / 2 - crop.h / 2, dragState.startCrop.y + dy));
        } else if (dragState.type === 'focus') {
          const r = imageEl.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            focusPos.x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
            focusPos.y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
          }
        }
        render();
      }

      function endDrag() {
        if (dragState) { pushHistory(); dragState = null; }
        document.removeEventListener('mousemove', onDrag);
        document.removeEventListener('mouseup', endDrag);
      }

      overlay.addEventListener('mousedown', (e) => {
        const h = e.target.closest('.x-ie-crop-handle');
        if (h) { startDrag(e, 'crop', h.classList[1], e.shiftKey, e.altKey); return; }
        if (e.target === cropBox || e.target === overlay) { startDrag(e, 'move', null, false, false); return; }
      });

      if (focusMarker) {
        focusMarker.addEventListener('mousedown', (e) => { e.stopPropagation(); startDrag(e, 'focus'); });
      }

      ratioSel.onchange = () => {
        if (ratioSel.value === 'free') { aspectRatio = null; }
        else { aspectRatio = ratioSel.value; }
        initCrop();
        pushHistory();
        render();
      };

      $('[data-ie-undo]', ov).onclick = () => applyHistory(historyIndex - 1);
      $('[data-ie-redo]', ov).onclick = () => applyHistory(historyIndex + 1);
      $('[data-ie-fit]', ov).onclick = () => { initCrop(); pushHistory(); render(); };
      $('[data-ie-fill]', ov).onclick = () => {
        const iw = rotation % 180 === 0 ? img.naturalWidth : img.naturalHeight;
        const ih = rotation % 180 === 0 ? img.naturalHeight : img.naturalWidth;
        const targetRatio = aspectRatio ? (typeof aspectRatio === 'number' ? aspectRatio : eval(aspectRatio.replace(':', '/'))) : (iw / ih);
        if (iw / ih > targetRatio) { crop.h = ih; crop.w = ih * targetRatio; }
        else { crop.w = iw; crop.h = iw / targetRatio; }
        crop.x = 0; crop.y = 0;
        pushHistory(); render();
      };
      $('[data-ie-rotate-l]', ov).onclick = () => { rotation = (rotation - 90 + 360) % 360; initCrop(); pushHistory(); render(); };
      $('[data-ie-rotate-r]', ov).onclick = () => { rotation = (rotation + 90) % 360; initCrop(); pushHistory(); render(); };
      $('[data-ie-flip-h]', ov).onclick = () => { flipH = !flipH; pushHistory(); render(); };
      $('[data-ie-flip-v]', ov).onclick = () => { flipV = !flipV; pushHistory(); render(); };

      $('[data-ie-save]', ov).onclick = async () => {
        const ops = [];
        if (crop.w !== (rotation % 180 === 0 ? img.naturalWidth : img.naturalHeight) || crop.h !== (rotation % 180 === 0 ? img.naturalHeight : img.naturalWidth) || crop.x !== 0 || crop.y !== 0) {
          const iw = rotation % 180 === 0 ? img.naturalWidth : img.naturalHeight;
          const ih = rotation % 180 === 0 ? img.naturalHeight : img.naturalWidth;
          const left = Math.round((iw / 2) + crop.x - (crop.w / 2));
          const top = Math.round((ih / 2) + crop.y - (crop.h / 2));
          ops.push({ type: 'crop', x: Math.max(0, left), y: Math.max(0, top), width: Math.min(crop.w, iw - left), height: Math.min(crop.h, ih - top) });
        }
        if (rotation !== 0) ops.push({ type: 'rotate', angle: rotation });
        if (flipH || flipV) ops.push({ type: 'flip', horizontal: flipH, vertical: flipV });

        $('[data-ie-save]', ov).disabled = true;
        $('[data-ie-save]', ov).textContent = 'Обробка...';
        try {
          const res = await A().api('/api/admin/media/edit', { method: 'POST', body: { url: src, operations: ops, title: options.title } });
          ov.remove();
          resolve({ url: res.url, focusPos: `${Math.round(focusPos.x)}% ${Math.round(focusPos.y)}%`, operations: ops });
        } catch (err) {
          A().toast(err.message);
          $('[data-ie-save]', ov).disabled = false;
          $('[data-ie-save]', ov).textContent = 'Застосувати і зберегти';
        }
      };

      const close = () => { ov.remove(); resolve(null); };
      $('[data-ie-cancel]', ov).onclick = close;
      $('[data-x]', ov).onclick = close;
      ov.onclick = (e) => { if (e.target === ov) close(); };
    });
  }

  /* Допоміжна: відкрити редактор після вибору фото з медіатеки */
  async function pickAndEditMedia(opts = {}) {
    const url = await pickMedia(opts);
    if (!url) return null;
    const edited = await openImageEditor(url, opts.editorOptions);
    return edited;
  }

  /* ——— Головна (дашборд) ——— */
  async function dashboard(root) {
    const [{ counts: c }, { items: recent }, { items: issues }] = await Promise.all([
      A().api('/api/admin/dashboard'),
      A().api('/api/admin/overview/recent').catch(() => ({ items: [] })),
      A().api('/api/admin/overview/health').catch(() => ({ items: [] })),
    ]);
    A().state.counts = c || {};

    const tile = (n, l, tab, extra = '', hint = '') =>
      '<button class="x-tile" data-go="' + tab + '"' + (hint ? ' title="' + e(hint) + '"' : '') + '><b>' + n + '</b><span>' + e(l) + '</span>' + extra + '</button>';
    const badge = (n, cls) => (n ? '<em class="' + (cls || '') + '">' + n + '</em>' : '');

    const fmt = (iso) => {
      if (!iso) return '';
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      const diff = Date.now() - d.getTime();
      const min = Math.round(diff / 60000);
      if (min < 1) return 'щойно';
      if (min < 60) return min + ' хв тому';
      const h = Math.round(min / 60);
      if (h < 24) return h + ' год тому';
      const days = Math.round(h / 24);
      if (days < 7) return days + ' дн тому';
      return d.toLocaleDateString('uk-UA');
    };

    const kindLabel = { news: 'Новина', event: 'Подія', staff: 'Педагог', media: 'Медіа', book: 'Книга', document: 'Документ', club: 'Гурток', material: 'Матеріал' };

    root.innerHTML =
      '<div class="toolbar"><h2>Огляд сайту</h2><div class="x-actions" style="margin:0">' +
        '<button class="btn" data-go="news" data-new="1">+ Новина</button>' +
        '<button class="btn secondary" data-go="media">Медіатека</button>' +
      '</div></div>' +

      (issues.length
        ? '<div class="x-panel x-issues"><h3>Варто звернути увагу</h3>' +
          issues.map((i) => '<button class="x-issue ' + (i.level === 'warn' ? 'warn' : '') + '" data-go="' + i.tab + '"><span class="dot"></span><span class="x-issue-text">' + e(i.text) + '</span><span class="x-issue-act">' + e(i.action || 'Перейти') + ' →</span></button>').join('') +
          '</div>'
        : '<div class="x-panel x-health-ok">✓ Усе гаразд — критичних проблем не знайдено</div>') +

      '<div class="x-tiles">' +
        tile(c.applications, 'Заявки на вступ', 'applications', badge(c.applicationsNew, 'x-badge-new'), 'Нові заявки з форми') +
        tile(c.contact, 'Звернення', 'contact', badge(c.contactNew, 'x-badge-new')) +
        tile(c.news, 'Новини', 'news', badge(c.draftNews, 'x-badge-soft'), 'Чернетки позначено цифрою') +
        tile(c.events, 'Події', 'events') +
        tile(c.media, 'Файли', 'media') +
        tile(c.staff, 'Педагоги', 'staff') +
        tile(c.documents, 'Документи', 'documents') +
        tile(c.books, 'Книги', 'books') +
        tile(c.pages, 'Розділи', 'pages') +
      '</div>' +

      '<div class="x-dash-cols">' +
        '<div class="x-panel"><h3>Останні зміни</h3>' +
          (recent.length
            ? '<ul class="x-recent">' + recent.map((r) =>
                '<li><button data-go="' + r.tab + '" data-id="' + e(r.id || '') + '">' +
                  '<span class="x-recent-kind">' + e(kindLabel[r.kind] || r.kind) + '</span>' +
                  '<span class="x-recent-title">' + e(r.title || '') + '</span>' +
                  '<span class="x-recent-time">' + e(fmt(r.at)) + '</span>' +
                '</button></li>').join('') + '</ul>'
            : '<p class="muted">Поки немає даних про зміни.</p>') +
        '</div>' +
        '<div class="x-panel"><h3>Швидкі дії</h3><div class="x-quick">' +
          '<button class="btn secondary" data-go="editor">Змінити текст на сторінці</button>' +
          '<button class="btn secondary" data-go="banners">Замінити фото в шапці</button>' +
          '<button class="btn secondary" data-go="documents">Додати документ</button>' +
          '<button class="btn secondary" data-go="staff">Педагоги</button>' +
          '<button class="btn secondary" data-go="nav">Меню сайту</button>' +
          '<button class="btn secondary" data-go="settings">Контакти й налаштування</button>' +
        '</div>' +
        '<p class="muted" style="margin-top:.75rem">Порада: натисніть <kbd>Ctrl</kbd>+<kbd>K</kbd> для швидкого пошуку будь-якого матеріалу.</p>' +
        '</div>' +
      '</div>';

    $$('[data-go]', root).forEach((b) => {
      b.onclick = () => {
        const id = b.dataset.id;
        A().go(b.dataset.go, id ? { id } : null);
      };
    });
  }

  /* ——— Банери сторінок ——— */
  async function banners(root) {
    const { items } = await A().api('/api/admin/content/banners');
    root.innerHTML = `<div class="toolbar"><h2>Банери (фото в шапці) сторінок</h2></div>
      <p class="muted">Оберіть сторінку, завантажте фото або візьміть з медіатеки, клацніть точку фокусу й збережіть. Головна сторінка — перша в списку.</p>
      <input class="x-search" id="bn-q" placeholder="Пошук сторінки…"><div class="x-split"><ul class="x-list" id="bn-list"></ul><div id="bn-ed" class="panel">← Оберіть сторінку</div></div>`;
    const list = $('#bn-list', root);
    const draw = (q = '') => { list.innerHTML = items.filter((p) => !q || (p.title + p.path).toLowerCase().includes(q)).map((p) => `<li><button data-p="${e(p.path)}"><img src="${e(A().mediaUrl((p.override && p.override.src) || p.original))}" alt=""><span>${e(p.title)}<small>${e(p.path)}${p.override ? ' · змінено' : ''}</small></span></button></li>`).join(''); };
    draw(); $('#bn-q', root).oninput = (ev) => draw(ev.target.value.toLowerCase());
    list.onclick = (ev) => { const b = ev.target.closest('[data-p]'); if (!b || !window.StupeniAdminGuard()) return; open(items.find((x) => x.path === b.dataset.p)); };
    const fBn = A().takeFocus('banners');
    if (fBn && fBn.path) { const hit = items.find((x) => x.path === fBn.path); if (hit) setTimeout(() => open(hit), 0); }
    function open(p) {
      const ed = $('#bn-ed', root); let src = (p.override && p.override.src) || p.original; let pos = (p.override && p.override.pos) || '50% 50%';
      ed.innerHTML = `<h3>${e(p.title)}</h3><p>${view(p.path)}</p>
        <div class="x-drop" id="bn-drop">Перетягніть нове фото сюди або <button class="btn small" id="bn-pick">Обрати з медіатеки / завантажити</button></div>
        <div id="bn-focus"></div><h4>Попередній перегляд</h4><div class="x-banner-prev" id="bn-prev"></div><small class="muted">Широкий екран і телефон кадрують фото по-різному — перевірте обидва.</small><div class="x-banner-prev mob" id="bn-prev-m"></div>
        <div class="x-actions"><button class="btn" id="bn-save">Зберегти</button>${p.override ? '<button class="btn danger" id="bn-reset">Повернути початкове фото</button>' : ''}</div>`;
      const upd = () => { focusPicker($('#bn-focus', ed), src, pos, (v) => { pos = v; prev(); }); prev(); };
      const prev = () => ['#bn-prev', '#bn-prev-m'].forEach((s) => { $(s, ed).style.backgroundImage = `url('${A().mediaUrl(src)}')`; $(s, ed).style.backgroundPosition = pos; });
      upd();
      $('#bn-pick', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { aspectRatio: '16:9', title: 'Редактор банера', showFocus: true } }); if (u) { src = u; pos = '50% 50%'; setDirty(); upd(); } };
      dropzone($('#bn-drop', ed), async (f) => { try { const it = await upload(f[0], { title: 'Банер ' + p.title }); src = it.url; setDirty(); upd(); } catch (err) { A().toast(err.message); } });
      $('#bn-save', ed).onclick = async () => { try { await A().api('/api/admin/content/banner', { method: 'PUT', body: { path: p.path, src, pos } }); clean(); A().toast('Банер збережено'); if (A().refreshCounts) A().refreshCounts(); banners(root); } catch (err) { A().toast(err.message); } };
      const rs = $('#bn-reset', ed); if (rs) rs.onclick = async () => { if (!confirm('Повернути початкове фото банера?')) return; await A().api('/api/admin/content/banner?path=' + encodeURIComponent(p.path), { method: 'DELETE' }); clean(); A().toast('Повернуто'); banners(root); };
    }
  }

  function carouselPanel(car) {
    const n = (car.slides || []).length;
    return `<div class="x-item x-carousel" data-carousel="${e(car.id)}" data-kind="${e(car.kind)}">
      <label>Карусель «${e(car.label || 'Карусель')}» <span class="badge" data-count>${n} фото</span></label>
      <p class="muted">${car.kind === 'events' ? 'Слайди беруться з календаря. Нове фото з’являється одразу і окремим рядком у календарі. Ліміту кількості немає.' : 'Скільки фото збережено — стільки слайдів на сайті. Ліміту немає.'}</p>
      <ul class="x-sort" data-rows></ul>
      <div class="x-actions"><button type="button" class="btn secondary" data-add>Додати фото</button>${car.custom ? '<button type="button" class="btn danger" data-reset-car>Повернути як було</button>' : ''}</div>
    </div>`;
  }

  function bindPhotoCarousel(box, path, car) {
    let slides = (car.slides || []).map((s) => ({ src: s.src, alt: s.alt || '', title: s.title || '', pos: s.pos || '' }));
    const rows = $('[data-rows]', box);
    const draw = () => {
      const badge = $('[data-count]', box);
      if (badge) badge.textContent = slides.length + ' фото';
      rows.innerHTML = slides.map((s, i) => `<li>
        <img class="x-slide-thumb" src="${e(A().mediaUrl(s.src))}" alt="">
        <input data-alt="${i}" value="${e(s.alt)}" placeholder="Підпис" style="flex:1;min-width:140px">
        <button type="button" class="btn ghost small" data-up="${i}" title="Вище">↑</button>
        <button type="button" class="btn ghost small" data-down="${i}" title="Нижче">↓</button>
        <button type="button" class="btn secondary small" data-swap="${i}">Замінити</button>
        <button type="button" class="btn danger small" data-del="${i}" title="Прибрати">×</button>
      </li>`).join('') || '<li><span class="muted">Фото ще немає</span></li>';
    };
    const persist = async () => {
      const res = await A().api('/api/admin/content/carousel', { method: 'PUT', body: { path, id: car.id, slides } });
      slides = res.slides || slides;
      car.custom = true;
      draw();
      A().toast('Збережено фото: ' + slides.length);
    };
    draw();
    rows.addEventListener('change', (ev) => {
      const input = ev.target.closest('[data-alt]');
      if (!input) return;
      slides[+input.dataset.alt].alt = input.value;
      persist().catch((err) => A().toast(err.message));
    });
    rows.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      const i = +((b.dataset.up ?? b.dataset.down ?? b.dataset.swap ?? b.dataset.del) || 0);
      try {
        if (b.dataset.up !== undefined) {
          if (i <= 0) return;
          [slides[i - 1], slides[i]] = [slides[i], slides[i - 1]];
          draw();
          await persist();
        } else if (b.dataset.down !== undefined) {
          if (i >= slides.length - 1) return;
          [slides[i + 1], slides[i]] = [slides[i], slides[i + 1]];
          draw();
          await persist();
        } else if (b.dataset.del !== undefined) {
          slides.splice(i, 1);
          draw();
          await persist();
        } else if (b.dataset.swap !== undefined) {
          const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото каруселі', showFocus: true } });
          if (!u) return;
          slides[i].src = u;
          draw();
          await persist();
        }
      } catch (err) { A().toast(err.message); }
    });
    $('[data-add]', box).onclick = async () => {
      const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото каруселі', showFocus: true } });
      if (!u) return;
      slides.push({ src: u, alt: '', title: '', pos: '50% 50%' });
      draw();
      try { await persist(); } catch (err) { A().toast(err.message); }
    };
    const reset = $('[data-reset-car]', box);
    if (reset) reset.onclick = async () => {
      if (!confirm('Повернути початкові фото цієї каруселі?')) return;
      try {
        await A().api(`/api/admin/content/carousel?path=${encodeURIComponent(path)}&id=${encodeURIComponent(car.id)}`, { method: 'DELETE' });
        A().toast('Повернуто');
        const d = await A().api('/api/admin/content/page?path=' + encodeURIComponent(path));
        const fresh = (d.carousels || []).find((c) => c.id === car.id);
        slides = (fresh && fresh.slides || []).map((s) => ({ src: s.src, alt: s.alt || '', title: s.title || '', pos: s.pos || '' }));
        car.custom = false;
        reset.remove();
        draw();
      } catch (err) { A().toast(err.message); }
    };
  }

  async function bindEventCarousel(box, car) {
    let items = [];
    const rows = $('[data-rows]', box);
    const draw = () => {
      const badge = $('[data-count]', box);
      if (badge) badge.textContent = items.length + ' фото';
      rows.innerHTML = items.map((it, i) => `<li>
        <img class="x-slide-thumb" src="${e(A().mediaUrl(it.image))}" alt="">
        <span class="x-grow"><b>${e(it.title || 'Без назви')}</b></span>
        <button type="button" class="btn ghost small" data-up="${i}">↑</button>
        <button type="button" class="btn ghost small" data-down="${i}">↓</button>
        <button type="button" class="btn danger small" data-del="${e(it.id)}" title="Прибрати зі слайдшоу">×</button>
      </li>`).join('') || '<li><span class="muted">Слайдів немає</span></li>';
    };
    const load = async () => {
      const data = await A().api('/api/admin/rhythm');
      items = data.items || [];
      draw();
    };
    await load();
    rows.addEventListener('click', async (ev) => {
      const b = ev.target.closest('button');
      if (!b) return;
      try {
        if (b.dataset.del) {
          await A().api(`/api/admin/events/${b.dataset.del}`, { method: 'PUT', body: { showInRhythm: false } });
          items = items.filter((x) => x.id !== b.dataset.del);
          draw();
          A().toast('Прибрано зі слайдшоу. У календарі подія лишилась.');
          return;
        }
        const i = +(b.dataset.up ?? b.dataset.down);
        const j = b.dataset.up !== undefined ? i - 1 : i + 1;
        if (j < 0 || j >= items.length) return;
        [items[i], items[j]] = [items[j], items[i]];
        draw();
        await A().api('/api/admin/rhythm/reorder', { method: 'PUT', body: { ids: items.map((x) => x.id) } });
      } catch (err) { A().toast(err.message); }
    });
    $('[data-add]', box).onclick = async () => {
      const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото слайда', showFocus: true } });
      if (!u) return;
      try {
        await A().api('/api/admin/events', { method: 'POST', body: { title: 'Новий слайд', image: u, showInRhythm: true, published: true, type: 'holiday' } });
        A().toast('Фото додано в ритм року і в календар');
        await load();
      } catch (err) { A().toast(err.message); }
    };
  }

  function blocksPanel() {
    return '<div class="x-item" id="x-blocks"><label>Додаткові блоки</label><p class="muted">Можна додати розділ, фото або новинне вікно і прибрати будь-який блок. Підкладка розтягується під новий вміст.</p><div id="x-block-list"></div><div class="x-actions"><button type="button" class="btn secondary" data-add-block="text">+ Розділ</button><button type="button" class="btn secondary" data-add-block="photo">+ Фото-розділ</button><button type="button" class="btn secondary" data-add-block="news">+ Новинне вікно</button></div></div>';
  }
  function bindPageBlocks(ed, path, layout) {
    let blocks = (layout.blocks || []).map((b) => Object.assign({}, b));
    let hidden = (layout.hidden || []).slice();
    const list = $('#x-block-list', ed);
    const draw = () => {
      list.innerHTML = blocks.map((b, i) => {
        const kind = b.type === 'news' ? 'Новинне вікно' : b.type === 'photo' ? 'Фото-розділ' : 'Розділ';
        const photo = b.type === 'text' ? '' : '<div class="x-img-row"><input data-bsrc value="' + e(b.src) + '" placeholder="Адреса фото"><button type="button" class="btn secondary small" data-bpick>Обрати</button></div>';
        const news = b.type === 'news' ? '<input data-bdate type="date" value="' + e(b.date) + '"><input data-bhref value="' + e(b.href) + '" placeholder="/news/ або https://">' : '';
        return '<div class="x-sub" data-bi="' + i + '"><label>' + kind + ' ' + (i + 1) + '</label><input data-btitle value="' + e(b.title) + '" placeholder="Заголовок">' + photo + news + '<textarea data-btext rows="3" placeholder="Текст">' + e(b.text) + '</textarea><div class="x-actions"><button type="button" class="btn small" data-bsave>Зберегти</button><button type="button" class="btn danger small" data-bdel>Прибрати</button></div></div>';
      }).join('') || '<p class="muted">Додаткових блоків ще немає.</p>';
    };
    const save = async () => {
      const res = await A().api('/api/admin/content/layout', { method: 'PUT', body: { path, hidden, blocks } });
      blocks = res.blocks || blocks;
      hidden = res.hidden || hidden;
      A().toast('Блоків на сторінці: ' + blocks.length);
    };
    ed._toggleHidden = async (id) => { hidden = hidden.includes(id) ? hidden.filter((x) => x !== id) : hidden.concat(id); await save(); };
    draw();
    list.addEventListener('click', async (ev) => {
      const box = ev.target.closest('[data-bi]'); if (!box) return;
      const i = +box.dataset.bi; const b = blocks[i]; if (!b) return;
      try {
        if (ev.target.matches('[data-bdel]')) { blocks.splice(i, 1); draw(); await save(); return; }
        if (ev.target.matches('[data-bpick]')) { const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Фото блоку' } }); if (u) { b.src = u; const input = $('[data-bsrc]', box); if (input) input.value = u; } return; }
        if (ev.target.matches('[data-bsave]')) { b.title = $('[data-btitle]', box).value; b.text = $('[data-btext]', box).value; const src = $('[data-bsrc]', box); if (src) b.src = src.value.trim(); const date = $('[data-bdate]', box); if (date) b.date = date.value; const href = $('[data-bhref]', box); if (href) b.href = href.value.trim(); await save(); }
      } catch (err) { A().toast(err.message); }
    });
    ed.addEventListener('click', async (ev) => {
      const kind = ev.target.dataset.addBlock; if (!kind) return;
      blocks.push({ id: 'b' + Date.now(), type: kind, title: kind === 'news' ? 'Новина' : 'Новий розділ', text: '', src: '', alt: '', date: '', href: '' });
      draw();
      try { await save(); } catch (err) { A().toast(err.message); }
    });
  }

  /* ——— Редактор сторінок ——— */
  async function editor(root) {
    const { items } = await A().api('/api/admin/content/pages');
    root.innerHTML = `<div class="toolbar"><h2>Редактор сторінок</h2></div><p class="muted">Тексти й фото звичайних сторінок сайту. Зміни зберігаються окремо від файлів сайту — будь-яку можна скасувати кнопкою «Повернути як було».</p>
      <input class="x-search" id="pg-q" placeholder="Пошук сторінки…"><div class="x-split"><ul class="x-list" id="pg-list"></ul><div id="pg-ed" class="panel">← Оберіть сторінку</div></div>`;
    const list = $('#pg-list', root);
    const draw = (q = '') => { list.innerHTML = items.filter((p) => !q || (p.title + p.path).toLowerCase().includes(q)).map((p) => `<li><button data-p="${e(p.path)}"><span>${e(p.title)}<small>${e(p.path)}</small></span></button></li>`).join(''); };
    draw(); $('#pg-q', root).oninput = (ev) => draw(ev.target.value.toLowerCase());
    list.onclick = (ev) => { const b = ev.target.closest('[data-p]'); if (b && window.StupeniAdminGuard()) openPage(b.dataset.p); };
    const fEd = A().takeFocus('editor');
    if (fEd && fEd.path) setTimeout(() => openPage(fEd.path), 0);
    async function openPage(path) {
      const ed = $('#pg-ed', root); const d = await A().api('/api/admin/content/page?path=' + encodeURIComponent(path));
      const tag = { h1: 'Заголовок', h2: 'Підзаголовок', h3: 'Підзаголовок', p: 'Абзац' };
      const calPage = String(path).replace(/\/+$/, "") === "/nash-kalendar";
      ed.innerHTML = `<div class="toolbar"><h3>${e(path)}</h3>${view(path)}</div>` + (calPage ? `<p class="muted">Події календаря — у вкладці «Календар». Кількість подій не обмежена: кнопка «+ Подія» додає рядок, «×» прибирає. Тут можна змінити заголовки й тексти самої сторінки.</p><p><button type="button" class="btn secondary" id="cal-go-events">Редагувати події</button></p>` : "") + (d.carousels || []).map(carouselPanel).join('') + blocksPanel() + d.items.map((it) => {
        const ov = it.override || {}; const ch = (it.override ? '<span class="badge pub">змінено</span>' : '') + (it.removed ? '<span class="badge draft">приховано</span>' : '');
        if (it.type === 'text') return `<div class="x-item" data-id="${it.id}"><label>${tag[it.tag] || it.tag} ${ch}</label><textarea rows="${it.tag === 'p' ? 4 : 2}">${e(ov.html ?? it.html)}</textarea><div class="x-actions"><button class="btn small" data-save>Зберегти</button>${it.override ? '<button class="btn danger small" data-reset>Повернути як було</button>' : ''}${it.removed ? '<button type="button" class="btn small" data-hide>Повернути блок</button>' : '<button type="button" class="btn danger small" data-hide>Прибрати блок</button>'}</div></div>`;
        const src = ov.src || it.src;
        return `<div class="x-item" data-id="${it.id}" data-src="${e(src)}" data-pos="${e(ov.pos || '50% 50%')}"><label>${it.type === 'bg' ? 'Фонове фото' : 'Фото'} ${ch}</label><div class="x-img-row"><div class="x-fp"></div><div><button class="btn secondary small" data-pick>Замінити фото</button>${it.type === 'img' ? `<label>Опис (alt)</label><input data-alt value="${e(ov.alt ?? it.alt)}">` : ''}<div class="x-actions"><button class="btn small" data-save>Зберегти</button>${it.override ? '<button class="btn danger small" data-reset>Повернути як було</button>' : ''}${it.removed ? '<button type="button" class="btn small" data-hide>Повернути блок</button>' : '<button type="button" class="btn danger small" data-hide>Прибрати блок</button>'}</div></div></div></div>`;
      }).join('');
      markDirty(ed);
      const calGo = $('#cal-go-events', ed);
      if (calGo) calGo.onclick = () => A().go('events');
      $$('.x-item[data-src]', ed).forEach((box) => { const fp = () => focusPicker($('.x-fp', box), box.dataset.src, box.dataset.pos, (v) => { box.dataset.pos = v; }); fp(); $('[data-pick]', box).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото сторінки', showFocus: true } }); if (u) { box.dataset.src = u; setDirty(); fp(); } }; });
      for (const car of d.carousels || []) {
        const box = $(`.x-carousel[data-carousel="${car.id}"]`, ed);
        if (!box) continue;
        if (car.kind === 'events') await bindEventCarousel(box, car);
        else bindPhotoCarousel(box, path, car);
      }
      bindPageBlocks(ed, path, d.layout || { hidden: [], blocks: [] });
      ed.onclick = async (ev) => {
        const box = ev.target.closest('.x-item'); if (!box) return; const id = box.dataset.id;
        try {
          if (ev.target.matches('[data-save]')) { const body = { path, id }; const ta = $('textarea', box); if (ta) body.html = ta.value; else { body.src = box.dataset.src.replace(/^(\.\.\/|\.\/)+/, '/'); body.pos = box.dataset.pos; const a = $('[data-alt]', box); if (a) body.alt = a.value; } await A().api('/api/admin/content/page', { method: 'PUT', body }); clean(); A().toast('Збережено'); openPage(path); }
          if (ev.target.matches('[data-hide]')) { const back = ev.target.textContent.indexOf('Повернути') === 0; if (!confirm(back ? 'Повернути цей блок на сторінку?' : 'Прибрати цей блок зі сторінки?')) return; await ed._toggleHidden(id); clean(); openPage(path); return; }
          if (ev.target.matches('[data-reset]')) { if (!confirm('Повернути початковий вміст цього елемента?')) return; await A().api(`/api/admin/content/page?path=${encodeURIComponent(path)}&id=${id}`, { method: 'DELETE' }); clean(); A().toast('Повернуто'); openPage(path); }
        } catch (err) { A().toast(err.message); }
      };
    }
  }

  /* ——— Колекції: Документи / Книги ——— */
  function collection(cfg) {
    return async function (root) {
      const { items } = await A().api(cfg.api);
      let intro = '';
      if (cfg.intro) {
        const d = await A().api(cfg.intro.loadApi || cfg.api).catch(() => ({}));
        intro = d.intro || '';
      }
      root.innerHTML = `<div class="toolbar"><h2>${cfg.title}</h2><div>${view(cfg.view)} <button class="btn" id="c-new">+ Додати</button></div></div><p class="muted">${cfg.hint} Порядок змінюйте перетягуванням рядків (☰).</p>${cfg.intro ? `<div class="panel"><label>${cfg.intro.label || 'Вступ'}</label><textarea id="c-intro" rows="7">${e(intro)}</textarea><div class="x-actions"><button class="btn" id="c-intro-save">Зберегти вступ</button></div></div>` : ''}<div id="c-ed" class="panel hidden"></div><ul class="x-sort" id="c-list"></ul>`;
      if (cfg.intro) {
        $('#c-intro', root).addEventListener('input', () => { setDirty(); });
        $('#c-intro-save', root).onclick = async () => {
          try {
            await A().api(cfg.intro.saveApi, { method: 'PUT', body: { intro: $('#c-intro', root).value.trim() } });
            clean();
            A().toast('Вступ збережено');
          } catch (err) { A().toast(err.message); }
        };
      }
      const list = $('#c-list', root);
      list.innerHTML = items.map((it) => `<li draggable="true" data-id="${it.id}"><span class="x-handle">☰</span>${cfg.thumb(it)}<span class="x-grow"><b>${e(it.title)}</b><small>${cfg.sub(it)}</small></span>${it.visible === false ? '<span class="badge draft">приховано</span>' : ''}<button class="btn secondary small" data-edit>Редагувати</button><button class="btn danger small" data-del>×</button></li>`).join('') || '<p class="muted">Поки порожньо</p>';
      let drag;
      list.addEventListener('dragstart', (ev) => { drag = ev.target.closest('li'); });
      list.addEventListener('dragover', (ev) => { ev.preventDefault(); const li = ev.target.closest('li'); if (li && drag && li !== drag) { const r = li.getBoundingClientRect(); li.parentNode.insertBefore(drag, ev.clientY > r.top + r.height / 2 ? li.nextSibling : li); } });
      list.addEventListener('drop', async () => { await A().api(cfg.api + '/reorder', { method: 'PUT', body: { ids: $$('li', list).map((l) => l.dataset.id) } }); A().toast('Порядок збережено'); });
      list.onclick = async (ev) => {
        const li = ev.target.closest('li'); if (!li) return; const it = items.find((x) => x.id === li.dataset.id);
        if (ev.target.matches('[data-del]')) { if (!confirm(`Видалити «${it.title}»?`)) return; await A().api(`${cfg.api}/${it.id}`, { method: 'DELETE' }); A().toast('Видалено'); A().go(cfg.tab); }
        if (ev.target.matches('[data-edit]')) open(it);
      };
      $('#c-new', root).onclick = () => open(null);
      const fc = A().takeFocus(cfg.tab);
      if (fc && fc.id) { const hit = items.find((x) => x.id === fc.id); if (hit) setTimeout(() => open(hit), 0); }
      function open(it) {
        const ed = $('#c-ed', root); ed.classList.remove('hidden'); ed.scrollIntoView({ behavior: 'smooth' });
        ed.innerHTML = `<h3>${it ? 'Редагувати' : 'Додати'}</h3>${cfg.form(it || {}, items)}<label class="check"><input type="checkbox" id="f-visible" ${!it || it.visible !== false ? 'checked' : ''}> Показувати на сайті</label><div class="x-actions"><button class="btn" id="f-save">Зберегти</button><button class="btn secondary" id="f-cancel">Скасувати</button></div>`;
        markDirty(ed); cfg.bind && cfg.bind(ed, it || {});
        $('#f-cancel', ed).onclick = () => { if (window.StupeniAdminGuard()) ed.classList.add('hidden'); };
        $('#f-save', ed).onclick = async () => { try { const body = { ...cfg.read(ed), visible: $('#f-visible', ed).checked }; if (it) await A().api(`${cfg.api}/${it.id}`, { method: 'PUT', body }); else await A().api(cfg.api, { method: 'POST', body }); clean(); A().toast('Збережено'); A().refreshCounts && A().refreshCounts(); A().go(cfg.tab); } catch (err) { A().toast(err.message); } };
      }
    };
  }
  const v = (ed, id) => $('#' + id, ed).value.trim();
  const documents = collection({
    tab: 'documents', api: '/api/admin/documents', title: 'Документи', view: '/about-us/dokumenty/',
    hint: 'Документи на сторінці «Документи»: PDF показуються у переглядачі та картках, фото — карткою. Розділ групує картки.',
    thumb: (it) => `<span class="x-pdf">${/\.pdf$/i.test(it.url) ? 'PDF' : 'IMG'}</span>`, sub: (it) => `${e(it.section || 'Документи')} · ${e(it.url)}`,
    form: (it, items) => { const secs = [...new Set(items.map((x) => x.section).filter(Boolean))]; return `<label>Назва</label><input id="f-title" value="${e(it.title)}"><div class="row"><div><label>Розділ</label><input id="f-section" list="f-secs" value="${e(it.section || secs[0] || '')}"><datalist id="f-secs">${secs.map((s) => `<option value="${e(s)}">`).join('')}</datalist></div><div><label>Примітка (дата, номер)</label><input id="f-note" value="${e(it.note)}"></div></div><label>Файл</label><div class="x-img-row"><input id="f-url" value="${e(it.url)}" placeholder="/data/uploads/…pdf"><button class="btn secondary small" id="f-pickpdf">PDF з медіатеки / завантажити</button><button class="btn secondary small" id="f-pickimg">Фото</button></div>`; },
    bind: (ed) => { $('#f-pickpdf', ed).onclick = async () => { const u = await pickMedia({ accept: 'pdf' }); if (u) { $('#f-url', ed).value = u; setDirty(); } }; $('#f-pickimg', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото документа', showFocus: true } }); if (u) { $('#f-url', ed).value = u; setDirty(); } }; },
    read: (ed) => ({ title: v(ed, 'f-title'), section: v(ed, 'f-section'), note: v(ed, 'f-note'), url: v(ed, 'f-url') }),
  });
  const books = collection({
    tab: 'books', api: '/api/admin/books', title: 'Книги (Методичні матеріали)', view: '/about-us/methodical-materials/',
    hint: 'Позначка «Є в наявності на прохідній школи» з’являється на сайті, коли ввімкнено відповідний прапорець.',
    thumb: (it) => it.cover ? `<img class="x-thumb" src="${e(A().mediaUrl(it.cover))}" alt="">` : '<span class="x-pdf">📖</span>', sub: (it) => `${e(it.author)} · ${e(it.language)}${it.available ? ' · <b>є на прохідній</b>' : ''}`,
    form: (it) => `<label>Назва</label><input id="f-title" value="${e(it.title)}"><div class="row"><div><label>Автор</label><input id="f-author" value="${e(it.author)}"></div><div><label>Мова / видання</label><input id="f-language" value="${e(it.language)}"></div></div>
      <label>Оригінальна назва</label><input id="f-original" value="${e(it.original)}"><label>Опис</label><textarea id="f-description" rows="4">${e(it.description)}</textarea>
      <label>Обкладинка</label><div class="x-img-row"><input id="f-cover" value="${e(it.cover)}"><button class="btn secondary small" id="f-pick">Обрати / завантажити</button></div>
      <label>Посилання (кнопки «Читати», «Замовити»)</label><div id="f-links">${(it.links || []).concat([{ label: '', url: '' }]).map((l) => `<div class="row x-link"><div><input placeholder="Підпис кнопки" value="${e(l.label)}"></div><div><input placeholder="https://…" value="${e(l.url)}"></div></div>`).join('')}</div><button class="btn ghost small" id="f-addlink">+ посилання</button>
      <div class="row"><div><label class="check"><input type="checkbox" id="f-available" ${it.available ? 'checked' : ''}> Є в наявності на прохідній школи</label></div><div><label>Ціна (необов’язково)</label><input id="f-price" value="${e(it.price)}" placeholder="напр. 350 грн"></div></div>`,
    bind: (ed) => { $('#f-pick', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { aspectRatio: '2:3', title: 'Редактор обкладинки книги', showFocus: true } }); if (u) { $('#f-cover', ed).value = u; setDirty(); } }; $('#f-addlink', ed).onclick = () => $('#f-links', ed).insertAdjacentHTML('beforeend', '<div class="row x-link"><div><input placeholder="Підпис кнопки"></div><div><input placeholder="https://…"></div></div>'); },
    read: (ed) => ({ title: v(ed, 'f-title'), author: v(ed, 'f-author'), language: v(ed, 'f-language'), original: v(ed, 'f-original'), description: $('#f-description', ed).value.trim(), cover: v(ed, 'f-cover'), price: v(ed, 'f-price'), available: $('#f-available', ed).checked, links: $$('.x-link', ed).map((r) => { const [a, b] = $$('input', r); return { label: a.value.trim(), url: b.value.trim() }; }).filter((l) => l.url) }),
  });

  const SECS = [['org', 'Міжнародні організації'], ['school', 'Відомі школи світу'], ['ua', 'Україна'], ['alumni', 'Відомі випускники']];
  const schools = collection({
    tab: 'schools', api: '/api/admin/schools', title: 'Вальдорфські школи світу', view: '/about-us/shkoly-svitu/',
    hint: 'Картки сторінки «Вальдорфські школи світу». Додавайте лише перевірені факти й робочі посилання. Без фото показується заглушка з прапором та ініціалами.',
    thumb: (it) => it.image ? `<img class="x-thumb" src="${e(A().mediaUrl(it.image))}" alt="">` : `<span class="x-pdf">${it.flag ? `<img src="${flagSrc(it.flag)}" alt="" width="28" height="21">` : "★"}</span>`, sub: (it) => `${e((SECS.find((s) => s[0] === it.section) || ['', ''])[1])} · ${e(it.country)}`,
    form: (it) => `<label>Назва</label><input id="f-title" value="${e(it.title)}"><div class="row"><div><label>Розділ</label><select id="f-section">${SECS.map(([k, l]) => `<option value="${k}" ${(it.section || 'school') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div><div><label>Країна / місто</label><input id="f-country" value="${e(it.country)}"></div><div><label>Країна (прапор)</label><div class="x-flag-pick"><select id="f-flag">${flagOptions(it.flag)}</select><img id="f-flag-img" src="${flagSrc(it.flag)}" alt="" width="32" height="24"></div></div></div>
      <label>Опис (1–2 речення)</label><textarea id="f-description" rows="3">${e(it.description)}</textarea>
      <div class="row"><div><label>Посилання</label><input id="f-url" value="${e(it.url)}" placeholder="https://…"></div><div><label>Текст кнопки</label><input id="f-linkLabel" value="${e(it.linkLabel || 'Сайт')}"></div></div>
      <label>Фото / логотип (лише з дозволом на використання)</label><div class="x-img-row"><input id="f-image" value="${e(it.image)}"><button class="btn secondary small" id="f-pick">Обрати / завантажити</button></div>`,
    bind: (ed) => { $('#f-pick', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото школи', showFocus: true } }); if (u) { $('#f-image', ed).value = u; setDirty(); } }; },
    read: (ed) => ({ title: v(ed, 'f-title'), section: $('#f-section', ed).value, country: v(ed, 'f-country'), flag: $('#f-flag', ed).value, description: $('#f-description', ed).value.trim(), url: v(ed, 'f-url'), linkLabel: v(ed, 'f-linkLabel'), image: v(ed, 'f-image') }),
  });

  const clubs = collection({
    tab: 'clubs', api: '/api/admin/clubs', title: 'Гуртки та майстер-класи', view: '/about-us/hurtky/',
    hint: 'Порожні поля «Вік», «Розклад», «Керівник», «Вартість» на сайті показуються як «Інформація уточнюється». Без фото — оформлена заглушка. Абзаци — з нового рядка; підзаголовок — рядок, що починається з «## ».',
    thumb: (it) => it.image ? `<img class="x-thumb" src="${e(A().mediaUrl(it.image))}" alt="">` : '<span class="x-pdf">✦</span>', sub: (it) => `${e(it.kind || 'Гурток')} · ${e(it.leader || 'керівник уточнюється')}${it.hasPage ? ' · окрема сторінка' : ''}`,
    form: (it) => `<div class="row"><div><label>Назва</label><input id="f-title" value="${e(it.title)}"></div><div><label>Тип</label><select id="f-kind">${['Гурток', 'Майстер-клас', 'Студія', 'Секція'].map((k) => `<option ${(it.kind || 'Гурток') === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div></div>
      <label>Коротко (одне речення)</label><input id="f-short" value="${e(it.short)}">
      <label>Опис для списку</label><textarea id="f-description" rows="5">${e(it.description)}</textarea>
      <div class="row"><div><label>Вік</label><input id="f-age" value="${e(it.age)}" placeholder="напр. 7–12 років"></div><div><label>Розклад</label><input id="f-schedule" value="${e(it.schedule)}" placeholder="напр. вт, чт 15:30"></div><div><label>Керівник</label><input id="f-leader" value="${e(it.leader)}"></div></div>
      <label>Вартість</label><input id="f-price" value="${e(it.price)}" placeholder="напр. 150 грн за заняття, 1000 грн — абонемент на 8 занять">
      <label>Фото</label><div class="x-img-row"><input id="f-image" value="${e(it.image)}"><button class="btn secondary small" id="f-pick">Обрати / завантажити</button></div><div id="f-fp"></div>
      <label>Фото для картки в списку (якщо інше, ніж головне)</label><div class="x-img-row"><input id="f-cardImage" value="${e(it.cardImage)}"><button class="btn secondary small" id="f-pickcard">Обрати</button></div>
      <label>Галерея (показується на окремій сторінці; порядок — стрілками)</label><div id="f-gallery" class="x-gal"></div><button class="btn secondary small" id="f-addgal">+ Додати фото до галереї</button>
      <label class="check"><input type="checkbox" id="f-hasPage" ${it.hasPage ? 'checked' : ''}> Окрема сторінка гуртка</label>
      <label class="check"><input type="checkbox" id="f-poster" ${it.poster ? 'checked' : ''}> Вертикальний постер — показувати фото повністю, без обрізання</label>
      <div class="row"><div><label>Адреса сторінки (латиницею)</label><input id="f-slug" value="${e(it.slug)}" placeholder="rizba-po-derevu"></div></div>
      <label>Текст окремої сторінки</label><textarea id="f-detail" rows="8">${e(it.detail)}</textarea>`,
    bind: (ed, it) => { let gal = (it.gallery || []).slice(); ed._gal = () => gal; const drawGal = () => { $('#f-gallery', ed).innerHTML = gal.map((g, i) => `<div class="x-gal-item"><img src="${e(A().mediaUrl(g.url))}" alt=""><div><button type="button" class="btn ghost small" data-g-up="${i}">←</button><button type="button" class="btn ghost small" data-g-down="${i}">→</button><button type="button" class="btn danger small" data-g-del="${i}">×</button></div></div>`).join('') || '<p class="muted">Галерея порожня</p>'; }; drawGal(); $('#f-gallery', ed).onclick = (ev) => { const b = ev.target; const mv = (i, d) => { const j = i + d; if (j < 0 || j >= gal.length) return; [gal[i], gal[j]] = [gal[j], gal[i]]; }; if (b.dataset.gUp) mv(+b.dataset.gUp, -1); else if (b.dataset.gDown) mv(+b.dataset.gDown, 1); else if (b.dataset.gDel) { if (!confirm('Прибрати фото з галереї? (з медіатеки воно не видаляється)')) return; gal.splice(+b.dataset.gDel, 1); } else return; setDirty(); drawGal(); }; $('#f-addgal', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото галереї', showFocus: false } }); if (u) { gal.push({ label: v(ed, 'f-title'), url: u }); setDirty(); drawGal(); } }; $('#f-pickcard', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { aspectRatio: '4:3', title: 'Редактор фото картки', showFocus: true } }); if (u) { $('#f-cardImage', ed).value = u; setDirty(); } }; let pos = it.imagePos || '50% 50%'; ed._pos = () => pos; const fp = () => { const s = $('#f-image', ed).value.trim(); if (s) focusPicker($('#f-fp', ed), s, pos, (v) => { pos = v; }); else $('#f-fp', ed).innerHTML = ''; }; fp(); $('#f-pick', ed).onclick = async () => { const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор головного фото', showFocus: true } }); if (u) { $('#f-image', ed).value = u; pos = '50% 50%'; setDirty(); fp(); } }; },
    read: (ed) => { const t = v(ed, 'f-title'); const slug = (v(ed, 'f-slug') || t).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'hurtok-' + Date.now(); return { title: t, kind: $('#f-kind', ed).value, short: v(ed, 'f-short'), description: $('#f-description', ed).value.trim(), age: v(ed, 'f-age'), schedule: v(ed, 'f-schedule'), leader: v(ed, 'f-leader'), price: v(ed, 'f-price'), image: v(ed, 'f-image'), imagePos: ed._pos ? ed._pos() : '', hasPage: $('#f-hasPage', ed).checked, poster: $('#f-poster', ed).checked, slug, detail: $('#f-detail', ed).value.trim(), cardImage: v(ed, 'f-cardImage'), gallery: ed._gal ? ed._gal() : [] }; },
  });

  const screens = collection({
    tab: 'screens', api: '/api/admin/screens-learning/items', title: 'Екрани, гаджети і навчання', view: '/about-us/ekrany-gadzhety-navchannya/',
    hint: 'Матеріали розділу «Екрани, гаджети і навчання». Картка показує короткий опис і перші 1–2 абзаци тексту, повний текст — на окремій сторінці. Абзаци — з нового рядка; підзаголовок — рядок, що починається з «## ».',
    intro: { loadApi: '/api/admin/screens-learning', saveApi: '/api/admin/screens-learning/intro', label: 'Вступ до розділу (показується над списком матеріалів)' },
    thumb: (it) => it.image ? `<img class="x-thumb" src="${e(A().mediaUrl(it.image))}" alt=""${it.imagePos ? ` style="object-position:${e(it.imagePos)}"` : ''}>` : '<span class="x-pdf">✦</span>',
    sub: (it) => `${e(it.kind || 'Матеріал')} · ${it.lang === 'foreign' ? 'іноземне джерело' : 'українською'}${it.hasPage !== false ? ' · окрема сторінка' : ''}`,
    form: (it) => `<div class="row"><div><label>Назва</label><input id="f-title" value="${e(it.title)}"></div><div><label>Тип / рубрика</label><input id="f-kind" value="${e(it.kind)}" placeholder="Освіта, Огляд, Дослідження…"></div></div>
      <div class="row"><div><label>Мова / джерело</label><select id="f-lang"><option value="uk" ${it.lang !== 'foreign' ? 'selected' : ''}>Українською / з українських джерел</option><option value="foreign" ${it.lang === 'foreign' ? 'selected' : ''}>Іноземне джерело</option></select></div><div><label>Адреса сторінки (латиницею)</label><input id="f-slug" value="${e(it.slug)}" placeholder="winchester-college-noutbuky"></div></div>
      <label>Короткий опис для картки</label><input id="f-short" value="${e(it.short)}">
      <label>Повний текст окремої сторінки</label><textarea id="f-detail" rows="10">${e(it.detail)}</textarea>
      <p class="muted">Абзаци — з нового рядка. Підзаголовок — рядок, що починається з «## ».</p>
      <label>Фото</label><div class="x-img-row"><input id="f-image" value="${e(it.image)}"><button class="btn secondary small" id="f-pick">Обрати / завантажити</button></div><div id="f-fp"></div>
      <div class="row"><div><label>Посилання на оригінал</label><input id="f-sourceUrl" value="${e(it.sourceUrl)}" placeholder="https://…"></div><div><label>Підпис джерела</label><input id="f-sourceLabel" value="${e(it.sourceLabel)}"></div></div>
      <label class="check"><input type="checkbox" id="f-hasPage" ${it.hasPage !== false ? 'checked' : ''}> Окрема сторінка «Детальніше»</label>`,
    bind: (ed, it) => {
      let pos = it.imagePos || '50% 50%';
      ed._pos = () => pos;
      const fp = () => {
        const s = $('#f-image', ed).value.trim();
        if (s) focusPicker($('#f-fp', ed), s, pos, (v) => { pos = v; });
        else $('#f-fp', ed).innerHTML = '';
      };
      fp();
      $('#f-image', ed).addEventListener('input', fp);
      $('#f-pick', ed).onclick = async () => {
        const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото матеріалу', showFocus: true } });
        if (u) { $('#f-image', ed).value = u; pos = '50% 50%'; setDirty(); fp(); }
      };
    },
    read: (ed) => {
      const title = v(ed, 'f-title');
      const slug = (v(ed, 'f-slug') || title).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'material-' + Date.now();
      return { title, kind: v(ed, 'f-kind'), lang: $('#f-lang', ed).value, slug, short: v(ed, 'f-short'), detail: $('#f-detail', ed).value.trim(), image: v(ed, 'f-image'), imagePos: ed._pos ? ed._pos() : '', sourceUrl: v(ed, 'f-sourceUrl'), sourceLabel: v(ed, 'f-sourceLabel'), hasPage: $('#f-hasPage', ed).checked };
    },
  });

  /* ——— Ритм року (слайдшоу на головній) ——— */
  async function rhythm(root) {
    const data = await A().api('/api/admin/rhythm');
    let items = data.items || [];
    const candidates = data.candidates || [];
    const fmt = (iso) => {
      if (!iso) return '';
      const [y, m, d] = String(iso).slice(0, 10).split('-');
      return d && m && y ? `${d}.${m}.${y}` : String(iso);
    };
    const dateLabel = (it) => {
      const a = fmt(it.date);
      const b = fmt(it.dateEnd);
      if (!a) return it.season || '';
      return b && b !== a ? `${a} – ${b}` : a;
    };

    root.innerHTML = `<div class="toolbar">
        <h2>Ритм року — слайдшоу на головній</h2>
        <div>${view('/')} <button class="btn secondary" id="r-photo">Додати фото</button> <button class="btn" id="r-new">+ Новий слайд</button></div>
      </div>
      <p class="muted">Слайди беруться з подій календаря. Тут змінюються назва, дати й фото, порядок показу та склад слайдшоу. Якщо прибрати слайд — подія залишиться в календарі.</p>
      <div id="r-editor" class="panel hidden"></div>
      <div class="panel" id="r-add-panel">
        <label>Додати подію з календаря</label>
        <div class="x-img-row">
          <select id="r-cand" style="flex:1;min-width:220px" ${candidates.length ? '' : 'disabled'}>
            <option value="">${candidates.length ? '— оберіть подію —' : 'Усі події вже у слайдшоу'}</option>
            ${candidates.map((c) => `<option value="${e(c.id)}">${e(c.title)}${c.date ? ' · ' + fmt(c.date) : ''}</option>`).join('')}
          </select>
          <button class="btn secondary" id="r-add" ${candidates.length ? '' : 'disabled'}>Додати до слайдшоу</button>
        </div>
      </div>
      <div id="r-empty" class="panel ${items.length ? 'hidden' : ''}"><p class="muted">Слайдів ще немає. Додайте подію з календаря або створіть новий слайд.</p></div>
      <ul class="x-sort" id="r-list"></ul>`;

    const list = $('#r-list', root);
    const draw = () => {
      list.innerHTML = items.map((it, i) => `<li draggable="true" data-id="${e(it.id)}">
        <span class="x-handle" title="Перетягніть, щоб змінити порядок">☰</span>
        <img class="x-slide-thumb" src="${e(A().mediaUrl(it.image))}" alt="">
        <span class="x-grow"><b>${e(it.title)}</b><small>${e(dateLabel(it))}${it.season ? ' · ' + e(it.season) : ''}</small></span>
        <span class="badge">${i + 1}</span>
        <button class="btn ghost small" data-up title="Вище">↑</button>
        <button class="btn ghost small" data-down title="Нижче">↓</button>
        <button class="btn secondary small" data-edit>Редагувати</button>
        <button class="btn danger small" data-remove title="Прибрати зі слайдшоу">×</button>
      </li>`).join('');
      $('#r-empty', root).classList.toggle('hidden', items.length > 0);
    };
    draw();

    async function saveOrder(ids) {
      try {
        const res = await A().api('/api/admin/rhythm/reorder', { method: 'PUT', body: { ids } });
        items = res.items || items;
        draw();
        A().toast('Порядок збережено');
      } catch (err) {
        A().toast(err.message);
      }
    }

    function move(id, delta) {
      const i = items.findIndex((x) => x.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
      draw();
      saveOrder(items.map((x) => x.id));
    }

    let drag = null;
    list.addEventListener('dragstart', (ev) => { drag = ev.target.closest('li'); });
    list.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      const li = ev.target.closest('li');
      if (li && drag && li !== drag) {
        const r = li.getBoundingClientRect();
        li.parentNode.insertBefore(drag, ev.clientY > r.top + r.height / 2 ? li.nextSibling : li);
      }
    });
    list.addEventListener('drop', () => {
      if (drag) saveOrder($$('li', list).map((l) => l.dataset.id));
    });

    list.onclick = async (ev) => {
      const btn = ev.target.closest('button');
      if (!btn) return;
      const li = btn.closest('li');
      const id = li && li.dataset.id;
      const item = items.find((x) => x.id === id);
      if (!item) return;
      if (btn.dataset.edit !== undefined) return openEditor(item);
      if (btn.dataset.up !== undefined) return move(id, -1);
      if (btn.dataset.down !== undefined) return move(id, 1);
      if (btn.dataset.remove !== undefined) {
        if (!confirm(`Прибрати «${item.title}» зі слайдшоу? Подія залишиться в календарі.`)) return;
        try {
          await A().api(`/api/admin/events/${item.id}`, { method: 'PUT', body: { showInRhythm: false } });
          items = items.filter((x) => x.id !== item.id);
          draw();
          A().toast('Прибрано зі слайдшоу');
        } catch (err) {
          A().toast(err.message);
        }
      }
    };

    $('#r-add', root).onclick = async () => {
      const sel = $('#r-cand', root);
      if (!sel.value) return A().toast('Оберіть подію');
      try {
        await A().api(`/api/admin/events/${sel.value}`, { method: 'PUT', body: { showInRhythm: true } });
        A().toast('Додано до слайдшоу');
        rhythm(root);
      } catch (err) {
        A().toast(err.message);
      }
    };

    $('#r-new', root).onclick = () => openEditor(null);
    $('#r-photo', root).onclick = async () => {
      const u = await pickMedia({ allowEdit: true, editorOptions: { title: 'Редактор фото слайда', showFocus: true } });
      if (!u) return;
      try {
        await A().api('/api/admin/events', { method: 'POST', body: { title: 'Новий слайд', image: u, showInRhythm: true, published: true, type: 'holiday' } });
        A().toast('Фото додано');
        rhythm(root);
      } catch (err) { A().toast(err.message); }
    };

    function openEditor(it) {
      const ed = $('#r-editor', root);
      ed.classList.remove('hidden');
      ed.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      ed.innerHTML = `<h3>${it ? 'Редагувати слайд' : 'Новий слайд'}</h3>
        <p class="muted">${it ? 'Це подія з календаря: зміни назви, дат і фото оновляться і в календарі.' : 'Новий слайд створить подію в календарі з тими самими назвою, датами й фото.'}</p>
        <div class="row">
          <div><label>Назва</label><input id="r-title" value="${e(it?.title || '')}"></div>
          <div><label>Дата</label><input id="r-date" type="date" value="${e(it?.date || '')}"></div>
          <div><label>Дата завершення</label><input id="r-dateEnd" type="date" value="${e(it?.dateEnd || '')}"></div>
        </div>
        <label>Фото слайда</label>
        <div class="x-img-row">
          <input id="r-image" value="${e(it?.image || '')}" style="flex:1;min-width:220px">
          <button type="button" class="btn secondary" id="r-pick">Обрати / завантажити</button>
        </div>
        <div id="r-prev" class="x-slide-prev"></div>
        <div class="x-actions">
          <button class="btn" id="r-save">Зберегти</button>
          <button class="btn secondary" id="r-cancel">Скасувати</button>
        </div>`;
      markDirty(ed);
      const preview = () => {
        const url = $('#r-image', ed).value.trim();
        $('#r-prev', ed).innerHTML = url ? `<img src="${e(A().mediaUrl(url))}" alt="">` : '';
      };
      preview();
      $('#r-image', ed).oninput = preview;
      $('#r-pick', ed).onclick = async () => {
        const url = await pickMedia({ allowEdit: true, editorOptions: { aspectRatio: '16:9', title: 'Редактор фото слайда', showFocus: true } });
        if (url) {
          $('#r-image', ed).value = url;
          setDirty();
          preview();
        }
      };
      $('#r-cancel', ed).onclick = () => { if (window.StupeniAdminGuard()) ed.classList.add('hidden'); };
      $('#r-save', ed).onclick = async () => {
        const title = $('#r-title', ed).value.trim();
        if (!title) return A().toast('Потрібна назва слайда');
        const body = {
          title,
          date: $('#r-date', ed).value,
          dateEnd: $('#r-dateEnd', ed).value || $('#r-date', ed).value,
          image: $('#r-image', ed).value.trim(),
          showInRhythm: true,
        };
        try {
          if (it) await A().api(`/api/admin/events/${it.id}`, { method: 'PUT', body });
          else await A().api('/api/admin/events', { method: 'POST', body: { ...body, published: true, type: 'holiday' } });
          clean();
          A().toast('Збережено');
          rhythm(root);
        } catch (err) {
          A().toast(err.message);
        }
      };
    }
  }

  window.StupeniAdminExtra = { dashboard, banners, editor, documents, books, schools, clubs, screens, rhythm, focusPicker, openImageEditor, pickMedia };
})();
