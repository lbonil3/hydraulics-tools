// node swp3-game/test.js
const assert = require('assert');
const S = require('./sim.js');
const id = (x, y, W = 20) => y * W + x;
let n = 0;
function t(name, fn) { fn(); n++; console.log('ok -', name); }

function plane(W, H, gx, gy) {
  const L = { W, H, types: [], heights: [], budget: 10000, actual: { intensity: 1 }, forecast: { intensity: 1 } };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { L.types.push('S'); L.heights.push(100 - gx * x - gy * y); }
  return L;
}

t('flow direction: steepest descent picks the lower neighbor', () => {
  const L = plane(5, 5, 0.5, 1.0); // falls south faster than east
  const f = S.flowDirections(L);
  assert.strictEqual(f.dir[id(2, 2, 5)], id(2, 3, 5));
  const L2 = plane(5, 5, 2.0, 1.0);
  assert.strictEqual(S.flowDirections(L2).dir[id(2, 2, 5)], id(3, 2, 5));
});

t('flow direction: boundary tile drains off-site, sinks stop', () => {
  const L = plane(5, 5, 0, 1.0);
  const f = S.flowDirections(L);
  assert.strictEqual(f.dir[id(2, 4, 5)], -1);
  assert.strictEqual(f.sink[id(2, 4, 5)], 'offsite');
  L.types[id(2, 3, 5)] = 'C';
  assert.strictEqual(S.flowDirections(L).sink[id(2, 3, 5)], 'creek');
});

t('flow accumulation counts upstream tiles', () => {
  const L = plane(4, 6, 0, 1.0);
  const f = S.flowDirections(L), acc = S.flowAccumulation(L, f.dir);
  for (let y = 0; y < 6; y++) assert.strictEqual(acc[id(1, y, 4)], y + 1);
});

t('levels: no pits; level 2 ditch collects the site', () => {
  for (let k = 1; k <= 3; k++) {
    const L = S.makeLevel(k), r = S.simulate(L, []);
    assert.strictEqual(r.sink.filter(s => s === 'pond').length, 0, 'level ' + k);
    assert.ok(r.discharge > 0);
  }
  const L2 = S.makeLevel(2), r2 = S.simulate(L2, []);
  assert.ok(r2.acc[id(15, 19)] * S.TILE_AC > 10, 'ditch drains >10 ac');
});

t('silt fence works on sheet flow (< 2 ac, TxDOT EC(1))', () => {
  const L = S.makeLevel(1);
  const c = [{ type: 'fence', tile: id(8, 14) }];
  const r = S.simulate(L, c);
  assert.strictEqual(r.evals[0].status, 'ok');
  assert.ok(r.acc[id(8, 14)] * S.TILE_AC < S.RULES.fenceMaxAc);
  assert.ok(Math.abs(r.trappedBy[0] - (r.passed[id(8, 14)] / (1 - S.RULES.fenceTrap)) * S.RULES.fenceTrap) < 1e-9);
});

t('silt fence fails in concentrated flow: ditch tile = undercut, >2 ac = overtopped', () => {
  const L = S.makeLevel(2);
  assert.strictEqual(S.simulate(L, [{ type: 'fence', tile: id(15, 10) }]).evals[0].status, 'undercut');
  const P = plane(3, 60, 0, 1.0); // 60-tile column ~3.4 ac
  P.types = P.types.map(() => 'S');
  assert.strictEqual(S.simulate(P, [{ type: 'fence', tile: id(1, 50, 3) }]).evals[0].status, 'overtopped');
  assert.strictEqual(S.simulate(P, [{ type: 'fence', tile: id(1, 10, 3) }]).evals[0].status, 'ok');
});

t('rock filter dam spacing = 18 in. / ditch slope', () => {
  const L = S.makeLevel(2); // ditch slope 1.5% -> max spacing 100 ft = 2 tiles
  const ok = S.simulate(L, [{ type: 'dam', tile: id(15, 13) }, { type: 'dam', tile: id(15, 15) }]);
  assert.ok(Math.abs(ok.evals[0].maxSpacingFt - 100) < 2);
  assert.strictEqual(ok.evals[0].status, 'ok');
  assert.strictEqual(ok.evals[1].status, 'ok'); // last dam in the chain
  const far = S.simulate(L, [{ type: 'dam', tile: id(15, 11) }, { type: 'dam', tile: id(15, 15) }]);
  assert.strictEqual(far.evals[0].status, 'spacing');
  assert.strictEqual(far.evals[0].spacingFt, 200);
});

t('rock filter dam: sheet flow = wasted, creek = violation, steep ditch = blown out', () => {
  const L = S.makeLevel(2);
  assert.strictEqual(S.simulate(L, [{ type: 'dam', tile: id(8, 8) }]).evals[0].status, 'wasted');
  const L3 = S.makeLevel(3);
  assert.strictEqual(S.simulate(L3, [{ type: 'dam', tile: id(5, 18) }]).evals[0].status, 'violation');
  const P = plane(3, 10, 0, 4.0); P.types[id(1, 5, 3)] = 'D'; P.types[id(1, 6, 3)] = 'D';
  assert.strictEqual(S.simulate(P, [{ type: 'dam', tile: id(1, 5, 3) }]).evals[0].status, 'blown out');
});

