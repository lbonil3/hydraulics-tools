// Checks for Essence of Hydraulics (essence/). Run: node essence/test.js
// Every chapter: its shape (beats, one explore, "what if" answered at once), clean drawings at every beat,
// read-outs, drag handles that stay on the board, what the narration says is true of the numbers, and the
// numbers themselves against an independent copy of each formula. Then the player logic and the narration files.
const fs = require('fs');
const path = require('path');
const E = require(path.join(__dirname, 'essence.js'));
for (const f of ['ch-basics.js', 'ch-hydro.js', 'ch-road.js', 'ch-cross.js', 'ch-flood.js']) require(path.join(__dirname, f));
const CAT = require(path.join(__dirname, 'catalog.js'));
const G = require(path.join(__dirname, '..', 'guide', 'content.js'));
const calc = require(path.join(__dirname, '..', 'guide', 'deep.js')).calc;
const L = require(path.join(__dirname, 'app.js'));
const appSrc = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
const cssSrc = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');

let pass = 0, fail = 0;
function ok(name, cond) { if (cond) pass++; else { fail++; console.log('FAIL', name); } }
function near(a, b, tol) { return Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)); }
const g = 32.2;
function bisect(f, lo, hi) { for (let k = 0; k < 100; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2; }
function manning(n, A, P, S) { return 1.486 / n * A * Math.pow(A / P, 2 / 3) * Math.sqrt(S); }

// ---- independent copies of each chapter's formulas ----
// (Chapters that call GuideDeep.calc are checked against the same calc here; guide/test.js checks calc itself
// against its own independent copies.)
const mine = {
  odds: (p) => ({ P: 1 - Math.pow(1 - p.p, p.n), miss: Math.pow(1 - p.p, p.n) }),
  ditch: (p) => {
    const d = bisect((y) => manning(p.n, (p.b + p.z * y) * y, p.b + 2 * y * Math.sqrt(1 + p.z * p.z), p.S) - p.Q, 0.01, 30);
    return { d: d, V: p.Q / ((p.b + p.z * d) * d), tau: 62.4 * d * p.S };
  },
  energy: (p) => {
    const V1 = p.Q / (p.b1 * p.y1), Es = p.y1 + V1 * V1 / (2 * g), q = p.Q / p.b2, yc = Math.cbrt(q * q / g);
    const y2 = bisect((y) => y + q * q / (2 * g * y * y) - Es, yc, p.y1 + 5);
    return { V1: V1, y2: y2, dip: p.y1 - y2 };
  },
  critical: (p) => ({ V: p.q / p.y, Es: p.y + Math.pow(p.q / p.y, 2) / (2 * g), yc: Math.cbrt(p.q * p.q / g), Fr: (p.q / p.y) / Math.sqrt(g * p.y) }),
  rain: (p) => ({ Q: p.C * p.i * p.A }),
  idf: (p) => { const i = p.k * p.b / Math.pow(p.t + p.d, p.ee); return { i: i, P: i * p.t / 60 }; },
  tc: (p) => { const r = calc.tc({ Lo: p.Lo, N: p.N, So: p.So, Lc: p.Lc, Sc: p.Sc }); return { tc: r.tov + r.tch }; },
  cn: (p) => { const S = 1000 / p.CN - 10; return { S: S, Ia: 0.2 * S, Q: p.P > 0.2 * S ? Math.pow(p.P - 0.2 * S, 2) / (p.P + 0.8 * S) : 0 }; },
  unit: (p) => {
    const u = (t) => (t <= 0 ? 0 : t <= 1 ? 484 * t : t < 2.67 ? 484 * (2.67 - t) / 1.67 : 0);
    let best = 0; for (let k = 0; k <= 400; k++) { const t = k / 100; best = Math.max(best, p.r1 * u(t) + p.r2 * u(t - 0.5) + p.r3 * u(t - 1)); }
    return { Qp: best, total: p.r1 + p.r2 + p.r3 };
  },
  clark: (p) => ({ Qp: calc.clark({ A: p.A, Tc: p.Tc, R: p.R, dt: 0.25 }).Qp }),
  regress: (p) => ({ Q: p.a * Math.pow(p.A, p.b) }),
  gutter: (p) => { const a = calc.inlets({ Q: p.Q, n: p.n, Sx: p.Sx, S: p.S }), LT = calc.ongrade({ Q: p.Q, L: p.L, S: p.S, Sx: p.Sx, n: p.n }).LT, Ef = 1 - Math.pow(1 - Math.min(1, p.L / LT), 1.8); return { T: a.T, d: a.d, Qi: Ef * p.Q, Qb: p.Q - Ef * p.Q }; },
  sag: (p) => { const r = calc.sag({ Q: p.Q, L: p.L, L2: p.L, Sx: p.Sx }); return { d: r.d, T: r.d / p.Sx }; },
  pipe: (p) => { const hf = calc['storm-drain']({ Q: p.Q, D: p.D, n: p.n, S: 0.001, L: p.L }).hf; return { hf: hf, least: Math.min(6.3 - p.TW - hf, 6.6 - p.TW - 2 * hf, 6.9 - p.TW - 3 * hf) }; },
  riprap: (p) => { const tw = Math.min(p.D, Math.max(0.4 * p.D, p.TW)); return { D50: 12 * 0.2 * p.D * Math.pow(p.Q / (Math.sqrt(g) * Math.pow(p.D, 2.5)), 4 / 3) * p.D / tw, V: p.Q / (Math.PI * p.D * p.D / 4) }; },
  pond: (p) => ({ Vs: 0.5 * p.ti * (p.Qi - p.Qo) }),
  route: (p) => {
    let S = 0, pk = 0, hmax = 0;
    for (let s = 0; s <= 14400; s += 5) {
      const m = s / 60, I = m <= 30 ? 100 * m / 30 : m <= 90 ? 100 * (90 - m) / 60 : 0, h = S / 30000, O = 0.6 * p.a * Math.sqrt(2 * g * h);
      pk = Math.max(pk, O); hmax = Math.max(hmax, h); S = Math.max(0, S + (I - O) * 5);
    }
    return { Op: pk, hmax: hmax };
  },
  pump: (p) => ({ T: (p.V / p.Qi + p.V / (p.Qp - p.Qi)) / 60, Vmin: p.Tc * 60 * p.Qp / 4 }),
  culvert: (p) => { const h = Math.pow(p.Q / (0.5 * p.D * p.D), 2) / (2 * g); return { HW: p.D / 2 + h, V: p.Q / (p.D * p.D) }; },
  outlet: (p) => {
    const A = p.D * p.D, V = p.Q / A, hv = V * V / (2 * g), kf = 29 * p.n * p.n * 100 / Math.pow(p.D / 4, 4 / 3), dc = Math.cbrt(Math.pow(p.Q / p.D, 2) / g);
    return { HWo: Math.max(p.TW, (dc + p.D) / 2) + (1.5 + kf) * hv - 1, HWi: p.D / 2 + Math.pow(p.Q / (0.5 * A), 2) / (2 * g) };
  },
  bridge: (p) => { const hv = (A) => Math.pow(p.Q / A, 2) / (2 * g); return { Vn: p.Q / p.An, Vb: p.Q / p.Ab, dh: Math.max(0, hv(p.Ab) - hv(p.An)) }; },
  scour: (p) => { const q = p.Q / p.W, y2 = Math.max(p.y0, q / p.Vc); return { q: q, V0: q / p.y0, y2: y2, ys: y2 - p.y0 }; },
  step: (p) => ({ yn: bisect((y) => manning(p.n, 50 * y, 50 + 2 * y, 0.002) - 1000, 0.5, 30) }),
  split: (p) => { const s = p.Q / (p.K1 + p.K2); return { dh: s * s * p.L, Q1: p.K1 * s, Q2: p.K2 * s }; },
  floodway: (p, f) => {
    // the flood found at the chapter's depth must be the base flood: channel plus both overbanks by Manning
    const d = f.y - 8, ob = d > 0 && p.Wf > 0 ? manning(0.08, p.Wf * d, p.Wf + d, 0.001) : 0;
    return { Q: manning(0.035, 60 * f.y, 76, 0.001) + 2 * ob };
  },
  settle: (p) => ({ u: p.Q / (p.W * p.d), vo: p.Q / (p.L * p.W) })
};
const tol = { floodway: 1e-4 };

// ---- catalog and chapters ----
const ids = G.topics.map((t) => t.id);
const bad = /NaN|undefined|Infinity|\[object/;
const colors = E.legend.map((l) => l[0]);
ok('catalog ids are unique letters only (they name the MP3 files)', new Set(CAT.chapters.map((c) => c.id)).size === CAT.chapters.length && CAT.chapters.every((c) => /^[a-z]+$/.test(c.id)));
ok('every catalog chapter is written, and every written chapter is in the catalog', E.chapters.length === CAT.chapters.length && CAT.chapters.every((c, i) => E.chapters[i].id === c.id));
ok('chapters are numbered in catalog order', E.chapters.every((c, i) => c.n === i + 1));
ok('at least 26 chapters in 5 courses', E.chapters.length >= 26 && CAT.courses.length === 5);
for (const co of CAT.courses) ok('course ' + co.id + ' has chapters', E.chapters.filter((c) => c.course === co.id).length >= 2);
ok('legend gives one meaning to each of five colors', colors.length === 5 && new Set(colors).size === 5);
ok('chapter titles are unique', new Set(E.chapters.map((c) => c.title)).size === E.chapters.length);
// every hydraulics topic of the guide has a chapter; process topics (plans, permits, reports) do not need one
const covered = new Set(E.chapters.map((c) => c.topic));
for (const t of ['criteria', 'basics', 'rational', 'rainfall', 'hydrograph', 'regression', 'ditches', 'inlets', 'storm-drain', 'outfalls', 'detention', 'swmm', 'pump', 'culverts', 'bridges', 'hecras-1d', 'hecras-2d', 'fema', 'swp3']) ok('guide topic ' + t + ' has a chapter', covered.has(t));

for (const ch of E.chapters) {
  const id = 'essence ' + ch.id;
  ok(id + ' links to a real guide topic', ids.includes(ch.topic) && E.forTopic(ch.topic).includes(ch));
  ok(id + ' has a course, title and blurb', !!E.courses.find((c) => c.id === ch.course) && ch.title.length > 5 && ch.blurb.length > 30);
  ok(id + ' has 9 to 13 beats, each with a sentence', ch.beats.length >= 9 && ch.beats.length <= 13 && ch.beats.every((b) => typeof b.say === 'string' && b.say.length > 30 && /[.?]$/.test(b.say)));
  ok(id + ' starts from an empty board', ch.render(E.stateAt(ch, -1)).replace(/\s/g, '') === '');
  ok(id + ' has at least one "what if" and exactly one drag-to-explore beat', ch.beats.filter((b) => b.ask).length >= 1 && ch.beats.filter((b) => b.explore).length === 1);
  ok(id + ' asks no quiz question (a "what if" is answered at once)', ch.beats.every((b) => !b.ask || (/^What if/.test(b.ask) && /\?$/.test(b.ask) && b.say.length > 40)));
  ok(id + ' shows its equation only after the picture is built', ch.beats.findIndex((b) => b.to.e > 0) >= 3);
  ok(id + ' ends by saying what the simple picture leaves to the real method', ch.beats[ch.beats.length - 1].say.length > 80);
  ok(id + ' only moves numbers it declared', ch.beats.every((b) => Object.keys(b.to).every((k) => k in ch.init)));
  ok(id + ' says no number that is a TxDOT criterion', ch.beats.every((b) => !/\bTxDOT (requires|says|limits)\b/.test(b.say)));
  const m0 = mine[ch.id];
  ok(id + ' has an independent formula in this test', typeof m0 === 'function');
  let prev = null;
  ch.beats.forEach((b, i) => {
    const p = E.stateAt(ch, i), f = ch.facts(p), m = m0 ? m0(p, f) : {};
    for (const k of Object.keys(m)) ok(id + ' beat ' + (i + 1) + ': ' + k + ' matches the independent formula', near(f[k], m[k], tol[ch.id] || 1e-6));
    for (const fr of [0.25, 0.5, 1]) {
      const q = E.mix(E.stateAt(ch, i - 1), p, E.ease(fr)); q._t = 1.3; q._h = fr === 1 ? b.explore : null;
      const svg = ch.render(q);
      ok(id + ' beat ' + (i + 1) + ' draws cleanly at ' + fr, typeof svg === 'string' && !bad.test(svg) && (svg.match(/<text/g) || []).length === (svg.match(/<\/text>/g) || []).length);
      ok(id + ' beat ' + (i + 1) + ' read-outs are clean at ' + fr, ch.read(q).every((r) => r.length === 3 && !bad.test(r[1]) && colors.concat('k', 'm').includes(r[2])));
    }
    if (b.explore) {
      const H = ch.handles[b.explore], q = E.stateAt(ch, i);
      ok(id + ' explore handle exists and is drawn', !!H && /class="y eh"/.test(ch.render(Object.assign({ _h: b.explore, _t: 0 }, q))));
      for (const xy of [[-500, -500], [2000, 2000], [450, 250], [0, 500], [900, 0]]) {
        const r = Object.assign({}, q); H.set(r, xy[0], xy[1]);
        const at = H.at(r), svg = ch.render(Object.assign({ _t: 0, _h: b.explore }, r));
        ok(id + ' dragging to ' + xy.join(',') + ' stays on the board with clean numbers', at[0] >= 0 && at[0] <= E.W && at[1] >= 0 && at[1] <= E.H && !bad.test(svg) && !bad.test(JSON.stringify(ch.read(r))));
      }
    }
    (ch.claims || []).filter((c) => c[0] === i).forEach((c) => ok(id + ' beat ' + (i + 1) + ': what the narration says is true of the numbers', c[1](p, f, prev) === true));
    prev = f;
  });
  ok(id + ' backs its narration with at least two checked claims', (ch.claims || []).length >= 2);
}

// ---- the page and the player ----
const order = ['../guide/deep.js', 'catalog.js', 'essence.js', 'ch-basics.js', 'ch-hydro.js', 'ch-road.js', 'ch-cross.js', 'ch-flood.js', 'app.js'].map((s) => page.indexOf('src="' + s + '"'));
ok('index.html loads the formulas, catalog, engine, chapters and player in that order', order.every((x, i) => x > 0 && (i === 0 || x > order[i - 1])));
ok('index.html loads the suite look and the home button', /\.\.\/ui\/sense\.js/.test(page) && /\.\.\/home-btn\.css/.test(page) && /\.\.\/ui\/shell\.js/.test(page));
ok('playback starts at 1.5x and the speed button steps through 1x to 2x', L.DEFAULT_SPEED === 1.5 && L.SPEEDS.join() === '1,1.25,1.5,1.75,2' && L.nextSpeed(1.5) === 1.75 && L.nextSpeed(2) === 1 && L.nextSpeed(99) === 1);
ok('clip names are chapter-NN.mp3', L.clipName('rain', 0) === 'rain-01.mp3' && L.clipName('rain', 9) === 'rain-10.mp3');
const v = (name, lang) => ({ name, lang });
ok('browser voice prefers a natural or enhanced US voice', L.pickVoice([v('Fred', 'en-US'), v('Samantha (Enhanced)', 'en-US')]).name === 'Samantha (Enhanced)' && L.pickVoice([v('Daniel', 'en-GB'), v('Alex', 'en-US')]).name === 'Alex' && L.pickVoice([v('Thomas', 'fr-FR')]) === null);
ok('browser voice speaks one sentence at a time', L.sentences('It is 0.35 here. Why? Because C fell.').length === 3);
for (const need of ["'audio/' + clipName(ch.id, i)", 'playbackRate', 'requestFullscreen', 'setPointerCapture', 'prefers-reduced-motion', "'../guide/#' + ch.topic", 'ArrowRight', 'missing[url] = 1']) ok('app.js has ' + need, appSrc.includes(need));
ok('one audio element is reused, so iPhone keeps playing after the first tap', (appSrc.match(/new root\.Audio\(\)/g) || []).length === 1 && /playsinline/.test(appSrc));
ok('the browser voice speeds up with the speed button', /u\.rate = Math\.min\(2, 0\.9 \* speed\)/.test(appSrc));
ok('the drawing lets the page scroll except while a handle is offered', /\.g-ess \{ touch-action: pan-y/.test(cssSrc) && /\.g-ess\.grab \{ touch-action: none/.test(cssSrc));
ok('there is a phone layout', /@media \(max-width: 760px\)/.test(cssSrc));

// ---- narration files ----
{
  const N = require(path.join(__dirname, '..', 'scripts', 'narration-script.js')), built = N.build(), rows = N.rows();
  ok('one recording per beat, named chapter-NN.mp3', rows.length === E.chapters.reduce((a, c) => a + c.beats.length, 0) && rows.every((r) => /^[a-z]+-\d\d\.mp3$/.test(r.file)) && new Set(rows.map((r) => r.file)).size === rows.length);
  for (const name of Object.keys(built)) ok('essence/audio/' + name + ' matches the narration in the chapters (run node scripts/narration-script.js)', fs.readFileSync(path.join(__dirname, 'audio', name), 'utf8') === built[name]);
  const clips = fs.readdirSync(path.join(__dirname, 'audio')).filter((f) => /\.mp3$/i.test(f));
  ok('every recording in essence/audio is one the script asks for', clips.every((f) => rows.some((r) => r.file === f)));
  ok('every beat of the recorded chapters has its MP3', rows.filter((r) => r.recorded).every((r) => clips.includes(r.file)) && rows.filter((r) => r.recorded).length === 68);
  ok('recordings are real MP3 files of a sensible size', clips.every((f) => { const b = fs.readFileSync(path.join(__dirname, 'audio', f)); return b.length > 20000 && b.length < 1500000 && (b.slice(0, 3).toString() === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)); }));
  ok('what-if recordings carry the question, a pause, then the answer', rows.filter((r) => /\[pause 2 seconds\]/.test(r.text)).length === E.chapters.reduce((a, c) => a + c.beats.filter((b) => b.ask).length, 0));
  ok('the recording guide says the app plays at 1.5x', /1\.5× by default/.test(built['README.md']));
}

console.log(fail ? fail + ' FAILED, ' + pass + ' passed' : 'essence ok (' + pass + ' checks)');
process.exit(fail ? 1 : 0);
