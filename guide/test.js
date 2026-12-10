// Checks for the Drainage Design Guide (guide/content.js, guide/app.js).
// The guide is words, not math, so these checks guard the things that rot:
// broken links between topics, links to tools that moved, rules without a source, and search.
// Run: node guide/test.js
const fs = require('fs');
const path = require('path');
const G = require(path.join(__dirname, 'content.js'));
const L = require(path.join(__dirname, 'app.js'));

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }

// ---- shape ----
const ids = G.topics.map((t) => t.id);
ok('topic ids are unique', new Set(ids).size === ids.length);
ok('at least 20 topics', G.topics.length >= 20);
const phaseIds = G.phases.map((p) => p.id);
for (const p of G.phases) ok('phase ' + p.id + ' has a topic', G.topics.some((t) => t.phase === p.id));
let lastPhase = -1;
for (const t of G.topics) {
  const pi = phaseIds.indexOf(t.phase);
  ok(t.id + ' has a known phase', pi >= 0);
  ok(t.id + ' topics are listed in phase order', pi >= lastPhase); lastPhase = Math.max(lastPhase, pi);
  ok(t.id + ' id is url-safe', /^[a-z0-9-]+$/.test(t.id));
  ok(t.id + ' has title, blurb and plain summary', !!t.title && !!t.blurb && t.plain && t.plain.length > 80);
  ok(t.id + ' has steps or a glossary', (t.steps && t.steps.length >= 5) || (t.glossary && t.glossary.length >= 10));
  ok(t.id + ' lists sources', Array.isArray(t.refs) && t.refs.length >= 2);
  for (const r of t.refs) ok(t.id + ' ref exists: ' + r, !!G.refs[r]);
  for (const s of t.see || []) ok(t.id + ' related topic exists: ' + s, ids.includes(s) && s !== t.id);
  for (const k of t.tools || []) ok(t.id + ' tool exists: ' + k, !!G.tools[k]);
  for (const s of t.steps || []) ok(t.id + ' step has a title and detail', s.length === 2 && s[0].length > 3 && s[1].length > 10);
  const keys = (t.steps || []).map((_, i) => L.stepKey(t, i));
  ok(t.id + ' step keys are unique', new Set(keys).size === keys.length);
  for (const c of t.criteria || []) {
    ok(t.id + ' rule is complete: ' + c[0], c.length === 4 && c[0] && c[1]);
    ok(t.id + ' rule has a known source tag: ' + c[0], ['HDM', 'PDP', 'TxDOT', 'Federal', 'State', 'Practice'].includes(c[2]));
    // A rule attributed to TxDOT or a federal agency must link to the page it came from.
    if (c[2] === 'Practice') ok(t.id + ' practice rule claims no source: ' + c[0], c[3] === null);
    else ok(t.id + ' sourced rule links to its source: ' + c[0], !!G.refs[c[3]]);
    if (c[2] === 'HDM') ok(t.id + ' HDM rule cites an HDM page: ' + c[0], /^hdm-/.test(c[3]));
    if (c[2] === 'PDP') ok(t.id + ' PDP rule cites a PDP page: ' + c[0], /^pdp-/.test(c[3]));
  }
}

// ---- sources ----
const hosts = ['www.txdot.gov', 'onlinemanuals.txdot.gov', 'hdsc.nws.noaa.gov', 'water.noaa.gov', 'streamstats.usgs.gov', 'www.fhwa.dot.gov',
  'www.hec.usace.army.mil', 'www.epa.gov', 'msc.fema.gov', 'www.govinfo.gov', 'www.tceq.texas.gov'];
const used = new Set();
G.topics.forEach((t) => { t.refs.forEach((r) => used.add(r)); (t.criteria || []).forEach((c) => c[3] && used.add(c[3])); });
for (const [k, r] of Object.entries(G.refs)) {
  let u = null; try { u = new URL(r.url); } catch (e) {}
  ok('ref ' + k + ' is an https link to a known agency site', !!u && u.protocol === 'https:' && hosts.includes(u.hostname));
  ok('ref ' + k + ' has a label', r.label && r.label.length > 8);
  ok('ref ' + k + ' is used by a topic', used.has(k));
}

// ---- links to the suite's own tools ----
for (const [k, x] of Object.entries(G.tools)) {
  ok('tool ' + k + ' page exists: ' + x.href, fs.existsSync(path.join(__dirname, x.href)));
  ok('tool ' + k + ' is linked from a topic', G.topics.some((t) => (t.tools || []).includes(k)));
}

// ---- the workflow the person asked for is covered ----
const all = JSON.stringify(G.topics).toLowerCase();
for (const must of ['hec-ras', '2d', 'swmm', 'openroads', 'hy-8', 'drainage report', 'atlas 14', 'rational', 'regression', 'clomr', 'detention',
  'outfall', 'inlet', 'ditch', 'culvert', 'scour', 'section 404', 'swp3', 'hydraulic data sheet', 'check flood', 'qa/qc']) {
  ok('guide covers ' + must, all.includes(must));
}

// ---- a few facts that must not drift from the manual without someone noticing ----
const rule = (id, what) => (L.topicById(id).criteria.find((c) => c[0].startsWith(what)) || [])[1] || '';
ok('Rational limit is about 200 acres', /200 acres/.test(rule('rational', 'Area limit')));
ok('minimum duration is 10 minutes', /10 minutes/.test(rule('rational', 'Minimum duration')));
ok('check flood is the 1% AEP', /1% AEP \(100-year\)/.test(rule('criteria', 'Check flood')));
ok('freeway culverts and bridges are 2% AEP', /2% AEP \(50-year\)/.test(rule('criteria', 'Freeway main lanes')));
ok('minimum storm drain pipe is 18 inches', /18 inches/.test(rule('storm-drain', 'Minimum pipe size')));
ok('storm drain velocity 3 to 12 fps', /3 fps.*12 fps/.test(rule('storm-drain', 'Velocity')));
ok('culvert 100-year headwater change 1.0 foot', /1\.0 foot/.test(rule('culverts', '100-year headwater change')));
ok('bridge-class culvert is 20 feet', /20 feet/.test(rule('culverts', 'Bridge-class culvert')));
ok('CLOMR takes six to twelve months', /six to twelve months/.test(rule('fema', 'CLOMR timing')));
ok('FPA letter does not ask for approval', /Do not ask for concurrence/.test(rule('fema', 'Wording of the letter')));

