/* Culvert Claude – hydraulics engine (US customary: ft, cfs, ft/s).
   Inlet control: FHWA HDS-5 (3rd ed., 2012) Appendix A equations, Form 1 / Form 2, with the
   3.5 < Q/AD^0.5 < 4.0 transition. Outlet control: water-surface profile through the barrel
   (standard step, Manning friction), pressure flow where the profile reaches the crown,
   entrance loss Ke·V²/2g, as HY-8 does; the HDS-5 full-flow nomograph value is reported too.
   Supercritical barrels: S2 profile from critical depth at the inlet, with a momentum
   hydraulic-jump check against the tailwater. Roadway overtopping: broad-crested weir
   (HDS-5 Eq. 3.9, Fig. 3.11 coefficients and submergence), balanced with the culvert by bisection.
   Shared by the browser (window.CC) and node (module.exports.CC). */
(function (root) {
'use strict';
const g = 32.174, kM = 1.486, KF = 2 * g / (kM * kM); // full-flow friction: Hf = KF·n²·L/R^(4/3) · V²/2g

/* ---------- Inlets (HDS-5 Table A.1 coefficients; Ke from HDS-5 Table C.2) ---------- */
const INLETS = {
  circular: [
    { id: 'c_sq_hw', name: 'Concrete, square edge with headwall', chart: 'HDS-5 Chart 1, scale 1', form: 1, K: 0.0098, M: 2.0, c: 0.0398, Y: 0.67, Ks: -0.5, Ke: 0.5 },
    { id: 'c_gr_hw', name: 'Concrete, groove end with headwall', chart: 'HDS-5 Chart 1, scale 2', form: 1, K: 0.0018, M: 2.0, c: 0.0292, Y: 0.74, Ks: -0.5, Ke: 0.2 },
    { id: 'c_gr_pr', name: 'Concrete, groove end projecting', chart: 'HDS-5 Chart 1, scale 3', form: 1, K: 0.0045, M: 2.0, c: 0.0317, Y: 0.69, Ks: -0.5, Ke: 0.2 },
    { id: 'm_hw', name: 'Corrugated metal, headwall', chart: 'HDS-5 Chart 2, scale 1', form: 1, K: 0.0078, M: 2.0, c: 0.0379, Y: 0.69, Ks: -0.5, Ke: 0.5 },
    { id: 'm_mit', name: 'Corrugated metal, mitered to slope', chart: 'HDS-5 Chart 2, scale 2', form: 1, K: 0.0210, M: 1.33, c: 0.0463, Y: 0.75, Ks: 0.7, Ke: 0.7 },
    { id: 'm_pr', name: 'Corrugated metal, projecting', chart: 'HDS-5 Chart 2, scale 3', form: 1, K: 0.0340, M: 1.50, c: 0.0553, Y: 0.54, Ks: -0.5, Ke: 0.9 },
    { id: 'c_bv45', name: 'Beveled ring, 45° bevels', chart: 'HDS-5 Chart 3, scale A', form: 1, K: 0.0018, M: 2.50, c: 0.0300, Y: 0.74, Ks: -0.5, Ke: 0.2 },
    { id: 'c_bv34', name: 'Beveled ring, 33.7° bevels', chart: 'HDS-5 Chart 3, scale B', form: 1, K: 0.0018, M: 2.50, c: 0.0243, Y: 0.83, Ks: -0.5, Ke: 0.2 }
  ],
  box: [
    { id: 'b_30', name: 'Wingwalls flared 30°–75°, square edge', chart: 'HDS-5 Chart 8, scale 1', form: 1, K: 0.026, M: 1.0, c: 0.0347, Y: 0.81, Ks: -0.5, Ke: 0.4 },
    { id: 'b_90', name: 'Headwall 90° or wingwalls 15°, square edge', chart: 'HDS-5 Chart 8, scale 2', form: 1, K: 0.061, M: 0.75, c: 0.0400, Y: 0.80, Ks: -0.5, Ke: 0.5 },
    { id: 'b_0', name: 'Wingwalls 0° (sides extended), square edge', chart: 'HDS-5 Chart 8, scale 3', form: 1, K: 0.061, M: 0.75, c: 0.0423, Y: 0.82, Ks: -0.5, Ke: 0.7 },
    { id: 'b_45b', name: 'Wingwalls 45°, top edge beveled', chart: 'HDS-5 Chart 9, scale 1', form: 2, K: 0.510, M: 0.667, c: 0.0309, Y: 0.80, Ks: -0.5, Ke: 0.2 },
    { id: 'b_18b', name: 'Wingwalls 18°–33.7°, top edge beveled', chart: 'HDS-5 Chart 9, scale 2', form: 2, K: 0.486, M: 0.667, c: 0.0249, Y: 0.83, Ks: -0.5, Ke: 0.2 },
    { id: 'b_ch', name: 'Headwall 90°, ¾-inch chamfers', chart: 'HDS-5 Chart 10, scale 1', form: 2, K: 0.515, M: 0.667, c: 0.0375, Y: 0.79, Ks: -0.5, Ke: 0.5 },
    { id: 'b_bv45', name: 'Headwall 90°, 45° bevels', chart: 'HDS-5 Chart 10, scale 2', form: 2, K: 0.495, M: 0.667, c: 0.0314, Y: 0.82, Ks: -0.5, Ke: 0.2 },
    { id: 'b_bv34', name: 'Headwall 90°, 33.7° bevels', chart: 'HDS-5 Chart 10, scale 3', form: 2, K: 0.486, M: 0.667, c: 0.0252, Y: 0.865, Ks: -0.5, Ke: 0.2 }
  ]
};
const MATERIALS = {
  concrete: { name: 'Concrete', n: 0.012 },
  cmp: { name: 'Corrugated metal (2⅔ × ½ in)', n: 0.024 },
  hdpe: { name: 'Smooth-lined plastic (HDPE/PVC)', n: 0.012 },
  custom: { name: 'Custom n', n: null }
};
function inletById(shape, id) { const list = INLETS[shape] || INLETS.circular; return list.find(i => i.id === id) || list[0]; }

/* ---------- Section geometry ---------- */
function sec(shape, span, rise) { return shape === 'box' ? { shape: 'box', B: span, D: rise } : { shape: 'circular', B: rise, D: rise }; }
function geo(s, y) {
  const D = s.D;
  if (s.shape === 'box') {
    if (y >= D) return { A: s.B * D, T: 0, P: 2 * (s.B + D), full: true };
    y = Math.max(y, 1e-9); return { A: s.B * y, T: s.B, P: s.B + 2 * y, full: false };
  }
  if (y >= D) return { A: Math.PI * D * D / 4, T: 0, P: Math.PI * D, full: true };
  y = Math.max(y, 1e-9);
  const th = 2 * Math.acos(1 - 2 * y / D);
  return { A: D * D / 8 * (th - Math.sin(th)), T: D * Math.sin(th / 2), P: D * th / 2, full: false };
}
function fullA(s) { return geo(s, s.D).A; }
function fullR(s) { const G = geo(s, s.D); return G.A / G.P; }
/* first moment of flow area about the water surface (A·ȳ), for the momentum function */
function firstMoment(s, y) {
  if (s.shape === 'box') { const h = Math.min(y, s.D); return s.B * h * h / 2 + (y > s.D ? s.B * s.D * (y - s.D) : 0); }
  const D = s.D, h = Math.min(y, D), n = 96, dz = h / n; let m = 0;
  for (let i = 0; i < n; i++) { const z = (i + 0.5) * dz, w = 2 * Math.sqrt(Math.max(0, z * (D - z))); m += w * dz * (h - z); }
  if (y > D) m += fullA(s) * (y - D);
  return m;
}
function momentumFn(s, Q, y) { const A = geo(s, y).A; return Q * Q / (g * A) + firstMoment(s, y); }
function sf(s, Q, n, y) { const G = geo(s, y), V = Q / G.A, R = G.A / G.P; return Math.pow(n * V / kM, 2) / Math.pow(R, 4 / 3); }
function energy(s, Q, y) { const V = Q / geo(s, Math.min(y, s.D)).A; return y + V * V / 2 / g; }
function froude(s, Q, y) { const G = geo(s, y); if (G.full || G.T <= 0) return NaN; const V = Q / G.A; return V / Math.sqrt(g * G.A / G.T); }

function bisect(f, a, b, it) { let fa = f(a); for (let i = 0; i < (it || 100); i++) { const m = (a + b) / 2, fm = f(m); if ((fm > 0) === (fa > 0)) { a = m; fa = fm; } else b = m; } return (a + b) / 2; }
function criticalDepth(s, Q) {
  if (Q <= 0) return 0;
  const top = s.shape === 'box' ? s.D : 0.999 * s.D;
  const f = y => { const G = geo(s, y); return Q * Q / g - G.A * G.A * G.A / G.T; };
  if (f(top) > 0) return top; // critical depth at or above the crown
  return bisect(f, 1e-6 * s.D, top);
}
function normalDepth(s, Q, n, S) {
  if (Q <= 0) return 0; if (!(S > 0)) return Infinity;
  const q = y => { const G = geo(s, y); return kM / n * G.A * Math.pow(G.A / G.P, 2 / 3) * Math.sqrt(S); };
  const top = s.shape === 'box' ? s.D * 0.99999 : 0.938 * s.D;
  if (q(top) < Q) return s.D; // barrel would flow full at normal depth
  return bisect(y => q(y) - Q, 1e-6 * s.D, top);
}
function fullFlowCapacity(s, n, S) { const A = fullA(s), R = fullR(s); return S > 0 ? kM / n * A * Math.pow(R, 2 / 3) * Math.sqrt(S) : 0; }

/* ---------- Inlet control (HDS-5 Appendix A) ---------- */
function inletControl(inl, s, Q, S) {
  const D = s.D, A = fullA(s), X = Q / (A * Math.sqrt(D)), Ks = inl.Ks == null ? -0.5 : inl.Ks;
  const unsub = x => {
    const q = x * A * Math.sqrt(D);
    if (inl.form === 2) return inl.K * Math.pow(x, inl.M);
    const dc = criticalDepth(s, q), Hc = energy(s, q, dc);
    return Hc / D + inl.K * Math.pow(x, inl.M) + Ks * S;
  };
  const sub = x => inl.c * x * x + inl.Y + Ks * S;
  let r, regime;
  if (X <= 3.5) { r = unsub(X); regime = 'unsubmerged'; }
  else if (X >= 4.0) { r = sub(X); regime = 'submerged'; }
  else { const a = unsub(3.5), b = sub(4.0); r = a + (b - a) * (X - 3.5) / 0.5; regime = 'transition'; }
  r = Math.max(r, 0);
  return { X, ratio: r, HW: r * D, regime, unsubAt: unsub(Math.min(X, 3.5)), subAt: sub(Math.max(X, 4.0)) };
}

/* ---------- Gradually varied flow ---------- */
const NSTEP = 160;
/* Subcritical / pressure profile traced upstream from the outlet. h is depth, or pressure head above invert when ≥ D. */
function traceUp(s, Q, n, S0, L, yOut) {
  const dx = L / NSTEP, dc = criticalDepth(s, Q), pts = [];
  let h = yOut, choked = false;
  pts.push(pointAt(s, Q, n, L, h, false));
  for (let i = 1; i <= NSTEP; i++) {
    const x = L - i * dx;
    let hn;
    if (h >= s.D - 1e-9) { // pressure flow: hydraulic grade rises by full-flow friction going upstream
      hn = h + sf(s, Q, n, s.D) * dx - S0 * dx;
      if (hn < s.D) hn = freeStepUp(s, Q, n, S0, dx, s.D * 0.99999, dc);
    } else hn = freeStepUp(s, Q, n, S0, dx, h, dc);
    if (hn == null) { hn = dc; choked = true; }
    h = hn; pts.push(pointAt(s, Q, n, x, h, choked));
  }
  pts.reverse();
  return { pts, yIn: pts[0].h, choked, fullAt: pts.findIndex(p => p.h >= s.D - 1e-9) };
}
function freeStepUp(s, Q, n, S0, dx, y1, dc) {
  const E1 = energy(s, Q, y1), S1 = sf(s, Q, n, y1), rhs = E1 + S1 * dx / 2 - S0 * dx;
  const G = y => energy(s, Q, y) - sf(s, Q, n, y) * dx / 2 - rhs;
  const lo = Math.max(dc, 1e-6);
  if (G(lo) > 0) return null; // energy too low for subcritical flow upstream: control passes to critical depth
  const yTop = s.D * 0.99999;
  if (G(yTop) < 0) { // reaches the crown: switch to pressure flow
    const Ef = energy(s, Q, s.D) - s.D; // velocity head, full
    // pressure head h with E = h + Ef; solve h + Ef - Sf_full·dx/2 = rhs
    return Math.max(s.D, rhs - Ef + sf(s, Q, n, s.D) * dx / 2);
  }
  return bisect(G, lo, yTop, 60);
}
/* Supercritical profile traced downstream from the inlet. */
function traceDown(s, Q, n, S0, L, yIn) {
  const dx = L / NSTEP, dc = criticalDepth(s, Q), pts = [];
  let y = Math.min(yIn, dc * 0.999); pts.push(pointAt(s, Q, n, 0, y, false));
  for (let i = 1; i <= NSTEP; i++) {
    const E1 = energy(s, Q, y), S1 = sf(s, Q, n, y), rhs = E1 + S0 * dx - S1 * dx / 2;
    const G = z => energy(s, Q, z) + sf(s, Q, n, z) * dx / 2 - rhs;
    const lo = 1e-4 * s.D, hi = dc * 0.9999;
    if (G(hi) > 0) y = hi; else if (G(lo) < 0) y = lo; else y = bisect(G, lo, hi, 60);
    pts.push(pointAt(s, Q, n, i * dx, y, false));
  }
  return { pts, yOut: y };
}
function pointAt(s, Q, n, x, h, choked) {
  const full = h >= s.D - 1e-9, G = geo(s, Math.min(h, s.D)), V = Q / G.A;
  return { x, h, y: Math.min(h, s.D), full, V, Fr: full ? NaN : froude(s, Q, h), E: h + V * V / 2 / g, choked: !!choked };
}

/* ---------- One barrel, one discharge ---------- */
/* p: {shape, span, rise, n, inlet (object), invIn, invOut, L}; Q per barrel; tw depth above outlet invert */
function barrel(p, Q, tw) {
  const s = sec(p.shape, p.span, p.rise), D = s.D, L = p.L, S = (p.invIn - p.invOut) / L, n = p.n, inl = p.inlet;
  tw = Math.max(0, tw || 0);
  if (!(Q > 0)) return emptyBarrel(s, S, tw);
  const A = fullA(s), R = fullR(s), Vfull = Q / A, hvFull = Vfull * Vfull / 2 / g;
  const dc = criticalDepth(s, Q), yn = normalDepth(s, Q, n, S);
  const slopeClass = !(S > 0) ? (S === 0 ? 'horizontal' : 'adverse') : (yn < dc ? 'steep' : (Math.abs(yn - dc) < 1e-3 * D ? 'critical' : 'mild'));
  const ic = inletControl(inl, s, Q, S);
  // full-flow losses (HDS-5 Eq. 3.4–3.7)
  const He = inl.Ke * hvFull, Hf = KF * n * n * L / Math.pow(R, 4 / 3) * hvFull, Ho = hvFull, H = He + Hf + Ho;
  const hoNomo = Math.max(tw, (dc + D) / 2), HWnomo = hoNomo + H - S * L; // HDS-5 nomograph approach
  // outlet control: profile method
  const yOutCtl = Math.min(Math.max(tw, dc), D);
  let oc = null, sup = null, jump = null, profile, method;
  const supercritical = slopeClass === 'steep' && tw < dc && yn < D * 0.999;
  if (tw >= D) {
    oc = { HW: tw + H - S * L, method: 'Barrel full: outlet submerged (TW ≥ D)', full: true };
    const up = traceUp(s, Q, n, S, L, tw); oc.HW = Math.max(oc.HW, up.pts[0].h + (1 + inl.Ke) * Math.pow(Q / geo(s, Math.min(up.pts[0].h, D)).A, 2) / 2 / g);
    profile = up.pts; method = 'pressure';
  } else if (!supercritical) {
    const up = traceUp(s, Q, n, S, L, yOutCtl);
    const p0 = up.pts[0], V0 = Q / geo(s, p0.y).A;
    oc = { HW: p0.h + (1 + inl.Ke) * V0 * V0 / 2 / g, method: up.fullAt >= 0 ? 'Water-surface profile, part pressurized' : 'Water-surface profile from the outlet', choked: up.choked };
    profile = up.pts; method = 'sub';
    if (slopeClass === 'steep') { // steep with tailwater above critical: look for a jump
      sup = traceDown(s, Q, n, S, L, dc);
      jump = findJump(s, Q, sup.pts, up.pts);
      if (jump.type === 'swept') { profile = sup.pts; method = 'super'; oc = { HW: HWnomo, method: 'Not applicable: supercritical barrel, jump swept downstream', na: true }; }
      else if (jump.type === 'inside') { profile = sup.pts.filter(q => q.x <= jump.x).concat(up.pts.filter(q => q.x > jump.x)); method = 'jump'; oc = { HW: oc.HW, method: 'Not applicable: the jump sits inside the barrel, so the upstream end stays supercritical and the inlet controls', na: true }; }
    }
  } else {
    sup = traceDown(s, Q, n, S, L, dc); profile = sup.pts; method = 'super';
    oc = { HW: HWnomo, method: 'Not applicable: supercritical barrel with free outlet', na: true };
  }
  const control = (oc && !oc.na && oc.HW > ic.HW) ? 'outlet' : 'inlet';
  const HW = control === 'outlet' ? oc.HW : ic.HW;
  // outlet conditions
  const last = profile[profile.length - 1];
  let yOut = method === 'super' ? last.y : yOutCtl;
  if (method === 'pressure') yOut = D;
  const Vout = Q / geo(s, yOut).A;
  const FrOut = yOut >= D - 1e-9 ? NaN : froude(s, Q, yOut);
  const profType = classifyProfile(slopeClass, method, profile, yn, dc, D, tw);
  const usgs = usgsType({ tw, D, dc, HW, slopeClass, method, profile });
  return { s, Q, S, L, n, D, B: s.B, A, R, dc, yn, slopeClass, ic, inlet: inl, Vfull, hvFull, He, Hf, Ho, H, hoNomo, HWnomo,
    oc, control, HW, HWD: HW / D, tw, yOut, Vout, FrOut, profile, method, jump, profType, usgs,
    capFull: fullFlowCapacity(s, n, S) };
}
function emptyBarrel(s, S, tw) {
  return { s, Q: 0, S, D: s.D, B: s.B, A: fullA(s), R: fullR(s), dc: 0, yn: 0, slopeClass: S > 0 ? 'mild' : 'horizontal', ic: { X: 0, ratio: 0, HW: 0, regime: 'none' },
    Vfull: 0, hvFull: 0, He: 0, Hf: 0, Ho: 0, H: 0, hoNomo: tw, HWnomo: 0, oc: { HW: tw, method: 'No flow' }, control: 'none', HW: Math.max(0, tw - S * 0), HWD: 0,
    tw, yOut: 0, Vout: 0, FrOut: 0, profile: [], method: 'none', jump: null, profType: { code: '—', text: 'No flow' }, usgs: null, capFull: 0 };
}
function findJump(s, Q, sup, sub) {
  // momentum of the supercritical stream vs the subcritical/pressure stream at each station
  const M = (h, choked) => momentumFn(s, Q, h);
  const n = sup.length, dM = sup.map((p, i) => M(sub[i].h) - M(p.h)); // >0: downstream momentum wins → jump at or upstream
  if (dM[n - 1] < 0) return { type: 'swept' };
  if (dM[0] >= 0) return { type: 'drowned' };
  for (let i = 1; i < n; i++) if (dM[i] >= 0) { const t = dM[i - 1] / (dM[i - 1] - dM[i]); const x = sup[i - 1].x + t * (sup[i].x - sup[i - 1].x); return { type: 'inside', x, y1: sup[i].h, y2: sub[i].h }; }
  return { type: 'swept' };
}
function classifyProfile(slope, method, prof, yn, dc, D, tw) {
  if (method === 'pressure') return { code: 'FF', text: 'Full flow (pressure) through the barrel' };
  if (method === 'super') return { code: 'S2', text: 'S2 drawdown: supercritical, from critical depth at the inlet toward normal depth' };
  if (method === 'jump') return { code: 'S2→S1', text: 'S2 supercritical flow, then a hydraulic jump to an S1 backwater profile' };
  const anyFull = prof.some(p => p.full);
  const ymid = prof[Math.floor(prof.length / 2)].h;
  if (slope === 'horizontal') return { code: anyFull ? 'H2+FF' : 'H2', text: 'H2 drawdown on a flat barrel' + (anyFull ? ', pressurized near the outlet' : '') };
  if (slope === 'adverse') return { code: 'A2', text: 'A2 drawdown on an adverse barrel' };
  if (slope === 'steep') return { code: anyFull ? 'S1+FF' : 'S1', text: 'S1 backwater: tailwater drowns the supercritical flow' + (anyFull ? ', pressurized at the outlet end' : '') };
  if (anyFull) return { code: 'M1+FF', text: 'M1 backwater with the outlet end flowing full' };
  if (ymid > yn + 1e-3) return { code: 'M1', text: 'M1 backwater: tailwater above normal depth pushes water up into the barrel' };
  return { code: 'M2', text: 'M2 drawdown: water falls from near normal depth to ' + (tw > dc ? 'the tailwater' : 'critical depth') + ' at the outlet' };
}
/* USGS culvert flow types 1–6 (Bodhaine, TWRI 3-A3), assigned from the computed state */
function usgsType(o) {
  const { tw, D, dc, HW, slopeClass, method, profile } = o, hwd = HW / D;
  if (tw >= D) return 4;
  if (hwd >= 1.5) { const outFull = profile.length && profile[profile.length - 1].full; return (method === 'pressure' || outFull || profile.some(p => p.full)) ? 6 : 5; }
  if (tw > dc) return 3;
  return slopeClass === 'steep' ? 1 : 2;
}
const USGS = {
  1: { name: 'Critical depth at the inlet', when: 'Steep barrel, low tailwater, inlet unsubmerged (HW/D < 1.5).' },
  2: { name: 'Critical depth at the outlet', when: 'Mild barrel, low tailwater, inlet unsubmerged.' },
  3: { name: 'Tranquil flow throughout', when: 'Tailwater above critical depth but below the crown.' },
  4: { name: 'Submerged outlet', when: 'Tailwater above the crown: the barrel runs full as a pipe.' },
  5: { name: 'Rapid flow at a submerged inlet', when: 'HW/D ≥ 1.5, barrel part full: the entrance acts as an orifice.' },
  6: { name: 'Full flow, free outlet', when: 'HW/D ≥ 1.5 and the barrel fills from the outlet end upstream.' }
};

/* ---------- Roadway overtopping (HDS-5 Eq. 3.9, Fig. 3.11) ---------- */
const CR_DEEP = { paved: [[0.15, 3.05], [0.20, 3.065], [0.24, 3.075], [0.28, 3.085], [0.32, 3.09]], gravel: [[0.15, 2.945], [0.20, 2.98], [0.24, 3.01], [0.28, 3.05], [0.32, 3.09]] };
const CR_SHALLOW = { paved: [[0, 2.92], [0.15, 2.98], [0.3, 3.01], [0.6, 3.03], [1, 3.03], [2, 3.035], [4, 3.04]], gravel: [[0, 2.50], [0.2, 2.60], [0.5, 2.70], [0.9, 2.80], [1.5, 2.90], [2, 2.96], [2.6, 3.00], [3.2, 3.03], [4, 3.04]] };
const KT = { paved: [[0, 1], [0.77, 1], [0.85, 0.97], [0.90, 0.93], [0.94, 0.85], [0.96, 0.70], [0.975, 0.50], [1, 0]], gravel: [[0, 1], [0.75, 1], [0.80, 0.97], [0.87, 0.90], [0.91, 0.80], [0.94, 0.70], [0.96, 0.60], [0.97, 0.50], [1, 0]] };
function lerpT(t, x) { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; }
function weirCr(h, Lr, surface) { return (Lr > 0 && h / Lr > 0.15) ? lerpT(CR_DEEP[surface], h / Lr) : lerpT(CR_SHALLOW[surface], h); }
/* road: {pts:[[sta,el],...], Lr (top width in flow direction), surface:'paved'|'gravel'|'custom', Cr} */
function roadFlow(EL, road, twEl) {
  let Q = 0, wet = 0, hmax = 0, CrA = 0, ktMin = 1; const P = road.pts;
  if (!P || P.length < 2) return { Q: 0, wet: 0, hmax: 0, Cr: 0, kt: 1 };
  for (let i = 1; i < P.length; i++) {
    const [s1, z1] = P[i - 1], [s2, z2] = P[i], m = 40, dx = Math.abs(s2 - s1) / m;
    for (let k = 0; k < m; k++) {
      const z = z1 + (z2 - z1) * (k + 0.5) / m, h = EL - z; if (h <= 0) continue;
      let Cr = road.surface === 'custom' ? road.Cr : weirCr(h, road.Lr, road.surface), kt = 1;
      if (road.surface !== 'custom' && twEl != null && twEl > z) kt = lerpT(KT[road.surface], Math.min(1, (twEl - z) / h));
      Q += kt * Cr * dx * Math.pow(h, 1.5); wet += dx; hmax = Math.max(hmax, h); CrA += Cr * dx; ktMin = Math.min(ktMin, kt);
    }
  }
  return { Q, wet, hmax, Cr: wet ? CrA / wet : 0, kt: ktMin };
}
function crestEl(road) { return road && road.pts && road.pts.length ? Math.min(...road.pts.map(p => p[1])) : Infinity; }

/* ---------- Tailwater ---------- */
/* tw: {mode:'free'|'const'|'channel', el, b, z, S, n, inv} → {el, depth (above outlet invert), V, Fr, y} */
function tailwater(tw, Q, invOut) {
  if (!tw || tw.mode === 'free') return { el: invOut, depth: 0, V: 0, Fr: 0, y: 0, note: 'Free outfall: no tailwater' };
  if (tw.mode === 'const') return { el: tw.el, depth: Math.max(0, tw.el - invOut), V: NaN, Fr: NaN, y: NaN, note: 'Constant tailwater elevation' };
  const b = Math.max(0, tw.b), z = Math.max(0, tw.z), inv = tw.inv == null ? invOut : tw.inv;
  const G = y => ({ A: y * (b + z * y), P: b + 2 * y * Math.hypot(1, z), T: b + 2 * z * y });
  if (!(Q > 0)) return { el: inv, depth: Math.max(0, inv - invOut), V: 0, Fr: 0, y: 0, note: 'Channel normal depth' };
  const q = y => { const r = G(y); return kM / tw.n * r.A * Math.pow(r.A / r.P, 2 / 3) * Math.sqrt(tw.S); };
  let hi = 1; while (q(hi) < Q && hi < 1e4) hi *= 2;
  const y = bisect(v => q(v) - Q, 1e-6, hi), r = G(y), V = Q / r.A;
  return { el: inv + y, depth: Math.max(0, inv + y - invOut), V, Fr: V / Math.sqrt(g * r.A / r.T), y, T: r.T, shear: 62.4 * y * tw.S, note: 'Channel normal depth (Manning)' };
}

/* ---------- Whole crossing at one total discharge ---------- */
/* d: full design input (see app.js defaults) */
function prepare(d) {
  const mat = MATERIALS[d.material] || MATERIALS.concrete;
  const n = d.material === 'custom' || mat.n == null ? +d.n : mat.n;
  const span = d.shape === 'box' ? +d.span : +d.diaIn / 12, rise = d.shape === 'box' ? +d.rise : +d.diaIn / 12;
  return { shape: d.shape, span, rise, n, inlet: inletById(d.shape, d.inlet), invIn: +d.invIn, invOut: +d.invOut, L: +d.length, N: Math.max(1, Math.round(+d.barrels || 1)) };
}
function roadOf(d) {
  if (!d.roadOn) return null;
  const c = +d.crest, half = (+d.roadLen) / 2, sag = Math.max(0, +d.sagDepth || 0);
  const pts = sag > 0 ? [[-half, c + sag], [0, c], [half, c + sag]] : [[-half, c], [half, c]];
  return { pts, Lr: +d.roadWidth, surface: d.surface, Cr: +d.Cr || 3.0 };
}
function crossing(d, Qt) {
  const p = prepare(d), road = roadOf(d), T = tailwater(twSpec(d), Qt, p.invOut);
  const elOf = Qc => { const b = barrel(p, Qc / p.N, T.depth); return { el: p.invIn + b.HW, b }; };
  let r = elOf(Qt), Qc = Qt, Qr = 0, rf = null, iter = 0;
  const zc = crestEl(road);
  if (road && r.el > zc) {
    let a = 0, b = Qt;
    for (; iter < 80; iter++) {
      Qc = (a + b) / 2; r = elOf(Qc); rf = roadFlow(r.el, road, T.el);
      const err = Qc + rf.Q - Qt; if (Math.abs(err) <= 1e-5 * Qt) break; if (err > 0) b = Qc; else a = Qc;
    }
    Qr = rf.Q;
  }
  const bb = r.b;
  return { Qt, Qc, Qr, QperBarrel: Qc / p.N, N: p.N, el: r.el, HW: r.el - p.invIn, b: bb, tw: T, road, roadFlow: rf, crest: zc, overtop: Qr > 1e-6, p, iter };
}
function twSpec(d) { return { mode: d.twMode, el: +d.twEl, b: +d.chB, z: +d.chZ, S: +d.chS, n: +d.chN, inv: d.chInv === '' || d.chInv == null ? +d.invOut : +d.chInv }; }

/* Performance table across a range of total discharge */
function performance(d, q0, q1, steps) {
  const out = []; steps = steps || 10;
  for (let i = 0; i <= steps; i++) { const Q = q0 + (q1 - q0) * i / steps; out.push(crossing(d, Math.max(Q, 1e-3))); }
  return out;
}
/* Discharge at which the road first overtops (culvert alone reaches the crest) */
function overtopQ(d) {
  const road = roadOf(d); if (!road) return null; const zc = crestEl(road), p = prepare(d);
  const el = Q => { const T = tailwater(twSpec(d), Q, p.invOut); return p.invIn + barrel(p, Q / p.N, T.depth).HW; };
  let hi = Math.max(1, +d.Q || 10); let k = 0; while (el(hi) < zc && k++ < 30) hi *= 2; if (el(hi) < zc) return null;
  let lo = 0; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (el(m) < zc) lo = m; else hi = m; } return (lo + hi) / 2;
}

/* ---------- Design checks ---------- */
function checks(d, x) {
  const b = x.b, list = [];
  const allowEl = +d.allowEl;
  list.push({ id: 'hwel', label: 'Headwater elevation', val: x.el, lim: allowEl, ok: x.el <= allowEl + 1e-6, txt: `HW El ${f2(x.el)} ft vs allowable ${f2(allowEl)} ft` });
  list.push({ id: 'hwd', label: 'HW / D', val: b.HWD, lim: +d.maxHWD, ok: b.HWD <= +d.maxHWD + 1e-6, txt: `HW/D ${f2(b.HWD)} vs max ${f2(+d.maxHWD)}` });
  if (x.road) list.push({ id: 'over', label: 'Roadway overtopping', ok: !x.overtop, txt: x.overtop ? `${f1(x.Qr)} cfs crosses the road` : 'No flow over the road' });
  list.push({ id: 'vout', label: 'Outlet velocity', val: b.Vout, lim: +d.maxV, ok: b.Vout <= +d.maxV + 1e-6, txt: `${f2(b.Vout)} ft/s vs max ${f1(+d.maxV)} ft/s` });
  list.push({ id: 'vmin', label: 'Self-cleaning velocity', val: b.Vout, lim: +d.minV, ok: b.Vout >= +d.minV - 1e-6, warn: true, txt: `${f2(b.Vout)} ft/s vs min ${f1(+d.minV)} ft/s` });
  return list;
}

/* ---------- Outlet protection (HEC-14 riprap apron, Eq. 10.4 / Table 10.1) ---------- */
const APRON = [[1, 5, 4, 3.5], [2, 6, 4, 3.3], [3, 10, 5, 2.4], [4, 14, 6, 2.2], [5, 20, 7, 2.0], [6, 22, 8, 2.0]]; // class, D50 in, L/D, thickness/D50
function riprap(b, Qb) {
  const D = b.D, TW = Math.min(Math.max(b.tw, 0.4 * D), D); // HEC-14: use 0.4D when tailwater is unknown or low
  const D50 = 0.2 * D * Math.pow(Qb / (Math.sqrt(g) * Math.pow(D, 2.5)), 4 / 3) * (D / TW);
  const D50in = D50 * 12, row = APRON.find(r => r[1] >= D50in);
  const FrOut = b.FrOut;
  return { D50, D50in, cls: row ? row[0] : null, length: row ? row[2] * D : null, thick: row ? row[3] * row[1] / 12 : null, width: 3 * D, widthEnd: row ? 3 * D + (2 / 3) * row[2] * D : null, TWused: TW, tooBig: !row, FrOut, basin: isFinite(FrOut) && FrOut > 2.5 };
}

/* ---------- Auto-size ---------- */
const PIPES_IN = [18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 96, 102, 108, 120, 132, 144];
const BOX_SIZES = (() => { const o = []; for (const sp of [3, 4, 5, 6, 7, 8, 9, 10, 12]) for (const r of [2, 3, 4, 5, 6, 7, 8, 9, 10, 12]) if (r <= sp) o.push([sp, r]); return o; })();
function autosize(d) {
  const maxN = Math.max(1, Math.min(6, Math.round(+d.maxBarrels || 3))), cands = [];
  const sizes = d.shape === 'box' ? BOX_SIZES.map(([sp, r]) => ({ span: sp, rise: r, A: sp * r, label: `${sp}′×${r}′` })) : PIPES_IN.map(i => ({ diaIn: i, A: Math.PI * Math.pow(i / 12, 2) / 4, label: `${i}″` }));
  const road = roadOf(d), zc = crestEl(road), Q = +d.Q;
  const T = tailwater(twSpec(d), Q, +d.invOut);
  for (const sz of sizes) for (let N = 1; N <= maxN; N++) {
    const dd = Object.assign({}, d, sz, { barrels: N }), p = prepare(dd);
    if (road && p.invIn + p.rise > zc) continue; // barrel taller than the embankment
    // No overtopping is allowed at the design flow, so the culvert alone must carry Q: no weir balance needed.
    const b = barrel(p, Q / N, T.depth), el = p.invIn + b.HW;
    const x = { Qt: Q, Qc: Q, Qr: 0, N, el, HW: b.HW, b, tw: T, road, crest: zc, overtop: road ? el > zc : false, p };
    const ck = checks(dd, x), fail = ck.filter(c => !c.ok && !c.warn && c.id !== 'vout');
    cands.push({ size: sz, N, area: sz.A * N, x, ok: fail.length === 0, vOK: b.Vout <= +d.maxV });
  }
  const ok = cands.filter(c => c.ok).sort((a, b) => a.area - b.area || a.N - b.N);
  return { best: ok[0] || null, options: ok.slice(0, 6), tried: cands.length };
}

function f1(v) { return isFinite(v) ? v.toFixed(1) : '—'; }
function f2(v) { return isFinite(v) ? v.toFixed(2) : '—'; }

root.CC = { g, kM, INLETS, MATERIALS, USGS, inletById, sec, geo, fullA, fullR, criticalDepth, normalDepth, inletControl, traceUp, traceDown, momentumFn, firstMoment, froude, energy, sf,
  barrel, roadFlow, weirCr, crestEl, tailwater, crossing, performance, overtopQ, checks, riprap, autosize, prepare, roadOf, twSpec, fullFlowCapacity, PIPES_IN, BOX_SIZES };
})(typeof module !== 'undefined' ? module.exports : window);