t('inlet protection: ok at forecast and the 10-yr on level 3, overtopped above 5 ac (bigger storm)', () => {
  const L = S.makeLevel(3), inl = L.types.indexOf('I');
  assert.strictEqual(S.simulate(L, [{ type: 'inlet', tile: inl }], { intensity: 1 }).evals[0].status, 'ok');
  assert.strictEqual(S.simulate(L, [{ type: 'inlet', tile: inl }]).evals[0].status, 'ok');
  assert.strictEqual(S.simulate(L, [{ type: 'inlet', tile: inl }], { intensity: 2.0 }).evals[0].status, 'overtopped');
});

t('construction exit stops tracking; seeding reduces erosion', () => {
  const L = S.makeLevel(1), a = L.types.indexOf('A');
  assert.ok(S.simulate(L, []).out.tracked > 0);
  assert.strictEqual(S.simulate(L, [{ type: 'exit', tile: a }]).out.tracked, 0);
  assert.strictEqual(S.simulate(L, [{ type: 'exit', tile: id(5, 5) }]).evals[0].status, 'wasted');
  const r0 = S.simulate(L, []), r1 = S.simulate(L, [{ type: 'seed', tile: id(6, 6) }]);
  assert.ok(r1.gen[id(6, 6)] < r0.gen[id(6, 6)]);
});

t('seeding grows in over storms: weaker when new, full 40% after 2 storms', () => {
  const L = S.makeLevel(1), i = id(6, 6), r0 = S.simulate(L, []);
  const g = age => S.simulate(L, [{ type: 'seed', tile: i, age }]).gen[i] / r0.gen[i];
  assert.ok(Math.abs(g(0) - 0.80) < 1e-9 && Math.abs(g(1) - 0.60) < 1e-9 && Math.abs(g(2) - 0.40) < 1e-9 && Math.abs(g(9) - 0.40) < 1e-9);
  assert.ok(Math.abs(S.simulate(L, [{ type: 'seed', tile: i }]).gen[i] / r0.gen[i] - 0.80) < 1e-9); // no age = just placed
});

t('sediment basin: 3,600 cf/ac sizing, low point only, undersized overtops, creek = violation', () => {
  const L = S.makeLevel(2), f = S.flowDirections(L), acc = S.flowAccumulation(L, f.dir);
  const ac = i => acc[i] * S.TILE_AC;
  let small = -1, big = -1, mid = -1;
  for (let i = 0; i < acc.length; i++) { if (L.types[i] === 'C' || L.types[i] === 'R' || L.types[i] === 'I') continue;
    if (ac(i) < 0.5 && small < 0) small = i; if (ac(i) > 3.2 && big < 0) big = i; if (ac(i) >= 1 && ac(i) <= 2.8 && mid < 0) mid = i; }
  assert.ok(small >= 0 && big >= 0 && mid >= 0);
  const ev = t => S.simulate(L, [{ type: 'basin', tile: t }], { intensity: 1 }).evals[0];
  assert.strictEqual(ev(small).status, 'wasted');
  assert.strictEqual(ev(mid).status, 'ok'); assert.ok(Math.abs(ev(mid).requiredCf - 3600 * ac(mid)) < 1e-6);
  assert.strictEqual(ev(big).status, 'undersized'); assert.ok(ev(big).requiredCf > S.RULES.basinCapCf);
  assert.ok(S.simulate(L, [{ type: 'basin', tile: mid }], { intensity: 1 }).discharge < S.simulate(L, [], { intensity: 1 }).discharge);
  const L3 = S.makeLevel(3); assert.strictEqual(S.simulate(L3, [{ type: 'basin', tile: L3.types.indexOf('C') }]).evals[0].status, 'violation');
});

t('concrete washout: needed only with concrete work, 50 ft (1 tile) from inlet/ditch/creek', () => {
  const L = plane(8, 8, 0, 1); L.types[id(2, 7, 8)] = 'C'; L.types[id(6, 3, 8)] = 'I';
  assert.strictEqual(S.simulate(L, []).out.washout, 0);
  L.concrete = true;
  assert.ok(S.simulate(L, []).out.washout > 0);
  assert.strictEqual(S.simulate(L, [{ type: 'washout', tile: id(1, 1, 8) }]).out.washout, 0);
  assert.strictEqual(S.simulate(L, [{ type: 'washout', tile: id(5, 4, 8) }]).evals[0].status, 'too close'); // diagonal to inlet
  assert.strictEqual(S.simulate(L, [{ type: 'washout', tile: id(2, 6, 8) }]).evals[0].status, 'too close'); // next to creek
  assert.ok(S.simulate(L, [{ type: 'washout', tile: id(2, 6, 8) }]).out.washout > 0);
  assert.strictEqual(S.simulate(L, [{ type: 'washout', tile: id(4, 4, 8) }]).evals[0].status, 'ok');
  assert.ok(S.score(L, []).failed.some(f => f.index === -2));
});

