/* Essence of Hydraulics, course: Crossings and streams. All inputs are made up for teaching. */
(function (root) {
  'use strict';
  var E = root.Essence || (typeof require === 'function' ? require('./essence.js') : null), K = E.kit;
  var Deep = root.GuideDeep || (typeof require === 'function' ? require('../guide/deep.js') : null);
  var P = K.P, T = K.T, M = K.M, arrow = K.arrow, flow = K.flow, dot = K.dot, grab = K.grab, sup = K.sup, sub = K.sub, eq = K.eq, cl = K.cl, r1 = K.r1, fx = K.fx, th = K.th, G0 = K.G0;

  (function () {
  /* the numbers behind the drawing (same formulas as GuideDeep.calc) */
  var FACTS = function (p) { var A = p.D * p.D, v = p.Q / (0.5 * A), h = v * v / (2 * G0); return { A: A, h: h, HW: p.D / 2 + h, V: p.Q / A, over: p.D / 2 + h > p.road }; };

  /* ===== Culvert headwater ===== */
  E.add({
    id: 'culvert',
    init: { g: 0, wa: 0, hw: 0, hm: 0, lim: 0, jet: 0, e: 0, Q: 40, D: 5, road: 9 },
    facts: function (p) { return FACTS(p); },
    read: function (p) { var f = FACTS(p); return p.hw < 0.5 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Box', fx(p.D, 0) + ' ft by ' + fx(p.D, 0) + ' ft', 'e'], ['Headwater', fx(f.HW, 1) + ' ft', 'y'], f.over ? ['Over the road', 'by ' + fx(f.HW - p.road, 1) + ' ft', 'r'] : ['Below the road', fx(p.road - f.HW, 1) + ' ft', 'g']].concat(p.jet > 0.5 ? [['Speed in the box', fx(f.V, 1) + ' ft/s', 'g']] : []); },
    handles: { pool: { at: function (p) { return [170, 420 - 30 * Math.min(FACTS(p).HW, 9.6)]; }, set: function (p, x, y) {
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
      var s = '', t = p._t || 0, f = FACTS(p), by = 420, sc = 30, hwv = Math.min(f.HW, p.road + 0.6), top = by - p.road * sc, Dp = p.D * sc, wy = by - hwv * sc, dn = 1 + p.Q / 250;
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
  })();

  /* ===== Outlet control ===== */
  (function () {
    var BY = 400, SC = 34, X0 = 340, X1 = 620, L = 100, S = 0.01, KE = 0.5;
    function F(p) {
      var A = p.D * p.D, R = p.D / 4, V = p.Q / A, hv = V * V / (2 * G0), kf = 29 * p.n * p.n * L / Math.pow(R, 4 / 3);
      var dc = Math.pow(Math.pow(p.Q / p.D, 2) / G0, 1 / 3), ho = Math.max(p.TW, (dc + p.D) / 2);
      var H = (1 + KE + kf) * hv, HWo = ho + H - L * S, HWi = p.D / 2 + Math.pow(p.Q / (0.5 * A), 2) / (2 * G0);
      return { A: A, V: V, hv: hv, kf: kf, ho: ho, H: H, HWo: HWo, HWi: HWi, HW: Math.max(HWo, HWi), outlet: HWo > HWi };
    }
    function Y(el) { return BY - el * SC; }
    E.add({
      id: 'outlet',
      init: { g: 0, wa: 0, tw: 0, loss: 0, cmp: 0, e: 0, Q: 300, D: 6, n: 0.012, TW: 3 },
      facts: F,
      read: function (p) { var f = F(p); return p.tw < 0.5 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Box', fx(p.D, 0) + ' by ' + fx(p.D, 0) + ' ft, 100 ft long', 'e'], ['Tailwater', fx(p.TW, 1) + ' ft', 'y']].concat(p.loss > 0.5 ? [['Losses', fx(f.H, 1) + ' ft', 'r'], ['Outlet control HW', fx(f.HWo, 1) + ' ft', 'y']] : []).concat(p.cmp > 0.5 ? [['Inlet control HW', fx(f.HWi, 1) + ' ft', 'y'], ['Governs', f.outlet ? 'outlet' : 'inlet', 'g']] : []); },
      handles: { tw: { at: function (p) { return [790, Y(-1 + p.TW)]; }, set: function (p, x, y) { p.TW = Math.round(Math.max(2, Math.min(10, (Y(-1) - y) / SC)) * 10) / 10; } } },
      beats: [
        { say: 'In the culvert chapter the entrance was the bottleneck. Sometimes the trouble is at the other end.', to: { g: 1 }, ms: 2000 },
        { say: 'Here is the same kind of box from the side: six feet square, a hundred feet long, falling one foot from end to end.', to: { wa: 1 } },
        { say: 'Now the creek below is high. Its water stands seven feet deep at the outlet, over the top of the box, and the whole barrel runs full.', to: { TW: 7, tw: 1 }, ms: 2600 },
        { say: 'Water still has to get out. So the pool upstream must stand higher than the tailwater by everything the trip costs.', to: { loss: 1, e: 1 } },
        { say: 'The trip costs three things, each a share of the velocity head, V squared over 2g: squeezing in at the entrance, rubbing along the barrel, and the speed thrown away at the exit.', to: { e: 2 } },
        { say: 'Here that adds up to almost two feet. Seven feet of tailwater, plus the losses, minus the one foot the barrel falls, puts the pool near 7.9 feet.', to: { e: 3 } },
        { say: 'The entrance alone would only need about 7.3 feet. The pool has to satisfy both ends, so the higher answer wins. This culvert is in outlet control.', to: { cmp: 1 } },
        { ask: 'What if the creek below is a foot lower?', say: 'With six feet of tailwater the outlet only asks for about 6.9 feet. Now the entrance is the higher of the two, and the culvert is back in inlet control.', to: { TW: 6 }, ms: 2400 },
        { ask: 'What if the barrel is corrugated metal instead of concrete?', say: 'Back to seven feet of tailwater. The rough walls double the roughness, the rubbing loss grows four times, and the pool climbs to about 8.7 feet.', to: { TW: 7, n: 0.024 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot on the downstream water and watch which end takes over.', explore: 'tw', to: { n: 0.012 } },
        { say: 'HY-8 does exactly this for every flow: it works out the inlet answer and the outlet answer, then reports the higher. That is why a culvert report always says which control governs.', to: { TW: 7 } }
      ],
      claims: [
        [5, function (p, f) { return f.outlet && Math.abs(f.HWo - 7.9) < 0.05 && Math.abs(f.H - 1.9) < 0.1; }],
        [6, function (p, f) { return f.outlet && Math.abs(f.HWi - 7.3) < 0.05; }],
        [7, function (p, f) { return !f.outlet && Math.abs(f.HWo - 6.9) < 0.05; }],
        [8, function (p, f, prev) { return f.outlet && Math.abs(f.HWo - 8.7) < 0.05 && Math.abs(f.kf / prev.kf - 4) < 1e-9; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), top = Y(p.D), dtop = Y(-1 + p.D), road = Y(9.6), pool = Y(Math.min(f.HW, 10.3)), twy = Y(-1 + p.TW);
        var show = p.loss > 0.004 || p.cmp > 0.004 ? f.HW : Math.min(f.HWi, 10);
        pool = Y(Math.min(show, 10.3));
        /* water: pool, barrel, tailwater */
        s += P(M([[40, Y(0)], [X0, Y(0)], [X0, pool], [40, pool]]) + ' Z', 'fill b', p.wa) + P(M([[40, pool], [X0, pool]]), 'b', p.wa);
        s += P(M([[X0, Y(0)], [X1, Y(-1)], [X1, dtop], [X0, top]]) + ' Z', 'fill b', p.wa);
        s += P(M([[X1, Y(-1)], [870, Y(-1)], [870, twy], [X1, twy]]) + ' Z', 'fill b', p.wa * (0.3 + 0.7 * p.tw)) + P(M([[X1, twy], [870, twy]]), 'b', p.wa);
        s += flow(M([[X0 + 10, (Y(0) + top) / 2], [X1 - 10, (Y(-1) + dtop) / 2]]), 'b', p.wa, t, 6 + f.V * 4);
        /* embankment and barrel */
        s += P(M([[X0, top], [X0 + 60, road], [X1 - 60, road], [X1, dtop]]) + ' Z', 'fill e', p.g) + P(M([[X0, top], [X0 + 60, road], [X1 - 60, road], [X1, dtop]]), 'e thick', p.g, p.g);
        s += P(M([[30, Y(0)], [X0, Y(0)], [X1, Y(-1)], [880, Y(-1)]]), 'e thick', p.g, p.g) + P(M([[X0, top], [X1, dtop]]), 'e thick', p.g, p.g) + P(M([[X0, Y(0)], [X0, top]]) + M([[X1, Y(-1)], [X1, dtop]]), 'e', p.g, p.g);
        s += T(450, road - 12, 'road', 'sm e', p.g) + T(450, (Y(-0.5) + Y(p.D - 0.5)) / 2 + 30, 'barrel: 100 ft, falls 1 ft', 'sm k', p.wa);
        s += T(845, twy - 12, 'tailwater', 'sm y', p.tw, 'end');
        /* the losses, stacked from the tailwater level up to the pool */
        if (p.loss > 0.004) {
          var base = Y(-1 + f.ho), parts = [['exit', f.hv], ['entrance', KE * f.hv], ['friction', f.kf * f.hv]], y = base, ly = base + 4, k;
          s += P(M([[250, base], [870, base]]), 'y dash', p.loss * 0.7);
          for (k = 0; k < 3; k++) {
            var h = parts[k][1] * SC;
            s += P(M([[310, y], [310, y - h]]), 'r thick', p.loss) + P(M([[300, y - h], [320, y - h]]), 'r', p.loss);
            ly = Math.min(ly - 20, y - h / 2 + 5); if (k === 0) ly = y - h / 2 + 5;
            s += T(294, ly, parts[k][0], 'sm r', p.loss * (p.e >= 1.8 ? 1 : 0), 'end');
            y -= h;
          }
          s += T(294, (base + y) / 2 + 5, 'losses', 'r', p.loss * (p.e >= 1.8 ? 0 : 1), 'end');
        }
        /* inlet control level, for comparison */
        s += P(M([[40, Y(f.HWi)], [226, Y(f.HWi)]]), 'g dash', p.cmp) + T(70, Y(f.HWi) + (f.outlet ? 22 : -10), 'entrance alone ' + fx(f.HWi, 1) + ' ft', 'sm g', p.cmp, 'start');
        s += T(70, pool - 12, (f.outlet ? 'outlet' : 'inlet') + ' control: ' + fx(f.HW, 1) + ' ft', 'sm y', p.cmp * (f.outlet ? 1 : 0), 'start');
        s += P(M([[52, Y(0)], [52, pool]]) + M([[44, pool], [60, pool]]) + M([[44, Y(0)], [60, Y(0)]]), 'y', p.wa) + T(40, (Y(0) + pool) / 2 + 6, 'HW', 'y', p.wa * (p.cmp > 0.5 ? 0 : 1), 'end');
        s += eq(p.e, [
          { hw: [290, 'pool', 'y'], eq: [350, '=', 'k'], tw: [430, 'tailwater', 'y'], pl: [514, '+', 'k'], H: [566, 'losses', 'r'], mi: [620, '−', 'k'], ls: [680, 'fall', 'e'] },
          { hw: [200, 'HW', 'y'], eq: [244, '=', 'k'], tw: [286, 'TW', 'y'], pl: [322, '+', 'k'], H: [478, '(1 + ' + sub('k', 'e') + ' + ' + sub('k', 'f') + ') ' + sup('V', '2') + '/2g', 'r'], mi: [628, '−', 'k'], ls: [668, 'LS', 'e'] },
          { hw: [250, 'HW', 'y'], eq: [298, '=', 'k'], tw: [350, fx(f.ho, 1), 'y'], pl: [398, '+', 'k'], H: [446, fx(f.H, 2), 'r'], mi: [496, '−', 'k'], ls: [536, '1.0', 'e'], r: [640, '= ' + fx(f.HWo, 1) + ' ft', 'y'] }
        ], 478);
        return s + grab(this.handles.tw.at(p), t, p._h === 'tw');
      }
    });
  })();

  /* ===== Bridge backwater ===== */
  (function () {
    var TOP = 50, WID = 240, MID = 170, XA = 420, XB = 480, PY = 404, KR = 50;
    function F(p) { var r = Deep.calc.backwater({ Q: p.Q, An: p.An, Ab: p.Ab, Ab2: p.Ab }); return { Vn: r.Vn, Vb: r.Vb, hn: r.hn, hb: r.hb, dh: r.dh }; }
    function gap(p) { return WID * p.Ab / p.An; }
    E.add({
      id: 'bridge',
      init: { g: 0, wa: 0, sp: 0, emb: 0, e: 0, rise: 0, lim: 0, Q: 12000, An: 4000, Ab: 4000 },
      facts: F,
      read: function (p) { var f = F(p); return p.sp < 0.5 ? [] : [['Flow Q', th(p.Q) + ' cfs', 'b'], ['Floodplain speed', fx(f.Vn, 1) + ' ft/s', 'g']].concat(p.emb > 0.5 ? [['Bridge opening', th(p.Ab) + ' sq ft', 'e'], ['Speed under the bridge', fx(f.Vb, 1) + ' ft/s', 'g']] : []).concat(p.rise > 0.5 ? [['Rise upstream', 'about ' + fx(f.dh, 2) + ' ft', 'y']] : []); },
      handles: { gap: { at: function (p) { return [XB + 14, MID + gap(p) / 2]; }, set: function (p, x, y) { var g = Math.max(50, Math.min(WID, 2 * (y - MID))); p.Ab = Math.round(p.An * g / WID / 100) * 100; } } },
      beats: [
        { say: 'A river in flood does not stay in its channel. It spreads across the whole floodplain: here about 4,000 square feet of moving water.', to: { g: 1, wa: 1 }, ms: 2200 },
        { say: 'Spread that wide, it moves slowly. Twelve thousand cubic feet per second through 4,000 square feet is 3 feet per second.', to: { sp: 1 } },
        { say: 'Now build the road. Its embankment blocks most of the floodplain and leaves a bridge opening with half the area.', to: { emb: 1, Ab: 2000 }, ms: 2600 },
        { say: 'The same water has to pass through half the room, so it must go twice as fast: 6 feet per second.', to: { e: 1 } },
        { say: 'Speeding up takes energy. The energy tied up in speed is the velocity head, V squared over 2g: about 0.14 feet at 3 feet per second, and 0.56 feet at 6.', to: { e: 2 } },
        { say: 'The only place the river can find that energy is height. So the water piles up upstream of the bridge, by roughly the difference: about 0.4 feet.', to: { e: 3, rise: 1 }, ms: 2400 },
        { ask: 'What if the bridge is longer?', say: 'Open it to 3,000 square feet. The water only speeds up to 4 feet per second, and the rise drops to about a tenth of a foot.', to: { Ab: 3000 }, ms: 2400 },
        { ask: 'What if the flood is bigger?', say: 'Back to the short bridge, with 18,000 cubic feet per second. Speeds grow by half, velocity heads more than double, and the rise nears a foot.', to: { Q: 18000, Ab: 2000 }, ms: 2400 },
        { say: 'The bridge itself has to stay clear of that higher water, with extra room for floating drift. That space under the beams is the freeboard.', to: { lim: 1, Q: 12000 } },
        { say: 'Your turn. Drag the yellow dot to make the bridge opening wider or narrower, and watch the water upstream.', explore: 'gap', to: {} },
        { say: 'This is only a feel for the size of the answer. Real backwater adds the losses as the flow squeezes in and spreads out again, which is why bridges are modeled in HEC-RAS.', to: { Ab: 2000 } }
      ],
      claims: [
        [1, function (p, f) { return Math.abs(f.Vn - 3) < 1e-9; }],
        [3, function (p, f) { return Math.abs(f.Vb - 6) < 1e-9 && p.Ab * 2 === p.An; }],
        [4, function (p, f) { return Math.abs(f.hn - 0.14) < 0.005 && Math.abs(f.hb - 0.56) < 0.005; }],
        [5, function (p, f) { return Math.abs(f.dh - 0.42) < 0.01; }],
        [6, function (p, f) { return Math.abs(f.Vb - 4) < 1e-9 && Math.abs(f.dh - 0.11) < 0.01; }],
        [7, function (p, f, prev) { var q = F({ Q: 12000, An: 4000, Ab: 2000 }); return Math.abs(f.Vn / q.Vn - 1.5) < 1e-9 && f.hb / q.hb > 2 && f.dh > 0.9 && f.dh < 1; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), G = gap(p), ga = MID - G / 2, gb = MID + G / 2, BOT = TOP + WID, k;
        /* plan view: the floodplain, flow left to right */
        s += P(M([[40, TOP], [860, TOP], [860, BOT], [40, BOT]]) + ' Z', 'fill b', p.wa * 0.8);
        s += P(M([[40, TOP], [860, TOP]]) + M([[40, BOT], [860, BOT]]), 'e thick', p.g, p.g);
        s += P('M40 ' + (MID - 18) + ' C 300 ' + (MID - 34) + ' 600 ' + (MID - 4) + ' 860 ' + (MID - 18) + ' M40 ' + (MID + 18) + ' C 300 ' + (MID + 2) + ' 600 ' + (MID + 32) + ' 860 ' + (MID + 18), 'e', p.g * 0.6, p.g);
        s += T(60, TOP - 14, 'floodplain, seen from above', 'sm e', p.g, 'start') + T(850, MID - 30, 'channel', 'sm e', p.g * 0.7, 'end');
        /* the embankment with its opening */
        s += P(M([[XA, TOP - 8], [XB, TOP - 8], [XB, ga], [XA, ga]]) + ' Z' + M([[XA, gb], [XB, gb], [XB, BOT + 8], [XA, BOT + 8]]) + ' Z', 'fill e', p.emb) + P(M([[XA, TOP - 8], [XB, TOP - 8], [XB, ga], [XA, ga]]) + ' Z' + M([[XA, gb], [XB, gb], [XB, BOT + 8], [XA, BOT + 8]]) + ' Z', 'e thick', p.emb);
        s += T(XB + 12, TOP - 14, 'road embankment', 'sm e', p.emb, 'start') + P(M([[XA, ga], [XB, ga]]) + M([[XA, gb], [XB, gb]]), 'e', p.emb);
        /* streamlines that squeeze into the opening and spread out again */
        for (k = 0; k < 7; k++) {
          var y0 = TOP + WID * (k + 0.5) / 7, yg = MID + (G * 0.9) * ((k + 0.5) / 7 - 0.5), sq = p.emb;
          var yo = y0 + (yg - y0) * sq;
          s += flow('M40 ' + r1(y0) + ' C 260 ' + r1(y0) + ' 330 ' + r1(yo) + ' ' + (XA - 6) + ' ' + r1(yo), 'b', p.wa, t, 8 * f.Vn);
          s += flow('M' + (XA - 6) + ' ' + r1(yo) + ' L' + (XB + 6) + ' ' + r1(yo), 'b', p.wa, t, 8 * (sq > 0.5 ? f.Vb : f.Vn));
          s += flow('M' + (XB + 6) + ' ' + r1(yo) + ' C 570 ' + r1(yo) + ' 660 ' + r1(y0) + ' 860 ' + r1(y0), 'b', p.wa, t, 8 * f.Vn);
        }
        s += T(180, BOT + 34, fx(f.Vn, 1) + ' ft/s', 'g', p.sp) + T(740, BOT + 34, fx(f.Vn, 1) + ' ft/s', 'g', p.sp);
        s += T(450, BOT + 34, fx(p.emb > 0.5 ? f.Vb : f.Vn, 1) + ' ft/s through the bridge', 'g', p.sp * p.emb);
        /* side strip: the water surface along the flow, heights stretched */
        var rr = f.dh * KR * p.rise, dip = Math.min(40, (f.hb - f.hn) * KR * 0.8) * p.rise;
        s += P(M([[40, PY], [860, PY]]), 'm dash', p.rise) + T(860, PY + 22, 'level with no bridge', 'sm m', p.rise, 'end');
        s += P('M40 ' + r1(PY - rr) + ' L' + (XA - 40) + ' ' + r1(PY - rr) + ' C ' + (XA - 6) + ' ' + r1(PY - rr) + ' ' + (XA + 10) + ' ' + r1(PY + dip) + ' ' + (XB + 20) + ' ' + r1(PY + dip) + ' C ' + (XB + 60) + ' ' + r1(PY + dip) + ' ' + (XB + 70) + ' ' + PY + ' ' + (XB + 120) + ' ' + PY + ' L860 ' + PY, 'b thick', p.rise);
        s += P(M([[120, PY], [120, PY - rr]]), 'y', p.rise) + T(134, PY - rr - 10, 'rise ' + fx(f.dh, 2) + ' ft', 'y', p.rise, 'start');
        s += T(60, PY + 22, 'water surface along the flow (heights stretched)', 'sm m', p.rise, 'start');
        var lc = PY - 42;
        s += P(M([[XA - 30, lc - 16], [XB + 30, lc - 16], [XB + 30, lc], [XA - 30, lc]]) + ' Z', 'fill e', p.lim) + P(M([[XA - 30, lc - 16], [XB + 30, lc - 16], [XB + 30, lc], [XA - 30, lc]]) + ' Z', 'e', p.lim);
        s += P(M([[XA - 30, lc + 2], [XA - 30, PY - rr]]), 'r', p.lim) + T(XA - 40, lc + 4, 'freeboard', 'sm r', p.lim, 'end') + T(XB + 40, lc - 2, 'bridge beams', 'sm e', p.lim, 'start');
        s += eq(p.e, [
          { V: [370, 'V', 'g'], eq: [408, '=', 'k'], Q: [446, 'Q', 'b'], sl: [474, '/', 'k'], A: [500, 'A', 'e'] },
          { V: [300, sub('h', 'v'), 'y'], eq: [340, '=', 'k'], Q: [390, sup('V', '2'), 'g'], sl: [430, '/', 'k'], A: [462, '2g', 'k'], n: [620, fx(f.hn, 2) + ' → ' + fx(f.hb, 2) + ' ft', 'y'] },
          { V: [270, 'rise', 'y'], eq: [316, '≈', 'k'], Q: [372, fx(f.hb, 2), 'y'], sl: [416, '−', 'k'], A: [460, fx(f.hn, 2), 'y'], n: [560, '= ' + fx(f.dh, 2) + ' ft', 'y'] }
        ], 478);
        return s + grab(this.handles.gap.at(p), t, p._h === 'gap');
      }
    });
  })();

  /* ===== Contraction scour ===== */
  (function () {
    var WS = 130, SC = 10, CX = 450, XS = 1, GX = 830, GY = 420, GS = 28;
    function F(p) {
      var q = p.Q / p.W, y2 = Math.max(p.y0, q / p.Vc), y = p.y0 + p.dig * (y2 - p.y0);
      return { q: q, V0: q / p.y0, y2: y2, ys: y2 - p.y0, y: y, V: q / y };
    }
    E.add({
      id: 'scour',
      init: { g: 0, wa: 0, sp: 0, lim: 0, dig: 0, e: 0, fnd: 0, Q: 12000, W: 200, y0: 10, Vc: 3 },
      facts: F,
      read: function (p) { var f = F(p); return p.sp < 0.5 ? [] : [['Flow Q', th(p.Q) + ' cfs', 'b'], ['Opening', fx(p.W, 0) + ' ft wide', 'e'], ['Speed now', fx(f.V, 1) + ' ft/s', 'g']].concat(p.lim > 0.5 ? [['Bed can stand', fx(p.Vc, 0) + ' ft/s', 'r']] : []).concat(p.dig > 0.5 ? [['Depth', fx(f.y, 1) + ' ft', 'y'], ['Bed drops', fx(f.y - p.y0, 1) + ' ft', 'r']] : []); },
      handles: { w: { at: function (p) { return [CX + p.W * XS, WS - 40]; }, set: function (p, x) { p.W = Math.round(Math.max(150, Math.min(340, (x - CX) / XS)) / 10) * 10; } } },
      beats: [
        { say: 'In the bridge chapter, the flood had to speed up to squeeze through the opening. Now look at what that fast water does to the ground beneath it.', to: { g: 1, wa: 1 }, ms: 2200 },
        { say: 'This is the opening seen from downstream: 200 feet wide, water 10 feet deep, carrying 12,000 cubic feet per second. That is 6 feet per second.', to: { sp: 1 } },
        { say: 'The riverbed is coarse sand, which starts to move at about 3 feet per second. Faster than that, the water picks it up and carries it away.', to: { lim: 1 } },
        { say: 'So the water digs. And as the hole gets deeper, the same flow passes through more area, so it slows down.', to: { dig: 1 }, ms: 4200 },
        { say: 'Each foot of the opening carries the flow divided by the width: 60 cubic feet per second. Depth times speed has to equal that.', to: { e: 1 } },
        { say: 'Digging stops when the speed has dropped to what the bed can stand. So 60 divided by 3 gives 20 feet of depth: the bed drops 10 feet.', to: { e: 2 } },
        { ask: 'What if the bridge is longer?', say: 'Make the opening 300 feet. Each foot carries only 40 cubic feet per second, the water needs about 13 feet of depth, and the bed drops only about 3 feet.', to: { W: 300 }, ms: 2800 },
        { ask: 'What if the bed is gravel?', say: 'Back to 200 feet, on a gravel bed that holds until 5 feet per second. Sixty divided by 5 is 12 feet, so the bed drops only 2 feet.', to: { W: 200, Vc: 5 }, ms: 2800 },
        { say: 'Back on sand. The foundations have to reach well below the bottom of that hole, or the bridge ends up standing on nothing.', to: { Vc: 3, fnd: 1 }, ms: 2400 },
        { say: 'Your turn. Drag the yellow dot on the right abutment to make the opening wider or narrower.', explore: 'w', to: {} },
        { say: 'This is the core idea of contraction scour. HEC-18 builds on it with the real grain size and with sand carried in from upstream, then adds the scour around each pier and abutment.', to: { W: 200 } }
      ],
      claims: [
        [1, function (p, f) { return Math.abs(f.V0 - 6) < 1e-9; }],
        [3, function (p, f) { return Math.abs(f.V - p.Vc) < 1e-9; }],
        [5, function (p, f) { return f.q === 60 && f.y2 === 20 && f.ys === 10; }],
        [6, function (p, f) { return f.q === 40 && Math.round(f.y2) === 13 && Math.round(f.ys) === 3; }],
        [7, function (p, f) { return Math.abs(f.y2 - 12) < 1e-9 && Math.abs(f.ys - 2) < 1e-9; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), xl = CX - p.W * XS, xr = CX + p.W * XS, bed0 = WS + p.y0 * SC, bed = WS + f.y * SC, deck = WS - 40;
        /* the ground under the embankments and the loose bed in the opening */
        s += P(M([[30, deck + 26], [xl, deck + 26], [xl, bed0], [xl + 30, bed], [xr - 30, bed], [xr, bed0], [xr, deck + 26], [870, deck + 26], [870, 444], [30, 444]]) + ' Z', 'fill e', p.g);
        s += P(M([[xl + 30, bed], [xr - 30, bed]]), 'e thick', p.g, p.g);
        s += P(M([[xl, deck + 26], [xl, bed0], [xl + 30, bed]]) + M([[xr - 30, bed], [xr, bed0], [xr, deck + 26]]), 'e thick', p.g, p.g);
        s += P(M([[xl, deck], [xr, deck], [xr, deck + 14], [xl, deck + 14]]) + ' Z', 'fill e', p.g) + P(M([[xl - 20, deck], [xr + 20, deck]]), 'e thick', p.g, p.g) + T(CX, deck - 12, 'bridge, seen from downstream', 'sm e', p.g);
        if (p.dig > 0.02) s += P(M([[xl + 30, bed0], [xr - 30, bed0]]), 'm dash', p.dig) + T(xl + 40, bed0 - 8, 'original bed', 'sm m', p.dig, 'start') + T((CX - 40 + xl + 30) / 2, bed + 30, 'scour hole', 'r', p.dig * cl((f.y - p.y0) / 1.5));
        /* foundations */
        s += P(M([[xl - 4, deck + 14], [xl - 4, 440]]) + M([[xr + 4, deck + 14], [xr + 4, 440]]) + M([[CX - 40, deck + 14], [CX - 40, 440]]) + M([[CX + 40, deck + 14], [CX + 40, 440]]), 'e thick', p.fnd, p.fnd) + T(CX + 52, 434, 'foundations', 'sm e', p.fnd, 'start');
        /* the water */
        s += P(M([[xl, WS], [xr, WS], [xr, bed0], [xr - 30, bed], [xl + 30, bed], [xl, bed0]]) + ' Z', 'fill b', p.wa) + P(M([[xl, WS], [xr, WS]]), 'b', p.wa);
        s += P(M([[xr - 50, WS], [xr - 50, bed]]) + M([[xr - 58, bed], [xr - 42, bed]]), 'y', p.sp) + T(xr - 62, (WS + bed) / 2 + 6, fx(f.y, 1) + ' ft deep', 'y', p.sp, 'end');
        for (var k = 0; k < 9 && p.wa > 0.004; k++) { var cx = xl + (k + 0.5) * (xr - xl) / 9, cy = WS + 20 + ((k * 37) % 5) * (bed - WS - 40) / 5; s += '<circle class="b" cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(4 + 1.5 * f.V * (0.6 + 0.4 * Math.sin(t * f.V + k))) + '"' + (p.wa < 0.999 ? ' opacity="' + p.wa.toFixed(3) + '"' : '') + '/>'; }
        /* the speed gauge */
        s += P(M([[GX - 14, GY], [GX + 14, GY], [GX + 14, GY - f.V * GS], [GX - 14, GY - f.V * GS]]) + ' Z', 'fill g', p.sp) + P(M([[GX - 14, GY], [GX + 14, GY], [GX + 14, GY - f.V * GS], [GX - 14, GY - f.V * GS]]) + ' Z', 'g', p.sp);
        s += T(GX, GY + 22, 'speed', 'sm g', p.sp) + T(GX, GY - f.V * GS - 10, fx(f.V, 1), 'g', p.sp);
        s += P(M([[GX - 26, GY - p.Vc * GS], [GX + 26, GY - p.Vc * GS]]), 'r thick', p.lim) + T(GX - 30, GY - p.Vc * GS + 5, 'bed moves', 'sm r', p.lim, 'end');
        s += eq(p.e, [
          { q: [330, 'q', 'b'], eq: [372, '=', 'k'], y: [412, 'y', 'y'], x: [440, '·', 'k'], V: [468, 'V', 'g'], n: [660, 'q = ' + th(p.Q) + ' / ' + fx(p.W, 0) + ' = ' + fx(f.q, 0), 'b'] },
          { y: [300, sub('y', '2'), 'y'], eq: [342, '=', 'k'], q: [384, 'q', 'b'], x: [412, '/', 'k'], V: [446, sub('V', 'c'), 'r'], n: [600, '= ' + fx(f.q, 0) + ' / ' + fx(p.Vc, 0) + ' = ' + fx(f.y2, 1) + ' ft', 'y'] }
        ], 478);
        return s + grab(this.handles.w.at(p), t, p._h === 'w');
      }
    });
  })();

  /* ===== Standard step ===== */
  (function () {
    var Q = 1000, B = 50, S0 = 0.002, LEN = 4000, DX = 250, X0 = 60, X1 = 840, BY = 430, SC = 26, ZS = 0.5;  /* the bed slope is drawn at half height so the depths stay readable */
    function hyd(y, n) { var A = B * y, R = A / (B + 2 * y), V = Q / A; return { V: V, hv: V * V / (2 * G0), Sf: Math.pow(n * V / (1.486 * Math.pow(R, 2 / 3)), 2) }; }
    function normal(n) { var lo = 0.5, hi = 30, m, k; for (k = 0; k < 80; k++) { m = (lo + hi) / 2; if (hyd(m, n).Sf > S0) lo = m; else hi = m; } return m; }
    /* walk upstream one section at a time: find the upstream depth that balances energy with the friction lost on the way */
    function walk(start, n) {
      var out = [{ x: 0, y: start, z: 0 }], i, k;
      for (i = 1; i * DX <= LEN; i++) {
        var d = out[i - 1], hd = hyd(d.y, n), z = i * DX * S0, lo = 0.3, hi = 30, m;
        for (k = 0; k < 80; k++) { m = (lo + hi) / 2; var hu = hyd(m, n), bal = (z + m + hu.hv) - (d.z + d.y + hd.hv + DX * (hu.Sf + hd.Sf) / 2); if (bal < 0) lo = m; else hi = m; }
        out.push({ x: i * DX, y: m, z: z });
      }
      return out;
    }
    function F(p) {
      var yn = normal(p.n), a = walk(p.start, p.n), b = walk(p.start + 2, p.n), up = a[a.length - 1], upb = b[b.length - 1];
      return { yn: yn, prof: a, up: up.y, diffUp: upb.y - up.y, yc: Math.pow(Math.pow(Q / B, 2) / G0, 1 / 3), mid: a[8].y };
    }
    function X(x) { return X1 - x / LEN * (X1 - X0); }
    function Y(el) { return BY - el * SC; }
    function Z(z) { return z * ZS; }
    E.add({
      id: 'step',
      init: { g: 0, wa: 0, nd: 0, dn: 0, sec: 0, e: 0, prog: 0, lo: 0, n: 0.035, start: 9 },
      facts: F,
      read: function (p) { var f = F(p); return p.wa < 0.5 ? [] : [['Flow Q', th(Q) + ' cfs', 'b'], ['Normal depth', fx(f.yn, 1) + ' ft', 'm']].concat(p.dn > 0.5 ? [['Depth at the river', fx(p.start, 1) + ' ft', 'y']] : []).concat(p.prog > 0.5 ? [['Depth 4,000 ft upstream', fx(f.up, 2) + ' ft', 'b']] : []); },
      handles: { start: { at: function (p) { return [X1, Y(p.start)]; }, set: function (p, x, y) { p.start = Math.round(Math.max(3, Math.min(11, (BY - y) / SC)) * 10) / 10; } } },
      beats: [
        { say: 'A creek carries a steady flood flow down a long, gentle reach. Far from anything else, it settles at one depth, the normal depth from the ditch chapter.', to: { g: 1, wa: 1, nd: 1 }, ms: 2400 },
        { say: 'But at its lower end it meets a river that is already high. The river holds the water 9 feet deep at the mouth of the creek.', to: { dn: 1 } },
        { say: 'Between the two, the water surface bends. To find its shape, cut the creek into cross sections, here every 250 feet, and work upstream one gap at a time.', to: { sec: 1 } },
        { say: 'Across each gap the energy must balance: the energy upstream equals the energy downstream plus what friction took on the way.', to: { e: 1 } },
        { say: 'Energy here is the water surface plus the velocity head. Guess the upstream level, check the balance, adjust, and repeat until it closes. That is the standard step method.', to: { e: 2 } },
        { say: 'Step after step, the profile builds upstream from the river.', to: { prog: 1 }, ms: 5000 },
        { say: 'Watch how it ends. The deep water near the river slowly gives way, and far upstream the creek is back near its normal depth. This curve is a backwater curve.', to: {} },
        { ask: 'What if the river is two feet lower?', say: 'Start at 7 feet instead of 9. Near the river the two answers differ by the full two feet, but 4,000 feet upstream they differ by only about a tenth of a foot.', to: { start: 7, lo: 1 }, ms: 2800 },
        { say: 'Your turn. Drag the yellow dot at the river end and watch how far upstream the change reaches.', explore: 'start', to: { lo: 0 } },
        { say: 'This is why a HEC-RAS model starts well downstream of the bridge or culvert you care about. Even if the starting level is a guess, the error fades before the steps reach your structure.', to: { start: 9 } }
      ],
      claims: [
        [6, function (p, f) { return f.up - f.yn < 0.2 && f.up - f.yn > 0 && f.prof[0].y - f.yn > 4; }],
        [7, function (p, f) { return Math.abs(f.diffUp - 0.1) < 0.03 && p.start === 7; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), k, zUp = LEN * S0;
        /* bed and normal depth */
        s += P(M([[X0, Y(Z(zUp))], [X1, Y(0)], [X1, 448], [X0, 448]]) + ' Z', 'fill e', p.g) + P(M([[X0, Y(Z(zUp))], [X1, Y(0)]]), 'e thick', p.g, p.g);
        s += P(M([[X0, Y(Z(zUp) + f.yn)], [X1, Y(f.yn)]]), 'm dash', p.nd) + T(X0 + 10, Y(Z(zUp) + f.yn) - 12, 'normal depth', 'sm m', p.nd, 'start');
        s += T(X0, 470, 'upstream', 'sm e', p.g, 'start') + T(X1, 470, 'downstream: the river', 'sm e', p.g, 'end');
        /* the river at the lower end */
        s += P(M([[X1, Y(0)], [890, Y(0)], [890, Y(p.start)], [X1, Y(p.start)]]) + ' Z', 'fill b', p.dn) + P(M([[X1, Y(p.start)], [890, Y(p.start)]]), 'b thick', p.dn) + T(866, Y(p.start) - 14, 'river', 'sm b', p.dn);
        /* cross sections */
        for (k = 0; k < f.prof.length; k++) { var xs = X(f.prof[k].x); s += P(M([[xs, Y(Z(f.prof[k].z)) + 6], [xs, Y(Z(f.prof[k].z) + 9.8)]]), 'e', p.sec * 0.5, p.sec); }
        /* the profile, built one step at a time */
        var shown = p.prog * (f.prof.length - 1), pts = [], prof = f.prof;
        for (k = 0; k < prof.length && k <= shown + 1e-9; k++) pts.push([X(prof[k].x), Y(Z(prof[k].z) + prof[k].y)]);
        if (k < prof.length && shown > 0) { var fr = shown - (k - 1), a = prof[k - 1], b = prof[k]; pts.push([X(a.x + fr * (b.x - a.x)), Y(Z(a.z) + a.y + fr * (Z(b.z) + b.y - Z(a.z) - a.y))]); }
        if (pts.length > 1) {
          var poly = pts.concat(pts.slice().reverse().map(function (q) { var xx = (X1 - q[0]) / (X1 - X0) * LEN; return [q[0], Y(Z(xx * S0))]; }));
          s += P(M(poly) + ' Z', 'fill b', p.prog > 0 ? 1 : 0) + P(M(pts), 'b thick', 1);
          for (k = 0; k < pts.length; k++) s += dot(pts[k][0], pts[k][1], 4, 'b', 1);
        }
        if (p.prog < 0.01) s += P(M([[X1 - 60, Y(p.start)], [X1, Y(p.start)]]), 'b thick', p.dn);
        /* the other starting level, for comparison */
        if (p.lo > 0.004) { var other = walk(p.start + 2, p.n); s += P(M(other.map(function (q) { return [X(q.x), Y(Z(q.z) + q.y)]; })), 'y dash', p.lo) + T(X(2600), Y(Z(other[10].z) + other[10].y) - 14, 'starting at ' + fx(p.start + 2, 0) + ' ft', 'sm y', p.lo); }
        s += eq(p.e, [
          { E1: [230, 'energy upstream', 'y'], eq: [335, '=', 'k'], E2: [455, 'energy downstream', 'y'], pl: [570, '+', 'k'], hf: [630, 'friction', 'r'] },
          { E1: [250, sub('WS', '1') + ' + ' + sup(sub('V', '1'), '2') + '/2g', 'y'], eq: [348, '=', 'k'], E2: [448, sub('WS', '2') + ' + ' + sup(sub('V', '2'), '2') + '/2g', 'y'], pl: [560, '+', 'k'], hf: [600, sub('h', 'f'), 'r'] }
        ], 40);
        return s + grab(this.handles.start.at(p), t, p._h === 'start');
      }
    });
  })();

  /* ===== Split flow ===== */
  (function () {
    var A = [210, 230], B = [690, 230], C1 = [450, 70], C2 = [450, 400], GY = 455, KS = 400 / 300000;
    function F(p) { var s = p.Q / (p.K1 + p.K2); return { s: s, dh: s * s * p.L, Q1: p.K1 * s, Q2: p.K2 * s, share: p.K1 / (p.K1 + p.K2) }; }
    function bez(a, c, b, u) { var v = 1 - u; return [v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]; }
    function band(a, c, b, w) {
      var L = [], R = [], k, n = 24;
      for (k = 0; k <= n; k++) {
        var u = k / n, q = bez(a, c, b, u), q2 = bez(a, c, b, Math.min(1, u + 0.01)), q1 = bez(a, c, b, Math.max(0, u - 0.01)), dx = q2[0] - q1[0], dy = q2[1] - q1[1], m = Math.sqrt(dx * dx + dy * dy);
        L.push([q[0] - dy / m * w, q[1] + dx / m * w]); R.push([q[0] + dy / m * w, q[1] - dx / m * w]);
      }
      return M(L.concat(R.reverse())) + ' Z';
    }
    function curve(a, c, b) { return 'M' + a[0] + ' ' + a[1] + ' Q ' + c[0] + ' ' + c[1] + ' ' + b[0] + ' ' + b[1]; }
    E.add({
      id: 'split',
      init: { g: 0, wa: 0, lv: 0, kl: 0, e: 0, blk: 0, Q: 10000, K1: 200000, K2: 100000, L: 1000 },
      facts: F,
      read: function (p) { var f = F(p); return p.wa < 0.5 ? [] : [['Flow arriving', th(p.Q) + ' cfs', 'b']].concat(p.e >= 1.5 ? [['Main channel', th(f.Q1) + ' cfs', 'b'], ['Low path', th(f.Q2) + ' cfs', 'b']] : []).concat(p.e >= 2.5 ? [['Drop over 1,000 ft', fx(f.dh, 2) + ' ft', 'y']] : []); },
      handles: { k2: { at: function (p) { return [250 + p.K2 * KS, bez(A, C2, B, 0.5)[1]]; }, set: function (p, x) { p.K2 = Math.round(Math.max(0, Math.min(300000, (x - 250) / KS)) / 10000) * 10000; } } },
      beats: [
        { say: 'A flood reaches a fork. One way is the main channel. The other is a low path across the floodplain, around the far side of a rise.', to: { g: 1 }, ms: 2200 },
        { say: 'Both routes leave the same pool and arrive at the same pool. So whichever way a drop of water goes, it loses the same height on the way.', to: { wa: 1, lv: 1 }, ms: 2400 },
        { say: 'How much a route can carry, for a given slope, is its conveyance, K. Manning\'s equation builds it from the route\'s area, depth and roughness. Here the channel has twice the conveyance of the low path.', to: { kl: 1 } },
        { say: 'Flow along each route is its conveyance times the square root of the water surface slope: the drop divided by the length.', to: { e: 1 } },
        { say: 'Same drop and same length, so the flow splits in proportion to K. The channel takes two thirds, about 6,700 cubic feet per second, and the low path takes the rest.', to: { e: 2 } },
        { say: 'The two must add up to the 10,000 arriving. That fixes the drop: about 1.1 feet over the 1,000 foot reach.', to: { e: 3 } },
        { ask: 'What if a new embankment blocks the low path?', say: 'Everything must go down the channel. To push all 10,000 through it, the water upstream rises until the drop is 2.5 feet.', to: { K2: 0, blk: 1 }, ms: 2600 },
        { ask: 'What if the low path carries as well as the channel?', say: 'Take the embankment away and make the low path as good as the channel. The flow splits half and half, and the drop shrinks to about 0.6 feet.', to: { K2: 200000, blk: 0 }, ms: 2600 },
        { say: 'Your turn. Drag the yellow dot along the low path to change how much it can carry.', explore: 'k2', to: { K2: 100000 } },
        { say: 'A one-dimensional model has to be told this split in advance. A 2D model, such as HEC-RAS 2D, finds it by itself: it strikes this same balance between every pair of neighboring cells in its mesh.', to: {} }
      ],
      claims: [
        [4, function (p, f) { return Math.abs(f.share - 2 / 3) < 1e-9 && Math.abs(f.Q1 - 6700) < 50; }],
        [5, function (p, f) { return Math.abs(f.dh - 1.1) < 0.02 && Math.abs(f.Q1 + f.Q2 - p.Q) < 1e-6; }],
        [6, function (p, f) { return Math.abs(f.dh - 2.5) < 1e-9 && f.Q2 === 0; }],
        [7, function (p, f) { return Math.abs(f.dh - 0.625) < 1e-9 && Math.abs(f.Q1 - f.Q2) < 1e-9; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), w1 = 6 + f.Q1 / p.Q * 34, w2 = f.Q2 > 1 ? 6 + f.Q2 / p.Q * 34 : 0;
        /* ground and the rise between the routes */
        s += P(M([[30, 20], [870, 20], [870, 440], [30, 440]]) + ' Z', 'fill e', p.g * 0.5);
        s += P('M330 230 Q 450 150 570 230 Q 450 300 330 230 Z', 'fill e', p.g) + P('M330 230 Q 450 150 570 230 Q 450 300 330 230 Z', 'e', p.g, p.g) + T(450, 238, 'high ground', 'sm e', p.g);
        /* the two routes */
        s += P(band(A, C1, B, 46), 'fill k', p.g * 0.35) + P(band(A, C2, B, 46), 'fill k', p.g * 0.35);
        s += P(band(A, C1, B, w1), 'fill b', p.wa) + (w2 ? P(band(A, C2, B, w2), 'fill b', p.wa) : '');
        s += flow(curve(A, C1, B), 'b', p.wa, t, 30 * f.s * 30) + (w2 ? flow(curve(A, C2, B), 'b', p.wa, t, 30 * f.s * 30) : '');
        s += T(450, bez(A, C1, B, 0.5)[1] - 56, 'main channel', 'sm e', p.g) + T(450, bez(A, C2, B, 0.5)[1] + 64, 'low path across the floodplain', 'sm e', p.g);
        s += T(450, bez(A, C1, B, 0.5)[1] + 8, th(f.Q1) + ' cfs', 'k', p.wa * (p.e >= 1.5 ? 1 : 0)) + T(450, bez(A, C2, B, 0.5)[1] + 8, th(f.Q2) + ' cfs', 'k', p.wa * (p.e >= 1.5 ? 1 : 0));
        s += T(600, bez(A, C1, B, 0.5)[1] - 26, 'K = ' + th(p.K1), 'sm g', p.kl, 'start') + T(600, bez(A, C2, B, 0.5)[1] + 34, 'K = ' + th(p.K2), 'sm g', p.kl, 'start');
        /* the pools at each end */
        s += dot(A[0], A[1], 40, 'b', p.wa * 0.9) + dot(B[0], B[1], 40, 'b', p.wa * 0.9) + T(A[0] - 50, A[1] + 6, 'in', 'b', p.wa, 'end') + T(B[0] + 50, B[1] + 6, 'out', 'b', p.wa, 'start');
        s += flow(M([[40, A[1]], [A[0] - 40, A[1]]]), 'b', p.wa, t, 40) + flow(M([[B[0] + 40, B[1]], [870, B[1]]]), 'b', p.wa, t, 40);
        /* the embankment across the low path */
        var mid = bez(A, C2, B, 0.5);
        s += P(M([[mid[0] - 14, mid[1] - 56], [mid[0] + 14, mid[1] - 56], [mid[0] + 14, mid[1] + 56], [mid[0] - 14, mid[1] + 56]]) + ' Z', 'fill r', p.blk) + T(mid[0] + 24, mid[1] - 30, 'new embankment', 'sm r', p.blk, 'start');
        /* the levels: same drop for both routes */
        var dpx = Math.min(70, f.dh * 28);
        s += P(M([[A[0] - 30, A[1] - 52], [A[0] + 30, A[1] - 52]]), 'y thick', p.lv) + P(M([[B[0] - 30, B[1] - 52 + dpx], [B[0] + 30, B[1] - 52 + dpx]]), 'y thick', p.lv);
        s += P(M([[A[0] + 30, A[1] - 52], [B[0] - 30, B[1] - 52]]), 'm dash', p.lv * 0.6) + P(M([[B[0] + 40, B[1] - 52], [B[0] + 40, B[1] - 52 + dpx]]), 'y', p.lv);
        s += T(B[0] + 50, B[1] - 52 + dpx / 2 + 6, 'drop' + (p.e >= 2.5 ? ' ' + fx(f.dh, 2) + ' ft' : ''), 'sm y', p.lv, 'start') + T(A[0], A[1] - 66, 'level', 'sm y', p.lv);
        s += eq(p.e, [
          { Q: [330, sub('Q', 'i'), 'b'], eq: [372, '=', 'k'], K: [412, sub('K', 'i'), 'g'], x: [440, '·', 'k'], r: [520, '√(<tspan class="y">Δh</tspan> / L)', 'y'] },
          { Q: [260, sub('Q', '1') + ' : ' + sub('Q', '2'), 'b'], eq: [350, '=', 'k'], K: [430, sub('K', '1') + ' : ' + sub('K', '2'), 'g'], r: [600, '= ' + fx(f.share * 100, 0) + '% : ' + fx(100 - f.share * 100, 0) + '%', 'k'] },
          { Q: [200, 'Q', 'b'], eq: [240, '=', 'k'], K: [330, '(' + sub('K', '1') + ' + ' + sub('K', '2') + ')', 'g'], x: [400, '·', 'k'], r: [480, '√(<tspan class="y">Δh</tspan> / L)', 'y'], n: [690, 'Δh = ' + fx(f.dh, 2) + ' ft', 'y'] }
        ], 478);
        return s + grab(this.handles.k2.at(p), t, p._h === 'k2');
      }
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
