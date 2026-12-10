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

console.log(fail ? fail + ' FAILED, ' + pass + ' passed' : 'guide ok (' + pass + ' checks)');
process.exit(fail ? 1 : 0);
