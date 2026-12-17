// Pipe Size tests. Run: node pipe/test.js
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const P = require('./calc.js');
let n = 0;
const near = (a, b, tol, m) => { n++; assert.ok(Math.abs(a - b) <= tol, m + ': got ' + a + ', want ' + b); };
const ok = (c, m) => { n++; assert.ok(c, m); };
const opt = (o) => Object.assign({ n: 0.012, minIn: 18, maxRatio: 1, vMin: 3, vMax: 12, skip: P.ODD, noShrink: true }, o || {});

// Full flow, independent formula: Q = 1.486/n * (pi D^2/4) * (D/4)^(2/3) * S^0.5
const qf = (D, nn, S) => 1.486 / nn * Math.PI * D * D / 4 * Math.pow(D / 4, 2 / 3) * Math.sqrt(S);
near(P.qFull(2, 0.012, 0.005), qf(2, 0.012, 0.005), 1e-9, '24 in full flow matches formula');
near(P.qFull(2, 0.012, 0.005), 17.33, 0.02, '24 in RCP at 0.5% carries about 17.3 cfs');
near(P.qFull(1.5, 0.013, 0.01), 10.5, 0.1, '18 in n=0.013 at 1% carries about 10.5 cfs');
// Required D inverts full flow
for (const [Q, S] of [[5, 0.003], [40, 0.01], [250, 0.002]]) near(P.qFull(P.requiredD(Q, 0.012, S), 0.012, S), Q, 1e-6, 'requiredD round trip ' + Q);
// Half full carries half the full flow (same R, half the area)
near(P.qAt(3, 1.5, 0.012, 0.004), P.qFull(3, 0.012, 0.004) / 2, 1e-9, 'half depth = half flow');
near(P.normalDepth(3, P.qFull(3, 0.012, 0.004) / 2, 0.012, 0.004), 1.5, 1e-6, 'normal depth at half flow is D/2');
// Peak flow near 0.938 D is about 1.076 times full flow
near(P.qAt(2, P.PEAK * 2, 0.012, 0.01) / P.qFull(2, 0.012, 0.01), 1.076, 0.002, 'peak flow ratio');
ok(P.normalDepth(2, 1.2 * P.qFull(2, 0.012, 0.01), 0.012, 0.01) === null, 'over capacity gives null depth');
// Geometry
near(P.geom(2, 1).A, Math.PI / 2, 1e-12, 'half area');
near(P.geom(2, 2).P, 2 * Math.PI, 1e-12, 'full perimeter');

// Sizing one run
let r = P.sizeRun({ Q: 6.5, S: 0.005 }, opt());
ok(r.pick.Din === 18, '6.5 cfs at 0.5% -> 18 in, got ' + r.pick.Din);
near(r.Dreq * 12, 16.6, 0.1, 'needed diameter 16.6 in');
r = P.sizeRun({ Q: 2, S: 0.01 }, opt());
ok(r.pick.Din === 18, 'small flow still gets the 18 in minimum');
ok(P.sizeRun({ Q: 2, S: 0.01 }, opt({ minIn: 12 })).pick.Din === 12, 'minimum 12 allows 12 in');
r = P.sizeRun({ Q: 10, S: 0.004 }, opt({ skip: [] }));
ok(r.pick.Din === 21, 'without skipping, 10 cfs at 0.4% -> 21 in');
ok(P.sizeRun({ Q: 10, S: 0.004 }, opt()).pick.Din === 24, 'skipping odd sizes -> 24 in');
// 80% depth limit needs a bigger pipe than just full
const a = P.sizeRun({ Q: 17, S: 0.005 }, opt()).pick.Din, b = P.sizeRun({ Q: 17, S: 0.005 }, opt({ maxRatio: 0.8 })).pick.Din;
ok(a === 24 && b === 30, '17 cfs: 24 in just full, 30 in at 80% depth (got ' + a + ', ' + b + ')');
// Every pick carries Q and the next smaller allowed size does not
for (const Q of [1, 3, 8, 15, 30, 60, 120, 300, 600]) for (const S of [0.002, 0.005, 0.02]) {
  const x = P.sizeRun({ Q, S }, opt());
  ok(x.pick && x.pick.cap >= Q, 'pick carries Q ' + Q + ' S ' + S);
  const smaller = x.rows.filter((y) => y.Din < x.pick.Din && !y.skipped && !y.belowMin);
  ok(smaller.every((y) => y.cap < Q), 'no smaller allowed size works for Q ' + Q + ' S ' + S);
}
// Velocity flags
ok(P.sizeRun({ Q: 1, S: 0.001 }, opt()).pick.tooSlow, 'tiny flow on flat slope is slow');
ok(P.sizeRun({ Q: 40, S: 0.08 }, opt()).pick.tooFast, 'steep big flow is fast');
// Too big for any size
r = P.sizeRun({ Q: 5000, S: 0.001 }, opt());
ok(!r.pick && /108/.test(r.err), 'huge flow reports no size');
ok(P.sizeRun({ Q: 0, S: 0.01 }, opt()).err, 'zero flow is an error');
ok(P.sizeRun({ Q: 5, S: 0 }, opt()).err, 'zero slope is an error');
// Size picked by hand
r = P.sizeRun({ Q: 6.5, S: 0.005, force: 15 }, opt());
ok(r.chosen.Din === 15 && r.forced && !r.chosen.fits, 'forced 15 in is kept and flagged too small');

