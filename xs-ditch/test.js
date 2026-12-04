/* XS Ditch checks: node xs-ditch/test.js */
const assert = require('assert');
const path = require('path');
const zlib = require('zlib');
const P = require('./parse.js');
const X = require('./extract.js');
const R = require('./report.js');
const XL = require('./xlsx.js');
const E = require('./example.js');
let n = 0;
const ok = (c, m) => { assert.ok(c, m); n++; };
const near = (a, b, tol, m) => ok(Math.abs(a - b) <= (tol || 1e-6), (m || '') + ' expected ' + b + ' got ' + a);

// ---- stations / offsets
near(P.parseStation('10+50.25'), 1050.25); near(P.parseStation('1050.25'), 1050.25); near(P.parseStation('0+05'), 5);
ok(P.formatStation(1050.25) === '10+50.25', P.formatStation(1050.25)); ok(P.formatStation(1000, 0) === '10+00');
near(P.parseOffset('12.00 L'), -12); near(P.parseOffset('LT 12.5'), -12.5);
near(P.parseOffset('12.00 RT'), 12); near(P.parseOffset('-7.5'), -7.5);

// one simple section: V ditch both sides, 6:1 foreslope, 3:1 backslope, 2 ft deep ditch, 4 ft flat bottom on the right
function sec(sta, fl) {
  const z0 = 100 + (fl || 0);
  return [
    [-50, z0 + 1.0], [-44, z0], [-32, z0 + 2], [-20, z0 + 2.2], [0, z0 + 2.5], [20, z0 + 2.2], [32, z0 + 2],
    [44, z0], [48, z0], [54, z0 + 2], [64, z0 + 2.3]
  ].map(([o, z]) => ({ off: o, z }));
}
// ---- column CSV with stations on every row, no names
let csv = 'Station,Offset,Elevation\n';
for (const [sta, d] of [[1000, 0], [1100, -0.5], [1200, -1.0]]) for (const p of sec(sta, d)) csv += P.formatStation(sta) + ',' + p.off + ',' + p.z + '\n';
let r = P.parseReport(csv, 'a.csv');
ok(r.sections.length === 3, 'csv sections ' + r.sections.length);
ok(r.sections[0].points.length === 11);
ok(r.warnings.some(w => /No point\/feature names/.test(w)));
let res = X.extractAll(r.sections);
let L = res[0].L, Rt = res[0].R;
ok(!L.none && !Rt.none, 'ditch both sides');
near(L.fl, 100); near(L.B, 0); near(L.Zfore, 6, 1e-9, 'Zfore'); near(L.Dd, 1.0, 1e-9, 'left depth limited by backslope (ground 1 ft up)');
ok(L.controls === 'backslope');
near(Rt.B, 4); near(Rt.Zfore, 6); near(Rt.Zback, 3); near(Rt.Dd, 2); near(Rt.flOff, 46);
let rr = X.reaches(res, 'R', { n: 0.035 });
ok(rr.length === 2); near(rr[0].grade, 0.005); ok(rr[0].flow === 'up-station');
// trapezoid capacity by hand: B 4, Z 6/3, D 2: A = 8 + 0.5*9*4 = 26; P = 4 + 2*(sqrt37+sqrt10)
const A = 26, Pw = 4 + 2 * (Math.sqrt(37) + Math.sqrt(10)), Q = 1.49 / 0.035 * A * Math.pow(A / Pw, 2 / 3) * Math.sqrt(0.005);
near(rr[0].trap.Q, Q, 1e-9, 'trap Q');
near(rr[0].irr.Q, Q, 1e-6, 'irregular Q equals trapezoid for a clean trapezoid');

