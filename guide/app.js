/* Drainage Design Guide: page behavior.
   content.js holds the words; this file draws them, searches them and remembers check marks.
   Nothing is computed here: the guide is reading material with a checklist. */
(function (root) {
  'use strict';
  var G = root.DRAINAGE_GUIDE || (typeof require === 'function' ? require('./content.js') : null);
  var KEY = 'ht-guide-v1';
  /* deep.js hangs worked examples, software steps and outlines on the topics. In the page it is its own script tag. */
  if (!root.GuideDeep && typeof require === 'function') { try { require('./deep.js'); } catch (e) {} }

  /* ---------- logic (also used by guide/test.js) ---------- */
  function stepKey(topic, i) {
    var t = topic.steps[i][0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
    return topic.id + ':' + t;
  }
  function topicById(id) {
    for (var i = 0; i < G.topics.length; i++) if (G.topics[i].id === id) return G.topics[i];
    return null;
  }
  function progress(topic, done) {
    var n = (topic.steps || []).length, d = 0;
    for (var i = 0; i < n; i++) if (done[stepKey(topic, i)]) d++;
    return { done: d, total: n };
  }
  function overall(done) {
    var d = 0, n = 0;
    G.topics.forEach(function (t) { var p = progress(t, done); d += p.done; n += p.total; });
    return { done: d, total: n };
  }
  function textOf(topic) {
    var parts = [];
    (topic.steps || []).forEach(function (s) { parts.push({ where: 'Step', text: s[0] + '. ' + s[1] }); });
    (topic.criteria || []).forEach(function (c) { parts.push({ where: 'Rule', text: c[0] + ': ' + c[1] }); });
    (topic.watch || []).forEach(function (w) { parts.push({ where: 'Watch out', text: w }); });
    (topic.glossary || []).forEach(function (g) { parts.push({ where: 'Glossary', text: g[0] + ': ' + g[1] }); });
    (topic.examples || []).forEach(function (ex) {
      parts.push({ where: 'Worked example', text: ex.title + '. ' + ex.answer });
      ex.steps.forEach(function (s) { parts.push({ where: 'Worked example', text: s[0] + ': ' + s[1] }); });
    });
    (topic.library || []).forEach(function (g) {
      g.items.forEach(function (it) { parts.push({ where: 'Review comment, ' + g.group.toLowerCase(), text: it[0] + ' Fix: ' + it[1] }); });
    });
    if (topic.clicks) topic.clicks.items.forEach(function (s) { parts.push({ where: 'In ' + topic.clicks.program, text: s[0] + '. ' + s[1] }); });
    if (topic.template) parts.push({ where: 'Outline', text: topic.template.title + '. ' + topic.template.text.join(' ') });
    parts.push({ where: 'Summary', text: topic.plain });
    return parts;
  }
  /* Every word typed must appear somewhere in the topic. Title hits rank first. */
  function search(query) {
    var words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var out = [];
    G.topics.forEach(function (t) {
      var head = (t.title + ' ' + t.blurb).toLowerCase();
      var parts = textOf(t);
      var all = head + ' ' + parts.map(function (p) { return p.text; }).join(' ').toLowerCase();
      for (var i = 0; i < words.length; i++) if (all.indexOf(words[i]) < 0) return;
      var score = 0, hits = [];
      words.forEach(function (w) { if (head.indexOf(w) >= 0) score += 10; });
      parts.forEach(function (p) {
        var low = p.text.toLowerCase(), m = 0;
        words.forEach(function (w) { if (low.indexOf(w) >= 0) m++; });
        if (m) { score += m; hits.push({ where: p.where, text: p.text, m: m }); }
      });
      hits.sort(function (a, b) { return b.m - a.m; });
      out.push({ topic: t, score: score, hits: hits.slice(0, 3) });
    });
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  /* Cheat sheet rows for a phase: the rules that carry a number, unless all are asked for. Each row keeps its source tag. */
  function cheatRows(phaseId, all) {
    var rows = [];
    G.topics.forEach(function (t) {
      if (t.phase !== phaseId) return;
      (t.criteria || []).forEach(function (c) { if (all || /\d/.test(c[1])) rows.push({ topic: t, what: c[0], rule: c[1], src: c[2], ref: c[3] || null }); });
    });
    return rows;
  }
  /* Plan review helper: one check per library comment. The fix is the thing to verify; the comment is what it avoids. */
  function reviewList() {
    var lib = (root.GuideDeep && root.GuideDeep.library) || (typeof require === 'function' ? require('./deep.js').library : []);
    return lib.map(function (g, gi) {
      return { group: g.group, topic: g.topic, index: gi, items: g.items.map(function (it, i) { return { key: 'rv:' + gi + ':' + i, check: it[1], avoids: it[0] }; }) };
    });
  }
  function reviewProgress(review, skip) {
    var d = 0, n = 0;
    reviewList().forEach(function (g) { if (skip[g.index]) return; g.items.forEach(function (it) { n++; if (review[it.key]) d++; }); });
    return { done: d, total: n };
  }

  /* A lesson is a topic's drawings played in order: the main drawing, the extra ones, then the worked-example drawings.
     Each walk-through step is one caption. Times are a reading pace: about 55 ms a character, never under 2.6 s. */
  function lessonFor(topic) {
    var GF = root.GuideFigures || (typeof require === 'function' ? require('./figures.js') : null);
    if (!GF) return null;
    var ids = [];
    if (GF.svg(topic.id)) ids.push(topic.id);
    (GF.extra[topic.id] || []).forEach(function (x) { if (ids.indexOf(x) < 0) ids.push(x); });
    (topic.examples || []).forEach(function (ex) { if (ex.fig && ids.indexOf(ex.fig) < 0) ids.push(ex.fig); });
    var segs = [{ kind: 'title', text: topic.title + '. ' + topic.blurb, part: -1, step: -1 }], parts = [];
    ids.forEach(function (id, pi) {
      var f = GF.svg(id);
      if (!f || !f.story) return;
      parts.push({ id: id, caption: f.caption, steps: f.story.length });
      f.story.forEach(function (st, k) { segs.push({ kind: 'step', text: st[1], part: parts.length - 1, step: k }); });
    });
    if (!parts.length) return null;
    var ms = 0;
    segs.forEach(function (g) { g.ms = Math.max(2600, 1100 + 55 * g.text.length); ms += g.ms; });
    return { topic: topic.id, parts: parts, segs: segs, ms: ms, minutes: Math.max(1, Math.round(ms / 60000)) };
  }

  var Logic = { lessonFor: lessonFor, pickVoice: pickVoice, sentences: sentences, cheatRows: cheatRows, reviewList: reviewList, reviewProgress: reviewProgress, stepKey: stepKey, topicById: topicById, progress: progress, overall: overall, search: search, KEY: KEY };
  root.GuideLogic = Logic;
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic;
  if (typeof document === 'undefined') return;

  /* ---------- state ---------- */
  var state = { done: {}, project: '', last: '', notes: '', review: {}, skip: {}, model: {}, voice: false };
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (raw && typeof raw === 'object') {
      if (raw.done && typeof raw.done === 'object') state.done = raw.done;
      if (typeof raw.project === 'string') state.project = raw.project;
      if (typeof raw.last === 'string') state.last = raw.last;
      if (typeof raw.notes === 'string') state.notes = raw.notes;
      if (raw.review && typeof raw.review === 'object') state.review = raw.review;
      if (raw.skip && typeof raw.skip === 'object') state.skip = raw.skip;
      if (raw.model && typeof raw.model === 'object') state.model = raw.model;
      state.voice = raw.voice === true;
    }
  } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- tiny DOM helper ---------- */
  function el(tag, attrs, kids) {
    var n = document.createElement(tag), k;
    if (attrs) for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'on') for (var ev in attrs.on) n.addEventListener(ev, attrs.on[ev]);
      else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  var $ = function (id) { return document.getElementById(id); };
  var SRC_NOTE = {
    HDM: 'TxDOT Hydraulic Design Manual', PDP: 'TxDOT Project Development Process Manual',
    TxDOT: 'Other TxDOT guidance', Federal: 'Federal publication', State: 'Texas state agency page', Practice: 'Common practice, not a TxDOT number. Confirm with the district.'
  };
  function phaseOf(id) { for (var i = 0; i < G.phases.length; i++) if (G.phases[i].id === id) return G.phases[i]; return null; }
  function topicsIn(phaseId) { return G.topics.filter(function (t) { return t.phase === phaseId; }); }

  /* ---------- the phase path across the top ---------- */
  function drawPath(current) {
    var box = $('path'); box.textContent = '';
    var ol = el('ol', { class: 'g-stops' });
    G.phases.forEach(function (p, i) {
      var d = 0, n = 0;
      topicsIn(p.id).forEach(function (t) { var pr = progress(t, state.done); d += pr.done; n += pr.total; });
      var on = current && current.phase === p.id;
      var a = el('a', { class: 'g-stop' + (on ? ' on' : '') + (n && d === n ? ' full' : ''), href: '#' + topicsIn(p.id)[0].id, 'aria-current': on ? 'step' : null }, [
        el('span', { class: 'g-dot', 'aria-hidden': 'true', text: String(i + 1) }),
        el('span', { class: 'g-stop-txt' }, [el('b', { text: p.name }), el('i', { text: p.note }), el('small', { text: n ? d + ' of ' + n + ' steps' : '' })])
      ]);
      a.querySelector('.g-dot').style.setProperty('--p', n ? Math.round(100 * d / n) + '%' : '0%');
      ol.appendChild(el('li', null, [a]));
    });
    box.appendChild(ol);
    var cur = ol.querySelector('.g-stop.on');
    if (cur && ol.scrollWidth > ol.clientWidth) ol.scrollLeft = cur.parentNode.offsetLeft - (ol.clientWidth - cur.parentNode.offsetWidth) / 2;
  }

  /* ---------- side list ---------- */
  var navOpen = {}, navFor = null;
  function drawNav(current) {
    var box = $('nav'); box.textContent = '';
    box.appendChild(el('ul', { class: 'g-nav-l g-nav-top' }, [
      el('li', null, [el('a', { href: '#home', class: view === 'home' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Guide home' })])]),
      el('li', null, [el('a', { href: '#record', class: view === 'record' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Project record' })])]),
      el('li', null, [el('a', { href: '#case', class: view === 'cases' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Case studies' })])]),
      el('li', null, [el('a', { href: '#cheat', class: view === 'cheat' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Cheat sheets' })])]),
      el('li', null, [el('a', { href: '#review', class: view === 'review' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Plan review helper' })])]),
      el('li', null, [el('a', { href: '#models', class: view === 'models' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Model checklists and warnings' })])]),
      el('li', null, [el('a', { href: '#lesson', class: view === 'lesson' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Lessons' })])]),
      el('li', null, [el('a', { href: '#essence', class: view === 'essence' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Essence of hydraulics' })])]),
      el('li', null, [el('a', { href: '#terms', class: view === 'glossary' ? 'on' : null }, [el('span', { class: 'g-nav-t', text: 'Picture glossary' })])])
    ]));
    if (current && navFor !== current.id) { navFor = current.id; navOpen = {}; navOpen[current.phase] = 1; }
    G.phases.forEach(function (p, i) {
      var d = 0, n = 0;
      topicsIn(p.id).forEach(function (t) { var pr = progress(t, state.done); d += pr.done; n += pr.total; });
      /* On a phone each phase is one row that opens (see style.css); on a desktop the list is always open. */
      var h = el('h2', { class: 'g-nav-h' + (navOpen[p.id] ? '' : ' shut'), on: { click: function () { if (navOpen[p.id]) delete navOpen[p.id]; else navOpen[p.id] = 1; h.classList.toggle('shut', !navOpen[p.id]); } } },
        [el('span', { text: String(i + 1) }), p.name, el('small', { class: 'g-nav-c', text: topicsIn(p.id).length + ' topics · ' + d + '/' + n })]);
      box.appendChild(h);
      var ul = el('ul', { class: 'g-nav-l' });
      topicsIn(p.id).forEach(function (t) {
        var pr = progress(t, state.done);
        var on = current && current.id === t.id;
        ul.appendChild(el('li', null, [el('a', { href: '#' + t.id, class: on ? 'on' : null, 'aria-current': on ? 'page' : null }, [
          el('span', { class: 'g-nav-t', text: t.title }),
          pr.total ? el('span', { class: 'g-nav-p' + (pr.done === pr.total ? ' full' : ''), text: pr.done + '/' + pr.total, title: pr.done + ' of ' + pr.total + ' steps checked' }) : null
        ])]));
      });
      box.appendChild(ul);
    });
    var o = overall(state.done);
    $('overall').textContent = o.done + ' of ' + o.total + ' steps checked across the whole guide.';
  }

  /* ---------- one topic ---------- */
  function refLink(key) {
    var r = G.refs[key];
    return el('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer', text: r.label });
  }
  function srcChip(src, refKey) {
    var ref = refKey && G.refs[refKey];
    return ref
      ? el('a', { class: 'g-src g-src-' + src.toLowerCase(), href: ref.url, target: '_blank', rel: 'noopener noreferrer', title: ref.label + ' (opens the source)', text: src })
      : el('span', { class: 'g-src g-src-' + src.toLowerCase(), title: SRC_NOTE[src], text: src });
  }
  /* A pop-up window for a card that is kept out of the page flow (checklist, references).
     The card itself moves into the window and back, so check marks and printing keep working. */
  var popClose = null;
  function pop(node) {
    if (popClose) popClose();
    var title = node.getAttribute('data-pop') || '', slot = document.createComment('pop');
    node.parentNode.replaceChild(slot, node);
    var x = el('button', { type: 'button', class: 'g-popx', 'aria-label': 'Close', text: '×', on: { click: function () { popClose(); } } });
    var wrap = el('div', { class: 'g-pop', on: { click: function (e) { if (e.target === wrap) popClose(); } } }, [
      el('div', { class: 'g-popbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, [el('div', { class: 'g-pophead' }, [el('b', { text: title }), x]), el('div', { class: 'g-popbody' }, [node])])
    ]);
    var back = document.activeElement;
    document.body.appendChild(wrap); document.documentElement.classList.add('g-popon');
    popClose = function () {
      popClose = null;
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      if (slot.parentNode) slot.parentNode.replaceChild(node, slot);
      document.documentElement.classList.remove('g-popon');
      if (back && back.focus && document.body.contains(back)) back.focus();
    };
    x.focus();
  }
  function card(title, small, kids, cls) {
    return el('div', { class: 'card' + (cls ? ' ' + cls : '') }, [el('h3', null, [title, small ? el('small', { text: '  ' + small }) : null])].concat(kids));
  }
  /* The chalkboard drawing. The SVG text comes from guide/figures.js (our own file), never from the person. */
  var watcher = null, openFull = null;
  function drawFigure(fig, first, quiet) {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + fig.width + ' ' + fig.height);
    svg.setAttribute('class', 'g-board');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Drawing: ' + fig.caption);
    svg.setAttribute('data-ht-dark-ok', '');
    svg.setAttribute('data-chalk-skip', '');
    svg.innerHTML = fig.body;
    var parts = svg.querySelectorAll('[data-t]'), last = 0;
    for (var i = 0; i < parts.length; i++) {
      var n = +parts[i].getAttribute('data-t');
      parts[i].style.setProperty('--d', (0.25 + n * 0.32).toFixed(2) + 's');
      if (n > last) last = n;
    }
    var story = fig.story, at = -1, said, count, back, fwd;
    function play() {
      at = -1;
      for (var i = 0; i < parts.length; i++) { parts[i].classList.remove('hid'); parts[i].classList.remove('now'); parts[i].style.setProperty('--d', (0.25 + (+parts[i].getAttribute('data-t')) * 0.32).toFixed(2) + 's'); }
      svg.classList.remove('step'); svg.classList.remove('play'); void svg.getBoundingClientRect(); svg.classList.add('play');
      tell();
    }
    /* Step mode: show the drawing only up to this point of the story, and draw the new part in. */
    function go(k) {
      var from = k > at && k > 0 ? story[k - 1][0] : -1, upto = story[k][0];
      if (k < at) from = upto;
      at = k;
      svg.classList.remove('play'); svg.classList.add('step');
      for (var i = 0; i < parts.length; i++) { parts[i].classList.remove('now'); }
      void svg.getBoundingClientRect();
      for (i = 0; i < parts.length; i++) {
        var n = +parts[i].getAttribute('data-t');
        parts[i].classList.toggle('hid', n > upto);
        if (n > from && n <= upto) { parts[i].style.setProperty('--d', ((n - from - 1) * 0.28).toFixed(2) + 's'); parts[i].classList.add('now'); }
      }
      follow();
      tell();
    }
    /* On a phone the drawing is wider than the screen: slide it so the part just drawn is in view. */
    function follow() {
      if (pan.scrollWidth <= pan.clientWidth + 2) return;
      var lo = Infinity, hi = -Infinity, now = svg.querySelectorAll('.now');
      for (var i = 0; i < now.length; i++) {
        var b; try { b = now[i].getBBox(); } catch (e) { continue; }
        if (!b.width && !b.height) continue;
        lo = Math.min(lo, b.x); hi = Math.max(hi, b.x + b.width);
      }
      if (lo > hi) return;
      var k = pan.scrollWidth / fig.width, left = lo * k - 14, right = hi * k + 14, to;
      if (right - left > pan.clientWidth) to = left; else to = (left + right - pan.clientWidth) / 2;
      to = Math.max(0, Math.min(pan.scrollWidth - pan.clientWidth, to));
      if (pan.scrollTo) pan.scrollTo({ left: to, behavior: 'smooth' }); else pan.scrollLeft = to;
    }
    function tell() {
      if (!story) return;
      said.textContent = at < 0 ? 'Walk through the drawing one idea at a time.' : story[at][1];
      count.textContent = at < 0 ? story.length + ' steps' : 'Step ' + (at + 1) + ' of ' + story.length;
      back.disabled = at < 1;
      fwd.textContent = at < 0 ? 'Walk me through it' : at === story.length - 1 ? 'Start over' : 'Next';
    }
    var again = el('button', { type: 'button', class: 'g-replay', text: 'Draw it again', on: { click: play } });
    var pan = el('div', { class: 'g-pan' }, [svg]);
    /* Phone: the drawing fills the whole screen, turned sideways when the phone is upright. The figure moves to <body> so no card clips it. */
    var slot = null;
    function full(on) {
      if (on === !!slot) return;
      if (on) {
        if (watcher) watcher.unobserve(box);
        slot = document.createComment('figure'); box.parentNode.replaceChild(slot, box); document.body.appendChild(box);
        box.classList.add('full'); document.documentElement.classList.add('g-full'); openFull = full;
      } else {
        box.classList.remove('full'); document.documentElement.classList.remove('g-full'); openFull = null;
        if (slot.parentNode) slot.parentNode.replaceChild(box, slot); else if (box.parentNode) box.parentNode.removeChild(box);
        slot = null;
      }
      zoom.textContent = on ? 'Close' : 'Full screen'; pan.scrollLeft = 0;
      if (at >= 0) { for (var i = 0; i < parts.length; i++) parts[i].classList.remove('now'); }
    }
    var zoom = el('button', { type: 'button', class: 'g-replay g-zoom', text: 'Full screen', on: { click: function () { full(!slot); } } });
    var kids = [pan, el('p', { class: 'g-swipe', text: 'Slide the drawing sideways to see all of it.' })];
    if (story) {
      said = el('p', { class: 'g-said', id: 'said', 'aria-live': 'polite' });
      count = el('span', { class: 'g-stepn', id: 'stepn' });
      back = el('button', { type: 'button', class: 'g-replay', id: 'stepback', text: 'Back', on: { click: function () { if (at > 0) go(at - 1); } } });
      fwd = el('button', { type: 'button', class: 'g-replay g-go', id: 'stepnext', on: { click: function () { go(at < 0 || at === story.length - 1 ? 0 : at + 1); } } });
      kids.push(el('div', { class: 'g-story' }, [el('div', { class: 'g-storytxt' }, [count, said]), el('div', { class: 'g-storybtn' }, [back, fwd])]));
    }
    kids.push(el('figcaption', null, [el('span', { text: fig.caption }), el('span', { class: 'g-figbtn' }, [zoom, again])]));
    var box = el('figure', { class: 'card g-fig', id: first ? 'figure' : null }, kids);
    /* Draw when the board scrolls into view, so drawings lower on the page are not missed. */
    box.gGo = go; box.gPlay = play;
    if (quiet) return box;
    if (watcher) watcher.observe(box); else play();
    return box;
  }

  /* ---------- live calculator inside a worked example ---------- */
  function fmt(x, dp) {
    if (!isFinite(x)) return '–';
    return Number(x).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  }
  function decimals(step) { var t = String(step), i = t.indexOf('.'); return i < 0 ? 0 : t.length - i - 1; }
  function liveBox(ex) {
    var D = root.GuideDeep, lv = ex.live, key = ex.key, n = {}, active = lv.inputs[0][0], k;
    for (k in ex.nums) n[k] = ex.nums[k];
    var mainOut = lv.outs.filter(function (o) { return o[0] === lv.main; })[0];
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 900 270'); svg.setAttribute('class', 'g-board g-chart'); svg.setAttribute('role', 'img');
    svg.setAttribute('data-ht-dark-ok', ''); svg.setAttribute('data-chalk-skip', '');
    var tiles = {}, readouts = {}, rowsEl = {}, verdict = el('p', { class: 'g-verdict', 'aria-live': 'polite' });
    function chart() {
      var spec = lv.inputs.filter(function (x) { return x[0] === active; })[0], pts = D.sweep(key, n, active);
      var x0 = spec[6] ? spec[6][0] : spec[3], x1 = spec[6] ? spec[6][spec[6].length - 1] : spec[4], ymax = 0, i;
      for (i = 0; i < pts.length; i++) if (pts[i][1] > ymax) ymax = pts[i][1];
      ymax = ymax > 0 ? ymax * 1.12 : 1;
      var X = function (v) { return 96 + (v - x0) / (x1 - x0 || 1) * 760; }, Y = function (v) { return 214 - Math.max(0, Math.min(v, ymax)) / ymax * 176; };
      var d = '', cur = D.calc[key](n)[lv.main], inDp = spec[6] ? 2 : decimals(spec[5]);
      for (i = 0; i < pts.length; i++) d += (i ? ' L' : 'M') + X(pts[i][0]).toFixed(1) + ',' + Y(pts[i][1]).toFixed(1);
      var cx = X(n[active]), cy = Y(cur), right = cx > 640, body = '<path class="k" d="M96,30 V214 H856"/>';
      if (d) body += '<path class="b thick" d="' + d + '"/>';
      body += '<text class="m sm" x="96" y="238" text-anchor="middle">' + fmt(x0, inDp) + '</text><text class="m sm" x="856" y="238" text-anchor="middle">' + fmt(x1, inDp) + '</text>' +
        '<text class="m sm" x="476" y="260" text-anchor="middle">' + spec[1] + (spec[2] ? ' (' + spec[2] + ')' : '') + '</text>' +
        '<text class="m sm" x="86" y="42" text-anchor="end">' + fmt(ymax, mainOut[3]) + '</text><text class="m sm" x="86" y="218" text-anchor="end">0</text>' +
        '<text class="m sm" x="106" y="24" text-anchor="start">' + mainOut[1] + (mainOut[2] ? ' (' + mainOut[2] + ')' : '') + '</text>';
      if (isFinite(cur)) {
        body += '<path class="dash y" d="M' + cx.toFixed(1) + ',214 V' + cy.toFixed(1) + ' H96"/><circle class="fill solid y" cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="7"/>' +
          '<text class="y" x="' + (cx + (right ? -14 : 14)).toFixed(1) + '" y="' + Math.max(48, cy - 12).toFixed(1) + '" text-anchor="' + (right ? 'end' : 'start') + '">' + fmt(cur, mainOut[3]) + ' ' + mainOut[2] + '</text>';
      }
      svg.innerHTML = body;
      svg.setAttribute('aria-label', 'Chart of ' + mainOut[1] + ' against ' + spec[1]);
    }
    function update() {
      var r = D.calc[key](n);
      lv.outs.forEach(function (o) { tiles[o[0]].textContent = fmt(r[o[0]], o[3]); });
      lv.inputs.forEach(function (i) { readouts[i[0]].textContent = fmt(n[i[0]], i[6] ? 2 : decimals(i[5])) + (i[2] ? ' ' + i[2] : ''); rowsEl[i[0]].classList.toggle('on', i[0] === active); });
      var v = lv.verdict ? lv.verdict(n, r) : null;
      verdict.textContent = v ? v[1] : '';
      verdict.className = 'g-verdict' + (v ? (v[0] ? ' ok' : ' bad') : ' none');
      chart();
    }
    var rows = lv.inputs.map(function (i) {
      var id = 'lv-' + key + '-' + i[0], ctl;
      function changed() { n[i[0]] = +ctl.value; active = i[0]; update(); }
      if (i[6]) ctl = el('select', { id: id, on: { change: changed, focus: function () { active = i[0]; update(); } } }, i[6].map(function (o) { return el('option', { value: String(o), selected: o === n[i[0]], text: String(o) }); }));
      else ctl = el('input', { type: 'range', id: id, min: String(i[3]), max: String(i[4]), step: String(i[5]), value: String(n[i[0]]), on: { input: changed, focus: function () { active = i[0]; update(); } } });
      readouts[i[0]] = el('output', { for: id });
      rowsEl[i[0]] = el('div', { class: 'g-lvrow' }, [el('label', { for: id, text: i[1] }), ctl, readouts[i[0]]]);
      return rowsEl[i[0]];
    });
    var outs = el('div', { class: 'g-tiles' }, lv.outs.map(function (o) {
      tiles[o[0]] = el('b');
      return el('div', { class: 'g-tile' + (o[0] === lv.main ? ' main' : '') }, [el('small', { text: o[1] }), tiles[o[0]], el('i', { text: o[2] })]);
    }));
    var reset = el('button', { type: 'button', class: 'g-btn', text: 'Back to the example numbers', on: { click: function () {
      for (var k2 in ex.nums) n[k2] = ex.nums[k2];
      lv.inputs.forEach(function (i) { document.getElementById('lv-' + key + '-' + i[0]).value = String(n[i[0]]); });
      update();
    } } });
    var box = el('div', { class: 'g-live', id: 'live-' + key }, [
      el('h4', null, ['Try your own numbers', el('small', { text: '  drag a slider: the chart follows the one you touched last' })]),
      el('div', { class: 'g-lvgrid' }, [el('div', { class: 'g-lvin' }, rows.concat([reset])), el('div', { class: 'g-lvout' }, [outs, verdict])]),
      el('div', { class: 'g-chartbox' }, [svg])
    ]);
    update();
    return box;
  }

  /* ---------- home ---------- */
  function drawHome() {
    var out = $('out'); out.textContent = '';
    var GF = root.GuideFigures, D = root.GuideDeep || {}, o = overall(state.done), last = topicById(state.last);
    var exs = [], soft = [], tpl = [];
    G.topics.forEach(function (t) {
      (t.examples || []).forEach(function (ex) { exs.push(el('a', { href: '#' + t.id + '/ex-' + ex.key, text: ex.title })); });
      if (t.clicks) soft.push(el('a', { href: '#' + t.id + '/software', text: t.clicks.program }));
      if (t.template) tpl.push(el('a', { href: '#' + t.id + '/outline', text: t.template.title }));
    });
    var ncom = (D.library || []).reduce(function (a, g) { return a + g.items.length; }, 0);
    out.appendChild(el('div', { class: 'g-head g-hero' }, [
      el('p', { class: 'g-crumb', text: 'TxDOT drainage design, start to finish' }),
      el('h2', { class: 'g-title', text: 'Drainage Design Guide' }),
      el('p', { class: 'g-blurb', text: 'What to do, in order, with the manual section behind every rule, a drawing for every idea, and worked numbers you can change.' }),
      el('div', { class: 'g-stats' }, [[G.topics.length, 'topics'], [GF ? GF.all.length : 0, 'animated drawings'], [exs.length, 'live worked examples'], [soft.length, 'software walk-throughs'], [ncom, 'review comments']].map(function (x) {
        return el('div', null, [el('b', { text: String(x[0]) }), el('span', { text: x[1] })]);
      })),
      el('div', { class: 'g-actions' }, [
        el('a', { class: 'g-btn g-primary', href: '#' + (last ? last.id : G.topics[0].id), text: last ? 'Continue: ' + last.title : 'Start at the beginning' }),
        el('a', { class: 'g-btn', href: '#record', text: 'Project record (' + o.done + ' of ' + o.total + ')' })
      ])
    ]));
    if (root.GuideEssence) out.appendChild(el('a', { class: 'card g-essdoor', href: '#essence' }, [
      el('small', { text: 'Start here · ' + root.GuideEssence.chapters.length + ' short chapters' }), el('b', { text: 'Essence of hydraulics' }),
      el('span', { text: 'The six ideas behind everything in this guide, each built from an empty board. Watch, then drag the drawing yourself.' }), el('i', { text: '▶ Watch chapter 1' })]));
    var glossTile = root.GuideGlossary ? el('a', { class: 'g-tool', href: '#terms' }, [el('b', { text: 'Picture glossary' }), el('span', { text: root.GuideGlossary.terms.length + ' terms in plain language, each with a small moving picture.' })]) : null;
    out.appendChild(card('Put it to work', 'ways to use the guide on a live job', [el('div', { class: 'g-tools' }, [
      el('a', { class: 'g-tool', href: '#case' }, [el('b', { text: 'Case studies' }), el('span', { text: 'Three sample projects followed from scoping to the final report, every number worked.' })]),
      el('a', { class: 'g-tool', href: '#cheat' }, [el('b', { text: 'Cheat sheets' }), el('span', { text: 'The key numbers for each phase on one printable page, each with its source.' })]),
      el('a', { class: 'g-tool', href: '#review' }, [el('b', { text: 'Plan review helper' }), el('span', { text: 'A pre-submittal checklist built from the comments reviewers write most.' })]),
      el('a', { class: 'g-tool', href: '#lesson' }, [el('b', { text: 'Lessons' }), el('span', { text: 'Every topic as a short narrated walk through its drawings. Press play and watch.' })]),
      el('a', { class: 'g-tool', href: '#models' }, [el('b', { text: 'Model checklists and warnings' }), el('span', { text: 'What to gather before HEC-RAS, HY-8 or SWMM, and what their warnings mean.' })]),
      glossTile
    ])], 'g-work3'));
    var grid = el('div', { class: 'g-phases' });
    G.phases.forEach(function (p, i) {
      var d = 0, n = 0;
      topicsIn(p.id).forEach(function (t) { var pr = progress(t, state.done); d += pr.done; n += pr.total; });
      var bar = el('span', { class: 'g-bar' }, [el('i')]);
      bar.firstChild.style.setProperty('width', (n ? Math.round(100 * d / n) : 0) + '%');
      var pc = el('div', { class: 'card g-phase' + (last && last.phase === p.id ? '' : ' shut') });
      grid.appendChild(pc);
      [
        el('h3', { on: { click: function () { pc.classList.toggle('shut'); } } }, [el('span', { class: 'g-pn', text: String(i + 1) }), p.name, el('small', { text: '  ' + p.note })]),
        bar, el('p', { class: 'g-pcount', text: d + ' of ' + n + ' steps checked' }),
        el('ul', null, topicsIn(p.id).map(function (t) { return el('li', null, [el('a', { href: '#' + t.id }, [el('b', { text: t.title }), el('span', { text: t.blurb })])]); }))
      ].forEach(function (k) { pc.appendChild(k); });
    });
    out.appendChild(grid);
    function shelf(title, small, links) { return card(title, small, [el('div', { class: 'g-shelf' }, links)], 'g-shelfcard'); }
    out.appendChild(shelf('Worked examples you can change', 'each has sliders and a live chart', exs));
    out.appendChild(shelf('In the software', 'screen by screen', soft));
    out.appendChild(shelf('Copy-ready outlines and the comment library', null, tpl.concat([el('a', { href: '#review-comments/library', text: 'Review comments and fixes' })])));
  }

  /* ---------- project record: every step on one printable page ---------- */
  function drawRecord() {
    var out = $('out'); out.textContent = '';
    var o = overall(state.done), count = el('span', { class: 'g-count', id: 'count', text: o.done + ' of ' + o.total + ' steps checked' });
    var notes = el('textarea', { id: 'notes', rows: '3', placeholder: 'Notes for the record: district contact, agreed criteria, open items…', maxlength: '4000' });
    notes.value = state.notes;
    notes.addEventListener('input', function () { state.notes = notes.value; save(); });
    out.appendChild(el('div', { class: 'g-head' }, [
      el('p', { class: 'g-crumb', text: 'Project record' }),
      el('h2', { class: 'g-title', text: state.project || 'Unnamed project' }),
      el('p', { class: 'g-blurb', text: 'Every step in the guide on one page. Tick them here or on the topic pages, then print this as a record of what was done. Printed ' + new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + '.' }),
      el('div', { class: 'g-actions' }, [count, el('button', { type: 'button', class: 'g-btn', text: 'Print the record', on: { click: function () { window.print(); } } })]),
      state.project ? null : el('p', { class: 'flag', text: 'Type the project name or CSJ in the box at the bottom of the left column to put it on this record.' })
    ]));
    out.appendChild(card('Notes', 'saved on this device', [notes], 'g-notes'));
    G.phases.forEach(function (p, i) {
      var kids = [];
      topicsIn(p.id).forEach(function (t) {
        if (!t.steps) return;
        var pr = progress(t, state.done), sub = el('small', { text: '  ' + pr.done + ' of ' + pr.total });
        kids.push(el('h4', { class: 'g-rech' }, [el('a', { href: '#' + t.id, text: t.title }), sub]));
        kids.push(el('ul', { class: 'g-rec' }, t.steps.map(function (st, j) {
          var key = stepKey(t, j), id = 'rc-' + t.id + '-' + j;
          var box = el('input', { type: 'checkbox', id: id, checked: !!state.done[key], on: { change: function () {
            if (box.checked) state.done[key] = 1; else delete state.done[key];
            save();
            var p2 = progress(t, state.done), o2 = overall(state.done);
            sub.textContent = '  ' + p2.done + ' of ' + p2.total; count.textContent = o2.done + ' of ' + o2.total + ' steps checked';
            drawPath(null); drawNav(null);
          } } });
          return el('li', null, [box, el('label', { for: id, text: st[0] })]);
        })));
      });
      out.appendChild(card('Phase ' + (i + 1) + ': ' + p.name, p.note, kids, 'g-reccard'));
    });
    out.appendChild(el('div', { class: 'card g-sign' }, [['Prepared by', 'Date'], ['Checked by', 'Date']].map(function (r) {
      return el('p', null, [el('span', { text: r[0] }), el('i'), el('span', { text: r[1] }), el('i', { class: 'short' })]);
    })));
  }

  /* ---------- case studies ---------- */
  function head(crumb, title, blurb, kids) {
    return el('div', { class: 'g-head' }, [el('p', { class: 'g-crumb', text: crumb }), el('h2', { class: 'g-title', text: title }), el('p', { class: 'g-blurb', text: blurb })].concat(kids || []));
  }
  function newWatcher() {
    if (watcher) watcher.disconnect();
    watcher = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (seen) {
      seen.forEach(function (e) { if (e.isIntersecting) { watcher.unobserve(e.target); e.target.gPlay(); } });
    }, { threshold: 0.35 }) : null;
  }
  var EXTRA_IN = { n: ["Manning's n", ''], L2: ['Longer inlet to compare', 'ft'], Ab2: ['Area under the proposed bridge', 'sq ft'] };
  function drawCases(id) {
    var out = $('out'); out.textContent = '';
    var K = root.GuideCases, D = root.GuideDeep, GF = root.GuideFigures, cs = null;
    if (!K || !D) return;
    K.cases.forEach(function (c) { if (c.id === id) cs = c; });
    if (!cs) {
      out.appendChild(head('Case studies', 'Three sample projects, start to finish', 'Each one follows a made-up TxDOT job from scoping to the final report: what was decided, every calculation, and the sheets that came out of it.', [
        el('p', { class: 'flag', text: 'Teaching projects. The roads, flows and limits are invented. Nothing here is a TxDOT criterion: the sourced rules are in the topics each step links to.' })
      ]));
      K.cases.forEach(function (c, i) {
        var n = K.run(c).length;
        out.appendChild(el('a', { class: 'card g-hit g-caselink', href: '#case/' + c.id }, [
          el('h3', null, [el('span', { class: 'g-pn', text: String(i + 1) }), c.title]),
          el('p', { class: 'g-plain', text: c.blurb }),
          el('p', { class: 'g-pcount', text: c.stages.length + ' stages · ' + n + ' calculations · ' + c.set.length + ' sheets' })
        ]));
      });
      return;
    }
    newWatcher();
    var res = K.run(cs), used = {};
    out.appendChild(head('Case study · made-up teaching project', cs.title, cs.blurb, [
      el('div', { class: 'g-actions' }, [el('a', { class: 'g-btn', href: '#case', text: 'All case studies' }), el('button', { type: 'button', class: 'g-btn', text: 'Print this case', on: { click: function () { window.print(); } } })]),
      el('p', { class: 'flag', text: 'Every input on this page is invented for teaching. Limits marked "assumed" are not TxDOT numbers: open the linked topic for the sourced rule before using any of this on a real job.' })
    ]));
    out.appendChild(card('The job', null, [el('dl', { class: 'g-given' }, cs.facts.reduce(function (a, g) { a.push(el('dt', { text: g[0] })); a.push(el('dd', { text: g[1] })); return a; }, []))]));
    var stageNodes = [];
    cs.stages.forEach(function (st, si) {
      var ph = phaseOf(st.phase), kids = [];
      st.text.forEach(function (p) { kids.push(el('p', { class: 'g-plain', text: p })); });
      var figId = null;
      st.topics.forEach(function (tid) { if (!figId && GF && !used[tid] && GF.svg(tid)) figId = tid; });
      if (figId && st.calcs) { used[figId] = 1; kids.push(drawFigure(GF.svg(figId), false)); }
      res.forEach(function (r) {
        if (r.stage !== si) return;
        var lv = D.live[r.key], ex = D.examples[r.key], given = [];
        lv.inputs.forEach(function (i) { if (r.n[i[0]] != null) { given.push(el('dt', { text: i[1] })); given.push(el('dd', { text: fmt(r.n[i[0]], Math.round(r.n[i[0]]) === r.n[i[0]] ? 0 : Math.max(1, decimals(i[5]))) + (i[2] ? ' ' + i[2] : '') })); } });
        Object.keys(EXTRA_IN).forEach(function (k) { if (r.n[k] != null && !lv.inputs.some(function (i) { return i[0] === k; })) { given.push(el('dt', { text: EXTRA_IN[k][0] })); given.push(el('dd', { text: r.n[k] + (EXTRA_IN[k][1] ? ' ' + EXTRA_IN[k][1] : '') })); } });
        if (r.key === 'rational') { given.push(el('dt', { text: 'Rainfall curve (made up)' })); given.push(el('dd', { text: 'i = ' + r.n.b + ' / (tc + ' + r.n.d + ')^' + r.n.e })); }
        kids.push(el('div', { class: 'g-cc', id: 'calc-' + r.id }, [
          el('h4', null, [r.title]),
          el('dl', { class: 'g-given' }, given),
          el('div', { class: 'g-tiles' }, lv.outs.map(function (o) { return el('div', { class: 'g-tile' + (o[0] === lv.main ? ' main' : '') }, [el('small', { text: o[1] }), el('b', { text: fmt(r.r[o[0]], o[3]) }), el('i', { text: o[2] })]); })),
          el('p', { class: 'g-answer', text: r.note }),
          el('p', { class: 'g-ccmore' }, [el('a', { href: '#' + ex.topic + '/ex-' + r.key, text: 'How this is calculated, with sliders' })])
        ]));
      });
      kids.push(el('h4', { class: 'g-dech', text: 'Decided at this stage' }));
      kids.push(el('ul', { class: 'g-dec' }, st.decide.map(function (d) { return el('li', { text: d }); })));
      kids.push(el('p', { class: 'g-stfoot' }, [el('span', { text: 'Sheets: ' })].concat(st.sheets.map(function (x) { return el('em', { text: x }); })).concat([el('span', { text: ' Read more: ' })]).concat(st.topics.map(function (tid) { return el('a', { href: '#' + tid, text: topicById(tid).title }); }))));
      var c = card('Stage ' + (si + 1) + ': ' + st.title, ph.name, kids, 'g-stage');
      c.id = 'stage-' + (si + 1); stageNodes.push([String(si + 1) + ' ' + st.title, c]);
      out.appendChild(c);
    });
    var tb = el('tbody');
    cs.set.forEach(function (r) { tb.appendChild(el('tr', null, [el('th', { scope: 'row', text: r[0] }), el('td', { text: r[1] })])); });
    var setCard = card('The sheets this project ends with', 'what each one shows for this job', [el('table', { class: 'g-rules g-set' }, [tb])]);
    setCard.id = 'sheets'; out.appendChild(setCard);
    out.insertBefore(el('nav', { class: 'g-toc', 'aria-label': 'Stages' }, [el('span', { text: 'Stages' })].concat(stageNodes.concat([['Sheets', setCard]]).map(function (x) {
      return el('button', { type: 'button', text: x[0], on: { click: function () { x[1].scrollIntoView({ behavior: 'smooth', block: 'start' }); } } });
    }))), out.children[1]);
  }

  /* ---------- cheat sheets ---------- */
  var cheatAll = false;
  function drawCheat() {
    var out = $('out'); out.textContent = '';
    out.appendChild(head('Cheat sheets', 'Key numbers, phase by phase', 'One printable sheet per phase. Every row keeps its source tag: click a tag to open the manual page it was read from.', [
      el('div', { class: 'g-actions' }, [
        el('button', { type: 'button', class: 'g-btn', id: 'cheatall', text: cheatAll ? 'Show only rows with a number' : 'Show every rule', on: { click: function () { cheatAll = !cheatAll; drawCheat(); } } }),
        el('button', { type: 'button', class: 'g-btn', text: 'Print all six', on: { click: function () { window.print(); } } })
      ]),
      el('p', { class: 'flag', text: 'A summary, not the manual. Rows tagged Practice are common practice, not TxDOT numbers. Manuals change: open the source before you rely on a number.' })
    ]));
    var nodes = [];
    G.phases.forEach(function (p, i) {
      var rows = cheatRows(p.id, cheatAll), tb = el('tbody'), lastT = null;
      rows.forEach(function (r) {
        if (r.topic !== lastT) { lastT = r.topic; tb.appendChild(el('tr', { class: 'g-chtopic' }, [el('th', { colspan: '3', scope: 'colgroup' }, [el('a', { href: '#' + r.topic.id, text: r.topic.title })])])); }
        tb.appendChild(el('tr', null, [el('th', { scope: 'row', text: r.what }), el('td', { text: r.rule }), el('td', { class: 'g-srccell' }, [srcChip(r.src, r.ref)])]));
      });
      var c = card('Phase ' + (i + 1) + ': ' + p.name, rows.length + ' rows', [
        el('table', { class: 'g-rules g-cheat' }, [tb]),
        el('p', { class: 'g-chfoot' }, [el('button', { type: 'button', class: 'g-btn', text: 'Print this sheet', on: { click: function () { printOnly(c); } } }), el('span', { text: 'Drainage Design Guide · sources read ' + G.reviewed })])
      ], 'g-cheatcard');
      c.id = 'cheat-' + p.id; nodes.push([p.name, c]); out.appendChild(c);
    });
    out.insertBefore(el('nav', { class: 'g-toc', 'aria-label': 'Phases' }, [el('span', { text: 'Jump to' })].concat(nodes.map(function (x) {
      return el('button', { type: 'button', text: x[0], on: { click: function () { x[1].scrollIntoView({ behavior: 'smooth', block: 'start' }); } } });
    }))), out.children[1]);
  }
  function printOnly(node) {
    var h = document.documentElement;
    node.classList.add('g-po'); h.classList.add('g-poon');
    function done() { node.classList.remove('g-po'); h.classList.remove('g-poon'); window.removeEventListener('afterprint', done); }
    window.addEventListener('afterprint', done);
    window.print();
  }

  /* ---------- before you model, and what the warnings mean ---------- */
  function progFor(topicId) {
    var M = root.GuideModels, hit = null;
    if (M) M.programs.forEach(function (p) { if (!hit && p.topics[0] === topicId || (!hit && p.id === 'hecras' && topicId === 'hecras-2d')) hit = p; });
    return hit;
  }
  function drawModels(id) {
    var out = $('out'); out.textContent = '';
    var M = root.GuideModels, pg = null;
    if (!M) return;
    M.programs.forEach(function (p) { if (p.id === id) pg = p; });
    if (!pg) {
      out.appendChild(head('Model checklists and warnings', 'Before you open the software', 'For each program: what to gather first, the settings reviewers look at first, and what the common warnings mean.', [
        el('p', { class: 'flag', text: 'Rows tagged Practice are common practice, not quotes from the program manuals. Message wording changes between versions, so warnings are described, not quoted.' })
      ]));
      M.programs.forEach(function (p) {
        out.appendChild(el('a', { class: 'card g-hit g-caselink', href: '#models/' + p.id }, [
          el('h3', null, [p.name]), el('p', { class: 'g-plain', text: p.blurb }),
          el('p', { class: 'g-pcount', text: p.gather.length + ' things to gather · ' + p.settings.length + ' settings · ' + p.warnings.length + ' warnings explained' })
        ]));
      });
      return;
    }
    var count = el('span', { class: 'g-count' });
    function tally() { var d = 0, n = pg.gather.length + pg.settings.length; pg.gather.concat(pg.settings).forEach(function (r, i) { if (state.model[pg.id + ':' + i]) d++; }); count.textContent = d + ' of ' + n + ' ready'; }
    out.appendChild(head('Before you model · ' + pg.name, pg.name + ': checklist and warnings', pg.blurb, [
      el('div', { class: 'g-actions' }, [count, el('a', { class: 'g-btn', href: '#models', text: 'All programs' }), el('button', { type: 'button', class: 'g-btn', text: 'Print', on: { click: function () { window.print(); } } })]),
      el('p', { class: 'flag', text: 'Click a source tag to open the page it was read from. Rows tagged Practice are common practice, not quotes from the manual: confirm them against your program version.' })
    ]));
    function checks(title, small, rows, offset) {
      var ul = el('ul', { class: 'g-rv g-mdl' });
      rows.forEach(function (r, i) {
        var key = pg.id + ':' + (offset + i), idd = 'md-' + pg.id + '-' + (offset + i);
        var box = el('input', { type: 'checkbox', id: idd, checked: !!state.model[key], on: { change: function () { if (box.checked) state.model[key] = 1; else delete state.model[key]; save(); li.classList.toggle('done', box.checked); tally(); } } });
        var li = el('li', { class: state.model[key] ? 'done' : null }, [box, el('label', { for: idd }, [el('b', { text: r[0] }), el('span', { text: r[1] })]), el('div', { class: 'g-mdsrc' }, [srcChip(r[2], r[3])])]);
        ul.appendChild(li);
      });
      return card(title, small, [ul], 'g-mdlcard');
    }
    var c1 = checks('Gather this first', 'before the first screen', pg.gather, 0); c1.id = 'gather';
    var c2 = checks('Settings reviewers check first', 'set them on purpose and write them down', pg.settings, pg.gather.length); c2.id = 'settings';
    var wl = el('div', { class: 'g-warns' }, pg.warnings.map(function (w) {
      return el('div', { class: 'g-warn' }, [
        el('h4', null, [w[0]]),
        el('p', null, [el('i', { text: 'What it means' }), w[1]]),
        el('p', null, [el('i', { text: 'What to do' }), w[2]]),
        srcChip(w[3], w[4])
      ]);
    }));
    var c3 = card('Warnings and what they mean', pg.warnings.length + ' common ones', [wl], 'g-warncard'); c3.id = 'warnings';
    out.appendChild(c1); out.appendChild(c2); out.appendChild(c3);
    out.appendChild(el('div', { class: 'card g-seealso' }, [el('h3', null, ['Read the topics']), el('div', { class: 'g-shelf' }, pg.topics.map(function (tid) { return el('a', { href: '#' + tid, text: topicById(tid).title }); }))]));
    out.insertBefore(el('nav', { class: 'g-toc', 'aria-label': 'On this page' }, [el('span', { text: 'On this page' })].concat([['Gather', c1], ['Settings', c2], ['Warnings', c3]].map(function (x) {
      return el('button', { type: 'button', text: x[0], on: { click: function () { x[1].scrollIntoView({ behavior: 'smooth', block: 'start' }); } } });
    }))), out.children[1]);
    tally();
  }

  /* ---------- narration: a recorded MP3 when one exists, otherwise the calmest voice the browser has ----------
     Recorded files live in guide/audio/ (see guide/audio/README.md for names and the script).
     The browser voice is slowed a little, pitched slightly down, and spoken one sentence at a time so it breathes. */
  function pickVoice(list) {
    var VOICE_ORDER = [/natural/i, /neural/i, /premium|enhanced/i, /^(samantha|ava|allison|susan|zoe|evan|nathan|tom)\b/i, /google us english/i, /aria|jenny|guy/i, /samantha|karen|moira|daniel/i];
    var en = (list || []).filter(function (v) { return /^en[-_]/i.test(v.lang || ''); }), us = en.filter(function (v) { return /^en[-_]US/i.test(v.lang); }), pool = us.length ? us : en, i;
    function named(re) { return pool.filter(function (v) { return re.test(v.name || ''); })[0]; }
    for (i = 0; i < VOICE_ORDER.length; i++) if (named(VOICE_ORDER[i])) return named(VOICE_ORDER[i]);
    return pool[0] || null;
  }
  function sentences(text) { return String(text).replace(/([.!?]["')]*)\s+/g, '$1\u0001').split('\u0001').map(function (x) { return x.trim(); }).filter(Boolean); }
  var Narrator = (function () {
    var synth = root.speechSynthesis, canTalk = typeof synth !== 'undefined' && typeof root.SpeechSynthesisUtterance === 'function', canFile = typeof root.Audio === 'function';
    var audio = null, missing = {}, run = 0, gap = null;
    function stop() { run++; if (gap) { clearTimeout(gap); gap = null; } if (audio) { try { audio.pause(); } catch (e) {} audio = null; } if (canTalk) { try { synth.cancel(); } catch (e) {} } }
    /* parts: sentences groups spoken in order with a longer pause between groups */
    function talk(parts, speed, done) {
      if (!canTalk) { if (done) done(); return; }
      var mine = run, voice = pickVoice(synth.getVoices()), list = [];
      parts.forEach(function (p, i) { sentences(p).forEach(function (x, k) { list.push([x, k === 0 && i > 0 ? 900 : 260]); }); });
      (function next(i) {
        if (mine !== run) return;
        if (i >= list.length) { if (done) done(); return; }
        var u = new root.SpeechSynthesisUtterance(list[i][0]);
        if (voice) { u.voice = voice; u.lang = voice.lang; } else u.lang = 'en-US';
        u.rate = 0.9 * speed; u.pitch = 0.94; u.volume = 1;
        u.onend = u.onerror = function () { if (mine !== run) return; gap = setTimeout(function () { next(i + 1); }, (list[i + 1] ? list[i + 1][1] : 0) / speed); };
        try { synth.speak(u); } catch (e) { if (done) done(); }
      })(0);
    }
    /* play the recording at url if there is one; if it is missing, speak the parts instead */
    function play(url, parts, speed, done) {
      stop();
      if (!url || missing[url] || !canFile) { talk(parts, speed, done); return; }
      var mine = run, a = new root.Audio(url); audio = a;
      a.preload = 'auto'; a.playbackRate = speed;
      a.onended = function () { if (mine === run) { audio = null; if (done) done(); } };
      a.onerror = function () { missing[url] = 1; if (mine === run) { audio = null; talk(parts, speed, done); } };
      var pr = a.play(); if (pr && pr.catch) pr.catch(function () {});
    }
    return { can: canTalk || canFile, play: play, stop: stop };
  })();

  /* ---------- lessons: a topic's drawings played back with captions and optional narration ---------- */
  var lessonStop = null;
  function drawLessons(id) {
    var out = $('out'); out.textContent = '';
    var t = topicById(id), L = t && lessonFor(t), GF = root.GuideFigures;
    if (!L) {
      out.appendChild(head('Lessons', 'Watch a topic instead of reading it', 'Each lesson plays a topic\'s drawings in order with captions. Turn narration on to have it read aloud.', []));
      G.phases.forEach(function (p, i) {
        var links = [];
        topicsIn(p.id).forEach(function (tt) { var l = lessonFor(tt); if (l) links.push(el('li', null, [el('a', { href: '#lesson/' + tt.id }, [el('b', { text: '▶  ' + tt.title }), el('span', { text: l.parts.length + (l.parts.length === 1 ? ' drawing' : ' drawings') + ' · about ' + l.minutes + ' min' })])])); });
        if (links.length) out.appendChild(el('div', { class: 'card g-phase g-lessonlist' }, [el('h3', null, [el('span', { class: 'g-pn', text: String(i + 1) }), p.name]), el('ul', null, links)]));
      });
      return;
    }
    var idx = G.topics.indexOf(t), nextT = null, k;
    for (k = idx + 1; k < G.topics.length; k++) if (lessonFor(G.topics[k])) { nextT = G.topics[k]; break; }
    var figs = L.parts.map(function (p) { var b = drawFigure(GF.svg(p.id), false, true); b.classList.add('g-lfig'); b.hidden = true; return b; });
    var cap = el('p', { class: 'g-lcap', 'aria-live': 'polite' }), where = el('span', { class: 'g-lwhere' });
    var titleCard = el('div', { class: 'g-ltitle' }, [el('small', { text: 'Lesson · ' + phaseOf(t.phase).name }), el('b', { text: t.title }), el('span', { text: L.parts.length + (L.parts.length === 1 ? ' drawing' : ' drawings') + ' · about ' + L.minutes + ' min' })]);
    var endCard = el('div', { class: 'g-ltitle g-lend', hidden: true }, [el('small', { text: 'End of the lesson' }), el('b', { text: t.title }),
      el('span', { class: 'g-lendbtn' }, [el('a', { class: 'g-btn', href: '#' + t.id, text: 'Open the topic' }), nextT ? el('a', { class: 'g-btn g-primary', href: '#lesson/' + nextT.id, text: 'Next lesson: ' + nextT.title }) : null])]);
    var bar = el('div', { class: 'g-lbar' }, L.segs.map(function () { return el('i'); }));
    var at = -1, playing = false, timer = null, speed = 1, token = 0;
    var bPlay = el('button', { type: 'button', class: 'g-replay g-go', id: 'lplay', text: '▶ Play' });
    var bBack = el('button', { type: 'button', class: 'g-replay', id: 'lback', text: 'Back' });
    var bNext = el('button', { type: 'button', class: 'g-replay', id: 'lnext', text: 'Next' });
    var canSpeak = Narrator.can;
    var bVoice = canSpeak ? el('button', { type: 'button', class: 'g-replay', id: 'lvoice', 'aria-pressed': state.voice ? 'true' : 'false', text: state.voice ? 'Narration on' : 'Narration off' }) : null;
    var bSpeed = el('button', { type: 'button', class: 'g-replay', id: 'lspeed', text: 'Speed 1×' });
    function hush() { if (timer) { clearTimeout(timer); timer = null; } token++; Narrator.stop(); }
    function showSeg(i) {
      at = i; var g = L.segs[i], j;
      for (j = 0; j < bar.children.length; j++) bar.children[j].className = j < i ? 'past' : j === i ? 'now' : '';
      titleCard.hidden = g.kind !== 'title'; endCard.hidden = true;
      figs.forEach(function (f, pi) { f.hidden = pi !== g.part; });
      if (g.kind === 'step') figs[g.part].gGo(g.step);
      cap.textContent = g.kind === 'title' ? t.blurb : g.text;
      where.textContent = g.kind === 'title' ? 'Start' : 'Drawing ' + (g.part + 1) + ' of ' + L.parts.length + ' · step ' + (g.step + 1) + ' of ' + L.parts[g.part].steps;
      bBack.disabled = i < 1;
    }
    function finish() {
      hush(); playing = false; bPlay.textContent = '↺ Play again';
      figs.forEach(function (f) { f.hidden = true; }); titleCard.hidden = true; endCard.hidden = false;
      cap.textContent = nextT ? 'That is the lesson. The next one is ' + nextT.title + '.' : 'That is the last lesson.';
      where.textContent = 'Done'; at = L.segs.length;
      for (var j = 0; j < bar.children.length; j++) bar.children[j].className = 'past';
    }
    function queue() {
      var g = L.segs[at], mine = ++token, wait = g.ms / speed, done = false;
      function next() { if (done || mine !== token || !playing) return; done = true; if (timer) { clearTimeout(timer); timer = null; } if (at + 1 < L.segs.length) { showSeg(at + 1); queue(); } else finish(); }
      if (state.voice && canSpeak) {
        Narrator.play(null, [g.text], speed, function () { if (mine === token) setTimeout(next, 700); });
        timer = setTimeout(next, wait * 3 + 4000);   /* in case the browser never reports the end of speech */
      } else timer = setTimeout(next, wait);
    }
    function play() { if (at >= L.segs.length - 0 || at < 0) showSeg(0); playing = true; bPlay.textContent = '❚❚ Pause'; hush(); queue(); }
    function pause() { playing = false; hush(); bPlay.textContent = '▶ Play'; }
    function jump(i) { var was = playing; hush(); if (i >= L.segs.length) { finish(); return; } showSeg(Math.max(0, i)); if (was) { playing = true; queue(); } }
    bPlay.addEventListener('click', function () { if (playing) pause(); else play(); });
    bBack.addEventListener('click', function () { jump(Math.min(at, L.segs.length) - 1); });
    bNext.addEventListener('click', function () { jump(at + 1); });
    if (bVoice) bVoice.addEventListener('click', function () { state.voice = !state.voice; save(); bVoice.textContent = state.voice ? 'Narration on' : 'Narration off'; bVoice.setAttribute('aria-pressed', state.voice ? 'true' : 'false'); if (playing) { hush(); queue(); } else hush(); });
    bSpeed.addEventListener('click', function () { speed = speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : speed === 1.5 ? 0.75 : 1; bSpeed.textContent = 'Speed ' + speed + '×'; if (playing) { hush(); queue(); } });
    lessonStop = function () { playing = false; hush(); lessonStop = null; };
    out.appendChild(head('Lesson · ' + phaseOf(t.phase).name, t.title, t.blurb, [el('div', { class: 'g-actions' }, [el('a', { class: 'g-btn', href: '#' + t.id, text: 'Open the topic' }), el('a', { class: 'g-btn', href: '#lesson', text: 'All lessons' })])]));
    out.appendChild(el('div', { class: 'card g-lesson', id: 'lesson' }, [
      bar, el('div', { class: 'g-lstage' }, [titleCard, endCard].concat(figs)),
      el('div', { class: 'g-lcapbox' }, [where, cap]),
      el('div', { class: 'g-lctl' }, [bBack, bPlay, bNext, el('span', { class: 'g-lgap' }), bVoice, bSpeed])
    ]));
    showSeg(0);
  }

  /* ---------- Essence of hydraulics: one drawing per chapter, driven by numbers (see essence.js) ---------- */
  function drawEssence(id) {
    var out = $('out'); out.textContent = '';
    var E = root.GuideEssence, ch = E && E.byId(id);
    if (!E) return;
    if (!ch) {
      out.appendChild(head('Essence of hydraulics', 'Six ideas, built from nothing', 'Watch these in order before anything else. Each chapter starts with an empty board, builds one idea a piece at a time, lets the equation fall out of the picture, then hands you the drawing to drag. All numbers are made up for teaching.', []));
      out.appendChild(card('What the colors mean', 'the same in every chapter', [el('ul', { class: 'g-eleg' }, E.legend.map(function (l) { return el('li', { class: 'c-' + l[0] }, [el('i'), l[1]]); }))], 'g-elegcard'));
      out.appendChild(el('div', { class: 'card g-phase g-lessonlist g-esslist' }, [el('ol', null, E.chapters.map(function (c) {
        return el('li', null, [el('a', { href: '#essence/' + c.id }, [el('b', { text: c.n + '.  ' + c.title }), el('span', { text: c.blurb + ' About ' + E.minutes(c) + ' min.' })])]);
      }))]));
      return;
    }
    var nextC = E.chapters[E.chapters.indexOf(ch) + 1] || null, t = topicById(ch.topic), N = ch.beats.length;
    var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 ' + E.W + ' ' + E.H); svg.setAttribute('class', 'g-board g-ess'); svg.setAttribute('role', 'img'); svg.setAttribute('tabindex', '0'); svg.setAttribute('aria-label', ch.title);
    svg.setAttribute('data-ht-dark-ok', ''); svg.setAttribute('data-chalk-skip', '');
    var cap = el('p', { class: 'g-lcap', 'aria-live': 'polite' }), where = el('span', { class: 'g-lwhere' }), badge = el('span', { class: 'g-ebadge', hidden: true });
    var readout = el('div', { class: 'g-eread' }), endBox = el('div', { class: 'g-lendbtn g-eend', hidden: true }, [
      t ? el('a', { class: 'g-btn', href: '#' + t.id, text: 'Open the topic: ' + t.title }) : null,
      nextC ? el('a', { class: 'g-btn g-primary', href: '#essence/' + nextC.id, text: 'Next: ' + nextC.title }) : el('a', { class: 'g-btn g-primary', href: '#lesson', text: 'On to the topic lessons' })]);
    var bar = el('div', { class: 'g-lbar' }, ch.beats.map(function () { return el('i'); }));
    var bPlay = el('button', { type: 'button', class: 'g-replay g-go', id: 'eplay', text: '▶ Play' });
    var bBack = el('button', { type: 'button', class: 'g-replay', id: 'eback', text: 'Back' });
    var bNext = el('button', { type: 'button', class: 'g-replay', id: 'enext', text: 'Next' });
    var canSpeak = Narrator.can;
    var bVoice = canSpeak ? el('button', { type: 'button', class: 'g-replay', id: 'evoice', 'aria-pressed': state.voice ? 'true' : 'false', text: state.voice ? 'Narration on' : 'Narration off' }) : null;
    var bSpeed = el('button', { type: 'button', class: 'g-replay', id: 'espeed', text: 'Speed 1×' });
    var at = -1, from = E.stateAt(ch, -1), to = from, cur = from, t0 = 0, dur = 1, playing = false, timer = null, token = 0, speed = 1, alive = true, raf = null, dragging = false, lastRead = '';
    function now() { return root.performance ? root.performance.now() : Date.now(); }
    function beat() { return ch.beats[at] || {}; }
    function settled() { return now() >= t0 + dur; }
    function paint() {
      var n = now(), f = calm ? 1 : Math.max(0, Math.min(1, (n - t0) / dur));
      cur = E.mix(from, to, E.ease(f));
      cur._t = calm ? 0 : n / 1000;
      cur._h = beat().explore && f >= 1 ? beat().explore : null;
      svg.innerHTML = ch.render(cur);
      var rd = ch.read(cur), key = JSON.stringify(rd);
      if (key !== lastRead) { lastRead = key; readout.textContent = ''; rd.forEach(function (r) { readout.appendChild(el('span', { class: 'c-' + r[2] }, [el('small', { text: r[0] }), el('b', { text: r[1] })])); }); }
      if (cur._h && !svg.classList.contains('grab')) svg.classList.add('grab'); else if (!cur._h && svg.classList.contains('grab')) svg.classList.remove('grab');
    }
    function loop() { if (!alive) return; paint(); if (!calm) raf = root.requestAnimationFrame(loop); }
    function hush() { if (timer) { clearTimeout(timer); timer = null; } token++; Narrator.stop(); }
    function clip(i) { return 'audio/essence/' + ch.id + '-' + (i < 9 ? '0' : '') + (i + 1) + '.mp3'; }
    function readMs(text) { return Math.max(2600, text.split(/\s+/).length * 400); }
    /* show beat i. A "what if" beat shows its question first, holds, then moves. */
    function go(i, instant) {
      hush(); at = i; var b = ch.beats[i], mine = token, hold = b.ask && !instant ? 2400 / speed : 0, j;
      from = {}; for (j in cur) if (j.charAt(0) !== '_') from[j] = cur[j];
      to = E.stateAt(ch, i); if (b.explore && instant) from = to;
      dur = instant || calm ? 1 : (b.ms || 1600) / speed; t0 = now() + hold;
      for (j = 0; j < bar.children.length; j++) bar.children[j].className = j < i ? 'past' : j === i ? 'now' : '';
      where.textContent = 'Step ' + (i + 1) + ' of ' + N;
      badge.hidden = !(b.ask || b.explore); badge.textContent = b.explore ? 'Your turn' : 'What if';
      badge.className = 'g-ebadge' + (b.explore ? ' turn' : '');
      cap.textContent = hold ? b.ask : b.say;
      bBack.disabled = i < 1; bNext.disabled = i >= N - 1; endBox.hidden = i < N - 1;
      if (i >= N - 1) bPlay.textContent = '↺ Play again';
      /* the narration (recording or voice) and the reading time both have to finish before the next beat */
      var voiced = state.voice && canSpeak && !instant, told = !voiced, timed = false, moved = false;
      function next() {
        if (moved || mine !== token || !alive || !playing || !told || !timed) return;
        moved = true; if (timer) { clearTimeout(timer); timer = null; }
        if (b.explore || i >= N - 1) { playing = false; bPlay.textContent = i >= N - 1 ? '↺ Play again' : '▶ Continue'; return; }
        go(i + 1);
      }
      if (voiced) Narrator.play(clip(i), b.ask ? [b.ask, b.say] : [b.say], speed, function () { if (mine !== token) return; setTimeout(function () { told = true; next(); }, 700); });
      var wait = hold + (voiced ? dur : Math.max(dur, readMs(b.say) / speed));
      timer = setTimeout(function () {
        if (mine !== token || !alive) return;
        timed = true; next();
        if (!told) timer = setTimeout(function () { if (mine === token) { told = true; next(); } }, wait * 3 + 20000);   /* in case the end of the narration is never reported */
      }, wait);
      if (hold) setTimeout(function () { if (mine === token && alive) cap.textContent = b.say; }, hold);
      if (calm) paint();
    }
    function play() { playing = true; bPlay.textContent = '❚❚ Pause'; go(at >= N - 1 ? 0 : at + 1 > 0 && !settled() ? at : at + 1); }
    function pause() { playing = false; hush(); bPlay.textContent = '▶ Play'; t0 = Math.min(t0, now()); }
    bPlay.addEventListener('click', function () { if (playing) pause(); else { if (at >= N - 1) { cur = E.stateAt(ch, -1); } play(); } });
    bBack.addEventListener('click', function () { if (at > 0) { cur = E.stateAt(ch, at - 2); go(at - 1, false); } });
    bNext.addEventListener('click', function () { if (at < N - 1) { cur = E.stateAt(ch, at); go(at + 1); } });
    if (bVoice) bVoice.addEventListener('click', function () { state.voice = !state.voice; save(); bVoice.textContent = state.voice ? 'Narration on' : 'Narration off'; bVoice.setAttribute('aria-pressed', state.voice ? 'true' : 'false'); if (!state.voice) Narrator.stop(); });
    bSpeed.addEventListener('click', function () { speed = speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : speed === 1.5 ? 0.75 : 1; bSpeed.textContent = 'Speed ' + speed + '×'; });
    /* explore: drag the yellow dot (or use the arrow keys) */
    function spot(ev) { var m = svg.getScreenCTM(); if (!m) return null; var q = svg.createSVGPoint(); q.x = ev.clientX; q.y = ev.clientY; return q.matrixTransform(m.inverse()); }
    function move(x, y) { var H = ch.handles[beat().explore]; H.set(to, x, y); from = to; t0 = 0; if (calm) paint(); }
    svg.addEventListener('pointerdown', function (ev) {
      if (!beat().explore || !settled()) return;
      var q = spot(ev), h = ch.handles[beat().explore].at(cur);
      if (!q || Math.abs(q.x - h[0]) > 90 || Math.abs(q.y - h[1]) > 90) return;
      dragging = true; try { svg.setPointerCapture(ev.pointerId); } catch (e) {} ev.preventDefault(); move(q.x, q.y);
    });
    svg.addEventListener('pointermove', function (ev) { if (!dragging) return; var q = spot(ev); if (q) move(q.x, q.y); ev.preventDefault(); });
    function drop() { dragging = false; }
    svg.addEventListener('pointerup', drop); svg.addEventListener('pointercancel', drop);
    svg.addEventListener('keydown', function (ev) {
      var d = { ArrowUp: [0, -8], ArrowDown: [0, 8], ArrowLeft: [-12, 0], ArrowRight: [12, 0] }[ev.key];
      if (!d || !beat().explore || !settled()) return;
      var h = ch.handles[beat().explore].at(cur); ev.preventDefault(); move(h[0] + d[0], h[1] + d[1]);
    });
    lessonStop = function () { alive = false; playing = false; hush(); if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf); lessonStop = null; };
    out.appendChild(head('Essence of hydraulics · chapter ' + ch.n + ' of ' + E.chapters.length, ch.title, ch.blurb, [el('div', { class: 'g-actions' }, [el('a', { class: 'g-btn', href: '#essence', text: 'All chapters' }), t ? el('a', { class: 'g-btn', href: '#' + t.id, text: 'Open the topic' }) : null])]));
    out.appendChild(el('div', { class: 'card g-lesson g-esscard', id: 'essence' }, [
      bar, el('div', { class: 'g-lstage' }, [svg]), readout,
      el('div', { class: 'g-lcapbox' }, [el('div', { class: 'g-ewhere' }, [where, badge]), cap, endBox]),
      el('div', { class: 'g-lctl' }, [bBack, bPlay, bNext, el('span', { class: 'g-lgap' }), bVoice, bSpeed])
    ]));
    root.GuideEssencePlayer = { go: function (i, instant) { cur = E.stateAt(ch, i - 1); go(i, instant); if (instant) { t0 = 0; paint(); } }, at: function () { return at; }, state: function () { return cur; }, n: N };
    go(0); loop();
  }

  /* ---------- glossary: one sentence and one tiny looping drawing per term ---------- */
  function drawGlossary(id) {
    var out = $('out'); out.textContent = '';
    var Z = root.GuideGlossary; if (!Z) return;
    var calm = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches, live = [], alive = true, last = 0, raf = null;
    out.appendChild(head('Picture glossary', 'The words, each with a moving picture', Z.terms.length + ' terms you will meet in this guide, in plain language. The wording is the guide\'s own. Colors mean the same as in Essence of hydraulics.', [el('div', { class: 'g-actions' }, [el('a', { class: 'g-btn', href: '#essence', text: 'Essence of hydraulics' }), el('a', { class: 'g-btn', href: '#glossary', text: 'Abbreviations list' })])]));
    var grid = el('div', { class: 'g-gloss' });
    var seen = root.IntersectionObserver ? new root.IntersectionObserver(function (es) { es.forEach(function (e) { e.target.gOn = e.isIntersecting; }); }, { rootMargin: '80px' }) : null;
    Z.terms.forEach(function (x) {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), t = topicById(x.topic);
      svg.setAttribute('viewBox', '0 0 ' + Z.W + ' ' + Z.H); svg.setAttribute('class', 'g-board g-ess g-mini'); svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('data-ht-dark-ok', ''); svg.setAttribute('data-chalk-skip', '');
      svg.innerHTML = x.draw(Z.swing(1.3), 1.3); svg.gOn = !seen; svg.gTerm = x;
      if (seen) seen.observe(svg);
      live.push(svg);
      grid.appendChild(el('div', { class: 'card g-term', id: 'term-' + x.id }, [svg, el('h3', { text: x.term }), el('p', { text: x.say }), t ? el('a', { href: '#' + t.id, text: 'In the guide: ' + t.title }) : null]));
    });
    out.appendChild(grid);
    function loop(now) {
      if (!alive) return;
      if (now - last > 33) { last = now; var t = now / 1000; live.forEach(function (svg) { if (svg.gOn) svg.innerHTML = svg.gTerm.draw(Z.swing(t), t); }); }
      raf = root.requestAnimationFrame(loop);
    }
    lessonStop = function () { alive = false; if (seen) seen.disconnect(); if (raf && root.cancelAnimationFrame) root.cancelAnimationFrame(raf); lessonStop = null; };
    if (!calm && root.requestAnimationFrame) raf = root.requestAnimationFrame(loop);
    var target = id && document.getElementById('term-' + id);
    if (target) { target.classList.add('on'); setTimeout(function () { target.scrollIntoView({ block: 'center' }); }, 0); } else root.scrollTo(0, 0);
  }

  /* ---------- plan review helper ---------- */
  function drawReview() {
    var out = $('out'); out.textContent = '';
    var list = reviewList(), pr = reviewProgress(state.review, state.skip);
    var count = el('span', { class: 'g-count', id: 'rvcount' });
    function tally() { var p = reviewProgress(state.review, state.skip); count.textContent = p.done + ' of ' + p.total + ' checks done'; }
    out.appendChild(head('Plan review helper', state.project ? 'Pre-submittal check: ' + state.project : 'Pre-submittal check', 'Go through this before the plans leave your desk. Each check is the fix for a comment reviewers write often, so a clean pass here is a shorter comment list later.', [
      el('div', { class: 'g-actions' }, [count,
        el('button', { type: 'button', class: 'g-btn', text: 'Print as a QC record', on: { click: function () { window.print(); } } }),
        el('button', { type: 'button', class: 'g-btn', id: 'rvclear', text: 'Start a new review', on: { click: function (e) {
          var b = e.currentTarget;
          if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'Click again to clear every check'; setTimeout(function () { b.removeAttribute('data-sure'); b.textContent = 'Start a new review'; }, 4000); return; }
          state.review = {}; state.skip = {}; save(); drawReview();
        } } })
      ]),
      el('p', { class: 'flag', text: 'Collected from common practice, not quoted from TxDOT. Use the district\'s own checklist where it has one; this does not replace an independent QC review.' })
    ]));
    void pr;
    list.forEach(function (g) {
      var sub = el('small'), ul = el('ul', { class: 'g-rv' });
      function label() { var d = 0; g.items.forEach(function (it) { if (state.review[it.key]) d++; }); sub.textContent = state.skip[g.index] ? '  not in this submittal' : '  ' + d + ' of ' + g.items.length; }
      g.items.forEach(function (it) {
        var id = it.key.replace(/:/g, '-');
        var box = el('input', { type: 'checkbox', id: id, checked: !!state.review[it.key], on: { change: function () {
          if (box.checked) state.review[it.key] = 1; else delete state.review[it.key];
          save(); li.classList.toggle('done', box.checked); label(); tally();
        } } });
        var li = el('li', { class: state.review[it.key] ? 'done' : null }, [box, el('label', { for: id }, [el('b', { text: it.check }), el('span', { text: 'Avoids: “' + it.avoids + '”' })])]);
        ul.appendChild(li);
      });
      var skip = el('input', { type: 'checkbox', id: 'rvskip-' + g.index, checked: !!state.skip[g.index], on: { change: function () {
        if (skip.checked) state.skip[g.index] = 1; else delete state.skip[g.index];
        save(); c.classList.toggle('skipped', skip.checked); label(); tally();
      } } });
      var c = el('div', { class: 'card g-rvcard' + (state.skip[g.index] ? ' skipped' : '') }, [
        el('h3', null, [g.group, sub]),
        el('p', { class: 'g-rvskip' }, [skip, el('label', { for: 'rvskip-' + g.index, text: 'Not part of this submittal' }), el('a', { href: '#' + g.topic, text: 'Open the topic' })]),
        ul
      ]);
      label(); out.appendChild(c);
    });
    tally();
    out.appendChild(el('div', { class: 'card g-sign' }, [['Reviewed by', 'Date'], ['Second check by', 'Date']].map(function (r) {
      return el('p', null, [el('span', { text: r[0] }), el('i'), el('span', { text: r[1] }), el('i', { class: 'short' })]);
    })));
  }

  function drawTopic(t) {
    var out = $('out'); out.textContent = '';
    var idx = G.topics.indexOf(t), ph = phaseOf(t.phase), pr = progress(t, state.done);
    out.appendChild(el('div', { class: 'g-head' }, [
      el('p', { class: 'g-crumb', text: 'Phase ' + (G.phases.indexOf(ph) + 1) + ' · ' + ph.name }),
      el('h2', { class: 'g-title', text: t.title }),
      el('p', { class: 'g-blurb', text: t.blurb }),
      el('div', { class: 'g-actions' }, [
        pr.total ? el('button', { type: 'button', class: 'g-btn g-primary', id: 'openchk', text: 'Checklist', on: { click: function () { pop($('steps')); } } }) : null,
        pr.total ? el('span', { class: 'g-count', id: 'count', text: pr.done + ' of ' + pr.total + ' steps checked' }) : null,
        el('button', { type: 'button', class: 'g-btn', id: 'openref', text: 'References (' + t.refs.length + ')', on: { click: function () { pop($('sources')); } } }),
        t.id === 'glossary' && root.GuideGlossary ? el('a', { class: 'g-btn', href: '#terms', text: 'Picture glossary: ' + root.GuideGlossary.terms.length + ' terms that move' }) : null,
        root.GuideEssence && root.GuideEssence.forTopic(t.id) ? el('a', { class: 'g-btn', id: 'openessence', href: '#essence/' + root.GuideEssence.forTopic(t.id).id, text: '▶ See the idea built from scratch' }) : null,
        lessonFor(t) ? el('a', { class: 'g-btn', id: 'openlesson', href: '#lesson/' + t.id, text: '▶ Watch the lesson (' + lessonFor(t).minutes + ' min)' }) : null,
        progFor(t.id) ? el('a', { class: 'g-btn', href: '#models/' + progFor(t.id).id, text: progFor(t.id).name + ' checklist and warnings' }) : null,
        el('button', { type: 'button', class: 'g-btn', text: 'Print this topic', on: { click: function () { window.print(); } } })
      ])
    ]));

    out.appendChild(card('In plain words', null, [el('p', { class: 'g-plain', text: t.plain })]));

    var GF = root.GuideFigures;
    if (watcher) watcher.disconnect();
    watcher = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (seen) {
      seen.forEach(function (e) { if (e.isIntersecting) { watcher.unobserve(e.target); e.target.gPlay(); } });
    }, { threshold: 0.35 }) : null;
    var fig = GF && GF.svg(t.id);
    if (fig) out.appendChild(drawFigure(fig, true));

    if (t.steps) {
      var ol = el('ol', { class: 'g-steps' });
      t.steps.forEach(function (s, i) {
        var key = stepKey(t, i), id = 'st-' + i;
        var box = el('input', { type: 'checkbox', id: id, checked: !!state.done[key], on: { change: function () {
          if (box.checked) state.done[key] = 1; else delete state.done[key];
          save(); li.classList.toggle('done', box.checked);
          var p2 = progress(t, state.done);
          $('count').textContent = p2.done + ' of ' + p2.total + ' steps checked';
          drawPath(t); drawNav(t);
        } } });
        var li = el('li', { class: state.done[key] ? 'done' : null }, [box, el('label', { for: id }, [el('b', { text: s[0] }), el('span', { text: s[1] })])]);
        ol.appendChild(li);
      });
      var stepCard = card('Do this, in order', 'check each one off as you finish it', [ol], 'g-popsrc');
      stepCard.setAttribute('data-pop', 'Checklist: ' + t.title);
      out.appendChild(stepCard);
    }

    if (t.clicks) {
      out.appendChild(card('In the software: ' + t.clicks.program, 'screen by screen', [
        el('ol', { class: 'g-clicks' }, t.clicks.items.map(function (s) { return el('li', null, [el('b', { text: s[0] }), el('span', { text: s[1] })]); })),
        t.clicks.note ? el('p', { class: 'flag', text: t.clicks.note }) : null
      ], 'g-soft'));
    }

    (t.examples || []).forEach(function (ex, n) {
      var exfig = GF && ex.fig && GF.svg(ex.fig);
      var exCard = card('Worked example' + (t.examples.length > 1 ? ' ' + (n + 1) : ''), ex.title, [
        exfig ? drawFigure(exfig, false) : null,
        el('dl', { class: 'g-given' }, ex.given.reduce(function (a, g) { a.push(el('dt', { text: g[0] })); a.push(el('dd', { text: g[1] })); return a; }, [])),
        el('ol', { class: 'g-work' }, ex.steps.map(function (s) { return el('li', null, [el('b', { text: s[0] }), el('span', { class: 'g-math', text: s[1] })]); })),
        el('p', { class: 'g-answer', text: ex.answer }),
        ex.live ? liveBox(ex) : null,
        el('p', { class: 'flag', text: 'The inputs are made up for teaching. Use your own project values. Method: ' + ex.from })
      ], 'g-ex');
      exCard.id = 'ex-' + ex.key; exCard.setAttribute('data-sec', t.examples.length > 1 ? 'Example ' + (n + 1) : 'Worked example');
      out.appendChild(exCard);
    });

    if (t.library) {
      var groups = t.library.map(function (g, n) {
        var about = topicById(g.topic);
        return el('details', { class: 'g-lib', open: n === 0 }, [
          el('summary', null, [el('b', { text: g.group }), el('small', { text: g.items.length + ' comments' })]),
          el('ul', { class: 'g-libl' }, g.items.map(function (it) {
            return el('li', null, [el('p', { class: 'g-cmt', text: it[0] }), el('p', { class: 'g-fix' }, [el('i', { text: 'Fix  ' }), it[1]])]);
          })),
          about ? el('p', { class: 'g-libmore' }, ['The rules behind these are in ', el('a', { href: '#' + about.id, text: about.title }), '.']) : null
        ]);
      });
      var total = t.library.reduce(function (a, g) { return a + g.items.length; }, 0);
      var openAll = el('button', { type: 'button', class: 'g-btn', id: 'openall', text: 'Open all', on: { click: function () {
        var shut = groups.some(function (d) { return !d.open; });
        groups.forEach(function (d) { d.open = shut; });
        openAll.textContent = shut ? 'Close all' : 'Open all';
      } } });
      out.appendChild(card('The comments, by deliverable', total + ' comments with the fix for each', [openAll].concat(groups).concat([
        el('p', { class: 'flag', text: 'Collected from common practice, not quoted from TxDOT. Districts differ, so ask for the district\'s own checklist.' })
      ]), 'g-libcard'));
    }

    ((GF && GF.extra[t.id]) || []).forEach(function (id) {
      var x = GF.svg(id);
      if (x) out.appendChild(drawFigure(x, false));
    });

    if (t.criteria) {
      var tb = el('tbody');
      t.criteria.forEach(function (c) {
        var chip = srcChip(c[2], c[3]);
        var why = root.GuideWhy && root.GuideWhy.get(t.id, c[0]), note = null, ask = null;
        if (why) {
          note = el('p', { class: 'g-why', hidden: true }, [el('b', { text: 'Why this rule exists. ' }), why, el('small', { text: ' The guide\'s plain reasoning, not manual text.' })]);
          ask = el('button', { type: 'button', class: 'g-whybtn', 'aria-expanded': 'false', text: 'Why?' });
          (function (note, ask) { ask.addEventListener('click', function () { note.hidden = !note.hidden; ask.setAttribute('aria-expanded', note.hidden ? 'false' : 'true'); ask.textContent = note.hidden ? 'Why?' : 'Hide why'; }); })(note, ask);
        }
        tb.appendChild(el('tr', null, [el('th', { scope: 'row', text: c[0] }), el('td', null, [c[1], ask ? ' ' : null, ask, note]), el('td', { class: 'g-srccell' }, [chip])]));
      });
      out.appendChild(card('Numbers and rules to meet', 'click a source tag to open the manual page', [
        el('table', { class: 'g-rules' }, [el('thead', null, [el('tr', null, [el('th', { text: 'What' }), el('th', { text: 'The rule' }), el('th', { text: 'Source' })])]), tb]),
        t.criteria.some(function (c) { return c[2] === 'Practice'; }) ? el('p', { class: 'flag', text: 'Rows tagged Practice are common practice, not TxDOT numbers. Confirm them with the district before using them.' }) : null
      ]));
    }

    if (t.glossary) {
      var dl = el('dl', { class: 'g-gloss' });
      t.glossary.forEach(function (g) { dl.appendChild(el('dt', { text: g[0] })); dl.appendChild(el('dd', { text: g[1] })); });
      out.appendChild(card('Terms', null, [dl]));
    }

    if (t.watch) {
      out.appendChild(card('Watch out for', 'the usual review comments', [el('ul', { class: 'g-watch' }, t.watch.map(function (w) { return el('li', { text: w }); }))]));
    }

    if (t.template) {
      var txt = t.template.text.join('\n');
      var copy = el('button', { type: 'button', class: 'g-btn', id: 'copytpl', text: 'Copy', on: { click: function () {
        var done = function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy'; }, 1800); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { copy.textContent = 'Select the text and copy it'; });
        else copy.textContent = 'Select the text and copy it';
      } } });
      out.appendChild(card('Copy-ready outline', t.template.title, [el('pre', { class: 'g-tpl', id: 'tpl', tabindex: '0', text: txt }), copy], 'g-tplcard'));
    }

    if (t.tools) {
      out.appendChild(card('Quick tools in this suite', null, [el('div', { class: 'g-tools' }, t.tools.map(function (k) {
        var x = G.tools[k];
        return el('a', { class: 'g-tool', href: x.href }, [el('b', { text: x.name }), el('span', { text: x.does })]);
      }))]));
    }

    var refCard = card('Where this comes from', 'opens in a new tab', [el('ul', { class: 'g-refs' }, t.refs.map(function (k) { return el('li', null, [refLink(k)]); }))], 'cite g-popsrc');
    refCard.setAttribute('data-pop', 'References: ' + t.title);
    out.appendChild(refCard);

    /* shortcuts to the parts of this page */
    var secs = [], kidsNow = out.children, firstExtra = true, ci, node, label, h3;
    var names = { 'In plain words': 'Summary', 'Do this, in order': 'Steps', 'Numbers and rules to meet': 'Rules', 'Watch out for': 'Watch out', 'Quick tools in this suite': 'Tools', 'Where this comes from': 'Sources', 'Copy-ready outline': 'Outline', 'The comments, by deliverable': 'Comments', 'Terms': 'Terms' };
    var fixedId = { Steps: 'steps', Rules: 'rules', Outline: 'outline', Comments: 'library', Software: 'software', Sources: 'sources' };
    for (ci = 0; ci < kidsNow.length; ci++) {
      node = kidsNow[ci]; label = node.getAttribute('data-sec');
      if (!label && node.tagName === 'FIGURE') { if (node.id === 'figure') label = 'Drawing'; else if (firstExtra) { label = 'More drawings'; firstExtra = false; node.id = 'more-drawings'; } }
      if (!label && node.classList.contains('card')) {
        h3 = node.querySelector('h3');
        var raw = h3 && h3.firstChild ? h3.firstChild.textContent : '';
        label = names[raw] || (raw.indexOf('In the software') === 0 ? 'Software' : null);
      }
      if (!label || label === 'Summary') continue;
      if (!node.id) node.id = fixedId[label] || 'sec-' + ci;
      secs.push([label, node]);
    }
    if (secs.length > 2) {
      out.insertBefore(el('nav', { class: 'g-toc', 'aria-label': 'On this page' }, [el('span', { text: 'On this page' })].concat(secs.map(function (x) {
        return el('button', { type: 'button', text: x[0], on: { click: function () { if (x[1].classList.contains('g-popsrc')) pop(x[1]); else x[1].scrollIntoView({ behavior: 'smooth', block: 'start' }); } } });
      }))), out.children[1]);
    }

    var prev = G.topics[idx - 1], next = G.topics[idx + 1];
    out.appendChild(el('div', { class: 'g-next' }, [
      prev ? el('a', { href: '#' + prev.id, class: 'g-prev' }, [el('small', { text: 'Back' }), el('b', { text: prev.title })]) : el('span'),
      el('div', { class: 'g-see' }, [el('small', { text: 'Related' })].concat((t.see || []).map(function (id) { var o = topicById(id); return el('a', { href: '#' + id, text: o.title }); }))),
      next ? el('a', { href: '#' + next.id, class: 'g-fwd' }, [el('small', { text: 'Next' }), el('b', { text: next.title })]) : el('span')
    ]));
  }

  /* ---------- search results ---------- */
  function mark(text, words) {
    var low = text.toLowerCase(), cuts = [], i;
    words.forEach(function (w) { var at = 0; while ((i = low.indexOf(w, at)) >= 0) { cuts.push([i, i + w.length]); at = i + w.length; } });
    cuts.sort(function (a, b) { return a[0] - b[0]; });
    var span = el('span'), pos = 0;
    cuts.forEach(function (c) {
      if (c[0] < pos) return;
      span.appendChild(document.createTextNode(text.slice(pos, c[0])));
      span.appendChild(el('mark', { text: text.slice(c[0], c[1]) }));
      pos = c[1];
    });
    span.appendChild(document.createTextNode(text.slice(pos)));
    return span;
  }
  function drawSearch(q) {
    var out = $('out'); out.textContent = '';
    var res = search(q), words = q.toLowerCase().split(/\s+/).filter(Boolean);
    out.appendChild(el('div', { class: 'g-head' }, [
      el('p', { class: 'g-crumb', text: 'Search' }),
      el('h2', { class: 'g-title', text: res.length ? res.length + (res.length === 1 ? ' topic mentions “' : ' topics mention “') + q + '”' : 'Nothing mentions “' + q + '”' }),
      res.length ? null : el('p', { class: 'g-blurb', text: 'Try a shorter word, or pick a topic from the list on the left.' })
    ]));
    res.forEach(function (r) {
      out.appendChild(el('a', { class: 'card g-hit', href: '#' + r.topic.id, on: { click: function () { $('q').value = ''; } } }, [
        el('h3', null, [mark(r.topic.title, words), el('small', { text: '  ' + phaseOf(r.topic.phase).name })]),
        el('ul', null, r.hits.map(function (h) { return el('li', null, [el('i', { text: h.where + ': ' }), mark(h.text, words)]); }))
      ]));
    });
  }

  /* ---------- phone: a bar at the bottom of the screen, and the topic list as a sheet ---------- */
  var dock = null, dPrev, dNext, dMenu;
  function menu(open) {
    document.documentElement.classList.toggle('g-menu', open);
    if (dMenu) { dMenu.setAttribute('aria-expanded', open ? 'true' : 'false'); dMenu.lastChild.textContent = open ? 'Close' : 'Topics'; }
    if (open) { var on = $('nav').querySelector('a.on'); $('side').scrollTop = on ? Math.max(0, on.offsetTop - 140) : 0; }
  }
  function drawDock(t) {
    if (!dock) {
      dMenu = el('button', { type: 'button', class: 'g-dk g-dkmenu', 'aria-controls': 'side', 'aria-expanded': 'false', on: { click: function () { menu(!document.documentElement.classList.contains('g-menu')); } } }, [el('i', { text: '☰', 'aria-hidden': 'true' }), el('span', { text: 'Topics' })]);
      dPrev = el('a', { class: 'g-dk' }, [el('i', { text: '‹', 'aria-hidden': 'true' }), el('span', { text: 'Back' })]);
      dNext = el('a', { class: 'g-dk' }, [el('span', { text: 'Next' }), el('i', { text: '›', 'aria-hidden': 'true' })]);
      dock = el('nav', { class: 'g-dock', id: 'dock', 'aria-label': 'Move through the guide' }, [
        dPrev, dMenu,
        el('button', { type: 'button', class: 'g-dk', id: 'dfind', on: { click: function () { menu(false); document.documentElement.classList.add('g-find'); window.scrollTo(0, 0); $('q').focus(); } } }, [el('i', { text: '⌕', 'aria-hidden': 'true' }), el('span', { text: 'Search' })]),
        dNext
      ]);
      document.body.appendChild(dock);
      $('nav').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a')) menu(false); });
    }
    var idx = t ? G.topics.indexOf(t) : -1;
    var prev = t ? G.topics[idx - 1] : null, next = t ? G.topics[idx + 1] : G.topics[0];
    if (view !== 'topic' && view !== 'home') next = null;
    [[dPrev, prev || (t ? { id: 'home', title: 'Guide home' } : null)], [dNext, next]].forEach(function (x) {
      if (x[1]) { x[0].setAttribute('href', '#' + x[1].id); x[0].setAttribute('aria-label', (x[0] === dPrev ? 'Back: ' : 'Next: ') + x[1].title); x[0].classList.remove('off'); x[0].removeAttribute('aria-disabled'); }
      else { x[0].removeAttribute('href'); x[0].classList.add('off'); x[0].setAttribute('aria-disabled', 'true'); }
    });
  }

  /* ---------- routing ---------- */
  var view = 'topic';
  function show() {
    var parts = decodeURIComponent(location.hash.replace(/^#/, '')).split('/'), id = parts[0], sec = parts[1];
    var q = $('q').value.trim(), t = topicById(id);
    view = t ? 'topic' : id === 'record' ? 'record' : id === 'case' ? 'cases' : id === 'cheat' ? 'cheat' : id === 'review' ? 'review' : id === 'models' ? 'models' : id === 'lesson' ? 'lesson' : id === 'essence' ? 'essence' : id === 'terms' ? 'glossary' : 'home';
    if (lessonStop) lessonStop();
    if (popClose) popClose();
    if (t) { state.last = t.id; save(); }
    document.documentElement.setAttribute('data-gview', q ? 'search' : view);
    drawPath(t); drawNav(t);
    if (q) drawSearch(q);
    else if (view === 'record') drawRecord();
    else if (view === 'cases') drawCases(sec);
    else if (view === 'cheat') drawCheat();
    else if (view === 'review') drawReview();
    else if (view === 'models') drawModels(sec);
    else if (view === 'lesson') drawLessons(sec);
    else if (view === 'essence') drawEssence(sec);
    else if (view === 'glossary') drawGlossary(sec);
    else if (view === 'home') drawHome();
    else drawTopic(t);
    document.title = (t ? t.title : ({ record: 'Project record', cases: 'Case studies', cheat: 'Cheat sheets', review: 'Plan review helper', models: 'Model checklists and warnings', lesson: 'Lessons', essence: 'Essence of hydraulics', glossary: 'Picture glossary' })[view] || 'Home') + ' – Drainage Design Guide';
    drawDock(t);
    var target = sec && !q && view === 'topic' ? document.getElementById(sec) : null;
    if (target && target.classList.contains('g-popsrc')) { pop(target); return false; }
    if (target) target.scrollIntoView({ block: 'start' });
    return !!target;
  }
  window.addEventListener('hashchange', function () { if (openFull) openFull(false); menu(false); $('q').value = ''; if (!show() && view !== 'glossary') window.scrollTo(0, 0); });
  $('q').addEventListener('input', show);
  $('q').addEventListener('blur', function () { if (!$('q').value.trim()) document.documentElement.classList.remove('g-find'); });
  $('proj').value = state.project;
  $('proj').addEventListener('input', function () { state.project = $('proj').value; save(); if (view === 'record') { var h = document.querySelector('.g-title'); if (h) h.textContent = state.project || 'Unnamed project'; } });
  $('reset').addEventListener('click', function () {
    var o = overall(state.done);
    if (!o.done) return;
    if ($('reset').getAttribute('data-sure') !== '1') {
      $('reset').setAttribute('data-sure', '1'); $('reset').textContent = 'Click again to clear ' + o.done + ' check marks';
      setTimeout(function () { $('reset').removeAttribute('data-sure'); $('reset').textContent = 'Clear all check marks'; }, 4000);
      return;
    }
    state.done = {}; save(); $('reset').removeAttribute('data-sure'); $('reset').textContent = 'Clear all check marks'; show();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); $('q').focus(); }
    if (e.key === 'Escape') { if (popClose) popClose(); menu(false); if (openFull) openFull(false); }
    if (e.key === 'Escape' && document.activeElement === $('q')) { $('q').value = ''; show(); }
  });
  window.addEventListener('beforeprint', function () { if (popClose) popClose(); var d = document.querySelectorAll('details.g-lib'); for (var i = 0; i < d.length; i++) d[i].open = true; });
  $('reviewed').textContent = G.reviewed;
  show();
})(typeof window !== 'undefined' ? window : globalThis);
