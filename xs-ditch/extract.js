/* XS Ditch: find the roadside ditch on each side of every cross section, then build reaches
   between stations (length, flowline grade, capacity). Units: ft, cfs.
   Ditch parts (per side, walking outward from the centerline):
     foreslope top (hinge / shoulder break) -> foreslope -> bottom (flat part, may be 0 wide = V ditch)
     -> flowline (lowest point) -> backslope -> backslope top (catch point / back of ditch).
   Point names win when present (flowline, hinge, catch); otherwise the deepest valley on that side is used. */
(function (root) {
  'use strict';
  const DT = root.DT || (typeof require !== 'undefined' ? require('../ditch/calc.js') : null);

  const DEFAULTS = {
    cl: 0,            // centerline offset
    minDepth: 0.5,    // a valley shallower than this is not a ditch (ft)
    flatSlope: 0.05,  // |dz/dx| at or below this counts as ditch bottom (1:20)
    bottomTol: 0.25,  // bottom points must sit within this height of the flowline (ft)
    breakSlope: 0.10, // a foreslope/backslope ends where it flattens below 1:10 or turns down
    n: 0.035          // default Manning n for capacity
  };
  const RX = {
    fl: /flow\s*line|flowline|(?<![a-z])fl(?![a-z])|invert|ditch[\s_-]*(bot|bottom|fl|flow|cl|center)|(?<![a-z])bod(?![a-z])|bottom[\s_-]*of[\s_-]*ditch|(?<![a-z])toe[\s_-]*ditch/i,
    hinge: /hinge|shoulder|(?<![a-z])shldr(?![a-z])|(?<![a-z])eos(?![a-z])|(?<![a-z])esh(?![a-z])|edge[\s_-]*of[\s_-]*sh|(?<![a-z])hp(?![a-z])|foreslope[\s_-]*top|top[\s_-]*of[\s_-]*fore/i,
    median: /median|(?<![a-z])med(?![a-z])/i,
    catch: /catch|daylight|backslope|end[\s_-]*cond|tie[\s_-]*in|(?<![a-z])cp(?![a-z])|(?<![a-z])toe[\s_-]*of[\s_-]*(back|cut)|top[\s_-]*of[\s_-]*(back|cut)|backslope[\s_-]*top/i
  };

  function sidePoints(points, side, cl) {
    const pts = side === 'L'
      ? points.filter(p => p.off <= cl + 1e-9).slice().reverse()
      : points.filter(p => p.off >= cl - 1e-9);
    return pts.map(p => ({ u: Math.abs(p.off - cl), off: p.off, z: p.z, name: p.name || '', style: p.style || '', corridor: p.corridor || '' }));
  }
  const tag = p => (p.name || '') + ' ' + (p.style || '');
  const isMedian = p => RX.median.test(tag(p) + ' ' + (p.corridor || ''));
  const slope = (a, b) => (b.z - a.z) / Math.max(1e-9, b.u - a.u); // rise going outward

  function findNamed(pts, rx, from, to) {
    // nearest to the ditch first: from > to walks inward
    const step = from <= to ? 1 : -1;
    for (let i = from; step > 0 ? i <= to : i >= to; i += step) if (pts[i] && rx.test(tag(pts[i]))) return i;
    return -1;
  }

  /** Ditch on one side. Returns null with .reason when there is none. */
  function ditchOnSide(section, side, opt) {
    const o = Object.assign({}, DEFAULTS, opt || {});
    const pts = sidePoints(section.points, side, o.cl);
    const n = pts.length;
    if (n < 3) return { side, none: true, reason: 'no ditch points on this side of the centerline' };
    let iFL = -1, how = 'geometry';
    // 1) named flowline (skipped on the retry when the named points did not make a ditch)
    const named = [];
    // a roadside ditch skips flowlines named as median; the median search (o._median) takes any
    if (!o._geomOnly) pts.forEach((p, i) => { if (RX.fl.test(tag(p)) && (o._median || !isMedian(p))) named.push(i); });
    if (named.length) {
      // roadside: the outermost named flowline (a median one may sit inside it); median: the lowest
      iFL = o._median ? named.reduce((a, b) => pts[b].z < pts[a].z ? b : a) : named[named.length - 1];
      how = 'named';
    } else {
      // 2) valley: local minimum with rise on both sides. Roadside takes the outermost one deep enough
      // (a median ditch can sit inside it); the median search takes the deepest.
      let best = -1, bestDepth = 0, outer = -1, outerDepth = 0;
      for (let i = 1; i < n - 1; i++) {
        if (!(pts[i].z <= pts[i - 1].z && pts[i].z <= pts[i + 1].z)) continue;
        let inMax = -Infinity, outMax = -Infinity;
        for (let k = 0; k < i; k++) inMax = Math.max(inMax, pts[k].z);
        for (let k = i + 1; k < n; k++) outMax = Math.max(outMax, pts[k].z);
        const d = Math.min(inMax, outMax) - pts[i].z;
        if (d > bestDepth + 1e-6) { bestDepth = d; best = i; }
        if (d >= o.minDepth && !(o._median) && !isMedian(pts[i])) { outer = i; outerDepth = d; }
      }
      if (outer >= 0) { best = outer; bestDepth = outerDepth; }
      if (best < 0 || bestDepth < o.minDepth) {
        return { side, none: true, reason: best < 0 ? 'no low point with ground rising on both sides (fill slope or no ditch)' : 'low point only ' + bestDepth.toFixed(2) + ' ft deep (< ' + o.minDepth + ' ft)' };
      }
      iFL = best;
    }
    const zFL0 = pts[iFL].z;
    // ORD reports list each corridor's points on their own; never walk from the ditch into another corridor or the baseline
    let lo = 0, hi = n - 1;
    const corr = pts[iFL].corridor;
    if (corr) {
      while (lo < iFL && pts[lo].corridor !== corr) lo++;
      while (hi > iFL && pts[hi].corridor !== corr) hi--;
      for (let k = iFL; k > lo; k--) if (pts[k - 1].corridor !== corr) { lo = k; break; }
      for (let k = iFL; k < hi; k++) if (pts[k + 1].corridor !== corr) { hi = k; break; }
    }
    // bottom: flat run around the flowline
    let b0 = iFL, b1 = iFL;
    while (b0 > lo && Math.abs(slope(pts[b0 - 1], pts[b0])) <= o.flatSlope && pts[b0 - 1].z - zFL0 <= o.bottomTol) b0--;
    while (b1 < hi && Math.abs(slope(pts[b1], pts[b1 + 1])) <= o.flatSlope && pts[b1 + 1].z - zFL0 <= o.bottomTol) b1++;
    // foreslope top: walk inward while the ground keeps rising steeper than breakSlope
    let iTop = b0;
    while (iTop > lo && -slope(pts[iTop - 1], pts[iTop]) >= o.breakSlope) iTop--;
    const hingeNamed = o._geomOnly ? -1 : findNamed(pts, RX.hinge, b0 - 1, lo);
    if (hingeNamed >= 0) iTop = hingeNamed;
    // backslope top: walk outward while rising steeper than breakSlope
    let iBack = b1;
    while (iBack < hi && slope(pts[iBack], pts[iBack + 1]) >= o.breakSlope) iBack++;
    const catchNamed = o._geomOnly ? -1 : findNamed(pts, RX.catch, b1 + 1, hi);
    if (catchNamed >= 0) iBack = catchNamed;
    if (iTop === b0 || iBack === b1) {
      if (how === 'named') { const g = ditchOnSide(section, side, Object.assign({}, o, { _geomOnly: true })); if (!g.none) { g.how = 'geometry (named flowline had no slopes beside it)'; return g; } }
      return { side, none: true, reason: iTop === b0 ? 'no foreslope found inside the low point' : 'no backslope found outside the low point' };
    }
    const fl = Math.min.apply(null, pts.slice(b0, b1 + 1).map(p => p.z));
    const B = pts[b1].u - pts[b0].u;
    const top = pts[iTop], back = pts[iBack];
    const dFore = top.z - fl, dBack = back.z - fl;
    const Zfore = (pts[b0].u - top.u) / Math.max(1e-9, top.z - pts[b0].z);
    const Zback = (back.u - pts[b1].u) / Math.max(1e-9, back.z - pts[b1].z);
    const Dd = Math.min(dFore, dBack);
    if (how === 'named' && !(Dd > 0.05)) { const g = ditchOnSide(section, side, Object.assign({}, o, { _geomOnly: true })); if (!g.none) { g.how = 'geometry (named flowline sat above its slope tops)'; return g; } return Object.assign(g, { reason: 'named flowline is not below the slope tops (' + Dd.toFixed(2) + ' ft); ' + g.reason }); }
    if (how === 'geometry' && Dd < o.minDepth) return { side, none: true, reason: 'low point only ' + Dd.toFixed(2) + ' ft below the lower slope top (< ' + o.minDepth + ' ft)' };
    const flOff = (pts[b0].off + pts[b1].off) / 2;
    // irregular section between the two tops, in offset order, for capacity
    const slice = pts.slice(iTop, iBack + 1).map(p => [p.off, p.z]).sort((a, b) => a[0] - b[0]);
    const res = {
      side, none: false, how: how + (hingeNamed >= 0 ? ' + hinge name' : '') + (catchNamed >= 0 ? ' + catch name' : ''),
      station: section.station,
      fl, flOff, B,
      foreTop: { off: top.off, z: top.z, name: top.name },
      backTop: { off: back.off, z: back.z, name: back.name },
      bottomL: { off: pts[b0].off, z: pts[b0].z }, bottomR: { off: pts[b1].off, z: pts[b1].z },
      Zfore, Zback, dFore, dBack, Dd,
      topWidth: Math.abs(back.off - top.off),
      controls: dFore <= dBack ? 'foreslope' : 'backslope',
      pts: slice,
      warn: []
    };
    if (Zfore < 2) res.warn.push('foreslope steeper than 2:1');
    if (Zback < 1.5) res.warn.push('backslope steeper than 1.5:1');
    if (Dd < o.minDepth) res.warn.push('only ' + Dd.toFixed(2) + ' ft deep');
    if (B > 20) res.warn.push('bottom wider than 20 ft: check detection');
    return res;
  }

  /** Median ditch: a valley between the two roadside ditches (between their inner slope tops), e.g. the
      ditch between the lanes of a divided highway. Walks left to right, so the foreslope (Z1) is the
      left slope and the backslope (Z2) the right one. */
  function medianDitch(section, L, R, opt) {
    const o = Object.assign({}, DEFAULTS, opt || {});
    const lo = L && !L.none ? L.foreTop.off : -Infinity, hi = R && !R.none ? R.foreTop.off : Infinity;
    const band = section.points.filter(p => p.off >= lo - 1e-9 && p.off <= hi + 1e-9);
    if (band.length < 3) return { side: 'M', none: true, reason: 'no points between the roadside ditches' };
    const named = band.some(p => RX.fl.test(tag(p)) && isMedian(p));
    // only call it a median when names say so or a real valley lies between two roadway sides
    const d = ditchOnSide({ station: section.station, points: band }, 'R', Object.assign({}, o, { cl: band[0].off, _median: true }));
    d.side = 'M';
    if (d.none) return d;
    if (!named && (!(d.foreTop.off > lo + 1e-6) || !(d.backTop.off < hi - 1e-6))) return { side: 'M', none: true, reason: 'no valley between the roadside ditches' };
    return d;
  }

  function extractAll(sections, opt) {
    return sections.map(function (s) {
      const L = ditchOnSide(s, 'L', opt), R = ditchOnSide(s, 'R', opt);
      return { station: s.station, label: s.label, L, R, M: medianDitch(s, L, R, opt) };
    });
  }

  /** Irregular-section full capacity (water up to the lower top) with constant n. */
  function irrCapacity(d, n, S) {
    if (!DT || !d || d.none || !(S > 0)) return null;
    const g = DT.irr(d.pts, d.Dd);
    if (!(g.A > 0) || !(g.P > 0)) return null;
    return { A: g.A, P: g.P, T: g.T, R: g.A / g.P, Q: 1.49 / n * g.A * Math.pow(g.A / g.P, 2 / 3) * Math.sqrt(S) };
  }
  function trapCapacity(B, Z1, Z2, D, n, S) {
    if (!(D > 0) || !(S > 0) || !(n > 0)) return null;
    const A = B * D + 0.5 * (Z1 + Z2) * D * D, P = B + D * (Math.hypot(1, Z1) + Math.hypot(1, Z2));
    return { A, P, T: B + (Z1 + Z2) * D, R: A / P, Q: 1.49 / n * A * Math.pow(A / P, 2 / 3) * Math.sqrt(S) };
  }

  /** Reaches between consecutive stations that both have a ditch on that side. */
  function reaches(results, side, opt) {
    const o = Object.assign({}, DEFAULTS, opt || {});
    const out = [];
    for (let i = 0; i + 1 < results.length; i++) {
      const a = results[i][side], b = results[i + 1][side];
      if (!a || !b || a.none || b.none) continue;
      const L = results[i + 1].station - results[i].station;
      if (!(L > 0)) continue;
      const grade = (a.fl - b.fl) / L; // + : flowline falls up-station
      const B = (a.B + b.B) / 2, Z1 = (a.Zfore + b.Zfore) / 2, Z2 = (a.Zback + b.Zback) / 2, Dd = Math.min(a.Dd, b.Dd);
      const S = Math.abs(grade);
      const trap = trapCapacity(B, Z1, Z2, Dd, o.n, S);
      const ctrl = a.Dd <= b.Dd ? a : b;
      const irr = irrCapacity(ctrl, o.n, S);
      out.push({
        side, staFrom: results[i].station, staTo: results[i + 1].station, length: L,
        flFrom: a.fl, flTo: b.fl, offFrom: a.flOff, offTo: b.flOff, grade, flow: grade > 0 ? 'up-station' : grade < 0 ? 'down-station' : 'flat',
        B, Z1, Z2, Dd, n: o.n, trap, irr, note: ''
      });
    }
    // low / high points where the flowline grade changes direction
    for (let i = 0; i + 1 < out.length; i++) {
      if (out[i].staTo !== out[i + 1].staFrom) continue;
      const g1 = out[i].grade, g2 = out[i + 1].grade;
      if (g1 > 0 && g2 < 0) out[i].note = 'Low point at end station (sag): needs an outfall or culvert';
      else if (g1 < 0 && g2 > 0) out[i].note = 'High point at end station: ditch splits here';
    }
    out.forEach(r => { if (Math.abs(r.grade) < 0.001) r.note = (r.note ? r.note + '; ' : '') + 'Grade under 0.1%: check ponding'; });
    assignRuns(out);
    return out;
  }

  /* Split one side's reaches into runs: a run is a stretch that drains one way, from a high point
     (or the start of the ditch) to a low point (or the end). Breaks at every change of flow
     direction and at gaps where no ditch was found. Sets r.run, r.runDir (+1 up-station,
     -1 down-station), r.runPos (0 = most upstream reach) and returns the run list. */
  function assignRuns(list) {
    const runs = [];
    let cur = null, prev = null;
    const sgn = g => Math.abs(g) < 1e-9 ? 0 : g > 0 ? 1 : -1;
    for (const r of list) {
      const s = sgn(r.grade);
      const gap = !prev || Math.abs(prev.staTo - r.staFrom) > 1e-6;
      if (gap || (s !== 0 && cur.dir !== 0 && s !== cur.dir)) {
        cur = { id: runs.length + 1, side: r.side, dir: s, reaches: [] };
        runs.push(cur);
      } else if (cur.dir === 0 && s !== 0) cur.dir = s;
      cur.reaches.push(r);
      prev = r;
    }
    for (const run of runs) {
      if (run.dir === 0) run.dir = 1;
      const rs = run.reaches;
      run.from = rs[0].staFrom; run.to = rs[rs.length - 1].staTo;
      run.outfall = run.dir > 0 ? run.to : run.from;
      run.high = run.dir > 0 ? run.from : run.to;
      const ordered = run.dir > 0 ? rs : rs.slice().reverse();
      ordered.forEach((r, k) => { r.run = run.id; r.runDir = run.dir; r.runPos = k; });
      run.ordered = ordered;
    }
    // what is at each outfall: a sag shared with the next run, or the end of the ditch
    for (const run of runs) {
      const other = runs.find(o => o !== run && Math.abs(o.outfall - run.outfall) < 1e-6);
      run.outfallType = other ? 'low point (sag)' : 'end of ditch';
      run.joins = other ? other.id : null;
    }
    list.runs = runs;
    return runs;
  }

  /* Rational method per reach, accumulated down each run: Q = i * sum(C*A) (TxDOT HDM Ch. 4, Q = CIA/Z, Z = 1).
     o: {i (in/hr), C (default runoff coefficient), aPer100 (default acres per 100 ft of ditch)}.
     A reach's own r.Cin / r.Ain override the defaults. Sets r.C, r.A, r.sumA, r.sumCA, r.Qr. */
  function rational(list, o) {
    const i = Number(o && o.i), C0 = Number(o && o.C), a100 = Number(o && o.aPer100);
    for (const r of list) {
      r.C = r.Cin != null ? r.Cin : (Number.isFinite(C0) ? C0 : null);
      r.A = r.Ain != null ? r.Ain : (Number.isFinite(a100) && a100 > 0 ? a100 * r.length / 100 : null);
      r.CA = r.C != null && r.A != null ? r.C * r.A : null;
    }
    for (const run of list.runs || assignRuns(list)) {
      let sA = 0, sCA = 0;
      for (const r of run.ordered) {
        sA += r.A || 0; sCA += r.CA || 0;
        r.sumA = sA; r.sumCA = sCA;
        r.Qr = i > 0 && sCA > 0 ? i * sCA : null;
      }
      const last = run.ordered[run.ordered.length - 1];
      run.Qout = last.Qr; run.sumA = last.sumA;
    }
    return list;
  }

  /* One flow per ditch. A ditch is one run: high point (or start) to its low point / outfall.
     Each reach between two cross sections adds Q·L/Lditch and passes it downstream, so the reach at the
     outfall carries the full Q. qOf(run) gives the ditch's Q. */
  function runFlow(list, o) {
    const qOf = (o && o.qOf) || (() => null);
    for (const run of list.runs || assignRuns(list)) {
      const q = Number(qOf(run)), Lrun = run.ordered.reduce((a, r) => a + r.length, 0);
      run.Qtotal = q > 0 ? q : null; run.length = Lrun;
      let cum = 0;
      for (const r of run.ordered) {
        cum += r.length; r.cumL = cum;
        r.Qshare = run.Qtotal && Lrun > 0 ? run.Qtotal * r.length / Lrun : null;
        r.Qrun = run.Qtotal ? (Lrun > 0 ? run.Qtotal * cum / Lrun : run.Qtotal) : null;
      }
    }
    return list;
  }

  const API = { DEFAULTS, RX, ditchOnSide, extractAll, reaches, assignRuns, rational, runFlow, trapCapacity, irrCapacity, sidePoints };
  if (typeof module !== 'undefined') module.exports = API; else root.XSDitch = API;
})(typeof window !== 'undefined' ? window : globalThis);