// ---- block text with L/R offsets and names
let txt = 'Cross Section Report\n\nStation 20+00.00\n';
txt += '30.00 L   502.00   CATCH_LT\n 20.00 L  500.00  FL_LT\n 12.00 L 501.50 EOS_LT\n0.00  502.00  CL\n12.00 R  501.50 EOS_RT\n 20.00 R 500.50 FL_RT\n 30.00 R 503.00 CATCH_RT\n';
txt += '\nStation 20+50.00\n30.00 L   501.80   CATCH_LT\n 20.00 L  499.80  FL_LT\n 12.00 L 501.30 EOS_LT\n0.00  501.80  CL\n12.00 R  501.30 EOS_RT\n 20.00 R 500.30 FL_RT\n 30.00 R 502.80 CATCH_RT\n';
r = P.parseReport(txt, 'b.txt');
ok(r.sections.length === 2, 'block sections ' + r.sections.length);
ok(r.sections[0].points[0].off === -30 && r.sections[0].points[0].name === 'CATCH_LT', JSON.stringify(r.sections[0].points[0]));
res = X.extractAll(r.sections);
ok(/named/.test(res[0].L.how)); near(res[0].L.fl, 500); near(res[0].L.Zfore, 8 / 1.5); near(res[0].L.Zback, 5);
near(res[0].R.Dd, 1.0); // foreslope top 501.5 - 500.5

// ---- LandXML
const lx = '<?xml version="1.0"?><LandXML xmlns="http://www.landxml.org/schema/LandXML-1.2"><Alignments><Alignment name="CL"><CrossSects>' +
  '<CrossSect sta="1000"><CrossSectSurf name="Existing"><PntList2D>-50 105 0 105 50 105</PntList2D></CrossSectSurf>' +
  '<CrossSectSurf name="Proposed"><PntList2D>' + sec(1000).map(p => p.off + ' ' + p.z).join(' ') + '</PntList2D></CrossSectSurf></CrossSect>' +
  '<CrossSect sta="1100"><CrossSectSurf name="Proposed"><PntList2D>' + sec(1100, -0.5).map(p => p.off + ' ' + p.z).join(' ') + '</PntList2D></CrossSectSurf></CrossSect>' +
  '</CrossSects></Alignment></Alignments></LandXML>';
r = P.parseReport(lx, 'c.xml');
ok(r.format === 'LandXML cross sections' && r.sections.length === 2, r.format + ' ' + r.sections.length);
ok(r.sections[0].points.length === 11, 'picked the Proposed surface');

// ---- generic XML (report-browser style)
let gx = '<CrossSectionReport>';
for (const [sta, d] of [[1000, 0], [1100, -0.5]]) {
  gx += '<CrossSection><Station>' + P.formatStation(sta) + '</Station>';
  for (const p of sec(sta, d)) gx += '<Point name="P" offset="' + p.off + '" elevation="' + p.z + '"/>';
  gx += '</CrossSection>';
}
gx += '</CrossSectionReport>';
r = P.parseReport(gx, 'd.xml');
ok(r.format === 'XML report' && r.sections.length === 2, r.format + ' ' + r.sections.length);
near(r.sections[1].station, 1100);

// ---- HTML table
const html = '<html><body><table><tr><th>Station</th><th>Offset</th><th>Elevation</th><th>Feature</th></tr>' +
  sec(1000).map(p => '<tr><td>10+00.00</td><td>' + p.off + '</td><td>' + p.z + '</td><td>pt</td></tr>').join('') + '</table></body></html>';
r = P.parseReport(html, 'e.html');
ok(r.sections.length === 1 && r.sections[0].points.length === 11, 'html ' + r.sections.length);

// ---- fill section: no ditch
const fill = [[-40, 90], [-20, 98], [0, 100], [20, 98], [40, 90]].map(([o, z]) => ({ off: o, z }));
const fr = X.ditchOnSide({ station: 0, points: fill }, 'L');
ok(fr.none && /no low point/.test(fr.reason), fr.reason);