// ---- progress and search ----
const t0 = L.topicById('culverts');
const done = {}; done[L.stepKey(t0, 0)] = 1; done[L.stepKey(t0, 3)] = 1; done['gone:old-step'] = 1;
ok('progress counts checked steps', L.progress(t0, done).done === 2 && L.progress(t0, done).total === t0.steps.length);
ok('overall ignores steps that no longer exist', L.overall(done).done === 2);
ok('overall total is every step', L.overall({}).total === G.topics.reduce((n, t) => n + (t.steps || []).length, 0));
ok('search: empty query finds nothing', L.search('  ').length === 0);
ok('search: headwater leads to culverts', L.search('headwater')[0].topic.id === 'culverts');
ok('search: CLOMR leads to FEMA', L.search('clomr')[0].topic.id === 'fema');
ok('search: swmm leads to SWMM', L.search('SWMM')[0].topic.id === 'swmm');
ok('search: every word must match', L.search('headwater zzzz').length === 0);
ok('search: glossary terms are found', L.search('hydraulic grade line').some((r) => r.topic.id === 'glossary'));
ok('search: shows where the words were found', L.search('flanking')[0].hits.length > 0);

// ---- drawings ----
const Fg = require(path.join(__dirname, 'figures.js'));
ok('at least 18 topics have a drawing', Fg.ids.length >= 18);
for (const id of Fg.all) {
  ok('drawing ' + id + ' belongs to a topic or is an extra', ids.includes(id) || /^x-/.test(id));
  const f = Fg.svg(id);
  ok('drawing ' + id + ' has a caption and a size', f.caption.length > 30 && f.width === 900 && f.height >= 200 && f.height <= 380);
  ok('drawing ' + id + ' has no broken numbers', !/NaN|undefined|Infinity/.test(f.body));
  ok('drawing ' + id + ' is animated in order', (f.body.match(/data-t="\d+"/g) || []).length >= 8);
  ok('drawing ' + id + ' carries no script or link', !/<script|href=|on\w+=/i.test(f.body));
}
ok('an unknown drawing returns nothing', Fg.svg('no-such-topic') === null);
ok('every topic has a drawing', ids.every((id) => Fg.ids.includes(id)));
ok('at least 64 drawings in all', Fg.all.length >= 64);
ok('most topics have a second drawing', Object.keys(Fg.extra).length >= 15);
for (const must of ['scoping', 'basics', 'milestones', 'permits', 'swp3']) ok('drawing exists for ' + must, Fg.ids.includes(must));
// every drawing can be walked through: the story reveals more each step and ends with the whole drawing
for (const id of Fg.all) {
  const f = Fg.svg(id);
  const maxT = Math.max(...(f.body.match(/data-t="\d+"/g) || []).map((m) => +m.match(/\d+/)[0]));
  ok('drawing ' + id + ' has a story of 3 to 7 steps', Array.isArray(f.story) && f.story.length >= 3 && f.story.length <= 7);
  let prev = -1, rising = true;
  for (const st of f.story || []) { if (!(st[0] > prev)) rising = false; prev = st[0]; ok('story step in ' + id + ' is a sentence', typeof st[1] === 'string' && st[1].length > 15 && st[1].length < 190); }
  ok('story for ' + id + ' reveals more each step', rising);
  ok('story for ' + id + ' ends with the whole drawing', prev === maxT);
}

