/* Essence of Hydraulics, course: Foundations. All inputs are made up for teaching. */
(function (root) {
  'use strict';
  var E = root.Essence || (typeof require === 'function' ? require('./essence.js') : null), K = E.kit;
  var Deep = root.GuideDeep || (typeof require === 'function' ? require('../guide/deep.js') : null);
  var P = K.P, T = K.T, M = K.M, arrow = K.arrow, flow = K.flow, dot = K.dot, grab = K.grab, sup = K.sup, sub = K.sub, eq = K.eq, cl = K.cl, r1 = K.r1, fx = K.fx, th = K.th, G0 = K.G0;

  (function () {
  /* the numbers behind the drawing (same formulas as GuideDeep.calc) */
  var FACTS = function (p) { var r = Deep.calc.ditches({ Q: p.Q, b: p.b, z: p.z, S: p.S, n: p.n }); return { d: r.d, V: r.V, tau: r.tau, A: (p.b + p.z * r.d) * r.d }; };

  /* ===== Why steeper is faster ===== */
  E.add({
    id: 'ditch',
    init: { g: 0, wa: 0, grav: 0, fric: 0, fl: 0.45, sp: 0.4, nd: 0, xs: 0, wp: 0, e: 0, tau: 0, Q: 40, b: 4, z: 4, S: 0.005, n: 0.035 },
    facts: function (p) { return FACTS(p); },
    read: function (p) { var f = FACTS(p); return p.nd < 0.5 ? [] : [['Slope S', fx(p.S * 100, 1) + ' %', 'y'], ['Roughness n', fx(p.n, 3), 'r'], ['Depth', fx(f.d, 2) + ' ft', 'y'], ['Speed V', fx(f.V, 1) + ' ft/s', 'g']].concat(p.tau > 0.5 ? [['Pull on the lining', fx(f.tau, 2) + ' lb/sq ft', 'r']] : []); },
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
      var s = '', t = p._t || 0, f = FACTS(p), drop = 20 + p.S * 6000, xa = 70, ya = 200, xb = 500, yb = 200 + drop, w = f.d * 36;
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
  })();

  /* ===== What "100-year" really means ===== */
  (function () {
    function chance(p) { return { P: 1 - Math.pow(1 - p.p, p.n), miss: Math.pow(1 - p.p, p.n) }; }
    var X0 = 440, XS = 4.2, Y0 = 370, YS = 260;
    function at(n, P) { return [X0 + n * XS, Y0 - P * YS]; }
    E.add({
      id: 'odds',
      init: { g: 0, lit: 0, roll: 0, ax: 0, cur: 0, mk: 0, e: 0, p: 0.01, n: 30 },
      facts: chance,
      read: function (p) { var f = chance(p); return p.ax < 0.5 ? [] : [['Chance each year p', fx(p.p * 100, 0) + ' %', 'y'], ['Years n', fx(p.n, 0), 'e']].concat(p.mk > 0.5 ? [['Missed every year', fx(f.miss * 100, 0) + ' %', 'r'], ['At least once P', fx(f.P * 100, 0) + ' %', 'b']] : []); },
      handles: { yrs: { at: function (p) { return at(p.n, chance(p).P); }, set: function (p, x) { p.n = Math.round(Math.max(1, Math.min(100, (x - X0) / XS))); } } },
      beats: [
        { say: 'Engineers talk about the 100-year storm. The name makes it sound like something that comes once a century. That is not what it means.', to: { g: 1 }, ms: 1600 },
        { say: 'Here is one year, drawn as a hundred squares. The 100-year storm is one square: a 1 in 100 chance, every year, of a storm at least that big.', to: { lit: 1 } },
        { say: 'Next year the dice are rolled again. The storm has no memory. Having one last year does not make this year any safer.', to: { roll: 1 }, ms: 2400 },
        { say: 'So ask a better question. Over the thirty years a road might stand, what is the chance of seeing that storm at least once?', to: { roll: 0, ax: 1 } },
        { say: 'Each year it misses with a chance of 99 in 100. To miss thirty years in a row, multiply 0.99 by itself thirty times. That leaves about 74 percent.', to: { cur: 1, mk: 1 }, ms: 2600 },
        { say: 'Whatever is left over is the chance it does happen. Written out: P equals one, minus one minus p, to the power n.', to: { e: 1 } },
        { say: 'For the 100-year storm over thirty years, that is 26 percent. About one chance in four.', to: { e: 2 } },
        { ask: 'What if it is a 10-year storm instead?', say: 'Now p is 0.1, ten squares out of a hundred. Over the same thirty years the chance climbs to 96 percent. You should expect to see it.', to: { p: 0.1 }, ms: 2400 },
        { ask: 'What if the road stands for a hundred years?', say: 'Back to the 100-year storm, but now n is 100. The chance is 63 percent. Even the 100-year storm is more likely than not to show up.', to: { p: 0.01, n: 100 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot along the curve to change the number of years.', explore: 'yrs', to: { n: 30 } },
        { say: 'So a design storm is a choice about risk, not a promise about dates. The design criteria say which storm each kind of structure is sized for, and every facility is also checked against the 100-year flood.', to: { n: 30 } }
      ],
      claims: [
        [4, function (p, f) { return Math.abs(f.miss - 0.74) < 0.005; }],
        [6, function (p, f) { return Math.round(f.P * 100) === 26; }],
        [7, function (p, f) { return Math.round(f.P * 100) === 96; }],
        [8, function (p, f) { return Math.round(f.P * 100) === 63 && f.P > 0.5; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = chance(p), i, k, lit = Math.round(p.p * 100), hit = Math.floor(t / 0.9) * 37 % 100;
        /* one year as a hundred squares */
        s += T(195, 66, 'one year', 'sm m', p.g);
        for (i = 0; i < 100 && p.g > 0.004; i++) {
          var x = 70 + (i % 10) * 25, y = 82 + Math.floor(i / 10) * 25, on = p.roll > 0.5 ? i === hit : i < lit, a = p.g * (on && p.roll <= 0.5 ? cl(p.lit) : 1);
          if (a > 0.004) s += '<rect x="' + x + '" y="' + y + '" width="20" height="20" rx="3" class="' + (on ? 'fill solid y' : 'm thin') + '"' + (a < 0.999 ? ' opacity="' + a.toFixed(3) + '"' : '') + '/>';
        }
        s += T(195, 358, lit === 1 ? '1 square = the 100-year storm' : lit + ' squares = the ' + Math.round(1 / p.p) + '-year storm', 'sm y', p.lit * (1 - p.roll));
        s += T(195, 358, 'each year: a new roll', 'sm y', p.roll);
        /* chance of at least one in n years */
        s += P(M([[X0, 100], [X0, Y0], [X0 + 100 * XS + 10, Y0]]), 'm', p.ax) + T(X0 - 6, 88, 'chance of at least one', 'sm m', p.ax, 'start') + T(X0 + 100 * XS, Y0 + 28, 'years', 'sm m', p.ax, 'end');
        s += T(X0 - 10, Y0 - YS + 7, '100%', 'sm m', p.ax, 'end') + T(X0 - 10, Y0 - YS / 2 + 7, '50%', 'sm m', p.ax, 'end') + P(M([[X0, Y0 - YS / 2], [X0 + 100 * XS, Y0 - YS / 2]]), 'm thin', p.ax);
        for (k = 25; k <= 100; k += 25) s += T(X0 + k * XS, Y0 + 28, String(k), 'sm m', p.ax * (k === 100 ? 0 : 1));
        var pts = []; for (k = 0; k <= 100; k += 2) pts.push(at(k, 1 - Math.pow(1 - p.p, k)));
        s += P(M(pts), 'b thick', 1, p.cur);
        var m = at(p.n, f.P);
        s += P(M([[m[0], Y0], [m[0], m[1]]]), 'm dash', p.mk) + P(M([[X0, m[1]], [m[0], m[1]]]), 'm dash', p.mk);
        s += dot(m[0], m[1], 6, 'b', p.mk) + T(m[0] + (p.n > 70 ? -14 : 14), m[1] + 32, fx(f.P * 100, 0) + '% in ' + fx(p.n, 0) + ' years', 'b', p.mk, p.n > 70 ? 'end' : 'start');
        s += eq(p.e, [
          { P: [350, 'P', 'b'], eq: [392, '=', 'k'], one: [428, '1', 'k'], mi: [462, '−', 'k'], lp: [516, '(1 −', 'r'], q: [566, 'p', 'y'], rp: [590, sup(')', 'n'), 'k'] },
          { P: [240, fx(f.P * 100, 0) + '%', 'b'], eq: [306, '=', 'k'], one: [342, '1', 'k'], mi: [376, '−', 'k'], lp: [430, '(1 −', 'r'], q: [500, fx(p.p, 2), 'y'], rp: [552, sup(')', fx(p.n, 0)), 'k'] }
        ], 462);
        return s + grab(this.handles.yrs.at(p), t, p._h === 'yrs');
      }
    });
  })();

  /* ===== Three heights that add up ===== */
  (function () {
    var Z = 1.5;
    function depthFor(q, Es) {   /* the deep (subcritical) depth with specific energy Es, or NaN if the flow cannot pass */
      var yc = Math.pow(q * q / G0, 1 / 3), lo = yc, hi = Es, k, m;
      if (yc + q * q / (2 * G0 * yc * yc) > Es) return NaN;
      for (k = 0; k < 60; k++) { m = (lo + hi) / 2; if (m + q * q / (2 * G0 * m * m) > Es) hi = m; else lo = m; }
      return (lo + hi) / 2;
    }
    function F(p) {
      var V1 = p.Q / (p.b1 * p.y1), h1 = V1 * V1 / (2 * G0), Es = p.y1 + h1, y2 = depthFor(p.Q / p.b2, Es), V2 = p.Q / (p.b2 * y2), h2 = V2 * V2 / (2 * G0);
      return { V1: V1, h1: h1, H: Z + Es, y2: y2, V2: V2, h2: h2, dip: p.y1 - y2 };
    }
    var SC = 36, DAT = 320, BED = DAT - Z * SC, PC = 400, PS = 2.6;
    function bank(x, p) { var u = cl(1 - Math.abs(x - 560) / 130); u = u * u * (3 - 2 * u); return p.b1 + (p.b2 - p.b1) * u; }
    E.add({
      id: 'energy',
      init: { g: 0, z: 0, y: 0, v: 0, egl: 0, dip: 0, e: 0, Q: 200, b1: 10, y1: 4, b2: 10 },
      facts: F,
      read: function (p) { var f = F(p); return p.v < 0.5 ? [] : [['Width at the narrow spot', fx(p.b2, 1) + ' ft', 'e'], ['Speed V = Q / A there', fx(f.V2, 1) + ' ft/s', 'g'], ['Depth there', fx(f.y2, 2) + ' ft', 'b'], ['Velocity head', fx(f.h2, 2) + ' ft', 'g'], ['Total', fx(Z + f.y2 + f.h2, 2) + ' ft', 'y']]; },
      handles: { w: { at: function (p) { return [560, PC - p.b2 * PS]; }, set: function (p, x, y) { p.b2 = Math.round(Math.max(7.5, Math.min(16, (PC - y) / PS)) * 10) / 10; } } },
      beats: [
        { say: 'Here is a smooth channel, seen from the side, with the flow coming from the left. Below it is the same channel seen from above.', to: { g: 1 }, ms: 1800 },
        { say: 'Water carries its energy in three forms, all measured as heights. The first is elevation: how high the channel bed sits above a level we choose, called the datum. Call it z.', to: { z: 1 } },
        { say: 'The second is depth, y. The deeper the water, the harder its weight pushes, just as the pressure grows toward the bottom of a pool.', to: { y: 1 } },
        { say: 'The third is speed. Moving water carries energy in its motion, written as a height too: V squared over 2g, the velocity head.', to: { v: 1 } },
        { say: 'Stack the three and the top of the stack is the energy line. With no losses it stays level all the way along.', to: { egl: 1, e: 1 } },
        { say: 'Now narrow the channel in one spot. The same flow has to get through, and flow is speed times area, so in the narrow part the water must go faster.', to: { b2: 8 }, ms: 2600 },
        { say: 'Faster means a taller velocity head. The energy line cannot rise, so the depth has to give some up. The water surface dips through the narrow part, here by a third of a foot.', to: { dip: 1, e: 2 } },
        { ask: 'What if the channel widens instead?', say: 'Slower water and a smaller velocity head, so the depth grows. Through a wide spot the water surface rises a little, which surprises most people.', to: { b2: 14 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot on the bank of the narrow part to change its width. The three heights trade places, and their total stays the same.', explore: 'w', to: {} },
        { say: 'That is the energy equation. Real water also loses a little energy to friction and at every bend and structure, so the real energy line always slopes down. And squeeze too hard and the flow cannot fit through at all. That limit is critical flow, the next chapter.', to: { b2: 8 } }
      ],
      claims: [
        [5, function (p, f) { return f.y2 < p.y1 && Math.abs(f.y2 - 3.67) < 0.01 && f.V2 > f.V1; }],
        [6, function (p, f) { return Math.abs(f.dip - 0.33) < 0.01 && Math.abs(Z + f.y2 + f.h2 - f.H) < 1e-6; }],
        [7, function (p, f) { return f.y2 > p.y1 && f.V2 < f.V1 && Math.abs(Z + f.y2 + f.h2 - f.H) < 1e-6; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, x, pts = [], top = [], bot = [];
        function ws(x) { var u = cl(1 - Math.abs(x - 560) / 130); u = u * u * (3 - 2 * u); return p.y1 + (f.y2 - p.y1) * u; }
        /* side view */
        s += P(M([[50, DAT], [870, DAT]]), 'm dash', p.z) + T(866, DAT - 10, 'datum', 'sm m', p.z, 'end');
        s += P(M([[50, BED], [870, BED]]) + ' L870 ' + (BED + 18) + ' L50 ' + (BED + 18) + ' Z', 'fill e', p.g) + P(M([[50, BED], [870, BED]]), 'e thick', p.g, p.g);
        for (x = 50; x <= 870; x += 10) pts.push([x, BED - ws(x) * SC]);
        s += P(M(pts.concat([[870, BED], [50, BED]])) + ' Z', 'fill b', p.g) + P(M(pts), 'b', p.g);
        for (k = 0; k < 2; k++) s += flow(M(pts.map(function (q) { return [q[0], BED - (BED - q[1]) * (0.35 + 0.35 * k)]; })), 'b', p.g * 0.8, t, 10 * f.V1);
        s += T(60, 56, 'side view, heights stretched', 'sm m', p.g, 'start');
        /* the three heights, stacked at two places */
        [[230, p.y1, f.h1], [560, f.y2, f.h2]].forEach(function (c, i) {
          var xb = c[0], yw = BED - c[1] * SC, ye = yw - c[2] * SC;
          s += P(M([[xb, DAT], [xb, BED]]), 'e thick', p.z) + P(M([[xb, BED], [xb, yw]]), 'k thick', p.y) + P(M([[xb, yw], [xb, ye]]), 'g thick', p.v);
          if (i === 0) s += T(xb - 12, DAT - Z * SC / 2 + 8, 'z', 'e', p.z, 'end') + T(xb - 12, (BED + yw) / 2 + 8, 'y', 'k', p.y, 'end') + T(xb - 12, ye - 4, sup('V', '2') + '/2g', 'sm g', p.v, 'end');
        });
        var he = BED - (p.y1 + f.h1) * SC;
        s += P(M([[50, he], [870, he]]), 'y dash', 1, p.egl) + T(866, he - 12, 'energy line', 'sm y', p.egl, 'end');
        s += T(690, BED - f.y2 * SC + 36, f.dip >= 0 ? 'surface dips ' + fx(f.dip, 2) + ' ft' : 'surface rises ' + fx(-f.dip, 2) + ' ft', 'sm k', p.dip, 'start');
        /* from above */
        for (x = 50; x <= 870; x += 10) { var w = bank(x, p) * PS; top.push([x, PC - w]); bot.push([x, PC + w]); }
        s += P(M(top.concat(bot.slice().reverse())) + ' Z', 'fill b', p.g) + P(M(top), 'e thick', p.g, p.g) + P(M(bot), 'e thick', p.g, p.g);
        s += flow(M([[60, PC], [860, PC]]), 'b', p.g * 0.9, t, 10 * f.V1) + flow(M([[480, PC - 10], [640, PC - 10]]), 'g', p.v, t, 10 * f.V2);
        s += T(60, PC - 34, 'from above', 'sm m', p.g, 'start') + T(650, PC - p.b2 * PS - 8, fx(p.b2, 1) + ' ft wide', 'sm e', p.g * (p.b2 === 10 ? 0 : 1), 'start');
        s += eq(p.e, [
          { H: [300, 'total', 'y'], eq: [370, '=', 'k'], z: [412, 'z', 'e'], p1: [446, '+', 'k'], y: [480, 'y', 'k'], p2: [514, '+', 'k'], v: [574, sup('V', '2') + '/2g', 'g'] },
          { H: [270, fx(f.H, 2), 'y'], eq: [334, '=', 'k'], z: [384, fx(Z, 1), 'e'], p1: [430, '+', 'k'], y: [484, fx(f.y2, 2), 'k'], p2: [538, '+', 'k'], v: [592, fx(f.h2, 2), 'g'], u: [662, 'ft', 'k'] }
        ], 476);
        return s + grab(this.handles.w.at(p), t, p._h === 'w');
      }
    });
  })();

  /* ===== Calm or rushing ===== */
  (function () {
    function F(p) { var V = p.q / p.y, h = V * V / (2 * G0), yc = Math.pow(p.q * p.q / G0, 1 / 3); return { V: V, Es: p.y + h, Fr: V / Math.sqrt(G0 * p.y), yc: yc, Emin: 1.5 * yc }; }
    var EX = 470, ES = 52, DY = 410, DS = 52;
    function pt(Es, y) { return [EX + Es * ES, DY - y * DS]; }
    E.add({
      id: 'critical',
      init: { g: 0, ax: 0, pt: 0, cur: 0, crit: 0, br: 0, e: 0, q: 20, y: 4 },
      facts: F,
      read: function (p) { var f = F(p); return p.pt < 0.5 ? [] : [['Flow per foot q', fx(p.q, 0) + ' cfs/ft', 'b'], ['Depth y', fx(p.y, 2) + ' ft', 'b'], ['Speed V', fx(f.V, 1) + ' ft/s', 'g'], ['Energy E', fx(f.Es, 2) + ' ft', 'y']].concat(p.br > 0.5 ? [['Froude F', fx(f.Fr, 2), f.Fr > 1 ? 'r' : 'g']] : []); },
      handles: { y: { at: function (p) { var f = F(p); return pt(f.Es, p.y); }, set: function (p, x, y) { p.y = Math.round(Math.max(1.25, Math.min(6.3, (DY - y) / DS)) * 100) / 100; } } },
      beats: [
        { say: 'Take a wide channel carrying a steady flow: 20 cubic feet per second for every foot of width. Here it runs four feet deep.', to: { g: 1 }, ms: 1800 },
        { say: 'Measured from the bed, its energy is the depth plus the velocity head. Here that is 4 feet plus 0.39 feet. Call the total E, and mark it on a chart of depth against energy.', to: { ax: 1, pt: 1 } },
        { say: 'Now ask what other depths could carry the same flow. Shallower water has to move faster, so more of its energy is speed. Trace every possible depth.', to: { cur: 1, y: 2.6 }, ms: 3200 },
        { say: 'The curve has a nose. Below a certain energy this flow cannot pass at all. The depth at the nose is called critical depth.', to: { crit: 1, y: 2.32 }, ms: 2000 },
        { say: 'Critical depth depends only on the flow per foot of width: the cube root of q squared over g. Here that is 2.32 feet.', to: { e: 1 } },
        { say: 'Above it the flow is deep and calm, called subcritical. Below it, shallow and rushing, called supercritical. The Froude number tells you which: below one is calm, above one is rushing.', to: { e: 2, br: 1, y: 4 }, ms: 2400 },
        { ask: 'What if this same energy has to be carried shallow?', say: 'The curve gives a second depth with exactly the same energy: about 1.46 feet, moving at almost 14 feet per second. Its Froude number is about 2.', to: { y: 1.455 }, ms: 2800 },
        { say: 'Rushing water cannot stay that way when it meets slower water downstream. It leaps up in a churning hydraulic jump and loses much of its energy. That is why fast outlets get a careful look.', to: {} },
        { say: 'Your turn. Drag the yellow dot along the curve and watch the depth, the speed and the Froude number change.', explore: 'y', to: { y: 3 } },
        { say: 'This is why calm flow is computed from downstream up: calm water feels what lies ahead of it. Rushing flow is controlled from upstream. And designs avoid flow right at critical depth, where the surface is unstable.', to: { y: 4 } }
      ],
      claims: [
        [1, function (p, f) { return Math.abs(f.Es - p.y - 0.39) < 0.005 && f.Fr < 1; }],
        [4, function (p, f) { return Math.abs(f.yc - 2.32) < 0.005; }],
        [6, function (p, f) { return Math.abs(f.Es - F({ q: 20, y: 4 }).Es) < 0.01 && f.V > 13.5 && f.V < 14 && Math.abs(f.Fr - 2) < 0.05; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, pts = [], yy;
        /* the water itself */
        var by = DY, wy = by - p.y * DS;
        s += P(M([[60, by], [390, by]]), 'e thick', p.g, p.g) + P('M60 ' + by + ' L390 ' + by + ' L390 ' + (by + 20) + ' L60 ' + (by + 20) + ' Z', 'fill e', p.g);
        s += P(M([[60, by], [390, by], [390, wy], [60, wy]]) + ' Z', 'fill b', p.g) + P(M([[60, wy], [390, wy]]), 'b', p.g);
        for (k = 0; k < 3; k++) s += flow(M([[70, by - (by - wy) * (0.25 + 0.25 * k)], [380, by - (by - wy) * (0.25 + 0.25 * k)]]), f.Fr > 1 ? 'r' : 'b', p.g, t, 6 * f.V);
        s += P(M([[400, by], [400, wy]]) + M([[392, wy], [408, wy]]), 'b', p.g) + T(412, (by + wy) / 2 + 8, fx(p.y, 2) + ' ft', 'sm b', p.g, 'start');
        s += T(225, wy - 16, f.Fr > 1.02 ? 'shallow and rushing' : f.Fr < 0.98 ? 'deep and calm' : 'critical', 'sm ' + (f.Fr > 1.02 ? 'r' : f.Fr < 0.98 ? 'g' : 'y'), p.br) + T(225, 62, 'the flow, from the side', 'sm m', p.g);
        /* depth against energy */
        s += P(M([[EX, 70], [EX, DY], [EX + 8 * ES, DY]]), 'm', p.ax) + T(EX - 6, 58, 'depth', 'sm m', p.ax, 'start') + T(EX + 8 * ES, DY + 30, 'energy E', 'sm m', p.ax, 'end');
        s += P(M([pt(0, 0), pt(6.4, 6.4)]), 'm thin', p.cur) + T(pt(6.1, 6.4)[0], pt(6.1, 6.4)[1] - 2, 'E = y', 'sm m', p.cur, 'end');
        for (yy = 6.4; yy >= 1.16; yy -= 0.08) pts.push(pt(yy + p.q * p.q / (2 * G0 * yy * yy), yy));
        s += P(M(pts), 'b thick', 1, p.cur);
        var c = pt(f.Emin, f.yc);
        s += P(M([[EX, c[1]], [c[0], c[1]]]), 'y dash', p.crit) + dot(c[0], c[1], 5, 'y', p.crit) + T(c[0] - 10, c[1] - 12, 'critical depth', 'sm y', p.crit, 'end');
        s += T(pt(4.7, 5.4)[0], pt(4.7, 5.4)[1], 'subcritical: calm', 'sm g', p.br, 'end') + T(pt(7.4, 0.62)[0], pt(7.4, 0.62)[1], 'supercritical: rushing', 'sm r', p.br, 'end');
        var q = pt(f.Es, p.y);
        s += P(M([[q[0], DY], [q[0], q[1]]]), 'm dash', p.pt) + dot(q[0], q[1], 7, 'y', p.pt);
        s += eq(p.e, [
          { yc: [360, sub('y', 'c'), 'y'], eq: [402, '=', 'k'], rt: [500, '∛(' + '<tspan class="b">q</tspan>' + sup('', '2') + ' / g)', 'k'] },
          { Fr: [300, 'F', 'k'], eq: [338, '=', 'k'], V: [374, 'V', 'g'], sl: [404, '/', 'k'], rt: [470, '√(g·<tspan class="b">y</tspan>)', 'k'], res: [620, fx(f.Fr, 2), f.Fr > 1 ? 'r' : 'g'] }
        ], 470);
        return s + grab(this.handles.y.at(p), t, p._h === 'y');
      }
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
