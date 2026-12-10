/* node ui/test.js : design-system checks (sense rules, tool registry, every tool page wired). */
const fs = require('fs');
const path = require('path');
const S = require('./sense.js');
let bad = 0, n = 0;
const eq = (name, got, want) => { n++; if (got !== want) { bad++; console.error('FAIL', name, 'got', got, 'want', want); } };
const lvl = (label, v) => { const f = S.assess(label, v); return f ? f.level : null; };
const rule = (label, v) => { const f = S.assess(label, v); return f ? f.rule : null; };

// Manning n
eq('n ok concrete', lvl("Manning's n", 0.013), null);
eq('n ok grass', lvl('n', '0.035'), null);
eq('n dropped decimal', lvl("Manning's n", 0.35), 'warn');
eq('n nonsense', lvl("Manning's n", 35), 'error');
eq('n zero', lvl('Roughness n', 0), 'error');
eq('no. of barrels is not n', rule('No. of barrels n', 3), null);
// Runoff C
eq('C ok', lvl('Runoff coefficient C', 0.9), null);
eq('C > 1', lvl('Runoff coefficient C', 1.5), 'error');
eq('cost is not C', rule('Unit cost C', 5), null);
// side slope
eq('z ok', lvl('Left side slope Z1 (H:V)', 4), null);
eq('z steep', lvl('Side slope z (H:V)', 0.25), 'warn');
eq('z negative', lvl('Side slope', -3), 'error');
// slope ft/ft
eq('ftft ok', lvl('Channel slope (ft/ft)', 0.005), null);
eq('ftft percent typed', rule('Channel slope (ft/ft)', 2), 'ftft-slope');
eq('ftft msg', /enter 0\.02/.test(S.assess('Channel slope (ft/ft)', 2).msg), true);
// percent
eq('percent > 100', lvl('Impervious (%)', 140), 'error');
eq('grade percent tiny', lvl('Longitudinal grade (%)', 0.004), 'warn');
eq('grade percent ok', lvl('Longitudinal grade (%)', 0.5), null);
// Tc and area
eq('tc under 10', lvl('Tc (min)', 6), 'warn');
eq('tc ok', lvl('Tc (min)', 12), null);
eq('area over 200 ac', lvl('Drainage area (ac)', 350), 'warn');
eq('area ok', lvl('Drainage area (ac)', 40), null);
// barrel units
eq('ft field with inches', lvl('Diameter (ft)', 36), 'warn');
eq('ft field ok', lvl('Diameter (ft)', 3), null);
eq('in field with feet', lvl('Pipe diameter (in)', 3), 'warn');
eq('in field ok', lvl('Pipe diameter (in)', 24), null);
// negative dims
eq('negative width', lvl('Bottom width B (ft)', -2), 'error');
eq('negative offset fine', lvl('Offset (ft)', -12), null);
// return period
eq('odd storm', lvl('Design storm (yr)', 30), 'warn');
eq('std storm', lvl('Design storm (yr)', 25), null);
// junk
eq('blank', S.assess('Manning n', ''), null);
eq('text', S.assess('Manning n', 'abc'), null);
eq('no label', S.assess('', 5), null);

// Every home tool page loads the shared design system and shell.
const home = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const hrefs = [...home.matchAll(/<a class="tool [^"]+" href="([^"]+)"/g)].map((m) => m[1]);
eq('home lists 15 tools', hrefs.length, 15);
const shell = fs.readFileSync(path.join(__dirname, 'shell.js'), 'utf8');
for (const h of hrefs) {
  const page = fs.readFileSync(path.join(__dirname, '..', h), 'utf8');
  eq(h + ' loads ui/tokens.css', page.includes('../ui/tokens.css'), true);
  eq(h + ' loads ui/shell.js', page.includes('../ui/shell.js'), true);
  eq(h + ' loads ui/sense.js', page.includes('../ui/sense.js'), true);
  eq(h + ' in shell tool registry', shell.includes("'" + h.replace('/index.html', '/') + "'"), true);
}
eq('home loads tokens', home.includes('ui/tokens.css'), true);
eq('root service worker exists', fs.existsSync(path.join(__dirname, '..', 'sw.js')), true);

if (bad) { console.error(bad + ' of ' + n + ' checks failed'); process.exit(1); }
console.log('ui ok (' + n + ' checks)');
