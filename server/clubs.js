// «Гуртки та майстер-класи»: data/clubs.json, сторінки /about-us/hurtky/ та /about-us/hurtky/<slug>/
const { createCollection } = require('./routes/collection');
const { wrapInShell, escapeHtml: esc } = require('./site-shell');

const BASE = '/about-us/hurtky/';
const PENDING = 'Інформація уточнюється';
const clubs = createCollection({
  file: 'clubs.json',
  fields: { title: 's', slug: 's', kind: 's', age: 's', short: 's', description: 's', detail: 's', schedule: 's', leader: 's', price: 's', image: 's', imagePos: 's', cardImage: 's', gallery: 'links', hasPage: 'bool', poster: 'bool', order: 'number', visible: 'bool' },
});

const SEED = {
  "items": [
    {
      "id": "club-theatre",
      "order": 10,
      "visible": true,
      "hasPage": true,
      "slug": "teatralna-studiya-khalabuda",
      "kind": "Гурток",
      "title": "Театральна студія «Халабуда»",
      "age": "Діти та дорослі, окремі групи",
      "image": "/data/uploads/hurtky/teatralna-khalabuda.jpg",
      "imagePos": "",
      "poster": true,
      "schedule": "Вівторок: діти 16:00–17:30, дорослі 17:45; четвер: діти 16:00–17:30, дорослі 19:00",
      "leader": "",
      "price": "2000 грн на місяць, 5500 грн за три місяці; перше заняття безкоштовне",
      "short": "Театр для дітей і дорослих: голос, рух, імпровізація і спільна вистава.",
      "description": "У студії діти й дорослі займаються окремими групами: вчаться володіти голосом і тілом, імпровізувати, слухати партнера по сцені й працювати разом над спільною виставою. Театр розвиває уяву, мовлення, впевненість у собі та вміння бути частиною команди.\nПерше заняття безкоштовне, тож спробувати може кожен. Заняття проходять за адресою: вул. Сім’ї Глодан, 31А. Запис і запитання — за телефоном 067 444 66 40, новини студії публікують в Instagram.\nУ вальдорфській школі театр — звична частина навчання: класи ставлять п’єси протягом усіх років, а в старших класах готують великі вистави. Студія продовжує цю традицію поза уроками.",
      "detail": "## Про заняття\nУ студії займаються окремими групами діти й дорослі. Починаємо з розігріву тіла й голосу, далі — етюди, імпровізації та робота над сценами. На сцені пробують усі: ніхто не сидить осторонь.\n## Що розвиває\nТеатр розвиває мовлення й дикцію, уяву, впевненість перед людьми і вміння чути партнера. Дорослим ці заняття дають рідкісну можливість пограти, розслабитися й подивитися на себе збоку.\n## Зв’язок з вальдорфською педагогікою\nУ вальдорфській школі театр — звична частина навчання: класи ставлять п’єси протягом усіх років, а в старших класах готують великі вистави. Студія продовжує цю традицію поза уроками.\n## Як проходять заняття\nЗаняття відбуваються у вівторок і четвер. Діти займаються 16:00–17:30, дорослі — у вівторок 17:45 і в четвер 19:00. Перше заняття безкоштовне: місяць занять — 2000 грн, три місяці — 5500 грн. Адреса: вул. Сім’ї Глодан, 31А. Запис за телефоном 067 444 66 40."
    },
    {
      "id": "club-parkour",
      "order": 20,
      "visible": true,
      "hasPage": true,
      "slug": "parkur",
      "kind": "Гурток",
      "title": "Паркур",
      "age": "1–4 клас (KIDS) і 5–11 клас (TEENS)",
      "image": "/data/uploads/hurtky/parkur-firefly.jpg",
      "imagePos": "",
      "poster": true,
      "schedule": "Вівторок і четвер: KIDS 14:20–15:15, TEENS 15:20–16:15",
      "leader": "",
      "price": "150 грн за разове заняття, 1000 грн — абонемент на 8 занять",
      "short": "Безпечне подолання перешкод, сила, спритність і координація.",
      "description": "Паркур — це вміння рухатися вільно й упевнено: бігати, стрибати, перелазити й балансувати, долаючи перешкоди. На тренуваннях діти розвивають силу, спритність, координацію, відчуття власного тіла і вчаться оцінювати ризик.\nЗаняття проходять у двох групах: KIDS — для учнів 1–4 класів, TEENS — для учнів 5–11 класів. Збираємося у спортзалі школи у вівторок і четвер.\nВальдорфська педагогіка надає руху великого значення: через рух дитина пізнає простір і себе, а подолання складної перешкоди виховує волю й наполегливість.",
      "detail": "## Про заняття\nТренування будуються від простого до складного: спочатку вчимося правильно приземлятися й падати, тримати рівновагу, долати низькі перешкоди. Далі — точні стрибки, перелази й зв’язки з кількох рухів.\n## Що розвиває\nПаркур розвиває силу, спритність, координацію і відчуття власного тіла. Не менш важливо — вміння тверезо оцінювати ризик: дитина вчиться розуміти, що їй під силу, а що ні.\n## Зв’язок з вальдорфською педагогікою\nВальдорфська педагогіка надає руху великого значення: через рух дитина пізнає простір і себе, а подолання складної перешкоди виховує волю й наполегливість.\n## Як проходять заняття\nДві групи: KIDS — учні 1–4 класів, вівторок і четвер 14:20–15:15; TEENS — учні 5–11 класів, вівторок і четвер 15:20–16:15. Заняття проходять у спортзалі школи. Разове заняття — 150 грн, абонемент на 8 занять — 1000 грн."
    },
    {
      "id": "club-wood",
      "order": 30,
      "visible": true,
      "hasPage": true,
      "slug": "rizba-po-derevu",
      "kind": "Майстер-клас",
      "title": "Різьба по дереву",
      "age": "",
      "image": "/data/uploads/rizba/rizba-001.jpg",
      "imagePos": "",
      "poster": false,
      "schedule": "",
      "leader": "",
      "price": "",
      "short": "Справжній інструмент, жива деревина і річ, зроблена власними руками.",
      "description": "Учасники працюють зі справжнім деревом і ручним інструментом: вчаться відчувати матеріал, планувати роботу і доводити її до кінця. Результат — річ, створена власними руками.\nДетальніше про заняття — на окремій сторінці.",
      "detail": "## Чому дерево\nДерево — живий, теплий матеріал. Воно має волокна, напрям і характер, тож кожен виріб вимагає уваги та поваги до матеріалу. Робота з деревом вчить терпіння: поспіх тут одразу видно.\n## Що розвиває\nРізьблення тренує дрібну моторику, точність рухів, просторове мислення і зосередженість. Дитина вчиться планувати роботу кроками, безпечно поводитися з інструментом і доводити задум до готової речі.\n## Зв’язок з вальдорфською педагогікою\nУ вальдорфській школі ремесла — не додаток, а частина навчання: від в’язання і шиття в молодших класах до роботи з деревом, металом і глиною в старших. Праця руками виховує волю, а створена річ дає дитині відчуття «я можу».\n## Як проходять заняття\nФормат, вік учасників, розклад і керівника буде оголошено додатково. Слідкуйте за новинами або запитайте в адміністрації школи.",
      "cardImage": "/data/uploads/rizba/rizba-046.jpg",
      "gallery": [
        {
          "label": "Різьба по дереву — робота 001",
          "url": "/data/uploads/rizba/rizba-001.jpg"
        },
        {
          "label": "Різьба по дереву — робота 009",
          "url": "/data/uploads/rizba/rizba-009.jpg"
        },
        {
          "label": "Різьба по дереву — робота 014",
          "url": "/data/uploads/rizba/rizba-014.jpg"
        },
        {
          "label": "Різьба по дереву — робота 015",
          "url": "/data/uploads/rizba/rizba-015.jpg"
        },
        {
          "label": "Різьба по дереву — робота 031",
          "url": "/data/uploads/rizba/rizba-031.jpg"
        },
        {
          "label": "Різьба по дереву — робота 034",
          "url": "/data/uploads/rizba/rizba-034.jpg"
        },
        {
          "label": "Різьба по дереву — робота 040",
          "url": "/data/uploads/rizba/rizba-040.jpg"
        },
        {
          "label": "Різьба по дереву — робота 046",
          "url": "/data/uploads/rizba/rizba-046.jpg"
        },
        {
          "label": "Різьба по дереву — робота 047",
          "url": "/data/uploads/rizba/rizba-047.jpg"
        },
        {
          "label": "Різьба по дереву — робота 059",
          "url": "/data/uploads/rizba/rizba-059.jpg"
        },
        {
          "label": "Різьба по дереву — робота 063",
          "url": "/data/uploads/rizba/rizba-063.jpg"
        },
        {
          "label": "Різьба по дереву — робота 088",
          "url": "/data/uploads/rizba/rizba-088.jpg"
        }
      ]
    },
    {
      "id": "club-poi",
      "order": 40,
      "visible": true,
      "hasPage": true,
      "slug": "poy-ta-akrobatyka-firefly",
      "kind": "Гурток",
      "title": "Пой та акробатика Firefly",
      "age": "5–11 клас",
      "image": "/data/uploads/hurtky/parkur-firefly.jpg",
      "imagePos": "",
      "poster": true,
      "schedule": "Вівторок і четвер 16:30–17:30, спортзал",
      "leader": "Іван, тел. 063 567 7605",
      "price": "Учням і батькам школи «Ступені» — безкоштовно; гостям — 150 грн за заняття, 1000 грн — абонемент на 8 занять",
      "short": "Обертання на мотузках, акробатика і відчуття власного тіла.",
      "description": "Пой — це мистецтво обертання на мотузках, яке поєднує танець, акробатику і точність руху. На заняттях діти вчаться тримати ритм, координувати рухи обох рук, працювати з власною вагою і безпечно виконувати акробатичні елементи.\nТренування розвивають координацію, витривалість, рівновагу й увагу — те, що потрібно і на уроці, і в повсякденному житті. Група збирається у спортзалі школи у вівторок і четвер. Записатися й запитати деталі можна у керівника — Івана, за телефоном 063 567 7605.",
      "detail": "## Про заняття\nПой — це обертання на мотузках з вантажем на кінцях. Починаємо з базових кіл і переходів, поступово додаємо акробатичні елементи й роботу в парі.\n## Що розвиває\nКоординація, рівновага, витривалість і увага. Пой добре тренує дрібну моторику й відчуття ритму, а акробатика — сміливість і контроль над тілом.\n## Як проходять заняття\nГрупа 5–11 класів збирається у вівторок і четвер 16:30–17:30 у спортзалі школи. Для учнів і батьків школи «Ступені» заняття безкоштовні. Гостям — 150 грн за разове заняття або 1000 грн за абонемент на 8 занять. Запис: Іван, 063 567 7605."
    },
    {
      "id": "club-art",
      "order": 50,
      "visible": true,
      "hasPage": true,
      "slug": "art-studiya",
      "kind": "Студія",
      "title": "Арт-студія",
      "age": "Діти та дорослі, окремі групи",
      "image": "/data/uploads/hurtky/art-studiya.jpg",
      "imagePos": "",
      "poster": true,
      "schedule": "Діти — понеділок і середа; дорослі — субота",
      "leader": "",
      "price": "",
      "short": "Живопис, графіка і ліплення — без попередньої підготовки.",
      "description": "У студії займаються живописом, графікою і ліпленням. Попередня підготовка не потрібна: важливіше бажання пробувати й уважність до матеріалу. Працюємо аквареллю, пастеллю, вугіллям та олівцями, ліпимо з глини.\nДля дітей групи збираються в понеділок і середу, для дорослих — у суботу. Заняття проходять за адресою: вул. Сім’ї Глодан, 31А. Запис і запитання — за телефонами +380 (63) 279-84-17 і +380 (66) 826-79-19.",
      "detail": "## Про заняття\nНа заняттях пробуємо різні матеріали: акварель, пастель, вугілля, олівці, глину. Ніхто не вимагає «правильного» малюнка — важливо навчитися бачити, пробувати й не боятися помилок.\n## Що розвиває\nЖивопис і графіка розвивають спостережливість, відчуття кольору й композиції. Ліплення — дрібну моторику, просторове мислення і відчуття форми.\n## Як проходять заняття\nОкремі групи для дітей і дорослих. Діти займаються в понеділок і середу, дорослі — у суботу. Попередня підготовка не потрібна. Адреса: вул. Сім’ї Глодан, 31А. Запис за телефонами +380 (63) 279-84-17 і +380 (66) 826-79-19."
    },
    {
      "id": "club-english",
      "order": 60,
      "visible": true,
      "hasPage": true,
      "slug": "rozmovnyy-angliyskyy-klub",
      "kind": "Гурток",
      "title": "Розмовний англійський клуб",
      "age": "Діти, підлітки та дорослі; рівень від A2",
      "image": "/data/uploads/hurtky/english-club.jpg",
      "imagePos": "",
      "poster": true,
      "schedule": "Вівторок, середа, четвер 15:00–17:00",
      "leader": "Роберт, носій мови",
      "price": "Учням «Ступенів» — 100 грн за урок, дітям і підліткам — 150 грн, дорослим — 200 грн",
      "short": "Розмовна англійська з носієм мови — без підручників і зубріння.",
      "description": "Клуб створений для тих, хто хоче говорити, а не лише знати правила. Заняття веде Роберт — носій мови, тож англійська звучить живою і природною. Говоримо на теми, цікаві учасникам, розбираємо помилки й поступово беремо складніші теми.\nДолучитися можна з рівнем від A2. Групи збираються у вівторок, середу й четвер з 15:00 до 17:00 за адресою: вул. Сім’ї Глодан, 31А. Запис — за телефоном +38 (067) 557-30-47.",
      "detail": "## Про заняття\nКлуб — це розмови, ігри та живі ситуації, а не підручник. Роберт будує заняття так, щоб говорили всі: ставить запитання, підхоплює тему, м’яко виправляє помилки.\n## Що це дає\nРегулярна практика з носієм мови знімає страх говорити. Слухаємо природну англійську, розширюємо словниковий запас і вчимося формулювати думку своїми словами.\n## Як проходять заняття\nЗустрічі у вівторок, середу й четвер з 15:00 до 17:00 за адресою: вул. Сім’ї Глодан, 31А. Бажаний рівень — від A2. Для учнів «Ступенів» урок коштує 100 грн, для дітей і підлітків — 150 грн, для дорослих — 200 грн. Запис: +38 (067) 557-30-47."
    }
  ]
};

