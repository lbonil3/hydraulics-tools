/* Essence of Hydraulics, course: Water on and under the road. All inputs are made up for teaching. */
(function (root) {
  'use strict';
  var E = root.Essence || (typeof require === 'function' ? require('./essence.js') : null), K = E.kit;
  var Deep = root.GuideDeep || (typeof require === 'function' ? require('../guide/deep.js') : null);
  var P = K.P, T = K.T, M = K.M, arrow = K.arrow, flow = K.flow, dot = K.dot, grab = K.grab, sup = K.sup, sub = K.sub, eq = K.eq, cl = K.cl, r1 = K.r1, fx = K.fx, th = K.th, G0 = K.G0;

  (function () {
  /* the numbers behind the drawing (same formulas as GuideDeep.calc) */
  var FACTS = function (p) {
    var a = Deep.calc.inlets({ Q: p.Q, n: p.n, Sx: p.Sx, S: p.S }), b = Deep.calc.ongrade({ Q: p.Q, L: p.L, S: p.S, Sx: p.Sx, n: p.n });
    return { T: a.T, d: a.d, din: a.din, LT: b.LT, Qi: b.Qi, Qb: b.Qb, pct: b.pct };
    };

  /* ===== Where gutter water goes ===== */
  E.add({
    id: 'gutter',
    init: { g: 0, rain: 0, wa: 0, sp: 0, lim: 0, e: 0, ea: 1, pv: 0, cap: 0, Q: 0.05, Sx: 0.02, S: 0.01, n: 0.016, L: 10 },
    facts: function (p) { return FACTS(p); },
    read: function (p) {
      var f = FACTS(p), a = p.sp < 0.5 ? [] : [['Gutter flow Q', fx(p.Q, 1) + ' cfs', 'b'], ['Spread T', fx(f.T, 1) + ' ft', 'y'], ['Depth at the curb', fx(f.din, 1) + ' in', 'y']];
      return p.cap < 0.5 ? a : a.concat([['Captured', fx(f.Qi, 1) + ' cfs', 'g'], ['Bypass', fx(f.Qb, 1) + ' cfs', 'r']]);
    },
    handles: { edge: { at: function (p) { var f = FACTS(p); return [110 + f.T * 40, 250 - f.d * 260]; }, set: function (p, x) {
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
      var s = '', t = p._t || 0, f = FACTS(p), fx0 = 110, fy0 = 250, hx = 40, vy = 260, k;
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
  })();

  (function () {
  /* the numbers behind the drawing (same formulas as GuideDeep.calc) */
  var FACTS = function (p) {
    var r = Deep.calc['storm-drain']({ Q: p.Q, D: p.D, n: p.n, S: 0.001, L: p.L }), h = [p.TW + r.hf, p.TW + 2 * r.hf, p.TW + 3 * r.hf];
    var rims = [6.3, 6.6, 6.9], gap = h.map(function (v, i) { return rims[i] - v; });
    return { Sf: r.Sf, hf: r.hf, hgl: h, rims: rims, gap: gap, least: Math.min.apply(null, gap), flood: Math.min.apply(null, gap) < 0 };
    };

  /* ===== Pipes and the hydraulic grade line ===== */
  E.add({
    id: 'pipe',
    init: { g: 0, fr: 0, tw: 0, hg: 0, rim: 0, e: 0, Q: 10, TW: 2.5, D: 2, n: 0.012, L: 300 },
    facts: function (p) { return FACTS(p); },
    read: function (p) { var f = FACTS(p); return p.hg < 0.9 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Tailwater', fx(p.TW, 1) + ' ft', 'y'], ['Loss per 300 ft', fx(f.hf, 2) + ' ft', 'r'], f.flood ? ['Water out of the lid', 'by ' + fx(-f.least, 1) + ' ft', 'r'] : ['Closest to a rim', fx(f.least, 1) + ' ft below', 'g']]; },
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
      var s = '', t = p._t || 0, f = FACTS(p), k;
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
  })();

  (function () {
  /* the numbers behind the drawing (same formulas as GuideDeep.calc) */
  var FACTS = function (p) { var r = Deep.calc.detention({ Qi: p.Qi, Qo: p.Qo, ti: p.ti, depth: 4 }); return { Vs: r.Vs, af: r.af }; };

  /* ===== Detention ===== */
  E.add({
    id: 'pond',
    init: { ax: 0, pre: 0, post: 0, lim: 0, out: 0, sto: 0, pond: 0, ou: 0, e: 0, Qi: 80, Qo: 50, ti: 3600 },
    facts: function (p) { return FACTS(p); },
    read: function (p) { var f = FACTS(p); return p.sto < 0.5 ? [] : [['Peak in', fx(p.Qi, 0) + ' cfs', 'b'], ['Allowed out', fx(p.Qo, 0) + ' cfs', 'r'], ['Storage needed', th(f.Vs) + ' cu ft', 'y'], ['Same as', fx(f.af, 2) + ' acre-ft', 'y']]; },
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
      var s = '', t = p._t || 0, f = FACTS(p), ox = 90, oy = 400, mx = 5, qy = 3, tp = 20, ti = p.ti / 60;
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
  })();

  /* ===== The low point ===== */
  (function () {
    function F(p) { var r = Deep.calc.sag({ Q: p.Q, L: p.L, L2: p.L, Sx: p.Sx }); return { d: r.d, din: r.din, T: r.T }; }
    var BX = 450, BY = 250, VY = 200, GR = 130 / 390;   /* the low point, depth scale, and the road grade as drawn */
    E.add({
      id: 'sag',
      init: { g: 0, gut: 0, pond: 0, hd: 0, xs: 0, e: 0, Q: 6, L: 10, Sx: 0.02 },
      facts: F,
      read: function (p) { var f = F(p); return p.hd < 0.5 ? [] : [['Flow arriving Q', fx(p.Q, 1) + ' cfs', 'b'], ['Working inlet length L', fx(p.L, 0) + ' ft', 'e'], ['Pond depth d', fx(f.d, 2) + ' ft (' + fx(f.din, 1) + ' in)', 'y']].concat(p.xs > 0.5 ? [['Spread T', fx(f.T, 1) + ' ft', 'r']] : []); },
      handles: { pond: { at: function (p) { return [BX, BY - F(p).d * VY]; }, set: function (p, x, y) { var d = Math.max(0.15, Math.min(0.75, (BY - y) / VY)); p.Q = Math.round(3 * p.L * Math.pow(d, 1.5) * 10) / 10; } } },
      beats: [
        { say: 'A road dips to a low point, called a sag. Water runs down the gutter from both directions and meets there.', to: { g: 1, gut: 1 }, ms: 2000 },
        { say: 'There is no downhill left to go, so it ponds. The pond deepens until it pushes water into the inlet as fast as water arrives.', to: { pond: 1 }, ms: 2400 },
        { say: 'At a shallow depth the inlet opening works like a weir: water spills over its edge, and the deeper the pond, the faster it spills.', to: { hd: 1 } },
        { say: 'So the flow the inlet takes is set by the length of its opening, L, and the depth, d: three times L times d to the power one and a half.', to: { e: 1 } },
        { say: 'Turn it around for the depth. Six cubic feet per second into a 10 foot inlet ponds about 4 inches deep.', to: { e: 2 } },
        { say: 'Now look across the road. With the pavement tipped 2 percent toward the curb, 0.34 feet of depth reaches 17 feet out into the lanes.', to: { xs: 1 } },
        { ask: 'What if the inlet is half clogged with debris?', say: 'Only 5 feet of opening works. The pond rises to 0.54 feet, and the spread to 27 feet. That is why sag inlets are sized with room to spare, and often get flanking inlets a little uphill on each side.', to: { L: 5 }, ms: 2600 },
        { ask: 'What if the inlet is 15 feet long instead?', say: 'More edge to spill over. The pond drops to about 3 inches and the spread to 13 feet.', to: { L: 15 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot on the pond up and down. You are asking how much flow it would take to pond this deep.', explore: 'pond', to: { L: 10 } },
        { say: 'Deep ponds behave differently: once the opening is drowned it works like an orifice instead of a weir. The guide covers both, and why a sag is designed for a bigger storm than inlets on a slope.', to: { Q: 6 } }
      ],
      claims: [
        [4, function (p, f) { return Math.abs(f.d - 0.342) < 0.005 && Math.round(f.din) === 4; }],
        [5, function (p, f) { return Math.abs(f.T - 17.1) < 0.1; }],
        [6, function (p, f) { return Math.abs(f.d - 0.54) < 0.01 && Math.round(f.T) === 27; }],
        [7, function (p, f) { return Math.round(f.din) === 3 && Math.abs(f.T - 13.0) < 0.1; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), d = f.d * VY, half = d / GR, wy = BY - d;
        /* along the road */
        s += P(M([[60, 120], [BX, BY], [840, 120], [840, 150], [BX, BY + 30], [60, 150]]) + ' Z', 'fill e', p.g) + P(M([[60, 120], [BX, BY], [840, 120]]), 'e thick', p.g, p.g);
        s += T(70, 100, 'along the gutter', 'sm m', p.g, 'start') + T(BX, BY + 58, 'low point', 'sm e', p.g);
        s += flow(M([[80, 120], [BX - half - 6, wy - 2]].map(function (q) { return [q[0], q[1] - 8]; })), 'b', p.gut, t, 50) + flow(M([[820, 120], [BX + half + 6, wy - 2]].map(function (q) { return [q[0], q[1] - 8]; })), 'b', p.gut, t, 50);
        s += P(M([[BX - half, wy], [BX, BY], [BX + half, wy]]) + ' Z', 'fill b', p.pond) + P(M([[BX - half, wy], [BX + half, wy]]), 'b', p.pond);
        s += P(M([[BX - 14, BY + 6], [BX + 14, BY + 6]]), 'g thick', p.pond) + flow(M([[BX, BY - 4], [BX, BY + 26]]), 'g', p.pond, t, 30);
        var mx = BX + half + 20 > 740 ? BX - half - 20 : BX + half + 20, right = mx > BX;
        s += P(M([[mx, BY], [mx, wy]]) + M([[mx - 8, BY], [mx + 8, BY]]) + M([[mx - 8, wy], [mx + 8, wy]]), 'y', p.hd) + T(mx + (right ? 16 : -16), (BY + wy) / 2 + 8, 'd = ' + fx(f.din, 1) + ' in', 'y', p.hd, right ? 'start' : 'end');
        /* across the road */
        var cx = 110, cy = 410, hx = 22, vx = 120;
        function py(x) { return cy - (x - cx) / hx * p.Sx * vx; }
        s += P(M([[cx, cy], [870, py(870)], [870, cy + 6], [cx, cy + 6]]) + ' Z', 'fill e', p.xs) + P(M([[60, cy - 50], [cx, cy - 50], [cx, cy], [870, py(870)]]), 'e thick', p.xs, p.xs);
        s += T(64, cy - 60, 'curb', 'sm e', p.xs, 'start') + T(860, py(860) + 26, 'across the road', 'sm m', p.xs, 'end');
        var ex = Math.min(870, cx + f.T * hx), ey = cy - f.d * vx;
        s += P(M([[cx, cy], [cx, ey], [ex, ey]]) + ' Z', 'fill b', p.xs) + P(M([[cx, ey], [ex, ey]]), 'b', p.xs);
        s += P(M([[cx, cy + 16], [ex, cy + 16]]) + M([[ex, cy + 8], [ex, cy + 24]]), 'r', p.xs) + T((cx + ex) / 2, cy + 46, 'spread ' + fx(f.T, 0) + ' ft', 'r', p.xs);
        s += eq(p.e, [
          { Q: [640, 'Q', 'b'], eq: [680, '=', 'k'], k: [714, '3', 'k'], x: [736, '·', 'k'], L: [758, 'L', 'e'], x2: [780, '·', 'k'], d: [812, sup('d', '1.5'), 'y'] },
          { d: [610, 'd', 'y'], eq: [648, '=', 'k'], lp: [676, '(', 'k'], Q: [698, 'Q', 'b'], sl: [722, '/', 'k'], k: [754, '3L', 'e'], rp: [790, sup(')', '2/3'), 'k'] }
        ], 62);
        return s + grab(this.handles.pond.at(p), t, p._h === 'pond');
      }
    });
  })();

  /* ===== Where the pipe ends ===== */
  (function () {
    function F(p) { var r = Deep.calc.riprap({ Q: p.Q, D: p.D, TW: p.TW }); return { D50: r.D50, cls: r.cls, stone: r.stone, len: r.len, thick: r.thick, V: p.Q / (Math.PI * p.D * p.D / 4) }; }
    var OX = 200, OY = 300, SC = 32;
    E.add({
      id: 'riprap',
      init: { g: 0, jet: 0, hole: 0, rock: 0, e: 0, Q: 40, D: 3, TW: 1.2 },
      facts: F,
      read: function (p) { var f = F(p); return p.jet < 0.5 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Pipe', fx(p.D, 0) + ' ft', 'e'], ['Speed leaving', fx(f.V, 1) + ' ft/s', 'g'], ['Tailwater', fx(p.TW, 1) + ' ft', 'y']].concat(p.e >= 1.5 ? [['Median stone D50', fx(f.D50, 1) + ' in', 'r']] : []); },
      handles: { q: { at: function (p) { return [OX + 60 + F(p).V * 22, OY - p.D * SC / 2]; }, set: function (p, x) { var V = Math.max(2, Math.min(17, (x - OX - 60) / 22)); p.Q = Math.round(V * Math.PI * p.D * p.D / 4); } } },
      beats: [
        { say: 'A storm drain pipe ends at a ditch. Everything the pipe collected comes out here, and it comes out fast.', to: { g: 1, jet: 1 }, ms: 2000 },
        { say: 'Bare ground cannot take that. The jet digs a scour hole, and the hole grows back toward the pipe until it undermines the end of it.', to: { hole: 1 }, ms: 2400 },
        { say: 'The usual fix is a pad of rock, called riprap, with stones too heavy for the water to move.', to: { hole: 0, rock: 1 }, ms: 2200 },
        { say: 'How heavy? That depends on how hard the jet hits: more flow out of a smaller pipe means a faster jet and bigger stones.', to: {} },
        { say: 'The federal outlet guidance, HEC-14, gives the median stone size, D 50, from the flow, the pipe size and the water depth below the outlet, called the tailwater.', to: { e: 1 } },
        { say: 'For 40 cubic feet per second out of a 3 foot pipe, with shallow water below it, the median stone is about 6 inches.', to: { e: 2 } },
        { ask: 'What if the flow doubles?', say: 'The stone grows faster than the flow. Twice the flow needs stones about two and a half times bigger: almost 16 inches.', to: { Q: 80 }, ms: 2600 },
        { ask: 'What if deeper water sits below the outlet?', say: 'Back to 40 cubic feet per second. Tailwater as deep as the pipe cushions the jet, and the stone needed drops to about 2 and a half inches, so the smallest class of riprap will do.', to: { Q: 40, TW: 3 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot at the tip of the jet to change how fast the water leaves the pipe.', explore: 'q', to: { TW: 1.2 } },
        { say: 'The same guidance turns the stone size into a riprap class, and the class gives the pad\'s length and thickness. The guide\'s outfall topic walks through it, along with what to check downstream.', to: { Q: 40 } }
      ],
      claims: [
        [5, function (p, f) { return Math.round(f.D50) === 6; }],
        [6, function (p, f, prev) { return Math.abs(f.D50 / prev.D50 - Math.pow(2, 4 / 3)) < 1e-9 && Math.round(f.D50) === 16; }],
        [7, function (p, f) { return Math.abs(f.D50 - 2.5) < 0.05 && f.cls === 1; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), Dp = p.D * SC, k;
        /* the ground and the ditch, side view */
        s += P(M([[40, OY - Dp - 60], [OX, OY - Dp - 60], [OX, OY + 6], [870, OY + 6], [870, 440], [40, 440]]) + ' Z', 'fill e', p.g);
        s += P(M([[40, OY - Dp - 60], [OX, OY - Dp - 60], [OX, OY + 6], [870, OY + 6]]), 'e thick', p.g, p.g);
        s += P(M([[40, OY], [OX, OY]]) + M([[40, OY - Dp], [OX, OY - Dp]]), 'e', p.g, p.g) + P(M([[40, OY - 2], [OX, OY - 2], [OX, OY - Dp + 2], [40, OY - Dp + 2]]) + ' Z', 'fill b', p.g);
        s += T(110, OY - Dp - 74, 'pipe', 'sm e', p.g);
        var tw = OY + 6 - p.TW * SC;
        s += P(M([[OX, OY + 6], [870, OY + 6], [870, tw], [OX, tw]]) + ' Z', 'fill b', p.g * 0.8) + P(M([[OX, tw], [870, tw]]), 'b', p.g) + T(860, tw - 12, 'tailwater ' + fx(p.TW, 1) + ' ft', 'sm y', p.g, 'end');
        var jx = OX + 60 + f.V * 22;
        s += arrow(OX + 6, OY - Dp / 2, jx, OY - Dp / 2, 'g thick', p.jet);
        for (k = 0; k < 3; k++) s += flow(M([[OX - 140, OY - Dp * (0.25 + 0.25 * k)], [OX + 40 + f.V * 12, OY - Dp * (0.25 + 0.25 * k)]]), 'b', p.jet, t, 8 * f.V);
        s += T(jx + 14, OY - Dp / 2 + 8, fx(f.V, 1) + ' ft/s', 'g', p.jet, 'start');
        /* scour hole */
        var hd = 70 * p.hole;
        if (hd > 1) s += P(M([[OX + 10, OY + 6], [OX + 80, OY + 6 + hd], [OX + 240, OY + 6 + hd * 0.6], [OX + 360, OY + 6]]) + ' Z', 'fill k', p.hole * 0.5) + P(M([[OX + 10, OY + 6], [OX + 80, OY + 6 + hd], [OX + 240, OY + 6 + hd * 0.6], [OX + 360, OY + 6]]), 'r thick', p.hole) + T(OX + 180, OY + 6 + hd + 34, 'scour hole', 'r', p.hole);
        /* the rock pad: stones drawn to scale with the median size */
        if (p.rock > 0.004) {
          var r = Math.max(4, Math.min(26, f.D50 * 1.2)), len = 420, n = Math.floor(len / (2 * r + 3)), rows = Math.max(1, Math.round(28 / (r + 1)));
          for (var j = 0; j < rows; j++) for (k = 0; k < n; k++) s += '<circle class="e" cx="' + r1(OX + 8 + r + k * (2 * r + 3) + (j % 2) * r) + '" cy="' + r1(OY + 6 + r + j * (1.7 * r)) + '" r="' + r1(r) + '"' + (p.rock < 0.999 ? ' opacity="' + p.rock.toFixed(3) + '"' : '') + '/>';
          s += T(OX + len / 2, OY + 112, 'riprap: stones about ' + fx(f.D50, f.D50 < 10 ? 1 : 0) + ' in', 'sm r', p.rock * (p.e >= 1.5 ? 1 : 0)) + T(OX + len / 2, OY + 112, 'riprap', 'sm r', p.rock * (p.e >= 1.5 ? 0 : 1));
        }
        s += eq(p.e, [
          { D: [196, sub('D', '50'), 'r'], eq: [244, '=', 'k'], k: [300, '0.2D', 'e'], lp: [344, '(', 'k'], Q: [368, 'Q', 'b'], sl: [394, '/', 'k'], rt: [452, '√g ' + sup('D', '2.5'), 'e'], rp: [514, sup(')', '4/3'), 'k'], x: [556, '·', 'k'], t: [622, 'D / TW', 'y'] },
          { D: [250, sub('D', '50'), 'r'], eq: [296, '=', 'k'], k: [368, fx(f.D50, 1) + ' in', 'r'], Q: [540, 'Q ' + fx(p.Q, 0) + ' cfs', 'b'], t: [706, 'TW ' + fx(p.TW, 1) + ' ft', 'y'] }
        ], 478);
        return s + grab(this.handles.q.at(p), t, p._h === 'q');
      }
    });
  })();

  /* ===== Step by step through time ===== */
  (function () {
    var AS = 30000, DT = 5;
    function inflow(tm) { return tm <= 30 ? 100 * tm / 30 : tm <= 90 ? 100 * (90 - tm) / 60 : 0; }
    function run(a) {
      var h = 0, S = 0, out = [], pk = 0, pkt = 0, hmax = 0, s, tm, I, O;
      for (s = 0; s <= 240 * 60; s += DT) {
        tm = s / 60; I = inflow(tm); O = 0.6 * a * Math.sqrt(2 * G0 * Math.max(h, 0));
        if (s % 60 === 0) out.push([tm, I, O, h]);
        S = Math.max(0, S + (I - O) * DT); h = S / AS;
        if (O > pk) { pk = O; pkt = tm; } if (h > hmax) hmax = h;
      }
      return { rows: out, Op: pk, tp: pkt, hmax: hmax };
    }
    var cache = {};
    function sim(a) { var k = a.toFixed(3); return cache[k] || (cache[k] = run(a)); }
    function F(p) { var r = sim(p.a), i = Math.max(0, Math.min(240, Math.round(p.tm))), row = r.rows[i]; return { Op: r.Op, tp: r.tp, hmax: r.hmax, I: row[1], O: row[2], h: row[3], rows: r.rows }; }
    var X0 = 400, XS = 1.9, Y0 = 400, YS = 2.8;
    function pt(tm, q) { return [X0 + tm * XS, Y0 - q * YS]; }
    E.add({
      id: 'route',
      init: { g: 0, ax: 0, inf: 0, pond: 0, out: 0, sto: 0, pk: 0, e: 0, tm: 0, a: 2 },
      facts: F,
      read: function (p) { var f = F(p); return p.pond < 0.5 ? [] : [['Time', fx(p.tm, 0) + ' min', 'k'], ['In', fx(f.I, 1) + ' cfs', 'b'], ['Out', fx(f.O, 1) + ' cfs', 'g'], ['Depth in the pond', fx(f.h, 2) + ' ft', 'y']].concat(p.pk > 0.5 ? [['Peak out', fx(f.Op, 1) + ' cfs', 'g'], ['Highest water', fx(f.hmax, 1) + ' ft', 'y']] : []); },
      handles: { a: { at: function (p) { return [300, 380 - p.a * 24]; }, set: function (p, x, y) { p.a = Math.round(Math.max(0.5, Math.min(4, (380 - y) / 24)) * 4) / 4; } } },
      beats: [
        { say: 'A storm\'s runoff arrives at a pond. Here is the inflow over four hours: it climbs to 100 cubic feet per second in half an hour, then tails off.', to: { g: 1, ax: 1, inf: 1 }, ms: 2400 },
        { say: 'At the bottom of the pond is an outlet pipe. How much it lets out depends only on how deep the water stands over it.', to: { pond: 1 } },
        { say: 'So go a small step at a time. In each step, what comes in minus what goes out is what stays, and the pond rises by that much.', to: { tm: 30, out: 1, sto: 1 }, ms: 3600 },
        { say: 'Inflow minus outflow, times the step, is the change in storage. That one line of bookkeeping is called routing.', to: { e: 1 } },
        { say: 'As the pond rises, the outlet pushes harder, so the outflow keeps climbing while the inflow is already falling.', to: { tm: 60 }, ms: 3000 },
        { say: 'The pond fills for as long as more comes in than goes out. The highest water, and the biggest outflow, come at the moment the two curves cross: 24 cubic feet per second, less than a quarter of the peak coming in.', to: { tm: 76, pk: 1, e: 2 }, ms: 2600 },
        { say: 'After that the pond drains slowly, long after the storm has passed.', to: { tm: 240 }, ms: 3600 },
        { ask: 'What if the outlet opening is half again as big?', say: 'More water gets out early, so the pond rises less, to about 5.3 feet instead of 6.2, and lets out more at its peak: 33 cubic feet per second. A pond trades depth for outflow.', to: { a: 3 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot on the outlet to change its size, and watch the outflow curve and the highest water.', explore: 'a', to: { a: 2 } },
        { say: 'Detention ponds are checked exactly this way. SWMM does the same bookkeeping for every pipe, manhole and pond in a network at once, which is how it shows flooding that rises and falls through a storm.', to: {} }
      ],
      claims: [
        [5, function (p, f) { return Math.round(f.Op) === 24 && f.Op < 25 && Math.abs(f.tp - 76) < 1.5; }],
        [7, function (p, f) { return Math.abs(f.hmax - 5.3) < 0.05 && Math.round(f.Op) === 33 && Math.abs(sim(2).hmax - 6.2) < 0.05; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, n = Math.round(p.tm);
        /* the pond, from the side */
        var px0 = 60, px1 = 300, pb = 380, hp = Math.min(220, f.h * 34);
        s += P(M([[px0 - 20, 140], [px0, 140], [px0, pb], [px1, pb], [px1, 140], [px1 + 20, 140]]), 'e thick', p.pond, p.pond);
        s += P(M([[px0 + 2, pb - 2], [px1 - 2, pb - 2], [px1 - 2, pb - hp], [px0 + 2, pb - hp]]) + ' Z', 'fill b', p.pond) + P(M([[px0 + 2, pb - hp], [px1 - 2, pb - hp]]), 'y', p.pond * (hp > 2 ? 1 : 0));
        s += flow(M([[px0 - 30, 110], [px0 + 40, Math.min(pb - hp - 6, 200)]]), 'b', p.pond * cl(f.I / 20), t, 50);
        s += P(M([[px1, pb - 4], [px1 + 60, pb - 4]]) + M([[px1, pb - 4 - p.a * 6], [px1 + 60, pb - 4 - p.a * 6]]), 'e', p.pond) + flow(M([[px1 + 4, pb - 4 - p.a * 3], [px1 + 80, pb - 4 - p.a * 3]]), 'g', p.pond * cl(f.O / 5), t, 30 + f.O * 2);
        s += T((px0 + px1) / 2, pb + 30, 'pond, ' + fx(f.h, 1) + ' ft deep', 'sm y', p.pond) + T(px1 + 40, pb + 30, 'outlet', 'sm g', p.pond);
        /* in and out against time */
        s += P(M([[X0, 90], [X0, Y0], [X0 + 240 * XS + 10, Y0]]), 'm', p.ax) + T(X0 - 6, 78, 'flow, cfs', 'sm m', p.ax, 'start') + T(X0 + 240 * XS, Y0 + 30, 'minutes', 'sm m', p.ax, 'end');
        for (k = 60; k <= 180; k += 60) s += T(X0 + k * XS, Y0 + 30, String(k), 'sm m', p.ax);
        for (k = 50; k <= 100; k += 50) s += T(X0 - 10, Y0 - k * YS + 7, String(k), 'sm m', p.ax, 'end');
        var inP = [], outP = [], area = [];
        f.rows.forEach(function (r) { inP.push(pt(r[0], r[1])); });
        s += P(M(inP), 'b thick', 1, p.inf) + T(pt(30, 100)[0] + 12, pt(30, 100)[1], 'in', 'b', p.inf, 'start');
        for (k = 0; k <= n; k++) { var r = f.rows[k]; outP.push(pt(r[0], r[2])); if (r[1] > r[2]) area.push([r[0], r[1], r[2]]); }
        if (area.length > 1) s += P(M(area.map(function (a) { return pt(a[0], a[1]); }).concat(area.slice().reverse().map(function (a) { return pt(a[0], a[2]); }))) + ' Z', 'fill y', p.sto);
        if (outP.length > 1) s += P(M(outP), 'g thick', p.out);
        var c = pt(p.tm, 0);
        s += P(M([[c[0], Y0], [c[0], 96]]), 'k thin', p.out * (n < 240 ? 1 : 0)) + dot(pt(p.tm, f.O)[0], pt(p.tm, f.O)[1], 5, 'g', p.out);
        var pk = pt(f.tp, f.Op);
        s += dot(pk[0], pk[1], 6, 'g', p.pk) + P(M([[pk[0], Y0], [pk[0], pk[1]]]), 'm dash', p.pk) + T(pk[0] + 12, pk[1] - 12, 'peak out ' + fx(f.Op, 0) + ' cfs', 'g', p.pk, 'start');
        s += T(pt(18, 30)[0], pt(18, 30)[1], 'stored', 'sm y', p.sto * (n > 20 ? 1 : 0));
        s += eq(p.e, [
          { dS: [320, 'ΔS', 'y'], eq: [362, '=', 'k'], lp: [394, '(', 'k'], I: [414, 'I', 'b'], mi: [440, '−', 'k'], O: [466, 'O', 'g'], rp: [490, ')', 'k'], x: [514, '·', 'k'], dt: [544, 'Δt', 'k'] },
          { dS: [220, 'ΔS', 'y'], eq: [262, '=', 'k'], lp: [294, '(', 'k'], I: [314, 'I', 'b'], mi: [340, '−', 'k'], O: [366, 'O', 'g'], rp: [390, ')', 'k'], x: [414, '·', 'k'], dt: [444, 'Δt', 'k'], res: [640, 'peak out ' + fx(f.Op, 0) + ' cfs', 'g'] }
        ], 476);
        return s + grab(this.handles.a.at(p), t, p._h === 'a');
      }
    });
  })();

  /* ===== When gravity cannot help ===== */
  (function () {
    function F(p) { var fill = p.V / p.Qi, empty = p.V / (p.Qp - p.Qi); return { fill: fill / 60, empty: empty / 60, T: (fill + empty) / 60, Vmin: p.Tc * 60 * p.Qp / 4 }; }
    var X0 = 480, XS = 9.2, Y0 = 340, LV = 160;
    function level(p, sec) {   /* water level 0..1 between the off and on marks, pump starting at 1 */
      var fill = p.V / p.Qi, empty = p.V / (p.Qp - p.Qi), c = (sec % (fill + empty));
      return c < empty ? { u: 1 - c / empty, on: true } : { u: (c - empty) / fill, on: false };
    }
    E.add({
      id: 'pump',
      init: { g: 0, well: 0, run: 0, ax: 0, cyc: 0, e: 0, Qi: 10, Qp: 30, V: 4500, Tc: 10 },
      facts: F,
      read: function (p) { var f = F(p); return p.run < 0.5 ? [] : [['Inflow', fx(p.Qi, 0) + ' cfs', 'b'], ['Pump', fx(p.Qp, 0) + ' cfs', 'g'], ['Volume between marks', th(p.V) + ' cu ft', 'y'], ['Fill', fx(f.fill, 1) + ' min', 'b'], ['Empty', fx(f.empty, 1) + ' min', 'g'], ['Cycle', fx(f.T, 1) + ' min', f.T < p.Tc - 0.05 ? 'r' : 'k']]; },
      handles: { qi: { at: function (p) { return [200, 200 + p.Qi * 3.5]; }, set: function (p, x, y) { p.Qi = Math.round(Math.max(2, Math.min(28, (y - 200) / 3.5))); } } },
      beats: [
        { say: 'An underpass dips below everything around it. Water that collects there has no downhill way out, so it has to be pumped up and away.', to: { g: 1 }, ms: 2000 },
        { say: 'The water drains into a pit called the wet well. A float switch starts the pump when the water reaches the top mark, and stops it at the bottom mark.', to: { well: 1 } },
        { say: 'While the pump is off, the well fills at the inflow rate. While it runs, the well empties at the pump rate minus the inflow. Off, on, off, on.', to: { run: 1, ax: 1 }, ms: 2400 },
        { say: 'Every start wears the motor, so the pump maker sets the shortest time allowed between starts. That is the cycle time.', to: { cyc: 1 } },
        { say: 'One cycle is the time to fill plus the time to empty: the volume between the marks over the inflow, plus the volume over the pump rate minus the inflow.', to: { e: 1 } },
        { say: 'Which inflow gives the shortest cycle? Exactly half the pump rate, when filling and emptying take the same time.', to: { Qi: 15 }, ms: 2400 },
        { say: 'At that worst case the cycle is four times the volume over the pump rate. So the volume between the marks must be at least the cycle time times the pump rate, over four. For a 30 cubic feet per second pump and a 10 minute cycle, that is 4,500 cubic feet.', to: { e: 2 } },
        { ask: 'What if far less water is coming in?', say: 'With 5 cubic feet per second arriving, the well takes 15 minutes to fill and 3 to empty: an 18 minute cycle, easy on the motor.', to: { Qi: 5 }, ms: 2400 },
        { say: 'Your turn. Drag the yellow dot on the inflow up and down. The cycle never gets shorter than it does at half the pump rate.', explore: 'qi', to: { Qi: 10 } },
        { say: 'Real stations have several pumps that start one after another, and the cycle time comes from the manufacturer. The guide\'s pump station topic covers the design storm and the rest of the layout.', to: { Qi: 15 } }
      ],
      claims: [
        [5, function (p, f) { return Math.abs(f.T - 10) < 1e-9 && Math.abs(f.fill - f.empty) < 1e-9; }],
        [6, function (p, f) { return Math.abs(f.Vmin - 4500) < 1e-9 && p.V === f.Vmin; }],
        [7, function (p, f) { return Math.abs(f.fill - 15) < 1e-9 && Math.abs(f.empty - 3) < 1e-9 && Math.abs(f.T - 18) < 1e-9; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, sec = t * 40, lv = level(p, sec);
        /* the underpass and the well */
        s += P(M([[40, 120], [130, 120], [200, 190], [270, 120], [380, 120]]), 'e thick', p.g, p.g) + T(200, 96, 'underpass', 'sm e', p.g);
        s += P(M([[110, 250], [110, 440], [310, 440], [310, 250]]), 'e thick', p.well, p.well);
        var top = 290, bot = 420, wl = bot - (bot - top) * (p.run > 0.5 ? lv.u : 0.5);
        s += P(M([[112, 438], [308, 438], [308, wl], [112, wl]]) + ' Z', 'fill b', p.well) + P(M([[112, wl], [308, wl]]), 'b', p.well);
        s += P(M([[100, top], [320, top]]), 'r dash', p.well) + T(328, top + 7, 'on', 'sm r', p.well, 'start') + P(M([[100, bot], [320, bot]]), 'g dash', p.well) + T(328, bot + 7, 'off', 'sm g', p.well, 'start');
        s += arrow(200, 196, 200, 200 + p.Qi * 3.5, 'b thick', p.well) + flow(M([[192, 196], [192, Math.max(200, wl - 4)]]), 'b', p.well, t, 10 + p.Qi * 3) + T(186, 236, 'in', 'sm b', p.well, 'end');
        var on = p.run > 0.5 && lv.on;
        s += P(M([[280, 420], [280, 220], [400, 220]]), 'e', p.well) + flow(M([[280, 410], [280, 224], [396, 224]]), 'g', p.well * (on ? 1 : 0), t, 60) + dot(280, 420, 9, on ? 'g' : 'm', p.well) + T(404, 228, on ? 'pump on' : 'pump off', 'sm ' + (on ? 'g' : 'm'), p.well * p.run, 'start');
        /* level against time */
        s += P(M([[X0, Y0 - LV - 20], [X0, Y0], [X0 + 42 * XS, Y0]]), 'm', p.ax) + T(X0 - 6, Y0 - LV - 32, 'water level', 'sm m', p.ax, 'start') + T(X0 + 42 * XS, Y0 + 28, 'minutes', 'sm m', p.ax, 'end');
        for (k = 10; k <= 30; k += 10) s += T(X0 + k * XS, Y0 + 28, String(k), 'sm m', p.ax);
        var pts = [];
        for (k = 0; k <= 400; k++) { var m = k * 0.1, L = level(p, m * 60); pts.push([X0 + m * XS, Y0 - L.u * LV]); }
        s += P(M(pts), 'b thick', 1, p.ax);
        var nowm = (sec / 60) % 40;
        s += dot(X0 + nowm * XS, Y0 - lv.u * LV, 5, 'y', p.ax);
        var c0 = f.empty * XS + X0, c1 = c0 + f.T * XS;
        s += P(M([[c0, Y0 + 44], [c1, Y0 + 44]]) + M([[c0, Y0 + 36], [c0, Y0 + 52]]) + M([[c1, Y0 + 36], [c1, Y0 + 52]]), f.T < p.Tc - 0.05 ? 'r' : 'y', p.cyc) + T((c0 + c1) / 2, Y0 + 74, 'one cycle: ' + fx(f.T, 1) + ' min', 'sm ' + (f.T < p.Tc - 0.05 ? 'r' : 'y'), p.cyc);
        s += eq(p.e, [
          { T: [290, 'cycle', 'y'], eq: [352, '=', 'k'], a: [424, 'V / ' + sub('Q', 'in'), 'b'], pl: [500, '+', 'k'], b: [628, 'V / (' + sub('Q', 'pump') + ' − ' + sub('Q', 'in') + ')', 'g'] },
          { T: [270, 'V', 'y'], eq: [310, '≥', 'k'], a: [430, 'cycle × ' + sub('Q', 'pump'), 'g'], pl: [568, '/ 4', 'k'], b: [700, '= ' + th(f.Vmin) + ' cu ft', 'y'] }
        ], 476);
        return s + grab(this.handles.qi.at(p), t, p._h === 'qi');
      }
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
