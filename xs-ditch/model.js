/* XS Ditch analysis model: one pure pipeline from parsed sections to reaches with hydraulics.
   sections + settings + your edits -> results per station (L / M / R ditch) and reaches per side,
   each reach with design Q, normal depth, area, velocity, shear, freeboard and capacity status.
   Used by the page, the Excel and the printed report, and tested in node (test.js). Units: ft, cfs, lb/ft². */
(function (root) {
  'use strict';
  const req = n => (typeof require !== 'undefined' ? require(n) : null);
  const X = root.XSDitch || req('./extract.js');
  const DT = root.DT || req('../ditch/calc.js');

  const SIDES = ['L', 'M', 'R'];
  const SIDE_NAME = { L: 'Left', M: 'Median', R: 'Right' };
  const GAMMA = 62.4;

  /* Linings for the erosion check. Permissible shear τp from the TxDOT Hydraulic Design Manual Ch. 7 Sec. 3
     table "Permissible Shear Stresses for Various Linings" (same table as the Ditch tool). Rigid linings are
     non-erodible. n: only concrete sets its own n (HEC-15 Table 2.1, 0.013); the others keep the ditch's n. */
  const LININGS = {
    grassE: { name: 'Grass, retardance E', short: 'GRASS', tp: 0.35 },
    grassD: { name: 'Grass, retardance D', short: 'GRASS', tp: 0.60 },
    grassC: { name: 'Grass, retardance C', short: 'GRASS', tp: 1.00 },
    grassB: { name: 'Grass, retardance B', short: 'GRASS', tp: 2.10 },
    mat: { name: 'Synthetic mat (TRM)', short: 'TRM', tp: 2.00 },
    rock6: { name: 'Rock riprap, D50 6 in', short: 'RIPRAP', tp: 2.50 },
    rock12: { name: 'Rock riprap, D50 12 in', short: 'RIPRAP', tp: 5.00 },
    concrete: { name: 'Concrete', short: 'CONC', tp: null, rigid: true, n: 0.013 }
  };
  // what to try, in order, when a reach erodes
  const LINING_LADDER = ['grassE', 'grassD', 'grassC', 'mat', 'grassB', 'rock6', 'rock12', 'concrete'];

  const DEFAULT_SETTINGS = {
    project: '', cl: 0, minDepth: 0.5, flatSlope: 0.05, breakSlope: 0.10, n: 0.035,
    flow: 'rational', Q: { L: null, M: null, R: null }, rat: { i: null, C: 0.6, aPer100: null },
    storm: '25-YR', fb: 0.5, lining: 'grassC'
  };
  function settingsWith(s) {
    const o = Object.assign({}, DEFAULT_SETTINGS, s || {});
    o.Q = Object.assign({}, DEFAULT_SETTINGS.Q, s && s.Q);
    o.rat = Object.assign({}, DEFAULT_SETTINGS.rat, s && s.rat);
    return o;
  }

  const skey = (station, side) => side + '@' + Number(station).toFixed(3);
  const rkey = (side, run) => side + ':' + run.from.toFixed(3) + ':' + run.to.toFixed(3);
  const okey = r => r.side + ':' + r.staFrom.toFixed(3);
  const ditchName = (side, run) => SIDE_NAME[side] + ' ditch ' + run.id;
  /** A name the user typed for a ditch: trimmed, single line, at most 60 characters (blank means the default). */
  const cleanName = v => (v == null ? '' : String(v)).replace(/\s+/g, ' ').trim().slice(0, 60);

  /* ---------- trapezoid hydraulics ---------- */
  const trapA = (B, Z1, Z2, y) => B * y + 0.5 * (Z1 + Z2) * y * y;
  const trapP = (B, Z1, Z2, y) => B + y * (Math.hypot(1, Z1) + Math.hypot(1, Z2));
  function trapQ(B, Z1, Z2, y, n, S) {
    if (!(y > 0) || !(S > 0) || !(n > 0)) return 0;
    const A = trapA(B, Z1, Z2, y), P = trapP(B, Z1, Z2, y);
    return 1.49 / n * A * Math.pow(A / P, 2 / 3) * Math.sqrt(S);
  }
  /** Normal depth in a trapezoid (same solver as before: Ditch tool's DT.normalDepth with constant n). */
  function normalDepth(B, Z1, Z2, n, S, Q, Dd) {
    if (!(Q > 0) || !(S > 0) || !(n > 0)) return null;
    if (DT) {
      try {
        const nd = DT.normalDepth({ shape: B > 0.01 ? 'trap' : 'v', B, Z1, Z2, S, Dd }, { type: 'fixed', n }, Q);
        return Number.isFinite(nd.d) ? nd.d : null;
      } catch (_) { return null; }
    }
    let lo = 0, hi = Math.max(50, (Dd || 5) * 5);
    if (trapQ(B, Z1, Z2, hi, n, S) < Q) return null;
    for (let k = 0; k < 200; k++) { const m = (lo + hi) / 2; if (trapQ(B, Z1, Z2, m, n, S) < Q) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  /** Flow state at depth y: area, wetted perimeter, R, V, velocity head, top width, Froude, max shear γyS. */
  function hydraulics(B, Z1, Z2, y, Q, S) {
    if (!(y > 0) || !(Q > 0)) return null;
    const A = trapA(B, Z1, Z2, y), P = trapP(B, Z1, Z2, y), T = B + (Z1 + Z2) * y, V = Q / A;
    return { A, P, R: A / P, V, hv: V * V / 64.4, T, Fr: V / Math.sqrt(32.2 * A / T), tau: GAMMA * y * S };
  }

  /* ---------- ditch from your two picked edges ---------- */
  /** Build the ditch at one station from two offsets you picked (inside top and outside top), using the
      report points between them. Same fields as extract.ditchOnSide. Median and right: left edge first. */
  function ditchFromEdges(section, side, offA, offB, opt) {
    const o = Object.assign({}, X.DEFAULTS, opt || {});
    const lo = Math.min(offA, offB), hi = Math.max(offA, offB);
    const sgn = side === 'L' ? -1 : 1;
    const pts = section.points.filter(p => p.off >= lo - 1e-6 && p.off <= hi + 1e-6)
      .map(p => ({ u: sgn * p.off, off: p.off, z: p.z, name: p.name || '' }))
      .sort((a, b) => a.u - b.u);
    if (pts.length < 3) return { side, none: true, reason: 'fewer than 3 report points between the edges you picked' };
    let iFL = 0; pts.forEach((p, i) => { if (p.z < pts[iFL].z) iFL = i; });
    if (iFL === 0 || iFL === pts.length - 1) return { side, none: true, reason: 'the lowest point between your edges is at an edge, so there is no ditch between them' };
    const zFL0 = pts[iFL].z, sl = (a, b) => (b.z - a.z) / Math.max(1e-9, b.u - a.u);
    let b0 = iFL, b1 = iFL;
    while (b0 > 1 && Math.abs(sl(pts[b0 - 1], pts[b0])) <= o.flatSlope && pts[b0 - 1].z - zFL0 <= o.bottomTol) b0--;
    while (b1 < pts.length - 2 && Math.abs(sl(pts[b1], pts[b1 + 1])) <= o.flatSlope && pts[b1 + 1].z - zFL0 <= o.bottomTol) b1++;
    const top = pts[0], back = pts[pts.length - 1];
    const fl = Math.min.apply(null, pts.slice(b0, b1 + 1).map(p => p.z));
    const dFore = top.z - fl, dBack = back.z - fl, Dd = Math.min(dFore, dBack);
    const res = {
      side, none: false, how: 'picked by you', station: section.station, fl, flOff: (pts[b0].off + pts[b1].off) / 2, B: pts[b1].u - pts[b0].u,
      foreTop: { off: top.off, z: top.z, name: top.name }, backTop: { off: back.off, z: back.z, name: back.name },
      bottomL: { off: pts[b0].off, z: pts[b0].z }, bottomR: { off: pts[b1].off, z: pts[b1].z },
      Zfore: (pts[b0].u - top.u) / Math.max(1e-9, top.z - pts[b0].z), Zback: (back.u - pts[b1].u) / Math.max(1e-9, back.z - pts[b1].z),
      dFore, dBack, Dd, topWidth: Math.abs(back.off - top.off), controls: dFore <= dBack ? 'foreslope' : 'backslope',
      pts: pts.map(p => [p.off, p.z]).sort((a, b) => a[0] - b[0]), warn: [], edited: true
    };
    if (!(Dd > 0)) return { side, none: true, reason: 'one of your edges is not above the flowline' };
    return res;
  }

  /* ---------- your edits on top of what was detected ----------
     edits[skey(station, side)] = { exclude, pick: [offA, offB], fl, B, Zfore, Zback, Dd } */
  const EDIT_FIELDS = ['fl', 'B', 'Zfore', 'Zback', 'Dd'];
  function applyEdits(sections, results, edits, opt) {
    if (!edits) return results;
    results.forEach(function (res, i) {
      for (const side of SIDES) {
        const e = edits[skey(res.station, side)];
        if (!e) continue;
        if (e.exclude) { res[side] = { side, none: true, reason: 'left out by you', excluded: true, was: res[side] }; continue; }
        let d = res[side];
        if (e.pick) {
          const p = ditchFromEdges(sections[i], side, e.pick[0], e.pick[1], opt);
          if (p.none) { res[side] = Object.assign(p, { reason: 'your picked edges: ' + p.reason }); continue; }
          d = p;
        }
        if (!d || d.none) continue;
        const has = EDIT_FIELDS.some(k => Number.isFinite(e[k]));
        if (!has && !e.pick) continue;
        d = Object.assign({}, d, { warn: d.warn ? d.warn.slice() : [], edited: true, detected: res[side] });
        for (const k of EDIT_FIELDS) if (Number.isFinite(e[k])) d[k] = e[k];
        if (Number.isFinite(e.Dd)) d.controls = 'your value';
        d.topWidth = d.B + (d.Zfore + d.Zback) * d.Dd;
        res[side] = d;
      }
    });
    return results;
  }

  /* ---------- the whole pipeline ----------
     input: {sections, settings, edits, reachIn (C/A per reach), runQ (Q per ditch), ditchProps (lining / n per ditch)} */
  function analyse(input) {
    const st = settingsWith(input.settings);
    const opt = { cl: st.cl || 0, minDepth: st.minDepth, flatSlope: st.flatSlope, breakSlope: st.breakSlope, n: st.n };
    const results = applyEdits(input.sections, X.extractAll(input.sections, opt), input.edits, opt);
    const reaches = {};
    for (const side of SIDES) {
      const list = X.reaches(results, side, opt);
      list.forEach(function (r) { const ov = input.reachIn && input.reachIn[okey(r)]; if (ov) { r.Cin = ov.C; r.Ain = ov.A; } });
      X.rational(list, st.rat);
      X.runFlow(list, { qOf: run => input.runQ && input.runQ[rkey(side, run)] });
      for (const run of list.runs || []) {
        const dp = (input.ditchProps && input.ditchProps[rkey(side, run)]) || {};
        const linKey = LININGS[dp.lining] ? dp.lining : LININGS[st.lining] ? st.lining : 'grassC';
        const lin = LININGS[linKey];
        const n = Number.isFinite(dp.n) && dp.n > 0 ? dp.n : lin.n || st.n;
        run.lining = linKey; run.n = n;
        run.customName = cleanName(dp.name); run.name = run.customName || ditchName(side, run);
        for (const r of run.reaches) {
          r.lining = linKey; r.runName = run.name;
          if (Math.abs(n - r.n) > 1e-12) {
            const S = Math.abs(r.grade);
            r.trap = X.trapCapacity(r.B, r.Z1, r.Z2, r.Dd, n, S);
            if (r.irr) r.irr = Object.assign({}, r.irr, { Q: r.irr.Q * r.n / n });
            r.n = n; r.nOverride = n;
          }
        }
      }
      list.forEach(function (r) {
        const Q = st.flow === 'rational' ? r.Qr : st.flow === 'manual' ? st.Q[side] : st.flow === 'run' ? r.Qrun : null;
        r.Q = Q > 0 ? Q : null;
        const S = Math.abs(r.grade);
        r.y = r.Q ? normalDepth(r.B, r.Z1, r.Z2, r.n, S, r.Q, r.Dd) : null;
        r.h = r.y != null ? hydraulics(r.B, r.Z1, r.Z2, r.y, r.Q, S) : null;
        r.fb = r.y != null ? r.Dd - r.y : null;
        r.Qfull = r.trap ? r.trap.Q : null;
        r.cap = r.Q > 0 && r.Qfull != null ? (r.Qfull >= r.Q ? 'OK' : 'OVER') : null;
        r.fbOk = r.fb != null ? r.fb >= st.fb - 1e-9 : null;
        const lin = LININGS[r.lining];
        r.tp = lin ? lin.tp : null;
        r.erodes = r.h && r.tp != null ? r.h.tau > r.tp + 1e-9 : false;
      });
      reaches[side] = list;
    }
    return { settings: st, results, reaches };
  }

  /* ---------- what would fix a reach ---------- */
  /** Bottom width that carries Q at depth Dd − freeboard (null if a 100 ft bottom is not enough). */
  function widthFor(r, fb) {
    const S = Math.abs(r.grade), yT = r.Dd - fb;
    if (!(r.Q > 0) || !(S > 0) || !(yT > 0.05)) return null;
    if (trapQ(r.B, r.Z1, r.Z2, yT, r.n, S) >= r.Q) return r.B;
    let lo = r.B, hi = 100;
    if (trapQ(hi, r.Z1, r.Z2, yT, r.n, S) < r.Q) return null;
    for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (trapQ(m, r.Z1, r.Z2, yT, r.n, S) < r.Q) lo = m; else hi = m; }
    return hi;
  }
  function fixes(r, settings) {
    const st = settingsWith(settings), out = [];
    if (!(r.Q > 0) || r.y == null) return out;
    const S = Math.abs(r.grade), fb = st.fb;
    if (r.cap === 'OVER' || r.fbOk === false) {
      const Bn = widthFor(r, fb);
      if (Bn != null && Bn > r.B + 0.05) out.push({ kind: 'widen', B: Math.ceil(Bn * 2) / 2, text: 'Widen the bottom to ' + (Math.ceil(Bn * 2) / 2).toFixed(1) + ' ft (now ' + r.B.toFixed(1) + ' ft)' });
      out.push({ kind: 'deepen', Dd: Math.ceil((r.y + fb) * 10) / 10, text: 'Deepen to ' + (Math.ceil((r.y + fb) * 10) / 10).toFixed(1) + ' ft (now ' + r.Dd.toFixed(2) + ' ft) for ' + fb + ' ft freeboard' });
      if (r.lining !== 'concrete') {
        const yc = normalDepth(r.B, r.Z1, r.Z2, LININGS.concrete.n, S, r.Q, r.Dd);
        if (yc != null && r.Dd - yc >= fb) out.push({ kind: 'lining', lining: 'concrete', text: 'Pave it: concrete (n 0.013) runs ' + yc.toFixed(2) + ' ft deep, freeboard ' + (r.Dd - yc).toFixed(2) + ' ft' });
      }
    }
    if (r.erodes) {
      const tau = r.h.tau;
      const k = LINING_LADDER.find(k => LININGS[k].rigid || LININGS[k].tp >= tau);
      if (k && k !== r.lining) out.push({ kind: 'lining', lining: k, text: 'Line it: ' + LININGS[k].name + (LININGS[k].rigid ? ' (non-erodible)' : ' (τp ' + LININGS[k].tp.toFixed(2) + ' ≥ τd ' + tau.toFixed(2) + ' lb/ft²)') });
    }
    return out;
  }

  /* ---------- per-ditch summary ---------- */
  function ditchSummary(list, side) {
    return (list.runs || []).map(function (run) {
      const rs = run.reaches;
      const withQ = rs.filter(r => r.y != null);
      const max = (a, f) => a.length ? Math.max.apply(null, a.map(f)) : null, min = (a, f) => a.length ? Math.min.apply(null, a.map(f)) : null;
      const Qout = max(rs.filter(r => r.Q > 0), r => r.Q);
      const status = rs.some(r => r.cap === 'OVER') ? 'over' : rs.some(r => r.erodes) ? 'erodes' : rs.some(r => r.fbOk === false) ? 'freeboard' : withQ.length ? 'ok' : 'noq';
      return {
        side, id: run.id, name: run.name || ditchName(side, run), customName: run.customName || '', key: rkey(side, run), run, from: run.from, to: run.to, dir: run.dir, outfall: run.outfall, outfallType: run.outfallType, joins: run.joins,
        length: rs.reduce((a, r) => a + r.length, 0), reaches: rs.length, lining: run.lining, n: run.n,
        Qout, ymax: max(withQ, r => r.y), fbMin: min(withQ, r => r.fb), Vmax: max(withQ, r => r.h.V), tauMax: max(withQ, r => r.h.tau),
        capMin: min(rs.filter(r => r.Qfull != null), r => r.Qfull), gradeMin: min(rs, r => Math.abs(r.grade)), gradeMax: max(rs, r => Math.abs(r.grade)), status
      };
    });
  }

  const API = { SIDES, SIDE_NAME, LININGS, LINING_LADDER, DEFAULT_SETTINGS, settingsWith, skey, rkey, okey, ditchName, cleanName, EDIT_FIELDS,
    trapA, trapP, trapQ, normalDepth, hydraulics, ditchFromEdges, applyEdits, analyse, widthFor, fixes, ditchSummary };
  if (typeof module !== 'undefined') module.exports = API; else root.XSModel = API;
})(typeof window !== 'undefined' ? window : globalThis);