// Network: never smaller downstream
const runs = [
  { name: 'A', to: 'B', Q: 10, S: 0.005 },
  { name: 'B', to: 'C', Q: 12, S: 0.02 },
  { name: 'C', to: '', Q: 30, S: 0.003 }
];
let net = P.sizeNetwork(runs, opt({ skip: [] }));
ok(net[0].chosen.Din === 21 && net[1].chosen.Din === 21 && net[1].bumpedBy === 'A', 'B raised to match A');
ok(net.every((x) => !x.shrinks), 'no run flows into a smaller pipe');
net = P.sizeNetwork(runs, opt({ skip: [], noShrink: false }));
ok(net[1].chosen.Din === 18 && net[0].shrinks, 'without the rule, A is flagged for flowing into a smaller pipe');
net = P.sizeNetwork([{ name: 'A', to: 'zz', Q: 5, S: 0.01 }], opt());
ok(net[0].toMissing, 'unknown downstream name is flagged');
net = P.sizeNetwork([{ name: 'A', to: 'b', Q: 5, S: 0.01 }, { name: 'B', to: 'A', Q: 5, S: 0.01 }], opt());
ok(net.length === 2, 'a loop does not hang');
// Chain bump propagates two levels
net = P.sizeNetwork([{ name: '1', to: '2', Q: 40, S: 0.005 }, { name: '2', to: '3', Q: 5, S: 0.05 }, { name: '3', Q: 5, S: 0.05 }], opt());
ok(net[2].chosen.Din === net[0].chosen.Din, 'bump carries down the line');

// Bid prices file has the RC pipe class III rows the page reads
const prices = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'bid-cost', 'prices.json'), 'utf8'));
const rcp = prices.rows.filter((x) => /^464-7/.test(x.bid_code) && /^RC PIPE \(CL III\)\((\d+) IN\)$/.test(x.description));
ok(rcp.length >= 8, 'prices.json has RC pipe class III sizes (' + rcp.length + ')');
for (const d of [18, 24, 30, 36]) ok(rcp.some((x) => x.description.includes('(' + d + ' IN)')), 'price row for ' + d + ' in');

// Page wiring
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
for (const id of ['runs', 'summary', 'xs', 'chart', 'sizes', 'explain', 'refs', 'mat', 'n', 'minIn', 'maxRatio', 'vMin', 'vMax', 'skipOdd', 'noShrink', 'add', 'example', 'clear'])
  ok(html.includes('id="' + id + '"'), 'index.html has #' + id);
ok(/class="ht-chalk"/.test(html) && html.includes('../ui/chalk.js'), 'uses the suite chalk look');
new Function(fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8'));
console.log('pipe: ' + n + ' checks passed');
