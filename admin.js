(function () {
  'use strict';
  var A = window.AV, esc = A.esc, money = A.money, app = document.getElementById('app'), ask = document.getElementById('ask'), file = document.getElementById('file');
  var tok = null, D = null, ver = 0, busy = false, view = 'home', cat = null, cur = null, dirty = false, prev = null, snap = null, q = location.search;
  try { tok = localStorage.getItem('av_tok'); } catch (e) {}
  var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var I = { food: svg('<path d="M3 12h18a9 9 0 0 1-18 0zM8 8c0-2 2-2 2-4M13 8c0-2 2-2 2-4"/>'), car: svg('<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h5l2-9h-3M16 11h3M3 12h6v-4H4z"/>'), tel: svg('<path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>'), list: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'), eye: svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>') };

  function toast(t, o) { o = o || {}; var e = document.getElementById('toast'); e.innerHTML = '<span>' + esc(t) + '</span>' + (o.undo ? '<button data-a="undo">Вернуть</button>' : ''); e.className = 'on' + (o.bad ? ' bad' : ''); clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, o.undo ? 8000 : o.bad ? 6000 : 2600); }
  function api(p, o) {
    o = o || {}; o.headers = Object.assign({ Authorization: 'Bearer ' + tok }, o.headers || {});
    return fetch(A.API + p, o).catch(function () { throw new Error('Нет связи. Проверьте интернет и попробуйте ещё раз.'); }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && p !== '/login') { tok = null; localStorage.removeItem('av_tok'); login('Войдите ещё раз'); }
        if (!r.ok) throw new Error(j.error || 'Не получилось. Попробуйте ещё раз.'); return j;
      });
    });
  }
  function post(p, b) { return api(p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  /* Любое изменение: применяем к копии, отправляем, и только после ответа сервера показываем как сохранённое */
  function commit(fn, msg, undo) {
    if (busy) return Promise.reject(new Error('Подождите, идёт сохранение')); busy = true; var n = copy(D); fn(n);
    return post('/admin/save', { data: n, version: ver }).then(function (r) { prev = undo ? D : null; D = n; ver = r.version; busy = false; dirty = false; toast(msg || 'Сохранено', { undo: undo }); }, function (e) { busy = false; toast(e.message, { bad: true }); throw e; });
  }
  function confirmBox(t, p, yes, fn) { ask.innerHTML = '<div class="veil"><div class="box" role="alertdialog" aria-modal="true"><h3>' + esc(t) + '</h3><p>' + esc(p) + '</p><button class="btn r" id="yes">' + esc(yes) + '</button><button class="btn w" id="no">Нет, оставить</button></div></div>'; document.getElementById('no').focus(); document.getElementById('no').onclick = function () { ask.innerHTML = ''; }; document.getElementById('yes').onclick = function () { ask.innerHTML = ''; fn(); }; }
  function head(t, back) { return '<header>' + (back ? '<button class="back" data-go="' + back + '">‹ Назад</button>' : '') + '<b>' + esc(t) + '</b></header>'; }
  function go(v) {
    var run = function () { if (dirty && view === 'sections' && snap) D = snap; snap = null; dirty = false; view = v; draw(); scrollTo(0, 0); };
    if (dirty) confirmBox('Не сохранять изменения?', 'Вы что-то поменяли, но не нажали «Сохранить».', 'Выйти без сохранения', run); else run();
  }
  function img(it, c) { return it.photo ? '<img class="' + (c || '') + '" src="' + esc(A.src(it.photo)) + '" alt="" loading="lazy">' : '<div class="' + (c || 'noimg') + '"></div>'; }
  function sw(on, a, t, s, id) { return '<button class="rowsw" role="switch" aria-checked="' + on + '" data-a="' + a + '"' + (id ? ' data-k="' + id + '"' : '') + '><span><b>' + t + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span><i></i></button>'; }
  function inp(k, t, v, h, x) { return '<label class="f"><span>' + t + '</span><input name="' + k + '" value="' + esc(v == null ? '' : v) + '" ' + (x || '') + '>' + (h ? '<small>' + h + '</small>' : '') + '</label>'; }
  function rub(k, t, v, h) { return '<label class="f"><span>' + t + '</span><span class="rub"><input name="' + k + '" value="' + (+v || '') + '" inputmode="numeric" autocomplete="off"></span>' + (h ? '<small>' + h + '</small>' : '') + '</label>'; }

  function login(err) {
    app.innerHTML = '<div class="login"><form id="login"><img src="media/logo.webp" alt="Кафе «Австралия»"><label class="f"><span>Пароль</span><input name="p" type="password" autocomplete="current-password" required></label><p class="err" role="alert">' + esc(err || '') + '</p><button class="btn">Войти</button></form></div>';
  }
  function load() {
    app.innerHTML = head('Загрузка…'); 
    api('/admin/data').then(function (r) { ver = r.version; return r.data || A.fileMenu(); }).then(function (d) { D = d; if (!cat) cat = D.cats[0].id; draw(); }).catch(function (e) { if (tok) { app.innerHTML = head('Кафе «Австралия»') + '<main><p>' + esc(e.message) + '</p><button class="btn" data-a="reload">Попробовать ещё раз</button></main>'; } });
  }
  function draw() { ({ home: home, dishes: dishes, dish: dish, delivery: delivery, info: info, sections: sections })[view](); }

  function home() {
    var stop = D.items.filter(function (i) { return i.stop && !i.hidden; }).length;
    app.innerHTML = head('Кафе «Австралия»') + '<main>' +
      (D.settings.whatsapp ? '' : '<button class="warn" data-go="info"><b>Укажите номер WhatsApp</b><br>Без него заказы на доставку не придут к вам. Нажмите сюда.</button>') +
      '<button class="tile" data-go="dishes">' + I.food + '<span><b>Блюда и цены</b><span>Фото, цена, есть или закончилось' + (stop ? '. Закончилось: ' + stop : '') + '</span></span></button>' +
      '<button class="tile" data-go="delivery">' + I.car + '<span><b>Доставка</b><span>' + (D.settings.delivery.on ? 'Включена' : 'Выключена') + '. Цена и условия</span></span></button>' +
      '<button class="tile" data-go="info">' + I.tel + '<span><b>Телефон и адрес</b><span>WhatsApp, часы работы</span></span></button>' +
      '<button class="tile" data-go="sections">' + I.list + '<span><b>Разделы меню</b><span>Салаты, шашлыки, напитки…</span></span></button>' +
      '<a class="tile" style="text-decoration:none;color:inherit" target="_blank" href="index.html' + esc(q) + '">' + I.eye + '<span><b>Посмотреть сайт</b><span>Как его видят гости</span></span></a>' +
      '<button class="btn w" data-a="logout" style="margin-top:26px">Выйти</button></main>';
  }
  function dishes() {
    var l = D.items.filter(function (i) { return i.cat === cat; });
    app.innerHTML = head('Блюда и цены', 'home') + '<main><button class="btn" data-a="new">+ Добавить блюдо</button><p class="mute" style="margin:14px 0">Нажмите на блюдо, чтобы изменить фото, цену или название.</p><div class="chips">' +
      D.cats.map(function (c) { return '<button data-cat="' + c.id + '" class="' + (c.id === cat ? 'on' : '') + '">' + esc(c.name) + '</button>'; }).join('') + '</div>' +
      (l.length ? l.map(function (i) {
        return '<div class="dish"><button class="o" data-dish="' + i.id + '">' + img(i) + '<span><b>' + esc(i.name) + '</b><small>' + (+i.price ? money(i.price) : 'Нет цены') + (i.hidden ? ' · спрятано' : '') + '</small></span></button>' +
          (i.hidden ? '' : '<button class="sw" role="switch" aria-checked="' + !i.stop + '" data-stop="' + i.id + '" aria-label="' + esc(i.name) + ' есть в наличии"><i></i>' + (i.stop ? 'Закончилось' : 'Есть') + '</button>') + '</div>';
      }).join('') : '<p>Здесь пока нет блюд.</p>') + '</main>';
    var on = app.querySelector('.chips .on'); if (on) on.parentNode.scrollLeft = on.offsetLeft - 60;
  }
  function dish() {
    var i = cur, isNew = !D.items.some(function (x) { return x.id === i.id; });
    app.innerHTML = head(isNew ? 'Новое блюдо' : 'Изменить блюдо', 'dishes') + '<main><form id="dish">' + img(i, 'photo') + '<button type="button" class="btn w" data-a="photo" style="margin-bottom:22px">' + (i.photo ? 'Поменять фото' : 'Добавить фото') + '</button>' +
      inp('name', 'Название', i.name, '', 'maxlength="80"') + rub('price', 'Цена', i.price) + inp('weight', 'Вес или количество', i.weight, 'Например: 300 г или 8 шт', 'maxlength="40"') +
      '<label class="f"><span>Описание</span><textarea name="desc" maxlength="400">' + esc(i.desc) + '</textarea><small>Можно не заполнять</small></label>' +
      '<label class="f"><span>Раздел</span><select name="cat">' + D.cats.map(function (c) { return '<option value="' + c.id + '"' + (c.id === i.cat ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
      '<h2>Где показывать</h2>' + sw(i.hall !== false && !i.hidden, 'tg', 'В меню кафе', 'Для гостей за столом', 'hall') + sw(i.deliv !== false && !i.hidden, 'tg', 'В доставке', 'Для заказов на дом', 'deliv') + sw(!i.stop, 'tg', i.stop ? 'Закончилось' : 'Есть в наличии', 'Выключите, если блюдо закончилось', 'stop') +
      '<div style="height:12px"></div>' + rub('dprice', 'Другая цена для доставки', i.dprice, 'Оставьте пустым, если цена одинаковая') + '</form>' +
      (isNew ? '' : '<button class="btn r" data-a="del">Удалить блюдо</button>') + '</main><div class="save"><button class="btn" data-a="savedish">Сохранить</button></div>';
  }
  function pull() { var f = document.getElementById('dish'), e = f.elements; cur.name = e.name.value.trim(); cur.price = num(e.price.value); cur.weight = e.weight.value.trim(); cur.desc = e.desc.value.trim(); cur.cat = e.cat.value; cur.dprice = num(e.dprice.value); }
  function num(v) { return Math.round(+String(v).replace(/[^\d.,]/g, '').replace(',', '.')) || 0; }
  function delivery() {
    var d = D.settings.delivery;
    app.innerHTML = head('Доставка', 'home') + '<main>' + sw(d.on, 'don', d.on ? 'Доставка работает' : 'Доставка выключена', 'Выключите, если сегодня не возите') + sw(d.pickup, 'dpick', 'Гость может забрать сам', 'Самовывоз') + '<h2>Условия</h2><form id="del">' +
      rub('fee', 'Цена доставки', d.fee, 'Пусто — на сайте будет написано «уточним»') + rub('freeFrom', 'Бесплатно от суммы', d.freeFrom, 'Например: 2000. Можно оставить пустым') + rub('min', 'Самый маленький заказ', d.min, 'Можно оставить пустым') + inp('time', 'За сколько привозите', d.time, 'Например: 40–60 минут', 'maxlength="60"') + inp('area', 'Куда возите', d.area, 'Например: Адлер и центр Сочи', 'maxlength="120"') +
      '</form></main><div class="save"><button class="btn" data-a="savedel">Сохранить</button></div>';
  }
  function info() {
    var s = D.settings;
    app.innerHTML = head('Телефон и адрес', 'home') + '<main><form id="info">' + inp('whatsapp', 'WhatsApp для заказов', s.whatsapp, 'Сюда приходят заказы на доставку', 'type="tel" placeholder="+7 900 000-00-00"') + inp('phone', 'Телефон для звонков', s.phone, 'Гости увидят его на сайте', 'type="tel" placeholder="+7 900 000-00-00"') + inp('address', 'Адрес', s.address, '', 'maxlength="140"') + inp('hours', 'Часы работы', s.hours, 'Например: каждый день 9:00–23:00', 'maxlength="80"') + inp('map', 'Ссылка на карту', s.map, 'Можно не заполнять', 'type="url"') +
      '<h2>Надписи на главной</h2>' + inp('halalText', 'Под словом «Халяль»', s.halalText, '', 'maxlength="60"') + inp('slogan', 'Заголовок', s.slogan, '', 'maxlength="60"') + '</form></main><div class="save"><button class="btn" data-a="saveinfo">Сохранить</button></div>';
  }
  function sections() {
    app.innerHTML = head('Разделы меню', 'home') + '<main><p class="mute">Стрелки меняют порядок. Чтобы удалить раздел, сотрите его название: в нём не должно быть блюд.</p><form id="sec">' + D.cats.map(function (c, k) { return '<div class="sec"><input name="' + c.id + '" value="' + esc(c.name) + '" aria-label="Название раздела" maxlength="40"><button type="button" data-mv="-1" data-k="' + k + '" aria-label="Выше"' + (k ? '' : ' disabled') + '>↑</button><button type="button" data-mv="1" data-k="' + k + '" aria-label="Ниже"' + (k < D.cats.length - 1 ? '' : ' disabled') + '>↓</button></div>'; }).join('') +
      '<div style="height:14px"></div>' + inp('_new', 'Новый раздел', '', 'Например: Завтраки', 'maxlength="40"') + '</form></main><div class="save"><button class="btn" data-a="savesec">Сохранить</button></div>';
  }

  /* Фото сжимаем прямо в телефоне: файл с камеры весит 5–10 МБ, на сайт уходит около 150 КБ */
  function shrink(f) {
    return new Promise(function (ok, no) {
      var u = URL.createObjectURL(f), im = new Image();
      im.onload = function () { var k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob(function (b) { b ? ok(b) : no(new Error('Не получилось открыть фото')); }, 'image/jpeg', .84); };
      im.onerror = function () { no(new Error('Не получилось открыть это фото. Выберите другое.')); }; im.src = u;
    });
  }
  file.addEventListener('change', function () {
    var f = file.files[0]; file.value = ''; if (!f || !cur) return; pull(); var it = cur, b = app.querySelector('[data-a=photo]'); b.disabled = true; b.textContent = 'Загружаю фото…';
    shrink(f).then(function (bl) { return post('/admin/upload/start', { size: bl.size, type: bl.type }).then(function (s) { return api('/admin/upload/' + s.id + '/0', { method: 'PUT', body: bl }).then(function () { return post('/admin/upload/' + s.id + '/finish', { size: bl.size, type: bl.type }); }); }); })
      .then(function (r) { it.photo = r.ref; delete it.demo; dirty = true; toast('Фото готово. Нажмите «Сохранить»'); }).catch(function (e) { toast(e.message, { bad: true }); }).then(function () { if (view === 'dish' && cur === it) { if (document.getElementById('dish')) pull(); dish(); } });
  });

  document.addEventListener('input', function (e) { if (e.target.form && e.target.form.id !== 'login') dirty = true; });
  document.addEventListener('submit', function (e) {
    e.preventDefault(); if (e.target.id !== 'login') { var s = app.querySelector('.save .btn'); if (s) s.click(); return; }
    var b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Вхожу…';
    post('/login', { password: e.target.elements.p.value.trim() }).then(function (r) { tok = r.token; try { localStorage.setItem('av_tok', tok); } catch (x) {} view = 'home'; load(); }, function (x) { login(x.message); });
  });
  function saving(b, p) { if (b) { b.disabled = true; b.textContent = 'Сохраняю…'; } return p.then(function () { return true; }, function () { if (b && b.isConnected) { b.disabled = false; b.textContent = 'Сохранить'; } return false; }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return; var x = b.dataset, a = x.a;
    if (x.go) return go(x.go);
    if (x.cat) { cat = x.cat; return dishes(); }
    if (x.dish) { cur = copy(D.items.find(function (i) { return i.id === x.dish; })); return go('dish'); }
    if (x.stop) {
      var it = D.items.find(function (i) { return i.id === x.stop; });
      if (it.stop && !+it.price) { cur = copy(it); cur.stop = false; view = 'dish'; draw(); scrollTo(0, 0); dirty = true; toast('Сначала напишите цену'); app.querySelector('[name=price]').focus(); return; }
      b.disabled = true; commit(function (n) { var t = n.items.find(function (i) { return i.id === x.stop; }); t.stop = !t.stop; }, it.stop ? 'Снова в меню' : 'Отмечено: закончилось').catch(function () {}).then(function () { if (view === 'dishes') { var y = scrollY; dishes(); scrollTo(0, y); } }); return;
    }
    if (x.mv) { snap = snap || copy(D); readSec(D); var k = +x.k, m = D.cats.splice(k, 1)[0]; D.cats.splice(k + +x.mv, 0, m); var nv = app.querySelector('[name=_new]').value; sections(); app.querySelector('[name=_new]').value = nv; dirty = true; return; }
    if (a === 'new') { cur = { id: A.uid('d'), cat: cat, name: '', weight: '', desc: '', price: 0, dprice: 0, photo: '', hall: true, deliv: true, stop: false, hidden: false }; go('dish'); }
    else if (a === 'photo') file.click();
    else if (a === 'tg') { pull(); if (x.k === 'stop') cur.stop = !cur.stop; else { var on = cur[x.k] !== false && !cur.hidden; if (cur.hidden) { cur.hidden = false; cur.hall = cur.deliv = false; } cur[x.k] = !on; } var y = scrollY; dish(); scrollTo(0, y); dirty = true; }
    else if (a === 'savedish') {
      pull(); if (!cur.name) { toast('Напишите название', { bad: true }); app.querySelector('[name=name]').focus(); return; }
      if (!cur.price && !cur.stop && !cur.hidden) { toast('Напишите цену', { bad: true }); app.querySelector('[name=price]').focus(); return; }
      var c = copy(cur); saving(b, commit(function (n) { var i = n.items.findIndex(function (z) { return z.id === c.id; }); if (i < 0) n.items.push(c); else n.items[i] = c; }, 'Сохранено. Гости уже видят')).then(function (ok) { if (ok) { cat = c.cat; view = 'dishes'; draw(); scrollTo(0, 0); } });
    }
    else if (a === 'del') confirmBox('Удалить «' + cur.name + '»?', 'Если блюдо просто закончилось, лучше выключите «Есть в наличии».', 'Да, удалить', function () { var id = cur.id; commit(function (n) { n.items = n.items.filter(function (i) { return i.id !== id; }); }, 'Блюдо удалено', true).then(function () { view = 'dishes'; draw(); }, function () {}); });
    else if (a === 'undo' && prev) { var old = prev; commit(function (n) { n.items = old.items; }, 'Вернули как было').then(draw, function () {}); }
    else if (a === 'don' || a === 'dpick') { var key = a === 'don' ? 'on' : 'pickup', f0 = document.getElementById('del'); commit(function (n) { readDel(n, f0); n.settings.delivery[key] = !n.settings.delivery[key]; }).then(delivery, function () {}); }
    else if (a === 'savedel') { var fd = document.getElementById('del'); saving(b, commit(function (n) { readDel(n, fd); })).then(function (ok) { if (ok) go('home'); }); }
    else if (a === 'saveinfo') {
      var f = document.getElementById('info').elements, bad = ['whatsapp', 'phone'].find(function (k) { return f[k].value.trim() && A.digits(f[k].value).length !== 11; });
      if (bad) { toast('Проверьте номер: нужно 11 цифр', { bad: true }); f[bad].focus(); return; }
      if (f.map.value.trim() && !/^https?:\/\//i.test(f.map.value.trim())) { toast('Ссылка на карту должна начинаться с https://', { bad: true }); f.map.focus(); return; }
      saving(b, commit(function (n) { ['address', 'hours', 'map', 'halalText', 'slogan'].forEach(function (k) { n.settings[k] = f[k].value.trim(); }); ['whatsapp', 'phone'].forEach(function (k) { n.settings[k] = f[k].value.trim() ? A.phoneFmt(f[k].value) : ''; }); })).then(function (ok) { if (ok) go('home'); });
    }
    else if (a === 'savesec') {
      var full = D.cats.find(function (c) { return !app.querySelector('[name="' + c.id + '"]').value.trim() && D.items.some(function (i) { return i.cat === c.id; }); });
      if (full) { toast('В разделе «' + full.name + '» есть блюда. Сначала перенесите их.', { bad: true }); return; }
      var nn = app.querySelector('[name=_new]').value.trim(), tmp = copy(D); readSec(tmp); tmp.cats = tmp.cats.filter(function (c) { return c.name; }); if (nn) tmp.cats.push({ id: A.uid('c'), name: nn });
      if (!tmp.cats.length) { toast('Нужен хотя бы один раздел', { bad: true }); return; }
      saving(b, commit(function (n) { n.cats = tmp.cats; })).then(function (ok) { if (ok) { if (!D.cats.some(function (c) { return c.id === cat; })) cat = D.cats[0].id; go('home'); } });
    }
    else if (a === 'logout') confirmBox('Выйти?', 'Чтобы войти снова, понадобится пароль.', 'Выйти', function () { tok = null; localStorage.removeItem('av_tok'); login(); });
    else if (a === 'reload') load();
  });
  function readDel(n, f) { ['fee', 'freeFrom', 'min'].forEach(function (k) { n.settings.delivery[k] = num(f.elements[k].value); }); ['time', 'area'].forEach(function (k) { n.settings.delivery[k] = f.elements[k].value.trim(); }); }
  function readSec(d) { d.cats.forEach(function (c) { var e = app.querySelector('[name="' + c.id + '"]'); if (e) c.name = e.value.trim(); }); }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  if (tok) load(); else login();
})();