// ---- worked examples: recompute every number shown ----
const D = require(path.join(__dirname, 'deep.js'));
const near = (a, b, tol) => Math.abs(a - b) <= (tol || 0.006) * Math.max(1, Math.abs(b)) + 1e-9;
const calc = {
  // Clark unit hydrograph, written a different way from deep.js: arrays first, then the peak
  clark(n) {
    const cum = (t) => { const x = Math.min(1, t / n.Tc); return x <= 0.5 ? 1.414 * x ** 1.5 : 1 - 1.414 * (1 - x) ** 1.5; };
    const k = n.dt / (n.R + n.dt / 2), end = [0];
    for (let j = 1; j <= 3000; j++) end.push(k * (cum(j * n.dt) - cum((j - 1) * n.dt)) * n.A * 645.33 / n.dt + (1 - k) * end[j - 1]);
    const avg = end.slice(1).map((v, i) => (v + end[i]) / 2), Qp = Math.max(...avg);
    return { share: cum(n.dt), I1: cum(n.dt) * n.A * 645.33 / n.dt, CA: k, Qp, tp: (avg.indexOf(Qp) + 1) * n.dt, X: n.R / (n.Tc + n.R) };
  },
  rational(n) { const i = n.b / Math.pow(n.tc + n.d, n.e); return { i, Q: n.C * i * n.A }; },
  hydrograph(n) { const S = 1000 / n.CN - 10; return { S, Q: Math.pow(n.P - 0.2 * S, 2) / (n.P + 0.8 * S) }; },
  inlets(n) { const T = Math.pow(n.Q * n.n / (0.56 * Math.pow(n.Sx, 5 / 3) * Math.sqrt(n.S)), 3 / 8); return { T, d: T * n.Sx }; },
  'storm-drain'(n) {
    const A = Math.PI * n.D * n.D / 4, K = 1.486 / n.n * A * Math.pow(n.D / 4, 2 / 3);
    const Qfull = K * Math.sqrt(n.S), Sf = Math.pow(n.Q / K, 2);
    return { Qfull, V: Qfull / A, Sf, hf: Sf * n.L };
  },
  ditches(n) {
    const q = (d) => { const A = (n.b + n.z * d) * d, P = n.b + 2 * d * Math.sqrt(1 + n.z * n.z); return 1.486 / n.n * A * Math.pow(A / P, 2 / 3) * Math.sqrt(n.S); };
    let lo = 0, hi = 20; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (q(m) < n.Q) lo = m; else hi = m; }
    const d = (lo + hi) / 2; return { d, V: n.Q / ((n.b + n.z * d) * d), tau: 62.4 * d * n.S };
  },
  tc(n) { const tov = 0.828 * Math.pow(n.Lo * n.N, 0.467) * Math.pow(n.So, -0.235), tch = 0.0078 * Math.pow(n.Lc, 0.77) * Math.pow(n.Sc, -0.385); return { tov, tch, tc: tov + tch }; },
  ongrade(n) { const LT = 0.6 * Math.pow(n.Q, 0.42) * Math.pow(n.S, 0.3) * Math.pow(1 / (n.n * n.Sx), 0.6), E = 1 - Math.pow(1 - n.L / LT, 1.8); return { LT, E, Qi: E * n.Q, Qb: n.Q - E * n.Q }; },
  sag(n) { const d = Math.pow(n.Q / (3 * n.L), 2 / 3), d2 = Math.pow(n.Q / (3 * n.L2), 2 / 3); return { d, T: d / n.Sx, d2, T2: d2 / n.Sx }; },
  detention(n) { const Vs = 0.5 * n.ti * (n.Qi - n.Qo); return { Vs, af: Vs / 43560, area: Vs / n.depth }; },
  backwater(n) { const hv = (A) => Math.pow(n.Q / A, 2) / 64.4; return { Vn: n.Q / n.An, Vb: n.Q / n.Ab, hn: hv(n.An), hb: hv(n.Ab), dh: hv(n.Ab) - hv(n.An), dh2: hv(n.Ab2) - hv(n.An) }; },
  riprap(n) { const D50 = 0.2 * n.D * Math.pow(n.Q / (Math.sqrt(32.2) * Math.pow(n.D, 2.5)), 4 / 3) * (n.D / n.TW) * 12; const cls = [[5, 4, 3.5], [6, 4, 3.3], [10, 5, 2.4], [14, 6, 2.2], [20, 7, 2.0], [22, 8, 2.0]].find((c) => c[0] >= D50); return { D50, len: cls[1] * n.D, thick: Math.round(cls[2] * cls[0]) }; },
  culverts(n) { const h = n.HW - n.D / 2, A = n.Q / (0.5 * Math.sqrt(64.4 * h)); return { h, A, V: n.Q / (Math.ceil(A / (n.D * n.D)) * n.D * n.D) }; },
  outfalls(n) { const A = Math.PI * n.D * n.D / 4; return { A, V: n.Q / A }; }
};
ok('at least 13 worked examples', Object.keys(D.examples).length >= 13);
for (const id of Object.keys(D.examples)) {
  const ex = D.examples[id];
  ok('example ' + id + ' belongs to a topic', ids.includes(ex.topic) && L.topicById(ex.topic).examples.includes(ex));
  ok('example ' + id + ' has its own drawing', /^x-/.test(ex.fig) && Fg.all.includes(ex.fig));
  ok('example ' + id + ' has givens, steps, an answer and a method note', ex.given.length >= 2 && ex.steps.length >= 3 && ex.answer.length > 30 && ex.from.length > 10);
  ok('example ' + id + ' can be recomputed', typeof calc[id] === 'function');
  const got = calc[id] ? calc[id](ex.nums) : {};
  const shown = ex.steps.map((s) => s[1]).join(' ') + ' ' + ex.answer;
  for (const k of Object.keys(ex.expect)) {
    ok('example ' + id + ': ' + k + ' = ' + ex.expect[k] + ' (computed ' + (got[k] || 0).toPrecision(4) + ')', near(got[k], ex.expect[k], k === 'Sf' ? 0.03 : 0.006));
    const txt = String(ex.expect[k]);
    ok('example ' + id + ': ' + k + ' is shown in the steps', shown.includes(txt) || shown.includes(ex.expect[k].toFixed(1)) || shown.includes(ex.expect[k].toLocaleString('en-US')));
  }
}
// Ties to the manual numbers the examples lean on.
ok('ditch example uses the class C shear from the rules table', /1\.00/.test(rule('ditches', 'Grass')) || G.topics.find((t) => t.id === 'ditches').criteria.some((c) => /C 1\.00|1\.00/.test(c[1])));

// ---- software steps and outlines ----
for (const must of ['culverts', 'hydrograph', 'hecras-1d', 'hecras-2d', 'swmm', 'ord']) {
  const c = D.clicks[must];
  ok('software steps exist for ' + must, !!c && c.items.length >= 8 && !!c.program);
  for (const s of (c || { items: [] }).items) ok('software step in ' + must + ' has a title and a detail', s[0].length > 3 && s[1].length > 20);
}
for (const id of Object.keys(D.clicks)) ok('software steps ' + id + ' belong to a topic', ids.includes(id));
ok('at least 3 outlines to copy', Object.keys(D.templates).length >= 3);
for (const id of Object.keys(D.templates)) {
  const tp = D.templates[id];
  ok('outline ' + id + ' belongs to a topic', ids.includes(id));
  ok('outline ' + id + ' has a title and at least 8 lines', !!tp.title && tp.text.length >= 8 && tp.text.every((x) => typeof x === 'string'));
}
ok('FPA letter outline keeps the no-concurrence wording', /do not ask for concurrence/i.test(D.templates.fema.text.join(' ')));
ok('search reaches worked examples', L.search('retention curve number').some((r) => r.topic.id === 'hydrograph'));
ok('search reaches software steps', L.search('breakline').some((r) => r.topic.id === 'hecras-2d'));
for (const must of ['tc', 'ongrade', 'sag', 'detention', 'backwater', 'riprap']) ok('example exists: ' + must, !!D.examples[must]);
for (const [tid, list] of Object.entries(Fg.extra)) { ok('extra drawings belong to a topic: ' + tid, ids.includes(tid)); for (const x of list) ok('extra drawing exists: ' + x, Fg.all.includes(x)); }

