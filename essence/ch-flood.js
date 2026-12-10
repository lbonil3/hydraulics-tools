/* Essence of Hydraulics, course: Floodplains and construction. All inputs are made up for teaching. */
(function (root) {
  'use strict';
  var E = root.Essence || (typeof require === 'function' ? require('./essence.js') : null), K = E.kit;
  var P = K.P, T = K.T, M = K.M, arrow = K.arrow, flow = K.flow, dot = K.dot, grab = K.grab, sup = K.sup, sub = K.sub, eq = K.eq, cl = K.cl, r1 = K.r1, fx = K.fx, th = K.th, G0 = K.G0;

  /* ===== Floodway ===== */
  (function () {
    var BCH = 60, BANK = 8, NCH = 0.035, NOB = 0.08, S = 0.001, WOB = 400, CX = 450, PX = 0.95, BY = 405, SC = 22;
    function qOf(y, w) {
      var Ac = BCH * y, Pc = BCH + 2 * BANK, Qc = 1.486 / NCH * Ac * Math.pow(Ac / Pc, 2 / 3) * Math.sqrt(S), d = Math.max(0, y - BANK), Qo = 0;
      if (d > 0 && w > 0) { var Ao = w * d, Po = w + d; Qo = 1.486 / NOB * Ao * Math.pow(Ao / Po, 2 / 3) * Math.sqrt(S); }
      return { Qc: Qc, Qo: Qo, Q: Qc + 2 * Qo, Vc: Qc / Ac, Vo: d > 0 && w > 0 ? Qo / (w * d) : 0 };
    }
    function depth(Q, w) { var lo = 1, hi = 40, m, k; for (k = 0; k < 80; k++) { m = (lo + hi) / 2; if (qOf(m, w).Q < Q) lo = m; else hi = m; } return m; }
    var QB = Math.round(qOf(11, WOB).Q / 100) * 100, YB = depth(QB, WOB);
    var WFW = (function () { var lo = 0, hi = WOB, m, k; for (k = 0; k < 80; k++) { m = (lo + hi) / 2; if (depth(QB, m) - YB > 1) lo = m; else hi = m; } return m; })();
    function F(p) { var y = depth(QB, p.Wf), q = qOf(y, p.Wf); return { Q: QB, yb: YB, y: y, rise: y - YB, Vc: q.Vc, Vo: q.Vo, share: q.Qc / QB, wfw: WFW }; }
    function Y(el) { return BY - el * SC; }
    E.add({
      id: 'floodway',
      init: { g: 0, wa: 0, bfe: 0, sp: 0, e: 0, fl: 0, fw: 0, Wf: WOB },
      facts: F,
      read: function (p) { var f = F(p); return p.wa < 0.5 ? [] : [['Base flood', th(QB) + ' cfs', 'b'], ['Depth in the channel', fx(f.y, 1) + ' ft', 'y']].concat(p.fl > 0.5 ? [['Floodplain kept each side', fx(p.Wf, 0) + ' ft', 'e'], ['Rise', fx(f.rise, 2) + ' ft', f.rise > 1.005 ? 'r' : 'y']] : []); },
      handles: { edge: { at: function (p) { return [CX + BCH / 2 * PX + p.Wf * PX, Y(F(p).y) - 20]; }, set: function (p, x) { p.Wf = Math.round(Math.max(20, Math.min(WOB, (x - CX - BCH / 2 * PX) / PX)) / 5) * 5; } } },
      beats: [
        { say: 'A creek in a big flood spills over its banks and spreads across the floodplain on both sides.', to: { g: 1, wa: 1 }, ms: 2200 },
        { say: 'The flood with a 1 percent chance in any year sets the base flood elevation. Here the water stands 11 feet deep in the channel, 3 feet over the floodplain.', to: { bfe: 1 } },
        { say: 'The deep channel carries most of the flow. The shallow, brushy overbanks carry the rest, slowly.', to: { sp: 1 } },
        { say: 'Each part carries flow by Manning\'s equation, so the flood is the sum of the channel and the two overbanks, all at the same water level.', to: { e: 1 } },
        { say: 'Now fill some of the floodplain from both sides. The water loses room, so it rises until the parts that are left can carry the same flood.', to: { fl: 1, Wf: 250 }, ms: 2600 },
        { say: 'FEMA maps the floodway exactly this way: squeeze from both sides equally until the base flood rises by the allowed amount, usually one foot under the national flood insurance program.', to: { Wf: Math.round(WFW), e: 2 }, ms: 2600 },
        { say: 'What is left in the middle is the regulatory floodway. The strips outside it are the flood fringe, and filling them has already been counted in that one foot.', to: { fw: 1 } },
        { ask: 'What if a road fill reaches into the floodway?', say: 'The allowance is already used up by the fringe. Push in another 40 feet on each side and the flood rises again, past the line. That is why work in a floodway needs a no-rise study.', to: { Wf: Math.round(WFW) - 40 }, ms: 2400 },
        { say: 'Your turn. Drag the yellow dot to move the edge of the fill, and watch the rise.', explore: 'edge', to: { Wf: Math.round(WFW) } },
        { say: 'The guide\'s FEMA topic covers the rest: the flood zones on the map, when a no-rise study is needed, and when a map revision such as a CLOMR is required.', to: { Wf: Math.round(WFW) } }
      ],
      claims: [
        [1, function (p, f) { return Math.abs(f.y - 11) < 0.05; }],
        [2, function (p, f) { return f.share > 0.5 && f.Vc > 2 * f.Vo; }],
        [4, function (p, f) { return f.rise > 0.05 && f.rise < 1; }],
        [5, function (p, f) { return Math.abs(f.rise - 1) < 0.02; }],
        [7, function (p, f) { return f.rise > 1.05; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), cl0 = CX - BCH / 2 * PX, cr0 = CX + BCH / 2 * PX, xl = cl0 - p.Wf * PX, xr = cr0 + p.Wf * PX, ws = Y(f.y), bk = Y(BANK);
        var lft = cl0 - WOB * PX, rgt = cr0 + WOB * PX;
        /* ground */
        s += P(M([[lft, Y(BANK + 6)], [lft, bk], [cl0, bk], [cl0, BY], [cr0, BY], [cr0, bk], [rgt, bk], [rgt, Y(BANK + 6)], [rgt + 30, Y(BANK + 6)], [rgt + 30, 460], [lft - 30, 460], [lft - 30, Y(BANK + 6)]]) + ' Z', 'fill e', p.g);
        s += P(M([[lft, Y(BANK + 6)], [lft, bk], [cl0, bk], [cl0, BY], [cr0, BY], [cr0, bk], [rgt, bk], [rgt, Y(BANK + 6)]]), 'e thick', p.g, p.g);
        s += T(CX, BY + 26, 'channel', 'sm e', p.g) + T((lft + cl0) / 2, bk + 30, 'floodplain', 'sm e', p.g) + T((cr0 + rgt) / 2, bk + 30, 'floodplain', 'sm e', p.g);
        /* water */
        s += P(M([[xl, ws], [xr, ws], [xr, bk], [cr0, bk], [cr0, BY], [cl0, BY], [cl0, bk], [xl, bk]]) + ' Z', 'fill b', p.wa) + P(M([[xl, ws], [xr, ws]]), 'b', p.wa);
        /* fill from both sides */
        if (p.Wf < WOB - 0.5) s += P(M([[lft, bk], [xl, bk], [xl, Y(BANK + 5)], [lft, Y(BANK + 5)]]) + ' Z' + M([[xr, bk], [rgt, bk], [rgt, Y(BANK + 5)], [xr, Y(BANK + 5)]]) + ' Z', 'fill e', p.fl) + P(M([[xl, bk], [xl, Y(BANK + 5)]]) + M([[xr, bk], [xr, Y(BANK + 5)]]), 'e thick', p.fl) + T((lft + xl) / 2, Y(BANK + 5) - 12, 'fill', 'sm e', p.fl * cl((xl - lft) / 80)) + T((xr + rgt) / 2, Y(BANK + 5) - 12, 'fill', 'sm e', p.fl * cl((rgt - xr) / 80));
        /* base flood level and the rise */
        s += P(M([[lft, Y(YB)], [rgt, Y(YB)]]), 'y dash', p.bfe) + T(lft + 4, Y(YB) + 24, 'base flood elevation', 'sm y', p.bfe, 'start');
        s += P(M([[lft, Y(YB + 1)], [rgt, Y(YB + 1)]]), 'r dash', p.fl * (p.e >= 1.5 ? 1 : 0)) + T(rgt - 4, Y(YB + 1) - 10, 'one foot higher', 'sm r', p.fl * (p.e >= 1.5 ? 1 : 0), 'end');
        s += P(M([[CX, Y(YB)], [CX, ws]]), 'y thick', p.fl * cl(f.rise * 8)) + T(CX + 12, ws - 12, 'rise ' + fx(f.rise, 2) + ' ft', f.rise > 1.005 ? 'r' : 'y', p.fl, 'start');
        /* speeds */
        s += T(CX + BCH / 2 * PX + 12, (bk + BY) / 2 + 30, fx(f.Vc, 1) + ' ft/s in the channel', 'g', p.sp, 'start') + (p.Wf > 40 ? T((xr + cr0) / 2, (ws + bk) / 2 + 8, fx(f.Vo, 1) + ' ft/s', 'g', p.sp) + T((xl + cl0) / 2, (ws + bk) / 2 + 8, fx(f.Vo, 1) + ' ft/s', 'g', p.sp) : '');
        /* floodway and fringe labels */
        var a = CX - BCH / 2 * PX - WFW * PX, b = CX + BCH / 2 * PX + WFW * PX, ty = Y(BANK + 9);
        s += arrow(CX, ty, a, ty, 'g', p.fw) + arrow(CX, ty, b, ty, 'g', p.fw) + T(CX, ty - 12, 'floodway', 'g', p.fw);
        s += T((lft + a) / 2, ty - 12, 'fringe', 'm', p.fw) + T((b + rgt) / 2, ty - 12, 'fringe', 'm', p.fw);
        s += eq(p.e, [
          { Q: [330, 'Q', 'b'], eq: [372, '=', 'k'], s: [540, sub('Q', 'channel') + ' + 2 ' + sub('Q', 'overbank'), 'b'] },
          { Q: [300, 'rise', 'y'], eq: [348, '=', 'k'], s: [420, fx(f.rise, 2) + ' ft', f.rise > 1.005 ? 'r' : 'y'], n: [600, 'allowed: 1 ft', 'r'] }
        ], 478);
        return s + grab(this.handles.edge.at(p), t, p._h === 'edge');
      }
    });
  })();

  /* ===== Sediment basin ===== */
  (function () {
    var X0 = 180, PXF = 5, WS = 140, SC = 60, VS = { sand: 0.01, silt: 0.0015 };
    function F(p) {
      var u = p.Q / (p.W * p.d), cross = p.L / u, vo = p.Q / (p.L * p.W), out = {};
      Object.keys(VS).forEach(function (k) { var land = p.d / VS[k] * u; out[k] = { land: land, caught: land <= p.L + 1e-9 }; });
      return { u: u, cross: cross, vo: vo, sand: out.sand, silt: out.silt, area: p.L * p.W };
    }
    E.add({
      id: 'settle',
      init: { g: 0, wa: 0, gr: 0, path: 0, e: 0, Q: 2, W: 20, L: 50, d: 2 },
      facts: F,
      read: function (p) { var f = F(p); return p.wa < 0.5 ? [] : [['Flow Q', fx(p.Q, 0) + ' cfs', 'b'], ['Basin', fx(p.L, 0) + ' ft long, ' + fx(p.W, 0) + ' ft wide, ' + fx(p.d, 1) + ' ft deep', 'e'], ['Drift speed', fx(f.u, 3) + ' ft/s', 'g']].concat(p.e >= 2.5 ? [['Caught if it sinks faster than', fx(f.vo, 4) + ' ft/s', 'r'], ['Silt', f.silt.caught ? 'caught' : 'escapes', f.silt.caught ? 'g' : 'r']] : []); },
      handles: { len: { at: function (p) { return [X0 + p.L * PXF, WS - 30]; }, set: function (p, x) { p.L = Math.round(Math.max(20, Math.min(130, (x - X0) / PXF))); } } },
      beats: [
        { say: 'Muddy water running off a construction site flows into a sediment basin: a pond built to catch the soil before it reaches the creek.', to: { g: 1, wa: 1 }, ms: 2200 },
        { say: 'Inside, the water slows to a crawl and drifts from the inlet to the outlet. Every grain of soil it carries sinks as it drifts.', to: { gr: 1 } },
        { say: 'Sand sinks fast and lands near the inlet. Fine silt sinks so slowly that it can ride all the way out the far end.', to: { path: 1 }, ms: 2400 },
        { say: 'A grain is caught if it reaches the bottom before the water reaches the outlet. So compare two times: the time to sink and the time to cross.', to: { e: 1 } },
        { say: 'The drift speed is the flow divided by the width times the depth. Put that in, and the depth shows up on both sides. It cancels.', to: { e: 2 } },
        { say: 'What is left: a grain is caught if it sinks faster than the flow divided by the surface area. Here that is 2 cubic feet per second over 1,000 square feet, 0.002 feet per second. This silt sinks at 0.0015, so it escapes.', to: { e: 3 } },
        { ask: 'What if the basin is twice as deep?', say: 'The water drifts at half the speed, but every grain has twice as far to fall. The silt still escapes, at exactly the same point in its fall.', to: { d: 4 }, ms: 2600 },
        { ask: 'What if it is twice as long?', say: 'Back to 2 feet deep, but 100 feet long. The surface area doubles, the cutoff halves to 0.001, and now the silt settles before the outlet.', to: { d: 2, L: 100 }, ms: 2800 },
        { say: 'Your turn. Drag the yellow dot at the outlet to make the basin longer or shorter.', explore: 'len', to: {} },
        { say: 'That is why sediment basins are sized by surface area. Depth still matters, as room for the mud that collects between cleanouts. And the finest clays hardly settle at all, so no basin catches everything.', to: { L: 100 } }
      ],
      claims: [
        [2, function (p, f) { return f.sand.caught && !f.silt.caught; }],
        [5, function (p, f) { return f.area === 1000 && Math.abs(f.vo - 0.002) < 1e-12 && !f.silt.caught; }],
        [6, function (p, f, prev) { return !f.silt.caught && Math.abs(f.vo - prev.vo) < 1e-12 && Math.abs(f.u * 2 - prev.u) < 1e-12; }],
        [7, function (p, f) { return f.silt.caught && Math.abs(f.vo - 0.001) < 1e-12; }]
      ],
      render: function (p) {
        var s = '', t = p._t || 0, f = F(p), xe = X0 + p.L * PXF, bot = WS + p.d * SC, k;
        /* the basin */
        s += P(M([[40, WS - 50], [X0 - 30, WS - 50], [X0, bot], [xe, bot], [xe + 30, WS - 50], [880, WS - 50], [880, 460], [40, 460]]) + ' Z', 'fill e', p.g) + P(M([[40, WS - 50], [X0 - 30, WS - 50], [X0, bot], [xe, bot], [xe + 30, WS - 50], [880, WS - 50]]), 'e thick', p.g, p.g);
        s += P(M([[X0 - 22, WS], [xe + 22, WS], [xe, bot], [X0, bot]]) + ' Z', 'fill b', p.wa) + P(M([[X0 - 22, WS], [xe + 22, WS]]), 'b', p.wa);
        s += arrow(60, WS - 64, X0 - 30, WS - 64, 'b thick', p.wa) + T(60, WS - 80, 'muddy water in', 'sm b', p.wa, 'start') + arrow(xe + 40, WS - 64, Math.min(xe + 140, 880), WS - 64, 'b thick', p.wa) + T(Math.min(xe + 140, 880), WS - 80, 'out', 'sm b', p.wa, 'end');
        s += flow(M([[X0, WS + 14], [xe, WS + 14]]), 'b', p.wa, t, 20 * f.u / 0.05);
        s += P(M([[X0 - 70, WS], [X0 - 70, bot]]) + M([[X0 - 78, WS], [X0 - 62, WS]]) + M([[X0 - 78, bot], [X0 - 62, bot]]), 'y', p.wa) + T(X0 - 82, (WS + bot) / 2 + 6, fx(p.d, 0) + ' ft deep', 'y', p.wa, 'end');
        /* grains: straight paths from the inlet, sinking as they drift */
        [['sand', 'e', 0], ['silt', 'g', 1]].forEach(function (g, i) {
          var land = f[g[0]].land, endx = Math.min(land, p.L), drop = endx / land * p.d, x1 = X0 + endx * PXF, y0 = WS + 6, y1 = WS + 6 + drop * (SC - 6 / p.d);
          s += P(M([[X0, y0], [x1, y1]]), g[1] + ' dash', p.path);
          var u = ((t * 0.25 + i * 0.5) % 1), gx = X0 + u * (x1 - X0), gy = y0 + u * (y1 - y0);
          s += dot(gx, gy, g[0] === 'sand' ? 6 : 4, g[1], p.gr);
          s += T(x1 + (f[g[0]].caught ? 0 : 12), y1 + (f[g[0]].caught ? 26 : 6), g[0] + (f[g[0]].caught ? ' lands' : ' escapes'), 'sm ' + (f[g[0]].caught ? g[1] : 'r'), p.path, f[g[0]].caught ? 'middle' : 'start');
        });
        s += P(M([[X0, bot + 42], [xe, bot + 42]]) + M([[X0, bot + 35], [X0, bot + 49]]) + M([[xe, bot + 35], [xe, bot + 49]]), 'e', p.g) + T((X0 + xe) / 2, bot + 66, fx(p.L, 0) + ' ft long', 'sm e', p.g);
        s += eq(p.e, [
          { a: [300, 'caught if', 'k'], d1: [420, 'd / ' + sub('v', 's'), 'y'], lt: [480, '≤', 'k'], L: [540, 'L / u', 'g'] },
          { a: [250, 'u =', 'g'], d1: [350, 'Q / (W·<tspan class="y">d</tspan>)', 'b'], lt: [470, '→', 'k'], L: [610, '<tspan class="y">d</tspan>/' + sub('v', 's') + ' ≤ LW<tspan class="y">d</tspan>/Q', 'k'] },
          { a: [300, 'caught if', 'k'], d1: [410, sub('v', 's'), 'g'], lt: [450, '≥', 'k'], L: [530, 'Q / (L·W)', 'r'], n: [690, '= ' + fx(f.vo, 4) + ' ft/s', 'r'] }
        ], 478);
        return s + grab(this.handles.len.at(p), t, p._h === 'len');
      }
    });
  })();
})(typeof window !== 'undefined' ? window : globalThis);