t('scoring: no controls is poor, a good plan earns 3 stars, violations hurt', () => {
  const L = S.makeLevel(1);
  const none = S.score(L, []);
  assert.ok(none.score < 40 && none.stars === 0);
  const plan = [];
  for (let x = 4; x < 16; x++) plan.push({ type: 'fence', tile: id(x, 14) });
  plan.push({ type: 'exit', tile: L.types.indexOf('A') });
  const good = S.score(L, plan);
  assert.ok(good.score >= 85 && good.stars === 3, JSON.stringify([good.score, good.stars]));
  const L3 = S.makeLevel(3);
  const bad = S.score(L3, [{ type: 'dam', tile: id(5, 18) }]);
  assert.ok(bad.violations === 1 && bad.failed.some(f => f.status === 'violation'));
  assert.ok(bad.score <= S.score(L3, []).score);
});

t('deterministic', () => {
  const a = S.score(S.makeLevel(3), [{ type: 'fence', tile: id(5, 12) }]);
  const b = S.score(S.makeLevel(3), [{ type: 'fence', tile: id(5, 12) }]);
  assert.strictEqual(a.score, b.score); assert.strictEqual(a.result.discharge, b.result.discharge);
});

t('level 3 retune: inlet protection survives the surprise 10-yr; two distinct plans earn 3 stars; naive fence row does not', () => {
  const L = S.makeLevel(3), inl = L.types.indexOf('I');
  assert.strictEqual(S.simulate(L, [{ type: 'inlet', tile: inl }]).evals[0].status, 'ok');
  const base = [{ type: 'exit', tile: L.types.indexOf('A') }, { type: 'inlet', tile: inl }, { type: 'washout', tile: id(5, 5) }];
  const row = (y, x0, x1) => { const r = []; for (let x = x0; x <= x1; x++) r.push({ type: 'fence', tile: id(x, y) }); return r; };
  const naive = S.score(L, [...base, ...row(12, 3, 16)]);
  assert.ok(naive.stars < 3 && naive.failed.some(f => f.status === 'overtopped'), JSON.stringify([naive.score, naive.stars]));
  const fencesOnly = S.score(L, [...base, ...row(12, 3, 15), { type: 'fence', tile: id(16, 5) }]); // split the swale flow upslope
  const basin = S.score(L, [...base, ...row(12, 3, 15), { type: 'basin', tile: id(16, 12) }]);      // catch it in a basin
  assert.strictEqual(fencesOnly.stars, 3, JSON.stringify([fencesOnly.score, fencesOnly.failed]));
  assert.strictEqual(basin.stars, 3, JSON.stringify([basin.score, basin.failed]));
  assert.strictEqual(basin.result.evals[3 + 13].status, 'ok');
  assert.ok(S.score(L, []).stars === 0 && S.score(L, [{ type: 'inlet', tile: inl }]).stars === 0);
  // no washout on a concrete site costs the 3rd star
  assert.ok(S.score(L, [base[0], base[1], ...row(12, 3, 15), { type: 'fence', tile: id(16, 5) }]).stars < 3);
});

t('sandbox: default site is playable, edits are pure, save/load round-trips, storms scale load', () => {
  const L = S.makeSandbox(null);
  assert.ok(L.sandbox && L.W === 16 && S.simulate(L, []).discharge > 0);
  const i = 5 * 16 + 5, h0 = L.heights[i];
  assert.ok(S.editTile(L, i, 'raise') && L.heights[i] === h0 + 1);
  assert.ok(S.editTile(L, i, 'lower') && S.editTile(L, i, 'lower') && L.heights[i] === h0 - 1);
  assert.ok(S.editTile(L, i, 'paint', 'D') && L.types[i] === 'D');
  assert.ok(!S.editTile(L, i, 'paint', 'D') && !S.editTile(L, i, 'paint', 'X') && !S.editTile(L, -1, 'raise'));
  L.stormKey = '25-yr';
  const saved = JSON.parse(JSON.stringify(S.sandboxData(L, [{ type: 'fence', tile: 40, round: 1 }])));
  const L2 = S.makeSandbox(saved);
  assert.deepStrictEqual(L2.types, L.types); assert.deepStrictEqual(L2.heights, L.heights);
  assert.strictEqual(L2.actual.intensity, 1.9); assert.strictEqual(saved.controls[0].tile, 40);
  const d2 = S.simulate(S.makeSandbox(Object.assign({}, saved, { storm: '2-yr' })), []).discharge;
  assert.ok(S.simulate(L2, []).discharge > d2);
  // corrupt saves fall back to the default site
  assert.strictEqual(S.makeSandbox({ W: 3, H: 3, types: [], heights: [] }).W, 16);
  assert.strictEqual(S.makeSandbox(Object.assign({}, saved, { types: saved.types.map(() => 'Z') })).types[0], 'G');
  assert.deepStrictEqual(S.STORMS.map(s => s.key), ['2-yr', '5-yr', '10-yr', '25-yr']);
});

