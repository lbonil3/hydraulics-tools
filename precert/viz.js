/* TxDOT Precertification helper: chalk drawings (display only, nothing here changes a check).
   - ring(): how much of something is done, as an arc.
   - timeline(): projects as bars on a time axis; for a category, their overlaps are merged
     ("counted once") and the merged pieces slide together into one bar measured against the
     minimum years. layout() is the pure geometry, tested in test-viz.js. */
(function (root) {
  'use strict';
  var YR = 365.25 * 864e5, NS = 'http://www.w3.org/2000/svg';

  function todayISO() { return new Date().toISOString().slice(0, 10); }
  /* merge [start, end] intervals (ms); same rule as PCM.years: touching or overlapping spans join */
  function merge(iv) {
    var out = [], cur = null;
    iv.slice().sort(function (a, b) { return a[0] - b[0]; }).forEach(function (a) {
      if (!cur || a[0] > cur[1]) { if (cur) out.push(cur); cur = a.slice(); } else cur[1] = Math.max(cur[1], a[1]);
    });
    if (cur) out.push(cur);
    return out;
  }
  /* rows: [{ name, begin, end, light?, id? }] (ISO dates; blank end = still going)
     opts: { width, required (years or null), merge (bool), today (ISO, for tests) } */
  function layout(rows, opts) {
    opts = opts || {};
    var W = opts.width || 760, x0 = 8, x1 = W - 8, today = opts.today || todayISO();
    var lanes = (rows || []).map(function (r) {
      var a = Date.parse(r.begin), b = Date.parse(r.end || today);
      return { name: r.name || 'Untitled project', id: r.id, light: r.light || '', a: a, b: b, open: !r.end };
    }).filter(function (l) { return isFinite(l.a) && isFinite(l.b) && l.b > l.a; }).sort(function (p, q) { return p.a - q.a; });
    if (!lanes.length) return null;
    var lo = new Date(Math.min.apply(null, lanes.map(function (l) { return l.a; }))), hi = new Date(Math.max.apply(null, lanes.map(function (l) { return l.b; })));
    var y0 = lo.getUTCFullYear(), y1 = hi.getUTCFullYear() + 1, t0 = Date.UTC(y0, 0, 1);
    var span = (Date.UTC(y1, 0, 1) - t0) / YR, req = opts.required || 0;
    var dom = Math.max(span, opts.merge && req ? req + 0.6 : 0, 1), px = (x1 - x0) / dom;
    var X = function (t) { return x0 + (t - t0) / YR * px; };
    var step = dom > 30 ? 5 : dom > 14 ? 2 : 1, ticks = [];
    for (var y = y0; y <= y0 + Math.ceil(dom); y += step) { var tx = X(Date.UTC(y, 0, 1)); if (tx <= x1 + 0.5) ticks.push({ year: y, x: tx }); }
    var LH = 34, top = 4, g = { W: W, x0: x0, x1: x1, px: px, ticks: ticks, lanes: [], merged: [], packed: [], required: req, total: 0 };
    lanes.forEach(function (l, i) { g.lanes.push({ name: l.name, id: l.id, light: l.light, open: l.open, x: X(l.a), w: Math.max(2, X(l.b) - X(l.a)), y: top + i * LH + 16, ly: top + i * LH + 11, i: i }); });
    var yAxis = top + lanes.length * LH + 6;
    g.axisY = yAxis;
    if (opts.merge) {
      var m = merge(lanes.map(function (l) { return [l.a, l.b]; })), uY = yAxis + 44, tY = uY + 42, run = x0;
      m.forEach(function (s) { g.merged.push({ x: X(s[0]), w: X(s[1]) - X(s[0]), y: uY }); });
      m.forEach(function (s, i) { var w = (s[1] - s[0]) / YR * px, u = g.merged[i]; g.packed.push({ x: run, w: w, y: tY, dx: u.x - run, dy: u.y - tY }); run += w; g.total += s[1] - s[0]; });
      g.total = Math.round(g.total / YR * 10) / 10;
      g.unionY = uY; g.totalY = tY; g.reqX = req ? x0 + req * px : null; g.packEnd = run;
      g.H = tY + 40;
    } else g.H = yAxis + 26;
    return g;
  }

  /* ---------- DOM ---------- */
  function s(tag, attrs) {
    var el = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k === 'text') el.textContent = v; else if (k === 'style') String(v).split(';').forEach(function (d) { var i = d.indexOf(':'); if (i > 0) el.style.setProperty(d.slice(0, i).trim(), d.slice(i + 1).trim()); }); else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v); else el.setAttribute(k, v);
    });
    [].slice.call(arguments, 2).forEach(function (c) { if (c) (Array.isArray(c) ? c : [c]).forEach(function (k) { if (k) el.append(k); }); });
    return el;
  }
  function r1(n) { return Math.round(n * 10) / 10; }
  function short(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; }

  /* done of total as an arc; cls part/none picks the color */
  function ring(done, total, big, small, label) {
    var R = 44, L = 2 * Math.PI * R, f = total ? Math.max(0, Math.min(1, done / total)) : 0;
    var cls = 'pc-ring' + (f >= 1 ? '' : f > 0 ? ' part' : ' none');
    return s('svg', { class: cls, viewBox: '0 0 112 112', role: 'img', 'aria-label': label || (done + ' of ' + total) },
      s('circle', { class: 'trk', cx: 56, cy: 56, r: R }),
      s('circle', { class: 'arc', cx: 56, cy: 56, r: R, transform: 'rotate(-90 56 56)', 'stroke-dasharray': r1(L), 'stroke-dashoffset': r1(L * (1 - f)), style: '--len:' + r1(L) + (f === 0 ? ';opacity:0' : '') }),
      s('text', { class: 'big', x: 56, y: small ? 58 : 65, 'text-anchor': 'middle', text: big == null ? done + '/' + total : big }),
      small ? s('text', { class: 'sm', x: 56, y: 76, 'text-anchor': 'middle', text: small }) : null);
  }

  /* opts: { merge, required, found, onPick(id), label } */
  function timeline(rows, opts) {
    opts = opts || {};
    var g = layout(rows, { width: opts.width || 760, required: opts.required, merge: opts.merge });
    if (!g) return null;
    var kids = [];
    g.ticks.forEach(function (t) { kids.push(s('line', { class: 'tick', x1: r1(t.x), x2: r1(t.x), y1: 0, y2: g.axisY })); kids.push(s('text', { class: 'yr', x: r1(t.x), y: g.axisY + 16, 'text-anchor': 'middle', text: String(t.year) })); });
    kids.push(s('line', { class: 'axis', x1: g.x0, x2: g.x1, y1: g.axisY, y2: g.axisY }));
    g.lanes.forEach(function (l) {
      var name = short(l.name, 64), est = name.length * 6.4, right = l.x + est > g.x1;
      var lab = s('text', { class: 'lab', x: r1(right ? Math.min(g.x1, l.x + l.w) : l.x), y: l.ly, 'text-anchor': right ? 'end' : 'start', style: '--i:' + l.i, text: name + (l.open ? ' (ongoing)' : '') });
      var bar = s('rect', { class: 'lane' + (l.light ? ' ' + l.light : ''), x: r1(l.x), y: l.y, width: r1(l.w), height: 11, rx: 5.5, style: '--i:' + l.i });
      if (opts.onPick && l.id) kids.push(s('g', { class: 'hit', tabindex: '0', role: 'button', 'aria-label': 'Open ' + l.name, onclick: function () { opts.onPick(l.id); }, onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opts.onPick(l.id); } } }, s('title', { text: 'Open ' + l.name }), bar, lab));
      else kids.push(bar, lab);
    });
    if (opts.merge) {
      kids.push(s('text', { class: 'cap uni', x: g.x0, y: g.unionY - 6, text: 'the same time spans, overlaps counted once', style: 'fill:var(--muted)' }));
      g.merged.forEach(function (m) { kids.push(s('rect', { class: 'uni', x: r1(m.x), y: g.unionY, width: r1(Math.max(2, m.w)), height: 6, rx: 3 })); });
      kids.push(s('text', { class: 'cap late', x: g.x0, y: g.totalY - 7, text: 'laid end to end' }));
      g.packed.forEach(function (p) { kids.push(s('rect', { class: 'tot', x: r1(p.x), y: g.totalY, width: r1(Math.max(2, p.w)), height: 12, rx: 3, style: '--dx:' + r1(p.dx) + 'px;--dy:' + r1(p.dy) + 'px' })); });
      var found = opts.found != null ? opts.found : g.total;
      var nearL = g.packEnd < g.x0 + 190; kids.push(s('text', { class: 'totlab late', x: r1(nearL ? g.packEnd + 8 : g.packEnd), y: nearL ? g.totalY + 11 : g.totalY - 6, 'text-anchor': nearL ? 'start' : 'end', text: found + ' yr found' }));
      if (g.reqX != null) {
        var short_ = found < g.required;
        kids.push(s('line', { class: 'need late' + (short_ ? ' short' : ''), x1: r1(g.reqX), x2: r1(g.reqX), y1: g.totalY - 6, y2: g.totalY + 18 }));
        kids.push(s('text', { class: 'needlab late' + (short_ ? ' short' : ''), x: r1(g.reqX), y: g.totalY + 32, 'text-anchor': g.reqX > g.x1 - 40 ? 'end' : 'middle', text: 'needs ' + g.required + ' yr' }));
      }
    }
    return s('svg', { class: 'pc-tl', width: g.W, height: r1(g.H), viewBox: '0 0 ' + g.W + ' ' + r1(g.H), role: 'img', 'aria-label': opts.label || 'Project timeline' }, kids);
  }

  /* count numbers up when a step opens */
  function glide(scope) {
    var reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    [].forEach.call((scope || document).querySelectorAll('[data-glide]'), function (el) {
      var to = Number(el.getAttribute('data-glide')), dec = (String(to).split('.')[1] || '').length, t0 = null, D = 900;
      if (reduce || !isFinite(to)) return;
      var step = function (t) { if (t0 == null) t0 = t; var k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3); el.firstChild.nodeValue = (to * e).toFixed(dec); if (k < 1) root.requestAnimationFrame(step); };
      if (el.firstChild) { el.firstChild.nodeValue = (0).toFixed(dec); root.requestAnimationFrame(step); }
    });
  }

  var api = { merge: merge, layout: layout, ring: ring, timeline: timeline, glide: glide };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PCV = api;
})(this);
