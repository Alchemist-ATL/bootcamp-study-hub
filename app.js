/* Bootcamp Study Hub: a small, dependency-free single-page app.
   Content lives in /data. Progress is saved in the browser (localStorage). */
(function () {
  'use strict';

  // ---------- Storage ----------
  var STORE_KEY = 'utb-progress-v1';
  var memoryStore = null;
  function loadState() {
    var base = { cards: {}, answers: {}, mistakes: {}, exams: {}, read: {}, plan: {}, days: [] };
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return Object.assign(base, JSON.parse(raw));
    } catch (e) { if (memoryStore) return memoryStore; }
    return base;
  }
  var S = loadState();
  function save() {
    memoryStore = S;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) {}
  }
  function today() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function markStudied() {
    var t = today();
    if (S.days.indexOf(t) === -1) { S.days.push(t); save(); }
  }
  function streak() {
    var set = {}; S.days.forEach(function (d) { set[d] = 1; });
    var d = new Date(), n = 0;
    function key(x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
    if (!set[key(d)]) d.setDate(d.getDate() - 1);
    while (set[key(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- Theme ----------
  var themeBtn = document.getElementById('themeBtn');
  function currentTheme() {
    var t = document.documentElement.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function paintThemeBtn() { themeBtn.textContent = currentTheme() === 'dark' ? '☀︎' : '☾'; }
  themeBtn.addEventListener('click', function () {
    var next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('utb-theme', next); } catch (e) {}
    paintThemeBtn();
  });
  paintThemeBtn();

  // ---------- Helpers ----------
  var app = document.getElementById('app');
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function rich(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }
  function plain(s) { return String(s || '').replace(/\*\*/g, ''); }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pct(a, b) { return b ? Math.round((a / b) * 100) : 0; }
  function slug(s) { return plain(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function fmtTime(s) {
    s = Math.max(0, Math.round(s));
    var m = Math.floor(s / 60), r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }
  function ring(p, label, size) {
    return '<div class="ring" style="--p:' + p + (size ? ';--size:' + size + 'px' : '') + '" data-label="' + esc(label == null ? p + '%' : label) + '"></div>';
  }
  function bar(p) { return '<div class="bar"><span style="width:' + p + '%"></span></div>'; }

  // ---------- Data ----------
  var INDEX = null, GUIDE = null, COURSES = {};
  function getJSON(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status);
      return r.json();
    });
  }
  function loadAll() {
    return Promise.all([getJSON('data/courses.json'), getJSON('data/guide.json')]).then(function (res) {
      INDEX = res[0]; GUIDE = res[1];
      return Promise.all(INDEX.courses.map(function (c) {
        return getJSON(c.file).then(function (full) { COURSES[c.id] = Object.assign({}, c, full); });
      }));
    });
  }

  // ---------- Progress maths ----------
  function courseStats(c) {
    var cs = S.cards[c.id] || {};
    var known = 0; c.flashcards.forEach(function (_, i) { if (cs[i] === 'known') known++; });
    var attempted = 0, correctOnce = 0, right = 0, total = 0;
    c.questions.forEach(function (q) {
      var a = S.answers[q.id];
      if (a) { attempted++; if (a.c > 0) correctOnce++; right += a.c; total += a.c + a.w; }
    });
    var mistakes = c.questions.filter(function (q) { return S.mistakes[q.id]; }).length;
    var exams = S.exams[c.id] || [];
    var best = exams.reduce(function (m, e) { return Math.max(m, pct(e.score, e.total)); }, 0);
    var secs = sectionize(c.notes);
    var readMap = S.read[c.id] || {};
    var read = secs.filter(function (s) { return readMap[s.id]; }).length;
    var mastery = Math.round(
      pct(read, secs.length) * 0.15 + pct(known, c.flashcards.length) * 0.3 +
      pct(correctOnce, c.questions.length) * 0.35 + best * 0.2
    );
    return {
      known: known, cards: c.flashcards.length, attempted: attempted, correctOnce: correctOnce,
      qTotal: c.questions.length, accuracy: pct(right, total), answeredTotal: total, mistakes: mistakes,
      exams: exams, best: best, read: read, sections: secs.length, mastery: mastery
    };
  }
  function sectionStats(c) {
    var out = {};
    Object.keys(c.sections).forEach(function (k) { out[k] = { right: 0, total: 0, count: 0 }; });
    c.questions.forEach(function (q) {
      var a = S.answers[q.id], o = out[q.section];
      if (!o) return;
      o.count++;
      if (a) { o.right += a.c; o.total += a.c + a.w; }
    });
    return out;
  }

  // ---------- Content rendering ----------
  function sectionize(blocks) {
    var levels = blocks.filter(function (b) { return /^h[123]$/.test(b.type); }).map(function (b) { return +b.type[1]; });
    var top = levels.length ? Math.min.apply(null, levels) : 1;
    var secs = [], cur = null;
    blocks.forEach(function (b) {
      if (b.type === 'h' + top) {
        cur = { id: slug(b.text), title: b.text, blocks: [] };
        secs.push(cur);
      } else {
        if (!cur) { cur = { id: 'overview', title: 'Overview', blocks: [] }; secs.push(cur); }
        cur.blocks.push(b);
      }
    });
    secs.forEach(function (s) { s.top = top; });
    return secs;
  }
  function renderBlocks(blocks, top) {
    top = top || 1;
    var labels = { key: 'Key idea', tip: 'Exam tip', warn: 'Watch out', ex: 'Example' };
    return blocks.map(function (b) {
      if (/^h[123]$/.test(b.type)) {
        var lvl = Math.min(4, +b.type[1] - top + 2);
        return '<h' + lvl + '>' + rich(b.text) + '</h' + lvl + '>';
      }
      if (b.type === 'p') return '<p>' + rich(b.text) + '</p>';
      if (b.type === 'b') return '<ul>' + b.items.map(function (i) { return '<li>' + rich(i) + '</li>'; }).join('') + '</ul>';
      if (b.type === 'n') return '<ol>' + b.items.map(function (i) { return '<li>' + rich(i) + '</li>'; }).join('') + '</ol>';
      if (b.type === 'table') {
        var hasHead = b.header.some(function (h) { return h; });
        return '<div class="table-wrap"><table>' +
          (hasHead ? '<thead><tr>' + b.header.map(function (h) { return '<th>' + rich(h) + '</th>'; }).join('') + '</tr></thead>' : '') +
          '<tbody>' + b.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + rich(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
          '</tbody></table></div>';
      }
      if (labels[b.type]) return '<div class="callout ' + b.type + '"><b class="label">' + labels[b.type] + '</b>' + rich(b.text) + '</div>';
      return '';
    }).join('');
  }

  // ---------- Router ----------
  var cleanup = null;
  function route() {
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    var hash = location.hash.replace(/^#/, '') || '/';
    var parts = hash.split('?');
    var path = parts[0].split('/').filter(Boolean);
    var query = new URLSearchParams(parts[1] || '');
    var nav = path[0] || 'home';
    document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-nav') === nav); });
    document.documentElement.style.removeProperty('--course');

    if (!path.length) return viewHome();
    if (path[0] === 'course' && COURSES[path[1]]) return viewCourse(COURSES[path[1]], path[2] || 'overview', query);
    if (path[0] === 'plan') return viewPlan();
    if (path[0] === 'tips') return viewTips();
    if (path[0] === 'search') return viewSearch(query.get('q') || '');
    app.innerHTML = '<div class="empty"><div class="big">🧭</div><p>Page not found.</p><a class="btn" href="#/">Go to dashboard</a></div>';
  }
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function setView(html) { app.innerHTML = html; window.scrollTo(0, 0); }

  // ---------- Home ----------
  function viewHome() {
    var courses = INDEX.courses.map(function (c) { return COURSES[c.id]; });
    var totals = { known: 0, cards: 0, correct: 0, q: 0, exams: 0 };
    var stats = {};
    courses.forEach(function (c) {
      var s = stats[c.id] = courseStats(c);
      totals.known += s.known; totals.cards += s.cards; totals.correct += s.correctOnce; totals.q += s.qTotal; totals.exams += s.exams.length;
    });
    var days = {};
    courses.forEach(function (c) { (days[c.day] = days[c.day] || []).push(c); });

    var hour = new Date().getHours();
    var greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

    var html = '<section class="hero"><div style="position:relative;z-index:1">' +
      '<h1>' + greet + (INDEX.student ? ', ' + esc(INDEX.student) : '') + ' 👋</h1><p>' + esc(INDEX.title) + ' · ' + courses.length + ' courses ready. Small steps every day add up.</p></div>' +
      '<div class="hero-stats">' +
      '<div class="hero-stat"><b>🔥 ' + streak() + '</b><span>day streak</span></div>' +
      '<div class="hero-stat"><b>' + totals.known + '/' + totals.cards + '</b><span>cards known</span></div>' +
      '<div class="hero-stat"><b>' + totals.correct + '/' + totals.q + '</b><span>questions solved</span></div>' +
      '<div class="hero-stat"><b>' + totals.exams + '</b><span>mock exams</span></div>' +
      '</div></section>';

    html += focusCard(courses, stats);

    Object.keys(days).sort(function (a, b) { return a - b; }).forEach(function (d) {
      html += '<div class="section-head"><h2>Day ' + esc(d) + '</h2><span class="muted small">' + days[d].length + ' courses</span></div><div class="grid grid-2">';
      days[d].forEach(function (c) {
        var s = stats[c.id];
        html += '<article class="card course-card" style="--course:' + esc(c.color) + '">' +
          '<div class="course-top"><div class="course-icon">' + esc(c.icon) + '</div><div style="flex:1;min-width:0"><h3><a href="#/course/' + c.id + '" style="color:inherit">' + esc(c.title) + '</a></h3><p>' + esc(c.subtitle) + '</p></div>' +
          ring(s.mastery, s.mastery + '%') + '</div>' +
          '<div class="course-stats">' +
          '<div class="mini-stat"><b>' + s.known + '/' + s.cards + '</b><span>Flashcards known</span></div>' +
          '<div class="mini-stat"><b>' + s.correctOnce + '/' + s.qTotal + '</b><span>Questions solved</span></div>' +
          '<div class="mini-stat"><b>' + (s.exams.length ? s.best + '%' : '–') + '</b><span>Best mock exam</span></div>' +
          '</div>' +
          '<div class="quick-links">' +
          '<a class="btn btn-primary btn-sm" href="#/course/' + c.id + '/notes">📖 Notes</a>' +
          '<a class="btn btn-sm" href="#/course/' + c.id + '/flashcards">🃏 Flashcards</a>' +
          '<a class="btn btn-sm" href="#/course/' + c.id + '/practice">✅ Practice</a>' +
          '<a class="btn btn-sm" href="#/course/' + c.id + '/exam">⏱️ Mock exam</a>' +
          '</div></article>';
      });
      html += '</div>';
    });

    html += '<div class="section-head"><h2>Quick tools</h2></div><div class="grid grid-3">' +
      toolCard('🗓️', 'Study plan', 'A day-by-day plan that ticks itself off as you study.', '#/plan') +
      toolCard('💡', 'Exam tips & acronyms', 'How to answer objective questions, common traps, every acronym.', '#/tips') +
      toolCard('🔎', 'Search everything', 'Find any term across notes, flashcards and questions.', '#/search') +
      '</div>';
    html += '<p class="footer">Progress is saved in this browser only. Clear your browser data and it resets.</p>';
    setView(html);
  }
  function toolCard(icon, title, text, href) {
    return '<a class="card" href="' + href + '" style="color:inherit;text-decoration:none"><div style="font-size:1.6rem">' + icon + '</div><h3 style="margin:6px 0 4px">' + title + '</h3><p class="muted small" style="margin:0">' + text + '</p></a>';
  }
  function focusCard(courses, stats) {
    // Pick the most useful next step
    var weakest = null;
    courses.forEach(function (c) {
      var ss = sectionStats(c);
      Object.keys(ss).forEach(function (k) {
        var o = ss[k];
        if (o.total >= 3) {
          var acc = o.right / o.total;
          if (!weakest || acc < weakest.acc) weakest = { c: c, k: k, acc: acc };
        }
      });
    });
    var msg, href, btn, emoji = '🎯';
    var notStarted = courses.filter(function (c) { return stats[c.id].attempted === 0 && stats[c.id].known === 0; });
    var withMistakes = courses.filter(function (c) { return stats[c.id].mistakes > 0; });
    if (notStarted.length) {
      var c0 = notStarted[0];
      msg = 'Start <b>' + esc(c0.title) + '</b>: read the summary notes, then try the flashcards.';
      href = '#/course/' + c0.id + '/notes'; btn = 'Start reading'; emoji = '🚀';
    } else if (weakest && weakest.acc < 0.8) {
      msg = 'Your weakest area is <b>' + esc(weakest.c.sections[weakest.k]) + '</b> in ' + esc(weakest.c.title) + ' (' + Math.round(weakest.acc * 100) + '% correct). Practise it now.';
      href = '#/course/' + weakest.c.id + '/practice?section=' + weakest.k; btn = 'Practise this section';
    } else if (withMistakes.length) {
      var c1 = withMistakes[0];
      msg = 'You have <b>' + stats[c1.id].mistakes + '</b> questions to fix in ' + esc(c1.title) + '. Clear them to lock in the marks.';
      href = '#/course/' + c1.id + '/mistakes'; btn = 'Fix mistakes'; emoji = '🩹';
    } else {
      var c2 = courses.slice().sort(function (a, b) { return stats[a.id].best - stats[b.id].best; })[0];
      msg = 'You are in good shape. Sit a full timed mock exam for <b>' + esc(c2.title) + '</b> and aim for 85% or more.';
      href = '#/course/' + c2.id + '/exam'; btn = 'Start mock exam'; emoji = '🏆';
    }
    return '<div class="card focus-card"><div class="focus-emoji">' + emoji + '</div><div style="flex:1"><div class="small muted" style="font-weight:700;text-transform:uppercase;letter-spacing:.06em">Today\'s focus</div><div>' + msg + '</div></div><a class="btn btn-primary" href="' + href + '">' + btn + '</a></div>';
  }

  // ---------- Course ----------
  var TABS = [
    ['overview', '🏠 Overview'], ['notes', '📖 Notes'], ['flashcards', '🃏 Flashcards'], ['practice', '✅ Practice'],
    ['exam', '⏱️ Mock exam'], ['examples', '🧪 Worked examples'], ['cheatsheet', '📝 Cheat sheet'], ['mistakes', '🩹 Mistakes']
  ];
  function viewCourse(c, tab, query) {
    document.documentElement.style.setProperty('--course', c.color);
    var s = courseStats(c);
    var head = '<div class="crumbs"><a href="#/">Dashboard</a> › Day ' + esc(c.day) + '</div>' +
      '<div class="course-header"><div class="course-icon" style="--course:' + esc(c.color) + '">' + esc(c.icon) + '</div>' +
      '<div style="flex:1;min-width:200px"><h1 class="page-title" style="margin:0">' + esc(c.title) + '</h1><div class="muted small">Day ' + esc(c.day) + ' · ' + esc(c.facilitator) + '</div></div>' +
      ring(s.mastery, s.mastery + '%') + '</div>' +
      '<nav class="tabs" aria-label="Course sections">' + TABS.map(function (t) {
        var label = t[1] + (t[0] === 'mistakes' && s.mistakes ? ' (' + s.mistakes + ')' : '');
        return '<a href="#/course/' + c.id + '/' + t[0] + '" class="' + (t[0] === tab ? 'active' : '') + '">' + label + '</a>';
      }).join('') + '</nav>';
    var body = '<div id="tabBody"></div>';
    setView(head + body);
    var el = document.getElementById('tabBody');
    var act = el.closest('main').querySelector('.tabs a.active');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'center' });
    var map = { overview: tabOverview, notes: tabNotes, flashcards: tabFlashcards, practice: tabPractice, exam: tabExam, examples: tabExamples, cheatsheet: tabCheat, mistakes: tabMistakes };
    (map[tab] || tabOverview)(c, el, query, s);
  }

  function tabOverview(c, el, q, s) {
    var ss = sectionStats(c);
    var rows = Object.keys(c.sections).map(function (k) {
      var o = ss[k], acc = o.total ? pct(o.right, o.total) : null;
      return '<div class="sec-row"><div><b>' + k + '</b> · ' + esc(c.sections[k]) + '<div class="small muted">' + o.count + ' questions</div></div><div class="sec-acc">' +
        (acc == null ? '<span class="muted small">Not started</span>' : bar(acc) + '<span class="small">' + acc + '% correct</span>') +
        '</div><a class="btn btn-sm" href="#/course/' + c.id + '/practice?section=' + k + '">Practise</a></div>';
    }).join('');
    var lastExams = s.exams.slice(-5).reverse().map(function (e) {
      return '<tr><td>' + esc(new Date(e.date).toLocaleString()) + '</td><td>' + e.score + '/' + e.total + '</td><td><b>' + pct(e.score, e.total) + '%</b></td><td>' + fmtTime(e.secs) + '</td></tr>';
    }).join('');
    el.innerHTML =
      '<div class="grid grid-4">' +
      statCard('📖', s.read + '/' + s.sections, 'Note sections read', pct(s.read, s.sections)) +
      statCard('🃏', s.known + '/' + s.cards, 'Flashcards known', pct(s.known, s.cards)) +
      statCard('✅', s.correctOnce + '/' + s.qTotal, 'Questions solved', pct(s.correctOnce, s.qTotal)) +
      statCard('⏱️', s.exams.length ? s.best + '%' : '–', 'Best mock exam', s.best) +
      '</div>' +
      '<div class="section-head"><h2>How you are doing by section</h2></div>' +
      '<div class="card" style="padding:0">' + rows + '</div>' +
      '<div class="section-head"><h2>Recent mock exams</h2></div>' +
      (lastExams ? '<div class="card" style="padding:0"><div class="table-wrap" style="margin:0;border:0"><table><thead><tr><th>Date</th><th>Score</th><th>%</th><th>Time</th></tr></thead><tbody>' + lastExams + '</tbody></table></div></div>'
        : '<div class="card empty"><div class="big">⏱️</div><p>No mock exams yet.</p><a class="btn btn-primary" href="#/course/' + c.id + '/exam">Take your first mock exam</a></div>') +
      '<div class="row" style="margin-top:20px"><span class="spacer"></span><button class="btn btn-ghost btn-sm" id="resetCourse">Reset progress for this course</button></div>';
    document.getElementById('resetCourse').onclick = function () {
      if (!window.confirm('Reset all progress for ' + c.title + '? This cannot be undone.')) return;
      delete S.cards[c.id]; delete S.exams[c.id]; delete S.read[c.id];
      c.questions.forEach(function (qq) { delete S.answers[qq.id]; delete S.mistakes[qq.id]; });
      save(); toast('Progress reset'); route();
    };
  }
  function statCard(icon, big, label, p) {
    return '<div class="card"><div class="row"><span style="font-size:1.3rem">' + icon + '</span><span class="muted small">' + label + '</span></div><div style="font-size:1.6rem;font-weight:800;margin:6px 0">' + big + '</div>' + bar(p || 0) + '</div>';
  }

  // Notes / examples / cheat sheet
  function docView(c, el, blocks, kind, trackRead) {
    var secs = sectionize(blocks);
    var readMap = (S.read[c.id] = S.read[c.id] || {});
    function tocHtml() {
      return secs.map(function (s) {
        var on = trackRead && readMap[s.id];
        return '<a href="#" data-jump="' + s.id + '">' + (trackRead ? '<span class="tick ' + (on ? 'on' : '') + '">' + (on ? '✓' : '') + '</span>' : '') + '<span>' + rich(s.title) + '</span></a>';
      }).join('');
    }
    el.innerHTML = '<div class="layout-notes"><aside class="card toc" id="toc"><h4>' + (kind === 'notes' ? 'Sections' : 'Contents') +
      (trackRead ? ' · <span id="readCount">' + secs.filter(function (s) { return readMap[s.id]; }).length + '/' + secs.length + '</span>' : '') +
      '</h4><button class="btn btn-sm btn-ghost toc-toggle" id="tocToggle" style="width:100%;justify-content:space-between">Show contents ▾</button><div class="toc-list" id="tocList">' + tocHtml() + '</div></aside><div class="content">' +
      secs.map(function (s) {
        return '<section class="card note-section" id="sec-' + s.id + '"><h2>' + rich(s.title) + '</h2>' + renderBlocks(s.blocks, s.top) +
          (trackRead ? '<div class="note-foot"><button class="btn btn-sm ' + (readMap[s.id] ? 'btn-good' : '') + '" data-read="' + s.id + '">' + (readMap[s.id] ? '✓ Read' : 'Mark as read') + '</button></div>' : '') +
          '</section>';
      }).join('') + '</div></div>';
    var toggle = document.getElementById('tocToggle');
    if (window.matchMedia('(min-width: 961px)').matches) toggle.style.display = 'none';
    toggle.onclick = function () { document.getElementById('toc').classList.toggle('open'); };
    el.addEventListener('click', function (e) {
      var j = e.target.closest('[data-jump]');
      if (j) {
        e.preventDefault();
        var t = document.getElementById('sec-' + j.getAttribute('data-jump'));
        if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
        document.getElementById('toc').classList.remove('open');
      }
      var r = e.target.closest('[data-read]');
      if (r) {
        var id = r.getAttribute('data-read');
        readMap[id] = !readMap[id];
        if (!readMap[id]) delete readMap[id];
        save(); markStudied();
        r.classList.toggle('btn-good', !!readMap[id]);
        r.textContent = readMap[id] ? '✓ Read' : 'Mark as read';
        document.getElementById('tocList').innerHTML = tocHtml();
        document.getElementById('readCount').textContent = secs.filter(function (s) { return readMap[s.id]; }).length + '/' + secs.length;
        if (readMap[id]) toast('Nice! Section marked as read');
      }
    });
  }
  function tabNotes(c, el) { docView(c, el, c.notes, 'notes', true); }
  function tabExamples(c, el) { docView(c, el, c.examples, 'examples', false); }
  function tabCheat(c, el) { docView(c, el, c.cheatsheet, 'cheat', false); }

  // Flashcards
  function tabFlashcards(c, el) {
    var marks = (S.cards[c.id] = S.cards[c.id] || {});
    var filter = 'all', order = c.flashcards.map(function (_, i) { return i; }), pos = 0, flipped = false;
    function deck() {
      return order.filter(function (i) {
        if (filter === 'learning') return marks[i] === 'learning';
        if (filter === 'new') return !marks[i];
        if (filter === 'known') return marks[i] === 'known';
        return true;
      });
    }
    function counts() {
      var k = 0, l = 0;
      c.flashcards.forEach(function (_, i) { if (marks[i] === 'known') k++; else if (marks[i] === 'learning') l++; });
      return { k: k, l: l, n: c.flashcards.length - k - l };
    }
    function draw() {
      var d = deck(), ct = counts();
      if (pos >= d.length) pos = Math.max(0, d.length - 1);
      var i = d[pos], card = c.flashcards[i];
      var segs = [['all', 'All ' + c.flashcards.length], ['new', 'New ' + ct.n], ['learning', 'Learning ' + ct.l], ['known', 'Known ' + ct.k]];
      el.innerHTML = '<div class="fc-wrap">' +
        '<div class="fc-controls"><div class="seg" role="tablist">' + segs.map(function (s) { return '<button data-filter="' + s[0] + '" class="' + (filter === s[0] ? 'on' : '') + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '<span class="spacer"></span><button class="btn btn-sm" id="shuf">🔀 Shuffle</button></div>' +
        bar(pct(ct.k, c.flashcards.length)) +
        '<div class="small muted" style="margin:6px 0 0">' + ct.k + ' of ' + c.flashcards.length + ' known</div>' +
        (d.length ? (
          '<div class="flashcard ' + (flipped ? 'flipped' : '') + '" id="fc" tabindex="0" role="button" aria-label="Flip card">' +
          '<div class="flashcard-inner"><div class="face front"><span class="tag pill">' + (marks[i] === 'known' ? '✓ Known' : marks[i] === 'learning' ? '↻ Learning' : 'New') + '</span><div class="term">' + rich(card.term) + '</div><div class="hint">Tap or press Space to flip</div></div>' +
          '<div class="face back"><div class="meaning">' + rich(card.meaning) + '</div><div class="hint">' + rich(card.term) + '</div></div></div></div>' +
          '<div class="fc-actions"><button class="btn btn-bad" id="learn">↻ Still learning <span class="kbd">1</span></button><button class="btn btn-good" id="know">✓ I know it <span class="kbd">2</span></button></div>' +
          '<div class="fc-nav"><button class="btn btn-sm" id="prev" ' + (pos === 0 ? 'disabled' : '') + '>← Prev</button><span class="muted small">' + (pos + 1) + ' / ' + d.length + '</span><button class="btn btn-sm" id="next" ' + (pos >= d.length - 1 ? 'disabled' : '') + '>Next →</button></div>' +
          '<p class="small muted" style="text-align:center;margin-top:16px">Keys: <span class="kbd">Space</span> flip · <span class="kbd">←</span><span class="kbd">→</span> move · <span class="kbd">1</span> learning · <span class="kbd">2</span> known</p>'
        ) : '<div class="card empty" style="margin-top:16px"><div class="big">🎉</div><p>No cards in this pile.</p></div>') +
        '</div>';
    }
    function mark(v) {
      var d = deck(); if (!d.length) return;
      marks[d[pos]] = v; save(); markStudied();
      flipped = false;
      var after = deck();
      if (filter !== 'all' && after.length < d.length) { /* card left the pile, stay at same pos */ }
      else if (pos < after.length - 1) pos++;
      if (!after.length) toast('Pile cleared! 🎉');
      draw();
    }
    el.onclick = function (e) {
      var f = e.target.closest('[data-filter]');
      if (f) { filter = f.getAttribute('data-filter'); pos = 0; flipped = false; return draw(); }
      if (e.target.closest('#shuf')) { order = shuffle(order); pos = 0; flipped = false; toast('Shuffled'); return draw(); }
      if (e.target.closest('#learn')) return mark('learning');
      if (e.target.closest('#know')) return mark('known');
      if (e.target.closest('#prev')) { pos = Math.max(0, pos - 1); flipped = false; return draw(); }
      if (e.target.closest('#next')) { pos++; flipped = false; return draw(); }
      if (e.target.closest('#fc')) { flipped = !flipped; document.getElementById('fc').classList.toggle('flipped', flipped); }
    };
    function key(e) {
      if (e.target.matches('input, textarea')) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipped = !flipped; var f = document.getElementById('fc'); if (f) f.classList.toggle('flipped', flipped); }
      else if (e.key === 'ArrowRight') { if (pos < deck().length - 1) { pos++; flipped = false; draw(); } }
      else if (e.key === 'ArrowLeft') { if (pos > 0) { pos--; flipped = false; draw(); } }
      else if (e.key === '1') mark('learning');
      else if (e.key === '2') mark('known');
    }
    document.addEventListener('keydown', key);
    cleanup = function () { document.removeEventListener('keydown', key); };
    draw();
  }

  // Quiz engine shared by practice and mistakes
  function buildQuestion(q) {
    var opts = shuffle([q.answer].concat(q.wrong));
    return { q: q, opts: opts, correct: opts.indexOf(q.answer), picked: null };
  }
  function recordAnswer(q, ok) {
    var a = S.answers[q.id] = S.answers[q.id] || { c: 0, w: 0 };
    if (ok) { a.c++; delete S.mistakes[q.id]; } else { a.w++; S.mistakes[q.id] = 1; }
    save(); markStudied();
  }
  function runQuiz(c, el, list, title, onDone) {
    var items = list.map(buildQuestion), pos = 0, right = 0;
    function draw() {
      var it = items[pos];
      var answered = it.picked != null;
      el.innerHTML = '<div class="card q-card">' +
        '<div class="q-head"><span class="pill">' + esc(title) + '</span><span class="muted small">Question ' + (pos + 1) + ' of ' + items.length + ' · ' + right + ' correct</span></div>' +
        bar(pct(pos + (answered ? 1 : 0), items.length)) +
        '<div class="small muted" style="margin-top:12px">Section ' + esc(it.q.section) + ' · ' + esc(c.sections[it.q.section] || '') + '</div>' +
        '<div class="q-text">' + rich(it.q.q) + '</div><div class="options">' +
        it.opts.map(function (o, i) {
          var cls = '';
          if (answered) { if (i === it.correct) cls = 'correct'; else if (i === it.picked) cls = 'wrong'; }
          return '<button class="opt ' + cls + '" data-opt="' + i + '" ' + (answered ? 'disabled' : '') + '><span class="letter">' + 'ABCD'[i] + '</span><span>' + rich(o) + '</span></button>';
        }).join('') + '</div>' +
        (answered ? '<div class="explain ' + (it.picked === it.correct ? 'good' : 'bad') + '"><b>' + (it.picked === it.correct ? '✅ Correct!' : '❌ Not quite. The answer is ' + 'ABCD'[it.correct] + '.') + '</b><div>' + rich(it.q.why) + '</div></div>' +
          '<div class="row" style="margin-top:14px"><span class="spacer"></span><button class="btn btn-primary" id="nextQ">' + (pos < items.length - 1 ? 'Next question →' : 'See results') + ' <span class="kbd" style="color:inherit;background:transparent">Enter</span></button></div>' : '') +
        '</div>';
    }
    function pick(i) {
      var it = items[pos]; if (it.picked != null) return;
      it.picked = i;
      var ok = i === it.correct; if (ok) right++;
      recordAnswer(it.q, ok);
      draw();
    }
    function next() {
      if (items[pos].picked == null) return;
      if (pos < items.length - 1) { pos++; draw(); window.scrollTo({ top: el.offsetTop - 140, behavior: 'smooth' }); }
      else finish();
    }
    function finish() {
      var p = pct(right, items.length);
      var msg = p >= 85 ? 'Excellent! Exam ready on this set. 🏆' : p >= 70 ? 'Good work. Review the ones you missed. 👍' : 'Keep going. Read the notes for these sections, then try again. 💪';
      el.innerHTML = '<div class="card q-card result-hero">' + ring(p, p + '%') + '<div style="font-weight:800;font-size:1.3rem">' + right + ' / ' + items.length + ' correct</div><p class="muted">' + msg + '</p>' +
        '<div class="row" style="justify-content:center"><button class="btn btn-primary" id="again">Try another set</button><a class="btn" href="#/course/' + c.id + '/mistakes">Review mistakes</a></div></div>' +
        '<div class="section-head"><h2>Review</h2></div>' + reviewList(items);
      document.getElementById('again').onclick = onDone;
    }
    el.onclick = function (e) {
      var o = e.target.closest('[data-opt]'); if (o) return pick(+o.getAttribute('data-opt'));
      if (e.target.closest('#nextQ')) next();
    };
    function key(e) {
      if (e.target.matches('input, textarea')) return;
      var k = e.key.toUpperCase();
      var idx = '1234'.indexOf(k); if (idx < 0) idx = 'ABCD'.indexOf(k);
      if (idx >= 0 && k.length === 1) pick(idx);
      else if (e.key === 'Enter') { e.preventDefault(); next(); }
    }
    document.addEventListener('keydown', key);
    cleanup = function () { document.removeEventListener('keydown', key); };
    draw();
  }
  function reviewList(items) {
    return items.map(function (it, n) {
      var ok = it.picked === it.correct;
      return '<div class="review-item ' + (ok ? 'good' : 'bad') + '"><b>' + (n + 1) + '. ' + rich(it.q.q) + '</b>' +
        '<div class="ans">' + (it.picked == null ? '<span class="muted">Not answered.</span> ' : ok ? '✅ ' : '❌ You chose: ' + rich(it.opts[it.picked]) + '<br>') +
        '<b>Answer:</b> ' + rich(it.q.answer) + '</div><div class="small muted" style="margin-top:4px">' + rich(it.q.why) + '</div></div>';
    }).join('');
  }

  function tabPractice(c, el, query) {
    var pre = query.get('section');
    var ss = sectionStats(c);
    el.innerHTML = '<div class="card quiz-setup" style="max-width:780px;margin:0 auto">' +
      '<h2 style="margin-top:0">Practice questions</h2><p class="muted" style="margin-top:0">Pick sections, choose how many questions, and get instant feedback with an explanation after every answer.</p>' +
      '<h3 style="font-size:1rem">Sections</h3><div class="choice-list">' +
      Object.keys(c.sections).map(function (k) {
        var o = ss[k];
        return '<label class="check"><input type="checkbox" name="sec" value="' + k + '" ' + (!pre || pre === k ? 'checked' : '') + '><span><b>' + k + '</b> ' + esc(c.sections[k]) + '</span><span class="meta">' + o.count + ' Qs' + (o.total ? ' · ' + pct(o.right, o.total) + '%' : '') + '</span></label>';
      }).join('') + '</div>' +
      '<h3 style="font-size:1rem;margin-top:18px">Which questions</h3><div class="seg" id="modeSeg"><button data-mode="all" class="on">All</button><button data-mode="new">Not tried yet</button><button data-mode="mistakes">My mistakes</button></div>' +
      '<h3 style="font-size:1rem;margin-top:18px">How many</h3><div class="seg" id="countSeg"><button data-count="10" class="on">10</button><button data-count="20">20</button><button data-count="50">50</button><button data-count="9999">All</button></div>' +
      '<div class="row" style="margin-top:22px"><span class="muted small" id="avail"></span><span class="spacer"></span><button class="btn btn-primary" id="startQ">Start practice →</button></div></div>';
    var mode = 'all', count = 10;
    function pool() {
      var secs = Array.prototype.map.call(el.querySelectorAll('input[name=sec]:checked'), function (i) { return i.value; });
      return c.questions.filter(function (q) {
        if (secs.indexOf(q.section) < 0) return false;
        if (mode === 'new') return !S.answers[q.id];
        if (mode === 'mistakes') return !!S.mistakes[q.id];
        return true;
      });
    }
    function upd() { var n = pool().length; document.getElementById('avail').textContent = n + ' questions available'; document.getElementById('startQ').disabled = !n; }
    el.addEventListener('change', upd);
    el.onclick = function (e) {
      var m = e.target.closest('[data-mode]');
      if (m) { mode = m.getAttribute('data-mode'); el.querySelectorAll('#modeSeg button').forEach(function (b) { b.classList.toggle('on', b === m); }); upd(); }
      var ct = e.target.closest('[data-count]');
      if (ct) { count = +ct.getAttribute('data-count'); el.querySelectorAll('#countSeg button').forEach(function (b) { b.classList.toggle('on', b === ct); }); }
      if (e.target.closest('#startQ')) {
        var list = shuffle(pool()).slice(0, count);
        if (!list.length) return;
        runQuiz(c, el, list, 'Practice', function () { route(); });
      }
    };
    upd();
  }

  function tabMistakes(c, el) {
    var list = c.questions.filter(function (q) { return S.mistakes[q.id]; });
    if (!list.length) {
      el.innerHTML = '<div class="card empty"><div class="big">🌟</div><h3>No mistakes to fix</h3><p>Questions you get wrong in practice or mock exams land here until you get them right.</p><a class="btn btn-primary" href="#/course/' + c.id + '/practice">Go to practice</a></div>';
      return;
    }
    el.innerHTML = '<div class="card" style="max-width:780px;margin:0 auto"><div class="row"><div><h2 style="margin:0">' + list.length + ' questions to fix</h2><p class="muted small" style="margin:4px 0 0">Get a question right and it leaves this list.</p></div><span class="spacer"></span><button class="btn btn-primary" id="fix">Retry them now →</button></div></div>' +
      '<div style="max-width:780px;margin:16px auto 0">' + list.map(function (q) {
        var a = S.answers[q.id] || { c: 0, w: 0 };
        return '<div class="review-item bad"><b>' + rich(q.q) + '</b><div class="ans"><b>Answer:</b> ' + rich(q.answer) + ' <span class="pill">missed ' + a.w + '×</span></div><div class="small muted">' + rich(q.why) + '</div></div>';
      }).join('') + '</div>';
    document.getElementById('fix').onclick = function () {
      runQuiz(c, el, shuffle(list), 'Fixing mistakes', function () { route(); });
    };
  }

  // Mock exam
  function tabExam(c, el) {
    var total = c.questions.length;
    var opts = [100, 50, 25].filter(function (n) { return n <= total; });
    if (!opts.length) opts = [total];
    el.innerHTML = '<div class="card" style="max-width:780px;margin:0 auto">' +
      '<h2 style="margin-top:0">Timed mock exam</h2>' +
      '<p class="muted" style="margin-top:0">Just like the real thing: random questions from every section, a countdown timer, and no answers until you submit. You can flag questions and jump around.</p>' +
      '<div class="grid grid-3" style="margin:16px 0">' + opts.map(function (n, i) {
        return '<label class="check"><input type="radio" name="len" value="' + n + '" ' + (i === 0 ? 'checked' : '') + '><span><b>' + n + ' questions</b><br><span class="small muted">' + Math.round(n * 0.6) + ' minutes</span></span></label>';
      }).join('') + '</div>' +
      '<div class="callout tip"><b class="label">Exam tip</b>Read the last line of each question first, and watch for NOT, FIRST and BEST.</div>' +
      '<div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn btn-primary" id="startExam">Start exam →</button></div></div>';
    document.getElementById('startExam').onclick = function () {
      var n = +el.querySelector('input[name=len]:checked').value;
      startExam(c, el, n);
    };
  }
  function startExam(c, el, n) {
    // Spread questions across sections proportionally
    var bySec = {};
    c.questions.forEach(function (q) { (bySec[q.section] = bySec[q.section] || []).push(q); });
    var picked = [];
    Object.keys(bySec).forEach(function (k) {
      var take = Math.round(bySec[k].length * n / c.questions.length);
      picked = picked.concat(shuffle(bySec[k]).slice(0, take));
    });
    var rest = shuffle(c.questions.filter(function (q) { return picked.indexOf(q) < 0; }));
    while (picked.length < n && rest.length) picked.push(rest.pop());
    picked = shuffle(picked).slice(0, n);
    var items = picked.map(buildQuestion), flags = {}, pos = 0, done = false;
    var limit = Math.round(n * 0.6) * 60, start = Date.now(), timerId;

    function left() { return limit - (Date.now() - start) / 1000; }
    function drawNav(result) {
      return '<div class="navgrid">' + items.map(function (it, i) {
        var cls = [];
        if (result) cls.push(it.picked === it.correct ? 'r-good' : 'r-bad');
        else { if (it.picked != null) cls.push('done'); if (flags[i]) cls.push('flag'); if (i === pos) cls.push('cur'); }
        return '<button data-go="' + i + '" class="' + cls.join(' ') + '" aria-label="Question ' + (i + 1) + '">' + (i + 1) + '</button>';
      }).join('') + '</div>';
    }
    function draw() {
      var it = items[pos];
      var answeredCount = items.filter(function (x) { return x.picked != null; }).length;
      el.innerHTML = '<div class="exam-bar"><span class="timer" id="timer">' + fmtTime(left()) + '</span><span class="muted small">' + answeredCount + ' / ' + items.length + ' answered</span><span class="spacer"></span><button class="btn btn-sm" id="flag">' + (flags[pos] ? '🚩 Flagged' : '⚑ Flag') + '</button><button class="btn btn-primary btn-sm" id="submit">Submit exam</button></div>' +
        '<div class="exam-layout"><div class="card q-card" style="max-width:none">' +
        '<div class="q-head"><span class="pill">Question ' + (pos + 1) + ' of ' + items.length + '</span></div>' +
        '<div class="q-text">' + rich(it.q.q) + '</div><div class="options">' +
        it.opts.map(function (o, i) { return '<button class="opt ' + (it.picked === i ? 'selected' : '') + '" data-opt="' + i + '"><span class="letter">' + 'ABCD'[i] + '</span><span>' + rich(o) + '</span></button>'; }).join('') +
        '</div><div class="row" style="margin-top:16px"><button class="btn" id="eprev" ' + (pos === 0 ? 'disabled' : '') + '>← Previous</button><span class="spacer"></span><button class="btn btn-primary" id="enext" ' + (pos === items.length - 1 ? 'disabled' : '') + '>Next →</button></div></div>' +
        '<aside class="card exam-side"><div class="small muted" style="margin-bottom:8px;font-weight:700">Question map</div>' + drawNav(false) +
        '<p class="small muted" style="margin:10px 0 0">Filled = answered · orange ring = flagged</p></aside></div>';
    }
    function tick() {
      var t = document.getElementById('timer');
      var l = left();
      if (t) { t.textContent = fmtTime(l); t.classList.toggle('low', l < 300); }
      if (l <= 0) { toast('Time is up!'); submit(true); }
    }
    function submit(forced) {
      if (done) return;
      if (!forced) {
        var un = items.filter(function (x) { return x.picked == null; }).length;
        if (!window.confirm(un ? 'You have ' + un + ' unanswered question(s). Submit anyway?' : 'Submit your exam?')) return;
      }
      done = true; clearInterval(timerId);
      var secs = Math.min(limit, (Date.now() - start) / 1000);
      var score = 0, bySection = {};
      items.forEach(function (it) {
        var ok = it.picked === it.correct;
        if (ok) score++;
        if (it.picked != null) recordAnswer(it.q, ok); else { S.mistakes[it.q.id] = 1; }
        var b = bySection[it.q.section] = bySection[it.q.section] || { r: 0, t: 0 };
        b.t++; if (ok) b.r++;
      });
      (S.exams[c.id] = S.exams[c.id] || []).push({ date: Date.now(), score: score, total: items.length, secs: Math.round(secs) });
      save(); markStudied();
      var p = pct(score, items.length);
      var msg = p >= 85 ? 'Outstanding. You are exam ready! 🏆' : p >= 70 ? 'Solid pass territory. Fix the weak sections below. 👍' : 'Not there yet. Work through your mistakes, then retake. 💪';
      el.innerHTML = '<div class="card result-hero">' + ring(p, p + '%') + '<div class="score-big">' + score + '<span class="muted" style="font-size:.5em"> / ' + items.length + '</span></div><p class="muted">' + msg + '<br>Time used: ' + fmtTime(secs) + '</p>' +
        '<div class="row" style="justify-content:center"><button class="btn btn-primary" id="retake">Take another exam</button><a class="btn" href="#/course/' + c.id + '/mistakes">Fix mistakes</a></div></div>' +
        '<div class="section-head"><h2>Score by section</h2></div><div class="card" style="padding:0"><div class="table-wrap" style="margin:0;border:0"><table class="breakdown"><thead><tr><th>Section</th><th>Score</th></tr></thead><tbody>' +
        Object.keys(bySection).sort().map(function (k) { var b = bySection[k]; return '<tr><td><b>' + k + '</b> · ' + esc(c.sections[k]) + '</td><td>' + b.r + '/' + b.t + ' (' + pct(b.r, b.t) + '%)</td></tr>'; }).join('') +
        '</tbody></table></div></div>' +
        '<div class="section-head"><h2>Review every answer</h2></div>' + reviewList(items);
      document.getElementById('retake').onclick = function () { route(); };
      window.scrollTo(0, 0);
    }
    el.onclick = function (e) {
      if (done) return;
      var o = e.target.closest('[data-opt]');
      if (o) { items[pos].picked = +o.getAttribute('data-opt'); return draw(); }
      var g = e.target.closest('[data-go]');
      if (g) { pos = +g.getAttribute('data-go'); return draw(); }
      if (e.target.closest('#eprev')) { pos--; return draw(); }
      if (e.target.closest('#enext')) { pos++; return draw(); }
      if (e.target.closest('#flag')) { flags[pos] = !flags[pos]; return draw(); }
      if (e.target.closest('#submit')) submit(false);
    };
    function key(e) {
      if (done || e.target.matches('input, textarea')) return;
      var k = e.key.toUpperCase();
      var idx = '1234'.indexOf(k); if (idx < 0) idx = 'ABCD'.indexOf(k);
      if (idx >= 0 && k.length === 1) { items[pos].picked = idx; draw(); }
      else if (e.key === 'ArrowRight' && pos < items.length - 1) { pos++; draw(); }
      else if (e.key === 'ArrowLeft' && pos > 0) { pos--; draw(); }
    }
    function beforeUnload(e) { if (!done) { e.preventDefault(); e.returnValue = ''; } }
    document.addEventListener('keydown', key);
    window.addEventListener('beforeunload', beforeUnload);
    timerId = setInterval(tick, 1000);
    cleanup = function () { clearInterval(timerId); document.removeEventListener('keydown', key); window.removeEventListener('beforeunload', beforeUnload); };
    draw();
  }

  // ---------- Study plan ----------
  function viewPlan() {
    var courses = INDEX.courses.map(function (c) { return COURSES[c.id]; });
    var plan = S.plan;
    function autoTasks(c) {
      var s = courseStats(c);
      return [
        { id: c.id + '-read', text: 'Read every section of the ' + c.title + ' notes', done: s.read === s.sections && s.sections > 0, href: '#/course/' + c.id + '/notes', prog: s.read + '/' + s.sections },
        { id: c.id + '-cards', text: 'Know at least 80% of the ' + c.title + ' flashcards', done: pct(s.known, s.cards) >= 80, href: '#/course/' + c.id + '/flashcards', prog: s.known + '/' + s.cards },
        { id: c.id + '-qs', text: 'Get every ' + c.title + ' question right at least once', done: s.correctOnce === s.qTotal, href: '#/course/' + c.id + '/practice', prog: s.correctOnce + '/' + s.qTotal },
        { id: c.id + '-fix', text: 'Clear your ' + c.title + ' mistakes list', done: s.attempted > 0 && s.mistakes === 0, href: '#/course/' + c.id + '/mistakes', prog: s.mistakes + ' left' },
        { id: c.id + '-exam', text: 'Score 85% or more on a full ' + c.title + ' mock exam', done: s.best >= 85, href: '#/course/' + c.id + '/exam', prog: s.exams.length ? 'best ' + s.best + '%' : 'not yet' }
      ];
    }
    var days = [
      ['Day 1', ['Read both sets of summary notes slowly. Mark each section as read.', 'Write down 5 things that were new to you.']],
      ['Day 2', ['Flashcards: go through every card for each course.', 'Redo the "Still learning" pile until it is empty.']],
      ['Day 3', ['Worked examples: redo the SPI/CPI, PERT and parametric sums by hand.', 'Practice 20 questions per course.']],
      ['Day 4', ['Sit a full 100-question Project Management mock exam (60 minutes).', 'Fix every mistake from that exam.']],
      ['Day 5', ['Sit a full 100-question Personal Effectiveness mock exam.', 'Fix every mistake from that exam.']],
      ['Night before', ['Read the cheat sheets and the common traps list only.', 'Sleep well. Physical energy matters (Module 4).']],
      ['Exam morning', ['Breathe in for 4, out for 6 for two minutes before you start (Module 6).', 'Read the last line of each question first.']]
    ];
    var html = '<h1 class="page-title">Study plan</h1><p class="page-sub">Two parts: a path that ticks itself off as you study, and a day-by-day plan you tick yourself.</p>' +
      '<div class="section-head"><h2>Path to exam-ready</h2><span class="muted small">Updates automatically</span></div><div class="grid grid-2">';
    courses.forEach(function (c) {
      var tasks = autoTasks(c), n = tasks.filter(function (t) { return t.done; }).length;
      html += '<div class="card" style="--course:' + esc(c.color) + '"><div class="row"><span style="font-size:1.4rem">' + esc(c.icon) + '</span><h3 style="margin:0">' + esc(c.title) + '</h3><span class="spacer"></span><span class="pill">' + n + '/' + tasks.length + '</span></div>' + bar(pct(n, tasks.length)) +
        '<div style="margin-top:10px">' + tasks.map(function (t) {
          return '<div class="task ' + (t.done ? 'done' : '') + '"><input type="checkbox" disabled ' + (t.done ? 'checked' : '') + ' aria-label="' + esc(t.text) + '"><div><a href="' + t.href + '" style="color:inherit"><span>' + esc(t.text) + '</span></a><div class="small muted">' + esc(t.prog) + '</div></div></div>';
        }).join('') + '</div></div>';
    });
    html += '</div><div class="section-head"><h2>Day-by-day plan</h2><button class="btn btn-sm btn-ghost" id="resetPlan">Reset ticks</button></div><div class="card">';
    days.forEach(function (d, di) {
      html += '<div class="plan-day"><div class="d">' + d[0] + '</div><div>' + d[1].map(function (t, ti) {
        var id = 'd' + di + 't' + ti;
        return '<label class="task ' + (plan[id] ? 'done' : '') + '"><input type="checkbox" data-plan="' + id + '" ' + (plan[id] ? 'checked' : '') + '><span>' + esc(t) + '</span></label>';
      }).join('') + '</div></div>';
    });
    html += '</div>';
    setView(html);
    app.onchange = function (e) {
      var p = e.target.getAttribute && e.target.getAttribute('data-plan');
      if (!p) return;
      if (e.target.checked) plan[p] = 1; else delete plan[p];
      e.target.closest('.task').classList.toggle('done', e.target.checked);
      save(); if (e.target.checked) { markStudied(); toast('Ticked ✓'); }
    };
    document.getElementById('resetPlan').onclick = function () { S.plan = {}; save(); viewPlan(); };
    cleanup = function () { app.onchange = null; };
  }

  // ---------- Tips ----------
  function viewTips() {
    var secs = sectionize(GUIDE.tips);
    setView('<h1 class="page-title">Exam tips & acronyms</h1><p class="page-sub">How to answer objective questions, the traps to avoid, and every acronym from the courses.</p>' +
      '<div class="grid" style="max-width:880px">' +
      secs.map(function (s) { return '<section class="card note-section"><h2>' + rich(s.title) + '</h2>' + renderBlocks(s.blocks, s.top) + '</section>'; }).join('') +
      '<section class="card note-section"><h2>Acronyms</h2><div class="table-wrap"><table><thead><tr><th>Acronym</th><th>Stands for</th></tr></thead><tbody>' +
      GUIDE.acronyms.map(function (a) { return '<tr><td><b>' + esc(a.term) + '</b></td><td>' + esc(a.meaning) + '</td></tr>'; }).join('') +
      '</tbody></table></div></section></div>');
  }

  // ---------- Search ----------
  function blockText(b) {
    if (b.text) return plain(b.text);
    if (b.items) return b.items.map(plain).join(' · ');
    if (b.rows) return b.rows.map(function (r) { return r.map(plain).join(' | '); }).join(' · ');
    return '';
  }
  function viewSearch(q) {
    var input = document.getElementById('searchInput');
    input.value = q;
    var html = '<h1 class="page-title">Search</h1>';
    if (window.matchMedia('(max-width: 720px)').matches || !q) {
      html += '<form id="bigSearch" style="margin:10px 0 18px"><input type="search" value="' + esc(q) + '" placeholder="Try: critical path, SMART, Johari…" style="width:100%;padding:14px 16px;border-radius:14px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;font-size:1.05rem" autofocus></form>';
    }
    var term = q.trim().toLowerCase();
    if (term.length < 2) {
      setView(html + '<div class="card empty"><div class="big">🔎</div><p>Type at least two letters to search notes, flashcards, questions and examples across every course.</p></div>');
    } else {
      var res = [];
      INDEX.courses.forEach(function (ci) {
        var c = COURSES[ci.id];
        c.flashcards.forEach(function (f) {
          var t = f.term + ' ' + f.meaning;
          if (t.toLowerCase().indexOf(term) >= 0) res.push({ c: c, kind: 'Flashcard', title: f.term, text: f.meaning, href: '#/course/' + c.id + '/flashcards', w: f.term.toLowerCase().indexOf(term) >= 0 ? 0 : 2 });
        });
        [['notes', 'Notes'], ['examples', 'Worked example'], ['cheatsheet', 'Cheat sheet']].forEach(function (pair) {
          sectionize(c[pair[0]]).forEach(function (s) {
            s.blocks.forEach(function (b) {
              var t = blockText(b);
              if (t.toLowerCase().indexOf(term) >= 0) res.push({ c: c, kind: pair[1], title: plain(s.title), text: t, href: '#/course/' + c.id + '/' + pair[0], w: pair[0] === 'notes' ? 1 : 3 });
            });
          });
        });
        c.questions.forEach(function (qq) {
          var t = qq.q + ' ' + qq.answer + ' ' + qq.why;
          if (t.toLowerCase().indexOf(term) >= 0) res.push({ c: c, kind: 'Question', title: qq.q, text: 'Answer: ' + qq.answer + '. ' + qq.why, href: '#/course/' + c.id + '/practice?section=' + qq.section, w: 4 });
        });
      });
      res.sort(function (a, b) { return a.w - b.w; });
      var re = new RegExp('(' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
      function hi(s) {
        s = String(s);
        var i = s.toLowerCase().indexOf(term);
        if (s.length > 220) { var st = Math.max(0, i - 80); s = (st ? '…' : '') + s.slice(st, st + 220) + '…'; }
        return esc(s).replace(re, '<mark>$1</mark>');
      }
      html += '<p class="muted">' + res.length + ' result' + (res.length === 1 ? '' : 's') + ' for “' + esc(q) + '”</p>';
      html += res.length ? '<div class="card">' + res.slice(0, 80).map(function (r) {
        return '<div class="result"><div class="kind" style="color:' + esc(r.c.color) + '">' + esc(r.c.short) + ' · ' + r.kind + '</div><a href="' + r.href + '" style="font-weight:700;color:var(--text)">' + hi(r.title) + '</a><div class="small muted">' + hi(r.text) + '</div></div>';
      }).join('') + '</div>' : '<div class="card empty"><div class="big">🤔</div><p>Nothing found. Try a shorter word.</p></div>';
      setView(html);
    }
    var big = document.getElementById('bigSearch');
    if (big) big.onsubmit = function (e) { e.preventDefault(); go('#/search?q=' + encodeURIComponent(big.querySelector('input').value)); };
  }
  document.getElementById('searchForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var v = document.getElementById('searchInput').value.trim();
    go('#/search?q=' + encodeURIComponent(v));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.target.matches('input, textarea')) { e.preventDefault(); document.getElementById('searchInput').focus(); }
  });

  // ---------- Boot ----------
  window.addEventListener('hashchange', route);
  loadAll().then(route).catch(function (err) {
    app.innerHTML = '<div class="card empty"><div class="big">⚠️</div><p>Could not load the course data.</p><p class="small muted">' + esc(err.message) +
      '<br>If you opened index.html directly from your computer, run a local server instead (see README).</p></div>';
  });
})();
