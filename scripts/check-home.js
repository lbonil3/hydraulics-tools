const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const css = fs.readFileSync('home.css', 'utf8');
const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
let bad = 0;
const fail = (m) => { console.error(m); bad++; };

if (!/<title>Hydraulics Tools<\/title>/.test(html)) fail('document title should be Hydraulics Tools');
if (!/<h1>Hydraulics Tools<\/h1>/.test(html)) fail('page heading should be Hydraulics Tools');
if (/<h1>[^<]*Drainage Studio/.test(html)) fail('page heading still collides with Drainage Studio');
if (!/apple-mobile-web-app-title" content="Hydraulics Tools"/.test(html)) fail('apple web app title should be Hydraulics Tools');
if (!html.includes('home.css')) fail('missing home.css link');
if (!html.includes("Luis's Hydraulics Tools")) fail('missing eyebrow');
if (!html.includes('TxDOT-first roadside hydrology')) fail('missing subtitle');
if (!html.includes('Engineering aids — verify results with your own judgment.')) fail('missing footer disclaimer');
if (manifest.name !== 'Hydraulics Tools') fail('manifest name should be Hydraulics Tools, got ' + manifest.name);
if (manifest.short_name !== 'Hydraulics Tools') fail('manifest short_name should be Hydraulics Tools, got ' + manifest.short_name);
if (/<(input|form)\b/i.test(html)) fail('home should not add search or forms');
if (/recently/i.test(html)) fail('home should not add a recently-used section');

const groups = [
  { title: 'Design', hrefs: ['guide/index.html', 'essence/index.html', 'rational/index.html', 'drainage/index.html', 'pipe/index.html', 'ditch-table/index.html', 'xs-ditch/index.html', 'culvert/index.html', 'culvert-claude/index.html'] },
  { title: 'Estimating', hrefs: ['bid-cost/index.html', 'bid-estimator/index.html', 'pm/index.html'] },
  { title: 'Pursuits &amp; compliance', hrefs: ['swp3-builder/index.html', 'precert/index.html', 'swp3-game/index.html', 'flow-game/index.html'] },
];
const hrefs = groups.flatMap((g) => g.hrefs);
/* The two radars moved to their own app (https://lbonil3.github.io/radars/); their folders stay here only as a rollback by direct URL. */
if (hrefs.length !== 16) fail('expected 16 home cards (radars split, + TxDOT Precertification, + Culvert Claude, + XS Ditch, + Drainage Design Guide, + Essence of Hydraulics, + Pipe Size), check-home lists ' + hrefs.length);
for (const gone of ['opportunity-radar/', 'national-radar/', 'tool-radar', 'tool-national', 'Opportunity Radar', 'National Radar']) {
  if (html.includes(gone)) fail('removed radar card is back on home: ' + gone);
}
if (/\.tool-(radar|national) \.icon/.test(css)) fail('unused radar icon styles still in home.css');
const classes = ['tool-guide', 'tool-essence', 'tool-tc', 'tool-drainage', 'tool-pipe', 'tool-bid-cost', 'tool-bid-estimator', 'tool-pm', 'tool-ditch', 'tool-xs-ditch', 'tool-culvert', 'tool-culvert-claude', 'tool-swp3', 'tool-precert', 'tool-swp3-game', 'tool-flow-game'];
const names = ['Drainage Design Guide', 'Essence of Hydraulics', 'Tc Studio', 'Drainage Studio', 'Pipe Size', 'Bid Cost', 'Bid Estimator', 'Project Tracker', 'Ditch', 'XS Ditch', 'Culvert Studio', 'Culvert Claude', 'SWP3 Builder', 'TxDOT Precertification', 'SWP3 Designer (Game)', 'Storm Designer (Game)'];

let cursor = 0;
for (const g of groups) {
  const h = html.indexOf('>' + g.title + '<', cursor);
  if (h < 0) { fail('missing group heading ' + g.title); continue; }
  cursor = h;
  for (const href of g.hrefs) {
    const i = html.indexOf('href="' + href + '"', cursor);
    if (i < 0) fail('missing or misordered href ' + href + ' in ' + g.title);
    else cursor = i;
  }
}
for (const c of classes) {
  if (!html.includes(c)) fail('missing class ' + c);
}
for (const name of names) {
  if (!html.includes(name)) fail('missing label ' + name);
}
if (html.includes('Ditch Studio') || html.includes('Ditch Table')) fail('old separate ditch cards still present');
if (html.includes('href="ditch/index.html"')) fail('home still links to ditch/index.html');

/* Tools whose own code keeps the user's records in localStorage. */
const localData = new Set([
  'guide/index.html',
  'ditch-table/index.html',
  'pipe/index.html',
  'culvert/index.html',
  'culvert-claude/index.html',
  'bid-estimator/index.html',
  'pm/index.html',
  'swp3-builder/index.html',
  'precert/index.html',
]);
const cards = [...html.matchAll(/<a class="tool [^"]+" href="([^"]+)">([\s\S]*?)<\/a>/g)];
if (cards.length !== hrefs.length) fail('expected ' + hrefs.length + ' tool cards, found ' + cards.length);
const seen = new Set();
for (const card of cards) {
  const href = card[1];
  const body = card[2];
  seen.add(href);
  const desc = body.match(/<p>([^<]*)<\/p>/);
  if (!desc) fail(href + ' missing one-line description');
  else {
    const words = desc[1].trim().split(/\s+/).filter(Boolean);
    if (words.length < 1 || words.length > 8) fail(href + ' description should be 8 words or fewer, got ' + words.length + ': ' + desc[1]);
  }
  const marked = body.includes('Data stays on this device');
  if (localData.has(href) && !marked) fail(href + ' should be marked data stays on this device');
  if (!localData.has(href) && marked) fail(href + ' should not be marked data stays on this device');
}
for (const href of hrefs) {
  if (!seen.has(href)) fail('card parser missed ' + href);
}

if (!/grid-template-columns:[^;{]*repeat\(\s*2\s*,/.test(css)) fail('home.css should use a two-column card grid');
if (!/min-height:\s*44px/.test(css)) fail('home.css should keep a 44px minimum tap target');

if (!fs.existsSync('precert/index.html') || !fs.existsSync('precert/categories.json')) fail('precert tool files missing');
if (!/connect-src 'self'/.test(fs.readFileSync('precert/index.html', 'utf8'))) fail('precert CSP should stay self-only');
if (bad) process.exit(1);
console.log('ok');
for (const gone of ['storm/index.html', 'pse-tracker/index.html', 'capture-terminal/index.html']) if (html.includes('href="' + gone + '"')) { console.error('removed card back on home: ' + gone); process.exit(1); }