const SOLN = require('./solutions.js');
t('every level has a stored solution that earns 3 stars (levels 1-' + S.LEVEL_COUNT + ')', () => {
  for (let n = 1; n <= S.LEVEL_COUNT; n++) {
    const L = S.makeLevel(n), r = S.score(L, SOLN.controlsFor(n, L.W));
    assert.strictEqual(r.stars, 3, `level ${n}: ${r.score} ${JSON.stringify(r.failed)}`);
    assert.ok(r.result.cost <= L.budget, `level ${n} over budget`);
    SOLN.SOL[n].forEach(st => assert.ok(st.why && st.basis && Array.isArray(st.place)));
    assert.ok(SOLN.SOL[n].some(st => st.place.length));
  }
});
t('levels 4-7: two distinct 3-star plans each; naive plan falls short', () => {
  const { row, col } = SOLN;
  const P = (n, list) => { const L = S.makeLevel(n); return S.score(L, list.map(([t, x, y]) => ({ type: t, tile: y * L.W + x }))); };
  const cases = {
    4: { alt: [...col('fence', 1, 3, 14), ...col('fence', 18, 3, 14), ['exit', 9, 17], ['washout', 6, 6]], naive: [...row('fence', 14, 2, 17), ['exit', 9, 16], ['washout', 12, 10]] },
    5: { alt: [...col('dam', 13, 0, 7, 2), ...col('dam', 13, 8, 13), ...col('fence', 12, 13, 19), ['exit', 12, 4]], naive: [...col('dam', 13, 1, 19, 3), ['exit', 12, 4]] },
    6: { alt: [...row('fence', 8, 1, 18), ...row('fence', 6, 5, 14), ['exit', 13, 9]], naive: [['inlet', 2, 11], ['inlet', 10, 11], ['inlet', 17, 11], ['exit', 13, 9]] },
    7: { alt: [['basin', 9, 10], ['basin', 9, 10], ...row('fence', 14, 1, 5), ...row('fence', 14, 13, 18), ...col('fence', 8, 11, 14), ...col('fence', 10, 11, 14), ['exit', 18, 1]], naive: [...row('fence', 14, 1, 18), ['exit', 18, 1]] }
  };
  for (const n of [4, 5, 6, 7]) {
    const sol = SOLN.SOL[n].flatMap(s => s.place), alt = cases[n].alt;
    assert.notDeepStrictEqual(JSON.stringify(sol.slice().sort()), JSON.stringify(alt.slice().sort()));
    assert.strictEqual(P(n, sol).stars, 3, 'solution ' + n);
    const a = P(n, alt); assert.strictEqual(a.stars, 3, 'alt ' + n + ' ' + a.score + JSON.stringify(a.failed));
    const nv = P(n, cases[n].naive); assert.ok(nv.stars < 3, 'naive ' + n + ' got ' + nv.stars);
  }
  // level 7 rule: 10+ ac disturbed requires a working basin; one block is undersized
  const L7 = S.makeLevel(7), one = S.score(L7, [{ type: 'basin', tile: 15 * 20 + 9 }]);
  assert.ok(one.failed.some(f => f.status === 'undersized') && one.failed.some(f => f.index === -3));
});

