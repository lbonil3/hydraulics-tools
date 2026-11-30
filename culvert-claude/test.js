/* Culvert Claude engine checks. Run: node culvert-claude/test.js
   1) Published HDS-5 / TxDOT / HY-8 values.
   2) Cross-check against the Culvert Studio engine (culvert/calc.js), which is validated against HY-8. */
const path = require('path');
const CC = require('./engine.js').CC;
let bad = 0, n = 0;
function chk(name, got, ref, tolPct, absTol) {
  n++; const e = Math.abs(got - ref), pct = ref !== 0 ? e / Math.abs(ref) * 100 : e * 100;
  const pass = isFinite(got) && (pct <= tolPct || (absTol != null && e <= absTol));
  if (!pass) bad++;
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}: ${(+got).toFixed(3)} vs ${ref} (${pct.toFixed(1)}%, tol ${tolPct}%${absTol != null ? ' or ' + absTol : ''})`);
}
function is(name, cond) { n++; if (!cond) bad++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`); }

const base = { shape: 'box', span: 6, rise: 5, diaIn: 60, barrels: 1, material: 'concrete', n: 0.012, inlet: 'b_90', invIn: 100, invOut: 98, length: 200,
  twMode: 'const', twEl: 101.5, chB: 10, chZ: 3, chS: 0.005, chN: 0.035, chInv: '', roadOn: false, crest: 108, roadLen: 100, roadWidth: 30, surface: 'paved', Cr: 3, sagDepth: 0,
  Q: 300, allowEl: 108, maxHWD: 1.5, maxV: 15, minV: 3, maxBarrels: 3 };
const P = o => CC.prepare(Object.assign({}, base, o));

console.log('--- Published values ---');
// HDS-5 style example (Nashville SWMM Vol. 2, Ex. 5-2): 6×5 box, 300 cfs, S 1%, L 200 → HWi/D 1.58, EL 107.9
let b = CC.barrel(P({}), 300, 1.5);
chk('6×5 box inlet-control HW/D', b.ic.ratio, 1.58, 2); chk('6×5 box inlet-control El', 100 + b.ic.HW, 107.9, 0.5);
b = CC.barrel(P({ span: 5 }), 300, 0); chk('5×5 box inlet-control El', 100 + b.ic.HW, 109.6, 0.5);
chk('72-in CMP normal depth, 200 cfs, S 0.01, n 0.024', CC.normalDepth(CC.sec('circular', 6, 6), 200, 0.024, 0.01), 4.32, 3);
b = CC.barrel(P({ span: 6, rise: 4, inlet: 'b_30', length: 100, invOut: 99 }), 150, 0); chk('6×4 box, 30–75° flare, 150 cfs HWi', b.ic.HW, 4.336, 0.5);
// TxDOT HDM roadway overtopping example: C 3.0, L 10, h 2 → 84.8 cfs
chk('Weir: TxDOT example', CC.roadFlow(102, { pts: [[0, 100], [10, 100]], Lr: 10, surface: 'custom', Cr: 3.0 }).Q, 84.8, 0.2);
chk('Fig 3.11B paved Cr at 2 ft', CC.weirCr(2, 40, 'paved'), 3.03, 0.5);
// HY-8 8.0 runs: 6×5 box, b_90, TW El 101.5, road crest 108, length 100, width 30, paved
b = CC.barrel(P({}), 300, 1.5);
chk('HY-8 outlet-control HW @300', b.oc.HW, 5.82, 2); chk('HY-8 outlet depth @300', b.yOut, 3.24, 2); chk('HY-8 outlet velocity @300', b.Vout, 15.43, 2);
const road = { roadOn: true };
let x = CC.crossing(Object.assign({}, base, road), 300); chk('HY-8 HW @300 (with road)', x.HW, 7.90, 2);
x = CC.crossing(Object.assign({}, base, road), 450);
chk('HY-8 HW @450', x.HW, 8.56, 2); chk('HY-8 culvert Q @450', x.Qc, 323.61, 2); chk('HY-8 road Q @450', x.Qr, 126.31, 3);
chk('Continuity @450', x.Qc + x.Qr, 450, 0.01);
chk('HY-8 overtopping starts', CC.overtopQ(Object.assign({}, base, road)), 303.73, 2);

