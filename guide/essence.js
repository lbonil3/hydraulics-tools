/* Essence of hydraulics: six short chapters that build one idea each from nothing.
   Every chapter is one drawing made from numbers (render(p) returns the SVG for a set of numbers p).
   A beat says one sentence and moves some of those numbers; the player in app.js slides the numbers
   from the old values to the new ones, so the drawing, the equation and the read-outs all move together.
   Colors mean the same thing in every chapter (see LEGEND). All inputs are made up for teaching.
   The formulas are the same ones GuideDeep.calc uses; guide/test.js recomputes them independently. */
(function (root) {
  'use strict';
  var Deep = root.GuideDeep || (typeof require === 'function' ? require('./deep.js') : null);
  var G0 = 32.2;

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

  /* ---------- the numbers behind each chapter (same formulas as GuideDeep.calc) ---------- */
  var FACTS = {
    rain: function (p) { return { Q: p.C * p.i * p.A }; },
    ditch: function (p) { var r = Deep.calc.ditches({ Q: p.Q, b: p.b, z: p.z, S: p.S, n: p.n }); return { d: r.d, V: r.V, tau: r.tau, A: (p.b + p.z * r.d) * r.d }; },
    gutter: function (p) {
      var a = Deep.calc.inlets({ Q: p.Q, n: p.n, Sx: p.Sx, S: p.S }), b = Deep.calc.ongrade({ Q: p.Q, L: p.L, S: p.S, Sx: p.Sx, n: p.n });
      return { T: a.T, d: a.d, din: a.din, LT: b.LT, Qi: b.Qi, Qb: b.Qb, pct: b.pct };
    },
    pipe: function (p) {
      var r = Deep.calc['storm-drain']({ Q: p.Q, D: p.D, n: p.n, S: 0.001, L: p.L }), h = [p.TW + r.hf, p.TW + 2 * r.hf, p.TW + 3 * r.hf];
      var rims = [6.3, 6.6, 6.9], gap = h.map(function (v, i) { return rims[i] - v; });
      return { Sf: r.Sf, hf: r.hf, hgl: h, rims: rims, gap: gap, least: Math.min.apply(null, gap), flood: Math.min.apply(null, gap) < 0 };
    },
    culvert: function (p) { var A = p.D * p.D, v = p.Q / (0.5 * A), h = v * v / (2 * G0); return { A: A, h: h, HW: p.D / 2 + h, V: p.Q / A, over: p.D / 2 + h > p.road }; },
    pond: function (p) { var r = Deep.calc.detention({ Qi: p.Qi, Qo: p.Qo, ti: p.ti, depth: 4 }); return { Vs: r.Vs, af: r.af }; }
  };

  var CH = [];

  /* ===== 1. One raindrop to a peak flow ===== */
  CH.push({
    id: 'rain', n: 1, topic: 'rational', title: 'From one raindrop to a peak flow',
    blurb: 'Why the biggest flow at an outlet is just rain rate times area, trimmed by what soaks in.',
    init: { g: 0, d: 0, da: 0, tcl: 0, rain: 0, wet: 0, ha: 0, hyd: 0, pk: 0, soak: 0, e: 0, C: 1, i: 4, A: 10 },
    facts: FACTS.rain,
    read: function (p) { var f = FACTS.rain(p); return p.e < 2.5 ? [] : [['Runoff share C', fx(p.C, 2), 'g'], ['Rain rate i', fx(p.i, 1) + ' in/hr', 'y'], ['Area A', fx(p.A, 0) + ' acres', 'e'], ['Peak flow Q', fx(f.Q, 1) + ' cfs', 'b']]; },
    handles: { peak: { at: function (p) { return [750, 350 - p.C * p.i * p.A * 5]; }, set: function (p, x, y) { p.C = Math.round(Math.max(0.2, Math.min(0.95, (350 - y) / 5 / (p.i * p.A))) * 100) / 100; } } },
    beats: [
      { say: 'Start with one raindrop on a bare hillside. Where does it go?', to: { g: 1, da: 1, d: 0.3 }, ms: 1800 },
      { say: 'Downhill, to the low point. Call that the outlet. From the far corner the trip takes a while. That travel time has a name: the time of concentration.', to: { d: 1, tcl: 1 }, ms: 2600 },
      { say: 'Now let it rain everywhere, at a steady rate. At first only the ground beside the outlet has had time to deliver.', to: { da: 0, tcl: 0, rain: 1, wet: 0.25, ha: 1, hyd: 0.25 }, ms: 2200 },
      { say: 'Keep raining. More and more of the hillside is feeding the outlet, so the flow there keeps climbing.', to: { wet: 1, hyd: 1 }, ms: 3200 },
      { say: 'Once the farthest drop arrives, the whole hillside is contributing. The flow stops climbing. That is the peak.', to: { hyd: 1.6, pk: 1, tcl: 0 }, ms: 2000 },
      { say: 'So the peak is nothing more than how hard it rains times how much ground it rains on.', to: { e: 1 } },
      { say: 'Give them letters. Rain rate is i. Area is A. The peak flow is Q.', to: { e: 2 } },
      { say: 'But not every drop runs off. Some soaks in. Only a share of the rain, call it C, reaches the outlet.', to: { soak: 1, e: 3, C: 0.35 }, ms: 2200 },
      { say: 'Put numbers on it. Ten acres of grass, four inches an hour, and about a third runs off. Fourteen cubic feet per second.', to: { e: 4 } },
      { ask: 'What if this field becomes a parking lot?', say: 'Almost nothing soaks in. C jumps from 0.35 to 0.9 and the same storm sends 36 cubic feet per second. Same rain, same ground, more than double the flow.', to: { C: 0.9 }, ms: 2600 },
      { say: 'Your turn. Drag the yellow dot on the peak up and down. You are changing C, the share that runs off.', explore: 'peak', to: { C: 0.35 } },
      { say: 'That is the rational method: Q equals C times i times A. In real work the rain rate comes from the county rainfall curve, read at the time of concentration.', to: { C: 0.35 } }
    ],
    claims: [[8, function (p, f) { return Math.abs(f.Q - 14) < 0.01; }], [9, function (p, f) { return Math.abs(f.Q - 36) < 0.01 && f.Q / 14 > 2; }]],
    render: function (p) {
      var s = '', t = p._t || 0, Q = p.C * p.i * p.A, x0 = 70, y0 = 150, x1 = 500, y1 = 330, k, x, yg;
      function on(u) { return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u]; }
      s += P('M70 150 L500 330 L560 330 L560 380 L70 380 Z', 'fill e', p.g);
      s += P('M40 140 L70 150 L500 330 L560 330', 'e thick', p.g, p.g);
      s += T(530, 362, 'outlet', 'sm e', p.g);
      for (k = 0; k < 7; k++) {
        x = 112 + k * 60; yg = y0 + (x - x0) / (x1 - x0) * (y1 - y0);
        s += flow(M([[x + 14, 50], [x, yg - 14]]), 'y', p.rain * 0.9, t, 60);
        s += arrow(x - 6, yg + 6, x - 6, yg + 6 + 30 * (1 - p.C), 'r', p.soak * cl((1 - p.C) * 4));
      }
      s += T(290, 40, 'rain, i', 'y', p.rain);
      if (p.wet > 0.004) {
        var a = on(1 - p.wet), b = on(1);
        s += P(M([[a[0], a[1] - 6], [b[0], b[1] - 6]]), 'b thick', p.rain);
        s += flow(M([[a[0], a[1] - 15], [b[0], b[1] - 15]]), 'b', p.rain, t, 50);
      }
      if (p.da > 0.004) {
        var c = p.d < 0.3 ? [110, 40 + (on(0.093)[1] - 50) * (p.d / 0.3)] : on(0.093 + (1 - 0.093) * (p.d - 0.3) / 0.7);
        if (p.d >= 0.3) s += P(M([[110, on(0.093)[1] - 10], [c[0], c[1] - 10]]), 'b thin', p.da);
        s += dot(c[0], c[1] - 10, 7, 'b', p.da);
      }
      s += P('M70 118 L500 298', 'm dash', p.tcl) + T(300, 172, 'travel time from the far corner', 'sm m', p.tcl, 'start');
      /* flow against time at the outlet */
      var hx = 610, hy = 350, qp = Q * 5, hh = Math.min(p.hyd, 1);
      s += P('M610 116 L610 350 L880 350', 'm', p.ha) + T(600, 104, 'flow at the outlet', 'sm m', p.ha, 'start') + T(872, 344, 'time', 'sm m', p.ha * (1 - p.pk * 0) , 'end');
      if (p.hyd > 0.004) s += P(M([[hx, hy], [hx + 140 * hh, hy - qp * hh]].concat(p.hyd > 1 ? [[hx + 140 * p.hyd, hy - qp]] : [])), 'b thick', p.ha);
      s += P(M([[hx + 140, hy], [hx + 140, hy - qp]]), 'm dash', p.pk) + T(hx + 140, 378, 'everything has arrived', 'sm m', p.pk);
      s += dot(hx + 140, hy - qp, 6, 'b', p.pk) + T(hx + 140, hy - qp - (p._h ? 34 : 18), p.e >= 3.5 ? 'peak, ' + fx(Q, 0) + ' cfs' : 'peak', 'b', p.pk);
      s += eq(p.e, [
        { Q: [215, 'peak flow', 'b'], eq: [320, '=', 'k'], i: [415, 'rain rate', 'y'], x2: [508, '×', 'k'], A: [570, 'area', 'e'] },
        { Q: [370, 'Q', 'b'], eq: [412, '=', 'k'], i: [450, 'i', 'y'], x2: [480, '·', 'k'], A: [512, 'A', 'e'] },
        { Q: [350, 'Q', 'b'], eq: [392, '=', 'k'], C: [432, 'C', 'g'], x1: [460, '·', 'k'], i: [484, 'i', 'y'], x2: [508, '·', 'k'], A: [536, 'A', 'e'] },
        { Q: [240, 'Q', 'b'], eq: [282, '=', 'k'], C: [338, fx(p.C, 2), 'g'], x1: [392, '×', 'k'], i: [436, fx(p.i, 1), 'y'], x2: [480, '×', 'k'], A: [518, fx(p.A, 0), 'e'], res: [628, '= ' + fx(Q, 0) + ' cfs', 'b'] }
      ], 455);
      return s + grab(this.handles.peak.at(p), t, p._h === 'peak');
    }
  });

  /* ===== 2. Why steeper is faster ===== */
  CH.push({
    id: 'ditch', n: 2, topic: 'ditches', title: 'Why steeper is faster',
    blurb: 'A ditch is a tug of war between gravity and friction. Manning\'s equation is the score.',
    init: { g: 0, wa: 0, grav: 0, fric: 0, fl: 0.45, sp: 0.4, nd: 0, xs: 0, wp: 0, e: 0, tau: 0, Q: 40, b: 4, z: 4, S: 0.005, n: 0.035 },
    facts: FACTS.ditch,
    read: function (p) { var f = FACTS.ditch(p); return p.nd < 0.5 ? [] : [['Slope S', fx(p.S * 100, 1) + ' %', 'y'], ['Roughness n', fx(p.n, 3), 'r'], ['Depth', fx(f.d, 2) + ' ft', 'y'], ['Speed V', fx(f.V, 1) + ' ft/s', 'g']].concat(p.tau > 0.5 ? [['Pull on the lining', fx(f.tau, 2) + ' lb/sq ft', 'r']] : []); },
    handles: { tilt: { at: function (p) { return [500, 220 + p.S * 6000]; }, set: function (p, x, y) { p.S = Math.round(Math.max(0.002, Math.min(0.03, (y - 220) / 6000)) * 2000) / 2000; } } },
    beats: [
      { say: 'Water in a ditch is in a tug of war. On one side, gravity, pulling it down the slope.', to: { g: 1, wa: 1, grav: 1 }, ms: 1800 },
      { say: 'On the other side, the bed and banks, dragging on every bit of water that touches them. That is friction.', to: { fric: 1 } },
      { say: 'The water speeds up until the drag grows to match the pull. From there on, the depth and the speed hold steady. That steady state is called normal depth.', to: { fl: 1, sp: 1, nd: 1 }, ms: 2400 },
      { say: 'Cut across the ditch. The flow is simply the area of water times how fast it moves.', to: { xs: 1, e: 1, grav: 0.35, fric: 0.35 } },
      { say: 'And the speed is the score of the tug of war. A steeper slope, S, pulls harder. A rougher lining, n, drags more. R is the water area divided by the wetted edge, so a compact section slips through easier.', to: { e: 2, wp: 1 }, ms: 2200 },
      { ask: 'What if the same ditch is twice as steep?', say: 'Gravity pulls harder. The water runs faster, so the same flow fits in less depth.', to: { S: 0.01, grav: 1, fric: 1 }, ms: 2600 },
      { ask: 'What if the grass grows tall and rough?', say: 'More drag. The water slows down, and it has to pile up deeper to carry the same flow.', to: { n: 0.06 }, ms: 2600 },
      { say: 'One more thing rides on depth and slope: the pull of the water on the lining itself. Too much and the grass is torn out. So a ditch is checked for that pull, not only for whether the water fits.', to: { tau: 1, n: 0.035 }, ms: 2000 },
      { say: 'Your turn. Drag the yellow dot at the low end of the ditch to tilt it. Watch the depth, the speed and the pull on the lining.', explore: 'tilt', to: {} },
      { say: 'That is Manning\'s equation. Every ditch, gutter and pipe flowing partly full in this guide is this same tug of war.', to: { S: 0.005, grav: 0.35, fric: 0.35 } }
    ],
    claims: [
      [5, function (p, f, prev) { return f.V > prev.V && f.d < prev.d; }],
      [6, function (p, f, prev) { return f.V < prev.V && f.d > prev.d; }]
    ],
    render: function (p) {
      var s = '', t = p._t || 0, f = FACTS.ditch(p), drop = 20 + p.S * 6000, xa = 70, ya = 200, xb = 500, yb = 200 + drop, w = f.d * 36;
      var len = Math.sqrt((xb - xa) * (xb - xa) + drop * drop), ux = (xb - xa) / len, uy = drop / len, k;
      s += P(M([[xa, ya], [xb, yb], [xb, yb + 46], [xa, ya + 46]]) + ' Z', 'fill e', p.g);
      s += P(M([[xa - 30, ya - drop * 30 / 430], [xb + 30, yb + drop * 30 / 430]]), 'e thick', p.g, p.g);
      s += P(M([[xa, ya], [xb, yb], [xb, yb - w], [xa, ya - w]]) + ' Z', 'fill b', p.wa);
      s += P(M([[xa, ya - w], [xb, yb - w]]), 'b', p.wa);
      for (k = 0; k < 2; k++) s += flow(M([[xa + 10, ya - w * (0.35 + 0.35 * k)], [xb - 10, yb - w * (0.35 + 0.35 * k)]]), 'b', p.wa, t, 14 * f.V * p.sp);
      /* gravity and friction, drawn along the slope from the middle of the reach */
      var mx = 285, my = ya + drop * 0.5 - w - 26, gl = 46 + p.S * 5200;
      s += arrow(mx, my, mx + ux * gl, my + uy * gl, 'y thick', p.grav) + T(mx + ux * gl + 12, my + uy * gl - 10, 'gravity', 'sm y', p.grav, 'start');
      var bx = 285, by = ya + drop * 0.5 + 20, fl = gl * p.fl;
      s += arrow(bx, by, bx - ux * fl, by - uy * fl, 'r thick', p.fric) + T(bx - ux * fl - 10, by - uy * fl + 26, 'friction', 'sm r', p.fric, 'end');
      s += T(xa + 6, ya - w - 34, 'steady: depth ' + fx(f.d, 1) + ' ft, speed ' + fx(f.V, 1) + ' ft/s', 'g', p.nd, 'start');
      s += T(120, Math.min(432, yb + 80), 'pull on the lining = 62.4 × depth × slope = ' + fx(f.tau, 2) + ' lb/sq ft', 'sm r', p.tau, 'start');
      /* cross-section, vertical scale stretched */
      var cx = 720, cy = 330, hx = 11, vy = 34, D = 3.2, hb = p.b / 2 * hx, tw = hb + p.z * D * hx, ww = hb + p.z * f.d * hx, wy = cy - f.d * vy;
      s += P(M([[cx - tw - 16, cy - D * vy], [cx - tw, cy - D * vy], [cx - hb, cy], [cx + hb, cy], [cx + tw, cy - D * vy], [cx + tw + 16, cy - D * vy]]), 'e thick', p.xs, p.xs);
      s += P(M([[cx - ww, wy], [cx - hb, cy], [cx + hb, cy], [cx + ww, wy]]) + ' Z', 'fill b', p.xs);
      s += P(M([[cx - ww, wy], [cx + ww, wy]]), 'b', p.xs);
      s += P(M([[cx - ww, wy], [cx - hb, cy], [cx + hb, cy], [cx + ww, wy]]), 'r thick', p.wp) + T(cx, cy + 30, 'wetted edge', 'sm r', p.wp);
      s += T(cx, (wy + cy) / 2 + 9, 'A', 'b', p.xs) + T(cx, 190, 'cut across the ditch', 'sm m', p.xs);
      s += eq(p.e, [
        { Q: [380, 'Q', 'b'], eq: [422, '=', 'k'], A: [462, 'A', 'b'], x1: [490, '·', 'k'], V: [520, 'V', 'g'] },
        { Q: [270, 'Q', 'b'], eq: [312, '=', 'k'], A: [350, 'A', 'b'], x1: [378, '·', 'k'], kn: [452, '1.49 / n', 'r'], x2: [528, '·', 'k'], R: [566, sup('R', '2/3'), 'e'], x3: [610, '·', 'k'], S: [648, sup('S', '1/2'), 'y'] }
      ], 468);
      return s + grab(this.handles.tilt.at(p), t, p._h === 'tilt');
    }
  });

  /* ===== 3. Where gutter water goes ===== */
  CH.push({
    id: 'gutter', n: 3, topic: 'inlets', title: 'Where gutter water goes',
    blurb: 'How a thin wedge of water spreads across a lane, and why a curb inlet rarely catches it all.',
    init: { g: 0, rain: 0, wa: 0, sp: 0, lim: 0, e: 0, ea: 1, pv: 0, cap: 0, Q: 0.05, Sx: 0.02, S: 0.01, n: 0.016, L: 10 },
    facts: FACTS.gutter,
    read: function (p) {
      var f = FACTS.gutter(p), a = p.sp < 0.5 ? [] : [['Gutter flow Q', fx(p.Q, 1) + ' cfs', 'b'], ['Spread T', fx(f.T, 1) + ' ft', 'y'], ['Depth at the curb', fx(f.din, 1) + ' in', 'y']];
      return p.cap < 0.5 ? a : a.concat([['Captured', fx(f.Qi, 1) + ' cfs', 'g'], ['Bypass', fx(f.Qb, 1) + ' cfs', 'r']]);
    },
    handles: { edge: { at: function (p) { var f = FACTS.gutter(p); return [110 + f.T * 40, 250 - f.d * 260]; }, set: function (p, x) {
      var Tt = Math.max(5.6, Math.min(15.7, (x - 110) / 40));
      p.Q = Math.round(0.56 / p.n * Math.pow(p.Sx, 5 / 3) * Math.sqrt(p.S) * Math.pow(Tt, 8 / 3) * 10) / 10;
    } } },
    beats: [
      { say: 'Rain lands on the pavement. The road is tipped a little toward the curb, so the water runs sideways.', to: { g: 1, rain: 1 }, ms: 1800 },
      { say: 'At the curb it turns and runs down the gutter, and it piles into a thin wedge. Deep at the curb, feathering out to nothing on the road.', to: { wa: 1, Q: 2, rain: 0.4 }, ms: 2400 },
      { say: 'How far that wedge reaches onto the road is called the spread. Drivers feel spread, not depth. So spread is what the design limits.', to: { sp: 1, lim: 1 } },
      { say: 'More flow or a rougher gutter makes the wedge wider. A road tipped harder sideways, or running steeper downhill, keeps it narrow.', to: { e: 1 } },
      { say: 'Written out, that is the gutter flow equation. The same four things, in the same places.', to: { e: 2 } },
      { ask: 'What if a bigger storm doubles the flow?', say: 'The wedge does not double, because it gets deeper as it gets wider. But here it still crosses the limit. This gutter needs relief sooner.', to: { Q: 4 }, ms: 2600 },
      { say: 'Relief is an inlet. Look down on the gutter from above. Water runs left to right along the curb, toward an opening.', to: { ea: 0, pv: 1, Q: 2 }, ms: 2200 },
      { say: 'On a slope the opening rarely gets it all. Fast water shoots past the end. What it misses is called bypass, and it becomes the next inlet\'s problem.', to: { cap: 1 } },
      { ask: 'What if the inlet is twice as long?', say: 'A 20 foot opening gives the water twice as long to turn in. Almost all of it is caught.', to: { L: 20 }, ms: 2400 },
      { say: 'Your turn. In the top drawing, drag the yellow dot at the edge of the water. More flow, more spread, more bypass.', explore: 'edge', to: { L: 10 } },
      { say: 'That is inlet design: place inlets so the spread stays inside its limit, and account for every bit of bypass at the next one down.', to: { Q: 2, L: 10 } }
    ],
    claims: [
      [2, function (p, f) { return f.T < 10; }],
      [5, function (p, f, prev) { return f.T > 10 && f.T < 2 * prev.T; }],
      [7, function (p, f) { return f.Qb > 0.5; }],
      [8, function (p, f) { return f.pct > 90; }]
    ],
    render: function (p) {
      var s = '', t = p._t || 0, f = FACTS.gutter(p), fx0 = 110, fy0 = 250, hx = 40, vy = 260, k;
      function py(x) { return fy0 - (x - fx0) / hx * p.Sx * vy; }
      s += P(M([[fx0, fy0], [760, py(760)], [760, 270], [fx0, 270]]) + ' Z', 'fill e', p.g);
      s += P(M([[40, 195], [fx0, 195], [fx0, fy0], [760, py(760)]]), 'e thick', p.g, p.g) + T(64, 184, 'curb', 'sm e', p.g) + T(690, py(690) + 34, 'pavement', 'sm e', p.g);
      s += flow(M([[750, py(750) - 9], [fx0 + f.T * hx + 12, py(fx0 + f.T * hx + 12) - 9]]), 'b', p.rain * 0.9, t, 40);
      for (k = 0; k < 6; k++) s += flow(M([[250 + k * 92, 70], [240 + k * 92, py(240 + k * 92) - 22]]), 'y', p.rain * 0.7, t, 60);
      var ex = fx0 + f.T * hx, wy = fy0 - f.d * vy;
      s += P(M([[fx0, fy0], [fx0, wy], [ex, wy]]) + ' Z', 'fill b', p.wa) + P(M([[fx0, wy], [ex, wy]]), 'b', p.wa);
      s += P(M([[fx0, wy - 26], [fx0, wy - 14]]) + M([[fx0, wy - 20], [ex, wy - 20]]) + M([[ex, wy - 26], [ex, wy - 14]]), 'y', p.sp) + T((fx0 + ex) / 2, wy - 32, 'spread, ' + fx(f.T, 1) + ' ft', 'y', p.sp);
      s += P(M([[fx0 + 10 * hx, 66], [fx0 + 10 * hx, 262]]), 'r dash', p.lim) + T(fx0 + 10 * hx + 10, 56, f.T > 10 ? 'over the limit' : 'limit (10 ft in this example)', 'sm r', p.lim, 'start');
      s += eq(p.e, [
        { T: [70, 'spread', 'y'], eq: [180, 'up with', 'k'], Q: [272, 'flow', 'b'], n: [386, 'roughness', 'r'], sh: [546, 'down with', 'k'], Sx: [714, 'cross slope', 'e'], S: [848, 'grade', 'e'] },
        { T: [216, 'T', 'y'], eq: [256, '=', 'k'], lp: [290, '[', 'k'], Q: [316, 'Q', 'b'], d1: [340, '·', 'k'], n: [362, 'n', 'r'], sl: [392, '/', 'k'], kk: [440, '0.56 ·', 'k'], Sx: [512, sup(sub('S', 'x'), '5/3'), 'e'], d2: [552, '·', 'k'], S: [588, sup('S', '1/2'), 'e'], rp: [640, sup(']', '3/8'), 'k'] }
      ], 400, p.ea);
      /* looking down on the gutter */
      if (p.pv > 0.004) {
        var W = f.T * 7, W2 = W * Math.pow(Math.max(0.001, f.Qb / p.Q), 3 / 8), ix = 430, il = p.L * 8, cy = 345;
        s += T(60, 326, 'from above', 'sm m', p.pv, 'start');
        s += P(M([[60, cy], [ix, cy], [ix, cy - 30], [ix + il, cy - 30], [ix + il, cy], [850, cy]]), 'e thick', p.pv, p.pv) + T(ix + il / 2, cy - 40, 'inlet, ' + fx(p.L, 0) + ' ft', 'sm e', p.pv);
        s += P(M([[60, cy], [ix, cy], [ix + il, cy], [850, cy], [850, cy + W2], [ix + il, cy + W2], [ix, cy + W], [60, cy + W]]) + ' Z', 'fill b', p.pv);
        s += flow(M([[70, cy + W * 0.5], [ix - 6, cy + W * 0.5]]), 'b', p.pv, t, 60);
        if (W2 > 4) s += flow(M([[ix + il + 6, cy + W2 * 0.5], [845, cy + W2 * 0.5]]), 'r', p.cap, t, 60);
        for (k = 0; k < 3; k++) s += arrow(ix + il * (0.1 + 0.28 * k), cy + 16, ix + il * (0.24 + 0.28 * k), cy - 16, 'g', p.cap);
        s += T(ix + il + 14, cy - 12, 'captured ' + fx(f.Qi, 1) + ' cfs', 'g', p.cap, 'start') + T(846, cy + W2 + 26, 'bypass ' + fx(f.Qb, 1) + ' cfs', 'r', p.cap, 'end');
      }
      return s + grab(this.handles.edge.at(p), t, p._h === 'edge');
    }
  });

  /* ===== 4. Pipes and the hydraulic grade line ===== */
  CH.push({
    id: 'pipe', n: 4, topic: 'storm-drain', title: 'The line water climbs to',
    blurb: 'What the hydraulic grade line is, why it is built from the outfall upstream, and how it floods a street.',
    init: { g: 0, fr: 0, tw: 0, hg: 0, rim: 0, e: 0, Q: 10, TW: 2.5, D: 2, n: 0.012, L: 300 },
    facts: FACTS.pipe,
    read: function (p) { var f = FACTS.pipe(p); return p.hg < 0.9 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Tailwater', fx(p.TW, 1) + ' ft', 'y'], ['Loss per 300 ft', fx(f.hf, 2) + ' ft', 'r'], f.flood ? ['Water out of the lid', 'by ' + fx(-f.least, 1) + ' ft', 'r'] : ['Closest to a rim', fx(f.least, 1) + ' ft below', 'g']]; },
    handles: { tw: { at: function (p) { return [866, 430 - p.TW * 36]; }, set: function (p, x, y) { p.TW = Math.round(Math.max(2, Math.min(5, (430 - y) / 36)) * 10) / 10; } } },
    beats: [
      { say: 'A storm drain is a row of pipes joining manholes, each one a little lower, ending at an outfall into a creek.', to: { g: 1 }, ms: 2400 },
      { say: 'In a big storm the pipes run full. Now the water is being pushed through, and the pipe wall takes a little of that push away every foot.', to: { fr: 1 } },
      { say: 'So where does the water stand? Start at the one place you know: the outfall. The creek level there is called the tailwater.', to: { tw: 1 } },
      { say: 'Now walk upstream. Each run of pipe costs some height. Mark the level at each manhole and join the marks. That line is the hydraulic grade line: how high water would stand in each manhole.', to: { hg: 1 }, ms: 3400 },
      { say: 'The height each run costs is its friction slope times its length.', to: { e: 1 } },
      { say: 'And the friction slope is the flow over the pipe\'s carrying ability, K, squared. Squared matters. Twice the flow costs four times the height.', to: { e: 2 } },
      { say: 'One rule matters most. The line has to stay below the street. If it climbs past a manhole rim, water comes out of the lid.', to: { rim: 1 } },
      { ask: 'What if the flow goes from 10 to 15 cubic feet per second?', say: 'Half again the flow, but more than double the loss in every run. The line tilts up and the upstream manhole is nearly at its rim.', to: { Q: 15 }, ms: 2800 },
      { ask: 'What if the creek is in flood at the same time?', say: 'The whole line lifts with the tailwater. Nothing about the pipes changed, and two manholes are now pushing water into the street.', to: { TW: 4.5 }, ms: 2800 },
      { say: 'Your turn. Drag the yellow dot at the creek up and down and watch the whole system answer.', explore: 'tw', to: {} },
      { say: 'That is why the guide has you start at the outfall and work upstream, and why the tailwater you assume matters so much. Real designs also add a small loss at every manhole, which this picture leaves out.', to: { Q: 10, TW: 2.5 } }
    ],
    claims: [
      [6, function (p, f) { return !f.flood && Math.abs(f.hf - 0.5) < 0.01; }],
      [7, function (p, f, prev) { return !f.flood && f.hf > 2 * prev.hf && f.gap[2] < 1.2 && f.gap[2] === f.least; }],
      [8, function (p, f) { return f.gap.filter(function (g) { return g < 0; }).length === 2; }]
    ],
    render: function (p) {
      var s = '', t = p._t || 0, f = FACTS.pipe(p), k;
      function Y(el) { return 430 - el * 36; }
      var X = [590, 370, 150], inv = [0.3, 0.6, 0.9], rim = f.rims, Dp = p.D * 36;
      s += P(M([[40, Y(7)], [150, Y(6.9)], [370, Y(6.6)], [590, Y(6.3)], [700, Y(6)], [778, Y(2.4)], [790, Y(0)], [880, Y(0)]]), 'e thick', p.g, p.g);
      /* pipes */
      var ends = [[780, 0]].concat(X.map(function (x, i) { return [x, inv[i]]; }));
      for (k = 0; k < 3; k++) {
        var xd = ends[k][0] + (k ? 18 : 0), xu = ends[k + 1][0] - 18, yd = Y(ends[k][1]), yu = Y(ends[k + 1][1]);
        s += P(M([[xu, yu], [xd, yd], [xd, yd - Dp], [xu, yu - Dp]]) + ' Z', 'fill b', p.g * 0.8);
        s += P(M([[xu, yu], [xd, yd]]) + M([[xu, yu - Dp], [xd, yd - Dp]]), 'e', p.g);
        s += flow(M([[xu + 4, yu - Dp / 2], [xd - 4, yd - Dp / 2]]), 'b', p.g, t, 5 * p.Q);
        s += flow(M([[xd - 6, yd - Dp + 7], [xu + 6, yu - Dp + 7]]), 'r', p.fr, t, 14);
      }
      s += T(260, Y(0.75) + 30, 'the wall drags on the water', 'sm r', p.fr);
      /* creek */
      s += P(M([[780, Y(0)], [880, Y(0)], [880, Y(p.TW)], [779, Y(p.TW)]]) + ' Z', 'fill b', p.g) + P(M([[779, Y(p.TW)], [880, Y(p.TW)]]), 'b', p.g);
      s += T(836, Y(0) + 28, 'creek', 'sm e', p.g) + T(826, Y(p.TW) + 28, 'tailwater', 'sm y', p.tw);
      /* manholes */
      for (k = 0; k < 3; k++) {
        var lv = Math.min(f.hgl[k], rim[k]), on = cl(p.hg * 3 - k);
        s += P(M([[X[k] - 18, Y(inv[k])], [X[k] + 18, Y(inv[k])], [X[k] + 18, Y(lv)], [X[k] - 18, Y(lv)]]) + ' Z', 'fill b', on);
        s += P(M([[X[k] - 18, Y(rim[k])], [X[k] - 18, Y(inv[k]) + 6], [X[k] + 18, Y(inv[k]) + 6], [X[k] + 18, Y(rim[k])]]), 'e thick', p.g, p.g);
        s += P(M([[X[k] - 34, Y(rim[k])], [X[k] + 34, Y(rim[k])]]), 'r dash', p.rim);
        if (f.gap[k] < 0) {
          s += arrow(X[k] - 8, Y(rim[k]) - 4, X[k] - 20, Y(rim[k]) - 34, 'r', on) + arrow(X[k] + 8, Y(rim[k]) - 4, X[k] + 20, Y(rim[k]) - 34, 'r', on);
          s += T(X[k], Y(Math.max(f.hgl[k], rim[k] + 1)) - 22, 'out of the lid', 'sm r', on);
        }
        s += dot(X[k], Y(f.hgl[k]), 5, 'y', on);
      }
      s += T(150, Y(6.9) - 14, 'rim', 'sm r', p.rim * (f.gap[2] < 0 ? 0 : 1));
      var hp = [[780, Y(p.TW)]].concat(X.map(function (x, i) { return [x, Y(f.hgl[i])]; }));
      s += P(M(hp), 'y thick', 1, p.hg) + dot(780, Y(p.TW), 5, 'y', p.tw);
      s += T(392, Y(f.hgl[1]) - 22 - (f.hgl[0] < f.hgl[1] ? 0 : 0), 'hydraulic grade line', 'y', cl(p.hg * 3 - 2) * (f.gap[1] < 0.9 ? 0 : 1), 'start');
      s += T(60, 60, 'side view, heights stretched', 'sm m', p.g, 'start');
      s += eq(p.e, [
        { h: [370, sub('h', 'f'), 'r'], eq: [412, '=', 'k'], Sf: [454, sub('S', 'f'), 'r'], x1: [486, '·', 'k'], L: [512, 'L', 'e'] },
        { h: [340, sub('h', 'f'), 'r'], eq: [382, '=', 'k'], lp: [414, '(', 'k'], Q: [436, 'Q', 'b'], sl: [460, '/', 'k'], K: [484, 'K', 'e'], rp: [512, sup(')', '2'), 'k'], x1: [540, '·', 'k'], L: [566, 'L', 'e'] }
      ], 482);
      return s + grab(this.handles.tw.at(p), t, p._h === 'tw');
    }
  });

  /* ===== 5. Culvert headwater ===== */
  CH.push({
    id: 'culvert', n: 5, topic: 'culverts', title: 'A hole through a dam',
    blurb: 'Why water backs up behind a culvert, what headwater is, and why the outlet end needs a look too.',
    init: { g: 0, wa: 0, hw: 0, hm: 0, lim: 0, jet: 0, e: 0, Q: 40, D: 5, road: 9 },
    facts: FACTS.culvert,
    read: function (p) { var f = FACTS.culvert(p); return p.hw < 0.5 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Box', fx(p.D, 0) + ' ft by ' + fx(p.D, 0) + ' ft', 'e'], ['Headwater', fx(f.HW, 1) + ' ft', 'y'], f.over ? ['Over the road', 'by ' + fx(f.HW - p.road, 1) + ' ft', 'r'] : ['Below the road', fx(p.road - f.HW, 1) + ' ft', 'g']].concat(p.jet > 0.5 ? [['Speed in the box', fx(f.V, 1) + ' ft/s', 'g']] : []); },
    handles: { pool: { at: function (p) { return [170, 420 - 30 * Math.min(FACTS.culvert(p).HW, 9.6)]; }, set: function (p, x, y) {
      var HW = Math.max(p.D / 2 + 0.4, Math.min(9.5, (420 - y) / 30));
      p.Q = Math.round(0.5 * p.D * p.D * Math.sqrt(2 * G0 * (HW - p.D / 2)));
    } } },
    beats: [
      { say: 'A road across a creek is a dam we built ourselves. The culvert is the hole we left in it.', to: { g: 1 }, ms: 2200 },
      { say: 'Send the creek at it. A small flow slips through without noticing.', to: { wa: 1 } },
      { say: 'A big flow cannot get through as fast as it arrives. So it backs up, deeper and deeper, until the pool pushes hard enough to force it through. That depth is the headwater.', to: { Q: 200, hw: 1 }, ms: 3000 },
      { say: 'Think of the opening as a hole in the side of a tank. What comes out is the size of the hole times the speed of the jet.', to: { e: 1, hm: 1 } },
      { say: 'The jet speed comes from h, the height of the pool above the middle of the opening. The 0.5 is the squeeze as water crowds through a square edge.', to: { e: 2 } },
      { say: 'Turn it around and it tells you how high the pool must rise for a given flow. Notice the flow is squared, just like in the pipe.', to: { e: 3 } },
      { say: 'The pool has to stay below whatever it could hurt. Here that is the road, nine feet up.', to: { lim: 1 } },
      { ask: 'What if the storm is half again as big?', say: 'Three hundred instead of two hundred. The pool would need to be over eleven feet deep. The road is at nine. Water goes over the top.', to: { Q: 300 }, ms: 3000 },
      { ask: 'What if the box is 6 feet instead of 5?', say: 'One foot taller and wider. The same three hundred now passes with the pool near seven feet, safely under the road.', to: { D: 6 }, ms: 2800 },
      { say: 'Now look at the other end. Everything that squeezed through comes out fast. That is why the outlet gets checked for erosion as well.', to: { jet: 1 } },
      { say: 'Your turn. Drag the yellow dot on the pool. You are asking: how much flow would it take to back water up this high?', explore: 'pool', to: {} },
      { say: 'This is the simplest picture, where the entrance is the bottleneck. Long, flat or drowned culverts can be held back from the outlet end instead. HY-8 checks both and uses whichever is higher.', to: { Q: 300, D: 6 } }
    ],
    claims: [
      [2, function (p, f) { return !f.over && Math.abs(f.HW - 6.5) < 0.1; }],
      [7, function (p, f) { return f.over && f.HW > 11; }],
      [8, function (p, f) { return !f.over && Math.abs(f.HW - 7.3) < 0.1; }]
    ],
    render: function (p) {
      var s = '', t = p._t || 0, f = FACTS.culvert(p), by = 420, sc = 30, hwv = Math.min(f.HW, p.road + 0.6), top = by - p.road * sc, Dp = p.D * sc, wy = by - hwv * sc, dn = 1 + p.Q / 250;
      function face(h) { return h <= p.D ? 300 : 300 + (h - p.D) / (p.road - p.D) * 90; }
      s += P(M([[40, by], [300, by], [300, Math.max(wy, by - Dp)], [face(hwv), wy], [40, wy]]) + ' Z', 'fill b', p.wa) + P(M([[40, wy], [face(hwv), wy]]), 'b', p.wa);
      s += P(M([[600, by], [870, by], [870, by - dn * sc], [600, by - dn * sc]]) + ' Z', 'fill b', p.wa) + P(M([[600, by - dn * sc], [870, by - dn * sc]]), 'b', p.wa);
      s += P('M300 ' + (by - Dp) + ' L390 ' + top + ' L510 ' + top + ' L600 ' + (by - Dp) + ' Z', 'fill e', p.g);
      s += P('M30 420 L880 420', 'e thick', p.g, p.g) + P('M300 420 L300 ' + (by - Dp) + ' L390 ' + top + ' L510 ' + top + ' L600 ' + (by - Dp) + ' L600 420', 'e thick', p.g, p.g) + T(450, top - 12, 'road', 'e', p.g);
      s += P(M([[300, by], [300, by - Math.min(Dp, hwv * sc)], [600, by - Math.min(Dp, Math.max(dn, p.D * 0.7) * sc)], [600, by]]) + ' Z', 'fill b', p.wa);
      s += P(M([[300, by - Dp], [600, by - Dp]]), 'e', p.g, p.g) + T(450, by - Dp / 2 + 6, 'culvert', 'sm k', p.g);
      s += flow(M([[60, by - 20], [840, by - 20]]), 'b', p.wa, t, 6 + p.Q / 4);
      s += flow(M([[60, by - 48], [596, by - 48]]), 'b', p.wa, t, 6 + p.Q / 4);
      s += P(M([[82, by], [82, wy]]) + M([[74, wy], [90, wy]]) + M([[74, by], [90, by]]), 'y', p.hw) + T(96, Math.min((by + wy) / 2 + 6, by - 66), 'headwater', 'y', p.hw, 'start');
      if (wy < by - Dp / 2 - 6) s += P(M([[236, by - Dp / 2], [300, by - Dp / 2]]), 'm dash', p.hm) + P(M([[248, by - Dp / 2], [248, wy]]), 'y dash', p.hm) + T(238, (by - Dp / 2 + wy) / 2 + 8, 'h', 'y', p.hm, 'end');
      s += P(M([[40, top], [384, top]]), 'r dash', p.lim) + T(46, top - 12, 'keep the pool below the road', 'sm r', p.lim * (f.over ? 0 : 1), 'start');
      if (f.over) {
        s += flow(M([[330, wy + 8], [512, top - 8], [606, by - Dp - 8], [606, by - dn * sc]]), 'r', p.wa, t, 70) + T(640, top + 40, 'over the road', 'r', p.wa, 'start');
      }
      s += arrow(600, by - 20, 600 + 12 * f.V, by - 20, 'g thick', p.jet) + T(640, by - dn * sc - 16, 'out fast: ' + fx(f.V, 1) + ' ft/s', 'g', p.jet, 'start');
      s += eq(p.e, [
        { Q: [300, 'flow', 'b'], eq: [356, '=', 'k'], A: [440, 'opening', 'e'], x1: [514, '×', 'k'], V: [596, 'jet speed', 'g'] },
        { Q: [316, 'Q', 'b'], eq: [356, '=', 'k'], k: [402, '0.5', 'k'], x0: [438, '·', 'k'], A: [462, 'A', 'e'], x1: [486, '·', 'k'], V: [546, '√(2g·<tspan class="y">h</tspan>)', 'g'] },
        { hw: [262, 'HW', 'y'], eq: [312, '=', 'k'], D2: [362, 'D/2', 'e'], pl: [408, '+', 'k'], lp: [436, '(', 'k'], Q: [458, 'Q', 'b'], sl: [482, '/', 'k'], k: [516, '0.5', 'k'], A: [552, 'A', 'e'], rp: [576, sup(')', '2'), 'k'], g2: [626, '/ 2g', 'k'] }
      ], 478);
      return s + grab(this.handles.pool.at(p), t, p._h === 'pool');
    }
  });

  /* ===== 6. Detention ===== */
  CH.push({
    id: 'pond', n: 6, topic: 'detention', title: 'Holding water back',
    blurb: 'Why paving makes peaks bigger, and how the size of a pond falls out of the gap between two curves.',
    init: { ax: 0, pre: 0, post: 0, lim: 0, out: 0, sto: 0, pond: 0, ou: 0, e: 0, Qi: 80, Qo: 50, ti: 3600 },
    facts: FACTS.pond,
    read: function (p) { var f = FACTS.pond(p); return p.sto < 0.5 ? [] : [['Peak in', fx(p.Qi, 0) + ' cfs', 'b'], ['Allowed out', fx(p.Qo, 0) + ' cfs', 'r'], ['Storage needed', th(f.Vs) + ' cu ft', 'y'], ['Same as', fx(f.af, 2) + ' acre-ft', 'y']]; },
    handles: { limit: { at: function (p) { return [540, 400 - p.Qo * 3]; }, set: function (p, x, y) { p.Qo = Math.round(Math.max(20, Math.min(70, (400 - y) / 3))); } } },
    beats: [
      { say: 'Here is the flow leaving a field during a storm. It rises slowly, peaks, and drains away.', to: { ax: 1, pre: 1 }, ms: 2600 },
      { say: 'Pave the field. The same storm now runs off sooner and peaks much higher.', to: { post: 1 }, ms: 2600 },
      { say: 'The creek downstream, and the neighbors on it, were only ever sized for the old peak. That old peak becomes the limit.', to: { lim: 1 } },
      { say: 'So we catch the runoff in a pond and let it out no faster than the limit.', to: { out: 1, pond: 1, pre: 0.25 }, ms: 2400 },
      { say: 'While more comes in than goes out, the pond fills. Everything between the two curves has to sit somewhere for a while. That area is the storage volume.', to: { sto: 1 }, ms: 2400 },
      { say: 'Storage equals the area between the curves.', to: { e: 1 } },
      { say: 'With straight line curves that area is a triangle. Half of the storm duration, times the gap between the peak in and the peak out.', to: { e: 2 } },
      { say: 'For this storm: half of 3,600 seconds times 30 cubic feet per second. That is 54,000 cubic feet.', to: { e: 3 } },
      { ask: 'What if the limit downstream is tighter?', say: 'Drop the allowed outflow from 50 to 30 and the gap opens up. The pond has to hold 90,000 cubic feet. A tighter limit always costs land.', to: { Qo: 30 }, ms: 2800 },
      { say: 'What enforces the limit is the outlet: an opening small enough that even a full pond can only push the allowed flow through it.', to: { ou: 1 } },
      { say: 'Your turn. Drag the yellow dot on the red limit line and watch the pond.', explore: 'limit', to: {} },
      { say: 'This triangle gives a first size for laying out the site. The final design sends the whole storm through the pond step by step to confirm it.', to: { Qo: 50 } }
    ],
    claims: [
      [7, function (p, f) { return Math.abs(f.Vs - 54000) < 1; }],
      [8, function (p, f) { return Math.abs(f.Vs - 90000) < 1; }]
    ],
    render: function (p) {
      var s = '', t = p._t || 0, f = FACTS.pond(p), ox = 90, oy = 400, mx = 5, qy = 3, tp = 20, ti = p.ti / 60;
      function pt(m, q) { return [ox + m * mx, oy - q * qy]; }
      var tx = tp + (ti - tp) * (1 - p.Qo / p.Qi);
      s += P('M90 120 L90 400 L560 400', 'm', p.ax) + T(80, 108, 'flow', 'sm m', p.ax, 'start') + T(560, 426, 'time', 'sm m', p.ax, 'end');
      s += P(M([pt(0, 0), pt(35, 50), pt(90, 0)]), 'm', p.pre, p.pre) + T(pt(62, 26)[0] + 14, pt(62, 26)[1], 'before', 'sm m', p.pre * 2 - 1, 'start');
      s += P(M([pt(0, 0), pt(tp, p.Qi), pt(tx, p.Qo)]) + ' Z', 'fill y', p.sto);
      s += P(M([pt(0, 0), pt(tp, p.Qi), pt(ti, 0)]), 'b thick', 1, p.post) + T(pt(tp, p.Qi)[0] + 12, pt(tp, p.Qi)[1] - 4, 'after paving', 'b', cl(p.post * 2 - 1), 'start');
      s += P(M([[ox, oy - p.Qo * qy], [540, oy - p.Qo * qy]]), 'r dash', p.lim) + T(470, oy - p.Qo * qy - 12, 'limit', 'r', p.lim, 'end');
      s += P(M([pt(0, 0), pt(tx, p.Qo), pt(90, 0)]), 'g thick', 1, p.out) + T(pt(58, 0)[0] + 12, pt(0, p.Qo * 32 / (90 - tx))[1] - 10, 'out of the pond', 'sm g', cl(p.out * 2 - 1), 'start');
      s += T(pt((tp + tx) / 3, 0)[0] + 6, pt(0, (p.Qi + p.Qo) / 3)[1] + 4, 'stored', 'sm y', p.sto);
      /* the pond */
      var hp = Math.min(148, f.Vs / 750), wl = 660 - hp * 40 / 150, wr = 820 + hp * 40 / 150;
      s += P(M([[660, 400], [820, 400], [wr, 400 - hp], [wl, 400 - hp]]) + ' Z', 'fill b', p.sto);
      s += P(M([[wl, 400 - hp], [wr, 400 - hp]]), 'y', p.sto);
      s += P('M600 250 L620 250 L660 400 L820 400 L860 250 L880 250', 'e thick', p.pond, p.pond) + T(740, 236, 'pond', 'e', p.pond);
      s += T(740, 400 - hp / 2 + 8, th(f.Vs) + ' cu ft', 'sm k', p.sto * (hp > 34 ? 1 : 0));
      s += P('M822 392 L886 392', 'e', p.ou) + flow('M826 386 L884 386', 'g', p.ou, t, 30) + T(856, 424, 'outlet', 'sm g', p.ou);
      s += eq(p.e, [
        { V: [236, 'storage', 'y'], eq: [316, '=', 'k'], ar: [510, 'area between the curves', 'k'] },
        { V: [312, sub('V', 's'), 'y'], eq: [356, '=', 'k'], h: [392, '½', 'k'], x1: [416, '·', 'k'], ti: [440, sub('t', 'i'), 'k'], x2: [464, '·', 'k'], lp: [484, '(', 'k'], Qi: [510, sub('Q', 'i'), 'b'], mi: [542, '−', 'k'], Qo: [576, sub('Q', 'o'), 'r'], rp: [602, ')', 'k'] },
        { V: [150, sub('V', 's'), 'y'], eq: [194, '=', 'k'], h: [230, '½', 'k'], x1: [258, '×', 'k'], ti: [326, th(p.ti) + ' s', 'k'], x2: [394, '×', 'k'], lp: [418, '(', 'k'], Qi: [446, fx(p.Qi, 0), 'b'], mi: [480, '−', 'k'], Qo: [514, fx(p.Qo, 0), 'r'], rp: [540, ')', 'k'], res: [668, '= ' + th(f.Vs) + ' cu ft', 'y'] }
      ], 472);
      return s + grab(this.handles.limit.at(p), t, p._h === 'limit');
    }
  });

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
  function forTopic(id) { for (var i = 0; i < CH.length; i++) if (CH[i].topic === id) return CH[i]; return null; }
  function minutes(ch) { var w = 0; ch.beats.forEach(function (b) { w += ((b.ask || '') + ' ' + b.say).split(/\s+/).length; }); return Math.max(1, Math.round(w / 150 + ch.beats.length * 2 / 60)); }

  var api = { chapters: CH, legend: LEGEND, stateAt: stateAt, mix: mix, ease: ease, kit: { P: P, T: T, M: M, arrow: arrow, flow: flow, dot: dot, cl: cl }, byId: byId, forTopic: forTopic, minutes: minutes, W: 900, H: 500 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GuideEssence = api;
})(typeof window !== 'undefined' ? window : globalThis);
