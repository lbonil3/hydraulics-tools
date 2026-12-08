// Tests for the readiness / project drawings (display only). Run: node precert/test-viz.js
const assert = require('assert');
const V = require('./viz.js'), M = require('./model.js'), C = require('./categories.json');
const Y = 365.25 * 864e5;
// merge joins overlapping spans, keeps gaps
const m = V.merge([[0, 10], [5, 20], [30, 40]]);
assert.deepStrictEqual(m, [[0, 20], [30, 40]]);
// the packed bar equals the model's overlap-aware years
const st = M.newState();
const a = M.addProject(st, { name: 'SH 249', begin: '2018-01-01', end: '2021-01-01' });
const b = M.addProject(st, { name: 'FM 1960', begin: '2020-01-01', end: '2023-01-01' });
const c = M.addProject(st, { name: 'IH 45', begin: '2024-06-01', end: '2025-06-01' });
[a, b, c].forEach((p) => M.addEntry(st, p.id, '10.2.1', C));
const yc = M.yearsCheck(st, M.catIndex(C)['10.2.1']);
const g = V.layout(yc.projects, { merge: true, required: yc.required, width: 620 });
assert.strictEqual(g.lanes.length, 3);
assert.strictEqual(g.merged.length, 2, 'two separate stretches');
assert.strictEqual(g.total, M.years(st, '10.2.1'), 'drawing total ' + g.total + ' = model ' + M.years(st, '10.2.1'));
assert.ok(Math.abs((g.packEnd - g.x0) / g.px - g.total) < 0.06, 'packed bar length in years');
// packed pieces start where the previous one ends, and each slides from its place on the timeline
for (let i = 1; i < g.packed.length; i++) assert.ok(Math.abs(g.packed[i].x - (g.packed[i - 1].x + g.packed[i - 1].w)) < 1e-6);
g.packed.forEach((p, i) => { assert.ok(Math.abs(p.x + p.dx - g.merged[i].x) < 1e-6); assert.ok(Math.abs(p.y + p.dy - g.merged[i].y) < 1e-6); });
// the required marker fits on the drawing, even when more years are needed than the projects span
const g2 = V.layout([{ name: 'one', begin: '2024-01-01', end: '2025-01-01' }], { merge: true, required: 10, width: 620 });
assert.ok(g2.reqX <= g2.x1 && g2.reqX > g2.x0, 'required marker inside');
// ongoing projects run to today; undated ones are left out; no dated project -> nothing to draw
const g3 = V.layout([{ name: 'open', begin: '2025-01-01', end: '' }, { name: 'nodate', begin: '', end: '' }], { today: '2026-01-01' });
assert.strictEqual(g3.lanes.length, 1); assert.ok(g3.lanes[0].open);
assert.strictEqual(V.layout([{ name: 'x', begin: '', end: '' }], {}), null);
// year ticks are inside the plot and ascending
assert.ok(g.ticks.length >= 5 && g.ticks.every((t, i) => i === 0 || t.x > g.ticks[i - 1].x) && g.ticks.every((t) => t.x <= g.x1 + 0.5));
console.log('ok viz tests');
