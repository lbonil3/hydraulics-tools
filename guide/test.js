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
    ok(t.id + ' rule has a known source tag: ' + c[0], ['HDM', 'PDP', 'TxDOT', 'Federal', 'Practice'].includes(c[2]));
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
for (const id of Fg.ids) {
  ok('drawing ' + id + ' belongs to a topic', ids.includes(id));
  const f = Fg.svg(id);
  ok('drawing ' + id + ' has a caption and a size', f.caption.length > 30 && f.width === 900 && f.height >= 200 && f.height <= 360);
  ok('drawing ' + id + ' has no broken numbers', !/NaN|undefined|Infinity/.test(f.body));
  ok('drawing ' + id + ' is animated in order', (f.body.match(/data-t="\d+"/g) || []).length >= 8);
  ok('drawing ' + id + ' carries no script or link', !/<script|href=|on\w+=/i.test(f.body));
}
ok('topics without a drawing return nothing', Fg.svg('glossary') === null);
for (const must of ['culverts', 'bridges', 'hecras-1d', 'hecras-2d', 'swmm', 'ord', 'storm-drain', 'inlets', 'rational', 'fema']) ok('drawing exists for ' + must, Fg.ids.includes(must));

// ---- the page is wired like the other chalk tools ----
const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
for (const need of ['class="ht-chalk"', '../ui/tokens.css', '../ui/tool.css', '../ui/chalk.css', '../ui/shell.js', '../ui/chalk.js', '../ui/sense.js', 'content.js', 'figures.js', 'app.js', 'class="homebtn"']) {
  ok('index.html has ' + need, page.includes(need));
}
ok('index.html has no inline style attributes', !/\sstyle="/.test(page));

console.log(fail ? fail + ' FAILED, ' + pass + ' passed' : 'guide ok (' + pass + ' checks)');
process.exit(fail ? 1 : 0);