const paras = (t) => String(t || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);
const md = (t) => paras(t).map((l) => (l.startsWith('## ') ? `<h3>${esc(l.slice(3))}</h3>` : `<p>${esc(l)}</p>`)).join('\n');
const url = (c) => BASE + encodeURIComponent(c.slug) + '/';

function pic(src, alt, cls, pos) {
  const m = String(src).match(/^(\/data\/uploads\/rizba\/[\w-]+)\.jpg$/);
  const img = `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy"${cls ? ` class="${cls}"` : ''}${pos ? ` style="object-position:${esc(pos)}"` : ''}>`;
  return m ? `<picture><source srcset="${m[1]}.webp" type="image/webp">${img}</picture>` : img;
}
function photo(c, card) {
  const src = card && c.cardImage ? c.cardImage : c.image;
  if (src) return pic(src, c.title, c.poster ? 'st-club-poster' : '', c.imagePos);
  if (false) return `<img src="${esc(c.image)}" alt="${esc(c.title)}" loading="lazy"${c.imagePos ? ` style="object-position:${esc(c.imagePos)}"` : ''}>`;
  return `<div class="st-club-ph" role="img" aria-label="Фото незабаром"><span class="st-club-ph__icon">✦</span><b>${esc(c.title)}</b><small>Фото незабаром</small></div>`;
}
function gallery(c) {
  const g = (c.gallery || []).filter((x) => x.url); if (!g.length) return '';
  const th = (u) => { const m = String(u).match(/^(\/data\/uploads\/rizba\/[\w-]+)\.jpg$/); return m ? m[1] + '-sm.webp' : u; };
  return `<h3>Галерея робіт</h3><div class="st-club-gallery">${g.map((x, i) => `<a href="${esc(x.url)}" class="st-club-gallery__item" data-i="${i}" aria-label="Відкрити фото ${i + 1}"><img src="${esc(th(x.url))}" alt="${esc(x.label || c.title)}" loading="lazy"></a>`).join('')}</div>
<div class="st-lightbox" hidden><button type="button" class="st-lb-close" aria-label="Закрити">×</button><button type="button" class="st-lb-prev" aria-label="Попереднє">‹</button><img alt=""><button type="button" class="st-lb-next" aria-label="Наступне">›</button></div>
<script>(function(){var a=[].slice.call(document.querySelectorAll('.st-club-gallery__item')),lb=document.querySelector('.st-lightbox'),im=lb.querySelector('img'),i=0;document.body.appendChild(lb);function show(n){i=(n+a.length)%a.length;im.src=a[i].getAttribute('href');im.alt=a[i].querySelector('img').alt;lb.hidden=false;document.body.style.overflow='hidden';}function hide(){lb.hidden=true;document.body.style.overflow='';}a.forEach(function(el,n){el.addEventListener('click',function(e){e.preventDefault();show(n);});});lb.querySelector('.st-lb-close').onclick=hide;lb.querySelector('.st-lb-prev').onclick=function(){show(i-1)};lb.querySelector('.st-lb-next').onclick=function(){show(i+1)};lb.addEventListener('click',function(e){if(e.target===lb)hide();});document.addEventListener('keydown',function(e){if(lb.hidden)return;if(e.key==='Escape')hide();if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1);});})();</script>`;
}
function facts(c) {
  const row = (l, v) => `<li><span>${l}:</span> ${v ? esc(v) : `<em class="info-pending-inline">${PENDING}</em>`}</li>`;
  return `<ul class="st-club-facts">${row('Вік', c.age)}${row('Розклад', c.schedule)}${row('Керівник', c.leader)}${row('Вартість', c.price)}</ul>`;
}