t('BMP v5: diversion dike, erosion control blanket, pipe slope drain + outlet protection', () => {
  const L = S.makeLevel(8), W = L.W, T = (x, y) => y * W + x, sc = list => S.score(L, list.map(([t, x, y]) => ({ type: t, tile: T(x, y) })));
  const { row, col } = SOLN, sol = SOLN.SOL[8].flatMap(s => s.place);
  // EC(7)-16 size table and 5 ac limit
  assert.strictEqual(S.psdSize(0.5), 12); assert.strictEqual(S.psdSize(1.4), 18); assert.strictEqual(S.psdSize(3.5), 24); assert.strictEqual(S.psdSize(4.9), 30); assert.strictEqual(S.psdSize(5.2), 0);
  // dike: diverts clean run-on, so the drainage area at the pad low point drops below 5 ac
  const f = S.flowDirections(L), acc = S.flowAccumulation(L, f.dir), low = T(10, 9);
  const before = acc[low] * S.TILE_AC * L.actual.intensity;
  const dk = S.applyDikes(L, f, acc, row('dike', 4, 6, 14).map(([t, x, y]) => ({ type: t, tile: T(x, y) })), L.actual.intensity);
  const after = dk.acc[low] * S.TILE_AC * L.actual.intensity;
  assert.ok(before > 5 && after < 5, before + ' -> ' + after);
  const dikeOnSoil = S.simulate(L, [{ type: 'dike', tile: T(8, 6) }]).evals[0]; assert.strictEqual(dikeOnSoil.status, 'wasted');
  // pipe slope drain: overtopped without dikes, scour without riprap, ok with both
  const psdOnly = S.simulate(L, [{ type: 'psd', tile: low }]).evals[0]; assert.strictEqual(psdOnly.status, 'overtopped');
  const withDikes = row('dike', 4, 6, 14).concat([['psd', 10, 9]]);
  const r1 = sc(withDikes); assert.ok(r1.failed.some(x => x.status === 'scour'));
  const r2 = sc(withDikes.concat([['apron', 10, 11], ['exit', 14, 5]])); assert.ok(!r2.failed.length, JSON.stringify(r2.failed));
  assert.ok(r2.result.evals[9].diameter === 24);
  // gully: pipe removes it; scour adds load at the outlet
  const g0 = S.simulate(L, row('dike', 4, 6, 14).map(([t, x, y]) => ({ type: t, tile: T(x, y) }))), g1 = S.simulate(L, withDikes.concat([['apron', 10, 11]]).map(([t, x, y]) => ({ type: t, tile: T(x, y) })));
  assert.ok(g0.gen[T(10, 10)] > 3 * g1.gen[T(10, 10)], 'gully removed by pipe');
  assert.ok(S.simulate(L, withDikes.map(([t, x, y]) => ({ type: t, tile: T(x, y) }))).gen[T(10, 11)] > g1.gen[T(10, 11)] + 10, 'scour at unprotected outlet');
  assert.strictEqual(S.simulate(L, [{ type: 'apron', tile: T(3, 3) }]).evals[0].status, 'wasted');
  // blanket vs seed on a slope steeper than 3:1; silt fence there is undercut
  const steepT = T(7, 10); assert.ok(S.slopeOf(L, f.dir, steepT) > 1 / 3);
  assert.strictEqual(S.simulate(L, [{ type: 'seed', tile: steepT }]).evals[0].status, 'washed out');
  const both = S.simulate(L, [{ type: 'blanket', tile: steepT }, { type: 'seed', tile: steepT }]);
  assert.strictEqual(both.evals[1].status, 'ok'); assert.ok(both.gen[steepT] < 0.2 * S.simulate(L, []).gen[steepT]);
  assert.strictEqual(S.simulate(L, [{ type: 'fence', tile: steepT }]).evals[0].status, 'undercut');
  // each new BMP is needed for 3 stars on level 8; a second distinct plan also earns 3 stars
  const drop = type => sol.filter(p => p[0] !== type);
  for (const ty of ['dike', 'psd', 'apron', 'blanket']) { const r = sc(drop(ty)); assert.ok(r.stars < 3, 'without ' + ty + ': ' + r.stars); }
  const alt = row('dike', 4, 6, 14).concat([['psd', 10, 9], ['apron', 10, 11]], row('blanket', 9, 6, 14), row('blanket', 10, 6, 14), [6, 7, 8, 12, 13, 14].map(x => ['blanket', x, 11]), col('fence', 9, 5, 8), col('fence', 11, 5, 8), row('fence', 8, 6, 8), row('fence', 8, 12, 14), [['exit', 14, 5]]);
  const ra = sc(alt); assert.strictEqual(ra.stars, 3, ra.score + JSON.stringify(ra.failed));
  assert.notDeepStrictEqual(JSON.stringify(alt.slice().sort()), JSON.stringify(sol.slice().sort()));
  const naive = sc(row('fence', 8, 6, 14).concat(row('seed', 9, 6, 14), row('seed', 10, 6, 14), [['exit', 14, 5]])); assert.ok(naive.stars < 3);
});

t('floating turbidity curtain (level 9): water only, velocity/depth limits, closed ring, deploy first', () => {
  const L = S.makeLevel(9), W = L.W, T = (x, y) => y * W + x, cs = list => list.map(([t, x, y, r]) => ({ type: t, tile: T(x, y), round: r || 0 }));
  const sc = list => S.score(L, cs(list)), { row } = SOLN;
  const ev = list => S.simulate(L, cs(list)).evals;
  assert.strictEqual(ev([['curtain', 8, 4]])[0].status, 'wasted');            // on land
  assert.strictEqual(ev([['curtain', 8, 8]])[0].status, 'wasted');            // on the work tile
  assert.strictEqual(ev([['curtain', 8, 12]])[0].status, 'washed out');       // 6.5 ft/s channel > 5 ft/s (SS5129)
  assert.strictEqual(ev([['curtain', 11, 10]])[0].status, 'too deep');        // 9 ft hole
  assert.strictEqual(S.simulate(S.makeLevel(3), [{ type: 'curtain', tile: S.makeLevel(3).types.indexOf('C') }]).evals[0].status, 'wasted'); // no in-water work
  const ring = [['curtain', 6, 8], ['curtain', 10, 8], ['curtain', 7, 9], ['curtain', 8, 9], ['curtain', 9, 9]];
  const shore = row('fence', 7, 5, 11).concat([['exit', 8, 1]]);
  const a = sc(ring.concat(shore)); assert.strictEqual(a.stars, 3, a.score + JSON.stringify(a.failed));
  const b = sc(row('curtain', 9, 5, 11).concat([['exit', 8, 1]])); assert.strictEqual(b.stars, 3, 'whole-cove plan ' + b.score + JSON.stringify(b.failed));
  // gap -> violation + missing
  const g = sc(ring.slice(1).concat(shore)); assert.ok(g.violations > 0 && g.failed.some(f => f.index === -4) && g.stars < 3);
  // deployed after work started (placed in a later round) -> late, no 3 stars
  const late = sc(ring.map(c => c.concat([1])).concat(shore)); assert.ok(late.failed.some(f => f.status === 'late') && late.stars < 3);
  // naive plans: shore silt fence only; curtain across the fast channel; line across the deep mouth
  for (const nv of [shore, row('curtain', 11, 4, 12).concat(shore), row('curtain', 10, 5, 11).concat([['exit', 8, 1]])]) assert.ok(sc(nv).stars < 3);
  // the curtain is what earns the stars
  const sol = SOLN.SOL[9].flatMap(s => s.place); assert.ok(sc(sol.filter(p => p[0] !== 'curtain')).stars < 3);
});


