// Checks for the Tc / Rational tool's math (rational/calc.js) and rainfall data (rational/idf-data.js).
// Run: node rational/test.js
const path = require('path');
global.window = globalThis;
require(path.join(__dirname, 'calc.js'));
require(path.join(__dirname, 'idf-data.js'));
const Tc = globalThis.Tc;

let pass = 0, fail = 0;
function check(name, got, want, tol = 1e-3) {
  const ok = typeof want === 'number' ? Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)) : got === want;
  if (ok) pass++; else { fail++; console.log('FAIL', name, 'got', got, 'want', want); }
}

// Sheet flow, Eq 4-17: n=0.011, L=100 ft, P2=4.5 in, S=0.01 -> 0.007*(1.1)^0.8/(sqrt(4.5)*0.01^0.4)
check('sheet flow hours', Tc.sheet(0.011, 100, 4.5, 0.01), 0.007 * Math.pow(1.1, 0.8) / (Math.sqrt(4.5) * Math.pow(0.01, 0.4)));
check('sheet flow ~0.0225 hr', Tc.sheet(0.011, 100, 4.5, 0.01), 0.02247, 2e-3);

// Shallow concentrated flow, Eq 4-18
check('shallow K paved', Tc.shallowK(true), 20.32);
check('shallow K unpaved', Tc.shallowK(false), 16.13);
check('shallow V unpaved S=0.04', Tc.shallowV(false, 0.04), 3.226);
check('shallow time 1000 ft unpaved S=0.04', Tc.shallow(false, 1000, 0.04), 1000 / (3600 * 3.226));
check('paved is faster than unpaved', Tc.shallow(true, 500, 0.02) < Tc.shallow(false, 500, 0.02), true);

// Channel flow, Eq 4-19: n=0.035, A=20 sf, P=15 ft, S=0.005
const R = 20 / 15, V = 1.486 / 0.035 * Math.pow(R, 2 / 3) * Math.sqrt(0.005);
check('channel velocity', Tc.chanV(0.035, 20, 15, 0.005), V);
check('channel velocity ~3.64 fps', Tc.chanV(0.035, 20, 15, 0.005), 3.637, 2e-3);
check('channel time', Tc.channel(0.035, 20, 15, 2000, 0.005), 2000 / (3600 * V));

// Kerby (Eq 4-14) and Kirpich (Eq 4-15), minutes
check('Kerby 300 ft, N=0.40, S=0.01', Tc.kerby(300, 0.40, 0.01), 0.828 * Math.pow(120, 0.467) * Math.pow(0.01, -0.235));
check('Kirpich 3000 ft, S=0.005', Tc.kirpich(3000, 0.005), 0.0078 * Math.pow(3000, 0.77) * Math.pow(0.005, -0.385));
check('low slope adjustment', Tc.lowSlope(0.001), 0.0015, 1e-9);
check('minimum Tc is 10 min', Tc.TC_MIN, 10);

// Rainfall intensity, Eq 4-21: i = b/(tc+d)^e
check('intensity formula', Tc.intensity({ b: 100, d: 10, e: 0.8 }, 15), 100 / Math.pow(25, 0.8));
check('intensity falls as Tc grows', Tc.intensity({ b: 100, d: 10, e: 0.8 }, 30) < Tc.intensity({ b: 100, d: 10, e: 0.8 }, 10), true);

// Roughness tables
check('sheet n concrete', Tc.SHEET_N['Smooth surfaces (concrete, asphalt, gravel, bare soil)'], 0.011);
check('Kerby N pavement', Tc.KERBY_N['Pavement'], 0.02);

// IDF data: every county row has 6 storms of [e,b,d], PDS and AMS line up, and bigger storms rain harder.
for (const [name, tbl] of [['PDS', window.IDF_PDS], ['AMS', window.IDF_AMS]]) {
  check(name + ' has rows', tbl.length > 250, true);
  let bad = 0, notRising = 0;
  for (const row of tbl) {
    if (row.length !== 8 || typeof row[0] !== 'string') { bad++; continue; }
    const coefs = row.slice(2);
    if (!coefs.every(c => c.length === 3 && c.every(x => Number.isFinite(x) && x > 0))) { bad++; continue; }
    const i10 = coefs.map(([e, b, d]) => Tc.intensity({ b, d, e }, 10));
    for (let k = 1; k < i10.length; k++) if (!(i10[k] > i10[k - 1])) notRising++;
  }
  check(name + ' rows well formed', bad, 0);
  check(name + ' intensity rises with return period', notRising, 0);
}
check('PDS and AMS cover the same counties', window.IDF_PDS.map(r => r[0] + r[1]).join(), window.IDF_AMS.map(r => r[0] + r[1]).join());
const harris = window.IDF_PDS.find(r => r[0] === 'Harris');
const [e, b, d] = harris[2 + 5]; // 100-yr
const i100 = Tc.intensity({ b, d, e }, 10);
check('Harris 100-yr, Tc 10 min is a plausible 10-15 in/hr', i100 > 10 && i100 < 15, true);

console.log(`${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
