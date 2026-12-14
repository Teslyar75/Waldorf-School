(() => {
  const TOKEN_KEY = 'stupeni_cms_token';
  const USER_KEY = 'stupeni_cms_user';

  const TABS = [
    { id: 'dashboard', label: 'Головна', permission: 'pages', group: 'overview', icon: '⌂' },
    { id: 'news', label: 'Новини', permission: 'news', group: 'content', icon: '✎' },
    { id: 'events', label: 'Календар', permission: 'events', group: 'content', icon: '▤' },
    { id: 'rhythm', label: 'Ритм року', permission: 'events', group: 'content', icon: '❖' },
    { id: 'editor', label: 'Редактор сторінок', permission: 'pages', group: 'pages', icon: '▢' },
    { id: 'banners', label: 'Банери сторінок', permission: 'pages', group: 'pages', icon: '▣' },
    { id: 'pages', label: 'Розділи', permission: 'pages', group: 'pages', icon: '☰' },
    { id: 'nav', label: 'Навігація', permission: 'nav', group: 'pages', icon: '⇄' },
    { id: 'media', label: 'Медіатека', permission: 'media', group: 'library', icon: '▩' },
    { id: 'documents', label: 'Документи', permission: 'pages', group: 'library', icon: '▤' },
    { id: 'books', label: 'Книги', permission: 'pages', group: 'library', icon: '▥' },
    { id: 'clubs', label: 'Гуртки', permission: 'pages', group: 'library', icon: '✦' },
    { id: 'schools', label: 'Школи світу', permission: 'pages', group: 'library', icon: '◍' },
    { id: 'screens', label: 'Екрани і навчання', permission: 'pages', group: 'library', icon: '◉' },
    { id: 'staff', label: 'Педагоги', permission: 'pages', group: 'people', icon: '☺' },
    { id: 'applications', label: 'Заявки на вступ', permission: 'settings', group: 'inbox', icon: '✉' },
    { id: 'contact', label: 'Звернення', permission: 'settings', group: 'inbox', icon: '✉' },
    { id: 'settings', label: 'Налаштування', permission: 'settings', group: 'system', icon: '⚙' },
    { id: 'trash', label: 'Кошик', permission: 'pages', group: 'system', icon: '🗑' },
    { id: 'account', label: 'Мій пароль', permission: 'password:self', group: 'system', icon: '⚿' },
    { id: 'users', label: 'Користувачі', permission: 'users', group: 'system', icon: '⚇', superOnly: true },
    { id: 'learn', label: 'Як користуватися', permission: 'password:self', group: 'learn', icon: '✦' },
  ];

  const GROUPS = [
    { id: 'overview', label: 'Огляд' },
    { id: 'content', label: 'Контент' },
    { id: 'pages', label: 'Сторінки сайту' },
    { id: 'library', label: 'Медіа та матеріали' },
    { id: 'people', label: 'Люди' },
    { id: 'inbox', label: 'Звернення' },
    { id: 'system', label: 'Система' },
    { id: 'learn', label: 'Навчання' },
  ];

  let state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    user: JSON.parse(localStorage.getItem(USER_KEY) || 'null'),
    tab: 'dashboard',
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  function can(permission) {
    if (!state.user) return false;
    if (state.user.role === 'superadmin') return true;
    const perms = state.user.permissions || [];
    return perms.includes('*') || perms.includes(permission);
  }

  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 2800);
  }

  function escapeHtml(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** URL для прев’ю з адмінки (/admin → корінь сайту) */
  function mediaUrl(url) {
    if (!url) return '';
    const u = String(url).trim();
    if (/^https?:\/\//i.test(u) || u.startsWith('data:')) return u;
    if (u.startsWith('./')) return '/' + u.slice(2);
    if (u.startsWith('../')) return '/' + u.replace(/^(\.\.\/)+/, '');
    if (u.startsWith('/')) return u;
    return '/' + u;
  }

  function isImageUrl(url) {
    return /\.(jpe?g|png|gif|webp|avif|svg)(\?|$)/i.test(String(url || ''));
  }

  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;
    if (options.body && !(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(options.body);
    }
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401) logout(false);
      throw new Error(data.error || `Помилка ${res.status}`);
    }
    return data;
  }

  function setSession(token, user) {
    state.token = token;
    state.user = user;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function logout(showLogin = true) {
    state.token = '';
    state.user = null;
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if (showLogin) showLoginView();
  }

  function showLoginView() {
    $('#login-view').classList.remove('hidden');
    $('#app-view').classList.add('hidden');
  }

  function showApp() {
    $('#login-view').classList.add('hidden');
    $('#app-view').classList.remove('hidden');
    $('#who').textContent = state.user.displayName || state.user.username;
    const wr = $('#who-role');
    if (wr) wr.textContent = roleLabel(state.user.role);
    renderTabs();
    const target = state.tab && TABS.find((t) => t.id === state.tab && tabVisible(t)) ? state.tab : null;
    state.tab = target || (TABS.find((t) => tabVisible(t)) || {}).id || 'account';
    render();
    loadCounts();
  }

  /** Лічильники для бейджів у меню (нові звернення, чернетки). */
  async function loadCounts() {
    try {
      const { counts } = await api('/api/admin/dashboard');
      state.counts = counts || {};
      renderTabs();
    } catch (_) { /* ignore */ }
  }

  function roleLabel(role) {
    return (
      {
        superadmin: 'Супер-адмін',
        admin: 'Адмін',
        editor: 'Редактор',
        author: 'Автор',
      }[role] || role
    );
  }

  function tabVisible(tab) {
    if (tab.superOnly) return state.user.role === 'superadmin';
    return can(tab.permission);
  }

  /** Бейдж-лічильник для пункту меню. */
  function tabBadge(id) {
    const c = state.counts || {};
    if (id === 'applications' && c.applicationsNew) return '<em class="nav-badge">' + c.applicationsNew + '</em>';
    if (id === 'contact' && c.contactNew) return '<em class="nav-badge">' + c.contactNew + '</em>';
    if (id === 'news' && c.draftNews) return '<em class="nav-badge soft">' + c.draftNews + '</em>';
    return '';
  }

  function renderTabs() {
    const nav = $('#nav-tabs');
    const visible = TABS.filter(tabVisible);
    const byGroup = GROUPS.map((g) => ({ ...g, items: visible.filter((t) => t.group === g.id) })).filter((g) => g.items.length);
    nav.className = 'nav-groups';
    nav.innerHTML = byGroup
      .map(
        (g) => '<div class="nav-group"><div class="nav-group-title">' + escapeHtml(g.label) + '</div>' +
          g.items.map(
            (t) => '<button type="button" class="nav-btn ' + (state.tab === t.id ? 'active' : '') + '" data-tab="' + t.id + '">' +
              '<span class="nav-ico" aria-hidden="true">' + (t.icon || '•') + '</span>' +
              '<span class="nav-lbl">' + escapeHtml(t.label) + '</span>' + tabBadge(t.id) + '</button>'
          ).join('') +
        '</div>'
      )
      .join('');
    $$('.nav-btn', nav).forEach((btn) => {
      btn.onclick = () => {
        if (window.StupeniAdminGuard && !window.StupeniAdminGuard()) return;
        go(btn.dataset.tab);
      };
    });
  }

  /** Перехід на вкладку; focus = { id } або { path } — одразу відкрити потрібний запис. */
  function go(tab, focus) {
    if (window.StupeniAdminGuard && !window.StupeniAdminGuard()) return;
    state.tab = tab;
    state.focus = focus || null;
    renderTabs();
    render();
  }
  window.StupeniAdmin = {
    api, toast, escapeHtml, mediaUrl, isImageUrl, can, state, go,
    refreshCounts: () => loadCounts(),
    /** Забрати «фокус», щоб запис не відкривався повторно після перемальовування. */
    takeFocus: (tab) => { if (state.tab !== tab) return null; const f = state.focus; state.focus = null; return f; },
  };
  async function render() {
    const root = $('#content');
    updateCrumbs();
    root.innerHTML = '<p class="muted">Завантаження…</p>';
    try {
      if (state.tab === 'news') await renderNews(root);
      else if (state.tab === 'events') await renderEvents(root);
      else if (state.tab === 'media') await renderMedia(root);
      else if (state.tab === 'pages') await renderPages(root);
      else if (state.tab === 'nav') await renderNav(root);
      else if (state.tab === 'staff') await renderStaff(root);
      else if (state.tab === 'applications') await renderInbox(root, 'applications');
      else if (state.tab === 'contact') await renderInbox(root, 'contact');
      else if (state.tab === 'settings') await renderSettings(root);
      else if (state.tab === 'account') renderAccount(root);
      else if (state.tab === 'users') await renderUsers(root);
      else if (state.tab === 'trash') await renderTrash(root);
      else if (state.tab === 'learn') renderLearn(root);
      else if (window.StupeniAdminExtra && window.StupeniAdminExtra[state.tab]) await window.StupeniAdminExtra[state.tab](root);
    } catch (e) {
      root.innerHTML = `<p class="error">${escapeHtml(e.message)}</p>`;
    }
  }

  /* ——— Новини ——— */
  function mountFocus(box, src, pos, onChange) {
    const fp = window.StupeniAdminExtra && window.StupeniAdminExtra.focusPicker;
    if (!box) return;
    if (!src || typeof fp !== "function") { box.innerHTML = "<p class=\"focus-label\">Точка фокусу з’явиться, коли буде обране фото.</p>"; return; }
    box.innerHTML = "<p class=\"focus-label\">Точка фокусу — клацніть на важливу частину фото</p><div class=\"focus-host\"></div>";
    fp($(".focus-host", box), src, pos || "50% 50%", onChange);
  }

  async function renderNews(root) {
    const { items } = await api('/api/admin/news');
    root.innerHTML = `
      <div class="toolbar">
        <h2>Новини</h2>
        <button class="btn" id="news-new">+ Нова новина</button>
      </div>
      <div id="news-editor" class="editor panel hidden"></div>
      <div class="grid" id="news-list"></div>`;

    const list = $('#news-list', root);
    list.innerHTML = items
      .map(
        (n) => `
      <article class="card">
        <img loading="lazy" src="${escapeHtml(mediaUrl(n.cover))}" alt="">
        <h3>${escapeHtml(n.title)}</h3>
        <div class="meta">${escapeHtml(n.date)} · <span class="badge ${n.status === 'published' ? 'pub' : 'draft'}">${n.status === 'published' ? 'опубліковано' : 'чернетка'}</span></div>
        <div class="actions">
          <button class="btn secondary" data-edit="${n.id}">Редагувати</button>
          <button class="btn danger" data-del="${n.id}">Видалити</button>
        </div>
      </article>`
      )
      .join('') || '<p class="muted">Поки немає новин</p>';

    $('#news-new', root).onclick = () => openNewsEditor(null);
    $$('[data-edit]', root).forEach((b) => {
      b.onclick = () => openNewsEditor(items.find((x) => x.id === b.dataset.edit));
    });
    $$('[data-del]', root).forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Видалити новину? Її можна буде відновити з кошика.')) return;
        await api(`/api/admin/news/${b.dataset.del}`, { method: 'DELETE' });
        toast('Видалено');
        render();
      };
    });
    const fNews = window.StupeniAdmin.takeFocus('news');
    if (fNews) setTimeout(() => { if (fNews.id) { const hit = items.find((x) => x.id === fNews.id); if (hit) openNewsEditor(hit); } else openNewsEditor(null); }, 0);

    function openNewsEditor(item) {
      const ed = $('#news-editor', root);
      ed.classList.remove('hidden');
      ed.innerHTML = `
        <h3>${item ? 'Редагувати новину' : 'Нова новина'}</h3>
        <div class="row">
          <div><label>Заголовок</label><input id="n-title" value="${escapeHtml(item?.title || '')}"></div>
          <div><label>Slug</label><input id="n-slug" value="${escapeHtml(item?.slug || '')}"></div>
        </div>
        <div class="row">
          <div><label>Дата</label><input id="n-date" type="date" value="${escapeHtml(item?.date || new Date().toISOString().slice(0, 10))}"></div>
          <div><label>Статус</label>
            <select id="n-status">
              <option value="published" ${item?.status !== 'draft' ? 'selected' : ''}>Опубліковано</option>
              <option value="draft" ${item?.status === 'draft' ? 'selected' : ''}>Чернетка</option>
            </select>
          </div>
        </div>
        <label>Обкладинка (URL)</label><input id="n-cover" value="${escapeHtml(item?.cover || '')}">
        <div id="n-fp"></div>
        <label>Короткий опис</label><textarea id="n-excerpt">${escapeHtml(item?.excerpt || '')}</textarea>
        <label>Текст (HTML)</label><textarea id="n-body" style="min-height:180px">${escapeHtml(item?.body || '')}</textarea>
        <div class="actions" style="display:flex;gap:.5rem">
          <button class="btn" id="n-save">Зберегти</button>
          <button class="btn secondary" id="n-cancel">Скасувати</button>
        </div>`;
      let coverPos = item?.coverPos || "50% 50%";
      const paintCoverFocus = () => mountFocus($("#n-fp", ed), $("#n-cover", ed).value.trim(), coverPos, (v) => { coverPos = v; });
      paintCoverFocus();
      $("#n-cover", ed).addEventListener("input", paintCoverFocus);
      $('#n-cancel', ed).onclick = () => ed.classList.add('hidden');
      $('#n-save', ed).onclick = async () => {
        const body = {
          title: $('#n-title', ed).value.trim(),
          slug: $('#n-slug', ed).value.trim(),
          date: $('#n-date', ed).value,
          status: $('#n-status', ed).value,
          cover: $('#n-cover', ed).value.trim(),
          coverPos,
          excerpt: $('#n-excerpt', ed).value.trim(),
          body: $('#n-body', ed).value,
        };
        if (item) await api(`/api/admin/news/${item.id}`, { method: 'PUT', body });
        else await api('/api/admin/news', { method: 'POST', body });
        if (window.StupeniDirty) window.StupeniDirty.clear();
        toast('Збережено');
        render();
        if (window.StupeniAdmin) window.StupeniAdmin.refreshCounts();
      };
    }
  }

  /* ——— Календар ——— */
  async function renderEvents(root) {
    const { items } = await api('/api/admin/events');
    root.innerHTML = `
      <div class="toolbar">
        <h2>Календар подій</h2>
        <div style="display:flex;gap:.5rem;align-items:center">
          <a class="btn ghost" href="/nash-kalendar/" target="_blank" rel="noopener">На сайті ↗</a>
          <button class="btn" id="ev-new">+ Подія</button>
        </div>
      </div>
      <p class="muted">Ці події показуються на сторінці <a href="/nash-kalendar/" target="_blank" rel="noopener">Наш календар</a>. Кількість не обмежена: «+ Подія» додає рядок, «×» прибирає. Слайдшоу «Ритм року» на головній редагується в окремій вкладці. Прапорець «Показувати в слайдшоу» також керує появою події на головній.</p>
      <div id="ev-editor" class="editor panel hidden"></div>
      <table class="table"><thead><tr>
        <th>Порядок</th><th>Назва</th><th>Сезон / дата</th><th>Фото</th><th></th>
      </tr></thead><tbody id="ev-body"></tbody></table>`;

    $('#ev-body', root).innerHTML = items
      .map(
        (e) => `<tr>
        <td>${e.order ?? 0}</td>
        <td>${escapeHtml(e.title)} ${e.published === false ? '<span class="badge draft">приховано</span>' : ''}</td>
        <td>${escapeHtml(e.season || e.date || '—')}</td>
        <td><img loading="lazy" src="${escapeHtml(mediaUrl(e.image))}" alt="" style="width:64px;height:48px;object-fit:cover;border-radius:6px"></td>
        <td>
          <button class="btn secondary" data-edit="${e.id}">Редаг.</button>
          <button class="btn danger" data-del="${e.id}">×</button>
        </td>
      </tr>`
      )
      .join('');

    $('#ev-new', root).onclick = () => openEv(null);
    $$('[data-edit]', root).forEach((b) => {
      b.onclick = () => openEv(items.find((x) => x.id === b.dataset.edit));
    });
    $$('[data-del]', root).forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Видалити подію? Її можна буде відновити з кошика.')) return;
        await api(`/api/admin/events/${b.dataset.del}`, { method: 'DELETE' });
        toast('Видалено');
        render();
      };
    });
    const fEv = window.StupeniAdmin.takeFocus('events');
    if (fEv && fEv.id) { const hit = items.find((x) => x.id === fEv.id); if (hit) setTimeout(() => openEv(hit), 0); }

    function openEv(item) {
      const ed = $('#ev-editor', root);
      ed.classList.remove('hidden');
      ed.innerHTML = `
        <h3>${item ? 'Редагувати подію' : 'Нова подія'}</h3>
        <div class="row">
          <div><label>Назва</label><input id="e-title" value="${escapeHtml(item?.title || '')}"></div>
          <div><label>Порядок</label><input id="e-order" type="number" value="${item?.order ?? items.length}"></div>
        </div>
        <div class="row">
          <div><label>Сезон</label><input id="e-season" value="${escapeHtml(item?.season || '')}" placeholder="осінь / зима…"></div>
          <div><label>Дата</label><input id="e-date" type="date" value="${escapeHtml(item?.date || '')}"></div>
          <div><label>Дата завершення</label><input id="e-dateEnd" type="date" value="${escapeHtml(item?.dateEnd || '')}"></div>
        </div>
        <div class="row">
          <div><label>Тип</label><select id="e-type">${[['holiday','Свято'],['vacation','Канікули'],['school','Шкільна подія'],['meeting','Збори / зустріч'],['other','Інше']].map(([v,l])=>`<option value="${v}" ${(item?.type||'holiday')===v?'selected':''}>${l}</option>`).join('')}</select></div>
          <div><label>Класи</label><input id="e-grades" value="${escapeHtml(item?.grades || '')}" placeholder="1–4, усі…"></div>
          <div><label>Відповідальні</label><input id="e-resp" value="${escapeHtml(item?.responsible || '')}"></div>
        </div>
        <label>Зображення</label>
        <div style="display:flex;gap:.5rem;flex-wrap:wrap;align-items:center">
          <input id="e-image" value="${escapeHtml(item?.image || '')}" style="flex:1;min-width:220px">
          <button type="button" class="btn secondary" id="e-pick">Обрати / завантажити</button>
        </div>
        <div id="e-prev" style="margin:.4rem 0">${item?.image ? `<img src="${escapeHtml(mediaUrl(item.image))}" alt="" style="width:160px;height:110px;object-fit:cover;border-radius:8px">` : ''}</div>
        <div id="e-fp"></div>
        <label>Опис</label><textarea id="e-desc">${escapeHtml(item?.description || '')}</textarea>
        <label class="check"><input type="checkbox" id="e-pub" ${item?.published !== false ? 'checked' : ''}> Показувати на сайті</label>
        <label class="check"><input type="checkbox" id="e-rhythm" ${item?.showInRhythm !== false ? 'checked' : ''}> Показувати в слайдшоу «Ритм року»</label>
        <div style="display:flex;gap:.5rem;margin-top:.75rem">
          <button class="btn" id="e-save">Зберегти</button>
          <button class="btn secondary" id="e-cancel">Скасувати</button>
        </div>`;
      let imagePos = item?.imagePos || "50% 50%";
      const paintEventFocus = () => {
        const url = $("#e-image", ed).value.trim();
        const prev = $("#e-prev", ed);
        prev.innerHTML = url
          ? `<img src="${escapeHtml(mediaUrl(url))}" alt="" style="width:160px;height:110px;object-fit:cover;object-position:${imagePos};border-radius:8px">`
          : "";
        mountFocus($("#e-fp", ed), url, imagePos, (v) => {
          imagePos = v;
          const img = $("img", prev);
          if (img) img.style.objectPosition = v;
        });
      };
      paintEventFocus();
      $("#e-image", ed).addEventListener("input", paintEventFocus);
      $('#e-pick', ed).onclick = async () => {
        let url = null;
        if (window.StupeniAdminExtra && typeof window.StupeniAdminExtra.pickMedia === 'function') {
          url = await window.StupeniAdminExtra.pickMedia({ allowEdit: true, editorOptions: { aspectRatio: '16:9', title: 'Редактор фото події', showFocus: true } });
        } else {
          url = await new Promise((resolve) => {
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'image/*';
            inp.onchange = async () => {
              if (!inp.files[0]) return resolve(null);
              const fd = new FormData();
              fd.append('file', inp.files[0]);
              try {
                const it = await api('/api/admin/media/upload', { method: 'POST', body: fd });
                resolve(it.url);
              } catch (err) {
                toast(err.message);
                resolve(null);
              }
            };
            inp.click();
          });
        }
        if (url) {
          $('#e-image', ed).value = url;
          paintEventFocus();
        }
      };
      $('#e-cancel', ed).onclick = () => ed.classList.add('hidden');
      $('#e-save', ed).onclick = async () => {
        const body = {
          title: $('#e-title', ed).value.trim(),
          order: Number($('#e-order', ed).value),
          season: $('#e-season', ed).value.trim(),
          date: $('#e-date', ed).value,
          dateEnd: $('#e-dateEnd', ed).value || $('#e-date', ed).value,
          type: $('#e-type', ed).value,
          grades: $('#e-grades', ed).value.trim(),
          responsible: $('#e-resp', ed).value.trim(),
          image: $('#e-image', ed).value.trim(),
          imagePos,
          description: $('#e-desc', ed).value,
          published: $('#e-pub', ed).checked,
          showInRhythm: $('#e-rhythm', ed).checked,
        };
        if (item) await api(`/api/admin/events/${item.id}`, { method: 'PUT', body });
        else await api('/api/admin/events', { method: 'POST', body });
        if (window.StupeniDirty) window.StupeniDirty.clear();
        toast('Збережено');
        render();
      };
    }
  }

  const PHOTO_FRAMES = [
    {
      id: 'gallery',
      label: 'Галерея (рвані краї)',
      hint: 'Маска рваного фото + рамка рівнів',
    },
    {
      id: 'torn',
      label: 'Тільки рвані краї',
      hint: 'Лише маска без рамки',
    },
    {
      id: 'levels',
      label: 'Рамка рівнів',
      hint: 'border-levels-home',
    },
    {
      id: 'levels-alt',
      label: 'Рамка рівнів (alt)',
      hint: 'border-levels',
    },
    {
      id: 'rhythm',
      label: 'Ритм року',
      hint: 'як у каруселі свят',
    },
    {
      id: 'teacher',
      label: 'Вчителі',
      hint: 'як у блоці педагогів',
    },
    {
      id: 'none',
      label: 'Без рамки',
      hint: 'Прямі краї',
    },
  ];

  /* ——— Медіа ——— */
  async function renderMedia(root) {
    const { items } = await api('/api/admin/media');
    let filter = 'photos';
    let query = '';
    const selected = new Set();
    let shown = 60;
    const syncBulk = () => {
      const bar = $('#media-bulk', root);
      if (!bar) return;
      bar.classList.toggle('hidden', selected.size === 0);
      const cnt = $('#media-selected', root);
      if (cnt) cnt.textContent = 'Обрано: ' + selected.size;
    };

    const photos = items.filter((m) => !m.document && isImageUrl(m.url));
    const docs = items.filter((m) => m.document || /\.pdf$/i.test(m.url || ''));

    root.innerHTML = `
      <div class="toolbar">
        <h2>Медіатека <span class="muted" id="media-count"></span></h2>
        <button class="btn" id="up-open" type="button">+ Завантажити файли</button>
      </div>
      <div class="up-panel hidden" id="up-panel">
        <form id="up-form">
          <label class="check"><input type="checkbox" id="up-gal" checked> Додати в галерею сайту</label>
          <label class="check"><input type="checkbox" id="up-kids"> Діти на фото</label>
          <div id="up-drop" class="x-drop">Перетягніть фото чи PDF сюди або <label class="link">оберіть файли<input type="file" id="up-file" accept="image/*,application/pdf" multiple hidden></label><br><small>Фото автоматично зменшуються до 2000 px і стискаються.</small></div>
          <div class="up-progress hidden" id="up-progress"></div>
          <button class="btn hidden" type="submit" id="up-submit">Завантажити</button>
        </form>
      </div>
      <div class="media-filters">
        <button type="button" class="btn secondary" data-filter="photos">Усі фото</button>
        <button type="button" class="btn secondary" data-filter="gallery">Галерея</button>
        <button type="button" class="btn secondary" data-filter="nogallery">Поза галереєю</button>
        <button type="button" class="btn secondary" data-filter="teachers">Вчителі</button>
        <button type="button" class="btn secondary" data-filter="docs">Документи PDF</button>
        <input type="search" id="media-q" placeholder="Пошук за назвою або шляхом…" style="min-width:180px;flex:1">
      </div>
      <div class="media-bulk hidden" id="media-bulk">
        <span id="media-selected">Обрано: 0</span>
        <button type="button" class="btn small" data-bulk="gallery">+ У галерею</button>
        <button type="button" class="btn secondary small" data-bulk="ungallery">− З галереї</button>
        <button type="button" class="btn secondary small" data-bulk="frame-gallery">Рамка «галерея»</button>
        <button type="button" class="btn danger small" data-bulk="delete">Видалити</button>
        <button type="button" class="btn ghost small" data-bulk="clear">Зняти вибір</button>
      </div>
      <p class="muted small-hint">Кнопка «Рамка» відкриває фото. Помаранчеве кільце — точка фокусу: клацніть по важливій частині кадру.</p>
      <div class="grid media-grid" id="media-grid"></div>
      <div class="media-more"><button type="button" class="btn secondary hidden" id="media-more">Показати ще</button></div>
      <div id="frame-studio" class="frame-studio hidden" aria-hidden="true"></div>`;

    function openFrameStudio(item) {
      const studio = $('#frame-studio', root);
      let frame = item.frame || (item.teacher ? 'teacher' : item.gallery ? 'gallery' : 'gallery');
      const src = mediaUrl(item.url);
      studio.classList.remove('hidden');
      studio.setAttribute('aria-hidden', 'false');
      studio.innerHTML = `
        <div class="frame-studio__backdrop" data-close></div>
        <div class="frame-studio__panel" role="dialog" aria-modal="true" aria-label="Студія рамок">
          <div class="frame-studio__head">
            <h3>Студія рамок</h3>
            <button type="button" class="btn ghost" data-close>✕</button>
          </div>
          <p class="muted">${escapeHtml(item.title || '')}</p>
          <div class="frame-studio__stage">
            <div class="frame-preview frame--${escapeHtml(frame)}" id="frame-preview">
              <img src="${escapeHtml(src)}" alt="" style="object-position:${escapeHtml(item.pos || "50% 50%")}">
              <i class="frame-focus-dot" id="frame-dot" style="left:50%;top:50%"></i>
            </div>
          </div>
          <p class="frame-focus-hint" id="frame-pos">Точка фокусу — помаранчеве кільце. Клацніть на важливу частину фото.</p>
          <div class="frame-studio__frames" id="frame-list">
            ${PHOTO_FRAMES.map(
              (f) => `<button type="button" class="frame-chip ${f.id === frame ? 'is-active' : ''}" data-frame="${f.id}">
                <span class="frame-chip__swatch frame--${f.id}"><i></i></span>
                <span class="frame-chip__label">${escapeHtml(f.label)}</span>
                <span class="frame-chip__hint">${escapeHtml(f.hint)}</span>
              </button>`
            ).join('')}
          </div>
          <div class="frame-studio__actions">
            <button type="button" class="btn" id="frame-save">Зберегти</button>
            <label class="check"><input type="checkbox" id="frame-gal" ${item.gallery ? 'checked' : ''}> Показати в галереї сайту</label>
            <button type="button" class="btn secondary" data-close>Скасувати</button>
          </div>
        </div>`;

      let pos = item.pos || "50% 50%";
      const frameImg = $("#frame-preview img", studio);
      const frameDot = $("#frame-dot", studio);
      const frameHint = $("#frame-pos", studio);
      const applyDot = (value) => {
        pos = value;
        const bits = String(value).split(/\s+/);
        const x = Math.max(0, Math.min(100, parseFloat(bits[0]) || 50));
        const y = Math.max(0, Math.min(100, parseFloat(bits[1]) || 50));
        if (frameImg) frameImg.style.objectPosition = x + "% " + y + "%";
        if (frameDot) { frameDot.style.left = x + "%"; frameDot.style.top = y + "%"; }
        if (frameHint) frameHint.textContent = "Точка фокусу: " + x + "% " + y + "%. Клацніть на важливу частину фото.";
      };
      applyDot(pos);
      const framePreview = $("#frame-preview", studio);
      if (framePreview) framePreview.addEventListener("click", (ev) => {
        const r = framePreview.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const x = Math.round(Math.max(0, Math.min(100, ((ev.clientX - r.left) / r.width) * 100)));
        const y = Math.round(Math.max(0, Math.min(100, ((ev.clientY - r.top) / r.height) * 100)));
        applyDot(x + "% " + y + "%");
      });

      function applyPreview(id) {
        frame = id;
        const prev = $('#frame-preview', studio);
        prev.className = `frame-preview frame--${id}`;
        $$('.frame-chip', studio).forEach((c) => {
          c.classList.toggle('is-active', c.dataset.frame === id);
        });
      }

      $$('[data-frame]', studio).forEach((b) => {
        b.onclick = () => applyPreview(b.dataset.frame);
      });
      $$('[data-close]', studio).forEach((b) => {
        b.onclick = () => {
          studio.classList.add('hidden');
          studio.setAttribute('aria-hidden', 'true');
          studio.innerHTML = '';
        };
      });
      $('#frame-save', studio).onclick = async () => {
        const gallery = $('#frame-gal', studio).checked;
        await api(`/api/admin/media/${item.id}`, {
          method: 'PUT',
          body: { frame, gallery, pos },
        });
        item.frame = frame;
        item.gallery = gallery;
        item.pos = pos;
        toast('Рамку збережено');
        studio.classList.add('hidden');
        studio.innerHTML = '';
        paint();
      };
    }

    function filtered() {
      let list =
        filter === 'docs'
          ? docs
          : filter === 'gallery'
            ? photos.filter((m) => m.gallery)
            : filter === 'teachers'
              ? photos.filter((m) => m.teacher)
              : filter === 'nogallery'
                ? photos.filter((m) => !m.gallery)
                : photos;
      const q = query.trim().toLowerCase();
      if (q) {
        list = list.filter(
          (m) =>
            String(m.title || '').toLowerCase().includes(q) ||
            String(m.url || '').toLowerCase().includes(q) ||
            String(m.caption || '').toLowerCase().includes(q)
        );
      }
      return list;
    }

    function paint() {
      const full = filtered();
      const list = full.slice(0, shown);
      $('#media-count', root).textContent = `(${full.length})`;
      $$('[data-filter]', root).forEach((b) => {
        b.classList.toggle('active-filter', b.dataset.filter === filter);
      });
      const grid = $('#media-grid', root);
      if (!list.length) {
        grid.innerHTML = '<p class="muted">Нічого не знайдено</p>';
        const mb = $('#media-more', root); if (mb) mb.classList.add('hidden');
        return;
      }
      grid.innerHTML = list
        .map((m) => {
          const src = mediaUrl(m.url);
          const isDoc = filter === 'docs' || m.document;
          return `<article class="card media-card" data-id="${escapeHtml(m.id)}">
            <label class="media-pick" title="Обрати для дій"><input type="checkbox" data-select="${escapeHtml(m.id)}" ${selected.has(m.id) ? 'checked' : ''}></label>
            ${
              isDoc
                ? `<div class="media-thumb media-thumb--doc">PDF</div>`
                : `<a class="media-thumb" href="${escapeHtml(src)}" target="_blank" rel="noopener">
                    <img loading="lazy" decoding="async" src="${escapeHtml(src)}" alt="${escapeHtml(m.title || '')}"${m.pos ? ` style="object-position:${escapeHtml(m.pos)}"` : ""}
                      onerror="this.closest('.media-thumb').classList.add('is-broken')">
                  </a>`
            }
            <div class="media-card-body">
              <h3 title="${escapeHtml(m.title || '')}">${escapeHtml(m.title || 'Без назви')}</h3>
              <div class="meta">
                ${m.childrenOnPhoto ? '<span class="badge warn">діти</span>' : ''}
                ${m.gallery ? '<span class="badge pub">галерея</span>' : ''}
                ${m.teacher ? '<span class="badge">вчитель</span>' : ''}
                ${m.document ? '<span class="badge">PDF</span>' : ''}
                ${!isDoc && m.frame && m.frame !== 'gallery' ? `<span class="badge">${escapeHtml(m.frame)}</span>` : ''}
              </div>
            </div>
            <div class="media-card-actions">
              ${
                !isDoc
                  ? `<button class="mc-act" data-frame-studio="${escapeHtml(m.id)}" title="Рамка і точка фокусу">◱<span>Рамка</span></button>
                     <button class="mc-act" data-toggle-gal="${escapeHtml(m.id)}" title="${m.gallery ? 'Прибрати з галереї' : 'Додати в галерею'}">${m.gallery ? '◉' : '○'}<span>Галерея</span></button>`
                  : `<a class="mc-act" href="${escapeHtml(src)}" target="_blank" rel="noopener" title="Відкрити файл">↗<span>Відкрити</span></a>`
              }
              <button class="mc-act danger" data-del="${escapeHtml(m.id)}" title="Видалити (можна відновити з кошика)">🗑<span>Видалити</span></button>
            </div>
          </article>`;
        })
        .join('');

      $$('[data-frame-studio]', grid).forEach((b) => {
        b.onclick = () => {
          const item = items.find((x) => x.id === b.dataset.frameStudio);
          if (item) openFrameStudio(item);
        };
      });
      $$('[data-toggle-gal]', grid).forEach((b) => {
        b.onclick = async () => {
          const item = items.find((x) => x.id === b.dataset.toggleGal);
          await api(`/api/admin/media/${item.id}`, {
            method: 'PUT',
            body: { gallery: !item.gallery },
          });
          item.gallery = !item.gallery;
          toast('Оновлено');
          paint();
        };
      });
      $$('[data-del]', grid).forEach((b) => {
        b.onclick = async () => {
          if (!confirm('Видалити з каталогу? Запис можна відновити з кошика.')) return;
          await api(`/api/admin/media/${b.dataset.del}`, { method: 'DELETE' });
          const idx = items.findIndex((x) => x.id === b.dataset.del);
          if (idx >= 0) items.splice(idx, 1);
          toast('Видалено');
          paint();
        };
      });
      $$('[data-select]', grid).forEach((cb) => {
        cb.onchange = () => {
          if (cb.checked) selected.add(cb.dataset.select); else selected.delete(cb.dataset.select);
          syncBulk();
        };
      });
      $$('.media-card', grid).forEach((card) => {
        card.addEventListener('click', (ev) => {
          if (ev.target.closest('button, a, input, label')) return;
          const cb = $('[data-select]', card);
          if (!cb) return;
          cb.checked = !cb.checked;
          if (cb.checked) selected.add(cb.dataset.select); else selected.delete(cb.dataset.select);
          syncBulk();
        });
      });
      syncBulk();
      const moreBtn = $('#media-more', root);
      if (moreBtn) {
        const hasMore = full.length > shown;
        moreBtn.classList.toggle('hidden', !hasMore);
        moreBtn.textContent = 'Показати ще ' + Math.min(60, full.length - shown);
        moreBtn.onclick = () => { shown += 60; paint(); };
      }
    }

    $$('[data-filter]', root).forEach((b) => {
      b.onclick = () => {
        filter = b.dataset.filter;
        shown = 60;
        paint();
      };
    });
    $('#media-q', root).oninput = (e) => {
      query = e.target.value || '';
      shown = 60;
      paint();
    };

    $('#media-bulk', root).onclick = async (ev) => {
      const b = ev.target.closest('[data-bulk]');
      if (!b) return;
      const act = b.dataset.bulk;
      if (act === 'clear') { selected.clear(); paint(); return; }
      const ids = [...selected];
      if (!ids.length) return;
      if (act === 'delete') {
        if (!confirm('Видалити ' + ids.length + ' файл(ів) з каталогу? Самі файли на диску залишаться.')) return;
        for (const id of ids) {
          try { await api('/api/admin/media/' + id, { method: 'DELETE' }); const i = items.findIndex((x) => x.id === id); if (i >= 0) items.splice(i, 1); } catch (err) { toast(err.message); }
        }
        selected.clear(); toast('Видалено'); paint(); return;
      }
      const patch = act === 'gallery' ? { gallery: true } : act === 'ungallery' ? { gallery: false } : act === 'frame-gallery' ? { frame: 'gallery' } : null;
      if (!patch) return;
      let done = 0;
      for (const id of ids) {
        const it = items.find((x) => x.id === id);
        if (!it) continue;
        try { await api('/api/admin/media/' + id, { method: 'PUT', body: { ...patch } }); Object.assign(it, patch); done++; } catch (err) { toast(err.message); }
      }
      toast('Оновлено: ' + done);
      if (act === 'ungallery') selected.clear();
      paint();
    };

    /* Завантаження: панель + кілька файлів одразу */
    const panel = $('#up-panel', root);
    const openBtn = $('#up-open', root);
    if (openBtn) openBtn.onclick = () => { panel.classList.toggle('hidden'); if (!panel.classList.contains('hidden')) $('#up-file', root).click(); };

    const uploadFiles = async (files) => {
      const list = [...files].filter(Boolean);
      if (!list.length) return;
      const prog = $('#up-progress', root);
      prog.classList.remove('hidden');
      let ok = 0;
      for (const file of list) {
        prog.textContent = 'Завантаження ' + (ok + 1) + ' з ' + list.length + ': ' + file.name;
        const fd = new FormData();
        fd.append('file', file);
        fd.append('title', file.name.replace(/\.[^.]+$/, ''));
        fd.append('childrenOnPhoto', $('#up-kids', root).checked ? 'true' : 'false');
        fd.append('gallery', $('#up-gal', root).checked ? 'true' : 'false');
        try { await api('/api/admin/media/upload', { method: 'POST', body: fd }); ok++; }
        catch (err) { toast(file.name + ': ' + err.message); }
      }
      prog.textContent = 'Готово: ' + ok + ' з ' + list.length;
      toast(ok ? 'Завантажено: ' + ok : 'Нічого не завантажено');
      setTimeout(() => render(), 600);
    };

    $('#up-file', root).onchange = (ev) => uploadFiles(ev.target.files);
    const drop = $('#up-drop', root);
    if (drop) {
      drop.addEventListener('dragover', (ev) => { ev.preventDefault(); drop.classList.add('drag'); });
      drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
      drop.addEventListener('drop', (ev) => { ev.preventDefault(); drop.classList.remove('drag'); if (ev.dataTransfer.files.length) uploadFiles(ev.dataTransfer.files); });
    }
    if ($('#up-form', root)) $('#up-form', root).onsubmit = (ev) => ev.preventDefault();

    paint();
  }

  /* ——— Розділи ——— */
  function pageOpenHref(p) {
    const bare = String(p.path || "").replace(/\/+$/, "");
    if (p.slug === "nash-kalendar" || bare === "/nash-kalendar") return "/nash-kalendar/";
    if (p.cmsManaged && p.slug) return "/p/" + encodeURIComponent(p.slug) + "/";
    return "";
  }

  async function renderPages(root) {
    const { items } = await api('/api/admin/pages');
    root.innerHTML = `
      <div class="toolbar">
        <h2>Розділи</h2>
        <button class="btn" id="pg-new">+ Новий розділ</button>
      </div>
      <div id="pg-editor" class="editor panel hidden"></div>
      <table class="table"><thead><tr>
        <th>Назва</th><th>Slug / шлях</th><th>CMS</th><th></th>
      </tr></thead><tbody id="pg-body"></tbody></table>`;

    $('#pg-body', root).innerHTML = items
      .map(
        (p) => `<tr>
        <td>${escapeHtml(p.title)}</td>
        <td><code>${escapeHtml(p.slug)}</code><br><span class="muted">${escapeHtml(p.path || '')}</span></td>
        <td>${p.cmsManaged ? '<span class="badge pub">так</span>' : '<span class="badge">дзеркало</span>'}</td>
        <td>
          ${p.slug === "nash-kalendar" ? '<button class="btn secondary" data-cal-edit="1">Редаг.</button>' : `<button class="btn secondary" data-edit="${p.id}">Редаг.</button>`}
          ${p.cmsManaged ? `<button class="btn danger" data-del="${p.id}">×</button>` : ''}
          ${pageOpenHref(p) ? `<a class="btn ghost" href="${pageOpenHref(p)}" target="_blank" rel="noopener">Відкрити</a>` : ''}
        </td>
      </tr>`
      )
      .join('');

    $('#pg-new', root).onclick = () => openPg(null);
    $$('[data-edit]', root).forEach((b) => {
      b.onclick = () => openPg(items.find((x) => x.id === b.dataset.edit));
    });
    const calEdit = $('[data-cal-edit]', root);
    if (calEdit) calEdit.onclick = () => go('events');
    $$('[data-del]', root).forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Видалити розділ?')) return;
        await api(`/api/admin/pages/${b.dataset.del}`, { method: 'DELETE' });
        toast('Видалено');
        render();
      };
    });

    let sections = [];
    try { sections = (await api('/api/admin/pages/_sections')).items || []; } catch { sections = []; }
    let pdfMedia = [];
    try { pdfMedia = ((await api('/api/admin/media')).items || []).filter((m) => m.document || /\.pdf$/i.test(m.url || '')); } catch { pdfMedia = []; }

    function openPg(item) {
      let docs = (item?.documents || []).map((d) => ({ ...d }));
      const ed = $('#pg-editor', root);
      ed.classList.remove('hidden');
      const isNew = !item;
      ed.innerHTML = `
        <h3>${isNew ? 'Новий розділ' : 'Редагувати розділ'}</h3>
        <div class="row">
          <div><label>Назва</label><input id="p-title" value="${escapeHtml(item?.title || '')}"></div>
          <div><label>Slug</label><input id="p-slug" value="${escapeHtml(item?.slug || '')}" ${isNew ? '' : 'disabled'}></div>
        </div>
        <label>Банер (URL)</label><input id="p-banner" value="${escapeHtml(item?.banner || '')}">
        <label>Текст (HTML)</label><textarea id="p-body" style="min-height:200px">${escapeHtml(item?.body || '')}</textarea>
        <div class="panel" style="margin-top:.75rem">
          <h4 style="margin-top:0">Документи PDF на вкладці</h4>
          <p class="muted">PDF показуються на сторінці карточками — відвідувач відкриває або завантажує файл.</p>
          <div id="p-docs"></div>
          <div class="row" style="margin-top:.5rem">
            <div><label>Додати з медіатеки</label>
              <select id="p-doc-pick"><option value="">— оберіть PDF —</option>${pdfMedia
                .map((m) => `<option value="${escapeHtml(m.url)}">${escapeHtml(m.title || m.url)}</option>`)
                .join('')}</select></div>
            <div><label>…або завантажити новий PDF</label><input type="file" id="p-doc-file" accept="application/pdf,.pdf"></div>
          </div>
        </div>
        ${
          isNew
            ? `<label>Розділ сайту (куди додати вкладку)</label>
               <select id="p-parent"><option value="">— окремий пункт меню —</option>${sections
                 .map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.label)}</option>`)
                 .join('')}</select>
               <label class="check"><input type="checkbox" id="p-nav" checked> Додати в меню</label>
               <label>Сторона меню</label>
               <select id="p-side"><option value="left">Ліве</option><option value="right">Праве</option></select>`
            : `<label class="check"><input type="checkbox" id="p-cms" ${item?.cmsManaged && item?.slug !== 'nash-kalendar' ? 'checked' : ''} ${item?.slug === 'nash-kalendar' ? 'disabled' : ''}> Керувати через CMS (підміна контенту)</label>`
        }
        <div style="display:flex;gap:.5rem;margin-top:.75rem">
          <button class="btn" id="p-save">Зберегти</button>
          <button class="btn secondary" id="p-cancel">Скасувати</button>
        </div>`;
      function paintDocs() {
        const box = $('#p-docs', ed);
        box.innerHTML = docs.length
          ? docs
              .map(
                (d, i) => `<div style="display:flex;gap:.5rem;align-items:center;margin:.25rem 0">
              <span class="badge">PDF</span>
              <input data-doc-title="${i}" value="${escapeHtml(d.title)}" style="flex:1">
              <a class="btn ghost" href="${escapeHtml(mediaUrl(d.url))}" target="_blank">Відкрити</a>
              <button type="button" class="btn danger" data-doc-del="${i}">×</button></div>`
              )
              .join('')
          : '<p class="muted">Документів ще немає.</p>';
        $$('[data-doc-title]', box).forEach((inp) => {
          inp.oninput = () => { docs[+inp.dataset.docTitle].title = inp.value; };
        });
        $$('[data-doc-del]', box).forEach((b) => {
          b.onclick = () => { docs.splice(+b.dataset.docDel, 1); paintDocs(); };
        });
      }
      paintDocs();
      $('#p-doc-pick', ed).onchange = (e) => {
        const url = e.target.value;
        if (!url) return;
        const m = pdfMedia.find((x) => x.url === url);
        docs.push({ title: (m?.title || 'Документ').replace(/\.pdf$/i, ''), url });
        e.target.value = '';
        paintDocs();
      };
      $('#p-doc-file', ed).onchange = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        const fd = new FormData();
        fd.append('file', f);
        fd.append('title', f.name.replace(/\.pdf$/i, ''));
        try {
          const up = await api('/api/admin/media/upload', { method: 'POST', body: fd });
          docs.push({ title: up.title, url: up.url });
          pdfMedia.unshift(up);
          toast('PDF завантажено');
          paintDocs();
        } catch (err) {
          toast(err.message || 'Помилка завантаження');
        }
        e.target.value = '';
      };
      $('#p-cancel', ed).onclick = () => ed.classList.add('hidden');
      $('#p-save', ed).onclick = async () => {
        if (isNew) {
          await api('/api/admin/pages', {
            method: 'POST',
            body: {
              title: $('#p-title', ed).value.trim(),
              slug: $('#p-slug', ed).value.trim(),
              banner: $('#p-banner', ed).value.trim(),
              body: $('#p-body', ed).value,
              addToNav: $('#p-nav', ed).checked,
              parent: $('#p-parent', ed).value,
              documents: docs,
              navSide: $('#p-side', ed).value,
            },
          });
        } else {
          await api(`/api/admin/pages/${item.id}`, {
            method: 'PUT',
            body: {
              title: $('#p-title', ed).value.trim(),
              banner: $('#p-banner', ed).value.trim(),
              body: $('#p-body', ed).value,
              cmsManaged: $('#p-cms', ed)?.checked ?? true,
              documents: docs,
            },
          });
        }
        toast('Збережено');
        render();
      };
    }
  }

  /* ——— Педагоги ——— */
  async function renderStaff(root) {
    const { items } = await api('/api/admin/staff');
    root.innerHTML = `
      <div class="toolbar"><h2>Педагоги <span class="muted">(${items.length})</span></h2><div class="x-actions" style="margin:0">
        <a class="btn ghost small" href="/p/pedahohy/" target="_blank" rel="noopener">На сайті ↗</a>
        <button class="btn" id="st-new">+ Додати педагога</button></div></div>
      <p class="muted">Порядок змінюйте перетягуванням рядків (☰). Фото — з медіатеки або завантажте нове.</p>
      <input class="x-search" id="st-q" placeholder="Пошук за ім’ям або посадою…">
      <div id="st-editor" class="editor panel hidden"></div>
      <table class="table st-table"><thead><tr><th></th><th>Фото</th><th>Ім’я</th><th>Посада</th><th>Порядок</th><th></th></tr></thead>
      <tbody id="st-body">${items.map((s, i) => `<tr draggable="true" data-id="${s.id}" data-text="${escapeHtml((s.name + ' ' + s.role + ' ' + s.qualification).toLowerCase())}">
        <td class="st-handle">☰</td>
        <td>${s.photo ? `<a href="${escapeHtml(mediaUrl(s.photo))}" target="_blank" rel="noopener"><img src="${escapeHtml(mediaUrl(s.photo))}" alt="" class="st-photo"></a>` : '<span class="st-nophoto">без фото</span>'}</td>
        <td><b>${escapeHtml(s.name)}</b>${s.visible === false ? ' <span class="badge draft">приховано</span>' : ''}</td>
        <td>${escapeHtml(s.role)}<br><small class="muted">${escapeHtml(s.qualification || '')}</small></td>
        <td>${s.order || 0}</td>
        <td class="st-actions"><button class="btn secondary small" data-edit="${s.id}">Редагувати</button> <button class="btn danger small" data-del="${s.id}" title="Можна відновити з кошика">×</button></td></tr>`).join('')}</tbody></table>`;
    const open = (s) => {
      const ed = $('#st-editor', root); ed.classList.remove('hidden');
      ed.innerHTML = `<h3>${s ? 'Редагувати' : 'Новий педагог'}</h3>
        <div class="row"><div><label>Ім’я та прізвище</label><input id="s-name" value="${escapeHtml(s?.name || '')}"></div>
        <div><label>Посада / роль</label><input id="s-role" value="${escapeHtml(s?.role || '')}"></div></div>
        <label>Кваліфікація</label><input id="s-qual" value="${escapeHtml(s?.qualification || '')}">
        <div class="row"><div><label>Фото (URL)</label><input id="s-photo" value="${escapeHtml(s?.photo || '')}"></div>
        <div><label>…або завантажити фото</label><input type="file" id="s-file" accept="image/*"></div></div>
        <div id="s-fp"></div>
        <div class="row"><div><label>Порядок</label><input id="s-order" type="number" value="${s?.order || 0}"></div>
        <div><label class="check"><input type="checkbox" id="s-vis" ${s?.visible === false ? '' : 'checked'}> Показувати на сайті</label></div></div>
        <div style="display:flex;gap:.5rem;margin-top:.75rem"><button class="btn" id="s-save">Зберегти</button><button class="btn secondary" id="s-cancel">Скасувати</button></div>`;
      let photoPos = s?.photoPos || "50% 50%";
      const paintStaffFocus = () => mountFocus($("#s-fp", ed), $("#s-photo", ed).value.trim(), photoPos, (v) => { photoPos = v; });
      paintStaffFocus();
      $("#s-photo", ed).addEventListener("input", paintStaffFocus);
      $('#s-cancel', ed).onclick = () => ed.classList.add('hidden');
      $('#s-file', ed).onchange = async (e) => {
        const f = e.target.files[0]; if (!f) return;
        const fd = new FormData(); fd.append('file', f); fd.append('title', f.name);
        try { const up = await api('/api/admin/media/upload', { method: 'POST', body: fd }); $('#s-photo', ed).value = up.url; toast('Фото завантажено'); paintStaffFocus(); }
        catch (err) { toast(err.message || 'Помилка'); }
      };
      $('#s-save', ed).onclick = async () => {
        const body = { name: $('#s-name', ed).value.trim(), role: $('#s-role', ed).value.trim(), qualification: $('#s-qual', ed).value.trim(),
          photo: $('#s-photo', ed).value.trim(), photoPos, order: Number($('#s-order', ed).value) || 0, visible: $('#s-vis', ed).checked };
        await api(s ? `/api/admin/staff/${s.id}` : '/api/admin/staff', { method: s ? 'PUT' : 'POST', body });
        if (window.StupeniDirty) window.StupeniDirty.clear();
        toast('Збережено'); render();
      };
    };
    $('#st-new', root).onclick = () => open(null);
    /* Живий пошук у списку педагогів */
    const stQ = $('#st-q', root);
    if (stQ) {
      stQ.oninput = () => {
        const q = stQ.value.trim().toLowerCase();
        $$('#st-body tr', root).forEach((tr) => {
          tr.style.display = !q || (tr.dataset.text || '').includes(q) ? '' : 'none';
        });
      };
    }

    /* Перетягування для зміни порядку */
    const body = $('#st-body', root);
    if (body) {
      let drag = null;
      body.addEventListener('dragstart', (ev) => { drag = ev.target.closest('tr'); if (drag) drag.classList.add('dragging'); });
      body.addEventListener('dragend', () => { if (drag) drag.classList.remove('dragging'); drag = null; });
      body.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        if (!drag) return;
        const over = ev.target.closest('tr');
        if (!over || over === drag) return;
        const r = over.getBoundingClientRect();
        body.insertBefore(drag, ev.clientY > r.top + r.height / 2 ? over.nextSibling : over);
      });
      body.addEventListener('drop', async () => {
        const order = $('#st-body tr', root).map((tr) => tr.dataset.id);
        try {
          for (let i = 0; i < order.length; i++) {
            const it = items.find((x) => x.id === order[i]);
            const num = (i + 1) * 10;
            if (!it || it.order === num) continue;
            await api('/api/admin/staff/' + it.id, { method: 'PUT', body: { ...it, order: num } });
          }
          toast('Порядок збережено');
          render();
        } catch (e) { toast(e.message); }
      });
    }

    const fSt = window.StupeniAdmin.takeFocus('staff');
    if (fSt && fSt.id) { const hit = items.find((x) => x.id === fSt.id); if (hit) setTimeout(() => open(hit), 0); }
    $$('[data-edit]', root).forEach((b) => { b.onclick = () => open(items.find((x) => x.id === b.dataset.edit)); });
    $$('[data-del]', root).forEach((b) => { b.onclick = async () => { if (!confirm('Видалити?')) return; await api(`/api/admin/staff/${b.dataset.del}`, { method: 'DELETE' }); render(); }; });
  }

  /* ——— Заявки та звернення ——— */
  async function renderInbox(root, kind) {
    const { items } = await api(`/api/admin/${kind}`);
    const title = kind === 'contact' ? 'Звернення з форми «Напишіть нам»' : 'Заявки на вступ';
    const cols = kind === 'contact'
      ? [['your-name', 'Ім’я'], ['your-tel', 'Телефон'], ['your-email', 'E-mail'], ['your-message', 'Повідомлення']]
      : [['childName', 'Дитина'], ['childBirthDate', 'Дата народж.'], ['grade', 'Клас'], ['parentName', 'Батьки'], ['phone', 'Телефон'], ['email', 'E-mail'], ['message', 'Коментар']];
    root.innerHTML = `<div class="toolbar"><h2>${title}</h2>${kind === 'applications' ? '<button class="btn secondary" id="reset-tuition" type="button">Сховати текст вартості</button>' : ''}</div>
      <p class="muted">Всього: ${items.length}. Дані зберігаються на сервері й не доступні публічно.</p>
      <table class="table"><thead><tr><th>Дата</th>${cols.map((c) => `<th>${c[1]}</th>`).join('')}<th>Статус</th><th></th></tr></thead>
      <tbody>${items.map((m) => `<tr>
        <td>${escapeHtml(new Date(m.createdAt).toLocaleString('uk-UA'))}</td>
        ${cols.map((c) => `<td>${escapeHtml(m[c[0]] || '')}</td>`).join('')}
        <td><select data-status="${m.id}">${['new', 'in-progress', 'done'].map((s) => `<option value="${s}" ${m.status === s ? 'selected' : ''}>${{ new: 'Нова', 'in-progress': 'В роботі', done: 'Оброблено' }[s]}</option>`).join('')}</select></td>
        <td><button class="btn danger" data-del="${m.id}">×</button></td></tr>`).join('') || `<tr><td colspan="${cols.length + 3}" class="muted">Поки порожньо</td></tr>`}</tbody></table>`;
    const resetTuition = $('#reset-tuition', root);
    if (resetTuition) resetTuition.onclick = async () => {
      try {
        await api('/api/admin/applications/reset-access', { method: 'POST', body: {} });
        toast('Текст вартості схований. Форма на сторінці «Вступ» знову без нього.');
      } catch (err) { toast(err.message); }
    };
    $$('[data-status]', root).forEach((s) => { s.onchange = async () => { await api(`/api/admin/${kind}/${s.dataset.status}`, { method: 'PUT', body: { status: s.value } }); toast('Збережено'); }; });
    $$('[data-del]', root).forEach((b) => { b.onclick = async () => { if (!confirm('Видалити запис?')) return; await api(`/api/admin/${kind}/${b.dataset.del}`, { method: 'DELETE' }); render(); }; });
  }

  /* ——— Навігація (візуальний редактор) ——— */
  async function renderNav(root) {
    const data = await api('/api/admin/nav');
    let model = { left: JSON.parse(JSON.stringify(data.left || [])), right: JSON.parse(JSON.stringify(data.right || [])) };
    const SIDES = [['left', 'Ліве меню'], ['right', 'Праве меню (іконки)']];

    root.innerHTML =
      '<div class="toolbar"><h2>Навігація</h2><div class="x-actions" style="margin:0">' +
        '<a class="btn ghost small" href="/" target="_blank" rel="noopener">На сайті ↗</a>' +
        '<button class="btn" id="nav-save">Зберегти меню</button>' +
      '</div></div>' +
      '<p class="muted">Перетягніть пункти, щоб змінити порядок. Зніміть галочку «Видно», щоб приховати пункт зі сайту. Дочірні пункти підменю розгортаються стрілкою.</p>' +
      '<div id="nav-editor" class="nav-editor"></div>';

    const fmtRow = (side, i, item, depth) => {
      const kids = item.children || [];
      const hasKids = kids.length > 0;
      return '<div class="nav-row' + (depth ? ' depth' : '') + '" draggable="true" data-side="' + side + '" data-i="' + i + '">' +
        '<span class="x-handle nav-drag" title="Перетягнути">☰</span>' +
        '<button type="button" class="nav-caret' + (hasKids ? '' : ' empty') + '" data-toggle="' + side + ':' + i + '" title="Дочірні пункти">' + (hasKids ? '▾' : '·') + '</button>' +
        '<input class="nav-label-i" value="' + escapeHtml(item.label || '') + '" placeholder="Назва пункту" />' +
        '<input class="nav-href-i" value="' + escapeHtml(item.href || '') + '" placeholder="/адреса або https://" />' +
        '<label class="check nav-vis"><input type="checkbox" class="nav-vis-i" ' + (item.visible !== false ? 'checked' : '') + '> видно</label>' +
        '<button type="button" class="btn ghost small nav-del" title="Прибрати">×</button>' +
        '<button type="button" class="btn secondary small nav-edit" title="Редагувати дочірні">Дочірні' + (hasKids ? ' (' + kids.length + ')' : '') + '</button>' +
      '</div>';
    };

    const draw = (open = {}) => {
      const box = $('#nav-editor', root);
      box.innerHTML = SIDES.map(([side, label]) =>
        '<div class="nav-side"><div class="nav-side-head"><h3>' + escapeHtml(label) + '</h3>' +
          '<button class="btn secondary small" data-add="' + side + '">+ пункт</button></div>' +
          '<div class="nav-list" data-list="' + side + '">' +
            (model[side] || []).map((it, i) => fmtRow(side, i, it, false)).join('') +
          '</div></div>'
      ).join('');

      // reorder (DnD)
      $$('.nav-list', box).forEach((list) => {
        const side = list.dataset.list;
        list.addEventListener('dragstart', (ev) => { const r = ev.target.closest('.nav-row'); if (r) r.classList.add('dragging'); });
        list.addEventListener('dragend', (ev) => { const r = ev.target.closest('.nav-row'); if (r) r.classList.remove('dragging'); });
        list.addEventListener('dragover', (ev) => {
          ev.preventDefault();
          const dragging = $('.nav-row.dragging', list);
          if (!dragging) return;
          const over = ev.target.closest('.nav-row');
          if (!over || over === dragging) return;
          const kids = $$('.nav-row', list);
          const from = kids.indexOf(dragging), to = kids.indexOf(over);
          if (from < 0 || to < 0) return;
          const arr = model[side];
          const [moved] = arr.splice(from, 1);
          arr.splice(to, 0, moved);
          draw();
        });
      });

      // edit label/href/visible
      $$('.nav-row', box).forEach((row) => {
        const side = row.dataset.side, i = Number(row.dataset.i);
        const sync = () => {
          const item = model[side][i];
          item.label = $('.nav-label-i', row).value;
          item.href = $('.nav-href-i', row).value;
          item.visible = $('.nav-vis-i', row).checked;
        };
        ['.nav-label-i', '.nav-href-i'].forEach((sel) => { $(sel, row).addEventListener('input', sync); });
        $('.nav-vis-i', row).addEventListener('change', sync);
        $('.nav-del', row).onclick = () => { if (!confirm('Прибрати пункт «' + (model[side][i].label || '') + '»?')) return; model[side].splice(i, 1); draw(); };
        $('.nav-edit', row).onclick = () => editChildren(side, i);
      });

      $$('[data-add]', box).forEach((b) => {
        b.onclick = () => { model[b.dataset.add].push({ id: 'nav-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), label: '', href: '#', visible: true, children: [] }); draw(); };
      });
    };

    function editChildren(side, i) {
      const parent = model[side][i];
      parent.children = parent.children || [];
      const ov = document.createElement('div');
      ov.className = 'x-modal';
      ov.innerHTML = '<div class="x-modal-box">' +
        '<div class="toolbar"><h3>Пункти підменю «' + escapeHtml(parent.label || '') + '»</h3><button class="btn secondary" data-x type="button">Готово</button></div>' +
        '<div class="nav-child-list"></div>' +
        '<button class="btn secondary small" data-addchild type="button">+ додати пункт</button></div>';
      document.body.appendChild(ov);
      const box = $('.nav-child-list', ov);
      const paint = () => {
        box.innerHTML = parent.children.map((c, ci) =>
          '<div class="nav-row depth" data-ci="' + ci + '">' +
            '<button type="button" class="btn ghost small" data-up title="Вище">↑</button>' +
            '<button type="button" class="btn ghost small" data-down title="Нижче">↓</button>' +
            '<input class="nav-label-i" value="' + escapeHtml(c.label || '') + '" placeholder="Назва">' +
            '<input class="nav-href-i" value="' + escapeHtml(c.href || '') + '" placeholder="/адреса">' +
            '<label class="check nav-vis"><input type="checkbox" class="nav-vis-i"' + (c.visible !== false ? ' checked' : '') + '> видно</label>' +
            '<button type="button" class="btn danger small" data-del>×</button>' +
          '</div>'
        ).join('') || '<p class="muted">Ще немає дочірніх пунктів</p>';
        $$('.nav-row', box).forEach((row) => {
          const ci = Number(row.dataset.ci);
          const sync = () => { parent.children[ci].label = $('.nav-label-i', row).value; parent.children[ci].href = $('.nav-href-i', row).value; parent.children[ci].visible = $('.nav-vis-i', row).checked; };
          $('.nav-label-i', row).addEventListener('input', sync);
          $('.nav-href-i', row).addEventListener('input', sync);
          $('.nav-vis-i', row).addEventListener('change', sync);
          $('[data-up]', row).onclick = () => { if (ci > 0) { const t = parent.children[ci - 1]; parent.children[ci - 1] = parent.children[ci]; parent.children[ci] = t; paint(); } };
          $('[data-down]', row).onclick = () => { if (ci < parent.children.length - 1) { const t = parent.children[ci + 1]; parent.children[ci + 1] = parent.children[ci]; parent.children[ci] = t; paint(); } };
          $('[data-del]', row).onclick = () => { parent.children.splice(ci, 1); paint(); };
        });
      };
      paint();
      $('[data-addchild]', ov).onclick = () => { parent.children.push({ id: 'nav-' + Date.now(), label: '', href: '#', visible: true }); paint(); };
      $('[data-x]', ov).onclick = () => { ov.remove(); draw(); };
    }

    draw();
    $('#nav-save', root).onclick = async () => {
      try {
        await api('/api/admin/nav', { method: 'PUT', body: model });
        toast('Меню збережено');
        window.StupeniAdmin.refreshCounts();
      } catch (e) { toast(e.message); }
    };
  }

  /* ——— Налаштування ——— */
  async function renderSettings(root) {
    const s = await api('/api/admin/settings');
    const paper = s.paperColor || '#f1bd98';
    const frame = s.frameColor || '#f1bd98';
    const presets = [
      ['#f1bd98', 'Теплий персиковий'],
      ['#e8c4b8', 'Пильно-рожевий'],
      ['#e6d3b3', "М'який беж"],
      ['#e4d48a', 'Приглушений жовтий'],
      ['#c5d5e4', 'Світло-блакитний'],
      ['#c9d4c0', 'Шавлія'],
      ['#d4cbe0', 'Лаванда'],
      ['#e0d2a5', 'Пісочний'],
    ];
    const swatches = (name) => presets.map(([hex, label]) => `<button type="button" class="st-swatch" data-for="${name}" data-hex="${hex}" title="${escapeHtml(label)}" style="background:${hex}"></button>`).join('');
    const field = (name, title, value) => `
      <div class="st-color" data-field="${name}">
        <label>${title}</label>
        <div class="st-swatches">${swatches(name)}</div>
        <div class="st-color-row">
          <input type="color" id="${name}-pick" value="${escapeHtml(value)}" aria-label="${title}">
          <input id="${name}-hex" value="${escapeHtml(value)}" maxlength="7" spellcheck="false">
          <span class="st-preview" id="${name}-prev" style="background:${escapeHtml(value)}"></span>
        </div>
        <label class="st-slider">Відтінок <input type="range" id="${name}-h" min="0" max="360" value="20"></label>
        <label class="st-slider">Насиченість <input type="range" id="${name}-sat" min="8" max="70" value="40"></label>
        <label class="st-slider">Яскравість <input type="range" id="${name}-l" min="60" max="92" value="80"></label>
      </div>`;
    const cycle = s.colorCycle || { enabled: true, intervalSec: 60, colors: presets.map((row) => row[0]) };
    const cycleOn = new Set((cycle.colors || []).map((h) => String(h).toLowerCase()));
    const cyclePicks = presets.map(([hex, label]) => '<label class="st-cycle-pick"><input type="checkbox" data-cycle-color value="' + hex + '"' + (cycleOn.has(hex) ? ' checked' : '') + '> <i style="background:' + hex + '"></i> ' + escapeHtml(label) + '</label>').join('');
    const cycleHtml = '<div class="st-cycle"><label><input type="checkbox" id="s-cycle"' + (cycle.enabled !== false ? ' checked' : '') + '> Автозміна кольору підкладки і рамок статей</label><p class="muted">Колір підкладки статей і рамок фотографій до них змінюється на всіх сторінках. Слайд-шоу лишаються як є.</p><label>Інтервал, секунди <input id="s-cycle-sec" type="number" min="15" max="600" step="15" value="' + (Number(cycle.intervalSec) || 60) + '"></label><div class="st-cycle-picks">' + cyclePicks + '</div></div>';
    root.innerHTML = `
      <h2>Налаштування сайту</h2>
      <div class="panel editor">
        <label>Назва сайту</label><input id="s-title" value="${escapeHtml(s.siteTitle || '')}">
        <label>Телефон</label><input id="s-phone" value="${escapeHtml(s.phone || '')}">
        <label>Адреса</label><input id="s-address" value="${escapeHtml(s.address || '')}">
        <p class="muted">Колір підкладки і рамок можна змінювати будь-коли. Готові кнопки — м’які вальдорфські відтінки. Піпетка бере будь-який колір, повзунки підкручують його. На сайті видно після збереження й оновлення сторінки.</p>
        ${field('paper', 'Підкладка', paper)}
        ${field('frame', 'Рамки фото', frame)}
        ${cycleHtml}
        <button class="btn" id="s-save">Зберегти</button>
      </div>`;
    const hexToHsl = (hex) => {
      const n = hex.replace('#', '');
      const r = parseInt(n.slice(0, 2), 16) / 255;
      const g = parseInt(n.slice(2, 4), 16) / 255;
      const b = parseInt(n.slice(4, 6), 16) / 255;
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const l = (max + min) / 2;
      if (max === min) return { h: 0, s: 0, l: l * 100 };
      const d = max - min;
      const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      let h = 0;
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      return { h: h * 60, s: sat * 100, l: l * 100 };
    };
    const hslToHex = (h, sat, l) => {
      sat /= 100; l /= 100;
      const k = (n) => (n + h / 30) % 12;
      const a = sat * Math.min(l, 1 - l);
      const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
      const c = (x) => Math.round(x * 255).toString(16).padStart(2, '0');
      return '#' + c(f(0)) + c(f(8)) + c(f(4));
    };
    const bind = (name, initial) => {
      const pick = $('#' + name + '-pick', root);
      const hex = $('#' + name + '-hex', root);
      const prev = $('#' + name + '-prev', root);
      const h = $('#' + name + '-h', root);
      const sat = $('#' + name + '-sat', root);
      const l = $('#' + name + '-l', root);
      const mark = (value) => {
        $$('.st-swatch[data-for="' + name + '"]', root).forEach((b) => b.classList.toggle('is-on', b.dataset.hex === value));
      };
      const paint = (value, fromSlider) => {
        const v = /^#[0-9a-fA-F]{6}$/.test(value) ? value.toLowerCase() : initial;
        pick.value = v;
        hex.value = v;
        prev.style.background = v;
        mark(v);
        if (!fromSlider) {
          const hsl = hexToHsl(v);
          h.value = String(Math.round(hsl.h));
          sat.value = String(Math.max(8, Math.min(70, Math.round(hsl.s))));
          l.value = String(Math.max(60, Math.min(92, Math.round(hsl.l))));
        }
        return v;
      };
      paint(initial);
      pick.oninput = () => paint(pick.value);
      hex.onchange = () => paint(hex.value);
      const fromSliders = () => paint(hslToHex(+h.value, +sat.value, +l.value), true);
      h.oninput = fromSliders;
      sat.oninput = fromSliders;
      l.oninput = fromSliders;
      return () => hex.value;
    };
    const paperValue = bind('paper', paper);
    const frameValue = bind('frame', frame);
    root.addEventListener('click', (ev) => {
      const b = ev.target.closest('.st-swatch');
      if (!b) return;
      const hex = $('#' + b.dataset.for + '-hex', root);
      hex.value = b.dataset.hex;
      hex.dispatchEvent(new Event('change'));
    });
    $('#s-save', root).onclick = async () => {
      const chosen = Array.from(root.querySelectorAll('[data-cycle-color]')).filter((b) => b.checked);
      if ($('#s-cycle', root).checked && chosen.length < 2) { toast('Оберіть щонайменше два кольори'); return; }
      await api('/api/admin/settings', {
        method: 'PUT',
        body: {
          siteTitle: $('#s-title', root).value,
          phone: $('#s-phone', root).value,
          address: $('#s-address', root).value,
          paperColor: paperValue(),
          frameColor: frameValue(),
          colorCycle: { enabled: $('#s-cycle', root).checked, intervalSec: Number($('#s-cycle-sec', root).value), colors: Array.from(root.querySelectorAll('[data-cycle-color]')).filter((b) => b.checked).map((b) => b.value) },
        },
      });
      toast('Збережено. Оновіть сторінку сайту, щоб побачити колір.');
    };
  }


  function renderLearn(root) {
    root.innerHTML = `
      <h2>Навчання</h2>
      <p class="muted">Короткі уроки для тих, хто веде сайт. Розгорніть потрібний блок. Зміни на сайті з’являються після кнопки «Зберегти» й оновлення сторінки сайту.</p>
      <div class="st-learn">
        <details>
          <summary>З чого почати</summary>
          <p>Увійдіть на <b>/admin/</b> своїм логіном. Ліворуч — розділи. На «Головній» видно, скільки новин, подій, документів і нових звернень.</p>
          <ul>
            <li>Якщо зміни не збережено, адмінка попередить перед виходом з вкладки.</li>
            <li>Перед видаленням завжди є підтвердження.</li>
            <li>«Переглянути на сайті» відкриває сторінку в новій вкладці.</li>
          </ul>
        </details>
        <details open>
          <summary>Колір підкладки</summary>
          <p>Підкладка — це м’який фон статей і блоків із фотографіями до статей. Вона змінюється на головній і на внутрішніх сторінках. Слайд-шоу «Наша школа», «Ритм року» і вчителі цей колір не змінюють.</p>
          <p><b>Один колір.</b> Відкрийте «Налаштування».</p>
          <ol>
            <li>У блоці «Підкладка» оберіть готовий відтінок, візьміть колір піпеткою або підкрутіть повзунки: відтінок, насиченість, яскравість.</li>
            <li>«Рамки фото» — окремий колір рваних рамок у фотографій до статей. Його можна зробити таким самим, як підкладка, або іншим.</li>
            <li>Натисніть «Зберегти» й оновіть сторінку сайту.</li>
          </ol>
          <p><b>Автозміна.</b> Поставте прапорець «Автозміна кольору підкладки і рамок статей».</p>
          <ul>
            <li>Інтервал — від 15 до 600 секунд, крок 15. Наприклад, 60 — раз на хвилину.</li>
            <li>Позначте щонайменше два кольори. Саме вони йдуть по колу, плавно.</li>
            <li>Колір змінюється скрізь, де підкладка є фоном статті, і на рамках фотографій до цих статей.</li>
            <li>Якщо зняти прапорець і зберегти, сайт знову показує кольори, обрані вручну.</li>
          </ul>
          <p><button type="button" class="btn" id="learn-settings">Відкрити налаштування</button></p>
        </details>
        <details>
          <summary>Банер у шапці сторінки</summary>
          <ol>
            <li>Відкрийте «Банери сторінок» і оберіть сторінку. Першою стоїть головна.</li>
            <li>Перетягніть фото або візьміть його з медіатеки.</li>
            <li>Клацніть точку, яка має лишатися в кадрі, наприклад обличчя.</li>
            <li>Подивіться перегляд для широкого екрана й для телефона, потім «Зберегти».</li>
          </ol>
        </details>
        <details>
          <summary>Текст і фото на сторінках</summary>
          <p>«Редактор сторінок» змінює заголовки, абзаци й фото на звичайних сторінках: історія, структура школи, рівні навчання, головна.</p>
          <ul>
            <li>Текст: відредагуйте поле й натисніть «Зберегти». Дозволені теги <b>strong</b>, <b>em</b>, посилання і перенос рядка.</li>
            <li>Фото: «Замінити фото», точка фокусу, за потреби опис, потім «Зберегти».</li>
            <li>«Повернути як було» скасовує правку. Самі файли сайту при цьому не переписуються.</li>
          </ul>
        </details>
        <details>
          <summary>Документи, книги, медіа</summary>
          <ul>
            <li><b>Документи.</b> «+ Додати»: назва, розділ, примітка, PDF або фото. Порядок — перетягуванням. Прапорець ховає документ без видалення.</li>
            <li><b>Книги.</b> Назва, автор, опис, обкладинка, кнопки «Читати» і «Замовити». Позначка «Є в наявності на прохідній» з’являється на сайті, коли прапорець увімкнено.</li>
            <li><b>Медіатека.</b> Можна перетягнути одразу кілька фото чи PDF. Фото зменшуються до 2000 px. Є пошук за назвою.</li>
          </ul>
        </details>
        <details>
          <summary>Календар і «Ритм року»</summary>
          <ul>
            <li>У «Календарі» вкажіть дати, тип події, класи й відповідальних.</li>
            <li>Прапорець «Показувати в слайдшоу "Ритм року"» виводить подію на головну. Зручніше збирати слайди у вкладці «Ритм року»: там видно порядок, фото й кнопку прибрати слайд з головної, не видаляючи подію з календаря.</li>
          </ul>
        </details>
      </div>`;
    const btn = $('#learn-settings', root);
    if (btn) btn.onclick = () => go('settings');
  }

  async function renderTrash(root) {
    const { items } = await api('/api/admin/overview/trash');
    const rel = (iso) => {
      if (!iso) return '';
      const d = new Date(iso);
      const min = Math.round((Date.now() - d.getTime()) / 60000);
      if (min < 1) return 'щойно';
      if (min < 60) return min + ' хв тому';
      const h = Math.round(min / 60);
      if (h < 24) return h + ' год тому';
      return d.toLocaleString('uk-UA');
    };
    root.innerHTML =
      '<div class="toolbar"><h2>Кошик</h2><button class="btn ghost small" id="trash-refresh" type="button">Оновити</button></div>' +
      '<p class="muted">Видалені записи зберігаються тут до 200 останніх — їх можна відновити. Файли на диску не видаляються.</p>' +
      '<div class="x-trash-list">' +
        (items.length
          ? items.map((t) =>
              '<div class="x-trash-row" data-id="' + escapeHtml(t.id) + '">' +
                '<span class="x-trash-kind">' + escapeHtml(t.kind || 'Запис') + '</span>' +
                '<span class="x-trash-title">' + escapeHtml((t.item && (t.item.title || t.item.name || t.item.url)) || '—') + '</span>' +
                '<span class="x-trash-time">' + escapeHtml(rel(t.deletedAt)) + '</span>' +
                '<button class="btn small" data-restore type="button">Відновити</button>' +
                '<button class="btn danger small" data-purge type="button" title="Прибрати з кошика назавжди">×</button>' +
              '</div>'
            ).join('')
          : '<p class="muted">Кошик порожній.</p>') +
      '</div>';
    $$('[data-restore]', root).forEach((b) => {
      b.onclick = async () => {
        const row = b.closest('.x-trash-row');
        try {
          const r = await api('/api/admin/overview/trash/restore', { method: 'POST', body: { id: row.dataset.id } });
          toast('Відновлено у ' + r.collection);
          renderTrash(root);
          window.StupeniAdmin.refreshCounts();
        } catch (e) { toast(e.message); }
      };
    });
    $$('[data-purge]', root).forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Прибрати запис із кошика назавжди?')) return;
        const row = b.closest('.x-trash-row');
        try { await api('/api/admin/overview/trash/' + encodeURIComponent(row.dataset.id), { method: 'DELETE' }); toast('Прибрано'); renderTrash(root); }
        catch (e) { toast(e.message); }
      };
    });
    const rf = $('#trash-refresh', root);
    if (rf) rf.onclick = () => renderTrash(root);
  }

  /* ——— Пароль ——— */
  function renderAccount(root) {
    root.innerHTML = `
      <h2>Зміна пароля</h2>
      <div class="panel editor" style="max-width:420px">
        <label>Поточний пароль</label><input type="password" id="pw-cur">
        <label>Новий пароль</label><input type="password" id="pw-new">
        <button class="btn" id="pw-save">Оновити пароль</button>
      </div>`;
    $('#pw-save', root).onclick = async () => {
      await api('/api/admin/me/password', {
        method: 'POST',
        body: {
          currentPassword: $('#pw-cur', root).value,
          newPassword: $('#pw-new', root).value,
        },
      });
      toast('Пароль змінено');
      $('#pw-cur', root).value = '';
      $('#pw-new', root).value = '';
    };
  }

  /* ——— Користувачі (супер-адмін) ——— */
  async function renderUsers(root) {
    const { items } = await api('/api/admin/users');
    const roles = await api('/api/admin/users/roles');
    root.innerHTML = `
      <div class="toolbar">
        <h2>Користувачі</h2>
        <span class="muted">Лише супер-адмін керує доступами</span>
      </div>
      <div class="panel editor">
        <h3>Новий користувач</h3>
        <div class="row">
          <div><label>Логін</label><input id="u-name"></div>
          <div><label>Імʼя</label><input id="u-display"></div>
        </div>
        <div class="row">
          <div><label>Пароль</label><input id="u-pass" type="password"></div>
          <div><label>Роль</label>
            <select id="u-role">
              ${roles.roles.map((r) => `<option value="${r.id}">${escapeHtml(r.label)}</option>`).join('')}
            </select>
          </div>
        </div>
        <button class="btn" id="u-create">Створити</button>
      </div>
      <table class="table"><thead><tr>
        <th>Логін</th><th>Роль</th><th>Статус</th><th></th>
      </tr></thead><tbody id="u-body"></tbody></table>
      <div class="panel editor" style="margin-top:1rem">
        <h3>Рівні доступу</h3>
        <ul class="muted">
          <li><strong>Супер-адмін</strong> — повний доступ + користувачі (один)</li>
          <li><strong>Адмін</strong> — контент, меню, налаштування сайту</li>
          <li><strong>Редактор</strong> — новини, календар, медіа, розділи</li>
          <li><strong>Автор</strong> — новини та медіа</li>
        </ul>
      </div>`;

    $('#u-body', root).innerHTML = items
      .map(
        (u) => `<tr>
        <td>${escapeHtml(u.displayName || u.username)}<br><span class="muted">${escapeHtml(u.username)}</span></td>
        <td>${escapeHtml(roleLabel(u.role))}</td>
        <td>${u.active === false ? '<span class="badge draft">вимкнено</span>' : '<span class="badge pub">активний</span>'}</td>
        <td>
          ${
            u.role === 'superadmin'
              ? '—'
              : `<button class="btn secondary" data-role="${u.id}">Роль</button>
                 <button class="btn danger" data-del="${u.id}">Видалити</button>`
          }
        </td>
      </tr>`
      )
      .join('');

    $('#u-create', root).onclick = async () => {
      await api('/api/admin/users', {
        method: 'POST',
        body: {
          username: $('#u-name', root).value,
          displayName: $('#u-display', root).value,
          password: $('#u-pass', root).value,
          role: $('#u-role', root).value,
        },
      });
      toast('Користувача створено');
      render();
    };

    $$('[data-role]', root).forEach((b) => {
      b.onclick = async () => {
        const role = prompt('Нова роль: admin | editor | author');
        if (!role) return;
        await api(`/api/admin/users/${b.dataset.role}`, { method: 'PUT', body: { role } });
        toast('Роль оновлено');
        render();
      };
    });
    $$('[data-del]', root).forEach((b) => {
      b.onclick = async () => {
        if (!confirm('Видалити користувача?')) return;
        await api(`/api/admin/users/${b.dataset.del}`, { method: 'DELETE' });
        toast('Видалено');
        render();
      };
    });
  }

  /* ——— Boot ——— */
  $('#login-form').onsubmit = async (ev) => {
    ev.preventDefault();
    const err = $('#login-error');
    err.hidden = true;
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        body: {
          username: $('#username').value.trim(),
          password: $('#password').value,
        },
      });
      setSession(data.token, data.user);
      showApp();
    } catch (e) {
      err.textContent = e.message;
      err.hidden = false;
    }
  };

  $('#logout-btn').onclick = () => logout(true);

  /* ——— Глобальний пошук по контенту (Ctrl+K) ——— */
  const KIND_ICON = { page: '▢', news: '✎', staff: '☺', media: '▩', book: '▥', document: '▤', material: '◉', club: '✦', event: '▤', school: '◍' };
  const KIND_LABEL = { page: 'Сторінка', news: 'Новина', staff: 'Педагог', media: 'Медіа', book: 'Книга', document: 'Документ', material: 'Матеріал', club: 'Гурток', event: 'Подія', school: 'Школа' };

  function initSearch() {
    const input = $('#global-search');
    const box = $('#search-results');
    if (!input || !box) return;
    let timer = null;
    let seq = 0;

    const close = () => { box.classList.add('hidden'); box.innerHTML = ''; };
    const open = () => box.classList.remove('hidden');

    const draw = (items, q) => {
      if (!items.length) {
        box.innerHTML = '<div class="sr-empty">Нічого не знайдено за «' + escapeHtml(q) + '»</div>';
        open();
        return;
      }
      box.innerHTML = items
        .map((it) =>
          '<button type="button" class="sr-item" data-tab="' + it.tab + '"' + (it.id ? ' data-id="' + escapeHtml(it.id) + '"' : '') + (it.path ? ' data-path="' + escapeHtml(it.path) + '"' : '') + '>' +
            '<span class="sr-ico">' + (KIND_ICON[it.kind] || '•') + '</span>' +
            '<span class="sr-body"><b>' + escapeHtml(it.title || '') + '</b><small>' + escapeHtml(KIND_LABEL[it.kind] || it.kind) + (it.subtitle && it.subtitle !== it.title ? ' · ' + escapeHtml(it.subtitle) : '') + '</small></span>' +
          '</button>'
        )
        .join('');
      open();
    };

    const run = async () => {
      const q = input.value.trim();
      if (q.length < 2) { close(); return; }
      const my = ++seq;
      try {
        const { items } = await api('/api/admin/overview/search?q=' + encodeURIComponent(q));
        if (my !== seq) return;
        draw(items || [], q);
      } catch (err) {
        if (my === seq) { box.innerHTML = '<div class="sr-empty">Помилка пошуку</div>'; open(); }
      }
    };

    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 220); });
    input.addEventListener('focus', () => { if (input.value.trim().length >= 2) run(); });
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { input.value = ''; close(); input.blur(); }
      if (ev.key === 'Enter') { const first = $('.sr-item', box); if (first) first.click(); }
    });
    box.onclick = (ev) => {
      const b = ev.target.closest('.sr-item');
      if (!b) return;
      const focus = b.dataset.path ? { path: b.dataset.path } : (b.dataset.id ? { id: b.dataset.id } : null);
      input.value = '';
      close();
      go(b.dataset.tab, focus);
    };
    document.addEventListener('click', (ev) => {
      if (!ev.target.closest('.side-search')) close();
    });
    document.addEventListener('keydown', (ev) => {
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        input.focus();
        input.select();
      }
    });
  }

  /* ——— Хлібні крихти та посилання «На сайті» ——— */
  const TAB_PATH = {
    editor: '/', banners: '/', news: '/news/', events: '/', rhythm: '/', media: '/', documents: '/about-us/dokumenty/',
    books: '/about-us/methodical-materials/', clubs: '/about-us/hurtky/', schools: '/about-us/shkoly-svitu/',
    screens: '/about-us/ekrany-gadzhety-navchannya/', staff: '/p/pedahohy/', nav: '/', pages: '/', settings: '/',
  };

  /* ——— Мобільне меню ——— */
  function initMobileNav() {
    const btn = $('#nav-toggle');
    const sidebar = $('.sidebar');
    if (!btn || !sidebar) return;
    btn.onclick = () => {
      const open = sidebar.classList.toggle('nav-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.textContent = open ? '✕' : '☰';
    };
    const close = () => { sidebar.classList.remove('nav-open'); btn.setAttribute('aria-expanded', 'false'); btn.textContent = '☰'; };
    sidebar.addEventListener('click', (ev) => { if (window.innerWidth <= 760 && ev.target.closest('.nav-btn')) setTimeout(close, 60); });
    window.addEventListener('resize', () => { if (window.innerWidth > 760) close(); });
  }

  function updateCrumbs() {
    const tab = TABS.find((t) => t.id === state.tab);
    const group = tab ? GROUPS.find((g) => g.id === tab.group) : null;
    const crumbs = $('#crumbs');
    if (crumbs) {
      crumbs.innerHTML = (group ? '<span>' + escapeHtml(group.label) + '</span><i>/</i>' : '') + '<b>' + escapeHtml(tab ? tab.label : '') + '</b>';
    }
    const link = $('#goto-site');
    if (link) {
      link.href = TAB_PATH[state.tab] || '/';
      link.classList.toggle('hidden', !TAB_PATH[state.tab]);
    }
  }


  async function boot() {
    initSearch();
    initMobileNav();
    if (!state.token) {
      showLoginView();
      return;
    }
    try {
      const me = await api('/api/auth/me');
      setSession(state.token, me.user);
      showApp();
    } catch {
      logout(true);
    }
  }

  boot();
})();
