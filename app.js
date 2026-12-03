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
  /* "Penny", an original guide character: a round study buddy with a mortarboard. */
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
    return Promise.all([getJSON('data/courses.json'), getJSON('data/guide.json')]).then(function (r) {
      INDEX = r[0]; GUIDE = r[1];
      return Promise.all(INDEX.courses.map(function (c) { return getJSON(c.file).then(function (f) { C[c.id] = Object.assign({}, c, f); }); }));
    });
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
  function blocksHTML(blocks, top) {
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

  /* ---------------- Router ---------------- */
  var cleanup = null;
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    app.onclick = null; app.onchange = null; app.oninput = null;
    var h = location.hash.replace(/^#/, '') || '/', parts = h.split('?');
    var path = parts[0].split('/').filter(Boolean), q = new URLSearchParams(parts[1] || '');
    var nav = path[0] || 'home';
    $$('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === nav); });
    document.documentElement.setAttribute('style', ''); document.body.classList.remove('quiz-on'); hud(); $$('.levelup').forEach(function (x) { x.remove(); });
    if (!path.length) return home();
    if (path[0] === 'course' && C[path[1]]) return course(C[path[1]], path[2] || 'overview', q);
    if (path[0] === 'plan') return plan();
    if (path[0] === 'tips') return tips();
    if (path[0] === 'search') return search(q.get('q') || '');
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
    var html = '<section class="hello"><div><div class="eyebrow">' + esc(INDEX.title) + '</div>' +
      '<h1 class="display">' + greet + (INDEX.student ? ', <em>' + esc(INDEX.student) + '</em>' : '') + '!</h1>' +
      '<p class="lede">' + cheer + '</p>' +
      '<div class="goal"><b>Today</b>' + meter(pct(Math.min(tx, GOAL), GOAL)) + '<b class="num">' + Math.min(tx, GOAL) + ' / ' + GOAL + ' XP</b></div></div>' +
      '<div class="hello-art">' + mascot(tx >= GOAL ? 'cheer' : 'happy') + '</div></section>' +
      '<div class="statline">' +
      stat('flame', IC.flame, streak(), 'day streak') + stat('gold', IC.bolt, S.xp, 'total XP') +
      stat('brand', IC.star, 'Level ' + lv, (lvB - S.xp) + ' XP to next') + stat('good', IC.check, T.solved, 'questions solved') +
      '</div>' + nextUp(cs, st);
    var idx = 0;
    Object.keys(days).sort(function (a, b) { return a - b; }).forEach(function (d) {
      html += '<section class="section"><div class="section-head"><h2 class="h2">Day ' + esc(d) + ' courses</h2><span class="small muted" style="font-weight:700">' + days[d].length + ' courses</span></div><div class="course-grid">';
      days[d].forEach(function (c) {
        idx++; var s = st[c.id];
        html += '<article class="course-row" style="' + tint(c.color) + '">' +
          '<div class="course-banner">' + art(c) + '<div><span class="course-index">Course ' + pad(idx) + '</span>' +
          '<h3 class="course-title"><a href="#/course/' + c.id + '">' + esc(c.title) + '</a></h3></div></div>' +
          '<div class="course-body"><p>' + esc(c.subtitle) + '</p>' +
          '<div class="row" style="gap:16px;flex-wrap:nowrap"><div class="ring" style="--p:' + s.mastery + '"><span>' + s.mastery + '%</span></div>' +
          '<div class="course-metrics" style="flex:1">' + metric('Cards', s.known + '/' + s.cards, pct(s.known, s.cards)) + metric('Questions', s.solved + '/' + s.qn, pct(s.solved, s.qn)) + '</div></div>' +
          '<div class="course-actions" style="position:relative;z-index:1"><a class="btn btn-course" href="#/course/' + c.id + '/quiz">Practise ' + ARROW + '</a><a class="btn btn-sm" href="#/course/' + c.id + '/keypoints">Key points</a><a class="btn btn-sm" href="#/course/' + c.id + '/flashcards">Flashcards</a>' +
          (s.mistakes ? '<a class="btn btn-sm" href="#/course/' + c.id + '/mistakes" style="color:var(--bad)">' + s.mistakes + ' to fix</a>' : '') + '</div></div></article>';
      });
      html += '</div></section>';
    });
    html += '<section class="section"><div class="section-head"><h2 class="h2">More ways to study</h2></div><div class="tool-row">' +
      tool('#/plan', 'good', IC.plan, 'Study plan', 'A checklist that ticks itself off as you study.') +
      tool('#/tips', 'gold', IC.bulb, 'Exam tips', 'How to beat objective questions, plus every acronym.') +
      tool('#/search', 'brand', IC.search, 'Search', 'Find any term across every course.') +
      '</div></section>' +
      '<p class="footer">Progress saves automatically in this browser' + (saveOk ? '' : ' (storage is blocked here, so it will not be kept)') + '.</p>';
    view(html);
  }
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
      else { var c2 = cs.slice().sort(function (a, b) { return st[a.id].best - st[b.id].best; })[0]; msg = 'Sit a timed 100-question exam in <strong>' + esc(c2.title) + '</strong> and aim for 85% or more.'; href = '#/course/' + c2.id + '/quiz?mode=exam'; btn = 'Start exam'; }
    }
    return '<div class="nextup"><span class="ic">' + IC.target + '</span><div style="flex:1"><span class="eyebrow">Next up</span><p>' + msg + '</p></div><a class="btn btn-ink" href="' + href + '">' + btn + ' ' + ARROW + '</a></div>';
  }

  /* ---------------- Course ---------------- */
  var TABS = [['overview', 'Overview'], ['keypoints', 'Key points'], ['flashcards', 'Flashcards'], ['quiz', 'Quiz'], ['mistakes', 'Mistakes'], ['examples', 'Worked examples'], ['cheatsheet', 'Cheat sheet'], ['notes', 'Full notes']];
  function course(c, tab, q) {
    document.documentElement.setAttribute('style', tint(c.color));
    var s = stats(c);
    view('<div class="crumbs"><a href="#/">← Dashboard</a> · Day ' + esc(c.day) + '</div>' +
      '<div class="course-head"><div class="mastery"><div class="ring" style="--p:' + s.mastery + '"><span>' + s.mastery + '%</span></div><small>mastery</small></div>' +
      '<div><h1 class="display" style="margin:0 0 4px">' + esc(c.title) + '</h1><p style="margin:0">' + esc(c.subtitle) + ' · ' + esc(c.facilitator) + '</p></div>' + art(c) + '</div>' +
      '<nav class="tabs" aria-label="Course">' + TABS.map(function (t) {
        return '<a href="#/course/' + c.id + '/' + t[0] + '" class="' + (t[0] === tab ? 'active' : '') + '">' + t[1] + (t[0] === 'mistakes' && s.mistakes ? '<span class="count">' + s.mistakes + '</span>' : '') + (t[0] === 'quiz' && S.session[c.id] ? '<span class="count">•</span>' : '') + '</a>';
      }).join('') + '</nav><div id="tab"></div>');
    var a = $('.tabs a.active'); if (a && a.scrollIntoView) a.scrollIntoView({ block: 'nearest', inline: 'center' });
    var el = $('#tab');
    ({ overview: overview, keypoints: keypoints, flashcards: flashcards, quiz: quiz, mistakes: mistakes, examples: function (c, el) { el.innerHTML = docHTML(c.examples); }, cheatsheet: function (c, el) { el.innerHTML = docHTML(c.cheatsheet); }, notes: function (c, el) { el.innerHTML = '<p class="muted small" style="margin-top:0">The complete notes. For revision, the <a class="link" href="#/course/' + c.id + '/keypoints">key points</a> are faster.</p>' + docHTML(c.notes); } }[tab] || overview)(c, el, q, s);
  }

  function overview(c, el, q, s) {
    var ss = secStats(c);
    var rows = Object.keys(c.sections).map(function (k) {
      var o = ss[k], a = o.t ? pct(o.r, o.t) : null;
      return '<div class="sec-row"><span class="k">' + k + '</span><div>' + esc(c.sections[k]) + '<div class="small muted">' + o.n + ' questions</div></div>' +
        '<div class="acc">' + (a == null ? '<span class="small muted">Not started</span>' : '<div class="small" style="display:flex;justify-content:space-between"><span class="muted">Accuracy</span><span class="num">' + a + '%</span></div>' + meter(a)) + '</div>' +
        '<a class="btn btn-sm" href="#/course/' + c.id + '/quiz?section=' + k + '">Practise</a></div>';
    }).join('');
    var ex = s.exams.slice(-6).reverse();
    el.innerHTML = '<div class="kpis">' +
      kpi('Key points read', s.read + '/' + s.mods, pct(s.read, s.mods)) + kpi('Flashcards known', s.known + '/' + s.cards, pct(s.known, s.cards)) +
      kpi('Questions solved', s.solved + '/' + s.qn, pct(s.solved, s.qn)) + kpi('Best exam (20+ Qs)', s.best ? s.best + '%' : '—', s.best) + '</div>' +
      '<section class="section"><div class="section-head"><h2 class="h2">By section</h2><span class="small muted">' + (s.answered ? 'Overall accuracy ' + s.acc + '%' : 'No answers yet') + '</span></div>' + rows + '</section>' +
      '<section class="section"><div class="section-head"><h2 class="h2">Recent quizzes</h2></div>' +
      (ex.length ? '<table class="table"><thead><tr><th>Date</th><th>Type</th><th class="num">Score</th><th class="num">Time</th></tr></thead><tbody>' + ex.map(function (e) {
        return '<tr><td>' + esc(new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</td><td>' + (e.mode === 'exam' ? 'Timed exam' : 'Practice') + ' · ' + e.total + ' Qs</td><td class="num">' + pct(e.score, e.total) + '%</td><td class="num">' + clock(e.secs || 0) + '</td></tr>';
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
          '<p class="remember">' + rich(m.remember) + '</p><ol class="points">' + m.points.map(function (p) { return '<li>' + rich(p) + '</li>'; }).join('') + '</ol>' +
          '<div class="module-foot row"><button class="btn btn-sm ' + (rm[id] ? 'btn-ink' : '') + '" data-read="' + id + '">' + (rm[id] ? 'Done ✓' : 'Mark as done') + '</button><a class="link small" href="#/course/' + c.id + '/quiz?section=' + Object.keys(c.sections)[i] + '">Quiz me on this</a></div></section>';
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
  function makeSession(c, list, mode) {
    return {
      mode: mode, pos: 0, flags: {}, started: Date.now(),
      left: mode === 'exam' ? Math.max(60, Math.round(list.length * 36)) : null,
      items: list.map(function (q) { return { id: q.id, opts: shuffle([q.answer].concat(q.wrong)), picked: null }; })
    };
  }
  function qById(c) { var m = {}; c.questions.forEach(function (q) { m[q.id] = q; }); return m; }

  function quiz(c, el, query) {
    if (S.session[c.id] && !query.get('new')) return resumePrompt(c, el, query);
    var ss = secStats(c);
    var pre = query.get('section');
    var st = { mode: query.get('mode') === 'exam' ? 'exam' : 'practice', pool: 'all', n: query.get('mode') === 'exam' ? 100 : 20 };
    el.innerHTML = '<div class="builder"><div>' +
      '<div class="field"><span class="eyebrow">Mode</span><div class="seg wide" id="mode"><button data-m="practice">Practice<small>See answers as you go</small></button><button data-m="exam">Timed exam<small>Results at the end</small></button></div></div>' +
      '<div class="field"><span class="eyebrow">How many questions</span><div class="how-many"><div class="stepper"><button type="button" data-step="-5" aria-label="Five fewer">−</button><input id="n" type="number" inputmode="numeric" min="1" aria-label="Number of questions"><button type="button" data-step="5" aria-label="Five more">+</button></div>' +
      '<div class="chips" id="chips">' + [10, 20, 50, 100, 200].map(function (n) { return '<button class="chip" data-n="' + n + '">' + n + '</button>'; }).join('') + '<button class="chip" data-n="all">All</button></div></div>' +
      '<input type="range" id="range" min="1" style="margin-top:16px" aria-label="Number of questions"></div>' +
      '<div class="field"><span class="eyebrow">Which questions</span><div class="seg" id="pool"><button data-p="all">All</button><button data-p="new">Not tried yet</button><button data-p="wrong">Ones I got wrong</button></div></div>' +
      '<div class="field"><span class="eyebrow" style="display:flex;justify-content:space-between">Sections <span><a href="#" class="link" id="selAll">All</a> · <a href="#" class="link" id="selNone">None</a></span></span>' +
      Object.keys(c.sections).map(function (k) { var o = ss[k]; return '<label class="check"><input type="checkbox" name="sec" value="' + k + '"' + (!pre || pre === k ? ' checked' : '') + '><span><span class="num muted">' + k + '</span>&nbsp; ' + esc(c.sections[k]) + '</span><span class="meta">' + o.n + (o.t ? ' · ' + pct(o.r, o.t) + '%' : '') + '</span></label>'; }).join('') +
      '</div></div>' +
      '<aside class="summary-card">' + mascot('happy', 'sm') + '<span class="eyebrow">Your quiz</span><div class="big num" id="sumN"></div><ul class="summary-list"><li><span>Mode</span><b id="sumM"></b></li><li><span>Time</span><b id="sumT"></b></li><li><span>Available</span><b id="sumA"></b></li><li><span>Order</span><b>Random, options shuffled</b></li></ul>' +
      '<button class="btn btn-ink btn-lg" style="width:100%" id="go">Start ' + ARROW + '</button><p class="small muted" style="margin:12px 0 0">Your place is saved. Leave any time and come back to it.</p></aside></div>';

    function pool() {
      var secs = $$('input[name=sec]:checked', el).map(function (i) { return i.value; });
      return c.questions.filter(function (q) { return secs.indexOf(q.section) >= 0 && (st.pool === 'all' || (st.pool === 'new' && !S.answers[q.id]) || (st.pool === 'wrong' && S.mistakes[q.id])); });
    }
    function sync() {
      var max = pool().length, n = Math.min(st.n, max);
      $('#n').max = max; $('#range').max = Math.max(1, max); $('#n').value = max ? n : 0; $('#range').value = n;
      $$('#mode button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-m') === st.mode); });
      $$('#pool button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-p') === st.pool); });
      $$('#chips .chip').forEach(function (b) { var v = b.getAttribute('data-n'); b.classList.toggle('on', v === 'all' ? n === max && max > 0 : +v === n); b.disabled = v !== 'all' && +v > max; });
      $('#sumN').textContent = max ? n + (n === 1 ? ' question' : ' questions') : 'No questions';
      $('#sumM').textContent = st.mode === 'exam' ? 'Timed exam' : 'Practice';
      $('#sumT').textContent = st.mode === 'exam' ? clock(Math.max(60, n * 36)).replace(/^0/, '') + ' min' : 'No limit';
      $('#sumA').textContent = max + ' in pool';
      $('#go').disabled = !max;
    }
    app.onclick = function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-m]'))) { st.mode = b.getAttribute('data-m'); if (st.mode === 'exam' && st.n < 50) st.n = 100; }
      else if ((b = t.closest('[data-p]'))) st.pool = b.getAttribute('data-p');
      else if ((b = t.closest('[data-n]'))) { var v = b.getAttribute('data-n'); st.n = v === 'all' ? 9999 : +v; }
      else if ((b = t.closest('[data-step]'))) st.n = Math.max(1, Math.min(pool().length, Math.min(st.n, pool().length) + +b.getAttribute('data-step')));
      else if (t.id === 'selAll' || t.id === 'selNone') { e.preventDefault(); $$('input[name=sec]', el).forEach(function (i) { i.checked = t.id === 'selAll'; }); }
      else if (t.closest('#go')) {
        var list = shuffle(pool()).slice(0, Math.min(st.n, pool().length));
        if (!list.length) return;
        S.session[c.id] = makeSession(c, list, st.mode); save(); studied();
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
    var se = S.session[c.id], done = se.items.filter(function (i) { return i.picked != null; }).length;
    el.innerHTML = '<div class="qwrap"><div class="resume"><div><div class="eyebrow">Unfinished ' + (se.mode === 'exam' ? 'timed exam' : 'practice quiz') + '</div><div>' + done + ' of ' + se.items.length + ' answered' + (se.mode === 'exam' ? ' · ' + clock(se.left) + ' left' : '') + '</div></div>' +
      '<div class="row"><button class="btn" id="discard">Discard</button><button class="btn btn-ink" id="resume">Resume ' + ARROW + '</button></div></div></div>';
    app.onclick = function (e) {
      if (e.target.closest('#resume')) run(c, el);
      if (e.target.closest('#discard')) { delete S.session[c.id]; save(); var p = new URLSearchParams(query); p.set('new', '1'); go('#/course/' + c.id + '/quiz?' + p.toString()); }
    };
  }

  function run(c, el) {
    var se = S.session[c.id], Q = qById(c);
    se.items = se.items.filter(function (i) { return Q[i.id]; });
    var exam = se.mode === 'exam', timer = null, last = Date.now(), finished = false, combo = 0, earned = 0;
    document.body.classList.add('quiz-on');
    function cur() { return se.items[se.pos]; }
    function correctIdx(it) { return it.opts.indexOf(Q[it.id].answer); }
    function answered() { return se.items.filter(function (i) { return i.picked != null; }).length; }
    function score() { return se.items.filter(function (i) { return i.picked === correctIdx(i); }).length; }
    function persist() { if (!finished) { S.session[c.id] = se; save(); } }
    function draw() {
      var it = cur(), q = Q[it.id], ci = correctIdx(it), shown = !exam && it.picked != null;
      var bar = '<div class="qbar">' + (exam ? '<span class="timer" id="timer">' + clock(se.left) + '</span>' : '<span class="num" style="color:var(--good)">' + score() + ' correct</span>' + (combo >= 2 ? '<span class="combo hot">' + IC.flame + combo + ' in a row</span>' : '')) +
        '<span class="small muted num">' + answered() + ' / ' + se.items.length + ' answered</span><span class="spacer"></span>' +
        (exam ? '<button class="btn btn-sm" id="flag">' + (se.flags[se.pos] ? 'Flagged' : 'Flag') + '</button><button class="btn btn-sm btn-ink" id="submit">Submit</button>' : '<button class="btn btn-sm btn-quiet" id="quit">End quiz</button>') +
        '<div style="flex-basis:100%">' + meter(pct(answered(), se.items.length), 'ink') + '</div></div>';
      var body = '<div class="qmeta">Question ' + (se.pos + 1) + ' of ' + se.items.length + ' · ' + esc(c.sections[q.section] || '') + '</div>' +
        '<h2 class="qtext">' + rich(q.q) + '</h2><div class="opts">' + it.opts.map(function (o, i) {
          var cls = shown ? (i === ci ? 'right' : i === it.picked ? 'wrong' : '') : (it.picked === i ? 'sel' : '');
          return '<button class="opt ' + cls + '" data-o="' + i + '"' + (shown ? ' disabled' : '') + '><span class="l">' + 'ABCD'[i] + '</span><span>' + rich(o) + '</span></button>';
        }).join('') + '</div>' +
        (shown ? fb(it.picked === ci, ci, q) : '') +
        '<div class="qfoot"' + (shown ? ' style="display:none"' : '') + '><button class="btn" id="prev"' + (se.pos ? '' : ' disabled') + '>← Back</button>' +
        (se.pos < se.items.length - 1 ? '<button class="btn btn-ink" id="next"' + (!exam && it.picked == null ? ' disabled' : '') + '>Next <kbd style="background:transparent;color:inherit;border-color:currentColor;opacity:.6">↵</kbd></button>' : '<button class="btn btn-ink" id="' + (exam ? 'submit2' : 'finish') + '"' + (!exam && it.picked == null ? ' disabled' : '') + '>' + (exam ? 'Submit exam' : 'See results') + ' ' + ARROW + '</button>') + '</div>';
      if (shown) body = body.replace(/<div class="qfoot"[\s\S]*$/, '');
      var mapHTML = exam ? '<aside class="qmap"><span class="eyebrow">Question map</span><div class="qmap-grid">' + se.items.map(function (x, i) {
        return '<button data-go="' + i + '" class="' + [x.picked != null ? 'a' : '', se.flags[i] ? 'f' : '', i === se.pos ? 'c' : ''].join(' ') + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') +
        '</div><p class="small muted" style="margin-top:10px">Shaded = answered. Red underline = flagged.</p></aside>' : '';
      el.innerHTML = '<div class="' + (exam ? '' : 'qwrap') + '">' + bar + (exam ? '<div class="exam-grid"><div>' + body + '</div>' + mapHTML + '</div>' : body) + '</div>';
    }
    var PRAISE = ['Nice!', 'Correct!', 'Great job!', 'Spot on!', 'You got it!', 'Brilliant!'];
    function fb(ok, ci, q) {
      var last = se.pos === se.items.length - 1;
      return '<div class="fb ' + (ok ? 'ok' : 'no') + '" role="status"><div class="fb-inner"><span class="badge">' + (ok ? IC.check : IC.x) + '</span>' +
        '<div class="msg"><b>' + (ok ? PRAISE[se.pos % PRAISE.length] : 'Correct answer: ' + 'ABCD'[ci]) + '</b><p>' + (ok ? '' : '<strong>' + rich(q.answer) + '.</strong> ') + rich(q.why) + '</p></div>' +
        '<button class="btn btn-lg ' + (ok ? 'btn-good' : 'btn-bad') + '" id="' + (last ? 'finish' : 'next') + '">' + (last ? 'See results' : 'Continue') + '</button></div></div>';
    }
    function pick(i) {
      var it = cur();
      if (!exam && it.picked != null) return;
      it.picked = i;
      var ok = i === correctIdx(it);
      if (!exam) { record(it.id, ok); studied(); combo = ok ? combo + 1 : 0; }
      persist(); draw();
      if (!exam && ok) { var gain = 10 + (combo >= 3 ? 5 : 0); earned += gain; addXP(gain, $('.opt.right')); if (combo === 5 || combo === 10) { confetti(60); toast(combo + ' in a row!'); } }
    }
    function move(d) { var n = se.pos + d; if (n < 0 || n >= se.items.length) return; if (!exam && d > 0 && cur().picked == null) return; se.pos = n; persist(); draw(); window.scrollTo(0, 0); }
    function finish(force) {
      if (finished) return;
      if (exam && !force) { var un = se.items.length - answered(); if (!confirm(un ? un + ' unanswered. Submit anyway?' : 'Submit your exam?')) return; }
      finished = true; if (timer) clearInterval(timer);
      if (exam) se.items.forEach(function (it) { if (it.picked != null) record(it.id, it.picked === correctIdx(it)); else S.mistakes[it.id] = 1; });
      var sc = score(), secs = Math.round((Date.now() - se.started) / 1000);
      if (exam) secs = Math.round(se.items.length * 36 - se.left);
      (S.exams[c.id] = S.exams[c.id] || []).push({ date: Date.now(), score: sc, total: se.items.length, secs: Math.max(0, secs), mode: se.mode });
      var items = se.items; delete S.session[c.id]; save(); studied();
      var bonus = exam ? sc * 10 : 0; if (pct(sc, items.length) >= 85 && items.length >= 10) bonus += 50;
      earned += bonus; if (bonus) addXP(bonus);
      document.body.classList.remove('quiz-on');
      results(c, el, items, Q, sc, earned);
    }
    app.onclick = function (e) {
      var t = e.target, b;
      if ((b = t.closest('[data-o]'))) return pick(+b.getAttribute('data-o'));
      if ((b = t.closest('[data-go]'))) { se.pos = +b.getAttribute('data-go'); persist(); return draw(); }
      if (t.closest('#next')) return move(1);
      if (t.closest('#prev')) return move(-1);
      if (t.closest('#flag')) { se.flags[se.pos] = !se.flags[se.pos]; persist(); return draw(); }
      if (t.closest('#submit') || t.closest('#submit2')) return finish(false);
      if (t.closest('#finish')) return finish(true);
      if (t.closest('#quit')) { if (answered() === 0 || confirm('End this quiz now? Your answers so far are counted.')) { se.items = se.items.filter(function (i) { return i.picked != null; }); if (!se.items.length) { delete S.session[c.id]; save(); return route(); } finish(true); } }
    };
    function key(e) {
      if (e.target.matches('input,textarea')) return;
      var k = e.key.toUpperCase(), i = '1234'.indexOf(k); if (i < 0) i = 'ABCD'.indexOf(k);
      if (k.length === 1 && i >= 0 && i < cur().opts.length) pick(i);
      else if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); if (se.pos === se.items.length - 1) { if (!exam && cur().picked != null) finish(true); } else move(1); }
      else if (e.key === 'ArrowLeft') move(-1);
    }
    document.addEventListener('keydown', key);
    if (exam) {
      timer = setInterval(function () {
        var now = Date.now(); se.left -= (now - last) / 1000; last = now;
        var t = $('#timer'); if (t) { t.textContent = clock(se.left); t.classList.toggle('low', se.left < 300); }
        if (Math.round(se.left) % 5 === 0) persist();
        if (se.left <= 0) { se.left = 0; toast('Time is up'); finish(true); }
      }, 1000);
    }
    function onHide() { if (exam && !finished) { var now = Date.now(); se.left -= (now - last) / 1000; last = now; persist(); } }
    document.addEventListener('visibilitychange', onHide);
    cleanup = function () { document.body.classList.remove('quiz-on'); onHide(); if (timer) clearInterval(timer); document.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', onHide); };
    draw();
  }
  function results(c, el, items, Q, sc, earned) {
    var p = pct(sc, items.length), by = {};
    items.forEach(function (it) { var q = Q[it.id], b = by[q.section] = by[q.section] || { r: 0, t: 0 }; b.t++; if (it.picked === it.opts.indexOf(q.answer)) b.r++; });
    var verdict = p >= 85 ? 'Exam ready on this set.' : p >= 70 ? 'Good. Fix the ones you missed and go again.' : 'Keep going. Reread the key points for the weak sections, then retry.';
    var title = p >= 85 ? 'Brilliant work!' : p >= 70 ? 'Nicely done!' : p >= 50 ? 'Good effort!' : 'Keep at it!';
    el.innerHTML = '<div class="result">' + mascot(p >= 70 ? 'cheer' : p >= 50 ? 'happy' : 'sad') + '<div><div class="eyebrow">' + title + '</div><div class="score">' + p + '<small>%</small></div>' +
      '<div class="earned"><span class="pill" style="color:var(--good)">' + IC.check + sc + ' of ' + items.length + ' correct</span>' + (earned ? '<span class="pill xp">' + IC.bolt + '+' + earned + ' XP</span>' : '') + '</div><p class="lede" style="margin:0 0 16px">' + verdict + '</p>' +
      '<div class="row"><a class="btn btn-ink" href="#/course/' + c.id + '/quiz?new=1">New quiz ' + ARROW + '</a>' + (sc < items.length ? '<a class="btn" href="#/course/' + c.id + '/mistakes">Fix mistakes</a>' : '') + '</div></div></div>' +
      '<section class="section"><div class="section-head"><h2 class="h2">By section</h2></div><table class="table"><tbody>' +
      Object.keys(by).sort().map(function (k) { var b = by[k]; return '<tr><td style="width:32px" class="num muted">' + k + '</td><td>' + esc(c.sections[k]) + '</td><td class="num">' + b.r + '/' + b.t + '</td><td class="num" style="width:64px">' + pct(b.r, b.t) + '%</td></tr>'; }).join('') +
      '</tbody></table></section><section class="section"><div class="section-head"><h2 class="h2">Every answer</h2></div><div class="review">' + reviewHTML(items, Q) + '</div></section>';
    window.scrollTo(0, 0);
    if (p >= 70) setTimeout(function () { confetti(p >= 85 ? 160 : 90); }, 250);
  }
  function reviewHTML(items, Q) {
    return items.map(function (it, n) {
      var q = Q[it.id], ok = it.picked === it.opts.indexOf(q.answer);
      return '<div class="ritem ' + (ok ? 'ok' : 'no') + '"><span class="n">' + pad(n + 1) + '</span><div><div class="q">' + rich(q.q) + '</div>' +
        '<div class="a">' + (ok ? '<span style="color:var(--good)">✓</span> ' + rich(q.answer) : (it.picked == null ? '<span class="muted">Skipped.</span> ' : '<s class="muted">' + rich(it.opts[it.picked]) + '</s> → ') + '<strong>' + rich(q.answer) + '</strong>') + '</div>' +
        '<div class="w">' + rich(q.why) + '</div></div></div>';
    }).join('');
  }

  function mistakes(c, el) {
    var list = c.questions.filter(function (q) { return S.mistakes[q.id]; });
    if (!list.length) { el.innerHTML = '<div class="empty">' + mascot('cheer', 'sm') + '<p class="h2">Nothing to fix</p><p>Questions you get wrong land here until you get them right.</p><a class="btn btn-ink" href="#/course/' + c.id + '/quiz">Build a quiz ' + ARROW + '</a></div>'; return; }
    el.innerHTML = '<div class="row" style="margin-bottom:8px"><div><h2 class="h2">' + list.length + ' to fix</h2><p class="muted" style="margin:4px 0 0">Answer one correctly and it leaves this list.</p></div><span class="spacer"></span><button class="btn btn-ink" id="retry">Retry them now ' + ARROW + '</button></div>' +
      '<div class="review">' + list.map(function (q, n) { var a = S.answers[q.id] || { w: 0 }; return '<div class="ritem no"><span class="n">' + pad(n + 1) + '</span><div><div class="q">' + rich(q.q) + '</div><div class="a"><strong>' + rich(q.answer) + '</strong> <span class="small muted num">· missed ' + a.w + '×</span></div><div class="w">' + rich(q.why) + '</div></div></div>'; }).join('') + '</div>';
    app.onclick = function (e) { if (e.target.closest('#retry')) { S.session[c.id] = makeSession(c, shuffle(list), 'practice'); save(); go('#/course/' + c.id + '/quiz'); } };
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
        ['Score 85%+ on a 100-question timed exam', s.exams.some(function (e) { return e.mode === 'exam' && e.total >= 100 && pct(e.score, e.total) >= 85; }), s.best ? 'best ' + s.best + '%' : '—', 'quiz?mode=exam']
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
  function tips() {
    view('<div class="eyebrow">Exam tips</div><h1 class="display">How to <em>answer</em>.</h1><p class="lede">Objective questions reward careful reading. These habits and traps come straight from the course material.</p>' +
      '<div class="section">' + docHTML(GUIDE.tips) + '<article class="doc"><h2>Acronyms</h2><div class="tablewrap"><table><thead><tr><th>Acronym</th><th>Stands for</th></tr></thead><tbody>' +
      GUIDE.acronyms.map(function (a) { return '<tr><td><strong>' + esc(a.term) + '</strong></td><td>' + esc(a.meaning) + '</td></tr>'; }).join('') + '</tbody></table></div></article></div>');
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
