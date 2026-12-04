/* XS Ditch design report: one self-contained HTML page laid out for print / Save as PDF.
   build({proj, sections, model, issues, doc, format, warnings, date}) -> HTML string. */
(function (root) {
  'use strict';
  const req = n => (typeof require !== 'undefined' ? require(n) : null);
  const P = root.XSParse || req('./parse.js');
  const M = root.XSModel || req('./model.js');
  const V = root.XSViews || req('./views.js');
  const Rv = root.XSReview || req('./review.js');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fd = (v, d) => v == null || !Number.isFinite(v) ? '–' : Number(v).toFixed(d);
  const sta = (v, d) => P.formatStation(v, d == null ? 2 : d);
  const SEVN = { bad: 'Problem', warn: 'Check', info: 'Note' };
  const STATUS = { ok: 'OK', freeboard: 'Low freeboard', over: 'Overflows', erodes: 'Erodes', noq: 'No Q' };
  const FLOW = { rational: 'Rational method, Q = CiA carried down each ditch', run: 'One Q per ditch, split by length', manual: 'One Q per side', none: 'None (capacity only)' };

  function build(o) {
    const m = o.model, st = m.settings, iss = o.issues || [], doc = o.doc || {};
    const secs = o.sections, title = o.proj.name || o.proj.file || 'Ditch design';
    const date = o.date || new Date();
    const sides = M.SIDES.filter(s => s !== 'M' || m.results.some(r => r.M && !r.M.none));
    const bad = iss.filter(i => i.sev === 'bad').length, warn = iss.filter(i => i.sev === 'warn').length;
    const nDitch = sides.reduce((a, s) => a + (m.reaches[s].runs || []).length, 0);
    const nEdit = Object.keys(doc.edits || {}).length + Object.keys(doc.ditchProps || {}).length + Object.keys(doc.reachIn || {}).length;
    const issueMap = Rv.byStation(iss, secs.map(s => s.station));
    const h = [];
    h.push('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' + esc(title) + ' – ditch design report</title><style>' + CSS + '</style></head><body>');
    h.push('<header class="cover"><div><p class="kicker">Roadside ditch design · from OpenRoads cross sections</p><h1>' + esc(title) + '</h1><p class="meta">Source: ' + esc(o.proj.file) + ' (' + esc(o.format || '') + ') · ' + secs.length + ' stations, ' + sta(secs[0].station) + ' to ' + sta(secs[secs.length - 1].station) + ' · printed ' + esc(date.toLocaleString()) + '</p></div>' +
      '<div class="kpis"><div><b>' + nDitch + '</b>ditches</div><div class="' + (bad ? 'bad' : 'ok') + '"><b>' + bad + '</b>problems</div><div class="' + (warn ? 'warn' : 'ok') + '"><b>' + warn + '</b>to check</div><div><b>' + nEdit + '</b>hand edits</div></div></header>');
    const rat = st.rat || {};
    h.push('<section><h2>Design basis</h2><table class="kv"><tbody>' +
      '<tr><td>Design flow</td><td>' + esc(FLOW[st.flow] || st.flow) + (st.flow === 'rational' ? ': i = ' + fd(rat.i, 2) + ' in/hr, C = ' + fd(rat.C, 2) + ', ' + fd(rat.aPer100, 2) + ' ac per 100 ft (reach overrides in the tables)' : '') + ' · storm ' + esc(st.storm) + '</td></tr>' +
      '<tr><td>Hydraulics</td><td>Manning\'s equation on the trapezoid averaged over each reach (B, Z1, Z2 averaged; depth = shallower end); normal depth by bisection; default n = ' + st.n + '</td></tr>' +
      '<tr><td>Checks</td><td>Capacity at full depth; freeboard ≥ ' + st.fb + ' ft (HEC-15 §2.3.4); max shear τd = γ·y·S (HEC-15 Eq. 3.1) ≤ τp of the lining (TxDOT HDM Ch. 7 Sec. 3); default lining ' + esc(M.LININGS[st.lining].name) + '</td></tr>' +
      '<tr><td>Detection</td><td>Point names first (flowline, hinge, backslope), shape otherwise; min depth ' + st.minDepth + ' ft, flat bottom ' + st.flatSlope + ', slope break ' + st.breakSlope + (st.cl ? ', centerline offset ' + st.cl + ' ft' : '') + '</td></tr></tbody></table></section>');
    // issues
    h.push('<section><h2>Review</h2>');
    if (!iss.length) h.push('<p class="okline">Nothing flagged: every ditch carries its design flow with freeboard and without eroding its lining.</p>');
    else h.push('<table class="grid"><thead><tr><th>Severity</th><th>Where</th><th>Issue</th><th>Detail</th><th>Suggested fix</th></tr></thead><tbody>' + iss.map(i => '<tr class="' + i.sev + '"><td><span class="sev ' + i.sev + '">' + SEVN[i.sev] + '</span></td><td class="nw">' + esc(M.SIDE_NAME[i.side] || '') + '<br>' + sta(i.station, 0) + (i.staTo != null ? ' – ' + sta(i.staTo, 0) : '') + '</td><td>' + esc(i.title) + '</td><td>' + esc(i.detail) + '</td><td>' + esc((i.fixes || []).filter(x => x.kind !== 'pick').map(x => x.text).join('; ')) + '</td></tr>').join('') + '</tbody></table>');
    h.push('</section>');
    // per side
    for (const side of sides) {
      const list = m.reaches[side] || [], sum = M.ditchSummary(list, side);
      h.push('<section class="side"><h2>' + M.SIDE_NAME[side] + ' ditch line</h2>');
      h.push('<div class="fig">' + V.profile(m, side, { W: 1000, H: 250, issues: issueMap, sections: secs }).svg + '</div>');
      h.push('<table class="grid"><thead><tr><th>Ditch</th><th>Stations</th><th>Length</th><th>Drains to</th><th>Q out</th><th>Lining</th><th>n</th><th>Max y</th><th>Min fb</th><th>Max V</th><th>Max τd</th><th>Status</th></tr></thead><tbody>' +
        (sum.map(d => '<tr><td class="nw"><b>' + esc(d.name) + '</b></td><td class="nw">' + sta(d.from, 0) + ' – ' + sta(d.to, 0) + '</td><td>' + fd(d.length, 0) + '</td><td class="nw">' + (d.joins ? 'sag ' : 'outfall ') + sta(d.outfall, 0) + '</td><td>' + fd(d.Qout, 1) + '</td><td>' + esc(M.LININGS[d.lining].name) + '</td><td>' + fd(d.n, 3) + '</td><td>' + fd(d.ymax, 2) + '</td><td>' + fd(d.fbMin, 2) + '</td><td>' + fd(d.Vmax, 1) + '</td><td>' + fd(d.tauMax, 2) + '</td><td><span class="stt ' + d.status + '">' + STATUS[d.status] + '</span></td></tr>').join('') || '<tr><td colspan="12">No ditch reaches on this line.</td></tr>') + '</tbody></table>');
      if (list.length) {
        h.push('<h3>Reaches</h3><table class="grid small"><thead><tr><th>From</th><th>To</th><th>L (ft)</th><th>FL from</th><th>FL to</th><th>Grade</th><th>B</th><th>Z1</th><th>Z2</th><th>Dd</th><th>n</th><th>Q (cfs)</th><th>y (ft)</th><th>V (ft/s)</th><th>τd</th><th>τp</th><th>fb (ft)</th><th>Qfull</th><th>Check</th></tr></thead><tbody>');
        for (const run of list.runs || []) {
          h.push('<tr class="runh"><td colspan="19">' + esc((run.name || M.ditchName(side, run)) + ': flows ' + (run.dir > 0 ? 'up-station' : 'down-station') + ' to ' + run.outfallType + ' at ' + sta(run.outfall)) + '</td></tr>');
          for (const r of run.reaches) {
            const s = V.reachStatus(r);
            h.push('<tr><td>' + sta(r.staFrom, 0) + '</td><td>' + sta(r.staTo, 0) + '</td><td>' + fd(r.length, 1) + '</td><td>' + fd(r.flFrom, 2) + '</td><td>' + fd(r.flTo, 2) + '</td><td>' + fd(Math.abs(r.grade) * 100, 2) + '%</td><td>' + fd(r.B, 1) + '</td><td>' + fd(r.Z1, 1) + '</td><td>' + fd(r.Z2, 1) + '</td><td>' + fd(r.Dd, 2) + '</td><td>' + fd(r.n, 3) + '</td><td>' + fd(r.Q, 1) + '</td><td>' + fd(r.y, 2) + '</td><td>' + fd(r.h && r.h.V, 2) + '</td><td>' + fd(r.h && r.h.tau, 2) + '</td><td>' + (r.tp != null ? fd(r.tp, 2) : 'rigid') + '</td><td>' + fd(r.fb, 2) + '</td><td>' + fd(r.Qfull, 1) + '</td><td>' + (s ? '<span class="stt ' + s + '">' + STATUS[s] + '</span>' : '') + '</td></tr>');
          }
        }
        h.push('</tbody></table>');
      }
      h.push('</section>');
    }
    // sections at flagged stations
    const flagged = [];
    for (const it of iss) { if (it.sev === 'info') continue; const s0 = it.focus != null ? it.focus : it.station; if (!flagged.some(x => Math.abs(x - s0) < 1e-6)) flagged.push(s0); if (flagged.length >= 12) break; }
    if (flagged.length) {
      h.push('<section><h2>Sections at flagged stations</h2><div class="secgrid">');
      for (const s0 of flagged) {
        const i = secs.findIndex(s => Math.abs(s.station - s0) < 1e-6); if (i < 0) continue;
        h.push('<figure>' + V.section(secs[i], m.results[i], { reaches: m.reaches, W: 520, H: 230, compact: true }) + '<figcaption>' + sta(secs[i].station) + '</figcaption></figure>');
      }
      h.push('</div></section>');
    }
    // edits
    const ed = [];
    const NM = { fl: 'flowline elev', B: 'bottom width', Zfore: 'Z1', Zback: 'Z2', Dd: 'ditch depth' };
    Object.keys(doc.edits || {}).sort((a, b) => parseFloat(a.slice(2)) - parseFloat(b.slice(2))).forEach(k => { const e = doc.edits[k]; ed.push([sta(parseFloat(k.slice(2))), M.SIDE_NAME[k[0]], e.exclude ? 'left out' : [e.pick ? 'edges picked at ' + e.pick.map(v => (+v).toFixed(1)).join(' / ') : ''].concat(Object.keys(NM).filter(x => Number.isFinite(e[x])).map(x => NM[x] + ' ' + e[x])).filter(Boolean).join('; ')]); });
    Object.keys(doc.ditchProps || {}).forEach(k => { const e = doc.ditchProps[k], pt = k.split(':'); ed.push([sta(+pt[1], 0) + ' – ' + sta(+pt[2], 0), M.SIDE_NAME[pt[0]] + ' ditch', [e.name ? 'named “' + e.name + '”' : '', e.lining ? M.LININGS[e.lining].name : '', e.n != null ? 'n ' + e.n : ''].filter(Boolean).join('; ')]); });
    Object.keys(doc.reachIn || {}).forEach(k => { const e = doc.reachIn[k], pt = k.split(':'); ed.push([sta(+pt[1]), M.SIDE_NAME[pt[0]] + ' reach', [e.C != null ? 'C ' + e.C : '', e.A != null ? 'area ' + e.A + ' ac' : ''].filter(Boolean).join('; ')]); });
    h.push('<section><h2>Changed by hand</h2>' + (ed.length ? '<table class="grid"><thead><tr><th>Where</th><th>Line</th><th>Change</th></tr></thead><tbody>' + ed.map(r => '<tr><td class="nw">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td></tr>').join('') + '</tbody></table>' : '<p>Nothing: all geometry is as read from the report.</p>') + '</section>');
    h.push('<footer>Made with XS Ditch (Hydraulics Tools). Detected ditch geometry is an aid: check it against the plans and use engineering judgment. Manning\'s equation; HEC-15 3rd ed. (FHWA-NHI-05-114); TxDOT Hydraulic Design Manual Ch. 4 and Ch. 7 Sec. 3.</footer>');
    h.push('</body></html>');
    return h.join('');
  }

  const CSS = '@page{size:letter landscape;margin:0.45in}' +
    'body{font:10.5px/1.35 Barlow,"Segoe UI",system-ui,sans-serif;color:#0f1f2c;margin:0 auto;max-width:10.1in;padding:0 6px}' +
    'h1{font:700 26px/1.1 "Barlow Semi Condensed",Barlow,sans-serif;margin:2px 0 4px}h2{font:700 16px "Barlow Semi Condensed",Barlow,sans-serif;margin:16px 0 6px;color:#155e8c;border-bottom:2px solid #155e8c;padding-bottom:2px}h3{font:700 13px Barlow,sans-serif;margin:10px 0 4px}' +
    '.cover{display:flex;justify-content:space-between;gap:20px;align-items:flex-end;border-bottom:4px solid #0f2a3d;padding:8px 0 10px}.kicker{margin:0;text-transform:uppercase;letter-spacing:.08em;font-size:10px;color:#4c5c69;font-weight:700}.meta{margin:0;color:#4c5c69}' +
    '.kpis{display:flex;gap:8px}.kpis div{border:1px solid #cfd8df;border-radius:8px;padding:6px 10px;text-align:center;min-width:70px;color:#4c5c69}.kpis b{display:block;font-size:20px;color:#0f1f2c}.kpis .bad b{color:#b5382a}.kpis .warn b{color:#b97800}.kpis .ok b{color:#2c7a4b}' +
    'table{border-collapse:collapse;width:100%}.grid th{background:#e6f5ec;border:1px solid #79bf93;padding:3px 4px;font-size:9.5px;text-align:left}.grid td{border:1px solid #e2e8ec;padding:2px 4px;vertical-align:top}.grid.small td,.grid.small th{font-size:9px;text-align:right}.grid.small td:first-child,.grid.small td:nth-child(2){text-align:left}' +
    '.kv td{padding:3px 6px;border-bottom:1px solid #e2e8ec;vertical-align:top}.kv td:first-child{font-weight:700;width:110px}' +
    '.runh td{background:#e6f1f8;color:#155e8c;font-weight:700;text-align:left!important}.nw{white-space:nowrap}' +
    '.sev,.stt{display:inline-block;padding:0 6px;border-radius:8px;font-weight:700;font-size:9px;text-transform:uppercase;white-space:nowrap}.sev.bad,.stt.over,.stt.erodes{background:#fdecea;color:#b5382a}.sev.warn,.stt.freeboard{background:#fff3dc;color:#9a6400}.sev.info,.stt.noq{background:#eef1f4;color:#4c5c69}.stt.ok{background:#e6f5ec;color:#2c7a4b}' +
    '.fig svg{width:100%;height:auto;border:1px solid #e2e8ec;border-radius:6px}.side{break-before:page}.okline{color:#2c7a4b;font-weight:700}' +
    '.secgrid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.secgrid figure{margin:0;break-inside:avoid;border:1px solid #e2e8ec;border-radius:6px;padding:4px}.secgrid svg{width:100%;height:auto}figcaption{text-align:center;font-weight:700}' +
    'tr{break-inside:avoid}footer{margin-top:18px;padding-top:6px;border-top:1px solid #cfd8df;color:#4c5c69;font-size:9.5px}' +
    '@media screen{body{padding:20px}}';

  const API = { build };
  if (typeof module !== 'undefined') module.exports = API; else root.XSPrint = API;
})(typeof window !== 'undefined' ? window : globalThis);
