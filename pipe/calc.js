/* Pipe Size: circular pipe sizing by Manning's equation (US units).
   Used by app.js in the browser and by test.js in node. */
(function (root) {
  var KM = 1.486;
  var ODD = [21, 27, 33]; // rarely bid in Texas; skipped by default
  var SIZES = [12, 15, 18, 21, 24, 27, 30, 33, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102, 108];
  var MATERIALS = {
    rcp: { label: 'Reinforced concrete pipe (RCP)', n: 0.012, ref: 'hdm-10-2' },
    cmp: { label: 'Corrugated metal pipe (CMP)', n: 0.024, ref: 'hdm-10-2' },
    plastic: { label: 'Smooth-lined plastic pipe', n: 0.012, ref: 'hdm-6-2' },
    custom: { label: 'Other (type your own n)', n: null, ref: null }
  };

  /* Wetted geometry of a circle of diameter D (ft) at depth y (ft). */
  function geom(D, y) {
    var r = D / 2;
    if (y >= D) return { A: Math.PI * r * r, P: Math.PI * D, T: 0, y: D };
    if (y <= 0) return { A: 0, P: 0, T: 0, y: 0 };
    var th = 2 * Math.acos(1 - y / r); // central angle of the wet arc
    return { A: D * D / 8 * (th - Math.sin(th)), P: D * th / 2, T: D * Math.sin(th / 2), y: y };
  }
  function qAt(D, y, n, S) {
    var g = geom(D, y);
    if (!(g.A > 0)) return 0;
    return KM / n * g.A * Math.pow(g.A / g.P, 2 / 3) * Math.sqrt(S);
  }
  function qFull(D, n, S) { return qAt(D, D, n, S); }
  /* Depth ratio where a circular pipe carries the most flow (about 0.938). */
  var PEAK = 0.9381;
  /* Capacity with flow depth held to ratio r of the diameter (r = 1 means just full). */
  function capacity(D, n, S, r) {
    r = r == null ? 1 : r;
    return r >= 1 ? qFull(D, n, S) : qAt(D, r * D, n, S);
  }
  /* Theoretical diameter (ft) that carries Q flowing just full. */
  function requiredD(Q, n, S) {
    var c = KM * Math.PI / 4 * Math.pow(0.25, 2 / 3); // 0.4632
    return Math.pow(Q * n / (c * Math.sqrt(S)), 3 / 8);
  }
  /* Normal depth (ft) for Q, or null when Q is more than the pipe can carry without pressure. */
  function normalDepth(D, Q, n, S) {
    if (!(Q > 0)) return 0;
    if (Q > qAt(D, PEAK * D, n, S)) return null;
    var lo = 0, hi = PEAK * D;
    for (var i = 0; i < 80; i++) {
      var mid = (lo + hi) / 2;
      if (qAt(D, mid, n, S) < Q) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }
  function critDepth(D, Q) {
    if (!(Q > 0)) return 0;
    var lo = 1e-6, hi = D * 0.999;
    var f = function (y) { var g = geom(D, y); return Q * Q * g.T / (32.174 * Math.pow(g.A, 3)) - 1; };
    if (f(hi) > 0) return null;
    for (var i = 0; i < 80; i++) { var m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  /* One size checked for one run. */
  function check(Din, run, opt) {
    var D = Din / 12, n = opt.n, S = run.S, Q = run.Q;
    var Qf = qFull(D, n, S), Af = Math.PI * D * D / 4;
    var cap = capacity(D, n, S, opt.maxRatio);
    var y = normalDepth(D, Q, n, S);
    var V = y == null ? Q / Af : (y > 0 ? Q / geom(D, y).A : 0);
    var fits = Q <= cap + 1e-9;
    return {
      Din: Din, D: D, Qfull: Qf, Vfull: Qf / Af, cap: cap, yn: y,
      ratio: y == null ? null : y / D, V: V, fits: fits,
      tooSlow: V < opt.vMin, tooFast: V > opt.vMax,
      belowMin: Din < opt.minIn,
      skipped: !!(opt.skip && opt.skip.indexOf(Din) >= 0)
    };
  }

  /* Size one run: smallest standard size at or above the minimum whose capacity carries Q. */
  function sizeRun(run, opt) {
    var out = { run: run, err: null };
    if (!(run.Q > 0)) { out.err = 'Enter a flow above 0'; return out; }
    if (!(run.S > 0)) { out.err = 'Enter a slope above 0'; return out; }
    if (!(opt.n > 0)) { out.err = "Enter Manning's n"; return out; }
    out.Dreq = requiredD(run.Q, opt.n, run.S);
    out.rows = SIZES.map(function (d) { return check(d, run, opt); });
    var pick = null;
    for (var i = 0; i < out.rows.length; i++) {
      var r = out.rows[i];
      if (r.belowMin || r.skipped || !r.fits) continue;
      pick = r; break;
    }
    out.pick = pick;
    if (!pick) out.err = 'More than a ' + SIZES[SIZES.length - 1] + ' in pipe can carry. Use more barrels, a box, or a steeper slope.';
    if (run.force) {
      var f = out.rows.filter(function (r) { return r.Din === run.force; })[0];
      if (f) { out.chosen = f; out.forced = true; }
    }
    if (!out.chosen) out.chosen = pick;
    return out;
  }

  /* Size every run of a network. Each run may name the run it flows into (run.to).
     With opt.noShrink, a run is made at least as big as every run that flows into it,
     because TxDOT HDM Ch. 10 Sec. 7 says to avoid discharging a larger conduit into a smaller one. */
  function sizeNetwork(runs, opt) {
    var res = runs.map(function (r) { return sizeRun(r, opt); });
    var byName = {};
    res.forEach(function (r) { var k = key(r.run.name); if (k && !byName[k]) byName[k] = r; });
    res.forEach(function (r) {
      var k = key(r.run.to);
      r.down = k && byName[k] && byName[k] !== r ? byName[k] : null;
      r.toMissing = !!(k && !r.down);
    });
    if (opt.noShrink) {
      for (var pass = 0; pass < res.length + 1; pass++) {
        var moved = false;
        res.forEach(function (r) {
          var d = r.down;
          if (!d || !r.chosen || !d.chosen || d.forced || d.chosen.Din >= r.chosen.Din) return;
          var up = d.rows.filter(function (x) { return x.Din === r.chosen.Din; })[0];
          if (up) { d.chosen = up; d.bumpedBy = r.run.name; moved = true; }
        });
        if (!moved) break;
      }
    }
    res.forEach(function (r) {
      r.shrinks = !!(r.down && r.chosen && r.down.chosen && r.down.chosen.Din < r.chosen.Din);
    });
    return res;
  }
  function key(s) { return String(s == null ? '' : s).trim().toUpperCase(); }

  var api = { KM: KM, ODD: ODD, SIZES: SIZES, MATERIALS: MATERIALS, PEAK: PEAK, geom: geom, qAt: qAt, qFull: qFull,
    capacity: capacity, requiredD: requiredD, normalDepth: normalDepth, critDepth: critDepth,
    check: check, sizeRun: sizeRun, sizeNetwork: sizeNetwork };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PipeCalc = api;
})(this);