// ---- the review-comment library ----
const lib = L.topicById('review-comments').library;
ok('library is attached to its topic', lib === D.library && lib.length >= 8);
let nc = 0; const seenC = new Set();
for (const g of lib) {
  ok('library group ' + g.group + ' points to a topic', ids.includes(g.topic));
  ok('library group ' + g.group + ' has at least 5 comments', g.items.length >= 5);
  for (const it of g.items) {
    nc++; seenC.add(it[0]);
    ok('library comment has a comment and a fix: ' + it[0].slice(0, 30), it.length === 2 && it[0].length > 15 && it[1].length > 30 && /\.$/.test(it[0]) && /\.$/.test(it[1]));
  }
}
ok('library has at least 60 comments, none repeated', nc >= 60 && seenC.size === nc);
ok('search reaches the library', L.search('bypass next inlet').some((r) => r.topic.id === 'review-comments'));
ok('search: kirpich finds the Tc example', L.search('kirpich')[0].topic.id === 'rational');
// ---- live calculators: the page's own formulas against the printed answers and against the copies above ----
for (const id of Object.keys(D.examples)) {
  const ex = D.examples[id], lv = ex.live;
  ok('live ' + id + ' exists with inputs, outputs and a main output', !!lv && lv.inputs.length >= 2 && lv.outs.length >= 2 && lv.outs.some((o) => o[0] === lv.main));
  if (!lv) continue;
  const r = D.calc[id](ex.nums), mine = calc[id](ex.nums);
  for (const k of Object.keys(ex.expect)) {
    ok('live ' + id + ': ' + k + ' matches the printed answer', near(r[k], ex.expect[k], k === 'Sf' ? 0.03 : 0.006));
    ok('live ' + id + ': ' + k + ' matches the independent formula', near(r[k], mine[k], 1e-6));
  }
  for (const o of lv.outs) ok('live ' + id + ' output ' + o[0] + ' is computed', typeof r[o[0]] === 'number' && isFinite(r[o[0]]) && o[1].length > 3 && o[3] >= 0);
  for (const i of lv.inputs) {
    const v = ex.nums[i[0]];
    ok('live ' + id + ' input ' + i[0] + ' starts at the example value, inside its range', typeof v === 'number' && (i[6] ? i[6].includes(v) : v >= i[3] && v <= i[4] && i[5] > 0));
    const pts = D.sweep(id, ex.nums, i[0]);
    ok('live ' + id + ' chart for ' + i[0] + ' has a curve', pts.length >= (i[6] ? 3 : 20) && pts.every((p) => isFinite(p[0]) && isFinite(p[1]) && p[1] >= 0));
    // the ends of every range must not break the outputs or the verdict
    for (const end of i[6] ? [i[6][0], i[6][i[6].length - 1]] : [i[3], i[4]]) {
      const n2 = Object.assign({}, ex.nums, { [i[0]]: end }), r2 = D.calc[id](n2), v2 = lv.verdict ? lv.verdict(n2, r2) : null;
      ok('live ' + id + ' verdict at ' + i[0] + '=' + end + ' is a sentence or nothing', v2 === null || (typeof v2[0] === 'boolean' && v2[1].length > 20));
      ok('live ' + id + ' at ' + i[0] + '=' + end + ' gives numbers or a verdict', lv.outs.every((o) => isFinite(r2[o[0]])) || (v2 && v2[0] === false));
    }
  }
}
ok('clark: one inch in gives one inch out', near(D.calc.clark(D.examples.clark.nums).inches, 1, 0.002) && D.calc.clark({ A: 5, Tc: 3, R: 0.5, dt: 0.25 }).inches > 0.995);
ok('clark: doubling R to 3 hours drops the peak to about 351 cfs, as the example says', near(D.calc.clark(Object.assign({}, D.examples.clark.nums, { R: 3 })).Qp, 351, 0.006));
ok('clark: a larger R lowers the peak and a larger Tc delays it (HEC-HMS guide)', D.calc.clark({ A: 2, Tc: 1, R: 3, dt: 0.25 }).Qp < D.calc.clark({ A: 2, Tc: 1, R: 1, dt: 0.25 }).Qp && D.calc.clark({ A: 2, Tc: 2, R: 1.5, dt: 0.25 }).tp > D.calc.clark({ A: 2, Tc: 1, R: 1.5, dt: 0.25 }).tp);
ok('clark drawing quotes the example peaks', /601 cfs/.test(Fg.svg('x-clark').body) && /351 cfs/.test(Fg.svg('x-clark').body));
ok('clark rules cite the HEC-HMS pages they were read from', L.topicById('hydrograph').criteria.filter((c) => /^Clark/.test(c[0])).length === 5 && L.topicById('hydrograph').criteria.filter((c) => /^Clark/.test(c[0]) && c[2] === 'Federal' && /^hms-clark/.test(c[3])).length === 4);
ok('rational live: tc below 10 minutes is held at 10', near(D.calc.rational(Object.assign({}, D.examples.rational.nums, { tc: 5 })).i, D.calc.rational(Object.assign({}, D.examples.rational.nums, { tc: 10 })).i, 1e-9));
ok('riprap: tailwater above the pipe diameter is counted as the diameter (HEC-14 range)', Math.abs(D.calc.riprap({ Q: 60, D: 3, TW: 8 }).D50 - D.calc.riprap({ Q: 60, D: 3, TW: 3 }).D50) < 1e-9);
ok('riprap: tailwater below 0.4 D is counted as 0.4 D', Math.abs(D.calc.riprap({ Q: 60, D: 3, TW: 0.5 }).D50 - D.calc.riprap({ Q: 60, D: 3, TW: 1.2 }).D50) < 1e-9);
ok('riprap live: says when the tailwater was limited', /0\.4 to 1\.0/.test(D.live.riprap.verdict({ Q: 60, D: 3, TW: 8 }, D.calc.riprap({ Q: 60, D: 3, TW: 8 }))[1]));
ok('on-grade live: bypass over 0.5 cfs fails', D.live.ongrade.verdict({}, D.calc.ongrade(D.examples.ongrade.nums))[0] === false);
ok('on-grade live: a 20-ft inlet brings bypass under 0.5 cfs', D.live.ongrade.verdict({}, D.calc.ongrade(Object.assign({}, D.examples.ongrade.nums, { L: 20 })))[0] === true);
ok('backwater live: absurd velocities are flagged', D.live.backwater.verdict({}, D.calc.backwater({ Q: 50000, An: 500, Ab: 300, Ab2: 3000 }))[0] === false);
ok('riprap live: beyond the table says so', D.live.riprap.verdict({}, D.calc.riprap({ Q: 300, D: 2, TW: 0.5 }))[0] === false);
ok('ditch live: permissible shears match the rules table', ['3.70', '2.10', '1.00', '0.60', '0.35'].every((x) => rule('ditches', 'Grass').includes(x)));
ok('new topics are present', ids.includes('basics') && ids.includes('milestones'));

for (const must of ['culverts', 'bridges', 'hecras-1d', 'hecras-2d', 'swmm', 'ord', 'storm-drain', 'inlets', 'rational', 'fema']) ok('drawing exists for ' + must, Fg.ids.includes(must));