// ---- OpenRoads/InRoads report XML (Bentley EvaluationRpt.xsd): design surface chosen, feature names kept
r = P.parseReport(E.inroadsXml(), 'ord.xml');
ok(r.format === 'OpenRoads/InRoads cross-section XML' && r.sections.length === 41, r.format + ' ' + r.sections.length);
ok(r.sections[0].points.length === 15 && r.sections[0].points.some(p => p.name === 'FL_LT'), 'design surface with names');
res = X.extractAll(r.sections);
ok(/named/.test(res[0].L.how)); near(res[0].L.Dd, 3, 1e-3);

// ---- example corridor: names and geometry agree on most stations; sag found
r = P.parseReport(E.reportText(), 'ex.csv');
ok(r.sections.length === 41);
res = X.extractAll(r.sections);
const rl = X.reaches(res, 'L');
ok(rl.some(q => /Low point/.test(q.note) && q.staTo === 1000), 'sag at 10+00');

// ---- runs split at low points; rational Q accumulates toward each outfall
const rls = X.reaches(res, 'L');
ok(rls.runs.length === 2, 'two runs on the left (split at the sag) ' + rls.runs.length);
ok(rls.runs[0].dir === 1 && rls.runs[0].outfall === 1000 && rls.runs[1].dir === -1 && rls.runs[1].outfall === 1000, 'both runs drain to 10+00');
ok(rls.runs[0].outfallType === 'low point (sag)' && rls.runs[0].joins === 2);
X.rational(rls, { i: 6, C: 0.6, aPer100: 0.5 });
near(rls.runs[0].Qout, 6 * 0.6 * 0.5 * 10, 1e-9, 'Q at sag from run 1 (10 reaches of 50 ft)');
const r2 = rls.runs[1].ordered;
ok(r2[0].staFrom === 1950 && r2[r2.length - 1].staFrom === 1000, 'down-station run accumulates from 20+00 toward 10+00');
near(r2[0].Qr, 6 * 0.6 * 0.25, 1e-9); near(r2[1].Qr, 6 * 0.6 * 0.5, 1e-9);
r2[1].Ain = 2; r2[1].Cin = 0.9; X.rational(rls, { i: 6, C: 0.6, aPer100: 0.5 });
near(r2[1].Qr, 6 * (0.6 * 0.25 + 0.9 * 2), 1e-9, 'per-reach C and area override');
// ---- one Q per ditch (high point to low point), split into the reaches between cross sections by length
X.runFlow(rls, { qOf: run => run.id === 2 ? 40 : null });
ok(rls.runs[0].Qtotal === null && r2[0].Qrun != null, 'ditch without a Q stays blank; ditch 2 gets one');
near(rls.runs[1].length, r2.reduce((a, q) => a + q.length, 0), 1e-9, 'ditch length');
near(r2[0].Qrun, 40 * r2[0].length / rls.runs[1].length, 1e-9, 'first reach carries its share');
near(r2[r2.length - 1].Qrun, 40, 1e-9, 'reach at the low point carries the full Q');
near(r2.reduce((a, q) => a + q.Qshare, 0), 40, 1e-9, 'shares add up to the ditch Q');
ok(r2.every((q, k) => !k || q.Qrun > r2[k - 1].Qrun), 'Q grows toward the low point');
{
  const wb = Buffer.from(R.build({ sections: r.sections, results: res, reachesL: rls, reachesR: [], meta: { n: 0.035, flow: 'run' } })).toString('latin1');
  ok(wb.includes('Left ditches (Q per ditch)'), 'per-ditch detail sheet name');
  ok(/\$O\$\d+\*\(E\d+\)\/\$E\$\d+/.test(wb), 'first reach Q = ditch Q x its length / ditch length');
  ok(/<v>40<\/v>/.test(wb) && wb.includes('Left ditch 2: 10+00.00 to 20+00.00'), 'ditch Q typed in the ditch header row');
}
const rrs = X.reaches(res, 'R');
ok(rrs.runs.length === 3 && rrs.runs[2].outfallType === 'end of ditch', 'right side: gap where no ditch ends a run');

