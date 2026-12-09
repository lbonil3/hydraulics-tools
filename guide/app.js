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

  var Logic = { stepKey: stepKey, topicById: topicById, progress: progress, overall: overall, search: search, KEY: KEY };
  root.GuideLogic = Logic;
  if (typeof module !== 'undefined' && module.exports) module.exports = Logic;
  if (typeof document === 'undefined') return;

  /* ---------- state ---------- */
  var state = { done: {}, project: '', last: '' };
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || '{}');
    if (raw && typeof raw === 'object') {
      if (raw.done && typeof raw.done === 'object') state.done = raw.done;
      if (typeof raw.project === 'string') state.project = raw.project;
      if (typeof raw.last === 'string') state.last = raw.last;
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
    TxDOT: 'Other TxDOT guidance', Federal: 'Federal publication', Practice: 'Common practice, not a TxDOT number. Confirm with the district.'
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
  }

  /* ---------- side list ---------- */
  function drawNav(current) {
    var box = $('nav'); box.textContent = '';
    G.phases.forEach(function (p, i) {
      box.appendChild(el('h2', { class: 'g-nav-h' }, [el('span', { text: String(i + 1) }), p.name]));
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
  function card(title, small, kids, cls) {
    return el('div', { class: 'card' + (cls ? ' ' + cls : '') }, [el('h3', null, [title, small ? el('small', { text: '  ' + small }) : null])].concat(kids));
  }
  /* The chalkboard drawing. The SVG text comes from guide/figures.js (our own file), never from the person. */
  var watcher = null;
  function drawFigure(fig, first) {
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
      tell();
    }
    function tell() {
      if (!story) return;
      said.textContent = at < 0 ? 'Walk through the drawing one idea at a time.' : story[at][1];
      count.textContent = at < 0 ? story.length + ' steps' : 'Step ' + (at + 1) + ' of ' + story.length;
      back.disabled = at < 1;
      fwd.textContent = at < 0 ? 'Walk me through it' : at === story.length - 1 ? 'Start over' : 'Next';
    }
    var again = el('button', { type: 'button', class: 'g-replay', text: 'Draw it again', on: { click: play } });
    var kids = [svg];
    if (story) {
      said = el('p', { class: 'g-said', id: 'said', 'aria-live': 'polite' });
      count = el('span', { class: 'g-stepn', id: 'stepn' });
      back = el('button', { type: 'button', class: 'g-replay', id: 'stepback', text: 'Back', on: { click: function () { if (at > 0) go(at - 1); } } });
      fwd = el('button', { type: 'button', class: 'g-replay g-go', id: 'stepnext', on: { click: function () { go(at < 0 || at === story.length - 1 ? 0 : at + 1); } } });
      kids.push(el('div', { class: 'g-story' }, [el('div', { class: 'g-storytxt' }, [count, said]), el('div', { class: 'g-storybtn' }, [back, fwd])]));
    }
    kids.push(el('figcaption', null, [el('span', { text: fig.caption }), again]));
    var box = el('figure', { class: 'card g-fig', id: first ? 'figure' : null }, kids);
    /* Draw when the board scrolls into view, so drawings lower on the page are not missed. */
    if (watcher) { box.gPlay = play; watcher.observe(box); } else play();
    return box;
  }
  function drawTopic(t) {
    var out = $('out'); out.textContent = '';
    var idx = G.topics.indexOf(t), ph = phaseOf(t.phase), pr = progress(t, state.done);
    out.appendChild(el('div', { class: 'g-head' }, [
      el('p', { class: 'g-crumb', text: 'Phase ' + (G.phases.indexOf(ph) + 1) + ' · ' + ph.name }),
      el('h2', { class: 'g-title', text: t.title }),
      el('p', { class: 'g-blurb', text: t.blurb }),
      el('div', { class: 'g-actions' }, [
        pr.total ? el('span', { class: 'g-count', id: 'count', text: pr.done + ' of ' + pr.total + ' steps checked' }) : null,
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
      out.appendChild(card('Do this, in order', 'check each one off as you finish it', [ol]));
    }

    if (t.clicks) {
      out.appendChild(card('In the software: ' + t.clicks.program, 'screen by screen', [
        el('ol', { class: 'g-clicks' }, t.clicks.items.map(function (s) { return el('li', null, [el('b', { text: s[0] }), el('span', { text: s[1] })]); })),
        t.clicks.note ? el('p', { class: 'flag', text: t.clicks.note }) : null
      ], 'g-soft'));
    }

    (t.examples || []).forEach(function (ex, n) {
      var exfig = GF && ex.fig && GF.svg(ex.fig);
      out.appendChild(card('Worked example' + (t.examples.length > 1 ? ' ' + (n + 1) : ''), ex.title, [
        exfig ? drawFigure(exfig, false) : null,
        el('dl', { class: 'g-given' }, ex.given.reduce(function (a, g) { a.push(el('dt', { text: g[0] })); a.push(el('dd', { text: g[1] })); return a; }, [])),
        el('ol', { class: 'g-work' }, ex.steps.map(function (s) { return el('li', null, [el('b', { text: s[0] }), el('span', { class: 'g-math', text: s[1] })]); })),
        el('p', { class: 'g-answer', text: ex.answer }),
        el('p', { class: 'flag', text: 'The inputs are made up for teaching. Use your own project values. Method: ' + ex.from })
      ], 'g-ex'));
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
        var src = c[2], ref = c[3] && G.refs[c[3]];
        var chip = ref
          ? el('a', { class: 'g-src g-src-' + src.toLowerCase(), href: ref.url, target: '_blank', rel: 'noopener noreferrer', title: ref.label + ' (opens the source)', text: src })
          : el('span', { class: 'g-src g-src-' + src.toLowerCase(), title: SRC_NOTE[src], text: src });
        tb.appendChild(el('tr', null, [el('th', { scope: 'row', text: c[0] }), el('td', { text: c[1] }), el('td', { class: 'g-srccell' }, [chip])]));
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

    out.appendChild(card('Where this comes from', 'opens in a new tab', [el('ul', { class: 'g-refs' }, t.refs.map(function (k) { return el('li', null, [refLink(k)]); }))], 'cite'));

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

  /* ---------- routing ---------- */
  function show() {
    var id = decodeURIComponent(location.hash.replace(/^#/, ''));
    var t = topicById(id) || topicById(state.last) || G.topics[0];
    state.last = t.id; save();
    drawPath(t); drawNav(t);
    var q = $('q').value.trim();
    if (q) drawSearch(q); else drawTopic(t);
    document.title = t.title + ' – Drainage Design Guide';
  }
  window.addEventListener('hashchange', function () { $('q').value = ''; show(); window.scrollTo(0, 0); });
  $('q').addEventListener('input', show);
  $('proj').value = state.project;
  $('proj').addEventListener('input', function () { state.project = $('proj').value; save(); });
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
    if (e.key === 'Escape' && document.activeElement === $('q')) { $('q').value = ''; show(); }
  });
  window.addEventListener('beforeprint', function () { var d = document.querySelectorAll('details.g-lib'); for (var i = 0; i < d.length; i++) d[i].open = true; });
  $('reviewed').textContent = G.reviewed;
  show();
})(typeof window !== 'undefined' ? window : globalThis);