// ---------- plan sheet geometry (plan.js) ----------
const PL = require('./plan.js');
t('contours: a 2% plane gives straight, evenly spaced lines at the right elevations', () => {
  const L = plane(10, 10, 0, 1.0); // falls 1 ft per tile going south: heights 100..91
  const cs = PL.contours(L, 2);
  assert.deepStrictEqual(cs.map(c => c.z), [92, 94, 96, 98, 100]);
  cs.forEach(c => {
    assert.strictEqual(c.lines.length, 1, 'one unbroken line per level');
    const l = c.lines[0], ys = l.filter((v, k) => k % 2 === 1), xs = l.filter((v, k) => k % 2 === 0);
    ys.forEach(y => assert.ok(Math.abs(y - (100 - c.z + 0.5)) < 1e-3, 'level ' + c.z + ' at y ' + y)); // tile centre y+0.5 has height 100-y
    assert.ok(Math.min(...xs) <= -0.49 && Math.max(...xs) >= 9.49 + 1 - 1e-9, 'line runs past both sheet edges');
  });
  assert.strictEqual(PL.niceInterval(19), 2); assert.strictEqual(PL.niceInterval(80), 10); assert.strictEqual(PL.niceInterval(5), 0.5);
});
t('contours: every level of every site chains into lines with finite points; a hill gives a closed loop', () => {
  for (let k = 1; k <= S.LEVEL_COUNT; k++) {
    const L = S.makeLevel(k), cs = PL.contours(L);
    assert.ok(cs.length >= 5 && cs.length <= 16, 'site ' + k + ' has ' + cs.length + ' contours');
    cs.forEach(c => c.lines.forEach(l => { assert.ok(l.length >= 4 && l.length % 2 === 0); l.forEach(v => assert.ok(isFinite(v))); assert.strictEqual(PL.smooth(l).length % 2, 0); }));
  }
  const hill = plane(9, 9, 0, 0); hill.heights = hill.heights.map((h, i) => 10 - Math.hypot((i % 9) - 4, ((i / 9) | 0) - 4));
  const ring = PL.contours(hill, 1).filter(c => c.z === 8)[0].lines;
  assert.strictEqual(ring.length, 1);
  const l = ring[0]; assert.ok(Math.hypot(l[0] - l[l.length - 2], l[1] - l[l.length - 1]) < 1e-6, 'closed');
});
t('drainage area: the catchment of a tile is exactly the tiles the sim counts', () => {
  for (const k of [1, 3, 7, 8]) {
    const L = S.makeLevel(k), r = S.simulate(L, []), ch = PL.children(r.dir);
    for (let i = 0; i < L.W * L.H; i += 7) assert.strictEqual(PL.catchment(r.dir, i, ch).length, r.acc[i], 'site ' + k + ' tile ' + i);
    const path = PL.flowPath(r.dir, id(8, 5));
    assert.strictEqual(r.dir[path[path.length - 1]], -1); for (let q = 1; q < path.length; q++) assert.strictEqual(r.dir[path[q - 1]], path[q]);
  }
});
t('fence side, drag strokes and the view transform', () => {
  assert.deepStrictEqual([PL.edgeOf(id(5, 5), id(5, 4), 20), PL.edgeOf(id(5, 5), id(6, 5), 20), PL.edgeOf(id(5, 5), id(5, 6), 20), PL.edgeOf(id(5, 5), id(4, 5), 20), PL.edgeOf(id(5, 5), -1, 20)], [0, 1, 2, 3, -1]);
  const st = PL.strokeTiles(id(2, 2), id(9, 5), 20);
  assert.strictEqual(st[0], id(2, 2)); assert.strictEqual(st[st.length - 1], id(9, 5));
  for (let q = 1; q < st.length; q++) { const dx = Math.abs(st[q] % 20 - st[q - 1] % 20), dy = Math.abs(((st[q] / 20) | 0) - ((st[q - 1] / 20) | 0)); assert.strictEqual(dx + dy, 1, 'no skipped or diagonal step'); }
  assert.deepStrictEqual(PL.strokeTiles(id(4, 4), id(4, 4), 20), [id(4, 4)]);
  const v = PL.fit(20, 20, 900, 700, 30); assert.ok(Math.abs(v.s - 32) < 1e-9 && Math.abs(v.ox - 130) < 1e-9 && Math.abs(v.oy - 30) < 1e-9);
  for (let i = 0; i < 400; i += 13) { const c = PL.tileCentre(v, i, 20); assert.strictEqual(PL.tileAt(v, c.x, c.y, 20, 20), i); }
  assert.strictEqual(PL.tileAt(v, 5, 5, 20, 20), -1);
  const z = PL.zoomAt(v, 2, 400, 300, v), before = PL.tileAt(v, 400, 300, 20, 20);
  assert.strictEqual(PL.tileAt(z, 400, 300, 20, 20), before, 'the point under the mouse stays put when zooming');
  assert.ok(PL.zoomAt(v, 100, 0, 0, v).s <= v.s * 5 && PL.zoomAt(v, 0.001, 0, 0, v).s >= v.s * 0.8);
});