console.log('--- Geometry & hydraulics identities ---');
{ const s = CC.sec('box', 6, 5), q = 300, yc = Math.cbrt(Math.pow(q / 6, 2) / CC.g); chk('Box critical depth = (q²/g)^⅓', CC.criticalDepth(s, q), yc, 0.05); }
{ const s = CC.sec('circular', 4, 4), G = CC.geo(s, 2); chk('Half-full circle area', G.A, Math.PI * 16 / 8, 0.01); chk('Half-full circle top width', G.T, 4, 0.01); }
{ const s = CC.sec('box', 6, 5), y1 = 1.2, Q = 100, F = Math.pow(Q / 6 / y1, 2) / CC.g / y1, y2 = y1 / 2 * (Math.sqrt(1 + 8 * F) - 1);
  chk('Box momentum: Bélanger sequent depths balance', CC.momentumFn(s, Q, y2), CC.momentumFn(s, Q, y1), 0.05); }
{ const d = Object.assign({}, base, { shape: 'circular', diaIn: 48, material: 'cmp', inlet: 'm_pr', invIn: 100, invOut: 96, length: 100, twMode: 'free' });
  const r = CC.barrel(CC.prepare(d), 100, 0); is('Steep CMP, free outlet → inlet control, S2', r.control === 'inlet' && r.profType.code === 'S2');
  is('S2 outlet depth between normal and critical', r.yOut <= r.dc + 1e-6 && r.yOut >= r.yn - 0.05); is('USGS type 1', r.usgs === 1); }
{ const d = Object.assign({}, base, { shape: 'circular', diaIn: 36, material: 'concrete', inlet: 'c_sq_hw', invIn: 100, invOut: 99.8, length: 300, twMode: 'free' });
  const r = CC.barrel(CC.prepare(d), 40, 0); is('Flat long pipe → outlet control', r.control === 'outlet'); is('Outlet depth is critical when TW low', Math.abs(r.yOut - r.dc) < 1e-6); }
{ const r = CC.barrel(P({}), 300, 8);
  is('Submerged outlet → full flow, USGS 4', r.method === 'pressure' && r.usgs === 4 && r.profile.every(q => q.full));
  chk('Barrel full end to end: HW = TW + He + Hf + Ho − LS (HDS-5 Eq. 3.4)', r.oc.HW, 8 + r.H - 0.01 * 200, 0.2); }
{ const r = CC.barrel(P({}), 300, 6);
  is('TW just above crown: pressure head falls below the crown near the inlet', r.profile[r.profile.length - 1].full && !r.profile[0].full); }
{ const t = CC.tailwater({ mode: 'channel', b: 10, z: 3, S: 0.005, n: 0.035 }, 300, 98); const A = t.y * (10 + 3 * t.y), P = 10 + 2 * t.y * Math.hypot(1, 3);
  chk('Channel tailwater satisfies Manning', 1.486 / 0.035 * A * Math.pow(A / P, 2 / 3) * Math.sqrt(0.005), 300, 0.1); }
{ const d = Object.assign({}, base, { Q: 300, allowEl: 107 }); const a = CC.autosize(d);
  is('Auto-size finds a passing box', a.best && a.best.ok); if (a.best) is('Auto-size result meets allowable HW', a.best.x.el <= 107 + 1e-6); }

console.log('--- Cross-check vs Culvert Studio engine (culvert/calc.js) ---');
const CS = require(path.join(__dirname, '..', 'culvert', 'calc.js')).Culvert;
const csPick = (s, id) => CS.INLETS[s].find(i => i.id === id);
const cases = [];
for (const Q of [50, 150, 300, 450]) for (const tw of [0, 2, 4]) cases.push({ shape: 'box', span: 6, rise: 5, inlet: 'b_90', n: 0.012, invIn: 100, invOut: 98, length: 200, Q, tw });
for (const Q of [20, 60, 120]) for (const tw of [0, 1.5, 3]) cases.push({ shape: 'circular', diaIn: 48, inlet: 'm_pr', n: 0.024, invIn: 100, invOut: 99, length: 150, Q, tw });
for (const Q of [10, 30, 60]) for (const tw of [0, 1, 2.5]) cases.push({ shape: 'circular', diaIn: 36, inlet: 'c_gr_hw', n: 0.012, invIn: 100, invOut: 97, length: 120, Q, tw });
for (const Q of [100, 400]) for (const tw of [0, 3]) cases.push({ shape: 'box', span: 8, rise: 4, inlet: 'b_30', n: 0.012, invIn: 100, invOut: 99.5, length: 250, Q, tw });
let worst = 0, nomo = 0;
for (const c of cases) {
  const d = Object.assign({}, base, c, { material: 'custom' });
  const r = CC.barrel(CC.prepare(d), c.Q, c.tw);
  const D = c.shape === 'box' ? c.rise : c.diaIn / 12, Bs = c.shape === 'box' ? c.span : D;
  const a = CS.analyze({ units: 'US', shape: c.shape, span: Bs, rise: D, barrels: 1, length: c.length, invIn: c.invIn, invOut: c.invOut, n: c.n, inlet: csPick(c.shape, c.inlet), Q: c.Q, twMode: 'const', twElev: c.invOut + c.tw });
  const label = `${c.shape === 'box' ? c.span + '×' + c.rise + ' box' : c.diaIn + '″ pipe'} Q ${c.Q} TW ${c.tw}`;
  chk(label + ' inlet-control HW', r.ic.HW, a.HWi, 0.5, 0.01);
  // Culvert Studio switches to the HDS-5 nomograph head ho = (dc+D)/2 when that is ≥ 0.75D; Culvert Claude always
  // uses the water-surface profile (the HY-8 approach). Compare like with like: the profile outlet-control head.
  const ref = a.ocMethod === 'steep-full' ? a.HW : Math.max(a.HWi, a.HWo);
  if (Math.abs(ref - a.HW) > 1e-6) nomo++;
  chk(label + ' controlling HW (profile method)', r.HW, ref, 2, 0.05);
  chk(label + ' outlet depth', r.yOut, a.yout, 3, 0.05);
  worst = Math.max(worst, Math.abs(r.HW - ref));
}
console.log(`Worst controlling-HW difference vs Culvert Studio: ${worst.toFixed(3)} ft over ${cases.length} cases (${nomo} where Culvert Studio reports the nomograph head instead)`);
console.log(`\n${n - bad}/${n} checks passed`);
if (bad) process.exit(1);