function renderList(items) {
  const lv = items.map((c, i) => `
			<div class="level flex st-club" id="${esc(c.slug)}">
				<div class="level-photo">${photo(c, true)}</div>
				<div class="info">
					<p class="st-club-kind">${esc(c.kind || 'Гурток')}</p>
					<h3>${esc(c.title)}</h3>
					<div class="desc">${c.short ? `<p><strong>${esc(c.short)}</strong></p>` : ''}${md(c.description)}${facts(c)}</div>
					<div class="st-actions">${c.hasPage ? `<a class="btn orange" href="${url(c)}">Детальніше →</a>` : ''}<a class="btn" href="/contacts/">Записатися / запитати</a></div>
				</div>
			</div>`).join('\n');
  return `<div class="levels rel flex" id="levels">
			<h2>Гуртки та майстер-класи</h2>
			<div class="st-intro"><p>На базі школи працюють гуртки, студії та майстер-класи для дітей і дорослих. Вони продовжують те, що важливе для вальдорфської педагогіки: рух, мистецтво і роботу руками.</p><p>Розклад, вік учасників і вартість занять — у картках нижче. Записатися можна в адміністрації школи або напряму в керівника гуртка.</p></div>
${lv || `<p class="info-pending">${PENDING}</p>`}
		</div>`;
}

