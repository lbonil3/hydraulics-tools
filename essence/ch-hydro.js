/* Essence of Hydraulics, course: From rain to runoff. All inputs are made up for teaching. */
(function (root) {
  'use strict';
  var E = root.Essence || (typeof require === 'function' ? require('./essence.js') : null), K = E.kit;
  var Deep = root.GuideDeep || (typeof require === 'function' ? require('../guide/deep.js') : null);
  var P = K.P, T = K.T, M = K.M, arrow = K.arrow, flow = K.flow, dot = K.dot, grab = K.grab, sup = K.sup, sub = K.sub, eq = K.eq, cl = K.cl, r1 = K.r1, fx = K.fx, th = K.th, G0 = K.G0;

  (function () {
  /* the numbers behind the drawing (same formulas as GuideDeep.calc) */
  var FACTS = function (p) { return { Q: p.C * p.i * p.A }; };

  /* ===== One raindrop to a peak flow ===== */
  E.add({
    id: 'rain',
    init: { g: 0, d: 0, da: 0, tcl: 0, rain: 0, wet: 0, ha: 0, hyd: 0, pk: 0, soak: 0, e: 0, C: 1, i: 4, A: 10 },
    facts: function (p) { return FACTS(p); },
    read: function (p) { var f = FACTS(p); return p.e < 2.5 ? [] : [['Runoff share C', fx(p.C, 2), 'g'], ['Rain rate i', fx(p.i, 1) + ' in/hr', 'y'], ['Area A', fx(p.A, 0) + ' acres', 'e'], ['Peak flow Q', fx(f.Q, 1) + ' cfs', 'b']]; },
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
  })();

  /* ===== Short storms hit harder ===== */
  (function () {
    function F(p) { var i = p.k * p.b / Math.pow(p.t + p.d, p.ee); return { i: i, P: i * p.t / 60 }; }
    var X0 = 340, XS = 4.2, Y0 = 400, YS = 30;
    function at(t, i) { return [X0 + t * XS, Y0 - i * YS]; }
    E.add({
      id: 'idf',
      init: { g: 0, ax: 0, mk: 0, cur: 0, tc: 0, e: 0, t: 10, b: 72, d: 10, ee: 0.8, k: 1 },
      facts: F,
      read: function (p) { var f = F(p); return p.mk < 0.5 ? [] : [['Storm duration', fx(p.t, 0) + ' min', 'e'], ['Depth in the gauge', fx(f.P, 2) + ' in', 'b'], ['Rate i', fx(f.i, 2) + ' in/hr', 'y']]; },
      handles: { dur: { at: function (p) { return at(p.t, F(p).i); }, set: function (p, x) { p.t = Math.round(Math.max(5, Math.min(120, (x - X0) / XS))); } } },
      beats: [
        { say: 'Here is a rain gauge. Leave it out in a storm and it collects a depth of water. The length of time you count is called the duration.', to: { g: 1 }, ms: 1800 },
        { say: 'Take the worst ten minutes of a big storm. About 1.1 inches falls in those ten minutes. Kept up for an hour, that would be 6.6 inches an hour. That is the rate, or intensity.', to: { mk: 1, ax: 1 } },
        { say: 'Now take the worst hour of the same storm. More water falls in all, 2.4 inches, but over six times as long, so the rate drops to 2.4 inches an hour.', to: { t: 60 }, ms: 2600 },
        { say: 'Do that for every duration and you get the intensity curve. Short bursts are fierce. Long storms are gentler on average, even though they drop more water.', to: { cur: 1 }, ms: 2400 },
        { say: 'The rate is just the depth divided by the duration.', to: { e: 1 } },
        { say: 'The curve for each county and storm is written with three numbers, called e, b and d. The rate is b over the duration plus d, raised to the power e.', to: { e: 2 } },
        { say: 'Which duration do you read? The one at which every part of the area is delivering at once: the time of concentration. Here that is 18 minutes, and the rate is 5.0 inches an hour.', to: { tc: 1, t: 18 }, ms: 2200 },
        { ask: 'What if the time of concentration is shorter?', say: 'Say ten minutes instead of eighteen. The rate jumps to 6.6 inches an hour, about a third more flow from the same ground. Small, quick areas feel the fiercest bursts.', to: { t: 10 }, ms: 2400 },
        { ask: 'What if it is a rarer storm?', say: 'The whole curve lifts. Here a rarer storm rains half again as hard at every duration. Each storm frequency has its own curve, and the design criteria say which one to use.', to: { k: 1.5 }, ms: 2400 },
        { say: 'Your turn. Drag the yellow dot along the curve to change the duration. Watch the rate fall and the depth in the gauge grow.', explore: 'dur', to: { k: 1, t: 30 } },
        { say: 'So rainfall comes as a family of curves, one for each county and storm frequency, built from NOAA Atlas 14. Read the rate at your time of concentration, and never use less than ten minutes.', to: { t: 18 } }
      ],
      claims: [
        [1, function (p, f) { return Math.abs(f.P - 1.1) < 0.02 && Math.abs(f.i - 6.6) < 0.05; }],
        [2, function (p, f) { return Math.abs(f.P - 2.4) < 0.01 && Math.abs(f.i - 2.4) < 0.01; }],
        [6, function (p, f) { return Math.abs(f.i - 5.0) < 0.02; }],
        [7, function (p, f) { var b = F({ k: 1, b: 72, d: 10, ee: 0.8, t: 18 }).i; return Math.abs(f.i - 6.6) < 0.05 && Math.abs(f.i / b - 1.31) < 0.01; }],
        [8, function (p, f, prev) { return Math.abs(f.i / prev.i - 1.5) < 1e-9; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, pts = [];
        /* the gauge */
        var gx = 90, gw = 110, gb = 400, h = Math.min(270, f.P * 70);
        s += P(M([[gx, 120], [gx, gb], [gx + gw, gb], [gx + gw, 120]]), 'e thick', p.g, p.g) + T(gx + gw / 2, 106, 'rain gauge', 'sm m', p.g);
        for (k = 0; k < 4; k++) s += flow(M([[gx + 18 + k * 26, 20], [gx + 12 + k * 26, 80]]), 'y', p.g * 0.8, t, 40 + 30 * f.i);
        s += P(M([[gx + 3, gb - 2], [gx + gw - 3, gb - 2], [gx + gw - 3, gb - h], [gx + 3, gb - h]]) + ' Z', 'fill b', p.mk) + P(M([[gx + 3, gb - h], [gx + gw - 3, gb - h]]), 'b', p.mk);
        for (k = 1; k <= 3; k++) s += P(M([[gx + gw, gb - k * 70], [gx + gw + 10, gb - k * 70]]), 'm', p.g) + T(gx + gw + 16, gb - k * 70 + 7, k + ' in', 'sm m', p.g, 'start');
        s += T(gx + gw / 2, gb + 30, fx(f.P, 1) + ' in in ' + fx(p.t, 0) + ' min', 'sm b', p.mk);
        /* intensity against duration */
        s += P(M([[X0, 70], [X0, Y0], [X0 + 120 * XS + 10, Y0]]), 'm', p.ax) + T(X0 - 6, 58, 'rate, in/hr', 'sm m', p.ax, 'start') + T(X0 + 120 * XS, Y0 + 30, 'duration, min', 'sm m', p.ax, 'end');
        for (k = 30; k <= 90; k += 30) s += T(X0 + k * XS, Y0 + 30, String(k), 'sm m', p.ax);
        for (k = 2; k <= 10; k += 2) s += T(X0 - 10, Y0 - k * YS + 7, String(k), 'sm m', p.ax, 'end');
        for (k = 2; k <= 120; k += 2) { var ik = p.k * p.b / Math.pow(k + p.d, p.ee); if (ik <= 10.6) pts.push(at(k, ik)); }
        s += P(M(pts), 'y thick', 1, p.cur);
        var m = at(p.t, f.i);
        s += P(M([[m[0], Y0], [m[0], m[1]]]), 'm dash', p.mk) + P(M([[X0, m[1]], [m[0], m[1]]]), 'm dash', p.mk) + dot(m[0], m[1], 6, 'y', p.mk);
        s += T(m[0] + 14, m[1] - 14, fx(f.i, 1) + ' in/hr', 'y', p.mk, 'start');
        s += T(m[0] + 10, Y0 - 12, 'time of concentration', 'sm g', p.tc * (Math.abs(p.t - 18) < 0.5 ? 1 : 0), 'start');
        s += eq(p.e, [
          { i: [420, 'i', 'y'], eq: [460, '=', 'k'], P: [504, 'P', 'b'], sl: [534, '/', 'k'], t: [562, 't', 'e'] },
          { i: [390, 'i', 'y'], eq: [430, '=', 'k'], b: [470, 'b', 'k'], sl: [500, '/', 'k'], lp: [526, '(', 'k'], t: [546, 't', 'e'], pl: [574, '+', 'k'], d: [602, 'd', 'k'], rp: [626, sup(')', 'e'), 'k'] }
        ], 476);
        return s + grab(this.handles.dur.at(p), t, p._h === 'dur');
      }
    });
  })();

  /* ===== The longest trip ===== */
  (function () {
    function F(p) { var r = Deep.calc.tc({ Lo: p.Lo, N: p.N, So: p.So, Lc: p.Lc, Sc: p.Sc }); return { tov: r.tov, tch: r.tch, tc: r.tc }; }
    var A = [330, 200], B = [860, 330];
    function far(p) { return [A[0] - p.Lo * 0.6, A[1] - p.Lo * 0.6 * 0.3]; }
    E.add({
      id: 'tc',
      init: { g: 0, drop: 0, ov: 0, ch: 0, bar: 0, e: 0, Lo: 300, N: 0.4, So: 0.02, Lc: 2000, Sc: 0.01 },
      facts: F,
      read: function (p) { var f = F(p); return p.bar < 0.5 ? [] : [['Overland', fx(p.Lo, 0) + ' ft, N = ' + fx(p.N, 2), 'e'], ['Overland time', fx(f.tov, 1) + ' min', 'y'], ['Channel', fx(p.Lc, 0) + ' ft', 'e'], ['Channel time', fx(f.tch, 1) + ' min', 'b'], ['Time of concentration', fx(f.tc, 1) + ' min', 'g']]; },
      handles: { len: { at: function (p) { return far(p); }, set: function (p, x) { p.Lo = Math.round(Math.max(50, Math.min(400, (A[0] - x) / 0.6)) / 10) * 10; } } },
      beats: [
        { say: 'The time of concentration is the travel time from the farthest point of the area to the outlet. Follow one drop on that longest trip.', to: { g: 1, drop: 1 }, ms: 2000 },
        { say: 'First it crosses the ground as a thin sheet, slowed by every blade of grass. That leg is called overland, or sheet, flow.', to: { ov: 1 } },
        { say: 'Then it reaches a channel, joins the other water, and moves much faster.', to: { ch: 1 } },
        { say: 'Add the two legs and you have the time of concentration.', to: { bar: 1, e: 1 } },
        { say: 'Each leg has its own equation. The overland one, Kerby\'s, grows with the length and the roughness, N, and shrinks with the slope.', to: { e: 2 } },
        { say: 'The channel one, Kirpich\'s, depends on length and slope. Here: 19 minutes across 300 feet of grass, 16 minutes down 2,000 feet of channel. 35 minutes in all.', to: { e: 3 } },
        { ask: 'What if the grass is paved over?', say: 'The roughness N drops from 0.4 to 0.02. The overland leg shrinks from 19 minutes to about 5, and the whole trip from 35 minutes to 21.', to: { N: 0.02 }, ms: 2600 },
        { say: 'A shorter trip means reading the rainfall curve at a shorter duration, where the rate is higher. So paving raises the peak twice: more of the rain runs off, and it arrives faster.', to: {} },
        { say: 'Your turn. Drag the yellow dot at the top of the slope to change the overland length.', explore: 'len', to: { N: 0.4 } },
        { say: 'In real watersheds sheet flow soon gathers into rills and ditches, so the overland leg is kept short. The guide lists the equation for each kind of leg, and the rainfall rate is read at the total.', to: { Lo: 300 } }
      ],
      claims: [
        [5, function (p, f) { return Math.round(f.tov) === 19 && Math.round(f.tch) === 16 && Math.round(f.tc) === 35; }],
        [6, function (p, f) { return Math.round(f.tov) === 5 && Math.round(f.tc) === 21; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), q = far(p), k;
        s += P(M([[40, q[1] - 6], q, A, B, [880, B[1]], [880, 380], [40, 380]]) + ' Z', 'fill e', p.g) + P(M([[40, q[1] - 6], q, A, B, [880, B[1]]]), 'e thick', p.g, p.g);
        for (k = 0; k < 12; k++) { var u = (k + 0.5) / 12, gx = q[0] + (A[0] - q[0]) * u, gy = q[1] + (A[1] - q[1]) * u; s += P(M([[gx, gy], [gx - 3, gy - 9 - 10 * p.N]]) + M([[gx, gy], [gx + 4, gy - 8 - 10 * p.N]]), 'g', p.ov * (p.N > 0.1 ? 1 : 0.15)); }
        s += P(M([[q[0], q[1] - 3], [A[0], A[1] - 3]]), 'b', p.ov) + T((q[0] + A[0]) / 2 - 10, (q[1] + A[1]) / 2 + 40, 'overland', 'sm y', p.ov);
        s += P(M([[A[0], A[1] - 5], [B[0], B[1] - 5]]), 'b thick', p.ch) + flow(M([[A[0], A[1] - 14], [B[0], B[1] - 14]]), 'b', p.ch, t, 60) + T((A[0] + B[0]) / 2 + 20, (A[1] + B[1]) / 2 + 40, 'channel', 'sm b', p.ch);
        s += T(B[0] - 10, B[1] + 34, 'outlet', 'sm e', p.g, 'end');
        /* one drop: slow on the ground, fast in the channel */
        var per = 6, ph = (t % per) / per, fo = f.tov / f.tc, xy;
        if (ph < fo) { var a = ph / fo; xy = [q[0] + (A[0] - q[0]) * a, q[1] + (A[1] - q[1]) * a]; } else { var b = (ph - fo) / (1 - fo); xy = [A[0] + (B[0] - A[0]) * b, A[1] + (B[1] - A[1]) * b]; }
        s += dot(xy[0], xy[1] - 12, 7, 'b', p.drop);
        /* the trip as a bar of minutes */
        var bx = 120, by = 395, sc = 9, w1 = f.tov * sc, w2 = f.tch * sc;
        s += P(M([[bx, by], [bx + w1, by]]), 'y thick', p.bar) + P(M([[bx + w1, by], [bx + w1 + w2, by]]), 'b thick', p.bar);
        s += P(M([[bx, by - 8], [bx, by + 8]]) + M([[bx + w1, by - 8], [bx + w1, by + 8]]) + M([[bx + w1 + w2, by - 8], [bx + w1 + w2, by + 8]]), 'm', p.bar);
        s += T(bx + w1 / 2, by - 14, fx(f.tov, 0) + ' min', 'sm y', p.bar) + T(bx + w1 + w2 / 2, by - 14, fx(f.tch, 0) + ' min', 'sm b', p.bar) + T(bx + w1 + w2 + 14, by + 7, '= ' + fx(f.tc, 0) + ' min', 'g', p.bar, 'start');
        s += eq(p.e, [
          { tc: [330, sub('t', 'c'), 'g'], eq: [372, '=', 'k'], a: [440, sub('t', 'overland'), 'y'], pl: [516, '+', 'k'], b: [590, sub('t', 'channel'), 'b'] },
          { a: [262, sub('t', 'overland'), 'y'], eq: [352, '=', 'k'], k: [408, '0.828', 'k'], lp: [450, '(', 'k'], L: [470, 'L', 'e'], x: [490, '·', 'k'], N: [510, 'N', 'g'], rp: [540, sup(')', '0.467'), 'k'], sl: [586, '/', 'k'], S: [628, sup('S', '0.235'), 'e'] },
          { tc: [250, sub('t', 'c'), 'g'], eq: [292, '=', 'k'], a: [346, fx(f.tov, 1), 'y'], pl: [400, '+', 'k'], b: [452, fx(f.tch, 1), 'b'], res: [560, '= ' + fx(f.tc, 1) + ' min', 'g'] }
        ], 470);
        return s + grab(this.handles.len.at(p), t, p._h === 'len');
      }
    });
  })();

  /* ===== How much rain runs off ===== */
  (function () {
    function F(p) { var S = 1000 / p.CN - 10, Ia = 0.2 * S, Q = p.P > Ia ? Math.pow(p.P - Ia, 2) / (p.P + 0.8 * S) : 0; return { S: S, Ia: Ia, Q: Q, share: Q / p.P }; }
    var X0 = 470, XS = 46, Y0 = 400, YS = 38;
    function at(P, Q) { return [X0 + P * XS, Y0 - Q * YS]; }
    E.add({
      id: 'cn',
      init: { g: 0, ia: 0, ax: 0, cur: 0, mk: 0, e: 0, P: 5, CN: 75 },
      facts: F,
      read: function (p) { var f = F(p); return p.ia < 0.5 ? [] : [['Rain P', fx(p.P, 1) + ' in', 'y'], ['First bite', fx(f.Ia, 2) + ' in', 'r']].concat(p.mk > 0.5 ? [['Curve number', fx(p.CN, 0), 'e'], ['Runoff Q', fx(f.Q, 2) + ' in', 'b'], ['Share that runs off', fx(f.share * 100, 0) + ' %', 'b']] : []); },
      handles: { rain: { at: function (p) { return at(p.P, F(p).Q); }, set: function (p, x) { p.P = Math.round(Math.max(0.5, Math.min(8.5, (x - X0) / XS)) * 10) / 10; } } },
      beats: [
        { say: 'A storm drops five inches of rain on a field. How much of it runs off?', to: { g: 1 }, ms: 1600 },
        { say: 'At first, none. The plants, the dips in the ground and the dry topsoil take the first bite. That bite is called the initial abstraction.', to: { ia: 1 } },
        { say: 'After that, runoff starts, but the soil keeps soaking up part of each new inch, a little less as it gets wetter. Plot runoff against rain and the curve bends toward the line where all of it runs off, but never reaches it.', to: { ax: 1, cur: 1, mk: 1 }, ms: 3000 },
        { say: 'How thirsty the ground is gets a single number, the curve number. Low for deep sand under woods, and 98 for pavement.', to: {} },
        { say: 'From the curve number comes S, the most the ground could ever hold: a thousand over the curve number, minus ten. The first bite is a fifth of S.', to: { e: 1 } },
        { say: 'Runoff is the rain minus that bite, squared, over the rain plus 0.8 S. Five inches on a curve number of 75 gives 2.45 inches of runoff, about half.', to: { e: 2 } },
        { ask: 'What if the field is paved over?', say: 'Raise the curve number to 98. The first bite almost vanishes, and nearly all of it runs off: 4.76 of the 5 inches.', to: { CN: 98 }, ms: 2600 },
        { ask: 'What if it only rains one inch on the field?', say: 'Back to a curve number of 75. Almost nothing runs off, three hundredths of an inch. Small storms are mostly soaked up. Big ones overwhelm the ground.', to: { CN: 75, P: 1 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot along the curve to change the rain.', explore: 'rain', to: { P: 4 } },
        { say: 'This runoff depth is what a hydrograph method spreads out over time, which the next chapter shows. The curve number itself comes from the soil group and the land cover, read from the published tables.', to: { P: 5 } }
      ],
      claims: [
        [5, function (p, f) { return Math.abs(f.Q - 2.45) < 0.005 && Math.abs(f.share - 0.5) < 0.02; }],
        [6, function (p, f) { return Math.abs(f.Q - 4.76) < 0.005; }],
        [7, function (p, f) { return Math.abs(f.Q - 0.03) < 0.002; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, pts = [];
        /* the rain, split into what is soaked up and what runs off */
        var cx = 120, cw = 140, top = 400 - p.P * 38, iaY = 400 - f.Ia * 38, qY = 400 - (f.Ia + (p.P - f.Ia - f.Q)) * 38;
        s += T(cx + cw / 2, 62, 'the rain, ' + fx(p.P, 1) + ' in', 'sm y', p.g);
        for (k = 0; k < 4; k++) s += flow(M([[cx + 22 + k * 32, 76], [cx + 16 + k * 32, Math.max(84, top - 8)]]), 'y', p.g * 0.8, t, 70);
        s += P(M([[cx, 400], [cx + cw, 400], [cx + cw, top], [cx, top]]) + ' Z', 'fill y', p.g) + P(M([[cx, top], [cx + cw, top]]), 'y', p.g);
        s += P(M([[cx, 400], [cx + cw, 400], [cx + cw, iaY], [cx, iaY]]) + ' Z', 'fill r', p.ia) + T(cx - 10, (400 + iaY) / 2 + 7, 'first bite', 'sm r', p.ia * (400 - iaY > 18 ? 1 : 0), 'end');
        s += P(M([[cx, iaY], [cx + cw, iaY], [cx + cw, qY], [cx, qY]]) + ' Z', 'fill e', p.mk) + T(cx - 10, (iaY + qY) / 2 + 7, 'soaks in', 'sm e', p.mk * (iaY - qY > 18 ? 1 : 0), 'end');
        s += P(M([[cx, qY], [cx + cw, qY], [cx + cw, top], [cx, top]]) + ' Z', 'fill b', p.mk) + T(cx + cw + 12, (qY + top) / 2 + 7, 'runs off', 'sm b', p.mk * (qY - top > 18 ? 1 : 0), 'start');
        s += P(M([[cx - 20, 400], [cx + cw + 20, 400]]), 'e thick', p.g, p.g);
        /* runoff against rain */
        s += P(M([[X0, 80], [X0, Y0], [X0 + 8.8 * XS, Y0]]), 'm', p.ax) + T(X0 - 6, 68, 'runoff, in', 'sm m', p.ax, 'start') + T(X0 + 8.8 * XS, Y0 + 30, 'rain, in', 'sm m', p.ax, 'end');
        for (k = 2; k <= 8; k += 2) s += T(X0 + k * XS, Y0 + 30, String(k), 'sm m', p.ax * (k < 8 ? 1 : 0)) + T(X0 - 10, Y0 - k * YS + 7, String(k), 'sm m', p.ax, 'end');
        s += P(M([at(0, 0), at(8.2, 8.2)]), 'm dash', p.cur) + T(at(7.4, 7.9)[0], at(7.4, 7.9)[1], 'all runs off', 'sm m', p.cur, 'end');
        for (k = 0; k <= 8.6; k += 0.1) pts.push(at(k, F({ P: k, CN: p.CN }).Q));
        s += P(M(pts), 'b thick', 1, p.cur);
        var m = at(p.P, f.Q);
        s += P(M([[m[0], Y0], [m[0], m[1]]]), 'm dash', p.mk) + dot(m[0], m[1], 6, 'b', p.mk) + T(m[0] + 12, m[1] + (m[1] > Y0 - 40 ? -16 : 30), 'CN ' + fx(p.CN, 0), 'sm e', p.mk, 'start');
        s += P(M([at(0, 0), at(f.Ia, 0)]), 'r thick', p.ia * p.ax);
        s += eq(p.e, [
          { S: [370, 'S', 'k'], eq: [408, '=', 'k'], a: [466, '1000 /', 'k'], cn: [550, 'CN', 'e'], mi: [596, '−', 'k'], ten: [630, '10', 'k'] },
          { Q: [290, 'Q', 'b'], eq: [330, '=', 'k'], lp: [358, '(', 'k'], P: [380, 'P', 'y'], mi: [408, '−', 'k'], ia: [454, '0.2S', 'r'], rp: [496, sup(')', '2'), 'k'], sl: [530, '/', 'k'], lp2: [554, '(', 'k'], P2: [576, 'P', 'y'], pl: [602, '+', 'k'], s8: [646, '0.8S', 'k'], rp2: [688, ')', 'k'] }
        ], 476);
        return s + grab(this.handles.rain.at(p), t, p._h === 'rain');
      }
    });
  })();

  /* ===== Adding up the storm ===== */
  (function () {
    var QP = 484, TP = 1, TB = 2.67, DT = 0.5;
    function U(t) { return t <= 0 ? 0 : t <= TP ? QP * t / TP : t < TB ? QP * (TB - t) / (TB - TP) : 0; }
    function Q(p, t) { return p.r1 * U(t) + p.r2 * U(t - DT) + p.r3 * U(t - 2 * DT); }
    function F(p) { var best = 0, at = 0, k, v; for (k = 0; k <= 400; k++) { v = Q(p, k * 0.01); if (v > best) { best = v; at = k * 0.01; } } return { Qp: best, tp: at, total: p.r1 + p.r2 + p.r3 }; }
    var X0 = 110, XS = 165, Y0 = 410, YS = 0.21;
    function pt(t, q) { return [X0 + t * XS, Y0 - q * YS]; }
    E.add({
      id: 'unit',
      init: { g: 0, ax: 0, u1: 0, b1: 0, b2: 0, b3: 0, sum: 0, e: 0, r1: 0.4, r2: 1.2, r3: 0.6 },
      facts: F,
      read: function (p) { var f = F(p); return p.b1 < 0.5 ? [] : [['Runoff in blocks', fx(p.r1, 1) + ' + ' + fx(p.r2, 1) + ' + ' + fx(p.r3, 1) + ' in', 'b']].concat(p.sum > 0.5 ? [['Peak at the outlet', th(f.Qp) + ' cfs', 'b'], ['Peak time', fx(f.tp, 1) + ' hr', 'e']] : []); },
      handles: { mid: { at: function (p) { return [X0 + 0.75 * XS, 40 + p.r2 * 44]; }, set: function (p, x, y) { p.r2 = Math.round(Math.max(0, Math.min(2.2, (y - 40) / 44)) * 10) / 10; } } },
      beats: [
        { say: 'Here is the runoff from a storm in half-hour blocks: just the part that did not soak in. 0.4 inch, then 1.2, then 0.6.', to: { g: 1 }, ms: 1800 },
        { say: 'Start with a simpler question. If exactly one inch ran off, all at once, what flood would reach the outlet? That shape is the unit hydrograph. It rises, peaks and drains away.', to: { ax: 1, u1: 1 }, ms: 2400 },
        { say: 'Its shape belongs to the watershed, not to the storm. This one, for a square mile, peaks at 484 cubic feet per second, an hour after the rain.', to: {} },
        { say: 'Now the real storm. The first block is 0.4 inch, so it makes the same shape, 0.4 times as tall.', to: { u1: 0.25, b1: 1, e: 1 } },
        { say: 'The second block, 1.2 inches, starts half an hour later. Same shape, 1.2 times as tall, shifted over.', to: { b2: 1 } },
        { say: 'And the third, 0.6 inch, another half hour on.', to: { b3: 1 } },
        { say: 'The flow at the outlet is all of them added together, moment by moment. That sum is the storm hydrograph. Here it peaks at about 860 cubic feet per second.', to: { sum: 1, e: 2 }, ms: 2200 },
        { ask: 'What if all 2.2 inches ran off in the first half hour?', say: 'One block, 2.2 times the unit shape: a peak of about 1,060 cubic feet per second instead of 860. When the rain falls matters as much as how much falls.', to: { r1: 2.2, r2: 0, r3: 0 }, ms: 2800 },
        { say: 'Your turn. Drag the yellow dot at the bottom of the middle block to change how much runs off in it.', explore: 'mid', to: { r1: 0.4, r2: 1.2, r3: 0.6 } },
        { say: 'Real unit hydrographs are curved, and the blocks are much shorter, but the idea is exactly this: scale, shift and add. HEC-HMS does that arithmetic for every block of the design storm.', to: {} }
      ],
      claims: [
        [6, function (p, f) { return Math.abs(f.Qp - 860) < 10; }],
        [7, function (p, f) { return Math.abs(f.Qp - 1065) < 10 && Math.abs(f.total - 2.2) < 1e-9; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, j;
        /* runoff blocks hanging from the top */
        [p.r1, p.r2, p.r3].forEach(function (r, i) {
          var x = X0 + i * DT * XS, h = r * 44;
          s += P(M([[x + 3, 40], [x + DT * XS - 3, 40], [x + DT * XS - 3, 40 + h], [x + 3, 40 + h]]) + ' Z', 'fill b', p.g) + P(M([[x + 3, 40 + h], [x + DT * XS - 3, 40 + h]]), 'b', p.g);
          s += T(x + DT * XS / 2, 40 + h + 22, fx(r, 1) + ' in', 'sm b', p.g * (r > 0.05 ? 1 : 0));
        });
        s += T(X0 + 1.5 * XS + 16, 64, 'runoff, in half-hour blocks', 'sm m', p.g, 'start');
        /* hydrographs */
        s += P(M([[X0, 170], [X0, Y0], [X0 + 4.6 * XS, Y0]]), 'm', p.ax) + T(X0 + 8, 182, 'flow, cfs', 'sm m', p.ax, 'start') + T(X0 + 4.6 * XS, Y0 + 30, 'hours', 'sm m', p.ax, 'end');
        for (k = 1; k <= 4; k++) s += T(X0 + k * XS, Y0 + 30, String(k), 'sm m', p.ax);
        function curve(fn, cls, a, draw) { var pts = []; for (j = 0; j <= 92; j++) pts.push(pt(j * 0.05, fn(j * 0.05))); return P(M(pts), cls, a, draw); }
        s += curve(U, 'y dash', p.u1, p.u1) + T(pt(1, QP)[0] + 10, pt(1, QP)[1] - 8, 'one inch', 'sm y', p.u1 * (p.b1 > 0.5 ? 0.6 : 1), 'start');
        var rs = [p.r1, p.r2, p.r3], on = [p.b1, p.b2, p.b3], cls = ['g', 'e', 'r'];
        for (k = 0; k < 3; k++) (function (k) { s += curve(function (x) { return rs[k] * U(x - k * DT); }, cls[k], on[k] * (1 - 0.5 * p.sum), on[k]); })(k);
        s += curve(function (x) { return Q(p, x); }, 'b thick', 1, p.sum);
        var pk = pt(f.tp, f.Qp);
        s += dot(pk[0], pk[1], 6, 'b', p.sum) + T(pk[0] + 14, pk[1] - 6, th(Math.round(f.Qp / 10) * 10) + ' cfs', 'b', p.sum, 'start');
        s += eq(p.e, [
          { q: [310, 'flow', 'b'], eq: [372, '=', 'k'], r: [430, 'block', 'k'], x: [492, '×', 'k'], u: [600, 'unit shape', 'y'] },
          { q: [300, 'Q(t)', 'b'], eq: [356, '=', 'k'], sg: [394, 'Σ', 'k'], r: [430, sub('P', 'k'), 'k'], x: [462, '·', 'k'], u: [560, 'U(t − k·Δt)', 'y'] }
        ], 478);
        return s + grab(this.handles.mid.at(p), t, p._h === 'mid');
      }
    });
  })();

  /* ===== The watershed as a slow drain ===== */
  (function () {
    function F(p) { var r = Deep.calc.clark({ A: p.A, Tc: p.Tc, R: p.R, dt: 0.25 }); return { Qp: r.Qp, tp: r.tp, CA: r.CA, ord: r.ord, I: inflow(p) }; }
    function inflow(p) {
      function share(t) { var x = Math.min(1, t / p.Tc); return x <= 0.5 ? 1.414 * Math.pow(x, 1.5) : 1 - 1.414 * Math.pow(1 - x, 1.5); }
      var out = [], j; for (j = 1; j * 0.25 <= p.Tc + 1e-9; j++) out.push((share(j * 0.25) - share((j - 1) * 0.25)) * p.A * 645.33 / 0.25);
      return out;
    }
    var X0 = 430, XS = 55, Y0 = 400, YS = 0.52;
    function pt(t, q) { return [X0 + t * XS, Y0 - q * YS]; }
    var TK = [300, 330];   /* the tank: center x, bottom y */
    E.add({
      id: 'clark',
      init: { g: 0, iso: 0, ax: 0, I: 0, res: 0, O: 0, e: 0, A: 1, Tc: 2, R: 1.5 },
      facts: F,
      read: function (p) { var f = F(p); return p.I < 0.5 ? [] : [['Time of concentration', fx(p.Tc, 1) + ' hr', 'e'], ['Peak arriving', th(Math.max.apply(null, f.I)) + ' cfs', 'y']].concat(p.O > 0.5 ? [['Storage R', fx(p.R, 2) + ' hr', 'r'], ['Peak out', th(f.Qp) + ' cfs', 'b'], ['Peak time', fx(f.tp, 2) + ' hr', 'b']] : []); },
      handles: { R: { at: function (p) { return [TK[0], TK[1] - p.R * 36]; }, set: function (p, x, y) { p.R = Math.round(Math.max(0.25, Math.min(3, (TK[1] - y) / 36)) * 4) / 4; } } },
      beats: [
        { say: 'Here is a watershed, one square mile, with its outlet at the bottom. One inch of runoff lands on all of it at once.', to: { g: 1 }, ms: 1800 },
        { say: 'Draw lines joining the places that are the same travel time from the outlet. The water between two neighbouring lines arrives together.', to: { iso: 1 }, ms: 2400 },
        { say: 'Measure the area between each pair of lines and you know how much water arrives in each moment. Water arrives in the order it is far away, over the two-hour time of concentration.', to: { ax: 1, I: 1 }, ms: 2400 },
        { say: 'If the watershed were a set of smooth pipes, that would be the flood. But real ground holds water in soil, ponds and channels and lets it go slowly. Clark pictures all of that as one reservoir.', to: { res: 1 } },
        { say: 'A reservoir like that lets water out in proportion to what it holds. Storage equals R times outflow, where R, the storage coefficient, is measured in hours.', to: { e: 1 } },
        { say: 'Send the arriving water through the reservoir, a quarter hour at a time. The flood comes out lower and later: a peak of about 240 cubic feet per second. That is the Clark unit hydrograph.', to: { O: 1, e: 2 }, ms: 2400 },
        { ask: 'What if the ground stores less water?', say: 'Cut R from an hour and a half to half an hour. The reservoir passes water on faster, so the peak climbs to about 380 cubic feet per second and arrives a quarter hour sooner.', to: { R: 0.5 }, ms: 2600 },
        { ask: 'What if the travel time doubles?', say: 'Back to an R of an hour and a half, but a four-hour time of concentration. The arrivals spread out, so the peak falls to about 170 cubic feet per second.', to: { R: 1.5, Tc: 4 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot on the reservoir up for more storage, down for less.', explore: 'R', to: { Tc: 2 } },
        { say: 'So Clark needs just two numbers for a watershed: the time of concentration and R. The guide\'s hydrograph topic says where they come from, and HEC-HMS does this arithmetic for the whole storm.', to: { R: 1.5 } }
      ],
      claims: [
        [5, function (p, f) { return Math.abs(f.Qp - 240) < 5; }],
        [6, function (p, f, prev) { return Math.abs(f.Qp - 380) < 5 && Math.abs(prev.tp - f.tp - 0.25) < 1e-9; }],
        [7, function (p, f) { return Math.abs(f.Qp - 170) < 5; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k;
        /* the watershed, a leaf with the outlet at its tip */
        var ox = 170, oy = 400, leaf = 'M170 400 C 70 330, 40 160, 150 60 C 260 130, 290 300, 170 400 Z';
        s += P(leaf, 'fill e', p.g) + P(leaf, 'e thick', p.g, p.g) + dot(ox, oy, 6, 'b', p.g) + T(ox + 14, oy + 4, 'outlet', 'sm b', p.g, 'start');
        for (k = 1; k <= 7 && p.iso > 0.004; k++) { var r = k * 44; s += '<path class="y dash" d="M' + (ox - r) + ' ' + oy + ' A ' + r + ' ' + r + ' 0 0 1 ' + (ox + r) + ' ' + oy + '" clip-path="url(#leafc)"' + (p.iso < 0.999 ? ' opacity="' + p.iso.toFixed(3) + '"' : '') + '/>'; }
        if (p.iso > 0.004) s = '<defs><clipPath id="leafc"><path d="' + leaf + '"/></clipPath></defs>' + s;
        s += T(70, 40, 'lines of equal travel time', 'sm y', p.iso, 'start');
        /* the reservoir */
        var tx = TK[0], ty = TK[1], lvl = p.R * 36;
        s += P(M([[tx - 40, ty - 130], [tx - 40, ty], [tx + 40, ty], [tx + 40, ty - 130]]), 'e thick', p.res, p.res);
        s += P(M([[tx - 37, ty - 2], [tx + 37, ty - 2], [tx + 37, ty - lvl], [tx - 37, ty - lvl]]) + ' Z', 'fill b', p.res);
        s += flow(M([[tx, ty - 170], [tx, ty - lvl - 6]]), 'y', p.res, t, 40) + flow(M([[tx + 40, ty - 8], [tx + 90, ty - 8]]), 'b', p.res, t, 40 / Math.max(0.5, p.R));
        s += T(tx, ty + 30, 'storage', 'sm r', p.res);
        /* arrivals and outflow */
        s += P(M([[X0, 90], [X0, Y0], [X0 + 8.2 * XS, Y0]]), 'm', p.ax) + T(X0 - 6, 78, 'flow, cfs', 'sm m', p.ax, 'start') + T(X0 + 8.2 * XS, Y0 + 30, 'hours', 'sm m', p.ax, 'end');
        for (k = 2; k <= 6; k += 2) s += T(X0 + k * XS, Y0 + 30, String(k), 'sm m', p.ax);
        f.I.forEach(function (q, j) { var a = pt(j * 0.25, 0), b = pt((j + 1) * 0.25, q); s += P(M([[a[0] + 1, Y0], [a[0] + 1, b[1]], [b[0] - 1, b[1]], [b[0] - 1, Y0]]) + ' Z', 'fill y', p.I); });
        s += T(pt(p.Tc / 2, 0)[0], pt(0, Math.max.apply(null, f.I))[1] - 12, 'arriving', 'sm y', p.I);
        var o = [pt(0, 0)]; f.ord.forEach(function (q, j) { if ((j + 1) * 0.25 <= 8.2) o.push(pt((j + 0.5) * 0.25, q)); });
        s += P(M(o), 'b thick', 1, p.O);
        var pk = pt(f.tp - 0.125, f.Qp);
        s += dot(pk[0], pk[1], 6, 'b', p.O) + T(pk[0] + 16, pk[1] - 8, 'out, ' + th(f.Qp) + ' cfs', 'b', p.O, 'start');
        s += eq(p.e, [
          { S: [380, 'storage', 'r'], eq: [452, '=', 'k'], R: [488, 'R', 'r'], x: [514, '·', 'k'], O: [580, 'outflow', 'b'] },
          { O: [260, sub('O', 'now'), 'b'], eq: [312, '=', 'k'], ca: [356, sub('C', 'A'), 'r'], x: [384, '·', 'k'], I: [404, 'I', 'y'], pl: [434, '+', 'k'], cb: [508, '(1 − ' + sub('C', 'A') + ')', 'r'], x2: [574, '·', 'k'], O2: [618, sub('O', 'before'), 'b'] }
        ], 474);
        return s + grab(this.handles.R.at(p), t, p._h === 'R');
      }
    });
  })();

  /* ===== Borrowing from gauged streams ===== */
  (function () {
    /* made-up gauged streams: area in sq mi and a scatter factor around the line */
    var GAUGED = [[1.2, 1.3], [2, 0.8], [3.1, 1.15], [4.5, 0.75], [6, 1.4], [8, 0.95], [12, 1.2], [15, 0.7], [22, 1.05], [30, 1.35], [41, 0.85], [55, 1.1], [80, 0.78], [110, 1.25], [150, 0.92], [220, 1.18], [300, 0.82], [420, 1.08]];
    function F(p) { return { Q: p.a * Math.pow(p.A, p.b) }; }
    var X0 = 140, XS = 230, Y0 = 410, YS = 105;   /* log scales: A from 1 to 1,000 sq mi, Q from 100 to 100,000 cfs */
    function pt(A, Q) { return [X0 + Math.log10(A) * XS, Y0 - (Math.log10(Q) - 2) * YS]; }
    E.add({
      id: 'regress',
      init: { g: 0, pts: 0, fit: 0, mk: 0, band: 0, rng: 0, e: 0, A: 10, a: 300, b: 0.6 },
      facts: F,
      read: function (p) { var f = F(p); return p.mk < 0.5 ? [] : [['Your drainage area', fx(p.A, p.A < 10 ? 1 : 0) + ' sq mi', 'e'], ['100-year flood', th(Math.round(f.Q / 10) * 10) + ' cfs', 'b']]; },
      handles: { A: { at: function (p) { return pt(p.A, F(p).Q); }, set: function (p, x) { var A = Math.pow(10, (x - X0) / XS); p.A = Math.max(1, Math.min(500, A < 10 ? Math.round(A * 10) / 10 : Math.round(A))); } } },
      beats: [
        { say: 'Some streams have gauges that have measured their floods for decades. Each dot is one of them: its drainage area, and the 100-year flood worked out from its record.', to: { g: 1, pts: 1 }, ms: 2400 },
        { say: 'On scales that grow by tens, the dots fall roughly along a straight line. Bigger watersheds, bigger floods.', to: { fit: 1 }, ms: 2000 },
        { say: 'Your stream has no gauge. Find its area on the line and read off the flood. That is all a regression equation is.', to: { mk: 1 } },
        { say: 'A straight line on these scales is a power law: Q equals a times A to the power b. The real Texas equations add things like rainfall and slope. These two numbers are made up.', to: { e: 1 } },
        { say: 'With a of 300 and b of 0.6, a ten square mile watershed gives about 1,190 cubic feet per second.', to: { e: 2 } },
        { ask: 'What if the watershed is twice as big?', say: 'Twice the area, but only about 1.5 times the flood: 1,810 cubic feet per second. Floods grow more slowly than area, because bigger watersheds store more water and are rarely soaked everywhere at once.', to: { A: 20 }, ms: 2600 },
        { say: 'The dots do not sit on the line. That scatter is the uncertainty, and it is why the answer is an estimate with a range around it, not a measurement.', to: { band: 1, A: 10 } },
        { say: 'And the line only knows the streams that built it. Far outside their sizes, or on a stream that has since been paved over or dammed, it can be badly wrong.', to: { rng: 1 } },
        { say: 'Your turn. Drag the yellow dot along the line to try other drainage areas.', explore: 'A', to: { band: 0.4, rng: 0 } },
        { say: 'When a stream has a long gauge record of its own, an analysis of that record is often preferred. USGS StreamStats applies the published Texas equations for you, and the guide\'s regression topic covers both.', to: { A: 10 } }
      ],
      claims: [
        [4, function (p, f) { return Math.abs(f.Q - 1190) < 10; }],
        [5, function (p, f, prev) { return Math.abs(f.Q - 1810) < 10 && Math.abs(f.Q / prev.Q - 1.5) < 0.02; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k;
        s += P(M([[X0, 70], [X0, Y0], [X0 + 3 * XS, Y0]]), 'm', p.g);
        [[1, '1'], [10, '10'], [100, '100'], [1000, '1,000']].forEach(function (v) { var q = pt(v[0], 100); s += P(M([[q[0], Y0], [q[0], Y0 + 6]]), 'm', p.g) + T(q[0], Y0 + 30, v[1], 'sm m', p.g); });
        [[100, '100'], [1000, '1,000'], [10000, '10,000']].forEach(function (v) { var q = pt(1, v[0]); s += T(X0 - 10, q[1] + 7, v[1], 'sm m', p.g, 'end'); });
        s += T(X0 + 3 * XS, Y0 - 12, 'drainage area, sq mi', 'sm m', p.g, 'end') + T(X0 - 6, 58, '100-year flood, cfs', 'sm m', p.g, 'start');
        var lo = pt(1, p.a), hi = pt(1000, p.a * Math.pow(1000, p.b));
        s += P(M([[lo[0], lo[1] - 42], [hi[0], hi[1] - 42], [hi[0], hi[1] + 42], [lo[0], lo[1] + 42]]) + ' Z', 'fill r', p.band * 0.8);
        s += P(M([lo, hi]), 'y thick', 1, p.fit);
        GAUGED.forEach(function (g, i) { var q = pt(g[0], p.a * Math.pow(g[0], p.b) * g[1]); s += dot(q[0], q[1], 5, 'b', cl(p.pts * 1.6 - i / GAUGED.length * 0.6)); });
        var x1 = pt(1.2, 1)[0], x2 = pt(420, 1)[0];
        s += P(M([[x1, Y0 - 12], [x2, Y0 - 12]]), 'g', p.rng) + T((x1 + x2) / 2, Y0 - 20, 'sizes the gauges cover', 'sm g', p.rng);
        var m = pt(p.A, f.Q);
        s += P(M([[m[0], Y0], [m[0], m[1]]]), 'm dash', p.mk) + P(M([[X0, m[1]], [m[0], m[1]]]), 'm dash', p.mk) + dot(m[0], m[1], 7, 'y', p.mk);
        s += T(m[0] + 14, m[1] + 30, 'yours: ' + th(Math.round(f.Q / 10) * 10) + ' cfs', 'y', p.mk, 'start');
        s += eq(p.e, [
          { Q: [380, 'Q', 'b'], eq: [420, '=', 'k'], a: [458, 'a', 'k'], x: [484, '·', 'k'], A: [512, sup('A', 'b'), 'e'] },
          { Q: [300, th(Math.round(f.Q / 10) * 10), 'b'], eq: [372, '=', 'k'], a: [416, fx(p.a, 0), 'k'], x: [454, '×', 'k'], A: [506, sup(fx(p.A, 0), fx(p.b, 1)), 'e'] }
        ], 478);
        return s + grab(this.handles.A.at(p), t, p._h === 'A');
      }
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
