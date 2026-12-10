/* Essence of Hydraulics: the engine every chapter shares.
   A chapter is one drawing made from numbers (render(p) returns the SVG for a set of numbers p).
   A beat says one sentence and moves some of those numbers; the player in app.js slides the numbers
   from the old values to the new ones, so the drawing, the equation and the read-outs all move together.
   Colors mean the same thing in every chapter (see LEGEND). All inputs are made up for teaching.
   Chapters live in ch-*.js and call Essence.add(); catalog.js gives their order, course and guide topic.
   The guide's picture glossary (guide/glossary.js) also draws with this kit. */
(function (root) {
  'use strict';
  var CAT = root.EssenceCatalog || (typeof require === 'function' ? require('./catalog.js') : null);

  var LEGEND = [
    ['b', 'Water and flow'],
    ['y', 'What drives it: rain, depth, head'],
    ['e', 'Ground, pipes and structures'],
    ['r', 'Limits and losses'],
    ['g', 'Speed, and what gets through']
  ];

  /* ---------- small drawing helpers ---------- */
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function fx(v, d) { return Number(v).toFixed(d == null ? 1 : d); }
  function th(v) { return String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function op(a) { return a >= 0.999 ? '' : ' opacity="' + a.toFixed(3) + '"'; }
  function P(d, cls, a, draw, extra) {
    a = a == null ? 1 : cl(a);
    if (a <= 0.004 || (draw != null && draw <= 0.004)) return '';
    return '<path class="' + cls + '" d="' + d + '"' + op(a) + (draw != null && draw < 0.999 ? ' pathLength="1" stroke-dasharray="' + draw.toFixed(4) + ' 2"' : '') + (extra || '') + '/>';
  }
  function T(x, y, s, cls, a, anchor) {
    a = a == null ? 1 : cl(a);
    if (a <= 0.004) return '';
    return '<text x="' + r1(x) + '" y="' + r1(y) + '" class="' + (cls || 'k') + '"' + op(a) + ' text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';
  }
  function M(pts) { return pts.map(function (q, i) { return (i ? 'L' : 'M') + r1(q[0]) + ' ' + r1(q[1]); }).join(' '); }
  function arrow(x1, y1, x2, y2, cls, a) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy);
    if (len < 3) return '';
    var ux = dx / len, uy = dy / len, h = Math.min(11, len * 0.5);
    return P(M([[x1, y1], [x2, y2]]) + ' ' + M([[x2 - h * (ux + uy * 0.6), y2 - h * (uy - ux * 0.6)], [x2, y2], [x2 - h * (ux - uy * 0.6), y2 - h * (uy + ux * 0.6)]]), cls, a);
  }
  /* marching dashes: t is the clock in seconds, speed in pixels per second */
  function flow(d, cls, a, t, speed) { return P(d, cls + ' ef', a, null, ' stroke-dashoffset="' + (-((t * speed) % 18)).toFixed(1) + '"'); }
  function dot(x, y, r, cls, a) { a = a == null ? 1 : cl(a); return a <= 0.004 ? '' : '<circle class="fill solid ' + cls + '" cx="' + r1(x) + '" cy="' + r1(y) + '" r="' + r + '"' + op(a) + '/>'; }
  function grab(xy, t, on) {
    if (!on) return '';
    var pulse = 17 + 4 * Math.sin(t * 4);
    return '<circle class="y eh" cx="' + r1(xy[0]) + '" cy="' + r1(xy[1]) + '" r="' + pulse.toFixed(1) + '"/>' + dot(xy[0], xy[1], 9, 'y');
  }
  function sup(b, e) { return b + '<tspan dy="-10" font-size="62%">' + e + '</tspan><tspan dy="10" font-size="62%">​</tspan>'; }
  function sub(b, e) { return b + '<tspan dy="6" font-size="62%">' + e + '</tspan><tspan dy="-6" font-size="62%">​</tspan>'; }

  /* A morphing equation. stages[k] maps a term id to [x, text, color]. e = 1 shows stages[0], e = 2 shows
     stages[1], and anything between slides shared terms to their new place while the others fade. */
  function eq(e, stages, y, a) {
    a = a == null ? 1 : cl(a);
    if (e <= 0.004 || a <= 0.004) return '';
    var k = Math.min(stages.length, Math.max(1, Math.ceil(e))), f = e - (k - 1), s0 = stages[k - 2] || {}, s1 = stages[k - 1], out = '', id, x;
    if (k === 1) { for (id in s1) out += T(s1[id][0], y, s1[id][1], 'eq ' + s1[id][2], a * f); return out; }
    for (id in s0) {
      if (s1[id]) {
        x = s0[id][0] + (s1[id][0] - s0[id][0]) * f;
        if (s0[id][1] === s1[id][1]) out += T(x, y, s1[id][1], 'eq ' + s1[id][2], a);
        else out += T(x, y, s0[id][1], 'eq ' + s0[id][2], a * cl(1 - 2 * f)) + T(x, y, s1[id][1], 'eq ' + s1[id][2], a * cl(2 * f - 1));
      } else out += T(s0[id][0], y - 14 * f, s0[id][1], 'eq ' + s0[id][2], a * cl(1 - 1.6 * f));
    }
    for (id in s1) if (!s0[id]) out += T(s1[id][0], y + 14 * (1 - f), s1[id][1], 'eq ' + s1[id][2], a * cl(1.8 * f - 0.8));
    return out;
  }

  var CH = [];

  /* ---------- states ---------- */
  function copy(o) { var r = {}, k; for (k in o) r[k] = o[k]; return r; }
  /* every number as it stands at the end of beat i (i = -1 is the empty board) */
  function stateAt(ch, i) {
    var p = copy(ch.init), k, j;
    for (j = 0; j <= i && j < ch.beats.length; j++) for (k in ch.beats[j].to) p[k] = ch.beats[j].to[k];
    return p;
  }
  function mix(a, b, f) {
    var r = {}, k;
    for (k in b) r[k] = typeof b[k] === 'number' && typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * f : b[k];
    return r;
  }
  function ease(f) { return f <= 0 ? 0 : f >= 1 ? 1 : f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2; }
  function byId(id) { for (var i = 0; i < CH.length; i++) if (CH[i].id === id) return CH[i]; return null; }
  function forTopic(id) { return CH.filter(function (c) { return c.topic === id; }); }
  /* add a chapter: its title, course and topic come from catalog.js, its place in line too */
  function add(def) {
    var meta = null, i, k;
    for (i = 0; i < CAT.chapters.length; i++) if (CAT.chapters[i].id === def.id) meta = CAT.chapters[i];
    if (!meta) throw new Error('chapter ' + def.id + ' is not in catalog.js');
    if (byId(def.id)) return byId(def.id);
    for (k in meta) def[k] = meta[k];
    CH.push(def);
    CH.sort(function (a, b) { return order(a.id) - order(b.id); });
    CH.forEach(function (c, j) { c.n = j + 1; });
    return def;
  }
  function order(id) { for (var i = 0; i < CAT.chapters.length; i++) if (CAT.chapters[i].id === id) return i; return 1e9; }
  function course(id) { for (var i = 0; i < CAT.courses.length; i++) if (CAT.courses[i].id === id) return CAT.courses[i]; return null; }
  function minutes(ch) { var w = 0; ch.beats.forEach(function (b) { w += ((b.ask || '') + ' ' + b.say).split(/\s+/).length; }); return Math.max(1, Math.round(w / 150 + ch.beats.length * 2 / 60)); }

  var api = { chapters: CH, courses: CAT.courses, catalog: CAT.chapters, legend: LEGEND, stateAt: stateAt, mix: mix, ease: ease, add: add, course: course,
    kit: { P: P, T: T, M: M, arrow: arrow, flow: flow, dot: dot, cl: cl, r1: r1, fx: fx, th: th, grab: grab, sup: sup, sub: sub, eq: eq, G0: 32.2 },
    byId: byId, forTopic: forTopic, minutes: minutes, W: 900, H: 500 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Essence = api;
})(typeof window !== 'undefined' ? window : globalThis);