// ---------- campaign (campaign.js) ----------
const CP = require('./campaign.js');
t('toolbox: every site hands out the controls its stored solution needs; each control is introduced once, before or when it first appears', () => {
  const introAt = {};
  for (let k = 1; k <= S.LEVEL_COUNT; k++) {
    const m = CP.SITES[k], L = S.makeLevel(k); assert.ok(m && m.idea && m.teaches, 'site ' + k);
    SOLN.controlsFor(k, L.W).forEach(c => assert.ok(m.tools.includes(c.type), 'site ' + k + ' solution needs ' + c.type));
    m.tools.forEach(tl => assert.ok(S.CONTROLS[tl] && CP.GUIDE[tl], tl));
    m.intro.forEach(tl => { assert.ok(m.tools.includes(tl)); assert.ok(!introAt[tl], tl + ' introduced twice'); introAt[tl] = k; });
    m.tools.forEach(tl => assert.ok(introAt[tl] && introAt[tl] <= k, tl + ' used on site ' + k + ' before it is introduced'));
    if (L.concrete) assert.ok(m.tools.includes('washout')); if (L.types.includes('A')) assert.ok(m.tools.includes('exit'));
  }
  assert.deepStrictEqual(Object.keys(introAt).sort(), Object.keys(S.CONTROLS).sort());
  assert.deepStrictEqual(CP.ORDER.slice().sort(), Object.keys(S.CONTROLS).sort());
  CP.ORDER.forEach(tl => { const g = CP.GUIDE[tl]; assert.ok(g.where && g.rule && g.basis && g.game && g.facts.length === 3, tl); });
});
t('the alternative 3-star plans only use controls from that site\'s toolbox', () => {
  const alt = { 3: ['exit', 'inlet', 'washout', 'fence', 'basin'], 4: ['fence', 'exit', 'washout'], 5: ['dam', 'fence', 'exit'], 6: ['fence', 'exit'], 7: ['basin', 'fence', 'exit'] };
  Object.keys(alt).forEach(k => alt[k].forEach(tl => assert.ok(CP.SITES[k].tools.includes(tl), 'site ' + k + ' ' + tl)));
});
t('plan checks: start unticked, tick when the stored solution is built', () => {
  for (let k = 1; k <= S.LEVEL_COUNT; k++) {
    const L = S.makeLevel(k), none = CP.planChecks(S, L, []), all = CP.planChecks(S, L, SOLN.controlsFor(k, L.W));
    assert.ok(none.some(c => !c.ok), 'site ' + k + ' has something to do');
    assert.ok(none.find(c => c.id === 'budget').ok);
    all.forEach(c => assert.ok(c.ok, 'site ' + k + ' ' + c.id));
  }
  assert.ok(CP.planChecks(S, S.makeLevel(7), []).some(c => c.id === 'basin')); assert.ok(CP.planChecks(S, S.makeLevel(9), []).some(c => c.id === 'curtain'));
  assert.ok(CP.planChecks(S, S.makeLevel(3), []).some(c => c.id === 'washout')); assert.ok(!CP.planChecks(S, S.makeLevel(1), []).some(c => c.id === 'washout'));
});
t('inspector cases: each plan really has the problems it is meant to have, and nothing is counted twice', () => {
  const want = {
    ditch: ['dam:spacing', 'fence:undercut', 'missing:exit'], swale: ['fence:overtopped', 'washout:too close', 'dam:wasted'], chain: ['dam:spacing', 'dam:blown out'],
    inlets: ['inlet:overtopped', 'missing:exit'], basin: ['basin:undersized', 'fence:overtopped'], fill: ['psd:scour', 'seed:washed out', 'fence:undercut'], curtain: ['curtain:washed out', 'missing:exit']
  };
  assert.deepStrictEqual(CP.CASES.map(c => c.id).sort(), Object.keys(want).sort());
  CP.CASES.forEach(c => {
    const L = S.makeLevel(c.level), ctl = CP.caseControls(c, L.W), f = CP.findings(S, L, ctl);
    assert.deepStrictEqual(f.list.map(g => g.key).sort(), want[c.id].slice().sort(), c.id);
    assert.ok(f.score.stars < 3, c.id + ' must not already be a 3-star plan');
    assert.ok(c.title && c.story && c.by);
    ctl.forEach(q => assert.ok(q.tile >= 0 && q.tile < L.W * L.H && S.CONTROLS[q.type]));
    f.list.forEach(g => { assert.ok(g.reason); if (!g.missing) { assert.ok(g.tiles.length); g.tiles.forEach(tl => assert.ok(ctl.some(q => q.tile === tl && q.type === g.type))); } });
  });
  // a broken control is reported once, not again as "missing"
  const L7 = S.makeLevel(7), f7 = CP.findings(S, L7, [{ type: 'basin', tile: id(9, 15) }, { type: 'exit', tile: L7.types.indexOf('A') }]);
  assert.deepStrictEqual(f7.list.map(g => g.key), ['basin:undersized']);
  assert.deepStrictEqual(CP.findings(S, L7, [{ type: 'exit', tile: L7.types.indexOf('A') }]).list.map(g => g.key), ['missing:basin']);
  // a 3-star plan has no findings
  for (let k = 1; k <= S.LEVEL_COUNT; k++) { const L = S.makeLevel(k); assert.strictEqual(CP.findings(S, L, SOLN.controlsFor(k, L.W)).list.length, 0, 'site ' + k); }
});
t('inspector grading: 3 stars only for every problem and no false alarm', () => {
  const c = CP.CASES.find(q => q.id === 'ditch'), L = S.makeLevel(c.level), ctl = CP.caseControls(c, L.W);
  const G = fl => CP.gradeCase(CP.findings(S, L, ctl).list, ctl, fl);
  assert.deepStrictEqual(G({ tiles: [], missing: [] }), { found: 0, total: 3, falseAlarms: 0, stars: 0 });
  const perfect = G({ tiles: [id(15, 6), id(15, 12)], missing: ['exit'] }); // one dam of the group is enough
  assert.deepStrictEqual(perfect, { found: 3, total: 3, falseAlarms: 0, stars: 3 });
  assert.strictEqual(G({ tiles: [id(15, 6), id(15, 12), id(13, 5)], missing: ['exit'] }).stars, 2); // a good fence flagged
  assert.strictEqual(G({ tiles: [id(15, 6), id(15, 12)], missing: ['exit', 'washout'] }).falseAlarms, 1);
  assert.strictEqual(G({ tiles: [id(15, 2)], missing: [] }).stars, 1);
  assert.strictEqual(G({ tiles: [id(15, 18)], missing: [] }).stars, 0); // the last dam is fine: a false alarm only
  // flagging everything is not a way to win
  const all = G({ tiles: ctl.map(q => q.tile), missing: CP.MISSING_LIST.slice() });
  assert.ok(all.found === 3 && all.falseAlarms > 3 && all.stars < 2);
});
t('progress: old saves load, junk is ignored, ranks climb with stars', () => {
  const old = CP.normalize({ stars: { 1: 3, 2: 2, 9: 7 }, sol: { 2: true }, tutDone: true }); // shape written by the previous game
  assert.deepStrictEqual(old.stars, { 1: 3, 2: 2, 9: 3 }); assert.strictEqual(old.sol[2], true); assert.strictEqual(old.tutDone, true);
  assert.deepStrictEqual(CP.normalize(null), { stars: {}, best: {}, cases: {}, seen: {}, sol: {}, tutDone: false });
  assert.deepStrictEqual(CP.normalize('x').stars, {}); assert.deepStrictEqual(CP.normalize({ stars: 'no', best: { 1: 'abc' } }).best, { 1: 0 });
  assert.strictEqual(CP.SAVE_KEY, 'swp3-game-v1');
  const tot = CP.totals(old, S.LEVEL_COUNT); assert.deepStrictEqual([tot.site, tot.siteMax, tot.cases, tot.casesMax, tot.all, tot.max], [8, 27, 0, 21, 8, 48]);
  assert.strictEqual(CP.nextSite(old, S.LEVEL_COUNT), 3); assert.strictEqual(CP.nextSite(CP.normalize(null), S.LEVEL_COUNT), 1);
  assert.strictEqual(CP.rank(0).index, 0); assert.strictEqual(CP.rank(48).next, null); assert.strictEqual(CP.rank(48).index, CP.RANKS.length - 1);
  let prev = -1; for (let s = 0; s <= 48; s++) { const r = CP.rank(s); assert.ok(r.index >= prev); prev = r.index; if (r.next) assert.ok(r.next.at > s); }
  assert.strictEqual(CP.RANKS[CP.RANKS.length - 1][0], tot.max);
});
t('page wiring: index.html loads every script the game needs, in dependency order, and nothing that was deleted', () => {
  const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const srcs = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !s.startsWith('../'));
  assert.deepStrictEqual(srcs, ['sim.js', 'plan.js', 'campaign.js', 'solutions.js', 'sound.js', 'draw.js', 'game.js']);
  srcs.concat(['style.css', 'rules-sources.md']).forEach(f => assert.ok(fs.existsSync(path.join(__dirname, f)), f));
  ['art.js', 'pick.js', 'mobile.css'].forEach(f => assert.ok(!html.includes(f) && !fs.existsSync(path.join(__dirname, f)), f + ' is gone'));
  const game = fs.readFileSync(path.join(__dirname, 'game.js'), 'utf8');
  [...game.matchAll(/\$\('([A-Za-z]+)'\)/g)].map(m => m[1]).filter((v, k, a) => a.indexOf(v) === k).filter(v => !/^g-/.test(v) && v !== 'sbConcrete').forEach(idn => assert.ok(html.includes('id="' + idn + '"'), 'game.js uses #' + idn + ' which index.html does not have'));
  const draw = fs.readFileSync(path.join(__dirname, 'draw.js'), 'utf8');
  CP.ORDER.forEach(tl => { assert.ok(new RegExp("\\n    '?" + tl + "'?: '").test(draw.split('var ICONS')[1].split('function icon')[0]), 'icon for ' + tl); assert.ok(new RegExp('\\n    ' + tl + ": '").test(draw.split('var SKETCH')[1]), 'sketch for ' + tl); });
});

console.log(n + ' tests passed');
