(function () {
  'use strict';
  var A = window.AV, esc = A.esc, money = A.money, app = document.getElementById('app'), layer = document.getElementById('layer');
  var D = null, mode = null, table = '', carts = { zal: {}, dostavka: {} }, form = { type: 'delivery' }, spy = null;
  try { var c = JSON.parse(localStorage.getItem('av_cart') || 'null'); if (c && c.zal && c.dostavka) carts = c; form = Object.assign(form, JSON.parse(localStorage.getItem('av_form') || '{}')); } catch (e) {}

  var I = {
    hall: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3v7a2 2 0 0 1-4 0V3M5 12v9M17 21v-7h-3V8c0-3 1.500-5 3-5z"/><path d="M5 3v5"/></svg>',
    bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h5l2-9h-3M16 11h3M3 12h6v-4H4z"/></svg>',
    plate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/></svg>'
  };
  var leaf = ''; for (var i = 0; i < 13; i++) { var y = 30 + i * 24, l = 105 - Math.abs(i - 5) * 9; leaf += '<path d="M150 ' + y + 'q-' + l * .6 + ' -8 -' + l + ' ' + l * .55 + 'q' + l * .55 + ' -' + l * .3 + ' ' + l + ' -' + (l * .55 - 10) + 'zM150 ' + y + 'q' + l * .6 + ' -8 ' + l + ' ' + l * .55 + 'q-' + l * .55 + ' -' + l * .3 + ' -' + l + ' -' + (l * .55 - 10) + 'z"/>'; }
  var palm = function (k) { return '<svg class="palm ' + k + '" viewBox="0 0 300 380" fill="currentColor" aria-hidden="true"><path d="M148 20h4l3 350h-10z"/>' + leaf + '</svg>'; };

  function S() { return D.settings; }
  function save() { try { localStorage.setItem('av_cart', JSON.stringify(carts)); } catch (e) {} }
  function price(it) { return mode === 'dostavka' && +it.dprice > 0 ? +it.dprice : +it.price; }
  function visible(it) { return !it.hidden && (mode === 'dostavka' ? it.deliv !== false : it.hall !== false); }
  function byId(id) { return D.items.find(function (x) { return x.id === id; }); }
  function lines() { var c = carts[mode]; return Object.keys(c).map(function (id) { return { it: byId(id), q: c[id] }; }).filter(function (l) { return l.it && visible(l.it) && !l.it.stop && l.q > 0; }); }
  function total() { return lines().reduce(function (s, l) { return s + price(l.it) * l.q; }, 0); }
  function count() { return lines().reduce(function (s, l) { return s + l.q; }, 0); }
  function toast(t) { var e = document.getElementById('toast'); e.textContent = t; e.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(function () { e.className = ''; }, 2600); }
  function pic(it, eager) { return it.photo ? '<img src="' + esc(A.src(it.photo)) + '" alt="' + esc(it.name) + '"' + (eager ? '' : ' loading="lazy"') + ' decoding="async">' : '<div class="no">' + I.plate + '</div>'; }
  function hbar() { return '<div class="hbar"><span class="ar" lang="ar" aria-hidden="true">حلال</span><span>Всё меню — халяль</span></div>'; }
  function ctrl(it) {
    if (it.stop) return '<span class="stopt">Временно нет</span>';
    var q = carts[mode][it.id] || 0;
    return q ? '<div class="step"><button data-a="dec" data-id="' + it.id + '" aria-label="Убрать одно: ' + esc(it.name) + '">−</button><span>' + q + '</span><button data-a="inc" data-id="' + it.id + '" aria-label="Добавить ещё: ' + esc(it.name) + '">+</button></div>'
      : '<button class="add" data-a="inc" data-id="' + it.id + '" aria-label="Добавить: ' + esc(it.name) + '">+</button>';
  }

  /* ---------- первый экран ---------- */
  function home() {
    var s = S(), hero = byId(s.heroItem) || D.items[0];
    app.innerHTML = hbar() + '<main class="home">' + palm('a') + palm('b') +
      '<svg width="0" height="0" style="position:absolute"><clipPath id="arch" clipPathUnits="objectBoundingBox"><path d="M.5 0C.53 .09 .66 .1 .69 .19 .8 .17 .87 .23 .87 .32 .96 .32 1 .39 1 .48V1H0V.48C0 .39 .04 .32 .13 .32 .13 .23 .2 .17 .31 .19 .34 .1 .47 .09 .5 0z"/></clipPath></svg>' +
      '<div class="wrap"><img class="logo" src="media/logo.webp" width="850" height="760" alt="Кафе «Австралия»">' +
      '<div class="halal"><span class="ar" lang="ar" aria-hidden="true">حلال</span><b>ХАЛЯЛЬ</b><span>' + esc(s.halalText) + '</span></div>' +
      '<h1>' + esc(s.slogan) + '</h1><div class="go">' +
      '<button class="big fill" data-go="zal">' + I.hall + '<span><b>Меню кафе</b><small>Я сейчас в кафе, за столом</small></span></button>' +
      (s.delivery.on ? '<button class="big" data-go="dostavka">' + I.bike + '<span><b>Заказать доставку</b><small>Привезём домой или заберёте сами</small></span></button>' : '') + '</div>' +
      '<div class="contacts">' + contacts() + '</div>' + (hero && hero.photo ? '<img class="dishpic" src="' + esc(A.src(hero.photo)) + '" alt="">' : '') + '</div></main>';
  }
  function contacts() {
    var s = S(), r = [];
    if (s.address) r.push('<span>' + (s.map ? '<a href="' + esc(s.map) + '" target="_blank" rel="noopener">' + esc(s.address) + '</a>' : esc(s.address)) + '</span>');
    if (s.hours) r.push('<span>' + esc(s.hours) + '</span>');
    if (s.phone) r.push('<a href="tel:+' + A.digits(s.phone) + '">' + esc(A.phoneFmt(s.phone)) + '</a>');
    return r.join('');
  }

  /* ---------- меню ---------- */
  function cats() { return D.cats.map(function (c) { return { c: c, items: D.items.filter(function (i) { return i.cat === c.id && visible(i); }) }; }).filter(function (x) { return x.items.length; }); }
  function menu() {
    var s = S(), dl = s.delivery, cs = cats(), n = [];
    if (mode === 'dostavka') {
      if (+dl.fee) n.push('Доставка <b>' + money(dl.fee) + '</b>'); if (+dl.freeFrom) n.push('Бесплатно от <b>' + money(dl.freeFrom) + '</b>');
      if (+dl.min) n.push('Заказ от <b>' + money(dl.min) + '</b>'); if (dl.time) n.push('<b>' + esc(dl.time) + '</b>'); if (dl.area) n.push(esc(dl.area));
      if (!n.length) n.push('Выберите блюда. Стоимость доставки подтвердим при заказе.');
    } else n.push((table ? '<b>Стол ' + esc(table) + '.</b> ' : '') + 'Соберите заказ и покажите его официанту.');
    app.innerHTML = hbar() + '<header class="top"><div class="wrap row"><button data-go="" aria-label="На главную"><img src="media/logo.webp" width="56" height="50" alt="Кафе «Австралия»"></button>' +
      (dl.on ? '<div class="mode"><button data-go="zal" aria-pressed="' + (mode === 'zal') + '">В кафе</button><button data-go="dostavka" aria-pressed="' + (mode === 'dostavka') + '">Доставка</button></div>' : '') + '</div>' +
      '<nav class="wrap chips" aria-label="Разделы меню">' + cs.map(function (x) { return '<button data-cat="' + x.c.id + '">' + esc(x.c.name) + '</button>'; }).join('') + '</nav></header>' +
      '<main class="wrap"><p class="note">' + n.join(' · ') + '</p>' + cs.map(function (x, k) {
        return '<section class="cat" id="c-' + x.c.id + '"><h2>' + esc(x.c.name) + '</h2><div class="grid">' + x.items.map(function (it, j) { return card(it, k === 0 && j < 4); }).join('') + '</div></section>';
      }).join('') + '</main><footer class="foot wrap"><b>Кафе «Австралия» · ' + esc(s.halalText) + '</b>' + contacts() +
      (D.items.some(function (i) { return i.demo && visible(i); }) ? '<span>Часть фотографий показана для примера, подача может отличаться.</span>' : '') + '</footer><div id="bar"></div>';
    bar(); watch();
  }
  function card(it, eager) {
    return '<article class="card' + (it.stop ? ' stop' : '') + '"><button class="ph" data-a="open" data-id="' + it.id + '" aria-label="' + esc(it.name) + ', подробнее">' + pic(it, eager) + '</button><div class="b"><h3>' + esc(it.name) + '</h3>' +
      (it.weight ? '<span class="w">' + esc(it.weight) + '</span>' : '') + '<div class="p"><span class="price">' + (price(it) ? money(price(it)) : '') + '</span><span data-ctrl="' + it.id + '">' + ctrl(it) + '</span></div></div></article>';
  }
  function bar() {
    var n = count(), e = document.getElementById('bar'); if (!e) return;
    e.innerHTML = n ? '<div class="bar"><button data-a="cart"><span>Мой заказ · ' + n + ' ' + A.plural(n, 'блюдо', 'блюда', 'блюд') + '</span><span>' + money(total()) + '</span></button></div>' : '';
  }
  function watch() {
    if (spy) spy.disconnect();
    spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        document.querySelectorAll('.chips button').forEach(function (b) {
          var on = 'c-' + b.dataset.cat === e.target.id; b.classList.toggle('on', on);
          if (on) b.parentNode.scrollTo({ left: b.offsetLeft - b.parentNode.offsetLeft - 60, behavior: 'smooth' });
        });
      });
    }, { rootMargin: '-160px 0px -65% 0px' });
    document.querySelectorAll('section.cat').forEach(function (s) { spy.observe(s); });
  }
  function change(id, d) {
    var c = carts[mode]; c[id] = Math.max(0, Math.min(50, (c[id] || 0) + d)); if (!c[id]) delete c[id]; save();
    document.querySelectorAll('[data-ctrl="' + id + '"]').forEach(function (e) { e.innerHTML = ctrl(byId(id)); }); bar();
  }

  /* ---------- шторки ---------- */
  var back = null;
  function open(html) { if (!layer.innerHTML) back = document.activeElement; var was = layer.innerHTML ? ' still' : ''; layer.innerHTML = '<div class="veil' + was + '"><div class="sheet" role="dialog" aria-modal="true" tabindex="-1"><button class="x" data-a="close" aria-label="Закрыть">×</button>' + html + '</div></div>'; document.body.classList.add('lock'); layer.querySelector('.sheet').focus({ preventScroll: true }); }
  function close() { layer.innerHTML = ''; document.body.classList.remove('lock'); if (back && back.isConnected) back.focus({ preventScroll: true }); }
  function dish(id) {
    var it = byId(id);
    open('<div class="ph">' + pic(it, 1) + '</div><div class="in"><h2>' + esc(it.name) + '</h2>' + (it.weight ? '<p class="txt">' + esc(it.weight) + '</p>' : '') + (it.desc ? '<p>' + esc(it.desc) + '</p>' : '') + (it.demo ? '<p class="txt">Фото для примера</p>' : '') +
      '<div class="sum"><div class="t"><span>' + (price(it) ? money(price(it)) : '') + '</span><span data-ctrl="' + it.id + '">' + ctrl(it) + '</span></div></div><button class="cta" data-a="close">Готово</button></div>');
  }
  function calc() {
    var d = S().delivery, sum = total(), pick = form.type === 'pickup', fee = pick || (+d.freeFrom && sum >= +d.freeFrom) ? 0 : +d.fee || 0;
    return { sum: sum, fee: fee, known: pick || +d.fee > 0 || (+d.freeFrom > 0 && sum >= +d.freeFrom), all: sum + fee };
  }
  function cart() {
    var ls = lines(); if (!ls.length) { close(); return; }
    var d = S().delivery, low = mode === 'dostavka' && +d.min > total();
    open('<div class="in"><h2>Мой заказ</h2>' + ls.map(function (l) {
      return '<div class="li"><div class="ph">' + pic(l.it) + '</div><div><b>' + esc(l.it.name) + '</b><small>' + money(price(l.it) * l.q) + '</small></div><div>' + ctrl(l.it) + '</div></div>';
    }).join('') + '<div class="sum"><div class="t"><span>Итого</span><span>' + money(total()) + '</span></div></div>' +
      (low ? '<p class="txt">Минимальный заказ на доставку ' + money(d.min) + '. Добавьте ещё на ' + money(d.min - total()) + '.</p>' : '') +
      (mode === 'zal' ? '<button class="cta" data-a="waiter">Показать официанту</button>' : low && !d.pickup ? '<button class="cta" data-a="close">Добавить блюда</button>' : '<button class="cta" data-a="form">' + (low ? 'Заберу сам' : 'Оформить доставку') + '</button>') +
      '<button class="link" data-a="clear">Очистить заказ</button></div>');
  }
  function waiter() {
    open('<div class="in"><h2>Покажите официанту</h2><div class="waiter">' + (table ? '<div><span>Стол</span><span>' + esc(table) + '</span></div>' : '') + lines().map(function (l) { return '<div><span>' + esc(l.it.name) + '</span><span>×\u00a0' + l.q + '</span></div>'; }).join('') +
      '<div class="t"><span>Итого</span><span>' + money(total()) + '</span></div></div><button class="cta line" data-a="cart">Изменить заказ</button><button class="link" data-a="done">Официант принял, очистить</button></div>');
  }
  function field(k, label, ph, o) { o = o || {}; return '<label class="f" data-f="' + k + '"><span>' + label + '</span><input name="' + k + '" value="' + esc(form[k] || '') + '" placeholder="' + ph + '" maxlength="120" ' + (o.x || '') + '><em>' + (o.e || '') + '</em></label>'; }
  function checkout() {
    var d = S().delivery, c, low = +d.min > total(); if (!d.pickup) form.type = 'delivery'; else if (low) form.type = 'pickup'; c = calc(); var dl = form.type === 'delivery';
    open('<form class="in" id="ord" novalidate><h2>Ваши данные</h2>' +
      (d.pickup ? '<div class="seg"><button type="button" data-type="delivery" aria-pressed="' + dl + '">Доставка</button><button type="button" data-type="pickup" aria-pressed="' + !dl + '">Заберу сам</button></div>' : '') +
      field('name', 'Имя', 'Как к вам обращаться', { x: 'autocomplete="given-name"', e: 'Напишите имя' }) +
      field('phone', 'Телефон', '+7 900 000-00-00', { x: 'type="tel" inputmode="tel" autocomplete="tel"', e: 'Проверьте номер: нужно 11 цифр' }) +
      (dl ? field('street', 'Улица и дом', 'Например: Навагинская, 10', { x: 'autocomplete="street-address"', e: 'Напишите улицу и дом' }) +
        '<div class="g3">' + field('ent', 'Подъезд', '', { x: 'inputmode="numeric"' }) + field('floor', 'Этаж', '', { x: 'inputmode="numeric"' }) + field('flat', 'Квартира', '') + '</div>' : '') +
      field('when', 'Ко времени', 'Как можно скорее') +
      '<label class="f"><span>Комментарий</span><textarea name="note" maxlength="400" placeholder="Например: без лука, позвонить заранее">' + esc(form.note || '') + '</textarea></label>' +
      '<div class="sum"><div><span>Блюда</span><span>' + money(c.sum) + '</span></div>' + (dl ? '<div><span>Доставка</span><span>' + (c.known ? (c.fee ? money(c.fee) : 'бесплатно') : 'уточним') + '</span></div>' : '') + '<div class="t"><span>Итого</span><span>' + money(c.all) + '</span></div></div>' +
      '<label class="chk"><input type="checkbox" name="ok"' + (form.ok ? ' checked' : '') + '><span>Согласен на обработку данных для выполнения заказа. <button type="button" data-a="priv">Подробнее</button></span></label>' +
      '<button class="cta wa" type="submit">Отправить заказ в WhatsApp</button></form>');
  }
  function read() { var f = document.getElementById('ord'); if (!f) return; ['name', 'phone', 'street', 'ent', 'floor', 'flat', 'when', 'note'].forEach(function (k) { if (f.elements[k]) form[k] = f.elements[k].value.trim(); }); form.ok = f.elements.ok.checked; try { localStorage.setItem('av_form', JSON.stringify(form)); } catch (e) {} }
  function text() {
    var c = calc(), dl = form.type === 'delivery', r = ['Новый заказ — ' + (dl ? 'ДОСТАВКА' : 'САМОВЫВОЗ'), ''];
    lines().forEach(function (l, i) { r.push((i + 1) + '. ' + l.it.name + (l.it.weight ? ' (' + l.it.weight + ')' : '') + ' × ' + l.q + ' = ' + money(price(l.it) * l.q)); });
    r.push('', 'Блюда: ' + money(c.sum)); if (dl) r.push('Доставка: ' + (c.known ? (c.fee ? money(c.fee) : 'бесплатно') : 'уточнить'));
    r.push('ИТОГО: ' + money(c.all), '', 'Имя: ' + form.name, 'Телефон: ' + A.phoneFmt(form.phone));
    if (dl) r.push('Адрес: ' + form.street + (form.ent ? ', подъезд ' + form.ent : '') + (form.floor ? ', этаж ' + form.floor : '') + (form.flat ? ', кв. ' + form.flat : ''));
    r.push('Время: ' + (form.when || 'как можно скорее')); if (form.note) r.push('Комментарий: ' + form.note);
    return r.join('\n').replace(/\u00a0/g, ' ');
  }
  function submit() {
    read(); var bad = [], dl = form.type === 'delivery', d = S().delivery;
    if (!form.name) bad.push('name'); if (A.digits(form.phone).length !== 11) bad.push('phone'); if (dl && !form.street) bad.push('street');
    document.querySelectorAll('.f').forEach(function (e) { e.classList.toggle('bad', bad.indexOf(e.dataset.f) >= 0); });
    document.querySelector('.chk').classList.toggle('bad', !form.ok);
    if (bad.length) { document.querySelector('[data-f="' + bad[0] + '"] input').focus(); return; }
    if (!form.ok) { toast('Поставьте галочку согласия'); return; }
    if (dl && +d.min > total()) { toast('Минимальный заказ ' + money(d.min)); return; }
    var url = 'https://wa.me/' + A.digits(S().whatsapp) + '?text=' + encodeURIComponent(text());
    window.open(url, '_blank', 'noopener'); sent(url);
  }
  function sent(url) {
    var p = A.digits(S().phone || S().whatsapp), t = text();
    open('<div class="in"><h2>Остался один шаг</h2><p>В WhatsApp откроется готовый текст заказа. Нажмите там «Отправить», и кафе получит заказ.</p><a class="cta wa" href="' + esc(url) + '" target="_blank" rel="noopener">Открыть WhatsApp ещё раз</a>' +
      '<p class="txt" style="margin-top:22px">WhatsApp не открывается? Передайте заказ по-другому:</p><div class="two">' +
      (p ? '<a class="cta line" href="sms:+' + p + '?&body=' + encodeURIComponent(t) + '">Отправить SMS</a><a class="cta line" href="tel:+' + p + '">Позвонить</a>' : '') + '</div><button class="cta line" style="margin-top:10px" data-a="copy">Скопировать заказ</button><button class="link" data-a="done">Заказ отправлен, очистить корзину</button></div>');
  }
  function priv() { read(); open('<div class="in"><h2>О ваших данных</h2><p>Имя, телефон и адрес нужны кафе «Австралия» только чтобы принять и привезти заказ. Сайт не хранит их у себя: данные попадают в сообщение, которое вы сами отправляете кафе. На вашем телефоне они запоминаются, чтобы не вводить их снова.</p><button class="cta" data-a="form">Понятно</button></div>'); }

  /* ---------- события ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-a],[data-go],[data-cat],[data-type]');
    if (!b) { if (e.target.classList.contains('veil')) { read(); close(); } return; }
    if (b.dataset.go != null) { location.hash = b.dataset.go ? b.dataset.go + (b.dataset.go === 'zal' && table ? '-' + table : '') : ''; return; }
    if (b.dataset.cat) { document.getElementById('c-' + b.dataset.cat).scrollIntoView(); return; }
    if (b.dataset.type) { read(); if (b.dataset.type === 'delivery' && +S().delivery.min > total()) { toast('Доставка от ' + money(S().delivery.min)); return; } form.type = b.dataset.type; checkout(); return; }
    var a = b.dataset.a, id = b.dataset.id, inCart = !!b.closest('.li');
    if (a === 'inc' || a === 'dec') { change(id, a === 'inc' ? 1 : -1); if (inCart) cart(); }
    else if (a === 'open') dish(id); else if (a === 'close') { read(); close(); } else if (a === 'cart') cart(); else if (a === 'waiter') waiter(); else if (a === 'form') checkout(); else if (a === 'priv') priv();
    else if (a === 'clear' || a === 'done') { carts[mode] = {}; save(); close(); menu(); if (a === 'done') toast('Спасибо! Приятного аппетита'); }
    else if (a === 'copy') { (navigator.clipboard ? navigator.clipboard.writeText(text()) : Promise.reject()).then(function () { toast('Заказ скопирован'); }, function () { toast('Не получилось скопировать'); }); }
  });
  document.addEventListener('error', function (e) { var i = e.target; if (i.tagName === 'IMG' && i.closest('.ph')) i.outerHTML = '<div class="no">' + I.plate + '</div>'; }, true);
  document.addEventListener('submit', function (e) { if (e.target.id === 'ord') { e.preventDefault(); submit(); } });
  document.addEventListener('keydown', function (e) {
    if (!layer.innerHTML) return; if (e.key === 'Escape') { read(); close(); }
    if (e.key === 'Tab') { var f = layer.querySelectorAll('button,a,input,textarea'), a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  });
  function route(keep) {
    var m = location.hash.slice(1).match(/^(zal|dostavka)(?:-([\wа-яё]{1,6}))?$/i); if (!keep) close();
    mode = m ? m[1] : null; if (m && m[2]) table = m[2]; if (mode === 'dostavka' && !S().delivery.on) mode = 'zal';
    if (mode) menu(); else home(); if (!keep) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', function () { route(); });

  /* Сначала показываем меню из файла сайта, затем подменяем свежим с сервера, если он ответил */
  function use(d) { var y = scrollY, first = !D; if (D && JSON.stringify(D) === JSON.stringify(d)) return; D = d; if (layer.innerHTML) { bar(); return; } route(!first); if (!first) window.scrollTo(0, y); }
  var cached = null; try { cached = JSON.parse(localStorage.getItem('av_menu') || 'null'); } catch (e) {}
  if (cached) use(cached); else A.fileMenu().then(function (d) { if (!D) use(d); });
  A.serverMenu().then(function (d) { try { localStorage.setItem('av_menu', JSON.stringify(d)); } catch (e) {} use(d); }).catch(function () {});
})();