// ---- median ditch on a divided highway
{
  const sec = E.sections(null, null, null, { median: true });
  const mr = X.extractAll(sec, {});
  ok(mr.every(q => !q.L.none && !q.M.none) && mr.filter(q => q.R.none).map(q => q.station).join() === '1550,1600,1650', 'left and median ditch at every station; right one missing only where too shallow');
  ok(mr.every(q => Math.abs(q.M.flOff) < 1e-9 && q.L.flOff < -60 && (q.R.none || q.R.flOff > 50)), 'median flowline at 0, roadside ditches outside');
  near(mr[0].M.B, 4, 1e-9, 'median bottom width'); near(mr[0].L.Zfore, 6, 1e-6, 'left foreslope stops at its own hinge, not the median edge'); near(mr[0].R.Zfore, 6, 1e-6); near(mr[0].M.Zfore, 6, 1e-6, 'median left slope 6:1'); near(mr[0].M.Zback, 6, 1e-6, 'median right slope 6:1');
  const mrs = X.reaches(mr, 'M');
  ok(mrs.length === 40 && mrs.runs.length === 2, 'median reaches split into two ditches at its low point');
  // centerline on the left roadway: the median is on the right side but still inside the right roadside ditch
  const w = sec[0].points.find(p => p.name === 'CROWN_LT').off;
  const shifted = sec.map(q => ({ station: q.station, points: q.points.map(p => Object.assign({}, p, { off: p.off - w, name: '' })) }));
  const sr = X.extractAll(shifted, {});
  ok(sr.every(q => !q.M.none && Math.abs(q.M.flOff + w) < 1e-6), 'unnamed points, centerline off the median: median still found');
  ok(sr.every((q, i) => (q.R.none || Math.abs(q.R.flOff - (mr[i].R.flOff - w)) < 1e-6) && sr.filter(x => !x.R.none).length >= 30 && Math.abs(q.L.flOff - (mr[i].L.flOff - w)) < 1e-6), 'roadside ditches are the outer valleys');
  // an undivided road has no median
  ok(X.extractAll(E.sections(), {}).every(q => q.M.none), 'no median on an undivided road');
  const wbm = Buffer.from(R.build({ sections: sec, results: mr, reachesL: X.reaches(mr, 'L'), reachesM: mrs, reachesR: X.reaches(mr, 'R'), meta: { n: 0.035, flow: 'run' } })).toString('latin1');
  ok(wbm.includes('Median ditch design') && wbm.includes('Median ditches (Q per ditch)') && wbm.includes('Median ditch 1:'), 'median sheets in the workbook');
  ok(!Buffer.from(R.build({ sections: sec, results: mr, reachesL: X.reaches(mr, 'L'), reachesR: [], meta: { n: 0.035 } })).toString('latin1').includes('Median ditch design'), 'no median sheets without a median');
}

// ---- ORD 2022 Cross Section Report layout (named points with styles, unnamed ROW/baseline surface, one surface per corridor)
{
  const fx = require('fs').readFileSync(path.join(__dirname, 'fixtures', 'ord-2022-cross-section-report.xml'), 'utf8');
  const rr = P.parseReport(fx, 'ord2022.xml');
  ok(rr.sections.length === 1 && rr.sections[0].station === 17400, 'station with only ROW/baseline skipped, 174+00 kept');
  ok(rr.warnings.some(w => /1 station had no corridor points/.test(w)), rr.warnings.join('|'));
  const pts = rr.sections[0].points;
  ok(pts.length === 4 && !pts.some(p => /ROW/.test(p.name)), 'ROW points kept out of the section, baseline + 3 ditch points in');
  ok(rr.sections[0].eg && rr.sections[0].eg.length === 6, 'existing ground from existingGroundElevation');
  const d = X.ditchOnSide(rr.sections[0], 'R');
  ok(!d.none && /named/.test(d.how) && /hinge/.test(d.how) && /catch/.test(d.how), d.how);
  near(d.fl, 106.372118046, 1e-9); near(d.Zfore, 4.0, 1e-6, 'Z fore'); near(d.Zback, 3.0, 1e-3, 'Z back'); near(d.Dd, 2.505347, 1e-6); near(d.B, 0);
  ok(X.ditchOnSide(rr.sections[0], 'L').none, 'no left ditch in this report');
  // a second station 100 ft on, 0.5 ft lower, makes a reach that flows up-station
  const s2 = { station: 17500, label: '175+00.00', points: pts.map(p => Object.assign({}, p, { z: p.z - 0.5 })) };
  const rs = X.reaches(X.extractAll([rr.sections[0], s2]), 'R');
  ok(rs.length === 1 && rs.runs.length === 1); near(rs[0].grade, 0.005);
}