function mount(app, admin, requirePermission) {
  const { readJson, writeJson } = require('./store');
  const d = readJson('clubs.json', { items: [] }); if (!d.items || !d.items.length) writeJson('clubs.json', SEED);
  admin.use('/clubs', requirePermission('pages'), clubs.createAdminRouter());
  const slash = (q, res, next) => (q.originalUrl.split('?')[0].endsWith('/') ? next() : res.redirect(301, q.originalUrl.split('?')[0] + '/'));
  app.get('/about-us/hurtky', slash);
  app.get('/about-us/hurtky/', (_q, res) => {
    const html = wrapInShell({ title: 'Гуртки та майстер-класи', urlPath: BASE, crumbs: [['Про нас', '/about-us/']], description: 'Гуртки та майстер-класи на базі Вальдорфського ліцею «Ступені»: театральна студія, паркур, пой та акробатика, арт-студія, розмовний англійський клуб, різьба по дереву.', bodyHtml: '', after: renderList(clubs.publicList()) });
    res.type('html').send(html);
  });
  app.get('/about-us/hurtky/:slug', slash);
  app.get('/about-us/hurtky/:slug/', (q, res, next) => {
    const c = clubs.publicList().find((x) => x.slug === q.params.slug && x.hasPage); if (!c) return next();
    const body = `<div class="st-club-page">
	<div class="st-club-hero">${photo(c)}</div>
	<p class="st-club-kind">${esc(c.kind || 'Гурток')}</p>
	${c.short ? `<p class="st-club-lead">${esc(c.short)}</p>` : ''}
	${md(c.detail || c.description)}
	${gallery(c)}
	<h3>Організаційна інформація</h3>${facts(c)}
	<div class="st-actions"><a class="btn orange" href="/contacts/">Записатися / запитати</a><a class="btn" href="${BASE}">← Усі гуртки</a></div>
</div>`;
    res.type('html').send(wrapInShell({ title: c.title, urlPath: url(c), crumbs: [['Про нас', '/about-us/'], ['Гуртки та майстер-класи', BASE]], description: c.short || c.title, bodyHtml: body }));
  });
}
module.exports = { mount };