// ---- the page is wired like the other chalk tools ----
const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
for (const need of ['class="ht-chalk"', '../ui/tokens.css', '../ui/tool.css', '../ui/chalk.css', '../ui/shell.js', '../ui/chalk.js', '../ui/sense.js', 'content.js', 'deep.js', 'figures.js', 'app.js', 'class="homebtn"']) {
  ok('index.html has ' + need, page.includes(need));
}
const appSrc = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
for (const need of ['function drawHome', 'function drawRecord', 'function liveBox', "'#record'", 'g-toc']) ok('app.js has ' + need, appSrc.includes(need));
ok('index.html has no inline style attributes', !/\sstyle="/.test(page));

// ---- phones: bottom bar, topic sheet, drawings you can slide ----
const cssSrc = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
for (const need of ['function drawDock', 'function menu', "class: 'g-pan'", 'function follow', 'g-zoom', 'function full', 'data-gview', "id: 'dfind'", 'navOpen']) ok('app.js has ' + need, appSrc.includes(need));
const phone = cssSrc.slice(cssSrc.indexOf('/* ---------- phones ---------- */'));
ok('style.css has a phone section', phone.length > 2000 && phone.includes('@media (max-width: 700px)'));
for (const need of ['.g-dock', 'html.g-menu .g-side', '.g-pan .g-board', 'env(safe-area-inset-bottom)', '.g-rules thead { display: none; }']) ok('phone css has ' + need, phone.includes(need));
ok('the bottom bar is hidden unless the phone rules turn it on', /\.g-swipe, \.g-zoom, \.g-dock \{ display: none; \}/.test(phone) && phone.indexOf('.g-dock { display: none; }') < phone.indexOf('@media (max-width: 700px)'));
ok('text boxes are 16px on phones so iOS does not zoom the page', /\.g-search input \{ font-size: 16px/.test(phone) && /\.g-notes textarea \{ font-size: 16px/.test(phone) && /\.g-lvrow select \{ font-size: 16px/.test(phone));
for (const need of ['html[data-gview="topic"] .g-path', '.g-nav-h.shut + .g-nav-l { display: none; }', '.g-phase.shut ul', '.card.g-fig.full', 'rotate(90deg)']) ok('phone css has ' + need, phone.includes(need));
ok('folding only happens inside phone rules', cssSrc.slice(0, cssSrc.indexOf('/* ---------- phones ---------- */')).indexOf('.shut') < 0 && phone.indexOf('.shut') > phone.indexOf('@media (max-width: 700px)'));
ok('index.html sets the phone viewport', page.includes('width=device-width') && page.includes('viewport-fit=cover'));


// ---- case studies: every number is recomputed with the independent formulas above ----
const K = require(path.join(__dirname, 'cases.js'));
ok('three case studies with unique ids', K.cases.length >= 3 && new Set(K.cases.map((c) => c.id)).size === K.cases.length);
const usedKeys = new Set();
for (const cs of K.cases) {
  ok('case ' + cs.id + ' has a title, blurb, facts and a sheet list', cs.title.length > 15 && cs.blurb.length > 40 && cs.facts.length >= 4 && cs.set.length >= 5);
  ok('case ' + cs.id + ' says it is made up and labels its assumed limits', cs.facts.some((f) => /made up/.test(f[1])) && cs.facts.some((f) => /^Assumed for this teaching project$/.test(f[0]) && /real job/.test(f[1])));
  ok('case ' + cs.id + ' walks at least five phases, starting with scope and ending with deliverables', G.phases.filter((p) => cs.stages.some((st) => st.phase === p.id)).length >= 5 && cs.stages[0].phase === 'start' && cs.stages[cs.stages.length - 1].phase === 'deliver');
  for (const st of cs.stages) {
    ok('case ' + cs.id + ' stage "' + st.title + '" is complete', G.phases.some((p) => p.id === st.phase) && st.text.length >= 1 && st.decide.length >= 1 && st.sheets.length >= 1 && st.topics.length >= 1 && st.topics.every((t) => ids.includes(t)));
    for (const sh of st.sheets) ok('case ' + cs.id + ' sheet "' + sh + '" is in the final set or is a report', /report|started/i.test(sh) || cs.set.some((r) => r[0] === sh));
  }
  const res = K.run(cs);
  ok('case ' + cs.id + ' has at least 3 calculations', res.length >= 3 && new Set(res.map((r) => r.id)).size === res.length);
  for (const r of res) {
    usedKeys.add(r.key);
    ok('case ' + cs.id + ' calc ' + r.id + ' uses a known method with a live calculator', typeof calc[r.key] === 'function' && !!D.live[r.key] && !!D.examples[r.key]);
    const mine = calc[r.key](r.n);
    for (const k of Object.keys(mine)) ok('case ' + cs.id + ' calc ' + r.id + ': ' + k + ' matches the independent formula', typeof r.r[k] === 'number' && isFinite(r.r[k]) && near(r.r[k], mine[k], 1e-6));
    ok('case ' + cs.id + ' calc ' + r.id + ': the conclusion in the text holds for the numbers', r.ok === true);
    ok('case ' + cs.id + ' calc ' + r.id + ': the note is a sentence with real numbers', r.note.length > 20 && !/NaN|undefined|Infinity/.test(r.note) && /\d/.test(r.note));
    for (const i of D.live[r.key].inputs) ok('case ' + cs.id + ' calc ' + r.id + ' gives input ' + i[0], typeof r.n[i[0]] === 'number' && isFinite(r.n[i[0]]));
  }
}
ok('together the case studies use every worked method', Object.keys(D.examples).every((k) => usedKeys.has(k)));
{
  const u = K.run(K.cases[0]).reduce((a, r) => (a[r.id] = r, a), {});
  ok('case 1: bypass is carried to the low point', near(u.low.n.Q, u.grade.r.Qb + u.q2.r.Q, 1e-9));
  ok('case 1: the trunk carries all four areas', near(u.pipe.n.Q, 4 * u.q2.r.Q, 1e-9) && near(u.rock.n.Q, u.pipe.n.Q, 1e-9));
  ok('case 1: riprap tailwater is inside the range the equation allows', u.rock.n.TW >= 0.4 * u.rock.n.D && u.rock.n.TW <= u.rock.n.D);
  const c2 = K.run(K.cases[1]).reduce((a, r) => (a[r.id] = r, a), {});
  ok('case 2: the Rational flows use the computed time of concentration', near(c2.q10.n.tc, c2.tc.r.tc, 1e-9) && near(c2.q100.n.tc, c2.tc.r.tc, 1e-9) && near(c2.box5.n.Q, c2.q100.r.Q, 1e-9));
}

// ---- cheat sheets: every row keeps its source ----
for (const p of G.phases) {
  const rows = L.cheatRows(p.id, false), all = L.cheatRows(p.id, true);
  ok('cheat sheet ' + p.id + ' has rows', rows.length >= 5 && all.length >= rows.length);
  ok('cheat sheet ' + p.id + ' shows only rows with a number unless all are asked for', rows.every((r) => /\d/.test(r.rule)));
  for (const r of all) ok('cheat row "' + r.what + '" has a source', ['HDM', 'PDP', 'TxDOT', 'Federal', 'State', 'Practice'].includes(r.src) && (r.src === 'Practice' ? r.ref === null : !!G.refs[r.ref]) && r.topic.phase === p.id);
}
ok('cheat sheets cover every rule in the guide', G.phases.reduce((a, p) => a + L.cheatRows(p.id, true).length, 0) === G.topics.reduce((a, t) => a + (t.criteria || []).length, 0));

// ---- plan review helper ----
const rv = L.reviewList();
ok('review helper has one check per library comment', rv.length === lib.length && rv.reduce((a, g) => a + g.items.length, 0) === nc);
ok('review helper keys are unique', new Set(rv.flatMap((g) => g.items.map((i) => i.key))).size === nc);
ok('review helper checks are the fixes', rv.every((g, gi) => ids.includes(g.topic) && g.items.every((it, i) => it.check === lib[gi].items[i][1] && it.avoids === lib[gi].items[i][0])));
ok('review progress counts checks and leaves out skipped groups', L.reviewProgress({}, {}).total === nc && L.reviewProgress({ 'rv:0:0': 1 }, {}).done === 1 && L.reviewProgress({ 'rv:0:0': 1 }, { 0: 1 }).done === 0 && L.reviewProgress({}, { 0: 1 }).total === nc - lib[0].items.length);

// ---- wiring for the new pages and the pop-up windows ----
ok('index.html loads cases.js before app.js', page.indexOf('cases.js') > 0 && page.indexOf('cases.js') < page.indexOf('app.js'));
for (const need of ['function drawCases', 'function drawCheat', 'function drawReview', 'function pop(', "'#case'", "'#cheat'", "'#review'", "id: 'openchk'", "id: 'openref'", 'g-popsrc', 'beforeprint']) ok('app.js has ' + need, appSrc.includes(need));
for (const need of ['#out > .g-popsrc { display: none; }', '@media print { #out > .g-popsrc { display: block; }', '.g-popbox', 'html.g-poon #out > *:not(.g-po)']) ok('style.css has ' + need, cssSrc.includes(need));


// ---- before-you-model checklists and software warnings: same sourcing rule as the topics ----
const M = require(path.join(__dirname, 'models.js'));
ok('three programs: HEC-RAS, HY-8, SWMM', M.programs.map((p) => p.id).join() === 'hecras,hy8,swmm');
const tagOk = (src, ref) => ['HDM', 'PDP', 'TxDOT', 'Federal', 'State', 'Practice'].includes(src) && (src === 'Practice' ? ref === null : !!G.refs[ref]);
for (const pg of M.programs) {
  ok('program ' + pg.id + ' has a name, blurb and topics', pg.name.length > 2 && pg.blurb.length > 15 && pg.topics.length >= 2 && pg.topics.every((t) => ids.includes(t)));
  ok('program ' + pg.id + ' has enough rows', pg.gather.length >= 5 && pg.settings.length >= 4 && pg.warnings.length >= 6);
  for (const r of pg.gather.concat(pg.settings)) ok(pg.id + ' check "' + r[0].slice(0, 40) + '" has a reason and a source', r.length === 4 && r[0].length > 12 && r[1].length > 30 && tagOk(r[2], r[3]));
  for (const w of pg.warnings) ok(pg.id + ' warning "' + w[0].slice(0, 40) + '" has a meaning, a fix and a source', w.length === 5 && w[0].length > 12 && w[1].length > 30 && w[2].length > 30 && tagOk(w[3], w[4]));
  ok('program ' + pg.id + ' has at least two sourced rows', pg.gather.concat(pg.settings).filter((r) => r[2] !== 'Practice').length + pg.warnings.filter((w) => w[3] !== 'Practice').length >= 2);
}
{
  // numbers quoted from sources must stay as read
  const all = JSON.stringify(M.programs);
  ok('Courant limits as read from the HEC-RAS 2D manual', /C of 1\.0 or less \(3\.0 at most\)\. Diffusion wave: 2\.0 or less \(5\.0 at most\)/.test(all));
  ok('base flow guidance as read from the HEC-RAS manual', /about 1% of the peak and raise it as needed up to 10%/.test(all));
  ok('HY-8 rows reuse the culvert rules word for word', rule('culverts', 'Outlet velocity').length > 10 && all.includes(rule('culverts', 'Outlet velocity')) && all.includes(rule('culverts', 'ORD is not')));
  ok('no SWMM message number is quoted as if read from EPA', !/WARNING \d\d|ERROR \d\d\d/.test(all));
}

// ---- lessons ----
let lessons = 0;
for (const t of G.topics) {
  const ls = L.lessonFor(t);
  ok('lesson exists for ' + t.id, !!ls && ls.parts.length >= 1);
  if (!ls) continue;
  lessons++;
  ok('lesson ' + t.id + ' opens with a title and then plays every step of every drawing', ls.segs[0].kind === 'title' && ls.segs.length === 1 + ls.parts.reduce((a, p) => a + p.steps, 0));
  ok('lesson ' + t.id + ' uses only drawings that exist, none twice', ls.parts.every((p) => Fg.all.includes(p.id)) && new Set(ls.parts.map((p) => p.id)).size === ls.parts.length);
  ok('lesson ' + t.id + ' captions are the walk-through text, in order', ls.segs.slice(1).every((g) => Fg.svg(ls.parts[g.part].id).story[g.step][1] === g.text));
  ok('lesson ' + t.id + ' gives each caption time to be read', ls.segs.every((g) => g.ms >= 2600 && g.ms >= 55 * g.text.length) && ls.minutes >= 1);
}
ok('every topic has a lesson', lessons === G.topics.length);
ok('index.html loads models.js before app.js', page.indexOf('models.js') > 0 && page.indexOf('models.js') < page.indexOf('app.js'));
for (const need of ['function drawModels', 'function drawLessons', "'#lesson/'", "'#models/'", 'SpeechSynthesisUtterance', 'synth.cancel', 'lessonStop']) ok('app.js has ' + need, appSrc.includes(need));
ok('narration is off until the reader turns it on', /state\.voice = raw\.voice === true/.test(appSrc) && /voice: false/.test(appSrc));

// ---- essence of hydraulics ----
const E = require(path.join(__dirname, 'essence.js'));
{
  const mine = {
    rain: (p) => ({ Q: p.C * p.i * p.A }),
    ditch: (p) => { const r = calc.ditches({ Q: p.Q, b: p.b, z: p.z, S: p.S, n: p.n }); return { d: r.d, V: r.V, tau: r.tau }; },
    gutter: (p) => { const a = calc.inlets({ Q: p.Q, n: p.n, Sx: p.Sx, S: p.S }), LT = calc.ongrade({ Q: p.Q, L: p.L, S: p.S, Sx: p.Sx, n: p.n }).LT, Ef = 1 - Math.pow(1 - Math.min(1, p.L / LT), 1.8); return { T: a.T, d: a.d, Qi: Ef * p.Q, Qb: p.Q - Ef * p.Q }; },
    pipe: (p) => { const hf = calc['storm-drain']({ Q: p.Q, D: p.D, n: p.n, S: 0.001, L: p.L }).hf; return { hf: hf, least: Math.min(6.3 - p.TW - hf, 6.6 - p.TW - 2 * hf, 6.9 - p.TW - 3 * hf) }; },
    culvert: (p) => { const h = Math.pow(p.Q / (0.5 * p.D * p.D), 2) / 64.4; return { HW: p.D / 2 + h, V: p.Q / (p.D * p.D) }; },
    pond: (p) => ({ Vs: 0.5 * p.ti * (p.Qi - p.Qo) })
  };
  const bad = /NaN|undefined|Infinity|\[object/;
  const colors = E.legend.map((l) => l[0]);
  ok('essence has six chapters in order', E.chapters.length === 6 && E.chapters.every((c, i) => c.n === i + 1));
  ok('essence legend gives one meaning to each of five colors', colors.length === 5 && new Set(colors).size === 5);
  for (const ch of E.chapters) {
    const id = 'essence ' + ch.id;
    ok(id + ' links to a real topic', ids.includes(ch.topic) && E.forTopic(ch.topic) === ch);
    ok(id + ' has 9 to 13 beats, each with a sentence', ch.beats.length >= 9 && ch.beats.length <= 13 && ch.beats.every((b) => typeof b.say === 'string' && b.say.length > 30 && /[.?]$/.test(b.say)));
    ok(id + ' starts from an empty board', ch.render(E.stateAt(ch, -1)).replace(/\s/g, '') === '');
    ok(id + ' has at least one "what if" and exactly one drag-to-explore beat', ch.beats.filter((b) => b.ask).length >= 1 && ch.beats.filter((b) => b.explore).length === 1);
    ok(id + ' asks no quiz question (a "what if" is answered at once)', ch.beats.every((b) => !b.ask || (/^What if/.test(b.ask) && b.say.length > 40)));
    ok(id + ' shows its equation only after the picture is built', ch.beats.findIndex((b) => b.to.e > 0) >= 3);
    ok(id + ' ends by saying what the simple picture leaves to the real method', ch.beats[ch.beats.length - 1].say.length > 80);
    ok(id + ' only moves numbers it declared', ch.beats.every((b) => Object.keys(b.to).every((k) => k in ch.init)));
    let prev = null;
    ch.beats.forEach((b, i) => {
      const p = E.stateAt(ch, i), f = ch.facts(p), m = mine[ch.id](p);
      for (const k of Object.keys(m)) ok(id + ' beat ' + (i + 1) + ': ' + k + ' matches the independent formula', near(f[k], m[k], 1e-6));
      for (const fr of [0.25, 0.5, 1]) {
        const q = E.mix(E.stateAt(ch, i - 1), p, E.ease(fr)); q._t = 1.3; q._h = fr === 1 ? b.explore : null;
        const svg = ch.render(q);
        ok(id + ' beat ' + (i + 1) + ' draws cleanly at ' + fr, typeof svg === 'string' && !bad.test(svg) && (svg.match(/<text/g) || []).length === (svg.match(/<\/text>/g) || []).length);
        ok(id + ' beat ' + (i + 1) + ' read-outs are clean at ' + fr, ch.read(q).every((r) => r.length === 3 && !bad.test(r[1]) && colors.concat('k').includes(r[2])));
      }
      if (b.explore) {
        const H = ch.handles[b.explore], q = E.stateAt(ch, i);
        ok(id + ' explore handle exists and is drawn', !!H && /class="y eh"/.test(ch.render(Object.assign({ _h: b.explore, _t: 0 }, q))));
        for (const xy of [[-500, -500], [2000, 2000], [450, 250]]) {
          const r = Object.assign({}, q); H.set(r, xy[0], xy[1]);
          const at = H.at(r), svg = ch.render(Object.assign({ _t: 0, _h: b.explore }, r));
          ok(id + ' dragging to ' + xy.join(',') + ' stays on the board with clean numbers', at[0] >= 0 && at[0] <= E.W && at[1] >= 0 && at[1] <= E.H && !bad.test(svg) && !bad.test(JSON.stringify(ch.read(r))));
        }
      }
      (ch.claims || []).filter((c) => c[0] === i).forEach((c) => ok(id + ' beat ' + (i + 1) + ': what the narration says is true of the numbers', c[1](p, f, prev) === true));
      prev = f;
    });
    ok(id + ' backs its "what if" answers with a checked claim', (ch.claims || []).length >= 2);
  }
  ok('index.html loads essence.js after deep.js and before app.js', page.indexOf('essence.js') > page.indexOf('deep.js') && page.indexOf('essence.js') < page.indexOf('app.js'));
  for (const need of ['function drawEssence', "'#essence/'", "id === 'essence'", 'prefers-reduced-motion', 'setPointerCapture', 'ArrowUp']) ok('app.js has ' + need, appSrc.includes(need));
  ok('essence drawing lets the page scroll except while a handle is offered', /\.g-ess \{ touch-action: pan-y/.test(cssSrc) && /\.g-ess\.grab \{ touch-action: none/.test(cssSrc));
}

// ---- glossary and "why this rule exists" ----
{
  const Z = require(path.join(__dirname, 'glossary.js')), W = require(path.join(__dirname, 'why.js'));
  ok('glossary has at least 24 terms with unique ids and names', Z.terms.length >= 24 && new Set(Z.terms.map((x) => x.id)).size === Z.terms.length && new Set(Z.terms.map((x) => x.term)).size === Z.terms.length);
  for (const x of Z.terms) {
    ok('glossary ' + x.id + ' is one or two plain sentences', x.say.length >= 40 && x.say.length <= 240 && /\.$/.test(x.say));
    ok('glossary ' + x.id + ' links to a real topic', ids.includes(x.topic));
    const frames = [0, 0.7, 1.3, 2.9, 4.4, 61.2].map((t) => x.draw(Z.swing(t), t));
    ok('glossary ' + x.id + ' draws cleanly through its loop', frames.every((f) => f.length > 60 && !/NaN|undefined|Infinity/.test(f)));
    ok('glossary ' + x.id + ' actually moves', new Set(frames).size >= 3);
    ok('glossary ' + x.id + ' states no criterion', !/\b(must not exceed|shall|required by|TxDOT requires)\b/i.test(x.say));
  }
  let notes = 0;
  for (const tid of Object.keys(W.why)) {
    const tp = L.topicById(tid);
    ok('why notes: topic ' + tid + ' exists', !!tp);
    for (const what of Object.keys(W.why[tid])) {
      const c = tp && (tp.criteria || []).find((r) => r[0] === what), note = W.why[tid][what];
      notes++;
      ok('why ' + tid + ' / ' + what + ' belongs to a real rule', !!c);
      ok('why ' + tid + ' / ' + what + ' is a short plain explanation', note.length >= 50 && note.length <= 330 && /\.$/.test(note));
      const nums = (note.replace(/\b[12]D\b/g, '').match(/\d[\d.,]*\d|\d/g) || []);
      ok('why ' + tid + ' / ' + what + ' adds no number of its own', !!c && nums.every((n) => (c[0] + ' ' + c[1]).includes(n)));
      ok('why ' + tid + ' / ' + what + ' does not claim to quote a manual', !/\b(HDM|the manual says|TxDOT requires|per TxDOT)\b/.test(note));
    }
  }
  ok('why notes cover most rules (' + notes + ')', notes === W.count && notes >= 150);
  ok('every topic with design rules has at least one why note', G.topics.filter((t) => (t.criteria || []).length >= 5).every((t) => W.why[t.id] && Object.keys(W.why[t.id]).length >= 2));
  ok('index.html loads why.js and glossary.js before app.js', page.indexOf('why.js') > 0 && page.indexOf('glossary.js') > page.indexOf('essence.js') && page.indexOf('glossary.js') < page.indexOf('app.js'));
  for (const need of ['function drawGlossary', "id === 'terms'", 'g-whybtn', 'not manual text']) ok('app.js has ' + need, appSrc.includes(need));
}

// ---- narration: voice choice, pauses, recorded files ----
{
  const v = (name, lang) => ({ name, lang });
  ok('narration prefers a natural or enhanced voice over the default', L.pickVoice([v('Fred', 'en-US'), v('Samantha (Enhanced)', 'en-US'), v('Albert', 'en-US')]).name === 'Samantha (Enhanced)' && L.pickVoice([v('Microsoft David', 'en-US'), v('Microsoft Aria Online (Natural)', 'en-US')]).name === 'Microsoft Aria Online (Natural)');
  ok('narration prefers US English, then any English, and copes with none', L.pickVoice([v('Daniel', 'en-GB'), v('Alex', 'en-US')]).name === 'Alex' && L.pickVoice([v('Thomas', 'fr-FR'), v('Daniel', 'en-GB')]).name === 'Daniel' && L.pickVoice([v('Thomas', 'fr-FR')]) === null && L.pickVoice([]) === null);
  ok('narration is spoken one sentence at a time', L.sentences('It is 0.35 here. Why? Because C fell.').length === 3 && L.sentences('No full stop').length === 1);
  ok('browser voice is slowed and softened', /u\.rate = 0\.9 \* speed/.test(appSrc) && /u\.pitch = 0\.94/.test(appSrc));
  ok('a missing recording falls back to the voice', /a\.onerror = function \(\) \{ missing\[url\] = 1;[^}]*talk\(parts, speed, done\)/.test(appSrc));
  const N = require(path.join(__dirname, '..', 'scripts', 'narration-script.js')), built = N.build(), rows = N.rows();
  ok('one recording per beat, named chapter-NN.mp3', rows.length === E.chapters.reduce((a, c) => a + c.beats.length, 0) && rows.every((r) => /^[a-z]+-\d\d\.mp3$/.test(r.file)) && new Set(rows.map((r) => r.file)).size === rows.length);
  ok('app.js asks for the same file names', /'audio\/essence\/' \+ ch\.id \+ '-' \+ \(i < 9 \? '0' : ''\) \+ \(i \+ 1\) \+ '\.mp3'/.test(appSrc));
  for (const name of Object.keys(built)) ok('guide/audio/' + name + ' matches the narration in essence.js (run node scripts/narration-script.js)', fs.readFileSync(path.join(__dirname, 'audio', name), 'utf8') === built[name]);
  const clips = fs.readdirSync(path.join(__dirname, 'audio', 'essence')).filter((f) => /\.mp3$/i.test(f));
  ok('every recording in guide/audio/essence is one the script asks for', clips.every((f) => rows.some((r) => r.file === f)));
  ok('recordings are real MP3 files of a sensible size', clips.every((f) => { const b = fs.readFileSync(path.join(__dirname, 'audio', 'essence', f)); return b.length > 20000 && b.length < 1500000 && (b.slice(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)); }));
  ok('what-if recordings carry the question, a pause, then the answer', rows.filter((r) => /\[pause 2 seconds\]/.test(r.text)).length === E.chapters.reduce((a, c) => a + c.beats.filter((b) => b.ask).length, 0));
}

console.log(fail ? fail + ' FAILED, ' + pass + ' passed' : 'guide ok (' + pass + ' checks)');
process.exit(fail ? 1 : 0);