// ---- foolproofing on the ORD 2022 layout
{
  const fx = require('fs').readFileSync(path.join(__dirname, 'fixtures', 'ord-2022-cross-section-report.xml'), 'utf8');
  // UTF-16 LE with BOM, as the report browser can save it
  const u16 = Buffer.concat([Buffer.from([0xFF, 0xFE]), Buffer.from(fx, 'utf16le')]);
  const t16 = P.decodeBytes(new Uint8Array(u16));
  ok(P.parseReport(t16, 'u16.xml').sections.length === 1, 'UTF-16 file decodes and parses');
  ok(P.decodeBytes(new Uint8Array(Buffer.from(fx, 'utf16le'))).includes('<InRoads'), 'UTF-16 without BOM');
  // names and styles that match nothing: geometry, but it must stop at the ditch corridor (not climb to the baseline)
  const anon = fx.replace(/name="(HINGE_R|DITCH_BOT_L|BACKSLOPE_R)"/g, 'name="PT"').replace(/style="Linear\\Template Points\\[^"]*"/g, 'style="X"');
  const ra = P.parseReport(anon, 'anon.xml');
  const da = X.ditchOnSide(ra.sections[0], 'R');
  ok(!da.none && /^geometry/.test(da.how), 'geometry fallback ' + (da.reason || da.how));
  near(da.foreTop.off, 118.828653604, 1e-6, 'foreslope top is the hinge, not the baseline'); near(da.Zfore, 4, 1e-6); near(da.Dd, 2.505347, 1e-6);
  // a left ditch corridor, other naming habits
  const left = fx.replace(/ML_TEST_DitchRight/g, 'ML_TEST_DitchLeft')
    .replace(/offset="(1[0-9]{2}\.[0-9]+)" corridorName="ML_TEST_DitchLeft"/g, (m, v) => 'offset="-' + v + '" corridorName="ML_TEST_DitchLeft"')
    .replace('name="HINGE_R"', 'name="hinge pt lt"').replace('name="DITCH_BOT_L"', 'name="Ditch Bottom"').replace('name="BACKSLOPE_R"', 'name="Backslope Lt"');
  const rl2 = P.parseReport(left, 'left.xml');
  const dl = X.ditchOnSide(rl2.sections[0], 'L');
  ok(!dl.none && /named/.test(dl.how), 'left ditch, other names: ' + (dl.reason || dl.how)); near(dl.Zback, 3.0, 1e-3);
  // only right-of-way / baseline: a clear message, not a blank page
  const rowOnly = fx.replace(/<CrossSectionSurface name="ML_TEST_DitchRight">[\s\S]*?<\/CrossSectionSurface>/, '');
  const ro = P.parseReport(rowOnly, 'row.xml');
  ok(ro.sections.length === 0 && ro.warnings.some(w => /no station had at least 3 corridor points/.test(w)), ro.warnings.join('|'));
  ok(P.parseReport('<foo/>', 'x.xml').warnings.length === 1, 'unknown XML: one clear message');
}

