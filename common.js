/* Общие данные и функции сайта и админки кафе «Австралия» */
(function (w) {
  'use strict';
  var API = 'https://avstraliya-admin.sentora-admin-worker.workers.dev';
  var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  if (local && /[?&]api=local/.test(location.search)) API = 'http://127.0.0.1:8801';
  if (local && /[?&]api=file/.test(location.search)) API = 'http://127.0.0.1:9';

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return (Math.round(+n) || 0).toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽'; }
  function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function digits(s) { var d = String(s || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d; return d; }
  function phoneFmt(s) { var d = digits(s); return d.length === 11 ? '+' + d[0] + ' ' + d.slice(1, 4) + ' ' + d.slice(4, 7) + '-' + d.slice(7, 9) + '-' + d.slice(9) : (s || ''); }
  function src(ref) { return !ref ? '' : ref.indexOf('kv:') === 0 ? API + '/m/' + ref.slice(3) : ref; }
  function plural(n, a, b, c) { var m = n % 100, k = n % 10; return m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; }

  function fileMenu() { return fetch('data/catalog.json?t=' + Date.now()).then(function (r) { return r.json(); }); }
  function serverMenu(ms) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, ms || 6000);
    return fetch(API + '/catalog', { cache: 'no-store', signal: ctl.signal })
      .then(function (r) { if (!r.ok) throw new Error('empty'); return r.json(); })
      .finally(function () { clearTimeout(t); });
  }
  w.AV = { API: API, esc: esc, money: money, uid: uid, digits: digits, phoneFmt: phoneFmt, src: src, plural: plural, fileMenu: fileMenu, serverMenu: serverMenu };
})(window);
