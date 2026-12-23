/* Study Hub — a small dependency-free single-page app.
   Content lives in /data. Everything you do is saved in this browser (localStorage). */
(function () {
  'use strict';

  /* ---------------- Storage ---------------- */
  var KEY = 'utb-progress-v1';
  function fresh() { return { cards: {}, answers: {}, mistakes: {}, exams: {}, read: {}, plan: {}, days: [], prefs: {}, session: {} }; }
  var S = (function () {
    var s = fresh();
    try { var raw = localStorage.getItem(KEY); if (raw) s = Object.assign(s, JSON.parse(raw)); } catch (e) {}
    ['prefs', 'session'].forEach(function (k) { if (!s[k]) s[k] = {}; });
    return s;
  })();
  var saveOk = true;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveOk = true; } catch (e) { saveOk = false; }
  }
  // Collapsible weeks and days (Harold, 23 Dec): state kept per key in S.prefs.fold, default open.
  function folded(k) { return !!(S.prefs.fold || {})[k]; }
  function foldBtn(k, label) { var f = folded(k); return '<button class="fold-btn" data-fold="' + k + '" aria-expanded="' + !f + '" aria-label="' + (f ? 'Show ' : 'Hide ') + esc(label) + '"><span>' + (f ? 'Show' : 'Hide') + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'; }
  function foldCls(k) { return folded(k) ? ' is-folded' : ''; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fold]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var k = b.getAttribute('data-fold'), fo = S.prefs.fold = S.prefs.fold || {}, f = !fo[k];
    if (f) fo[k] = 1; else delete fo[k]; save();
    $$('[data-foldt="' + k + '"]').forEach(function (t) { t.classList.toggle('is-folded', f); });
    $$('[data-fold="' + k + '"]').forEach(function (x) { x.setAttribute('aria-expanded', String(!f)); x.querySelector('span').textContent = f ? 'Show' : 'Hide'; x.setAttribute('aria-label', (f ? 'Show' : 'Hide') + x.getAttribute('aria-label').replace(/^(Show|Hide)/, '')); });
  }, true);
  function dayKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function studied() { var t = dayKey(new Date()); if (S.days.indexOf(t) < 0) { S.days.push(t); save(); } }
  function streak() {
    var set = {}; S.days.forEach(function (d) { set[d] = 1; });
    var d = new Date(), n = 0;
    if (!set[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (set[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  /* ---------------- Theme ---------------- */
  function isDark() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function paintTheme() { document.body.setAttribute('data-dark', isDark() ? '1' : '0'); }
  document.getElementById('themeBtn').addEventListener('click', function () {
    var next = isDark() ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('utb-theme', next); } catch (e) {}
    paintTheme();
  });
  paintTheme();

  /* ---------------- Helpers ---------------- */
  var app = document.getElementById('app');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  window.__rich = rich;
  function plain(s) { return String(s || '').replace(/\*\*/g, ''); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function pad(n) { return String(n).padStart(2, '0'); }
  function slug(s) { return plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function clock(s) { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); }
  function meter(p, cls) { return '<div class="meter ' + (cls || '') + '"><span style="width:' + p + '%"></span></div>'; }
  function toast(m) { var t = document.getElementById('toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 1800); }
  var ARROW = '<span class="arrow" aria-hidden="true">→</span>';
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------------- Icons, guide character, illustrations ---------------- */
  var IC = {
    flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 3.5 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.3-5 .2 1.8 1 3 2.2 3.4C11 8.5 11 5 12 2z" fill="currentColor"/><path d="M12 14c.9 1 2 1.8 2 3.4a2 2 0 0 1-4 0c0-1.3.9-2.2 2-3.4z" fill="#fff" opacity=".7"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2L5 13.5h6L10 22l9-12h-6.2z" fill="currentColor"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>',
    cards: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="13" height="15" rx="3" fill="currentColor" opacity=".35"/><rect x="8" y="3" width="13" height="15" rx="3" fill="currentColor"/></svg>',
    target: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="currentColor" opacity=".25"/><circle cx="12" cy="12" r="5.5" fill="currentColor" opacity=".55"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0z" fill="currentColor"/><path d="M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10M17 5h3v1.5a3.5 3.5 0 0 1-3.5 3.5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M10 13.5h4l.6 4H9.4zM7.5 18h9v3h-9z" fill="currentColor"/></svg>',
    plan: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" opacity=".3"/><path d="M8 9l2 2 4-4M8 16h8" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M15 15l5 5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3c3.5 0 6.5 1 7 1.5.5.5 1.5 3.5 1.5 7l-8 8-6.5-6.5z" fill="currentColor" transform="translate(-2 -1)"/><circle cx="15" cy="9" r="2" fill="#fff"/><path d="M6 14l-3 4 3 .5.5 3 4-3" fill="currentColor" opacity=".5"/></svg>'
  };
  /* "Winner", the guide character: a round study buddy with a mortarboard. */
  function mascot(mood, cls) {
    var mouth = mood === 'sad' ? '<path d="M50 80q10-7 20 0" stroke="#1e2340" stroke-width="4" fill="none" stroke-linecap="round"/>'
      : mood === 'wow' ? '<ellipse cx="60" cy="80" rx="7" ry="8" fill="#1e2340"/><ellipse cx="60" cy="83" rx="4" ry="3" fill="#ff7a8a"/>'
      : '<path d="M46 76q14 14 28 0" fill="#1e2340"/><path d="M52 81q8 5 16 0" fill="#ff7a8a"/>';
    var eyes = mood === 'wow' || mood === 'cheer'
      ? '<path d="M38 62q6-8 12 0M70 62q6-8 12 0" stroke="#1e2340" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="44" cy="62" rx="6" ry="7.5" fill="#1e2340"/><ellipse cx="76" cy="62" rx="6" ry="7.5" fill="#1e2340"/><circle cx="46" cy="59" r="2.2" fill="#fff"/><circle cx="78" cy="59" r="2.2" fill="#fff"/>';
    var arms = mood === 'cheer' || mood === 'wow'
      ? '<path d="M18 74q-12-14-6-28" stroke="#ff9f43" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M102 74q12-14 6-28" stroke="#ff9f43" stroke-width="9" fill="none" stroke-linecap="round"/>'
      : '<path d="M18 80q-10 6-8 16" stroke="#ff9f43" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M102 80q10 6 8 16" stroke="#ff9f43" stroke-width="9" fill="none" stroke-linecap="round"/>';
    return '<svg class="mascot ' + (cls || '') + '" viewBox="0 0 120 130" aria-hidden="true">' +
      '<ellipse cx="60" cy="124" rx="34" ry="5" fill="#000" opacity=".12"/>' + arms +
      '<path d="M60 22c26 0 44 20 44 48s-16 50-44 50-44-22-44-50 18-48 44-48z" fill="#ffb84d"/>' +
      '<path d="M60 22c26 0 44 20 44 48 0 6-1 12-3 17-6-26-22-44-41-44S25 61 19 87c-2-5-3-11-3-17 0-28 18-48 44-48z" fill="#ffc96b"/>' +
      '<ellipse cx="60" cy="96" rx="22" ry="16" fill="#fff3dc"/>' +
      '<ellipse cx="32" cy="74" rx="7" ry="4.5" fill="#ff8a7a" opacity=".55"/><ellipse cx="88" cy="74" rx="7" ry="4.5" fill="#ff8a7a" opacity=".55"/>' +
      eyes + mouth +
      '<path d="M22 24l38-16 38 16-38 16z" fill="#2b2f55"/><path d="M38 31v10c0 4 10 8 22 8s22-4 22-8V31L60 40z" fill="#3a3f72"/>' +
      '<path d="M96 25v16" stroke="#ffc531" stroke-width="3" stroke-linecap="round"/><circle cx="96" cy="44" r="4.5" fill="#ffc531"/></svg>';
  }
  function art(c) {
    if (/slt|testing/i.test(c.id)) return '<svg class="art" viewBox="0 0 140 120" aria-hidden="true">' +
      '<circle cx="70" cy="60" r="48" fill="#fff" opacity=".16"/><rect x="30" y="18" width="56" height="80" rx="8" fill="#fff"/>' +
      '<path d="M40 36l5 5 9-10M40 58l5 5 9-10" stroke="#1fb76b" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M41 78l10 10M51 78l-10 10" stroke="#ff5a5f" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="60" y="34" width="18" height="6" rx="3" fill="#1e2340" opacity=".25"/><rect x="60" y="56" width="18" height="6" rx="3" fill="#1e2340" opacity=".25"/><rect x="60" y="80" width="18" height="6" rx="3" fill="#1e2340" opacity=".25"/>' +
      '<circle cx="98" cy="74" r="16" fill="none" stroke="#fff" stroke-width="6"/><path d="M110 86l14 14" stroke="#fff" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M112 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe58a"/></svg>';
    if (/sql/i.test(c.id)) return '<svg class="art" viewBox="0 0 140 120" aria-hidden="true">' +
      '<circle cx="70" cy="60" r="48" fill="#fff" opacity=".16"/><ellipse cx="62" cy="28" rx="34" ry="11" fill="#fff"/><path d="M28 28v56c0 6 15 11 34 11s34-5 34-11V28c0 6-15 11-34 11s-34-5-34-11z" fill="#fff" opacity=".9"/>' +
      '<path d="M28 47c0 6 15 11 34 11s34-5 34-11M28 66c0 6 15 11 34 11s34-5 34-11" stroke="#1e2340" stroke-width="3" fill="none" opacity=".25"/>' +
      '<rect x="78" y="64" width="46" height="30" rx="7" fill="#1e2340"/><text x="101" y="84" text-anchor="middle" font-size="13" font-weight="800" fill="#ffe58a" font-family="monospace">SQL</text>' +
      '<path d="M116 20l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe58a"/></svg>';
    if (/grc/i.test(c.id)) return '<svg class="art" viewBox="0 0 140 120" aria-hidden="true">' +
      '<circle cx="70" cy="60" r="48" fill="#fff" opacity=".16"/><path d="M70 14l38 14v28c0 26-16 44-38 52-22-8-38-26-38-52V28z" fill="#fff" opacity=".95"/>' +
      '<path d="M70 24l28 10v22c0 20-12 34-28 40z" fill="#ffd0d6"/><path d="M54 60l11 11 21-23" stroke="#1e2340" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M16 28l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe58a"/><circle cx="124" cy="96" r="5" fill="#fff" opacity=".6"/></svg>';
    if (/btl|bank-tech/i.test(c.id)) return '<svg class="art" viewBox="0 0 140 120" aria-hidden="true">' +
      '<circle cx="70" cy="60" r="48" fill="#fff" opacity=".16"/><rect x="34" y="22" width="72" height="20" rx="6" fill="#fff"/><rect x="34" y="48" width="72" height="20" rx="6" fill="#fff"/><rect x="34" y="74" width="72" height="20" rx="6" fill="#fff"/>' +
      '<circle cx="92" cy="32" r="3.5" fill="#1fb76b"/><circle cx="92" cy="58" r="3.5" fill="#ffc531"/><circle cx="92" cy="84" r="3.5" fill="#1fb76b"/><rect x="42" y="29" width="28" height="6" rx="3" fill="#1e2340" opacity=".25"/><rect x="42" y="55" width="22" height="6" rx="3" fill="#1e2340" opacity=".25"/><rect x="42" y="81" width="30" height="6" rx="3" fill="#1e2340" opacity=".25"/>' +
      '<path d="M70 94v12M50 106h40" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M16 26l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe58a"/></svg>';
    if (/pe|effect/i.test(c.id)) return '<svg class="art" viewBox="0 0 140 120" aria-hidden="true">' +
      '<circle cx="70" cy="62" r="46" fill="#fff" opacity=".18"/><circle cx="70" cy="62" r="34" fill="#fff" opacity=".28"/><circle cx="70" cy="62" r="21" fill="#fff" opacity=".55"/><circle cx="70" cy="62" r="9" fill="#fff"/>' +
      '<path d="M70 62l44-38" stroke="#1e2340" stroke-width="4" stroke-linecap="round"/><path d="M114 24l-2 12 10-6z" fill="#ffc531"/><path d="M106 20l10 2-2 10z" fill="#ffc531"/>' +
      '<path d="M16 26l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe58a"/><path d="M118 92l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></svg>';
    return '<svg class="art" viewBox="0 0 140 120" aria-hidden="true">' +
      '<rect x="22" y="14" width="96" height="92" rx="12" fill="#fff" opacity=".95"/><rect x="52" y="6" width="36" height="16" rx="6" fill="#1e2340"/>' +
      '<rect x="34" y="36" width="44" height="10" rx="5" fill="#6c8cff"/><rect x="50" y="54" width="52" height="10" rx="5" fill="#ffb84d"/><rect x="40" y="72" width="34" height="10" rx="5" fill="#1fb76b"/><rect x="66" y="90" width="38" height="8" rx="4" fill="#f2456b" opacity=".85"/>' +
      '<path d="M30 36v62" stroke="#1e2340" stroke-width="2" opacity=".2"/>' +
      '<path d="M12 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffe58a"/><circle cx="128" cy="20" r="5" fill="#fff" opacity=".6"/></svg>';
  }
  function tint(col) { return '--course:' + col + ';--course-dark:color-mix(in srgb,' + col + ' 72%,#000);--course-soft:color-mix(in srgb,' + col + ' 14%,var(--surface))'; }

  /* ---------------- XP, levels, daily goal ---------------- */
  var GOAL = 60;
  function lvlStart(n) { return 50 * n * (n - 1); }
  function level(xp) { var n = 1; while (xp >= lvlStart(n + 1)) n++; return n; }
  function todayXP() { return (S.xpDay || {})[dayKey(new Date())] || 0; }
  if (S.xp == null) {
    var seed = 0; Object.keys(S.answers).forEach(function (k) { seed += S.answers[k].c * 10; });
    Object.keys(S.cards).forEach(function (c) { Object.keys(S.cards[c]).forEach(function (i) { if (S.cards[c][i] === 'k') seed += 3; }); });
    Object.keys(S.read).forEach(function (c) { seed += Object.keys(S.read[c]).length * 15; });
    S.xp = seed; S.xpDay = {}; save();
  }
  function hud(bump) {
    var h = document.getElementById('hud'); if (!h) return;
    h.innerHTML = '<span class="pill flame" title="Day streak">' + IC.flame + streak() + '</span>' +
      '<span class="pill xp" title="Total XP">' + IC.bolt + S.xp + '</span>' +
      '<span class="pill lvl" title="Level">' + IC.star + 'Lv ' + level(S.xp) + '</span>';
    if (bump) { var p = h.querySelector('.pill.xp'); p.classList.add('bump'); }
  }
  function addXP(n, from) {
    var before = level(S.xp), wasGoal = todayXP() >= GOAL;
    S.xp += n; S.xpDay = S.xpDay || {}; var t = dayKey(new Date()); S.xpDay[t] = (S.xpDay[t] || 0) + n; save(); hud(true);
    if (from && from.getBoundingClientRect) {
      var r = from.getBoundingClientRect(), d = document.createElement('div');
      d.className = 'xp-pop'; d.textContent = '+' + n + ' XP'; d.style.left = (r.left + r.width / 2 - 34) + 'px'; d.style.top = (r.top - 4) + 'px';
      document.body.appendChild(d); setTimeout(function () { d.remove(); }, 1000);
    }
    var after = level(S.xp);
    if (after > before) levelUp(after);
    else if (!wasGoal && todayXP() >= GOAL) { confetti(); toast('Daily goal reached!'); }
  }
  function levelUp(n) {
    confetti(160);
    var d = document.createElement('div'); d.className = 'levelup';
    d.innerHTML = '<div class="box">' + mascot('cheer', 'lg') + '<div class="eyebrow" style="color:var(--brand)">Level up</div><div class="display">Level ' + n + '</div><p class="muted" style="font-weight:700">Keep it going. Every question makes you sharper.</p><button class="btn btn-ink btn-lg" style="width:100%">Continue</button></div>';
    d.onclick = function (e) { if (e.target === d || e.target.closest('button')) d.remove(); };
    document.body.appendChild(d);
  }
  function confetti(count) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.getElementById('confetti'); if (!cv) return;
    var cx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, cols = ['#6c4cf5', '#ffc531', '#1fb76b', '#f2456b', '#2fb3f0', '#ff8a1f'];
    var P = []; for (var i = 0; i < (count || 110); i++) P.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4, r: Math.random() * 6 + 4, c: cols[i % 6], a: Math.random() * 6, va: (Math.random() - .5) * .3 });
    var start = performance.now();
    (function tick(now) {
      cx.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.vy += .45; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.a); cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore(); });
      if (now - start < 2600) requestAnimationFrame(tick); else cx.clearRect(0, 0, W, H);
    })(start);
  }

  /* ---------------- Data ---------------- */
  var INDEX, GUIDE, C = {};
  function getJSON(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' (' + r.status + ')'); return r.json(); }); }
  function load() {
    var ttP = getJSON('data/timetable.json').then(function (t) { TT = t; }, function () {});
    return Promise.all([ttP, Promise.all([getJSON('data/courses.json'), getJSON('data/guide.json')]).then(function (r) {
      INDEX = r[0]; GUIDE = r[1];
      return Promise.all(INDEX.courses.map(function (c) { return getJSON(c.file).then(function (f) { C[c.id] = Object.assign({}, c, f); return c.slides ? getJSON(c.slides).then(function (d) { C[c.id].slideData = d; }, function () {}) : null; }); }));
    })]);
  }
  function courses() { return INDEX.courses.map(function (c) { return C[c.id]; }); }

  /* ---------------- Progress maths ---------------- */
  function stats(c) {
    var cs = S.cards[c.id] || {}, known = 0;
    c.flashcards.forEach(function (_, i) { if (cs[i] === 'k') known++; });
    var tried = 0, solved = 0, right = 0, total = 0;
    c.questions.forEach(function (q) { var a = S.answers[q.id]; if (a) { tried++; if (a.c) solved++; right += a.c; total += a.c + a.w; } });
    var mistakes = c.questions.filter(function (q) { return S.mistakes[q.id]; }).length;
    var exams = S.exams[c.id] || [];
    var best = exams.filter(function (e) { return e.total >= 20; }).reduce(function (m, e) { return Math.max(m, pct(e.score, e.total)); }, 0);
    var mods = (c.keypoints || []).length, rm = S.read[c.id] || {};
    var read = (c.keypoints || []).filter(function (m) { return rm[slug(m.title)]; }).length;
    var mastery = Math.round(pct(read, mods) * .15 + pct(known, c.flashcards.length) * .3 + pct(solved, c.questions.length) * .35 + best * .2);
    return { known: known, cards: c.flashcards.length, tried: tried, solved: solved, qn: c.questions.length, acc: pct(right, total), answered: total, mistakes: mistakes, exams: exams, best: best, read: read, mods: mods, mastery: mastery };
  }
  function secStats(c) {
    var o = {};
    Object.keys(c.sections).forEach(function (k) { o[k] = { r: 0, t: 0, n: 0 }; });
    c.questions.forEach(function (q) { var s = o[q.section], a = S.answers[q.id]; if (!s) return; s.n++; if (a) { s.r += a.c; s.t += a.c + a.w; } });
    return o;
  }

  /* ---------------- Block rendering (full notes, examples, cheat sheet) ---------------- */
  function sections(blocks) {
    var lv = blocks.filter(function (b) { return /^h[123]$/.test(b.type); }).map(function (b) { return +b.type[1]; });
    var top = lv.length ? Math.min.apply(null, lv) : 1, out = [], cur = null;
    blocks.forEach(function (b) {
      if (b.type === 'h' + top) { cur = { id: slug(b.text), title: b.text, blocks: [], top: top }; out.push(cur); }
      else { if (!cur) { cur = { id: 'intro', title: 'Introduction', blocks: [], top: top }; out.push(cur); } cur.blocks.push(b); }
    });
    return out;
  }
  function blocksHTML(blocks, top, gl) {
    var rich = gl ? rg : window.__rich;
    var lab = { key: 'Key idea', tip: 'Exam tip', warn: 'Watch out', ex: 'Example' };
    return blocks.map(function (b) {
      if (/^h[123]$/.test(b.type)) { var l = Math.min(4, +b.type[1] - (top || 1) + 2); return '<h' + l + '>' + rich(b.text) + '</h' + l + '>'; }
      if (b.type === 'p') return '<p>' + rich(b.text) + '</p>';
      if (b.type === 'b') return '<ul>' + b.items.map(function (i) { return '<li>' + rich(i) + '</li>'; }).join('') + '</ul>';
      if (b.type === 'n') return '<ol>' + b.items.map(function (i) { return '<li>' + rich(i) + '</li>'; }).join('') + '</ol>';
      if (b.type === 'table') {
        var head = b.header.some(Boolean) ? '<thead><tr>' + b.header.map(function (h) { return '<th>' + rich(h) + '</th>'; }).join('') + '</tr></thead>' : '';
        return '<div class="tablewrap"><table>' + head + '<tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + rich(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      }
      if (lab[b.type]) return '<div class="note ' + b.type + '"><span class="lab">' + lab[b.type] + '</span>' + rich(b.text) + '</div>';
      return '';
    }).join('');
  }
  function docHTML(blocks) {
    return '<article class="doc">' + sections(blocks).map(function (s) { return '<h2 id="d-' + s.id + '">' + rich(s.title) + '</h2>' + blocksHTML(s.blocks, s.top); }).join('') + '</article>';
  }

  /* ---------------- Glossary: tap or hover a dotted term to see its meaning ---------------- */
  var GL = null, GU = {};
  function buildGloss(c) {
    var seen = {}, list = [];
    function add(t, m, label) {
      t = String(t).replace(/\s*\(.*?\)\s*/g, ' ').trim();
      t.split(/\s*\/\s*/).forEach(function (part) {
        var k = part.toLowerCase();
        if (part.length < 3 || /^(project|operations|style|values|strengths|specific|measurable|achievable|relevant|urgent|important|green|red|amber|monitor|habit|routine|reward|cue|passive|aggressive|hybrid|efficiency|effectiveness|friction|willpower|contingency|dependency|start tiny|open question|paraphrase)$/i.test(part) || /\.\.\.|\d+(th|st)?\b.*constraint|exit deliverable|rule|steps|timing|length|^how |^who |vs |^max |^every|^most-used|^the /i.test(part) || seen[k]) return;
        seen[k] = 1; list.push({ k: k, t: part, m: m, label: label || t });
      });
    }
    (GUIDE.acronymGroups || []).forEach(function (g) { if (g.course === c.id) g.items.forEach(function (a) { add(a.term, a.meaning, a.term); }); });
    c.flashcards.forEach(function (f) { add(f.term, f.meaning, f.term); });
    list.sort(function (a, b) { return b.t.length - a.t.length; });
    var map = {}; list.forEach(function (x) { map[x.k] = x; });
    var re = new RegExp('(^|[^A-Za-z0-9-])(' + list.map(function (x) { return esc(x.t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')(?![A-Za-z0-9-])', 'gi');
    return { re: re, map: map, list: list };
  }
  function gloss(html, used) {
    if (!GL || !GL.list.length) return html;
    used = used || GU;
    return html.split(/(<[^>]+>)/).map(function (part) {
      if (part.charAt(0) === '<') return part;
      return part.replace(GL.re, function (all, pre, m) {
        var k = m.toLowerCase().replace(/&amp;/g, '&'); if (used[k] || !GL.map[k]) return all; used[k] = 1;
        return pre + '<span class="gl" tabindex="0" role="button" data-gk="' + esc(k) + '">' + m + '</span>';
      });
    }).join('');
  }
  function rg(s) { return gloss(rich(s)); }
  var pop = document.createElement('div'); pop.className = 'glpop'; pop.setAttribute('role', 'tooltip'); document.body.appendChild(pop);
  function showPop(el) {
    var x = GL && GL.map[el.getAttribute('data-gk')]; if (!x) return;
    pop.innerHTML = '<b>' + esc(x.label) + '</b>' + rich(x.m); pop.classList.add('show');
    var r = el.getBoundingClientRect(), w = Math.min(320, innerWidth - 24);
    pop.style.width = w + 'px';
    var left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
    pop.style.left = left + 'px';
    var top = r.bottom + 8; if (top + pop.offsetHeight > innerHeight - 12) top = r.top - pop.offsetHeight - 8;
    pop.style.top = top + 'px';
  }
  function hidePop() { pop.classList.remove('show'); }
  document.addEventListener('mouseover', function (e) { var g = e.target.closest && e.target.closest('.gl'); if (g) showPop(g); });
  document.addEventListener('mouseout', function (e) { if (e.target.closest && e.target.closest('.gl')) hidePop(); });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('gl')) showPop(e.target); });
  document.addEventListener('click', function (e) { var g = e.target.closest && e.target.closest('.gl'); if (g) { e.stopPropagation(); showPop(g); } else hidePop(); }, true);
  window.addEventListener('scroll', hidePop, { passive: true });

  /* ---------------- Summary (complete notes) ---------------- */
  function summary(c, el) {
    var secs = sections(c.notes);
    el.innerHTML = '<div class="intro-card"><div><span class="eyebrow">Complete summary</span><p>Everything from the slides, written out in plain words. Read this and you have covered what the exam needs. <strong>Dotted words</strong> are key terms: tap or hover for the meaning.</p></div>' + mascot('happy', 'sm') + '</div>' +
      '<div class="chips toc">' + secs.map(function (s, i) { return '<a class="chip" href="#" data-jump="d-' + s.id + '">' + pad(i + 1) + ' · ' + esc(plain(s.title).replace(/^Module \d+[:.]?\s*/i, '')) + '</a>'; }).join('') + '</div>' +
      '<article class="doc">' + secs.map(function (s) { GU = {}; return '<h2 id="d-' + s.id + '">' + rich(s.title) + '</h2>' + blocksHTML(s.blocks, s.top, true); }).join('') + '</article>';
    app.onclick = function (e) { var j = e.target.closest('[data-jump]'); if (j) { e.preventDefault(); var t = document.getElementById(j.getAttribute('data-jump')); if (t) t.scrollIntoView({ behavior: 'smooth' }); } };
  }

  /* ---------------- Lecture slides ---------------- */
  function slides(c, el, query) {
    var D = c.slideData;
    if (!D) { el.innerHTML = '<div class="empty">' + mascot('sad', 'sm') + '<p class="h2">No slides for this course yet</p></div>'; return; }
    var P = (S.prefs[c.id] = S.prefs[c.id] || {}), seen = (S.seen = S.seen || {})[c.id] = (S.seen[c.id] || {});
    var n = +query.get('s') || 0, sec = query.get('g');
    if (!n && sec) D.groups.some(function (g) { if (g.section === sec) { n = g.from; return true; } });
    if (!n) n = P.slide || 1;
    var N = D.slides.length;
    function grp(k) { for (var i = 0; i < D.groups.length; i++) if (k >= D.groups[i].from && k <= D.groups[i].to) return i; return 0; }
    function draw() {
      n = Math.max(1, Math.min(N, n)); P.slide = n;
      if (!seen[n]) { seen[n] = 1; S.xp++; var t = dayKey(new Date()); S.xpDay[t] = (S.xpDay[t] || 0) + 1; hud(); }
      save();
      var s = D.slides[n - 1], gi = grp(n), g = D.groups[gi], cnt = Object.keys(seen).length;
      GU = {};
      el.innerHTML = '<div class="lect">' +
        '<aside class="lect-nav"><div class="eyebrow" style="margin-bottom:8px">Chapters · <span class="num">' + cnt + '/' + N + ' seen</span></div>' + meter(pct(cnt, N)) +
        '<div style="height:10px"></div>' + D.groups.map(function (x, i) {
          var c2 = 0; for (var k = x.from; k <= x.to; k++) if (seen[k]) c2++;
          return '<a href="#" data-s="' + x.from + '" class="' + (i === gi ? 'on' : '') + (c2 === x.to - x.from + 1 ? ' done' : '') + '"><span class="n">' + (c2 === x.to - x.from + 1 ? '✓' : (i + 1)) + '</span><span>' + esc(x.title) + '<small>' + c2 + '/' + (x.to - x.from + 1) + ' slides</small></span></a>';
        }).join('') + '</aside>' +
        '<div class="lect-main"><div class="slide-top"><span class="eyebrow" style="color:var(--course)">' + esc(g.title) + '</span>' +
        '<select class="gsel" id="sGroup" aria-label="Chapter">' + D.groups.map(function (x, i) { return '<option value="' + x.from + '"' + (i === gi ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select><span class="num small muted" style="font-weight:800">Slide ' + n + ' of ' + N + '</span></div>' +
        '<figure class="slide" id="slideFig"><img src="' + s.img + '" alt="Slide ' + n + ': ' + esc(s.title) + '" width="1200" height="675" decoding="async"></figure>' +
        '<div class="slide-ctrl"><button class="btn" id="sPrev"' + (n > 1 ? '' : ' disabled') + '>← Previous</button><input type="range" id="sRange" min="1" max="' + N + '" value="' + n + '" aria-label="Go to slide"><button class="btn btn-course" id="sNext"' + (n < N ? '' : ' disabled') + '>Next →</button></div>' +
        '<div class="thumbs">' + (function () { var h = ''; for (var k = g.from; k <= g.to; k++) h += '<button data-s="' + k + '" class="' + (k === n ? 'on' : '') + (seen[k] ? ' seen' : '') + '" aria-label="Slide ' + k + '"><img src="' + D.slides[k - 1].img + '" alt="" loading="lazy"></button>'; return h; })() + '</div>' +
        '<section class="lect-notes"><span class="eyebrow">Lecture notes for this slide</span><h3 class="h3">' + esc(s.title) + '</h3>' +
        (s.text.length ? '<ul>' + s.text.map(function (t) { return '<li>' + gloss(esc(t)) + '</li>'; }).join('') + '</ul>' : '<p class="muted">This slide is mostly visual. Look at the picture above.</p>') +
        (g.section ? '<div class="row" style="margin-top:12px"><a class="btn btn-sm" href="#/course/' + c.id + '/keypoints">Key points</a><a class="btn btn-sm" href="#/course/' + c.id + '/quiz?section=' + g.section + '&new=1">Quiz me on this module</a></div>' : '') + '</section></div></div>';
      var th = $('.thumbs .on'); if (th) th.scrollIntoView({ block: 'nearest', inline: 'center' });
      if (n < N) { var im = new Image(); im.src = D.slides[n].img; }
    }
    function go2(k) { n = k; draw(); var f = $('#slideFig'); if (f && f.getBoundingClientRect().top < 60) f.scrollIntoView({ block: 'start' }); }
    app.onclick = function (e) {
      var b = e.target.closest('[data-s]'); if (b) { e.preventDefault(); return go2(+b.getAttribute('data-s')); }
      if (e.target.closest('#sPrev')) return go2(n - 1);
      if (e.target.closest('#sNext')) return go2(n + 1);
    };
    app.onchange = function (e) { if (e.target.id === 'sRange' || e.target.id === 'sGroup') go2(+e.target.value); };
    function key(e) { if (e.target.matches('input,textarea')) return; if (e.key === 'ArrowRight') go2(n + 1); else if (e.key === 'ArrowLeft') go2(n - 1); }
    var tx = null;
    function ts(e) { if (e.target.closest('#slideFig')) tx = e.touches[0].clientX; }
    function te(e) { if (tx == null) return; var dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) go2(n + (dx < 0 ? 1 : -1)); }
    document.addEventListener('keydown', key); document.addEventListener('touchstart', ts, { passive: true }); document.addEventListener('touchend', te);
    cleanup = function () { document.removeEventListener('keydown', key); document.removeEventListener('touchstart', ts); document.removeEventListener('touchend', te); };
    draw();
  }

  /* ---------------- Glossary tab ---------------- */
  function glossary(c, el) {
    var terms = c.flashcards.slice().sort(function (a, b) { return a.term.localeCompare(b.term); });
    var groups = (GUIDE.acronymGroups || []).filter(function (g) { return g.course === c.id; });
    function draw(f) {
      f = (f || '').toLowerCase();
      var list = terms.filter(function (t) { return !f || (t.term + ' ' + t.meaning).toLowerCase().indexOf(f) >= 0; });
      $('#glList').innerHTML = (list.length ? list.map(function (t) { return '<div class="gitem"><b>' + esc(t.term) + '</b><p>' + rich(t.meaning) + '</p></div>'; }).join('') : '<p class="muted">No terms match.</p>');
    }
    el.innerHTML = '<div class="gl-wrap"><div><div class="section-head"><h2 class="h2">Key terms A to Z</h2><span class="small muted" style="font-weight:700">' + terms.length + ' terms</span></div>' +
      '<input class="bigsearch" id="glf" type="search" placeholder="Filter terms, e.g. risk" aria-label="Filter terms" style="margin-bottom:16px"><div class="glist" id="glList"></div></div>' +
      '<aside><div class="section-head"><h2 class="h2">Acronyms by topic</h2></div>' + acronymHTML(groups) + '</aside></div>';
    $('#glf').oninput = function (e) { draw(e.target.value); };
    draw('');
  }
  function acronymHTML(groups) {
    return groups.map(function (g) {
      return '<div class="acro"><div class="acro-h">' + esc(g.topic) + '</div>' + g.items.map(function (a) { return '<div class="acro-row"><b>' + esc(a.term) + '</b><span>' + esc(a.meaning) + '</span></div>'; }).join('') + '</div>';
    }).join('');
  }

  /* ---------------- Quick Q&A: direct questions with options ---------------- */
  function qa2(c, el) { quickqa(c, el, null, null, 2); }
  /* Quick Q&A and QA 2: one question at a time. Pick an option: a tick if right, the right answer if wrong.
     Then a tap anywhere moves on. Back and Continue stay available. */
  function quickqa(c, el, q0, s0, kind) {
    var two = kind === 2, SK = two ? 'qa2Sec' : 'qaSec';
    var all = two ? (c.qa2 || []).map(function (x) { return { q: x.q, a: x.o[x.a], o: x.o, section: x.section }; }) : (c.qa || []);
    var P = (S.prefs[c.id] = S.prefs[c.id] || {});
    var sec = P[SK] || 'all', MK = SK + 'Mode', ans = P[MK] === 'answer', ids, pos, picked, opts;
    function start() {
      ids = []; all.forEach(function (x, i) { if (sec === 'all' || x.section === sec) ids.push(i); });
      pos = 0; picked = {}; opts = {};
    }
    function optsFor(i) { return opts[i] || (opts[i] = all[i].o ? all[i].o.slice() : shuffle([all[i].a].concat(all[i].w || []))); }
    function isRight(i) { return picked[i] != null && optsFor(i)[picked[i]] === all[i].a; }
    function draw() {
      var box = $('#qaBox');
      var done = ids.filter(function (i) { return picked[i] != null; }).length, right = ids.filter(isRight).length;
      $('#qaScore').textContent = done ? right + ' of ' + done + ' right' : ids.length + (ids.length === 1 ? ' question' : ' questions');
      if (!ids.length) { box.innerHTML = '<p class="muted">No questions in this section.</p>'; return; }
      if (pos >= ids.length) {
        var miss = ids.filter(function (i) { return !isRight(i); });
        box.innerHTML = '<div class="qa-card qa-end"><div class="eyebrow">Finished</div><div class="qa-big">' + right + ' / ' + ids.length + '</div><p>' + (right === ids.length ? 'Perfect score.' : pct(right, ids.length) >= 70 ? 'Good work. Go again to lock in the ones you missed.' : 'Go again: the right answers stick with practice.') + '</p>' +
          '<button class="btn btn-ink" id="qaAgain">Start again</button></div>' +
          (miss.length ? '<div class="qa-miss"><div class="eyebrow">' + (ans ? 'Answers to the ones you missed' : 'The ones you missed') + '</div>' + miss.map(function (i) {
            var o = optsFor(i), p = picked[i];
            return '<div class="qa-mi"><div class="qa-mq">' + rich(all[i].q) + '</div>' + (p != null ? '<div class="qa-mw">' + IC.x + ' ' + rich(o[p]) + '</div>' : '<div class="qa-mw">Not answered</div>') + '<div class="qa-mr">' + IC.check + ' ' + rich(all[i].a) + '</div></div>';
          }).join('') + '</div>' : '');
        return;
      }
      var i = ids[pos], x = all[i], o = optsFor(i), p = picked[i], ok = isRight(i);
      box.innerHTML = '<div class="qa-card"><div class="qmeta">Question ' + (pos + 1) + ' of ' + ids.length + (c.sections[x.section] ? ' · ' + esc(c.sections[x.section]) : '') + '</div>' + meter(pct(pos + (p != null ? 1 : 0), ids.length), 'ink') +
        '<h2 class="qtext">' + rich(x.q) + '</h2><div class="opts">' + o.map(function (t, k) {
          var cls = p == null ? '' : ans ? (k === p ? ' sel' : '') : (t === x.a ? ' right' : (k === p ? ' wrong' : ''));
          return '<button class="opt' + cls + '" data-qo="' + k + '"' + (p != null && !ans ? ' aria-disabled="true"' : '') + '><span class="l">' + 'ABCD'.charAt(k) + '</span><span>' + rich(t) + '</span></button>';
        }).join('') + '</div>' +
        (p != null && !ans ? '<div class="qa-fb ' + (ok ? 'ok' : 'no') + '">' + (ok ? IC.check + ' <b>Correct!</b>' : IC.x + ' <b>Right answer: ' + 'ABCD'.charAt(o.indexOf(x.a)) + '.</b> ' + rich(x.a)) + '<span class="qa-tap">Tap anywhere to continue</span></div>' : '') +
        '<div class="qfoot"><button class="btn" id="qaPrev"' + (pos ? '' : ' disabled') + '>← Back</button><button class="btn btn-ink" id="qaNext">' + (pos === ids.length - 1 ? 'Finish' : 'Continue') + ' ' + ARROW + '</button></div></div>';
    }
    el.innerHTML = '<div class="qwrap qa-wrap"><div class="qa-tools"><select id="qaSel" class="qa-sel" aria-label="Section"><option value="all">All sections</option>' + Object.keys(c.sections).sort().map(function (k) { return '<option value="' + k + '">' + k + '. ' + esc(c.sections[k]) + '</option>'; }).join('') + '</select>' +
      '<div class="seg" role="group" aria-label="Mode"><button class="' + (ans ? '' : 'on') + '" data-qm="practice">Practice</button><button class="' + (ans ? 'on' : '') + '" data-qm="answer">Answer mode</button></div><span class="small" style="font-weight:800" id="qaScore"></span><button class="chip" id="qaReset">Start again</button></div>' +
      '<p class="small muted" style="margin:0 0 12px;font-weight:700">' + (ans ? 'Answer mode: pick and it moves on. Your score and the right answers show at the end. ' : 'Practice: pick an answer to see if you got it, then tap anywhere to go on. ') + (two ? 'QA 2 · “Which of the following best describes…?” and “Which term matches this description…?”' : 'Quick Q&amp;A · short, direct questions on the basic facts') + '</p><div id="qaBox"></div></div>';
    $('#qaSel').value = sec;
    function choose(n) {
      picked[ids[pos]] = n; draw(); focusView();
      if (ans) { var at = pos; setTimeout(function () { if (pos === at && document.body.contains(el)) go(1); }, 260); }
    }
    /* While answering, keep the course header scrolled away: the view starts at the section picker. At the end, go back to the top. */
    function focusView() { focusOn($('.qa-tools')); }
    function go(d) { pos = Math.max(0, Math.min(ids.length, pos + d)); draw(); if (pos >= ids.length) window.scrollTo(0, 0); else focusView(); }
    app.onclick = function (e) {
      var t = e.target, b;
      if (t.closest('#qaSel')) return;
      if (t.closest('#qaReset') || t.closest('#qaAgain')) { start(); return draw(); }
      if (t.closest('#qaPrev')) return go(-1);
      if (t.closest('#qaNext')) return go(1);
      if ((b = t.closest('[data-qm]'))) { P[MK] = b.getAttribute('data-qm'); save(); return quickqa(c, el, q0, s0, kind); }
      if ((b = t.closest('[data-qo]')) && (ans || picked[ids[pos]] == null)) { return choose(+b.getAttribute('data-qo')); }
      if (!ans && pos < ids.length && picked[ids[pos]] != null && !t.closest('.qa-tools,a,input,select')) return go(1);
    };
    function key(e) {
      if (!document.body.contains(el) || !$('#qaBox') || e.target.matches('input,textarea,select')) return;
      var k = e.key.toUpperCase(), n = 'ABCD'.indexOf(k); if (n < 0) n = '1234'.indexOf(k);
      if (pos < ids.length && n >= 0 && (ans || picked[ids[pos]] == null)) choose(n);
      else if (e.key === 'Enter' || e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
    }
    document.addEventListener('keydown', key); document.addEventListener('click', tapOutside); cleanup = function () { document.removeEventListener('keydown', key); document.removeEventListener('click', tapOutside); };
    $('#qaSel').onchange = function (e) { sec = P[SK] = e.target.value; save(); start(); draw(); };
    start(); draw();
  }

  /* ---------------- Match game ---------------- */
  function match(c, el) {
    var P = (S.prefs[c.id] = S.prefs[c.id] || {});
    var pool = c.flashcards.filter(function (f) { return f.meaning.length <= 140; });
    var ROUNDS = 3, PAIRS = 5, round = 0, t0 = 0, timer = null, sel = null, left = 0, misses = 0;
    function short(m) { m = plain(m); var i = m.indexOf('. '); return i > 20 && i < 110 ? m.slice(0, i + 1) : m; }
    function start() {
      el.innerHTML = '<div class="match-intro">' + mascot('cheer') + '<div><span class="eyebrow">Match game</span><h2 class="display" style="font-size:2rem">Match the term to its meaning</h2>' +
        '<p class="lede">' + ROUNDS + ' rounds of ' + PAIRS + ' pairs. Be quick: the clock is running. Each pair earns 2 XP.</p>' +
        (P.matchBest ? '<p class="small" style="font-weight:800">Your best time: <span class="num">' + clock(P.matchBest) + '</span></p>' : '') +
        '<button class="btn btn-ink btn-lg" id="mStart">Start ' + ARROW + '</button></div></div>';
    }
    function deal() {
      var set = shuffle(pool).slice(0, PAIRS); left = PAIRS; sel = null;
      var L = shuffle(set.map(function (f, i) { return { i: i, h: '<b>' + esc(f.term) + '</b>' }; }));
      var Rr = shuffle(set.map(function (f, i) { return { i: i, h: esc(short(f.meaning)) }; }));
      el.innerHTML = '<div class="match"><div class="qbar"><span class="timer" id="mClock">' + clock((Date.now() - t0) / 1000) + '</span><span class="small muted" style="font-weight:800">Round ' + (round + 1) + ' of ' + ROUNDS + '</span><span class="spacer"></span><span class="small muted num" style="font-weight:800">' + misses + ' misses</span>' +
        '<div style="flex-basis:100%">' + meter(pct(round, ROUNDS), 'ink') + '</div></div>' +
        '<div class="mgrid"><div class="mcol">' + L.map(function (x) { return '<button class="mt term" data-side="L" data-i="' + x.i + '">' + x.h + '</button>'; }).join('') + '</div>' +
        '<div class="mcol">' + Rr.map(function (x) { return '<button class="mt" data-side="R" data-i="' + x.i + '">' + x.h + '</button>'; }).join('') + '</div></div></div>';
    }
    function done() {
      clearInterval(timer); timer = null;
      var secs = Math.round((Date.now() - t0) / 1000), best = !P.matchBest || secs < P.matchBest;
      if (best) P.matchBest = secs; save();
      confetti(best ? 140 : 70);
      el.innerHTML = '<div class="result">' + mascot('cheer') + '<div><div class="eyebrow">' + (best ? 'New best time!' : 'All matched!') + '</div><div class="score">' + clock(secs) + '</div>' +
        '<div class="earned"><span class="pill" style="color:var(--good)">' + IC.check + (ROUNDS * PAIRS) + ' pairs</span><span class="pill" style="color:var(--bad)">' + misses + ' misses</span><span class="pill xp">' + IC.bolt + '+' + (ROUNDS * PAIRS * 2) + ' XP</span></div>' +
        '<div class="row"><button class="btn btn-ink" id="mStart">Play again ' + ARROW + '</button><a class="btn" href="#/course/' + c.id + '/flashcards">Flashcards</a></div></div></div>';
    }
    app.onclick = function (e) {
      if (e.target.closest('#mStart')) { round = 0; misses = 0; t0 = Date.now(); clearInterval(timer); timer = setInterval(function () { var k = $('#mClock'); if (k) k.textContent = clock((Date.now() - t0) / 1000); }, 500); studied(); return deal(); }
      var b = e.target.closest('.mt'); if (!b || b.classList.contains('gone')) return;
      if (!sel || sel.getAttribute('data-side') === b.getAttribute('data-side')) { if (sel) sel.classList.remove('sel'); sel = b; b.classList.add('sel'); return; }
      var a = sel; sel = null; a.classList.remove('sel');
      if (a.getAttribute('data-i') === b.getAttribute('data-i')) {
        a.classList.add('ok'); b.classList.add('ok'); addXP(2, b);
        setTimeout(function () { a.classList.add('gone'); b.classList.add('gone'); }, 350);
        if (--left === 0) setTimeout(function () { round++; if (round >= ROUNDS) done(); else deal(); }, 600);
      } else { misses++; a.classList.add('no'); b.classList.add('no'); setTimeout(function () { a.classList.remove('no'); b.classList.remove('no'); }, 450); }
    };
    cleanup = function () { clearInterval(timer); };
    start();
  }

  /* ---------------- Router ---------------- */
  var cleanup = null;
  /* Scroll so a quiz starts just under the top bar, keeping the course header out of view while answering. */
  function focusOn(node) { var bar = $('.topbar'); if (node) window.scrollTo(0, Math.max(0, node.getBoundingClientRect().top + window.pageYOffset - (bar ? bar.offsetHeight : 0) - 8)); }
  /* Clicks on blank space outside #app (page margins) count as a tap inside the quiz. */
  function tapOutside(e) { if (!e.target.isConnected || app.contains(e.target) || e.target.closest('a,button,input,select,textarea,header,nav,.glpop,.dock')) return; if (app.onclick) app.onclick({ target: app }); }
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    app.onclick = null; app.onchange = null; app.oninput = null;
    var h = location.hash.replace(/^#/, '') || '/', parts = h.split('?');
    var path = parts[0].split('/').filter(Boolean), q = new URLSearchParams(parts[1] || '');
    var nav = path[0] || 'home';
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === nav); });
    document.documentElement.setAttribute('style', ''); document.body.classList.remove('quiz-on'); GL = null; hidePop(); hud(); $$('.levelup').forEach(function (x) { x.remove(); });
    if (!path.length) return home();
    if (path[0] === 'course' && C[path[1]]) return course(C[path[1]], path[2] || 'overview', q);
    if (path[0] === 'plan') return plan();
    if (path[0] === 'tips') return tips();
    if (path[0] === 'timetable') return timetable(q);
    if (path[0] === 'search') return search(q.get('q') || '');
    if (path[0] === 'forecast') return forecast(path[1] || 'overview', q, path[2], path[3]);
    view('<div class="empty">' + mascot('sad', 'sm') + '<p class="h2">Page not found</p><a class="link" href="#/">Back to the dashboard</a></div>');
  }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function view(html, keepScroll) { app.innerHTML = html; if (!keepScroll) window.scrollTo(0, 0); }

  /* ---------------- Dashboard ---------------- */
  function home() {
    var cs = courses(), st = {}, T = { known: 0, cards: 0, solved: 0, qn: 0, ex: 0 };
    cs.forEach(function (c) { var s = st[c.id] = stats(c); T.known += s.known; T.cards += s.cards; T.solved += s.solved; T.qn += s.qn; T.ex += s.exams.length; });
    var hr = new Date().getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    var tx = todayXP(), lv = level(S.xp), lvA = lvlStart(lv), lvB = lvlStart(lv + 1);
    var cheer = tx >= GOAL ? 'Daily goal done. You are on fire today.' : tx ? 'Nice start. ' + (GOAL - tx) + ' XP to hit today’s goal.' : 'Earn ' + GOAL + ' XP today to keep your streak alive.';
    var days = {}; cs.forEach(function (c) { (days[c.day] = days[c.day] || []).push(c); });
    var actCs = cs.filter(function (c) { return !isInactive(c); });
    var html = '<section class="hello"><div><div class="eyebrow">' + esc(INDEX.title) + '</div>' +
      '<h1 class="display">' + greet + (INDEX.student ? ', <em>' + esc(INDEX.student) + '</em>' : '') + '!</h1>' +
      '<p class="lede">' + cheer + '</p>' +
      '<div class="goal"><b>Today</b>' + meter(pct(Math.min(tx, GOAL), GOAL)) + '<b class="num">' + Math.min(tx, GOAL) + ' / ' + GOAL + ' XP</b></div></div>' +
      '<div class="hello-art">' + mascot(tx >= GOAL ? 'cheer' : 'happy') + '</div></section>' +
      '<div class="statline">' +
      stat('flame', IC.flame, streak(), 'day streak') + stat('gold', IC.bolt, S.xp, 'total XP') +
      stat('brand', IC.star, 'Level ' + lv, (lvB - S.xp) + ' XP to next') + stat('good', IC.check, T.solved, 'questions solved') +
      '</div>' + nextUp(actCs.length ? actCs : cs, st);
    var order = cs.slice().sort(function (a, b) { return a.day - b.day; }), num = {};
    order.forEach(function (c, i) { num[c.id] = i + 1; });
    function courseCard(c) {
        var idx = num[c.id];
        var s = st[c.id], off = isInactive(c);
        return '<article class="course-row' + (off ? ' is-inactive' : '') + '" style="' + tint(c.color) + '">' +
          '<div class="course-banner">' + art(c) + '<div><span class="course-index">Course ' + pad(idx) + '</span>' +
          '<h3 class="course-title"><a href="#/course/' + c.id + '">' + esc(c.title) + '</a></h3></div></div>' +
          '<div class="course-body">' + (off ? '<span class="pill-off">Inactive · exam written</span>' : '') + '<p>' + esc(c.subtitle) + '</p>' +
          '<div class="row" style="gap:16px;flex-wrap:nowrap"><div class="ring" style="--p:' + s.mastery + '"><span>' + s.mastery + '%</span></div>' +
          '<div class="course-metrics" style="flex:1">' + metric('Cards', s.known + '/' + s.cards, pct(s.known, s.cards)) + metric('Questions', s.solved + '/' + s.qn, pct(s.solved, s.qn)) + '</div></div>' +
          '<div class="course-actions" style="position:relative;z-index:1"><a class="btn btn-course" href="#/course/' + c.id + '/quiz">Practise ' + ARROW + '</a><a class="btn btn-sm" href="#/course/' + c.id + '/keypoints">Key points</a><a class="btn btn-sm" href="#/course/' + c.id + '/flashcards">Flashcards</a>' +
          (s.mistakes ? '<a class="btn btn-sm" href="#/course/' + c.id + '/mistakes" style="color:var(--bad)">' + s.mistakes + ' to fix</a>' : '') + '</div></div></article>';
    }
    var allDays = Object.keys(days).map(Number).sort(function (a, b) { return b - a; });
    var weekOf = weekOfDay;
    var dates = dayDates();
    var hp = S.prefs.home = S.prefs.home || {}, hf = hp.f || 'recent', hs = hp.s || 'active';
    if (hf !== 'recent' && hf !== 'all' && !/^[wd]\d+$/.test(hf)) hf = 'recent';
    if (['active', 'inactive', 'all'].indexOf(hs) < 0) hs = 'active';
    function dayCourses(d) { return days[d].filter(function (c) { return hs === 'all' || (hs === 'inactive') === isInactive(c); }); }
    var dayList, weeks;
    function courseArea() {
      dayList = allDays.filter(function (d) { return dayCourses(d).length; });
      weeks = []; dayList.forEach(function (d) { if (weeks.indexOf(weekOf(d)) < 0) weeks.push(weekOf(d)); });
      if (hf[0] === 'w' && weeks.indexOf(+hf.slice(1)) < 0 || hf[0] === 'd' && dayList.indexOf(+hf.slice(1)) < 0) hf = 'recent';
      var show = hf === 'all' ? dayList : hf === 'recent' ? dayList.slice(0, 4) : hf[0] === 'w' ? dayList.filter(function (d) { return weekOf(d) === +hf.slice(1); }) : dayList.filter(function (d) { return d === +hf.slice(1); });
      var nA = cs.filter(function (c) { return !isInactive(c); }).length, nI = cs.length - nA;
      var soon = cs.filter(function (c) { return !isInactive(c) && inactiveAt(c); }).map(inactiveAt).sort()[0];
      var h = '<div class="statusfilter" role="group" aria-label="Show courses"><div class="chips">' + [['active', 'Active', nA], ['inactive', 'Inactive', nI], ['all', 'All', cs.length]].map(function (f) { return '<button class="chip' + (hs === f[0] ? ' on' : '') + '" data-hs="' + f[0] + '" aria-pressed="' + (hs === f[0]) + '">' + f[1] + ' <span class="num">' + f[2] + '</span></button>'; }).join('') + '</div>' +
        (hs !== 'inactive' && soon ? '<span class="small muted" style="font-weight:700">Next move to Inactive: ' + new Date(soon).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) + ' (exam day)</span>' : '') + '</div>';
      if (!dayList.length) return h + '<div class="empty" style="padding:28px 0"><p class="h2">' + (hs === 'inactive' ? 'No inactive courses yet' : 'No active courses right now') + '</p><p class="muted">' + (hs === 'inactive' ? 'A week’s courses move here at 9:00 AM on the Monday its exam is written.' : 'Every course so far has had its exam. Pick Inactive or All to revise them.') + '</p></div>';
      h += '<div class="dayfilter"><div class="chips">' + [['recent', 'Recent'], ['all', 'All days']].concat(weeks.slice().sort(function (a, b) { return a - b; }).map(function (w) { return ['w' + w, 'Week ' + w]; })).map(function (f) { return '<button class="chip' + (hf === f[0] ? ' on' : '') + '" data-hf="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' +
        '<select class="gsel" id="dayPick" aria-label="Jump to a day"><option value="">Pick a day…</option>' + dayList.slice().sort(function (a, b) { return a - b; }).map(function (d) { return '<option value="d' + d + '"' + (hf === 'd' + d ? ' selected' : '') + '>Day ' + d + (dates[d] ? ' · ' + ttDate(dates[d], { weekday: 'short', day: 'numeric', month: 'short' }) : '') + '</option>'; }).join('') + '</select></div>';
      if (hf === 'recent' && dayList.length > 4) h += '<p class="small muted" style="margin:-4px 0 0;font-weight:700">Showing the 4 most recent days. Pick All days or a week to see older ones.</p>';
      var lastW = null;
      show.forEach(function (d) {
        var w = weekOf(d);
        if (w !== lastW) { var wd = Object.keys(dates).map(Number).filter(function (x) { return weekOf(x) === w; }), wa = wd.length ? Math.min.apply(null, wd) : (w - 1) * 5 + 1, wb = wd.length ? Math.max.apply(null, wd) : w * 5;
          h += '<div class="weekhead' + foldCls('hw' + w) + '" data-foldt="hw' + w + '"><span>Week ' + w + '</span><small>Days ' + wa + '–' + wb + '</small>' + foldBtn('hw' + w, 'Week ' + w) + '</div>'; lastW = w; }
        var dc = dayCourses(d);
        h += '<section class="section dayblock' + foldCls('hw' + w) + '" data-foldt="hw' + w + '"><div class="dayfold' + foldCls('hd' + d) + '" data-foldt="hd' + d + '"><div class="section-head"><h2 class="h2">Day ' + d + (dates[d] ? ' <span class="muted daydate">' + ttDate(dates[d], { weekday: 'long', day: 'numeric', month: 'short' }) + '</span>' : '') + '</h2><span class="small muted" style="font-weight:700">' + dc.length + ' course' + (dc.length > 1 ? 's' : '') + '</span>' + foldBtn('hd' + d, 'Day ' + d) + '</div><div class="course-grid">' + dc.map(courseCard).join('') + '</div></div></section>';
      });
      return h;
    }
    html += '<section class="section" id="courseArea">' + courseArea() + '</section>';
    html += '<section class="section"><div class="section-head"><h2 class="h2">More ways to study</h2></div><div class="tool-row">' +
      tool('#/plan', 'good', IC.plan, 'Study plan', 'A checklist that ticks itself off as you study.') +
      tool('#/tips', 'gold', IC.bulb, 'Exam tips', 'How to beat objective questions, plus every acronym.') +
      tool('#/timetable', 'flame', IC.plan, 'Timetable', 'Every bootcamp day with its facilitators. Past days tick off.') +
      tool('#/forecast', 'gold', IC.bulb, 'Forecast', 'Read ahead for January and February, with tools to install and practice questions.') +
      tool('#/search', 'brand', IC.search, 'Search', 'Find any term across every course.') +
      '</div></section>' +
      '<p class="footer">Progress saves automatically in this browser' + (saveOk ? '' : ' (storage is blocked here, so it will not be kept)') + '.</p>';
    view(html);
    function setF(f) { hf = hp.f = f; save(); $('#courseArea').innerHTML = courseArea(); }
    function setS(f) { hs = hp.s = f; save(); $('#courseArea').innerHTML = courseArea(); }
    app.onclick = function (e) { var b = e.target.closest('[data-hf]'); if (b) setF(b.getAttribute('data-hf')); b = e.target.closest('[data-hs]'); if (b) setS(b.getAttribute('data-hs')); };
    app.onchange = function (e) { if (e.target.id === 'dayPick' && e.target.value) setF(e.target.value); };
  }
  function dayDates() {
    var m = {}, n = 0; if (!TT) return m;
    TT.weeks.forEach(function (w) { w.days.forEach(function (d) { if (d.kind === 'class') m[++n] = d.date; }); });
    return m;
  }
  /* A day's week comes from the timetable. Week N's courses go inactive at 9:00 AM Lagos time (08:00 UTC)
     on the week's exam Monday (timetable weeks[].exam: the first class Monday after it). ?now=ISO in the URL overrides the clock for testing. */
  function nowTime() { var q = /[?&]now=([^&#]+)/.exec(location.search); var t = q ? Date.parse(decodeURIComponent(q[1])) : NaN; return isNaN(t) ? Date.now() : t; }
  function dayWeeks() {
    var m = {}, n = 0; if (!TT) return m;
    TT.weeks.forEach(function (w) { var mon = w.days[0].date, ends = w.exam ? Date.parse(w.exam + 'T08:00:00Z') : null; w.days.forEach(function (d) { if (d.kind === 'class') m[++n] = { week: w.week, ends: ends }; }); });
    return m;
  }
  function weekOfDay(d) { var w = dayWeeks()[d]; return w && w.week ? w.week : Math.ceil(d / 5); }
  function isInactive(c) { var w = dayWeeks()[c.day]; return !!w && !!w.ends && nowTime() >= w.ends; }
  function inactiveAt(c) { var w = dayWeeks()[c.day]; return w ? w.ends : null; }
  function stat(k, ic, v, l) { return '<div class="stat"><span class="ic ' + k + '">' + ic + '</span><div><b class="num">' + v + '</b><span>' + l + '</span></div></div>'; }
  function metric(l, v, p) { return '<div class="metric"><div class="lab"><span>' + l + '</span><b class="num">' + v + '</b></div>' + meter(p) + '</div>'; }
  function tool(h, k, ic, t, d) { return '<a class="tool" href="' + h + '"><span class="ic ' + k + '">' + ic + '</span><div><div class="h3">' + t + '</div><p>' + d + '</p></div></a>'; }
  function nextUp(cs, st) {
    var active = cs.filter(function (c) { return S.session[c.id]; })[0];
    var msg, href, btn;
    if (active) {
      var se = S.session[active.id];
      msg = 'You have an unfinished ' + (se.mode === 'exam' ? 'timed exam' : 'quiz') + ' in <strong>' + esc(active.title) + '</strong> (question ' + (se.pos + 1) + ' of ' + se.items.length + ').';
      href = '#/course/' + active.id + '/quiz'; btn = 'Resume';
    } else {
      var weak = null;
      cs.forEach(function (c) { var ss = secStats(c); Object.keys(ss).forEach(function (k) { var o = ss[k]; if (o.t >= 4) { var a = o.r / o.t; if (!weak || a < weak.a) weak = { c: c, k: k, a: a }; } }); });
      var fresh = cs.filter(function (c) { return !st[c.id].tried && !st[c.id].known && !st[c.id].read; })[0];
      var fix = cs.filter(function (c) { return st[c.id].mistakes; })[0];
      if (fresh) { msg = 'Start <strong>' + esc(fresh.title) + '</strong>. Read the key points first, then try the flashcards.'; href = '#/course/' + fresh.id + '/keypoints'; btn = 'Read key points'; }
      else if (weak && weak.a < .8) { msg = 'Your weakest area is <strong>' + esc(weak.c.sections[weak.k]) + '</strong> in ' + esc(weak.c.title) + ', at ' + Math.round(weak.a * 100) + '% correct.'; href = '#/course/' + weak.c.id + '/quiz?section=' + weak.k; btn = 'Practise it'; }
      else if (fix) { msg = 'You have <strong>' + st[fix.id].mistakes + ' questions</strong> to fix in ' + esc(fix.title) + '.'; href = '#/course/' + fix.id + '/mistakes'; btn = 'Fix mistakes'; }
      else { var c2 = cs.slice().sort(function (a, b) { return st[a.id].best - st[b.id].best; })[0]; msg = 'Sit a timed exam of 70 or more questions in <strong>' + esc(c2.title) + '</strong> and aim for 85% or more.'; href = '#/course/' + c2.id + '/quiz?mode=exam'; btn = 'Start exam'; }
    }
    return '<div class="nextup"><span class="ic">' + IC.target + '</span><div style="flex:1"><span class="eyebrow">Next up</span><p>' + msg + '</p></div><a class="btn btn-ink" href="' + href + '">' + btn + ' ' + ARROW + '</a></div>';
  }

  /* ---------------- Course ---------------- */
  var TABS = [['overview', 'Overview'], ['keypoints', 'Key points'], ['notes', 'Summary'], ['visual', 'Infographics'], ['slides', 'Lecture slides'], ['glossary', 'Glossary'], ['flashcards', 'Flashcards'], ['match', 'Match game'], ['qa', 'Quick Q&A'], ['qa2', 'QA 2'], ['quiz', 'Quiz'], ['gquiz', 'General Quiz'], ['mistakes', 'Mistakes'], ['examples', 'Worked examples'], ['cheatsheet', 'Cheat sheet']];
  function course(c, tab, q) {
    GL = c._gl || (c._gl = buildGloss(c)); GU = {};
    document.documentElement.setAttribute('style', tint(c.color));
    var s = stats(c);
    view('<div class="crumbs"><a href="#/">← Dashboard</a> · Day ' + esc(c.day) + '</div>' +
      '<div class="course-head"><div class="mastery"><div class="ring" style="--p:' + s.mastery + '"><span>' + s.mastery + '%</span></div><small>mastery</small></div>' +
      '<div><h1 class="display" style="margin:0 0 4px">' + esc(c.title) + '</h1><p style="margin:0">' + esc(c.subtitle) + ' · ' + esc(c.facilitator) + '</p></div>' + art(c) + '</div>' +
      '<nav class="tabs" aria-label="Course">' + TABS.filter(function (t) { return (t[0] !== 'visual' || (c.infographics && c.infographics.length)) && (t[0] !== 'gquiz' || (c.general && c.general.length)); }).map(function (t) {
        return '<a href="#/course/' + c.id + '/' + t[0] + '" class="' + (t[0] === tab ? 'active' : '') + '">' + t[1] + (t[0] === 'mistakes' && s.mistakes ? '<span class="count">' + s.mistakes + '</span>' : '') + (t[0] === 'quiz' && S.session[c.id] ? '<span class="count">•</span>' : '') + '</a>';
      }).join('') + '</nav><div id="tab"></div>');
    var a = $('.tabs a.active'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'center' });
    var el = $('#tab');
    ({ overview: overview, keypoints: keypoints, flashcards: flashcards, quiz: quiz, gquiz: function (c, el, q) { quiz(genQuiz(c), el, q); }, mistakes: mistakes, examples: examples, cheatsheet: function (c, el) { el.innerHTML = docHTML(c.cheatsheet); }, notes: summary, visual: infographics, slides: slides, glossary: glossary, match: match, qa: quickqa, qa2: qa2 }[tab] || overview)(c, el, q, s);
  }

  /* ---------------- Infographics ---------------- */
  function infographics(c, el) {
    var G = c.infographics || [];
    if (!G.length) { el.innerHTML = '<div class="empty">' + mascot('sad', 'sm') + '<p class="h2">No infographics for this course yet</p></div>'; return; }
    function two(n) { return n < 10 ? '0' + n : '' + n; }
    function tone(t) { return t ? ' tone-' + t : ''; }
    function body(g) {
      if (g.kind === 'stats') return '<div class="ig-stats">' + g.items.map(function (x, i) { return '<div class="ig-stat" style="--i:' + i + '"><b>' + esc(x.n) + '</b><span>' + esc(x.l) + '</span></div>'; }).join('') + '</div>';
      if (g.kind === 'flow') return '<ol class="ig-flow">' + g.steps.map(function (x, i) { return '<li style="--i:' + i + '"><span class="ig-n">' + (i + 1) + '</span><b>' + esc(x.t) + '</b>' + (x.d ? '<small>' + esc(x.d) + '</small>' : '') + '</li>'; }).join('') + '</ol>' + (g.loop ? '<div class="ig-loop">↺ then round again</div>' : '');
      if (g.kind === 'grid') return '<div class="ig-grid">' + g.items.map(function (x, i) { return '<div class="ig-tile" style="--i:' + i + '"><span class="ig-n">' + two(i + 1) + '</span><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></div>'; }).join('') + '</div>';
      if (g.kind === 'compare') return '<div class="ig-compare">' + g.cols.map(function (col) { return '<div class="ig-col' + tone(col.tone) + '"><h4>' + esc(col.t) + '</h4><ul>' + col.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>';
      if (g.kind === 'lanes') return '<div class="ig-lanes">' + g.lanes.map(function (x, i) { return '<div class="ig-lane lane-' + i + '"><div class="ig-track" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div><b>' + esc(x.t) + '</b><p>' + esc(x.d) + '</p><small>Watch out: ' + esc(x.con) + '</small></div></div>'; }).join('') + '</div>';
      if (g.kind === 'matrix') return '<div class="ig-matrix"><table><thead><tr>' + g.header.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + g.rows.map(function (r) { return '<tr>' + r.map(function (x, j) { return j ? '<td>' + esc(x) + '</td>' : '<th scope="row">' + esc(x) + '</th>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
      if (g.kind === 'pyramid') return '<div class="ig-pyr">' + g.levels.map(function (x, i) { return '<div class="ig-pl" style="--w:' + (46 + i * 18) + '%;--i:' + i + '"><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></div>'; }).join('') + '<div class="ig-pyr-key"><span>' + esc((g.keys || [])[0] || '▲ fewer, slower tests') + '</span><span>' + esc((g.keys || [])[1] || '▼ many, fast tests') + '</span></div></div>';
      if (g.kind === 'scale') return '<div class="ig-scale"><div class="ig-zones">' + g.zones.map(function (z) { return '<div class="ig-zone' + tone(z.tone) + '"><b>' + esc(z.t) + '</b><small>' + esc(z.r) + '</small></div>'; }).join('') + '</div><div class="ig-marks"><span class="lbl">Boundary tests</span>' + g.marks.map(function (m) { return '<span class="m">' + esc(m) + '</span>'; }).join('') + '</div></div>';
      if (g.kind === 'quad') return '<div class="ig-quad"><div class="ig-qgrid">' + g.cells.map(function (x) { return '<div class="ig-q' + tone(x.tone) + '"><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></div>'; }).join('') + '</div><div class="ig-axes"><span>' + esc(g.axes ? g.axes[0] : g.y + ': top row high, bottom row low') + '</span><span>' + esc(g.axes ? g.axes[1] : g.x + ': left low, right high') + '</span></div></div>';
      return '';
    }
    el.innerHTML = '<div class="ig-intro"><b>' + G.length + ' infographics</b><span>One-glance pictures of the whole course, built only from the slides. Each one links to its slide.</span></div>' +
      '<div class="chips toc">' + G.map(function (g, i) { return '<a class="chip" href="#" data-jump="ig-' + i + '">' + two(i + 1) + ' · ' + esc(g.title) + '</a>'; }).join('') + '</div>' +
      G.map(function (g, i) {
        return '<section class="ig kind-' + g.kind + '" id="ig-' + i + '"><header><span class="ig-k">' + two(i + 1) + '</span><div class="ig-h"><h3>' + esc(g.title) + '</h3>' + (g.sub ? '<p>' + esc(g.sub) + '</p>' : '') + '</div>' +
          (g.slide ? '<a class="btn btn-sm" href="#/course/' + c.id + '/slides?s=' + g.slide + '">Slide ' + g.slide + '</a>' : '') + '</header>' + body(g) + (g.note ? '<p class="ig-note">' + esc(g.note) + '</p>' : '') + '</section>';
      }).join('');
    Array.prototype.forEach.call(el.querySelectorAll('[data-jump]'), function (a) { a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.getAttribute('data-jump')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
  }

  // Software per course, from the bootcamp's software list (23 Dec) and, for Agile, the tools its slides use.
  var PG = [['PostgreSQL', 'https://www.postgresql.org/download/'], ['pgAdmin 4 (in the PostgreSQL installer)', '']], PT = [['Cisco Packet Tracer', 'http://www.netacad.com/'], ['Kali Linux', 'https://www.kali.org/get-kali/#kali-platforms']];
  var COURSE_TOOLS = { 'sql-day6': PG, 'sql2-day12': PG, 'net-day9': PT, 'cyb2-day14': PT, 'agile-day15': [['Trello', 'https://trello.com/'], ['Google Sheets', 'https://sheets.google.com/']] };
  function overview(c, el, q, s) {
    var ss = secStats(c);
    var rows = Object.keys(c.sections).map(function (k) {
      var o = ss[k], a = o.t ? pct(o.r, o.t) : null;
      return '<div class="sec-row"><span class="k">' + k + '</span><div>' + esc(c.sections[k]) + '<div class="small muted">' + o.n + ' questions</div></div>' +
        '<div class="acc">' + (a == null ? '<span class="small muted">Not started</span>' : '<div class="small" style="display:flex;justify-content:space-between"><span class="muted">Accuracy</span><span class="num">' + a + '%</span></div>' + meter(a)) + '</div>' +
        '<a class="btn btn-sm" href="#/course/' + c.id + '/quiz?section=' + k + '">Practise</a></div>';
    }).join('');
    var ex = s.exams.slice(-6).reverse();
    var tl = COURSE_TOOLS[c.id];
    el.innerHTML = (tl ? '<div class="note"><span class="lab">Software for this course</span>' + tl.map(function (t) { return t[1] ? '<a class="link" target="_blank" rel="noopener" href="' + t[1] + '">' + esc(t[0]) + '</a>' : esc(t[0]); }).join(' · ') + '</div>' : '') + '<div class="kpis">' +
      kpi('Key points read', s.read + '/' + s.mods, pct(s.read, s.mods)) + kpi('Flashcards known', s.known + '/' + s.cards, pct(s.known, s.cards)) +
      kpi('Questions solved', s.solved + '/' + s.qn, pct(s.solved, s.qn)) + kpi('Best exam (20+ Qs)', s.best ? s.best + '%' : '—', s.best) + '</div>' +
      '<section class="section"><div class="section-head"><h2 class="h2">By section</h2><span class="small muted">' + (s.answered ? 'Overall accuracy ' + s.acc + '%' : 'No answers yet') + '</span></div>' + rows + '</section>' +
      '<section class="section"><div class="section-head"><h2 class="h2">Recent quizzes</h2></div>' +
      (ex.length ? '<table class="table"><thead><tr><th>Date</th><th>Type</th><th class="num">Score</th><th class="num">Time</th></tr></thead><tbody>' + ex.map(function (e) {
        return '<tr><td>' + esc(new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</td><td>' + (e.mode === 'exam' ? 'Exam' : 'Practice') + (e.timed || (e.timed == null && e.mode === 'exam') ? ' · timed' : '') + ' · ' + e.total + ' Qs</td><td class="num">' + pct(e.score, e.total) + '%</td><td class="num">' + clock(e.secs || 0) + '</td></tr>';
      }).join('') + '</tbody></table>' : '<p class="muted">Nothing yet. <a class="link" href="#/course/' + c.id + '/quiz">Build your first quiz</a>.</p>') + '</section>' +
      '<p class="footer"><button class="btn btn-quiet btn-sm" id="reset">Reset progress for this course</button></p>';
    $('#reset').onclick = function () {
      if (!confirm('Reset all progress for ' + c.title + '? This cannot be undone.')) return;
      delete S.cards[c.id]; delete S.exams[c.id]; delete S.read[c.id]; delete S.session[c.id];
      c.questions.forEach(function (x) { delete S.answers[x.id]; delete S.mistakes[x.id]; });
      save(); toast('Progress reset'); route();
    };
  }
  function kpi(l, v, p) { return '<div class="kpi"><span class="small muted">' + l + '</span><b>' + v + '</b>' + meter(p) + '</div>'; }

  /* Key points */
  function keypoints(c, el) {
    var rm = (S.read[c.id] = S.read[c.id] || {}), mods = c.keypoints || [];
    function nav() { return mods.map(function (m, i) { var id = slug(m.title); return '<a href="#" data-jump="' + id + '" class="' + (rm[id] ? 'done' : '') + '"><span class="n">' + (rm[id] ? '✓' : pad(i + 1)) + '</span><span>' + esc(m.title) + '</span></a>'; }).join(''); }
    el.innerHTML = '<div class="kp-wrap"><aside class="kp-nav"><div class="eyebrow" style="margin-bottom:8px">Modules · <span id="rc">' + mods.filter(function (m) { return rm[slug(m.title)]; }).length + '/' + mods.length + '</span></div><div id="kpn">' + nav() + '</div></aside><div>' +
      mods.map(function (m, i) {
        var id = slug(m.title);
        return '<section class="module" id="m-' + id + '"><div class="module-head"><span class="module-n">' + pad(i + 1) + '</span><h2>' + esc(m.title) + '</h2></div>' +
          '<p class="remember">' + rich(m.remember) + '</p><ol class="points">' + (GU = {}, m.points.map(function (p) { return '<li>' + rg(p) + '</li>'; }).join('')) + '</ol>' +
          '<div class="module-foot row"><button class="btn btn-sm ' + (rm[id] ? 'btn-ink' : '') + '" data-read="' + id + '">' + (rm[id] ? 'Done ✓' : 'Mark as done') + '</button><a class="link small" href="#/course/' + c.id + '/quiz?section=' + Object.keys(c.sections)[i] + '">Quiz me on this</a>' + (c.slideData ? '<a class="link small" href="#/course/' + c.id + '/slides?g=' + Object.keys(c.sections)[i] + '">See the slides</a>' : '') + '</div></section>';
      }).join('') + '</div></div>';
    app.onclick = function (e) {
      var j = e.target.closest('[data-jump]');
      if (j) { e.preventDefault(); var t = $('#m-' + j.getAttribute('data-jump')); if (t) t.scrollIntoView({ behavior: 'smooth' }); return; }
      var r = e.target.closest('[data-read]');
      if (r) {
        var id = r.getAttribute('data-read');
        if (rm[id]) delete rm[id]; else { rm[id] = 1; addXP(15, r); if (mods.every(function (m) { return rm[slug(m.title)]; })) confetti(); }
        save(); studied();
        r.classList.toggle('btn-ink', !!rm[id]); r.textContent = rm[id] ? 'Done ✓' : 'Mark as done';
        $('#kpn').innerHTML = nav(); $('#rc').textContent = mods.filter(function (m) { return rm[slug(m.title)]; }).length + '/' + mods.length;
      }
    };
  }

  /* Flashcards (both directions) */
  function flashcards(c, el) {
    var marks = (S.cards[c.id] = S.cards[c.id] || {});
    var P = (S.prefs[c.id] = S.prefs[c.id] || {});
    var dir = P.dir || 'term', filter = P.filter || 'all', flipped = false;
    var order = P.order && P.order.length === c.flashcards.length ? P.order : c.flashcards.map(function (_, i) { return i; });
    var pos = P.pos || 0;
    function persist() { P.dir = dir; P.filter = filter; P.order = order; P.pos = pos; save(); }
    function deck() { return order.filter(function (i) { return filter === 'all' || (filter === 'new' && !marks[i]) || marks[i] === filter; }); }
    function count(v) { return c.flashcards.filter(function (_, i) { return v === 'new' ? !marks[i] : marks[i] === v; }).length; }
    function draw() {
      var d = deck(); if (pos >= d.length) pos = Math.max(0, d.length - 1);
      var i = d[pos], card = c.flashcards[i];
      var front = dir === 'term' ? '<div class="word">' + rich(card.term) + '</div>' : '<div class="def">' + rich(card.meaning) + '</div>';
      var back = dir === 'term' ? '<div class="def">' + rich(card.meaning) + '</div>' : '<div class="word">' + rich(card.term) + '</div>';
      var state = marks[i] === 'k' ? 'Known' : marks[i] === 'l' ? 'Learning' : 'New';
      el.innerHTML = '<div class="fc">' +
        '<div class="fc-top"><div class="seg" role="group" aria-label="Card direction"><button data-dir="term" class="' + (dir === 'term' ? 'on' : '') + '">Term first</button><button data-dir="meaning" class="' + (dir === 'meaning' ? 'on' : '') + '">Meaning first</button></div>' +
        '<button class="btn btn-sm" id="shuf">Shuffle</button></div>' +
        '<div class="fc-top"><div class="seg" role="group" aria-label="Which cards">' + [['all', 'All', c.flashcards.length], ['new', 'New', count('new')], ['l', 'Learning', count('l')], ['k', 'Known', count('k')]].map(function (f) {
          return '<button data-f="' + f[0] + '" class="' + (filter === f[0] ? 'on' : '') + '">' + f[1] + ' <span class="num">' + f[2] + '</span></button>'; }).join('') + '</div>' +
        '<span class="small muted num">' + count('k') + ' of ' + c.flashcards.length + ' known</span></div>' +
        (d.length ?
          '<div class="card3d ' + (flipped ? 'flipped' : '') + '" id="card" tabindex="0" role="button" aria-label="Flip card">' +
          '<div class="card3d-inner"><div class="face"><div class="face-top"><span>' + (dir === 'term' ? 'Term' : 'Meaning') + '</span><span>' + state + '</span></div><div class="face-body">' + front + '</div><div class="face-foot">Tap or press space to flip</div></div>' +
          '<div class="face back"><div class="face-top"><span>' + (dir === 'term' ? 'Meaning' : 'Term') + '</span><span>' + pad(pos + 1) + ' / ' + pad(d.length) + '</span></div><div class="face-body">' + back + '</div><div class="face-foot">Did you know it?</div></div></div></div>' +
          '<div class="fc-actions"><button class="btn btn-lg btn-again" id="again">Still learning <kbd>1</kbd></button><button class="btn btn-lg btn-got" id="got">I knew it <kbd>2</kbd></button></div>' +
          '<div class="fc-nav"><button class="btn btn-quiet btn-sm" id="prev"' + (pos ? '' : ' disabled') + '>← Previous</button><span class="num small muted">' + (pos + 1) + ' / ' + d.length + '</span><button class="btn btn-quiet btn-sm" id="next"' + (pos < d.length - 1 ? '' : ' disabled') + '>Next →</button></div>' +
          '<div class="dots" aria-hidden="true">' + c.flashcards.map(function (_, j) { return '<span class="' + (marks[j] === 'k' ? 'k' : marks[j] === 'l' ? 'l' : '') + '"></span>'; }).join('') + '</div>'
          : '<div class="empty">' + mascot('cheer', 'sm') + '<p class="h2">Pile cleared</p><p>No cards here. Pick another pile above.</p></div>') + '</div>';
      persist();
    }
    function flip() { flipped = !flipped; var k = $('#card'); if (k) k.classList.toggle('flipped', flipped); }
    function mark(v) {
      var d = deck(); if (!d.length) return;
      var was = marks[d[pos]]; marks[d[pos]] = v; save(); studied(); flipped = false;
      if (v === 'k' && was !== 'k') addXP(3, $('#got'));
      var after = deck();
      if (filter === 'all' || after.length === d.length) { if (pos < after.length - 1) pos++; }
      if (!after.length) toast('Pile cleared');
      draw();
    }
    app.onclick = function (e) {
      var t = e.target;
      if (t.closest('[data-dir]')) { dir = t.closest('[data-dir]').getAttribute('data-dir'); flipped = false; return draw(); }
      if (t.closest('[data-f]')) { filter = t.closest('[data-f]').getAttribute('data-f'); pos = 0; flipped = false; return draw(); }
      if (t.closest('#shuf')) { order = shuffle(order); pos = 0; flipped = false; toast('Shuffled'); return draw(); }
      if (t.closest('#again')) return mark('l');
      if (t.closest('#got')) return mark('k');
      if (t.closest('#prev')) { pos--; flipped = false; return draw(); }
      if (t.closest('#next')) { pos++; flipped = false; return draw(); }
      if (t.closest('#card')) flip();
    };
    function key(e) {
      if (e.target.matches('input,textarea')) return;
      if (e.key === ' ') { e.preventDefault(); flip(); }
      else if (e.key === 'ArrowRight' && pos < deck().length - 1) { pos++; flipped = false; draw(); }
      else if (e.key === 'ArrowLeft' && pos > 0) { pos--; flipped = false; draw(); }
      else if (e.key === '1') mark('l'); else if (e.key === '2') mark('k');
    }
    document.addEventListener('keydown', key);
    cleanup = function () { document.removeEventListener('keydown', key); };
    draw();
  }

  /* ---------------- Quiz builder + runner ---------------- */
  function record(qid, ok) {
    var a = S.answers[qid] = S.answers[qid] || { c: 0, w: 0 };
    if (ok) { a.c++; delete S.mistakes[qid]; } else { a.w++; S.mistakes[qid] = 1; }
  }
  function makeSession(c, list, mode, tm) {
    tm = tm || { kind: 'off' };
    return {
      mode: mode, pos: 0, flags: {}, started: Date.now(), tm: tm,
      left: tm.kind === 'total' ? tm.sec : null, qLeft: tm.kind === 'per' ? tm.sec : null,
      items: list.map(function (q) { return { id: q.id, opts: shuffle([q.answer].concat(q.wrong)), picked: null }; })
    };
  }
  var LV = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };
  function lvOf(q) { return q.level || 2; }
  function startLevel(c) { var s = stats(c); return !s.answered ? 1 : s.acc >= 80 ? 3 : s.acc >= 60 ? 2 : 1; }
  function adaptNext(se, Q) {
    var A = se.adaptive, pick = -1;
    for (var d = 0; d < 3 && pick < 0; d++) for (var j = 0; j < A.pool.length; j++) { var L = lvOf(Q[A.pool[j]] || {}); if (Math.abs(L - A.lvl) === d) { pick = j; break; } }
    if (pick < 0) return false;
    var q = Q[A.pool.splice(pick, 1)[0]];
    se.items.push({ id: q.id, opts: shuffle([q.answer].concat(q.wrong)), picked: null });
    return true;
  }
  function qById(c) { var m = {}; c.questions.concat(c.general || []).forEach(function (q) { m[q.id] = q; }); return m; }

  /* General Quiz (Harold, 7 Dec): the same quiz engine over the course's mixed-style bank (c.general), with its own saved session. */
  function genQuiz(c) { var g = c._gq; if (!g) { g = c._gq = Object.create(c); g.questions = c.general || []; g._qt = 'gquiz'; g._sk = c.id + '~g'; } return g; }
  function quiz(c, el, query) {
    if (S.session[c._sk || c.id] && query.get('go')) return run(c, el);
    if (S.session[c._sk || c.id] && !query.get('new')) return resumePrompt(c, el, query);
    var ss = secStats(c);
    var pre = query.get('section');
    var st = { tm: query.get('mode') === 'exam' ? 'total' : (S.prefs.tm || 'off'), per: S.prefs.per || 45, tot: 'auto', mode: query.get('mode') === 'exam' ? 'exam' : 'practice', pool: 'all', n: query.get('mode') === 'exam' ? 100 : 20, diff: query.get('diff') || 'all' };
    el.innerHTML = '<div class="builder"><div>' +
      '<div class="field"><span class="eyebrow">When to see answers</span><div class="seg wide" id="mode"><button data-m="practice">After each question<small>Answer and explanation straight away</small></button><button data-m="exam">At the end<small>Exam style, then a full review</small></button></div></div>' +
      '<div class="field"><span class="eyebrow">Timer</span><div class="seg" id="tmr"><button data-t="off">No timer</button><button data-t="per">Time per question</button><button data-t="total">Total time</button></div><div id="tmOpts" style="margin-top:12px"></div></div>' +
      '<div class="field"><span class="eyebrow">How many questions</span><div class="how-many"><div class="stepper"><button type="button" data-step="-5" aria-label="Five fewer">−</button><input id="n" type="number" inputmode="numeric" min="1" aria-label="Number of questions"><button type="button" data-step="5" aria-label="Five more">+</button></div>' +
      '<div class="chips" id="chips">' + [10, 20, 50, 70].map(function (n) { return '<button class="chip" data-n="' + n + '">' + n + '</button>'; }).join('') + '<button class="chip" data-n="all">All</button></div></div>' +
      '<input type="range" id="range" min="1" style="margin-top:16px" aria-label="Number of questions"></div>' +
      '<div class="field"><span class="eyebrow">Difficulty</span><div class="seg" id="diff"><button data-d="all">Mixed</button><button data-d="1">Easy</button><button data-d="2">Medium</button><button data-d="3">Hard</button><button data-d="adapt">Adaptive</button></div><p class="small muted" id="diffHelp" style="margin:10px 0 0;font-weight:700"></p></div>' +
      '<div class="field"><span class="eyebrow">Which questions</span><div class="seg" id="pool"><button data-p="all">All</button><button data-p="new">Not tried yet</button><button data-p="wrong">Ones I got wrong</button></div></div>' +
      '<div class="field"><span class="eyebrow" style="display:flex;justify-content:space-between">Sections <span><a href="#" class="link" id="selAll">All</a> · <a href="#" class="link" id="selNone">None</a></span></span>' +
      Object.keys(c.sections).map(function (k) { var o = ss[k]; return '<label class="check"><input type="checkbox" name="sec" value="' + k + '"' + (!pre || pre === k ? ' checked' : '') + '><span><span class="num muted">' + k + '</span>&nbsp; ' + esc(c.sections[k]) + '</span><span class="meta">' + o.n + (o.t ? ' · ' + pct(o.r, o.t) + '%' : '') + '</span></label>'; }).join('') +
      '</div></div>' +
      '<aside class="summary-card">' + mascot('happy', 'sm') + '<span class="eyebrow">Your quiz</span><div class="big num" id="sumN"></div><ul class="summary-list"><li><span>Mode</span><b id="sumM"></b></li><li><span>Time</span><b id="sumT"></b></li><li><span>Available</span><b id="sumA"></b></li><li><span>Order</span><b>Random, options shuffled</b></li></ul>' +
      '<button class="btn btn-ink btn-lg" style="width:100%" id="go">Start ' + ARROW + '</button><p class="small muted" style="margin:12px 0 0">Your place is saved. Leave any time and come back to it.</p></aside></div>';

    function totSec(n) { return st.tot === 'auto' ? Math.max(60, n * 36) : st.tot * 60; }
    function tmObj(n) { return st.tm === 'per' ? { kind: 'per', sec: st.per } : st.tm === 'total' ? { kind: 'total', sec: totSec(n) } : { kind: 'off' }; }
    function pool() {
      var secs = $$('input[name=sec]:checked', el).map(function (i) { return i.value; });
      return c.questions.filter(function (q) { return secs.indexOf(q.section) >= 0 && (st.pool === 'all' || (st.pool === 'new' && !S.answers[q.id]) || (st.pool === 'wrong' && S.mistakes[q.id])) && (st.diff === 'all' || st.diff === 'adapt' || lvOf(q) === +st.diff); });
    }
    function sync() {
      var max = pool().length, n = Math.min(st.n, max);
      $('#n').max = max; $('#range').max = Math.max(1, max); $('#n').value = max ? n : 0; $('#range').value = n;
      $$('#mode button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === st.mode); });
      $$('#pool button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-p') === st.pool); });
      $$('#diff button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-d') === st.diff); });
      var cnt = { 1: 0, 2: 0, 3: 0 }; c.questions.forEach(function (q) { cnt[lvOf(q)]++; });
      $('#diffHelp').textContent = st.diff === 'adapt' ? 'Starts at ' + LV[startLevel(c)] + ' (based on your accuracy). Two right in a row and the questions get harder; a miss eases off.' : st.diff === 'all' ? cnt[1] + ' easy, ' + cnt[2] + ' medium and ' + cnt[3] + ' hard questions. Hard ones are scenarios and calculations, like the real exam.' : LV[st.diff] + ' questions only. Hard ones earn double XP.';
      $$('#chips .chip').forEach(function (b) { var v = b.getAttribute('data-n'); b.classList.toggle('on', v === 'all' ? n === max && max > 0 : +v === n); b.disabled = v !== 'all' && +v > max; });
      $('#sumN').textContent = max ? n + (n === 1 ? ' question' : ' questions') : 'No questions';
      $('#sumM').textContent = (st.mode === 'exam' ? 'Answers at the end' : 'Answers as you go') + (st.diff === 'all' ? '' : ' · ' + (st.diff === 'adapt' ? 'Adaptive' : LV[st.diff]));
      $$('#tmr button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === st.tm); });
      $('#tmOpts').innerHTML = st.tm === 'per' ? '<div class="chips">' + [15, 30, 45, 60, 90].map(function (v) { return '<button class="chip' + (st.per === v ? ' on' : '') + '" data-ps="' + v + '">' + v + 's</button>'; }).join('') + '</div><p class="small muted" style="margin:8px 0 0;font-weight:700">Each question gets its own countdown. If it runs out, the question counts as wrong.</p>'
        : st.tm === 'total' ? '<div class="chips"><button class="chip' + (st.tot === 'auto' ? ' on' : '') + '" data-tt="auto">Exam pace</button>' + [5, 10, 15, 20, 30, 45, 60, 90].map(function (v) { return '<button class="chip' + (st.tot === v ? ' on' : '') + '" data-tt="' + v + '">' + v + ' min</button>'; }).join('') + '</div><p class="small muted" style="margin:8px 0 0;font-weight:700">Exam pace gives 36 seconds a question. When time is up, the quiz ends.</p>'
        : '<p class="small muted" style="margin:0;font-weight:700">Take as long as you like.</p>';
      $('#sumT').textContent = st.tm === 'per' ? st.per + 's per question' : st.tm === 'total' ? Math.round(totSec(n) / 60) + ' min total' : 'No timer';
      $('#sumA').textContent = max + ' in pool';
      $('#go').disabled = !max;
    }
    app.onclick = function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-m]'))) { st.mode = b.getAttribute('data-m'); if (st.mode === 'exam' && st.n < 50) st.n = 100; if (st.mode === 'exam' && st.diff === 'adapt') st.diff = 'all'; }
      else if ((b = t.closest('[data-p]'))) st.pool = b.getAttribute('data-p');
      else if ((b = t.closest('[data-t]'))) { st.tm = b.getAttribute('data-t'); S.prefs.tm = st.tm; save(); }
      else if ((b = t.closest('[data-ps]'))) { st.per = +b.getAttribute('data-ps'); S.prefs.per = st.per; save(); }
      else if ((b = t.closest('[data-tt]'))) { var tv = b.getAttribute('data-tt'); st.tot = tv === 'auto' ? 'auto' : +tv; }
      else if ((b = t.closest('[data-d]'))) { st.diff = b.getAttribute('data-d'); if (st.diff === 'adapt' && st.mode === 'exam') { st.mode = 'practice'; toast('Adaptive works in Practice mode'); } }
      else if ((b = t.closest('[data-n]'))) { var v = b.getAttribute('data-n'); st.n = v === 'all' ? 9999 : +v; }
      else if ((b = t.closest('[data-step]'))) st.n = Math.max(1, Math.min(pool().length, Math.min(st.n, pool().length) + +b.getAttribute('data-step')));
      else if (t.id === 'selAll' || t.id === 'selNone') { e.preventDefault(); $$('input[name=sec]', el).forEach(function (i) { i.checked = t.id === 'selAll'; }); }
      else if (t.closest('#go')) {
        var list = shuffle(pool()).slice(0, Math.min(st.n, pool().length));
        if (!list.length) return;
        if (st.diff === 'adapt') {
          var se0 = makeSession(c, [], 'practice', tmObj(list.length)), Qm = qById(c);
          se0.adaptive = { pool: shuffle(pool()).map(function (q) { return q.id; }), lvl: startLevel(c), streak: 0, target: list.length };
          adaptNext(se0, Qm); S.session[c._sk || c.id] = se0;
        } else S.session[c._sk || c.id] = makeSession(c, list, st.mode, tmObj(list.length));
        save(); studied();
        return run(c, el);
      } else return;
      sync();
    };
    app.onchange = function (e) { if (e.target.name === 'sec') sync(); };
    app.oninput = function (e) {
      if (e.target.id === 'range' || e.target.id === 'n') { var v = parseInt(e.target.value, 10); if (v > 0) { st.n = v; sync(); } }
    };
    sync();
  }
  function resumePrompt(c, el, query) {
    var se = S.session[c._sk || c.id], done = se.items.filter(function (i) { return i.picked != null; }).length;
    el.innerHTML = '<div class="qwrap"><div class="resume"><div><div class="eyebrow">Unfinished ' + (se.mode === 'exam' ? 'exam' : 'practice quiz') + '</div><div>' + done + ' of ' + (se.adaptive ? se.adaptive.target : se.items.length) + ' answered' + (se.left != null ? ' · ' + clock(se.left) + ' left' : '') + '</div></div>' +
      '<div class="row"><button class="btn" id="discard">Discard</button><button class="btn btn-ink" id="resume">Resume ' + ARROW + '</button></div></div></div>';
    app.onclick = function (e) {
      if (e.target.closest('#resume')) run(c, el);
      if (e.target.closest('#discard')) { delete S.session[c._sk || c.id]; save(); var p = new URLSearchParams(query); p.set('new', '1'); go('#/course/' + c.id + '/' + (c._qt || 'quiz') + '?' + p.toString()); }
    };
  }

  function run(c, el) {
    var se = S.session[c._sk || c.id], Q = qById(c);
    se.items = se.items.filter(function (i) { return Q[i.id]; });
    if (!se.tm) se.tm = se.mode === 'exam' ? { kind: 'total', sec: se.left || 0 } : { kind: 'off' };
    var TK = se.tm.kind, timed = TK !== 'off';
    var exam = se.mode === 'exam', timer = null, last = Date.now(), finished = false, combo = 0, earned = 0;
    document.body.classList.add('quiz-on');
    function cur() { return se.items[se.pos]; }
    function it0() { return se.items[se.pos]; }
    function resetQ() { if (TK === 'per') se.qLeft = se.tm.sec; }
    function total() { return se.adaptive ? se.adaptive.target : se.items.length; }
    function isLast() { return se.pos === total() - 1 || (se.adaptive && se.pos === se.items.length - 1 && !se.adaptive.pool.length); }
    function correctIdx(it) { return it.opts.indexOf(Q[it.id].answer); }
    function answered() { return se.items.filter(function (i) { return i.picked != null; }).length; }
    function score() { return se.items.filter(function (i) { return i.picked === correctIdx(i); }).length; }
    function persist() { if (!finished) { S.session[c._sk || c.id] = se; save(); } }
    function draw() {
      var it = cur(), q = Q[it.id], ci = correctIdx(it), shown = !exam && it.picked != null;
      var bar = '<div class="qbar">' + (timed ? '<span class="timer" id="timer">' + clock(TK === 'per' ? se.qLeft : se.left) + '</span>' : '') + (exam ? '' : '<span class="num" style="color:var(--good)">' + score() + ' correct</span>' + (combo >= 2 ? '<span class="combo hot">' + IC.flame + combo + ' in a row</span>' : '')) +
        (se.adaptive ? '<span class="lvl-badge l' + se.adaptive.lvl + '">' + LV[se.adaptive.lvl] + ' level</span>' : '') + '<span class="small muted num">' + answered() + ' / ' + total() + ' answered</span><span class="spacer"></span>' +
        (exam ? '<button class="btn btn-sm" id="flag">' + (se.flags[se.pos] ? 'Flagged' : 'Flag') + '</button><button class="btn btn-sm btn-ink" id="submit">Submit</button>' : '<button class="btn btn-sm btn-quiet" id="quit">End quiz</button>') +
        '<div style="flex-basis:100%">' + meter(pct(answered(), total()), 'ink') + '</div></div>';
      var body = '<div class="qmeta"><span class="lvl-badge l' + lvOf(q) + '">' + LV[lvOf(q)] + '</span> Question ' + (se.pos + 1) + ' of ' + total() + ' · ' + esc(c.sections[q.section] || '') + '</div>' +
        '<h2 class="qtext">' + gloss(rich(q.q), {}) + '</h2><div class="opts">' + it.opts.map(function (o, i) {
          var cls = shown ? (i === ci ? 'right' : i === it.picked ? 'wrong' : '') : (it.picked === i ? 'sel' : '');
          return '<button class="opt ' + cls + '" data-o="' + i + '"' + (shown ? ' aria-disabled="true"' : '') + '><span class="l">' + 'ABCD'[i] + '</span><span>' + rich(o) + '</span></button>';
        }).join('') + '</div>' +
        (shown ? fb(it.picked === ci, ci, q) : '') +
        '<div class="qfoot"' + (shown ? ' style="display:none"' : '') + '><button class="btn" id="prev"' + (se.pos ? '' : ' disabled') + '>← Back</button>' +
        (!isLast() ? '<button class="btn btn-ink" id="next"' + (!exam && it.picked == null ? ' disabled' : '') + '>Next <kbd style="background:transparent;color:inherit;border-color:currentColor;opacity:.6">↵</kbd></button>' : '<button class="btn btn-ink" id="' + (exam ? 'submit2' : 'finish') + '"' + (!exam && it.picked == null ? ' disabled' : '') + '>' + (exam ? 'Submit exam' : 'See results') + ' ' + ARROW + '</button>') + '</div>';
      if (shown) body = body.replace(/<div class="qfoot"[\s\S]*$/, '');
      var mapHTML = exam ? '<aside class="qmap"><span class="eyebrow">Question map</span><div class="qmap-grid">' + se.items.map(function (x, i) {
        return '<button data-go="' + i + '" class="' + [x.picked != null ? 'a' : '', se.flags[i] ? 'f' : '', i === se.pos ? 'c' : ''].join(' ') + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') +
        '</div><p class="small muted" style="margin-top:10px">Shaded = answered. Red underline = flagged.</p></aside>' : '';
      el.innerHTML = '<div class="' + (exam ? '' : 'qwrap') + '">' + bar + (exam ? '<div class="exam-grid"><div>' + body + '</div>' + mapHTML + '</div>' : body) + '</div>';
    }
    var PRAISE = ['Nice!', 'Correct!', 'Great job!', 'Spot on!', 'You got it!', 'Brilliant!'];
    function fb(ok, ci, q) {
      var last = isLast(), late = it0().picked === -1;
      return '<div class="fb ' + (ok ? 'ok' : 'no') + '" role="status"><div class="fb-inner"><span class="badge">' + (ok ? IC.check : IC.x) + '</span>' +
        '<div class="msg"><b>' + (ok ? PRAISE[se.pos % PRAISE.length] : (late ? 'Time\u2019s up! ' : '') + 'Correct answer: ' + 'ABCD'[ci]) + '</b><p>' + (ok ? '' : '<strong>' + rich(q.answer) + '.</strong> ') + gloss(rich(q.why), {}) + '</p></div>' +
        '<button class="btn btn-lg ' + (ok ? 'btn-good' : 'btn-bad') + '" id="' + (last ? 'finish' : 'next') + '">' + (last ? 'See results' : 'Continue') + '</button></div><p class="fb-tap">Tap anywhere to ' + (last ? 'see your results' : 'continue') + '</p></div>';
    }
    function pick(i) {
      var it = cur();
      if (!exam && it.picked != null) return;
      if (i < 0 && exam) return;
      it.picked = i;
      var ok = i === correctIdx(it);
      var up = 0;
      if (!exam) { record(it.id, ok); studied(); combo = ok ? combo + 1 : 0; }
      if (se.adaptive) {
        var A = se.adaptive;
        if (ok) { A.streak++; if (A.streak >= 2 && A.lvl < 3) { A.lvl++; A.streak = 0; up = 1; } }
        else { A.streak = 0; if (A.lvl > 1) { A.lvl--; up = -1; } }
      }
      persist(); draw();
      if (up === 1) toast('Levelling up: ' + LV[se.adaptive.lvl] + ' questions next');
      if (!exam && ok) { var gain = [0, 10, 15, 20][lvOf(Q[it.id])] + (combo >= 3 ? 5 : 0); earned += gain; addXP(gain, $('.opt.right')); if (combo === 5 || combo === 10) { confetti(60); toast(combo + ' in a row!'); } }
    }
    function move(d) { var n = se.pos + d; if (se.adaptive && d > 0 && n >= se.items.length && se.items.length < total() && cur().picked != null) adaptNext(se, Q); if (n < 0 || n >= se.items.length) return; if (!exam && d > 0 && cur().picked == null) return; se.pos = n; resetQ(); persist(); draw(); focusOn(el); }
    function finish(force) {
      if (finished) return;
      if (exam && !force) { var un = se.items.length - answered(); if (!confirm(un ? un + ' unanswered. Submit anyway?' : 'Submit your exam?')) return; }
      finished = true; if (timer) clearInterval(timer);
      if (exam) se.items.forEach(function (it) { if (it.picked != null) record(it.id, it.picked === correctIdx(it)); else S.mistakes[it.id] = 1; });
      var sc = score(), secs = Math.round((Date.now() - se.started) / 1000);
      (S.exams[c._sk || c.id] = S.exams[c._sk || c.id] || []).push({ date: Date.now(), score: sc, total: se.items.length, secs: Math.max(0, secs), mode: se.mode, timed: timed });
      var items = se.items; delete S.session[c._sk || c.id]; save(); studied();
      var bonus = exam ? sc * 10 : 0; if (pct(sc, items.length) >= 85 && items.length >= 10) bonus += 50;
      earned += bonus; if (bonus) addXP(bonus);
      document.body.classList.remove('quiz-on');
      results(c, el, items, Q, sc, earned);
    }
    app.onclick = function (e) {
      var t = e.target, b;
      if (!exam && !finished && cur().picked != null && !t.closest('#quit,#prev,a,input,select')) return isLast() ? finish(true) : move(1);
      if ((b = t.closest('[data-o]'))) { pick(+b.getAttribute('data-o')); if (exam && !isLast()) { var at = se.pos; setTimeout(function () { if (!finished && se.pos === at) move(1); }, 260); } return; }
      if ((b = t.closest('[data-go]'))) { se.pos = +b.getAttribute('data-go'); resetQ(); persist(); return draw(); }
      if (t.closest('#next')) return move(1);
      if (t.closest('#prev')) return move(-1);
      if (t.closest('#flag')) { se.flags[se.pos] = !se.flags[se.pos]; persist(); return draw(); }
      if (t.closest('#submit') || t.closest('#submit2')) return finish(false);
      if (t.closest('#finish')) return finish(true);
      if (t.closest('#quit')) { if (answered() === 0 || confirm('End this quiz now? Your answers so far are counted.')) { se.items = se.items.filter(function (i) { return i.picked != null; }); if (!se.items.length) { delete S.session[c._sk || c.id]; save(); return route(); } finish(true); } }
    };
    function key(e) {
      if (e.target.matches('input,textarea')) return;
      var k = e.key.toUpperCase(), i = '1234'.indexOf(k); if (i < 0) i = 'ABCD'.indexOf(k);
      if (k.length === 1 && i >= 0 && i < cur().opts.length) pick(i);
      else if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); if (isLast()) { if (!exam && cur().picked != null) finish(true); } else move(1); }
      else if (e.key === 'ArrowLeft') move(-1);
    }
    document.addEventListener('keydown', key);
    function tick() {
      var now = Date.now(), dt = (now - last) / 1000; last = now;
      if (finished) return;
      if (TK === 'total') {
        se.left -= dt;
        var t = $('#timer'); if (t) { t.textContent = clock(se.left); t.classList.toggle('low', se.left < Math.min(300, se.tm.sec * .15)); }
        if (se.left <= 0) { se.left = 0; toast('Time is up'); return finish(true); }
      } else if (TK === 'per') {
        if (!exam && cur().picked != null) return;
        se.qLeft -= dt;
        var t2 = $('#timer'); if (t2) { t2.textContent = clock(se.qLeft); t2.classList.toggle('low', se.qLeft <= 5); }
        if (se.qLeft <= 0) {
          se.qLeft = 0;
          if (exam) { if (isLast()) { toast('Time is up'); return finish(true); } se.pos++; resetQ(); persist(); draw(); }
          else pick(-1);
        }
      }
      if (Math.round(now / 1000) % 5 === 0) persist();
    }
    if (timed) timer = setInterval(tick, 250);
    function onHide() { if (timed && !finished) { tick(); persist(); } }
    document.addEventListener('visibilitychange', onHide);
    document.addEventListener('click', tapOutside);
    cleanup = function () { document.removeEventListener('click', tapOutside); document.body.classList.remove('quiz-on'); onHide(); if (timer) clearInterval(timer); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', onHide); };
    draw();
  }
  function results(c, el, items, Q, sc, earned) {
    var p = pct(sc, items.length), by = {};
    items.forEach(function (it) { var q = Q[it.id], b = by[q.section] = by[q.section] || { r: 0, t: 0 }; b.t++; if (it.picked === it.opts.indexOf(q.answer)) b.r++; });
    var verdict = p >= 85 ? 'Exam ready on this set.' : p >= 70 ? 'Good. Fix the ones you missed and go again.' : 'Keep going. Reread the key points for the weak sections, then retry.';
    var title = p >= 85 ? 'Brilliant work!' : p >= 70 ? 'Nicely done!' : p >= 50 ? 'Good effort!' : 'Keep at it!';
    el.innerHTML = '<div class="result">' + mascot(p >= 70 ? 'cheer' : p >= 50 ? 'happy' : 'sad') + '<div><div class="eyebrow">' + title + '</div><div class="score">' + p + '<small>%</small></div>' +
      '<div class="earned"><span class="pill" style="color:var(--good)">' + IC.check + sc + ' of ' + items.length + ' correct</span>' + (earned ? '<span class="pill xp">' + IC.bolt + '+' + earned + ' XP</span>' : '') + '</div><p class="lede" style="margin:0 0 16px">' + verdict + '</p>' +
      '<div class="row"><a class="btn btn-ink" href="#/course/' + c.id + '/' + (c._qt || 'quiz') + '?new=1">New quiz ' + ARROW + '</a>' + (sc < items.length ? '<a class="btn" href="#/course/' + c.id + '/mistakes">Fix mistakes</a>' : '') + '</div></div></div>' +
      '<section class="section"><div class="section-head"><h2 class="h2">By section</h2></div><table class="table"><tbody>' +
      Object.keys(by).sort().map(function (k) { var b = by[k]; return '<tr><td style="width:32px" class="num muted">' + k + '</td><td>' + esc(c.sections[k]) + '</td><td class="num">' + b.r + '/' + b.t + '</td><td class="num" style="width:64px">' + pct(b.r, b.t) + '%</td></tr>'; }).join('') +
      '</tbody></table></section><section class="section" id="rev"><div class="section-head"><h2 class="h2">Review your answers</h2></div>' + reviewBar(items, Q) + '<div class="review">' + reviewHTML(items, Q) + '</div></section>';
    window.scrollTo(0, 0);
    var miss = items.filter(function (it) { return rkind(it, Q) !== 'right'; }).map(function (it) { return Q[it.id]; });
    app.onclick = function (e) {
      var b = e.target.closest('[data-rf]');
      if (b) { var f = b.getAttribute('data-rf'); el.querySelectorAll('[data-rf]').forEach(function (x) { x.classList.toggle('on', x === b); }); var shown = 0; el.querySelectorAll('.ritem').forEach(function (r) { var on = f === 'all' || r.getAttribute('data-k') === f; r.hidden = !on; if (on) shown++; }); var em = el.querySelector('.rev-empty'); em.hidden = shown > 0; return; }
      if (e.target.closest('#retryMiss') && miss.length) { S.session[c._sk || c.id] = makeSession(c, shuffle(miss), 'practice'); save(); go('#/course/' + c.id + '/' + (c._qt || 'quiz') + '?go=' + Date.now()); }
    };
    if (p >= 70) setTimeout(function () { confetti(p >= 85 ? 160 : 90); }, 250);
  }
  function rkind(it, Q) { return it.picked == null || it.picked === -1 ? 'none' : it.picked === it.opts.indexOf(Q[it.id].answer) ? 'right' : 'wrong'; }
  function reviewBar(items, Q) {
    var n = { all: items.length, wrong: 0, right: 0, none: 0 };
    items.forEach(function (it) { n[rkind(it, Q)]++; });
    return '<div class="rev-bar"><div class="chips">' + [['all', 'All'], ['wrong', 'Wrong'], ['right', 'Right'], ['none', 'Unanswered']].map(function (f) {
      return '<button class="chip' + (f[0] === 'all' ? ' on' : '') + '" data-rf="' + f[0] + '"' + (n[f[0]] ? '' : ' disabled') + '>' + f[1] + ' <span class="num">' + n[f[0]] + '</span></button>';
    }).join('') + '</div>' + (n.wrong + n.none ? '<button class="btn btn-sm" id="retryMiss">Retry the ' + (n.wrong + n.none) + ' I missed ' + ARROW + '</button>' : '') + '</div><p class="rev-empty muted" hidden>Nothing in this filter.</p>';
  }
  function reviewHTML(items, Q) {
    return items.map(function (it, n) {
      var q = Q[it.id], k = rkind(it, Q), ok = k === 'right';
      var yours = k === 'none' ? '<span class="muted">' + (it.picked === -1 ? 'Time ran out' : 'Not answered') + '</span>' : (ok ? '<span style="color:var(--good)">✓</span> ' : '<span style="color:var(--bad)">✗</span> ') + rich(it.opts[it.picked]);
      return '<div class="ritem ' + (ok ? 'ok' : k === 'none' ? 'skip' : 'no') + '" data-k="' + k + '"><span class="n">' + pad(n + 1) + '</span><div><div class="q">' + rich(q.q) + '</div>' +
        '<dl class="rv"><dt>Your answer</dt><dd>' + yours + '</dd>' + (ok ? '' : '<dt>Correct answer</dt><dd><strong>' + rich(q.answer) + '</strong></dd>') + '<dt>Explanation</dt><dd class="w">' + rich(q.why) + '</dd></dl></div></div>';
    }).join('');
  }

  /* ---------------- Worked examples: try it first, or see it solved ---------------- */
  function examples(c, el) {
    var W = c.worked || [], P = (S.prefs[c.id] = S.prefs[c.id] || {}), done = (S.wx = S.wx || {})[c.id] = (S.wx[c.id] || {});
    var mode = P.wx || 'try', st = {}; // st[id] = {step, res}
    function num(v) { v = String(v).replace(/[₦n,\s]|naira|weeks?|days?|minutes?/gi, ''); return v === '' || isNaN(+v) ? null : +v; }
    function card(w, i) {
      var s = st[w.id] || (st[w.id] = { step: mode === 'show' ? w.steps.length : 0, res: null }), open = mode === 'show' || s.step >= w.steps.length, inp = w.input;
      var h = '<article class="wx' + (open ? ' open' : '') + '" data-w="' + w.id + '"><div class="wx-head"><span class="wx-n">' + (i + 1) + '</span><div><div class="eyebrow">' + esc(w.module) + (done[w.id] === 1 ? ' · <span style="color:var(--good)">solved ✓</span>' : '') + '</div><h3>' + rich(w.title) + '</h3></div></div>' +
        '<p class="wx-prob">' + rich(w.problem) + '</p><p class="wx-ask">' + rich(w.ask) + '</p>';
      if (mode === 'try') {
        if (s.res) h += '<div class="wx-res ' + (s.res.ok ? 'ok' : 'no') + '">' + (s.res.ok ? IC.check + ' Correct! ' : '✗ Not quite. ') + esc(s.res.msg) + '</div>';
        if (!open) {
          if (inp && inp.type === 'number' && !s.res) h += '<div class="wx-in"><input type="text" inputmode="decimal" placeholder="Your answer' + (inp.unit ? ' (' + esc(inp.unit) + ')' : '') + '" aria-label="Your answer"><button class="btn btn-ink btn-sm" data-act="check">Check</button></div>';
          else if (inp && inp.type === 'choice' && !s.res) h += '<div class="wx-opts">' + inp.options.map(function (o, k) { return '<button class="opt" data-act="pick" data-k="' + k + '">' + esc(o) + '</button>'; }).join('') + '</div>';
          else if (!inp && !s.res) h += '<textarea class="wx-pad" rows="3" placeholder="Work it out here first. Nothing is marked, it just helps you commit to an answer.">' + esc(s.pad || '') + '</textarea>';
        }
      }
      if (s.step > 0 || open) {
        h += '<div class="wx-sol"><div class="eyebrow">Step by step</div><ol class="wx-steps">' + w.steps.slice(0, open ? w.steps.length : s.step).map(function (t) { return '<li>' + rich(t) + '</li>'; }).join('') + '</ol>';
        if (open) h += '<div class="wx-ans"><span class="lab">Answer</span>' + rich(w.answer) + '</div><div class="note key"><span class="lab">Why it matters</span>' + rich(w.why) + '</div>';
        h += '</div>';
      }
      if (mode === 'try' && !open) h += '<div class="row wx-btns"><button class="btn btn-sm" data-act="step">' + (s.step ? 'Next step' : 'Show me step 1') + '</button><button class="btn btn-sm" data-act="all">Reveal full solution</button></div>';
      else if (mode === 'try') h += '<div class="row wx-btns"><button class="btn btn-sm" data-act="again">Try it again</button></div>';
      return h + '</article>';
    }
    function draw() {
      var n = W.filter(function (w) { return done[w.id] === 1; }).length;
      el.innerHTML = '<div class="intro-card wx-intro"><div><h2 class="h2">Worked examples</h2><p class="muted" style="margin:4px 0 0">' +
        (mode === 'try' ? 'Answer each one yourself first. Then check, or reveal the solution one step at a time, with the explanation.' : 'Every solution is open: the steps, the answer and why it matters.') + '</p></div>' +
        (W.length ? '<div class="pill" style="color:var(--good)">' + IC.check + n + ' of ' + W.length + ' solved</div>' : '') + '</div>' +
        '<div class="seg wide" id="wxmode" style="margin:16px 0"><button data-wm="try" class="' + (mode === 'try' ? 'on' : '') + '">Try it first<small>Answer, then see the solution</small></button><button data-wm="show" class="' + (mode === 'show' ? 'on' : '') + '">Show solutions<small>See every answer straight away</small></button></div>' +
        '<div class="wx-list">' + W.map(card).join('') + '</div>' +
        '<details class="wx-hand"><summary>' + IC.cards + ' The full worked examples from the handout</summary><div class="doc">' + docHTML(c.examples) + '</div></details>';
    }
    function settle(w, ok, msg) {
      var s = st[w.id]; s.res = { ok: ok, msg: msg }; s.step = w.steps.length;
      if (ok && done[w.id] !== 1) { done[w.id] = 1; save(); addXP(5, el.querySelector('[data-w="' + w.id + '"]')); }
      else if (!done[w.id]) { done[w.id] = 2; save(); }
    }
    draw();
    app.oninput = function (e) { var t = e.target.closest('.wx-pad'); if (t) st[t.closest('[data-w]').getAttribute('data-w')].pad = t.value; };
    app.onclick = function (e) {
      var b = e.target.closest('[data-wm]');
      if (b) { mode = P.wx = b.getAttribute('data-wm'); save(); st = {}; draw(); return; }
      b = e.target.closest('[data-act]'); if (!b) return;
      var id = b.closest('[data-w]').getAttribute('data-w'), w = W.filter(function (x) { return x.id === id; })[0], s = st[id], a = b.getAttribute('data-act');
      if (a === 'check') {
        var v = num(b.parentNode.querySelector('input').value);
        if (v == null) { toast('Type a number first'); return; }
        var ok = Math.abs(v - w.input.answer) <= (w.input.tol || 0.01);
        settle(w, ok, ok ? 'Here is how it works.' : 'You wrote ' + v + '. Follow the steps below.');
      } else if (a === 'pick') {
        var o = w.input.options[+b.getAttribute('data-k')], ok2 = o === w.input.answer;
        settle(w, ok2, ok2 ? 'Here is how it works.' : 'You chose "' + o + '". Follow the steps below.');
      } else if (a === 'step') { s.step++; if (s.step >= w.steps.length && !done[id]) { done[id] = 2; save(); } }
      else if (a === 'all') { s.step = w.steps.length; if (!done[id]) { done[id] = 2; save(); } }
      else if (a === 'again') { st[id] = { step: 0, res: null }; }
      var y = b.closest('[data-w]').getBoundingClientRect().top;
      draw();
      var nw = el.querySelector('[data-w="' + id + '"]'); window.scrollBy(0, nw.getBoundingClientRect().top - y);
    };
  }

  function mistakes(c, el) {
    var list = c.questions.concat(c.general || []).filter(function (q) { return S.mistakes[q.id]; });
    if (!list.length) { el.innerHTML = '<div class="empty">' + mascot('cheer', 'sm') + '<p class="h2">Nothing to fix</p><p>Questions you get wrong land here until you get them right.</p><a class="btn btn-ink" href="#/course/' + c.id + '/quiz">Build a quiz ' + ARROW + '</a></div>'; return; }
    el.innerHTML = '<div class="row" style="margin-bottom:8px"><div><h2 class="h2">' + list.length + ' to fix</h2><p class="muted" style="margin:4px 0 0">Answer one correctly and it leaves this list.</p></div><span class="spacer"></span><button class="btn btn-ink" id="retry">Retry them now ' + ARROW + '</button></div>' +
      '<div class="review">' + list.map(function (q, n) { var a = S.answers[q.id] || { w: 0 }; return '<div class="ritem no"><span class="n">' + pad(n + 1) + '</span><div><div class="q">' + rich(q.q) + '</div><div class="a"><strong>' + rich(q.answer) + '</strong> <span class="small muted num">· missed ' + a.w + '×</span></div><div class="w">' + rich(q.why) + '</div></div></div>'; }).join('') + '</div>';
    app.onclick = function (e) { if (e.target.closest('#retry')) { S.session[c.id] = makeSession(c, shuffle(list), 'practice'); save(); go('#/course/' + c.id + '/quiz?go=' + Date.now()); } };
  }

  /* ---------------- Plan ---------------- */
  function plan() {
    var cs = courses();
    var html = '<div class="eyebrow">Study plan</div><h1 class="display">Get <em>exam ready</em>.</h1><p class="lede">The path below ticks itself off from what you do in each course. The day-by-day plan is yours to tick.</p>' +
      '<section class="section"><div class="section-head"><h2 class="h2">Path to exam ready</h2><span class="small muted">Updates by itself</span></div><div class="plan-path">';
    cs.forEach(function (c) {
      var s = stats(c);
      var T = [
        ['Mark every key-point module as done', s.read === s.mods && s.mods > 0, s.read + '/' + s.mods, 'keypoints'],
        ['Know 80% of the flashcards', pct(s.known, s.cards) >= 80, s.known + '/' + s.cards, 'flashcards'],
        ['Get every question right at least once', s.solved === s.qn, s.solved + '/' + s.qn, 'quiz'],
        ['Clear the mistakes list', s.tried > 0 && !s.mistakes, s.mistakes + ' left', 'mistakes'],
        ['Score 85%+ on a timed exam of 70+ questions', s.exams.some(function (e) { return e.mode === 'exam' && e.total >= Math.min(70, s.qn) && pct(e.score, e.total) >= 85; }), s.best ? 'best ' + s.best + '%' : '—', 'quiz?mode=exam']
      ];
      var n = T.filter(function (t) { return t[1]; }).length;
      html += '<div class="plan-card" style="' + tint(c.color) + '"><div class="row" style="margin:0 0 10px"><span class="swatch"></span><h3 class="h3">' + esc(c.title) + '</h3><span class="spacer"></span><span class="num small muted">' + n + '/5</span></div>' + meter(pct(n, 5)) +
        T.map(function (t) { return '<div class="task ' + (t[1] ? 'done' : '') + '"><span class="tick ' + (t[1] ? 'on' : '') + '"></span><a class="t" href="#/course/' + c.id + '/' + t[3] + '" style="text-decoration:none">' + t[0] + '</a><span class="p">' + t[2] + '</span></div>'; }).join('') + '</div>';
    });
    var days = [
      ['Day one', ['Read the key points for every module and mark them done.', 'Write down five things that were new to you.']],
      ['Day two', ['Go through every flashcard, term first.', 'Go through them again, meaning first. Repeat the Learning pile until it is empty.']],
      ['Day three', ['Redo the SPI/CPI, PERT and parametric sums by hand (Worked examples).', 'Practice quiz: 30 questions per course.']],
      ['Day four', ['Timed exam: 100 Project Management questions.', 'Fix every mistake from it.']],
      ['Day five', ['Timed exam: 100 Personal Effectiveness questions.', 'Fix every mistake from it.']],
      ['Night before', ['Cheat sheets and the common traps list only.', 'Sleep. Physical energy matters (PE Module 4).']],
      ['Exam morning', ['Two minutes of breathing: in for 4, out for 6.', 'Read the last line of each question first.']]
    ];
    html += '</div></section><section class="section"><div class="section-head"><h2 class="h2">Day by day</h2><button class="btn btn-quiet btn-sm" id="clr">Clear ticks</button></div>' +
      days.map(function (d, di) { return '<div class="day"><div class="d">' + d[0] + '</div><div>' + d[1].map(function (t, ti) { var id = 'd' + di + 't' + ti; return '<label class="task ' + (S.plan[id] ? 'done' : '') + '"><input type="checkbox" data-p="' + id + '"' + (S.plan[id] ? ' checked' : '') + '><span class="t">' + esc(t) + '</span></label>'; }).join('') + '</div></div>'; }).join('') + '</section>';
    view(html);
    app.onchange = function (e) { var id = e.target.getAttribute('data-p'); if (!id) return; if (e.target.checked) { S.plan[id] = 1; studied(); } else delete S.plan[id]; save(); e.target.closest('.task').classList.toggle('done', e.target.checked); };
    app.onclick = function (e) { if (e.target.closest('#clr')) { S.plan = {}; save(); plan(); } };
  }

  /* ---------------- Tips ---------------- */
  /* ---------------- Timetable ---------------- */
  var TT = null;
  function lagosToday() { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Lagos', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch (e) { var d = new Date(Date.now() + 3600e3); return d.toISOString().slice(0, 10); } }
  function ttDate(iso, o) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)).toLocaleDateString('en-GB', Object.assign({ timeZone: 'UTC' }, o)); }
  function timetable(q) {
    if (!TT) { view('<div class="empty">' + mascot('sad', 'sm') + '<p class="h2">Timetable not loaded</p><p>Check your connection and refresh.</p></div>'); return; }
    var today = lagosToday(), all = [], P = S.prefs, filt = P.ttf || 'all', term = '', wk = '';
    TT.weeks.forEach(function (w) { w.days.forEach(function (d) { all.push(d); }); });
    var cls = all.filter(function (d) { return d.kind === 'class'; }), doneN = cls.filter(function (d) { return d.date < today; }).length;
    var nowWk = (all.filter(function (d) { return d.date <= today && d.week; }).pop() || {}).week || 0, maxWk = Math.max.apply(null, all.map(function (d) { return d.week || 0; }));
    var next = all.filter(function (d) { return d.date >= today && d.kind !== 'break'; })[0];
    var test = all.filter(function (d) { return d.date >= today && (d.kind === 'test' || d.tests); })[0];
    var daysTo = function (iso) { return Math.round((Date.parse(iso) - Date.parse(today)) / 864e5); };
    var who = {};
    cls.forEach(function (d) { d.sessions.forEach(function (x) { x.faculty.forEach(function (f) { var o = who[f] = who[f] || { n: 0, next: null, courses: {} }; o.n++; o.courses[x.course] = 1; if (d.date >= today && !o.next) o.next = d.date; }); }); });
    function people(x) {
      if (!x.faculty.length && !x.supervisor) return '';
      return '<div class="tt-ppl">' + (x.faculty.length ? '<span class="tt-lab">Faculty</span>' + x.faculty.map(function (f) { return '<button class="tt-who" data-who="' + esc(f) + '" title="Show all of ' + esc(f) + '’s sessions">' + esc(f) + '</button>'; }).join('<span class="tt-dot">·</span>') : '') + (x.supervisor ? '<span class="tt-lab sup">Supervisor</span><span class="tt-sup">' + esc(x.supervisor) + '</span>' : '') + '</div>';
    }
    function sessHTML(x) {
      var slot = x.slot === 'AM' ? 'Morning' : x.slot === 'PM' ? 'Afternoon' : x.slot;
      return '<div class="tt-s">' + (slot ? '<span class="tt-slot ' + (x.slot === 'PM' ? 'pm' : 'am') + '">' + esc(slot) + '</span>' : '') +
        '<div class="tt-c">' + esc(x.course) + (x.link && C[x.link] ? ' <a class="link small" href="#/course/' + x.link + '">Study it here ' + ARROW + '</a>' : '') + '</div>' +
        (x.topic ? '<div class="tt-t">' + esc(x.topic) + '</div>' : '') + people(x) + '</div>';
    }
    function state(iso) { return iso < today ? 'done' : iso === today ? 'today' : 'next'; }
    var dn = {}, dd = dayDates(); Object.keys(dd).forEach(function (k) { dn[dd[k]] = +k; });
    function dateBlock(d) { return '<div class="tt-date"><span>' + ttDate(d.date, { weekday: 'short' }) + '</span><b>' + ttDate(d.date, { day: 'numeric' }) + '</b><span>' + ttDate(d.date, { month: 'short' }) + '</span>' + (dn[d.date] ? '<em>Day ' + dn[d.date] + '</em>' : '') + '</div>'; }
    function dayHTML(d) {
      var st = state(d.date), badge = st === 'done' ? '<span class="tt-badge done">' + IC.check + 'Done</span>' : st === 'today' ? '<span class="tt-badge today">Today</span>' : '';
      var text = (d.label || '') + (d.tests ? ' weekly test' : '') + ' ' + (d.sessions || []).map(function (x) { return x.course + ' ' + x.topic + ' ' + x.faculty.join(' ') + ' ' + x.supervisor; }).join(' ');
      var tb = d.tests ? '<div class="tt-s tt-test"><div class="tt-c">' + IC.trophy + ' Weekly test: Week ' + d.tests.join(' and Week ') + '</div><div class="tt-t">Written this Monday, course by course.</div></div>' : '';
      var body = tb + (d.kind === 'test' ? '<div class="tt-s"><div class="tt-c">' + IC.trophy + ' Weekly test</div><div class="tt-t">Covers this week’s sessions.</div></div>'
        : d.kind === 'break' ? '<div class="tt-s"><div class="tt-c">' + esc(d.label) + '</div></div>'
        : (d.label ? '<div class="tt-c" style="margin-bottom:6px">' + esc(d.label) + '</div>' : '') + d.sessions.map(sessHTML).join(''));
      return '<article class="tt-day ' + st + ' k-' + d.kind + '" data-st="' + st + '" data-x="' + esc(text.toLowerCase()) + '" id="d-' + d.date + '">' + dateBlock(d) + '<div class="tt-body">' + badge + body + '</div></article>';
    }
    function weekHTML(w) {
      var d0 = w.days[0].date, d1 = w.days[w.days.length - 1].date, allBreak = w.days.every(function (d) { return d.kind === 'break'; });
      var title = w.week ? 'Week ' + w.week : allBreak ? w.days[0].label : 'Before week 1';
      if (!w.week && w.days.some(function (d) { return d.kind === 'class'; })) title = d0 < '2026-12-01' ? 'Orientation week' : title;
      var wd = w.days.every(function (d) { return d.date < today; });
      var inner = allBreak ? '<article class="tt-day k-break ' + (d1 < today ? 'done' : '') + '" data-st="' + (d1 < today ? 'done' : 'next') + '" data-x="' + esc(w.days[0].label.toLowerCase()) + '"><div class="tt-body"><div class="tt-s"><div class="tt-c">' + esc(w.days[0].label) + '</div><div class="tt-t">No classes ' + ttDate(d0, { day: 'numeric', month: 'short' }) + ' to ' + ttDate(d1, { day: 'numeric', month: 'short' }) + '.</div></div></div></article>'
        : w.days.map(dayHTML).join('');
      var fk = 'tw' + (w.week || d0);
      return '<section class="tt-week' + (wd ? ' wdone' : '') + foldCls(fk) + '" data-foldt="' + fk + '" data-wk="' + (w.week || 0) + '"><div class="tt-wh"><h2 class="h2">' + esc(title) + (wd ? ' <span class="tt-wtick">' + IC.check + '</span>' : '') + '</h2>' + foldBtn(fk, title) + '<span class="muted small">' + ttDate(d0, { day: 'numeric', month: 'short' }) + ' – ' + ttDate(d1, { day: 'numeric', month: 'short', year: 'numeric' }) + '</span></div><div class="tt-days">' + inner + '</div></section>';
    }
    var hero = next ? '<div class="tt-next ' + (next.date === today ? 'is-today' : '') + '"><div class="eyebrow">' + (next.date === today ? 'Today' : daysTo(next.date) === 1 ? 'Tomorrow' : 'Next up · in ' + daysTo(next.date) + ' days') + ' · ' + ttDate(next.date, { weekday: 'long', day: 'numeric', month: 'long' }) + '</div>' +
      (next.kind === 'test' ? '<div class="tt-c big">' + IC.trophy + ' Weekly test</div>' : (next.tests ? '<div class="tt-c big">' + IC.trophy + ' Weekly test: Week ' + next.tests.join(' and Week ') + '</div>' : '') + next.sessions.map(sessHTML).join('')) + '</div>' : '<div class="tt-next"><div class="eyebrow">Bootcamp complete</div><div class="tt-c big">Every day is done. Well done!</div></div>';
    var html = '<div class="eyebrow">Timetable</div><h1 class="display">Cohort 1 <em>calendar</em>.</h1><p class="lede">' + esc(TT.range) + '. Each day ticks itself off once it has passed (Lagos time).</p>' +
      '<div class="tt-stats">' + stat('good', IC.check, doneN + '/' + cls.length, 'Class days done') + stat('brand', IC.plan, nowWk ? nowWk + '/' + maxWk : '—', 'Current week') + stat('gold', IC.trophy, test ? (daysTo(test.date) === 0 ? 'Today' : daysTo(test.date) + 'd') : '—', 'To next weekly test') + '</div>' +
      '<div class="tt-bar"><span style="width:' + pct(doneN, cls.length) + '%"></span></div>' + hero +
      '<div class="tt-tools"><div class="seg" id="ttf">' + [['all', 'All days'], ['next', 'Coming up'], ['done', 'Done']].map(function (f) { return '<button data-f="' + f[0] + '" class="' + (filt === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>' +
      '<select class="gsel" id="ttw" aria-label="Week"><option value="">All weeks</option>' + (nowWk ? '<option value="' + nowWk + '">This week (Week ' + nowWk + ')</option>' : '') + TT.weeks.filter(function (w) { return w.week; }).map(function (w) { return '<option value="' + w.week + '">Week ' + w.week + '</option>'; }).join('') + '</select>' +
      '<input class="tt-q" id="ttq" type="search" placeholder="Find a course or facilitator" aria-label="Find a course or facilitator"><button class="btn btn-sm" id="ttToday">Jump to today</button></div>' +
      '<p class="muted tt-none" hidden>No days match.</p><div id="ttWeeks">' + TT.weeks.map(weekHTML).join('') + '</div>' +
      '<section class="section"><div class="section-head"><h2 class="h2">Facilitators</h2></div><div class="tt-fac">' + Object.keys(who).sort().map(function (f) { var o = who[f]; return '<button class="tt-f" data-who="' + esc(f) + '"><b>' + esc(f) + '</b><span>' + o.n + ' session' + (o.n > 1 ? 's' : '') + ' · ' + esc(Object.keys(o.courses).slice(0, 2).join(', ')) + (Object.keys(o.courses).length > 2 ? '…' : '') + '</span><span class="tt-fn">' + (o.next ? 'Next: ' + ttDate(o.next, { weekday: 'short', day: 'numeric', month: 'short' }) : 'All sessions done') + '</span></button>'; }).join('') + '</div><p class="small muted" style="margin-top:12px">Supervisor for every session: Olabode.</p></section>';
    view(html);
    function apply() {
      var any = 0;
      $$('.tt-week').forEach(function (w) {
        var vis = 0;
        if (wk && w.getAttribute('data-wk') !== wk) { w.hidden = true; return; }
        w.querySelectorAll('.tt-day').forEach(function (d) { var on = (filt === 'all' || (filt === 'done' ? d.getAttribute('data-st') === 'done' : d.getAttribute('data-st') !== 'done')) && (!term || d.getAttribute('data-x').indexOf(term) >= 0); d.hidden = !on; if (on) vis++; });
        w.hidden = !vis; any += vis;
      });
      $('.tt-none').hidden = any > 0;
    }
    apply();
    app.oninput = function (e) { if (e.target.id === 'ttq') { term = e.target.value.trim().toLowerCase(); apply(); } };
    app.onchange = function (e) { if (e.target.id === 'ttw') { wk = e.target.value; apply(); } };
    app.onclick = function (e) {
      var b = e.target.closest('[data-f]');
      if (b) { filt = P.ttf = b.getAttribute('data-f'); save(); $$('#ttf button').forEach(function (x) { x.classList.toggle('on', x === b); }); apply(); return; }
      b = e.target.closest('[data-who]');
      if (b) { var n = b.getAttribute('data-who'); $('#ttq').value = n; term = n.toLowerCase(); filt = 'all'; $$('#ttf button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-f') === 'all'); }); apply(); $('.tt-tools').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (e.target.closest('#ttToday')) {
        var t = document.getElementById('d-' + today) || $$('.tt-day').filter(function (d) { return d.getAttribute('data-st') !== 'done' && !d.hidden; })[0];
        if (t) { t.scrollIntoView({ behavior: 'smooth', block: 'center' }); t.classList.add('flash'); setTimeout(function () { t.classList.remove('flash'); }, 1400); }
      }
    };
    if (q.get('today')) setTimeout(function () { $('#ttToday').click(); }, 50);
  }

  function tips() {
    view('<div class="eyebrow">Exam tips</div><h1 class="display">How to <em>answer</em>.</h1><p class="lede">Objective questions reward careful reading. These habits and traps come straight from the course material.</p>' +
      '<div class="section">' + docHTML(GUIDE.tips) + '<section class="section"><div class="section-head"><h2 class="h2">Acronyms by topic</h2></div><div class="acro-cols">' +
      courses().map(function (c) { return '<div style="' + tint(c.color) + '"><h3 class="h3" style="color:var(--course);margin-bottom:10px">' + esc(c.title) + '</h3>' + acronymHTML((GUIDE.acronymGroups || []).filter(function (g) { return g.course === c.id; })) + '</div>'; }).join('') + '</div></section></div>');
  }

  /* ---------------- Forecast (Harold, 23 Dec): read-ahead notes and practice questions for the classes still to come.
     Preparation from general knowledge, not slides: kept out of every course bank, stats and the dashboard. ---------------- */
  var FC = null, FCQ = null;
  function forecast(tab, q, sid, sv) {
    if (!FC) { view('<p class="loading">Loading…</p>'); Promise.all([getJSON('data/forecast.json'), getJSON('data/catalog.json')]).then(function (r) { FC = r[0]; FC.cat = r[1]; route(); }, function () { view('<div class="empty"><p class="h2">The forecast could not load</p><a class="link" href="#/">Back to the dashboard</a></div>'); }); return; }
    var weeks = FC.weeks, all = [];
    weeks.forEach(function (w) { w.sessions.forEach(function (s) { s.questions.forEach(function (x) { all.push({ q: x, s: s, w: w }); }); }); });
    var tabs = [['overview', 'Overview'], ['courses', 'All courses'], ['paths', 'Career paths'], ['tools', 'Tools to install']].concat(weeks.map(function (w) { return ['week' + w.week, 'Week ' + w.week]; })).concat([['quiz', 'Forecast quiz']]);
    var S1 = null, W1 = null;
    if (tab === 'session') weeks.forEach(function (w) { w.sessions.forEach(function (s) { if (s.id === sid) { S1 = s; W1 = w; } }); });
    if (S1) tab = 'week' + W1.week;
    else if (!tabs.some(function (t) { return t[0] === tab; })) tab = 'overview';
    var quiz = tab === 'quiz' || !!S1, note = FC.note.replace(/^Preparation, not class content\.\s*/, '');
    var head = '<div style="' + tint('#6d28d9') + '"><div class="eyebrow">Forecast · 6 January to 24 February</div>' + (quiz ? '' : '<h1 class="display">What is <em>coming</em>.</h1>' +
      '<p class="lede">Read ahead for every class still to come, with the tools to install and objective practice questions.</p>') +
      '<div class="note warn fc-flag"><span class="lab">Preparation, not class content</span>' + (quiz ? 'From general knowledge, not slides. Not part of any course quiz or your scores.' : esc(note) + ' These questions are not part of any course quiz or your scores.') + '</div>' +
      '<nav class="tabs" aria-label="Forecast">' + tabs.map(function (t) { return '<a href="#/forecast/' + t[0] + '" class="' + (t[0] === tab ? 'active' : '') + '">' + t[1] + '</a>'; }).join('') + '</nav><div id="fct"></div></div>';
    view(head);
    var act = $('.tabs a.active'); if (act && act.scrollIntoView) act.parentNode.scrollLeft = act.offsetLeft - 16;
    var el = $('#fct');
    if (tab === 'overview') { el.innerHTML = '<div class="doc fc-doc">' + FC.start + '</div>'; return; }
    if (tab === 'tools') { el.innerHTML = '<div class="doc fc-doc">' + FC.tools + '</div>'; return; }
    if (tab === 'courses' || tab === 'paths') return fcCatalog(el, tab, q);
    if (S1) return fcSession(el, S1, W1, sv);
    if (tab.indexOf('week') === 0) {
      var w = weeks.filter(function (x) { return 'week' + x.week === tab; })[0], nq = 0;
      w.sessions.forEach(function (s) { nq += s.questions.length; });
      el.innerHTML = '<div class="doc fc-doc">' + w.intro + (nq ? '<div class="row" style="margin-top:14px"><a class="btn btn-ink" href="#/forecast/quiz?w=' + w.week + '">Practise Week ' + w.week + ' · ' + nq + ' questions ' + ARROW + '</a></div>' : '') +
        '</div>' +
        '<div class="fc-cards">' + w.sessions.map(function (s) {
          var hs = s.slides && s.slides.length;
          return '<article class="fc-card"><div class="eyebrow">' + esc((s.title.split(':')[0] || '')) + '</div><h3 class="h3"><a href="#/forecast/session/' + s.id + '/' + (hs ? 'slides' : 'notes') + '">' + esc(s.title.indexOf(':') > 0 ? s.title.slice(s.title.indexOf(':') + 1).trim() : s.title) + '</a></h3>' +
            (s.lead ? '<p class="small muted">Lead: ' + esc(s.lead) + '</p>' : '') + (s.line ? '<p>' + esc(s.line) + '</p>' : '') +
            '<div class="row">' + (hs ? '<a class="btn btn-sm btn-ink" href="#/forecast/session/' + s.id + '/slides">Forecast slides · ' + s.slides.length + '</a>' : '') +
            '<a class="btn btn-sm" href="#/forecast/session/' + s.id + '/notes">Notes</a>' +
            (s.practical ? '<a class="btn btn-sm" href="#/forecast/session/' + s.id + '/practical">Practical</a>' : '') +
            (s.questions.length ? '<a class="btn btn-sm" href="#/forecast/quiz?s=' + s.id + '">' + s.questions.length + ' questions</a>' : '') + '</div></article>';
        }).join('') + '</div>';
      return;
    }
    // Quiz
    var wsel = q.get('w'), ssel = q.get('s');
    function pool() { return all.filter(function (x) { return ssel ? x.s.id === ssel : wsel ? String(x.w.week) === wsel : true; }); }
    if (!FCQ || FCQ.key !== (wsel || '') + '|' + (ssel || '') || q.get('new')) {
      if (!q.get('go')) {
        var scope = ssel ? all.filter(function (x) { return x.s.id === ssel; })[0] : null;
        el.innerHTML = '<div class="doc fc-doc"><h2>Forecast quiz</h2><p>Objective A to D questions from the read-ahead notes, in the style of the weekly papers: 20 questions in 15 minutes. You see the answer after each one.</p>' +
          '<div class="fc-setup"><label>Cover<select id="fcScope"><option value="">Every week · ' + all.length + ' questions</option>' + weeks.filter(function (w) { return w.sessions.some(function (s) { return s.questions.length; }); }).map(function (w) {
            var n = 0; w.sessions.forEach(function (s) { n += s.questions.length; });
            return '<optgroup label="Week ' + w.week + '"><option value="w' + w.week + '"' + (wsel === String(w.week) && !ssel ? ' selected' : '') + '>All of Week ' + w.week + ' · ' + n + '</option>' + w.sessions.filter(function (s) { return s.questions.length; }).map(function (s) { return '<option value="s' + s.id + '"' + (ssel === s.id ? ' selected' : '') + '>' + esc(s.title) + ' · ' + s.questions.length + '</option>'; }).join('') + '</optgroup>';
          }).join('') + '</select></label><label>Questions<select id="fcN"><option value="20" selected>20</option><option value="10">10</option><option value="0">All of them</option></select></label></div>' +
          '<div class="row" style="margin-top:16px"><button class="btn btn-ink" id="fcGo">Start ' + ARROW + '</button></div>' + (scope ? '' : '') + '</div>';
        app.onclick = function (e) {
          if (!e.target.closest('#fcGo')) return;
          var v = $('#fcScope').value, n = +$('#fcN').value, p = new URLSearchParams();
          if (v.charAt(0) === 'w') p.set('w', v.slice(1)); if (v.charAt(0) === 's') p.set('s', v.slice(1));
          wsel = p.get('w'); ssel = p.get('s');
          var items = shuffle(pool()); if (n) items = items.slice(0, n);
          FCQ = { key: (wsel || '') + '|' + (ssel || ''), items: items.map(function (x) { return { x: x, picked: null }; }), pos: 0 };
          p.set('go', '1'); go('#/forecast/quiz?' + p.toString());
        };
        return;
      }
      var items0 = shuffle(pool()).slice(0, 20);
      FCQ = { key: (wsel || '') + '|' + (ssel || ''), items: items0.map(function (x) { return { x: x, picked: null }; }), pos: 0 };
    }
    function draw() {
      var se = FCQ, n = se.items.length;
      if (se.pos >= n) {
        var sc = se.items.filter(function (i) { return i.picked === i.x.q.a; }).length, miss = se.items.filter(function (i) { return i.picked !== i.x.q.a; });
        el.innerHTML = '<div class="doc fc-doc"><h2>' + sc + ' of ' + n + ' correct · ' + pct(sc, n) + '%</h2>' + meter(pct(sc, n), pct(sc, n) >= 80 ? 'good' : '') +
          (miss.length ? '<h3>Review what you missed</h3><ol class="fc-miss">' + miss.map(function (i) { return '<li><strong>' + esc(i.x.q.q) + '</strong><br>Answer: ' + 'ABCD'[i.x.q.a] + '. ' + esc(i.x.q.o[i.x.q.a]) + ' <span class="muted small">· ' + esc(i.x.s.title) + '</span></li>'; }).join('') + '</ol>' : '<p>Every answer right.</p>') +
          '<div class="row" style="margin-top:16px"><button class="btn btn-ink" id="fcAgain">New quiz ' + ARROW + '</button>' + (miss.length ? '<button class="btn" id="fcMiss">Retry the ' + miss.length + ' missed</button>' : '') + '<a class="btn" href="#/forecast/quiz?new=1">Change what it covers</a></div></div>';
        return;
      }
      var it = se.items[se.pos], qq = it.x.q, shown = it.picked != null;
      el.innerHTML = '<div class="qwrap"><div class="qmeta">Question ' + (se.pos + 1) + ' of ' + n + ' · ' + esc(it.x.s.title) + '</div>' + meter(pct(se.pos, n), 'ink') +
        '<h2 class="qtext">' + esc(qq.q) + '</h2><div class="opts">' + qq.o.map(function (o, i) {
          var cls = shown ? (i === qq.a ? 'right' : i === it.picked ? 'wrong' : '') : '';
          return '<button class="opt ' + cls + '" data-fo="' + i + '"' + (shown ? ' aria-disabled="true"' : '') + '><span class="l">' + 'ABCD'[i] + '</span><span>' + esc(o) + '</span></button>'; }).join('') + '</div>' +
        (shown ? '<div class="note ' + (it.picked === qq.a ? '' : 'warn') + '"><span class="lab">' + (it.picked === qq.a ? 'Correct' : 'Answer: ' + 'ABCD'[qq.a]) + '</span>' + esc(it.picked === qq.a ? (qq.why || qq.o[qq.a]) : qq.o[qq.a] + (qq.why ? '. ' + qq.why : '')) + '</div>' +
          '<div class="row"><button class="btn btn-ink" id="fcNext">' + (se.pos + 1 < n ? 'Next ' + ARROW : 'See results') + '</button></div>' : '') + '</div>';
    }
    draw();
    app.onclick = function (e) {
      var o = e.target.closest('[data-fo]'), it = FCQ.items[FCQ.pos];
      if (o && it && it.picked == null) { it.picked = +o.getAttribute('data-fo'); draw(); return; }
      if (e.target.closest('#fcNext')) { FCQ.pos++; draw(); window.scrollTo(0, 0); return; }
      if (e.target.closest('#fcAgain')) { FCQ = { key: FCQ.key, items: shuffle(pool()).slice(0, FCQ.items.length).map(function (x) { return { x: x, picked: null }; }), pos: 0 }; draw(); return; }
      if (e.target.closest('#fcMiss')) { FCQ = { key: FCQ.key, items: shuffle(FCQ.items.filter(function (i) { return i.picked !== i.x.q.a; })).map(function (i) { return { x: i.x, picked: null }; }), pos: 0 }; draw(); }
    };
  }



  // All courses and career paths (Harold, 23 Dec): every course numbered, multi-part courses kept separate, grouped by path.
  function fcCatalog(el, tab, q) {
    var cat = FC.cat, P = {}, today = lagosToday();
    cat.paths.forEach(function (p) { P[p.id] = p; });
    function href(c) { return !c.link ? '' : c.link.indexOf('fc') === 0 ? '#/forecast/session/' + c.link + '/slides' : c.link === 'week11' ? '#/forecast/week11' : C[c.link] ? '#/course/' + c.link : ''; }
    function done(c) { return c.end < today; }
    function row(c) {
      var h = href(c);
      return '<li class="cat-row' + (done(c) ? ' done' : '') + '"><span class="cat-n">' + c.n + '</span><div class="cat-b"><div class="cat-t">' + (h ? '<a href="' + h + '">' + esc(c.name) + '</a>' : esc(c.name)) + '</div>' +
        '<div class="small muted">' + esc(c.date) + ' · ' + (done(c) ? 'Done' : 'Coming up') + (h ? (done(c) ? (C[c.link] ? ' · study it' : '') : ' · forecast') : '') + '</div><p>' + esc(c.summary) + '</p>' +
        (tab === 'courses' ? '<div class="cat-tags">' + c.paths.map(function (id) { return '<a class="cat-tag" href="#/forecast/paths?p=' + id + '">' + esc(P[id].name) + '</a>'; }).join('') + '</div>' : '') + '</div></li>';
    }
    if (tab === 'courses') {
      var nd = cat.courses.filter(done).length;
      el.innerHTML = '<div class="doc fc-doc"><h2>All courses</h2><p>Every course in the bootcamp, numbered in the order it is taught. Courses that come in parts are listed separately, such as SQL 1, 2 and 3. <strong>' + nd + ' of ' + cat.courses.length + '</strong> are done.</p><ol class="cat-list">' + cat.courses.map(row).join('') + '</ol></div>';
      return;
    }
    var pick = q.get('p');
    el.innerHTML = '<div class="doc fc-doc"><h2>Career paths</h2><p>The same courses grouped by the career path they lead to. A course can sit under more than one path. Numbers match the All courses list.</p>' +
      '<div class="cat-paths">' + cat.paths.map(function (p) { var n = cat.courses.filter(function (c) { return c.paths.indexOf(p.id) >= 0; }).length; return '<a href="#" data-pj="' + p.id + '" class="cat-pill">' + esc(p.name) + ' · ' + n + '</a>'; }).join('') + '</div></div>' +
      cat.paths.map(function (p) {
        var cs = cat.courses.filter(function (c) { return c.paths.indexOf(p.id) >= 0; });
        return '<section class="doc fc-doc cat-path" id="path-' + p.id + '"><h2>' + esc(p.name) + '</h2><p class="muted">' + esc(p.desc) + ' ' + cs.length + ' courses.</p><ol class="cat-list">' + cs.map(row).join('') + '</ol></section>';
      }).join('');
    function jump(id) { var t = document.getElementById('path-' + id); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    app.onclick = function (e) { var j = e.target.closest('[data-pj]'); if (j) { e.preventDefault(); jump(j.getAttribute('data-pj')); } };
    if (pick) setTimeout(function () { jump(pick); }, 50);
  }

  function fcSession(el, s, w, sv) {
    var views = [['slides', 'Forecast slides', s.slides && s.slides.length], ['notes', 'Notes', 1], ['practical', 'Practical for ' + (s.title.indexOf(':') > 0 ? s.title.slice(s.title.indexOf(':') + 1).trim() : s.title), s.practical]].filter(function (v) { return v[2]; });
    if (!views.some(function (v) { return v[0] === sv; })) sv = views[0][0];
    var base = '#/forecast/session/' + s.id + '/';
    var top = '<div class="crumbs"><a href="#/forecast/week' + w.week + '">← Week ' + w.week + '</a></div><h2 class="h2 fc-st">' + esc(s.title) + '</h2>' + (s.lead ? '<p class="small muted">Lead: ' + esc(s.lead) + '</p>' : '') +
      '<div class="row fc-views">' + views.map(function (v) { return '<a class="btn btn-sm' + (v[0] === sv ? ' btn-ink' : '') + '" href="' + base + v[0] + '">' + esc(v[1]) + '</a>'; }).join('') +
      (s.questions.length ? '<a class="btn btn-sm" href="#/forecast/quiz?s=' + s.id + '">Practise · ' + s.questions.length + ' questions</a>' : '') + '</div>';
    if (sv === 'notes') { el.innerHTML = top + '<div class="doc fc-doc">' + s.html + '</div>'; return; }
    if (sv === 'practical') { el.innerHTML = top + '<div class="doc fc-doc fc-prac">' + s.practical + '</div>'; return; }
    var i = 0, n = s.slides.length;
    function drawS() {
      var sl = s.slides[i], rich = typeof sl === 'object' && sl.k !== 'old';
      $('#fcSl').innerHTML = (rich ? '<div class="fs-frame"><div class="fs-num">' + (i + 1) + ' / ' + n + '</div>' + sl.h + '</div>' : '<div class="fc-slide doc fc-doc"><div class="fc-sn">Forecast slide ' + (i + 1) + ' / ' + n + '</div>' + (typeof sl === 'object' ? sl.h : sl) + '</div>') +
        '<div class="fc-snav"><button class="btn" id="fsP"' + (i ? '' : ' disabled') + '>← Previous</button>' + (n > 14 ? '<select class="fs-jump" aria-label="Jump to slide">' + s.slides.map(function (x, k) { return '<option value="' + k + '"' + (k === i ? ' selected' : '') + '>' + (k + 1) + '. ' + esc(typeof x === 'object' ? (x.k === 'section' ? '· ' + x.t + ' ·' : x.t) : '') + '</option>'; }).join('') + '</select>' : '<div class="fc-dots">' + s.slides.map(function (_, k) { return '<button data-fs="' + k + '" class="' + (k === i ? 'on' : '') + '" aria-label="Slide ' + (k + 1) + '"></button>'; }).join('') + '</div>') +
        (i < n - 1 ? '<button class="btn btn-ink" id="fsN">Next →</button>' : '<a class="btn btn-ink" href="#/forecast/quiz?s=' + s.id + '">Practise ' + ARROW + '</a>') + '</div>';
      fitS();
    }
    // Light slides get bigger text so the 16:9 frame is filled, like a real lecture slide.
    function fitS() {
      var f = $('#fcSl .fs'); if (!f || f.offsetWidth < 600 || /fs-cover|fs-sec/.test(f.className)) return;
      var base = parseFloat(getComputedStyle(f).fontSize), k = 1;
      function over() { return f.offsetHeight > f.offsetWidth * 9 / 16 + 2; }
      if (over()) return;
      while (k < 1.4) { f.style.fontSize = (base * (k + 0.05)) + 'px'; if (over()) { f.style.fontSize = (base * k) + 'px'; break; } k += 0.05; }
    }
    el.innerHTML = top + '<div id="fcSl"></div>';
    drawS();
    app.onchange = function (e) { if (e.target.classList.contains('fs-jump')) { i = +e.target.value; drawS(); } };
    app.onclick = function (e) {
      var d = e.target.closest('[data-fs]');
      if (d) { i = +d.getAttribute('data-fs'); drawS(); return; }
      if (e.target.closest('#fsP') && i) { i--; drawS(); return; }
      if (e.target.closest('#fsN') && i < n - 1) { i++; drawS(); }
    };
    function key(e) { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' && i < n - 1) { i++; drawS(); } if (e.key === 'ArrowLeft' && i) { i--; drawS(); } }
    document.addEventListener('keydown', key); cleanup = function () { document.removeEventListener('keydown', key); };
  }

  /* ---------------- Search ---------------- */
  function btext(b) { return b.text ? plain(b.text) : b.items ? b.items.map(plain).join(' · ') : b.rows ? b.rows.map(function (r) { return r.map(plain).join(' | '); }).join(' · ') : ''; }
  function search(q) {
    $('#searchInput').value = q;
    var term = q.trim().toLowerCase();
    var html = '<div class="eyebrow">Search</div><form id="bs" style="margin:12px 0 24px"><input class="bigsearch" type="search" value="' + esc(q) + '" placeholder="Try: critical path, SMART, Johari" aria-label="Search"></form>';
    if (term.length < 2) { view(html + '<p class="muted">Type at least two letters. Searches key points, notes, flashcards, questions and examples in every course.</p>'); }
    else {
      var res = [];
      courses().forEach(function (c) {
        (c.keypoints || []).forEach(function (m) { m.points.concat([m.remember]).forEach(function (p) { if (plain(p).toLowerCase().indexOf(term) >= 0) res.push({ c: c, k: 'Key point', t: m.title, x: plain(p), h: '#/course/' + c.id + '/keypoints', w: 0 }); }); });
        c.flashcards.forEach(function (f) { if ((f.term + ' ' + f.meaning).toLowerCase().indexOf(term) >= 0) res.push({ c: c, k: 'Flashcard', t: f.term, x: f.meaning, h: '#/course/' + c.id + '/flashcards', w: f.term.toLowerCase().indexOf(term) >= 0 ? 0 : 1 }); });
        [['notes', 'Full notes', 2], ['examples', 'Worked example', 3], ['cheatsheet', 'Cheat sheet', 3]].forEach(function (d) {
          sections(c[d[0]]).forEach(function (s) { s.blocks.forEach(function (b) { var x = btext(b); if (x.toLowerCase().indexOf(term) >= 0) res.push({ c: c, k: d[1], t: plain(s.title), x: x, h: '#/course/' + c.id + '/' + d[0], w: d[2] }); }); });
        });
        if (c.slideData) c.slideData.slides.forEach(function (sl) { var x = sl.title + ' · ' + sl.text.join(' · '); if (x.toLowerCase().indexOf(term) >= 0) res.push({ c: c, k: 'Slide ' + sl.n, t: sl.title, x: sl.text.join(' · '), h: '#/course/' + c.id + '/slides?s=' + sl.n, w: 2 }); });
        c.questions.forEach(function (qq) { if ((qq.q + ' ' + qq.answer).toLowerCase().indexOf(term) >= 0) res.push({ c: c, k: 'Question', t: qq.q, x: 'Answer: ' + qq.answer + '. ' + qq.why, h: '#/course/' + c.id + '/quiz?section=' + qq.section, w: 4 }); });
      });
      res.sort(function (a, b) { return a.w - b.w; });
      var re = new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      function hi(s) { s = String(s); var i = s.toLowerCase().indexOf(term); if (s.length > 200) { var a = Math.max(0, i - 70); s = (a ? '…' : '') + s.slice(a, a + 200) + '…'; } return esc(s).replace(re, '<mark>$1</mark>'); }
      html += '<p class="small muted num">' + res.length + ' result' + (res.length === 1 ? '' : 's') + '</p>' + (res.length ? res.slice(0, 80).map(function (r) {
        return '<div class="hit" style="' + tint(r.c.color) + '"><div class="kind"><span class="swatch"></span>' + esc(r.c.title) + ' · ' + r.k + '</div><a href="' + r.h + '">' + hi(r.t) + '</a><p>' + hi(r.x) + '</p></div>';
      }).join('') : '<div class="empty">' + mascot('sad', 'sm') + '<p class="h2">No matches</p><p>Try a shorter or different word.</p></div>');
      view(html);
    }
    $('#bs').onsubmit = function (e) { e.preventDefault(); go('#/search?q=' + encodeURIComponent($('#bs input').value)); };
    if (!term) $('#bs input').focus();
  }
  $('#searchForm').addEventListener('submit', function (e) { e.preventDefault(); go('#/search?q=' + encodeURIComponent($('#searchInput').value.trim())); });
  document.addEventListener('keydown', function (e) { if (e.key === '/' && !e.target.matches('input,textarea')) { e.preventDefault(); $('#searchInput').focus(); } });

  /* ---------------- Boot ---------------- */
  window.addEventListener('hashchange', route);
  load().then(route).catch(function (err) {
    app.innerHTML = '<div class="empty"><p class="h2">Could not load the course data</p><p class="small">' + esc(err.message) + '<br>If you opened index.html straight from your computer, run a local server instead (see the README).</p></div>';
  });
})();