// ---- workbook: valid zip with the expected parts and formulas
X.rational(rl, { i: 6, C: 0.6, aPer100: 0.5 });
const bytes = R.build({ sections: r.sections, results: res, reachesL: rl, reachesR: X.reaches(res, 'R'), meta: { file: 'ex.csv', n: 0.035, flow: 'rational', rat: { i: 6, C: 0.6, aPer100: 0.5 } } });
const buf = Buffer.from(bytes);
ok(buf.readUInt32LE(0) === 0x04034b50, 'zip signature');
const files = {};
let off = 0;
while (buf.readUInt32LE(off) === 0x04034b50) {
  const crc = buf.readUInt32LE(off + 14), size = buf.readUInt32LE(off + 18), nl = buf.readUInt16LE(off + 26);
  const name = buf.slice(off + 30, off + 30 + nl).toString();
  const data = buf.slice(off + 30 + nl, off + 30 + nl + size);
  ok(XL.crc32(data) === crc, 'crc ' + name);
  files[name] = data.toString();
  off += 30 + nl + size;
}
for (const f of ['[Content_Types].xml', 'xl/workbook.xml', 'xl/styles.xml', 'xl/worksheets/sheet1.xml', 'xl/worksheets/sheet7.xml']) ok(files[f], 'has ' + f);
ok(/Left ditch/.test(files['xl/workbook.xml']) && /fullCalcOnLoad/.test(files['xl/workbook.xml']));
ok(files['xl/worksheets/sheet4.xml'].includes('1.49/N5*P5*R5^(2/3)*SQRT(ABS(H5))'), 'Manning formula on the first reach row (row 5, after the run header)');
ok(/Left ditch 1: 0\+00\.00 to 10\+00\.00, flows up-station to low point \(sag\) at 10\+00\.00/.test(files['xl/worksheets/sheet4.xml']), 'run header row');
ok(files['xl/worksheets/sheet4.xml'].includes('<f>AK6+AL5</f>'), 'sum C*A carried from the reach upstream (up-station run)');
ok(R.REACH_HEAD.length === 40);
// design sheet in the template layout: normal depth from hidden helper columns, no Goal Seek
const ds = files['xl/worksheets/sheet2.xml'];
ok(/Left ditch design/.test(files['xl/workbook.xml']) && /FLOW DEPTH \(NORMAL\)/.test(ds) && /FULL FLOW CAPACITY/.test(ds), 'design sheet headers');
ok(ds.includes('<f>IF(AY5=&quot;&quot;,&quot;&quot;,AY5)</f>'), 'flow depth = last helper (AY)');
ok(ds.includes('hidden="1"'), 'helper columns hidden');
ok(files['xl/worksheets/sheet4.xml'].includes("'Left ditch design'!O5"), 'detail sheet depth comes from the design sheet');
// the helper iteration converges to Manning's normal depth (same recurrence as the sheet)
(function () {
  const B = 2.5, z1 = 2, z2 = 2, n = 0.035, S = 0.0127, Q = 20;
  const A = y => B * y + (z1 + z2) / 2 * y * y, Pw = y => B + y * (Math.sqrt(1 + z1 * z1) + Math.sqrt(1 + z2 * z2));
  let y = 0.5; for (let k = 0; k < R.ND_ITER; k++) y = y * Math.pow(Q / (1.49 / n * A(y) * Math.pow(A(y) / Pw(y), 2 / 3) * Math.sqrt(S)), 0.5);
  near(y, 1.11, 0.01, 'template row: B 2.5, 2:1, n 0.035, 1.27%, 20 cfs -> 1.11 ft');
  near(A(y), 5.27, 0.03, 'area 5.27 sf');
  let yv = 1; for (let k = 0; k < R.ND_ITER; k++) yv = yv * Math.pow(10 / (1.49 / 0.012 * (5.5 * yv * yv) * Math.pow(5.5 * yv * yv / (yv * (Math.sqrt(37) + Math.sqrt(26))), 2 / 3) * Math.sqrt(0.008)), 0.5);
  near(yv, 0.61, 0.01, 'template row 2: V ditch 6:1/5:1, n 0.012, 0.80%, 10 cfs -> 0.61 ft');
})();

void zlib; void path;
console.log('xs-ditch: ' + n + ' checks passed');
