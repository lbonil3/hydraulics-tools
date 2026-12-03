/* XS Ditch page controller. */
(function () {
  'use strict';
  const P = window.XSParse, X = window.XSDitch, R = window.XSReport, DT = window.DT, M = window.DitchTableModel;
  const $ = id => document.getElementById(id);
  const state = { file: '', format: '', sections: [], results: [], reaches: { L: [], M: [], R: [] }, sel: 0, side: 'L', warnings: [], over: {}, runQ: {} };
  const rkey = (side, run) => side + ':' + run.from.toFixed(3) + ':' + run.to.toFixed(3);
  const SIDES = ['L', 'M', 'R'], SIDE_NAME = { L: 'Left', M: 'Median', R: 'Right' };
  const ditchName = (side, run) => SIDE_NAME[side] + ' ditch ' + run.id;
  const hasSide = side => side !== 'M' || state.results.some(r => r.M && !r.M.none);
  const okey = r => r.side + ':' + r.staFrom.toFixed(3);

  // ---------- helpers ----------
  const f = (v, d) => v == null || !Number.isFinite(v) ? '' : Number(v).toFixed(d);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function opts() {
    const n = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
    return {
      cl: n($('optCl').value) || 0,
      minDepth: n($('optMinDepth').value) ?? 0.5,
      flatSlope: n($('optFlat').value) ?? 0.05,
      breakSlope: n($('optBreak').value) ?? 0.1,
      n: n($('optN').value) || 0.035,
      Q: { L: n($('optQL').value), M: n($('optQM').value), R: n($('optQR').value) },
      flow: $('optFlow').value,
      rat: { i: n($('optI').value), C: n($('optC').value), aPer100: n($('optA').value) }
    };
  }

  function normalDepth(r, Q) {
    if (!(Q > 0) || !(Math.abs(r.grade) > 0)) return null;
    const s = { shape: r.B > 0.01 ? 'trap' : 'v', B: r.B, Z1: r.Z1, Z2: r.Z2, S: Math.abs(r.grade), Dd: r.Dd };
    try { const nd = DT.normalDepth(s, { type: 'fixed', n: r.n }, Q); return Number.isFinite(nd.d) ? nd.d : null; } catch (_) { return null; }
  }

  // ---------- pipeline ----------
  function analyse() {
    const o = opts();
    state.results = X.extractAll(state.sections, o);
    for (const side of SIDES) {
      const list = X.reaches(state.results, side, o);
      list.forEach(function (r) { const ov = state.over[okey(r)]; if (ov) { r.Cin = ov.C; r.Ain = ov.A; } });
      X.rational(list, o.rat);
      X.runFlow(list, { qOf: run => state.runQ[rkey(side, run)] });
      list.forEach(function (r) {
        const Q = o.flow === 'rational' ? r.Qr : o.flow === 'manual' ? o.Q[side] : o.flow === 'run' ? r.Qrun : null;
        r.Q = Q > 0 ? Q : null; r.y = r.Q ? normalDepth(r, r.Q) : null;
      });
      state.reaches[side] = list;
    }
  }

  function load(text, name) {
    let res;
    try { res = P.parseReport(text, name); } catch (e) { return showStatus('<div class="err">Could not read this file: ' + esc(e.message) + '</div>'); }
    state.file = name; state.format = res.format; state.sections = res.sections; state.warnings = res.warnings; state.sel = 0; state.over = {}; state.runQ = {}; state.refit = true;
    if (!res.sections.length) {
      $('workspace').hidden = true;
      return showStatus('<strong>' + esc(name) + '</strong> read as ' + esc(res.format) + '. ' + res.warnings.map(w => '<div class="err">' + esc(w) + '</div>').join(''));
    }
    analyse();
    $('workspace').hidden = false;
    refreshAll();
  }

  function showStatus(html) { const el = $('status'); el.hidden = false; el.innerHTML = html; }

  function summary() {
    const s = state.sections, cnt = side => state.results.filter(r => r[side] && !r[side].none).length;
    const first = s[0].station, last = s[s.length - 1].station;
    const pts = s.reduce((a, b) => a + b.points.length, 0);
    let html = '<strong>' + esc(state.file) + '</strong> read as ' + esc(state.format) + ': ' + s.length + (s.length === 1 ? ' station (' : ' stations (') + P.formatStation(first) + ' to ' + P.formatStation(last) + '), ' + pts + ' points. ' +
      'Ditch found at ' + cnt('L') + ' stations on the left, ' + (cnt('M') ? cnt('M') + ' in the median' : 'none in the median') + ' and ' + cnt('R') + ' on the right.';
    html += state.warnings.map(w => '<div class="warn">' + esc(w) + '</div>').join('');
    if (!cnt('L') && !cnt('R') && !cnt('M')) {
      const reasons = {};
      state.results.forEach(r => SIDES.forEach(sd => { const d = r[sd]; if (d && d.none) reasons[d.reason] = (reasons[d.reason] || 0) + 1; }));
      const top = Object.keys(reasons).sort((a, b) => reasons[b] - reasons[a]).slice(0, 3).map(k => k + ' (' + reasons[k] + ')').join('; ');
      html += '<div class="err">No ditch was found at any station. Most common reasons: ' + esc(top) + '. Try a smaller minimum ditch depth or slope break under Detection settings, and step through the sections on the right to see what was read.</div>';
    }
    const sags = [];
    for (const side of SIDES) for (const run of state.reaches[side].runs || []) if (run.joins && run.id < run.joins) sags.push(SIDE_NAME[side] + ' ' + P.formatStation(run.outfall));
    const nd = side => { const k = (state.reaches[side].runs || []).length; return k + (k === 1 ? ' ditch' : ' ditches'); };
    const tot = SIDES.reduce((a, sd) => a + (state.reaches[sd].runs || []).length, 0);
    if (tot) html += '<div>Split at high and low points into ' + nd('L') + ' on the left, ' + (hasSide('M') ? nd('M') + ' in the median, ' : '') + nd('R') + ' on the right; each drains one way to its low point or outfall.</div>';
    if (sags.length) html += '<div class="warn">Low points (sags): ' + sags.join(', ') + '. Two ditches meet at each one, which needs an outfall or culvert.</div>';
    showStatus(html);
  }

  function refreshAll() {
    const mb = document.querySelector('.seg button[data-side="M"]'); mb.hidden = !hasSide('M');
    if (mb.hidden && state.side === 'M') { state.side = 'L'; document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x.dataset.side === 'L')); syncDitchQ(); }
    summary();
    const sl = $('staSlider'); sl.max = String(state.sections.length - 1); sl.value = String(state.sel);
    drawSection();
    drawTable();
    if (window.XS3D) { window.XS3D.render(state, Object.assign(view3dOpts(), { _refit: state.refit })); state.refit = false; }
  }

  // ---------- 2D section ----------
  function drawSection() {
    const sec = state.sections[state.sel], res = state.results[state.sel];
    if (!sec) return;
    $('secTitle').textContent = 'Section ' + P.formatStation(sec.station);
    const W = 640, H = 300, pad = { l: 46, r: 12, t: 14, b: 30 };
    const egPts = sec.eg || [];
    const xs = sec.points.map(p => p.off).concat(egPts.map(p => p.off)), zs = sec.points.map(p => p.z).concat(egPts.map(p => p.z));
    let x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
    const zr = Math.max(z1 - z0, 2); z0 -= zr * 0.12; z1 += zr * 0.2;
    const sx = v => pad.l + (v - x0) / Math.max(1e-6, x1 - x0) * (W - pad.l - pad.r);
    const sy = v => pad.t + (z1 - v) / (z1 - z0) * (H - pad.t - pad.b);
    const parts = [];
    // grid
    const zstep = niceStep((z1 - z0) / 5), xstep = niceStep((x1 - x0) / 8);
    for (let z = Math.ceil(z0 / zstep) * zstep; z <= z1; z += zstep) parts.push('<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + sy(z) + '" y2="' + sy(z) + '" stroke="#e6ebf1"/><text x="' + (pad.l - 4) + '" y="' + (sy(z) + 4) + '" font-size="10" text-anchor="end" fill="#667">' + z.toFixed(zstep < 1 ? 1 : 0) + '</text>');
    for (let x = Math.ceil(x0 / xstep) * xstep; x <= x1; x += xstep) parts.push('<line y1="' + pad.t + '" y2="' + (H - pad.b) + '" x1="' + sx(x) + '" x2="' + sx(x) + '" stroke="#eef1f5"/><text y="' + (H - pad.b + 14) + '" x="' + sx(x) + '" font-size="10" text-anchor="middle" fill="#667">' + x.toFixed(0) + '</text>');
    // water at design depth / full depth
    for (const side of SIDES) {
      const d = res[side]; if (!d || d.none) continue;
      const r = state.reaches[side].find(q => q.staFrom === sec.station) || state.reaches[side].find(q => q.staTo === sec.station);
      const depth = r && r.y != null ? Math.min(r.y, d.Dd) : null;
      parts.push(waterPoly(d.pts, d.fl + d.Dd, sx, sy, 'rgba(21,101,192,.10)', 'rgba(21,101,192,.35)', '4 3'));
      if (depth != null) parts.push(waterPoly(d.pts, d.fl + depth, sx, sy, 'rgba(21,101,192,.35)', '#1565c0', ''));
    }
    if (egPts.length) parts.push('<polyline fill="none" stroke="#8d6e63" stroke-width="1.5" stroke-dasharray="6 4" points="' + egPts.map(p => sx(p.off) + ',' + sy(p.z)).join(' ') + '"><title>Existing ground (from the report)</title></polyline>');
    // ground line
    // design line; ORD reports list each corridor's points separately, so only join points of the same corridor
    let run = [];
    const flushLine = () => { if (run.length > 1) parts.push('<polyline fill="none" stroke="#2f3b48" stroke-width="2" points="' + run.map(p => sx(p.off) + ',' + sy(p.z)).join(' ') + '"/>'); run = []; };
    sec.points.forEach(p => { if (run.length && (run[run.length - 1].corridor || '') !== (p.corridor || '')) flushLine(); run.push(p); });
    flushLine();
    for (const p of sec.points) parts.push('<circle cx="' + sx(p.off) + '" cy="' + sy(p.z) + '" r="2.4" fill="#2f3b48"><title>' + esc((p.name ? p.name + '  ' : '') + 'off ' + p.off.toFixed(2) + ', el ' + p.z.toFixed(3)) + '</title></circle>');
    // ditch annotations
    for (const side of SIDES) {
      const d = res[side]; if (!d || d.none) continue;
      const mk = (o, z, c, label, above) => '<circle cx="' + sx(o) + '" cy="' + sy(z) + '" r="5" fill="none" stroke="' + c + '" stroke-width="2"/><text x="' + sx(o) + '" y="' + (sy(z) + (above ? -9 : 17)) + '" font-size="10.5" font-weight="600" text-anchor="middle" fill="' + c + '">' + label + '</text>';
      parts.push(mk(d.foreTop.off, d.foreTop.z, '#c26a00', 'top', true));
      parts.push(mk(d.backTop.off, d.backTop.z, '#c26a00', 'top', true));
      parts.push(mk(d.flOff, d.fl, '#1565c0', 'FL ' + d.fl.toFixed(2), false));
      if (d.B > 0.01) parts.push('<line x1="' + sx(d.bottomL.off) + '" x2="' + sx(d.bottomR.off) + '" y1="' + (sy(d.fl) + 3) + '" y2="' + (sy(d.fl) + 3) + '" stroke="#1565c0" stroke-width="3"/>');
    }
    parts.push('<text x="' + (W - pad.r) + '" y="' + (H - 4) + '" font-size="10" text-anchor="end" fill="#667">offset (ft), left negative</text>');
    $('sectionSvg').innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Cross section">' + parts.join('') + '</svg>';
    // info
    const shown = SIDES.filter(hasSide);
    $('sectionInfo').classList.toggle('three', shown.length === 3);
    const info = shown.map(function (side) {
      const d = res[side], name = SIDE_NAME[side] + ' ditch';
      if (!d || d.none) return '<div><h3>' + name + '</h3><p class="none">No ditch: ' + esc(d ? d.reason : '') + '</p></div>';
      const rows = [['Found by', d.how], ['Flowline elev / offset', f(d.fl, 2) + ' / ' + f(d.flOff, 1)], ['Bottom width B', f(d.B, 2) + ' ft'],
        [side === 'M' ? 'Left slope Z1 (H:V)' : 'Foreslope Z1 (H:V)', f(d.Zfore, 2) + ':1'], [side === 'M' ? 'Right slope Z2 (H:V)' : 'Backslope Z2 (H:V)', f(d.Zback, 2) + ':1'],
        ['Depth at foreslope / backslope', f(d.dFore, 2) + ' / ' + f(d.dBack, 2) + ' ft'], ['Ditch depth Dd', f(d.Dd, 2) + ' ft (' + d.controls + ')'], ['Top width', f(d.topWidth, 1) + ' ft']];
      if (d.warn.length) rows.push(['Check', d.warn.join('; ')]);
      return '<div><h3>' + name + '</h3><table>' + rows.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table></div>';
    });
    $('sectionInfo').innerHTML = info.join('');
  }
  function waterPoly(pts, wl, sx, sy, fill, stroke, dash) {
    // clip the ditch cut section to the water level
    const poly = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      if (y1 < wl) poly.push([x1, y1]);
      if ((y1 < wl) !== (y2 < wl)) { const t = (wl - y1) / (y2 - y1); poly.push([x1 + t * (x2 - x1), wl]); }
    }
    const last = pts[pts.length - 1]; if (last[1] < wl) poly.push(last);
    if (poly.length < 3) return '';
    return '<polygon points="' + poly.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ') + '" fill="' + fill + '" stroke="' + stroke + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }
  function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }

  // ---------- reach table ----------
  function drawTable() {
    const list = state.reaches[state.side];
    const rat = $('optFlow').value === 'rational', byRun = $('optFlow').value === 'run';
    const storm = ($('optStorm').value || 'DESIGN').toUpperCase();
    // same columns and order as the station-by-station ditch template
    const groups = [['FROM', 3], ['TO', 3], ['', 1], ['DITCH SECTION', 3], ['', 4], [storm + ' DESIGN COMPUTATION', 6], ['', 3]]
      .concat(rat ? [['RATIONAL', 4]] : [], byRun ? [['DITCH FLOW', 2]] : [], [['CHECKS', 3]]);
    const head = [['STATION', '(FT)'], ['OFFSET', '(FT)'], ['F.L. ELEV', '(FT)'], ['STATION', '(FT)'], ['OFFSET', '(FT)'], ['F.L. ELEV', '(FT)'], ['LENGTH', '(FT)'],
      ['LEFT S.S.', '(X:1)'], ['BOTTOM WIDTH', '(FT)'], ['RIGHT S.S.', '(X:1)'], ['GRADE OF DITCH SECTION', '(FT/FT)'], ['DITCH DEPTH', '(FT)'], ['DITCH TOP WIDTH', '(FT)'], ["MANNING'S N-VALUE", ''],
      ['FLOW DEPTH', '(FT)'], ['CROSS SECTIONAL AREA', '(SF)'], ['WETTED PERIMETER', '(FT)'], ['HYDRAULIC RADIUS', '(FT)'], ['VELOCITY', '(FT/S)'], ['VELOCITY HEAD', '(FT)'],
      ['DESIGN FLOW (' + storm + ')', '(CFS)'], ['FULL FLOW CAPACITY', '(CFS)'], ['COMMENTS', '']]
      .concat(rat ? [['C', ''], ['AREA', '(AC)'], ['ΣA', '(AC)'], ['ΣC·A', '']] : [], byRun ? [['Q ADDED', '(CFS)'], ['LENGTH DRAINED', '(FT)']] : [], [['CAPACITY', ''], ['FREEBOARD', '(FT)'], ['NOTES', '']]);
    const ncol = head.length;
    const sel = state.sections[state.sel] ? state.sections[state.sel].station : null;
    const offTxt = o => o == null ? '' : Math.abs(o).toFixed(2) + "' " + (o < 0 ? 'Lt' : 'Rt');
    const td = (v, cls) => '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</td>';
    const rowHtml = function (r) {
      const i = list.indexOf(r), g = Math.abs(r.grade), y = r.y;
      // left / right side slopes looking up-station: the smaller offset is on the left
      const lss = state.side === 'L' ? r.Z2 : r.Z1, rss = state.side === 'L' ? r.Z1 : r.Z2;
      let A = null, Pw = null, Rh = null, V = null, fb = null;
      if (y != null && r.Q > 0) { A = r.B * y + 0.5 * (r.Z1 + r.Z2) * y * y; Pw = r.B + y * (Math.hypot(1, r.Z1) + Math.hypot(1, r.Z2)); Rh = A / Pw; V = r.Q / A; fb = r.Dd - y; }
      const qf = r.trap && r.trap.Q;
      const capOk = r.Q > 0 && qf != null ? qf >= r.Q : null;
      const fbc = fb != null ? (fb >= 0.5 - 1e-9 ? 'ok' : 'bad') : '';
      const inp = (k, v, d, ph) => '<td class="in"><input type="number" step="any" min="0" data-k="' + k + '" value="' + (r[k + 'in'] != null ? r[k + 'in'] : '') + '" placeholder="' + (v != null ? f(v, d) : ph) + '" aria-label="' + k + '"></td>';
      const cells = [
        td(P.formatStation(r.staFrom, 0), 'l'), td(offTxt(r.offFrom), 'l'), td(f(r.flFrom, 2)),
        td(P.formatStation(r.staTo, 0), 'l'), td(offTxt(r.offTo), 'l'), td(f(r.flTo, 2)),
        td(f(r.length, 2)), td(f(lss, 1)), td(f(r.B, 1)), td(f(rss, 1)),
        td(f(g * 100, 2) + '%', 'grade'), td(f(r.Dd, 2)), td(f(r.B + (r.Z1 + r.Z2) * r.Dd, 1)), td(f(r.n, 3)),
        td(f(y, 2), y != null ? 'depth' : ''), td(f(A, 2)), td(f(Pw, 2)), td(f(Rh, 2)), td(f(V, 2)), td(f(V != null ? V * V / 64.4 : null, 4)),
        td(f(r.Q, 1)), td(f(qf, 1), capOk == null ? '' : capOk ? 'ok' : 'bad'), td(r.n < 0.02 ? 'CONC' : 'GRASS', 'l lining')
      ];
      if (rat) cells.push(inp('C', r.C, 2, 'C'), inp('A', r.A, 2, 'ac'), td(f(r.sumA, 2)), td(f(r.sumCA, 2)));
      if (byRun) cells.push(td(f(r.Qshare, 2)), td(f(r.cumL, 1)));
      cells.push(td(capOk == null ? '' : capOk ? 'OK' : 'OVER', capOk == null ? '' : capOk ? 'ok' : 'bad'), td(f(fb, 2), fbc),
        td(esc('flows ' + r.flow + (r.note ? '; ' + r.note : '')), 'note'));
      return '<tr data-i="' + i + '"' + (r.staFrom === sel ? ' class="sel"' : '') + '>' + cells.join('') + '</tr>';
    };
    const parts = [];
    for (const run of list.runs || []) {
      const dir = run.dir > 0 ? 'flows up-station' : 'flows down-station';
      let txt = ditchName(state.side, run) + ': ' + P.formatStation(run.from) + ' to ' + P.formatStation(run.to) + ', ' + dir + ' to ' + run.outfallType + ' at ' + P.formatStation(run.outfall);
      if (rat && run.Qout != null) txt += ' · ΣA ' + f(run.sumA, 2) + ' ac, Q at outfall ' + f(run.Qout, 1) + ' cfs';
      if (byRun) txt += ' · ' + f(run.length, 0) + ' ft' + (run.Qtotal != null ? ', Q ' + f(run.Qtotal, 1) + ' cfs' : ', no Q typed yet');
      if (run.joins) {
        const o = list.runs.find(x => x.id === run.joins);
        if (rat && o && o.Qout != null && run.Qout != null && run.id < o.id) txt += ' · with ditch ' + o.id + ': ' + f(run.Qout + o.Qout, 1) + ' cfs reaches the sag';
        if (byRun && o && o.Qtotal != null && run.Qtotal != null && run.id < o.id) txt += ' · with ditch ' + o.id + ': ' + f(run.Qtotal + o.Qtotal, 1) + ' cfs reaches the sag';
      }
      parts.push('<tr class="runhead"><td class="l" colspan="' + ncol + '">' + esc(txt) + '</td></tr>');
      for (const r of run.reaches) parts.push(rowHtml(r));
    }
    $('reachTable').innerHTML = '<thead><tr class="grp">' + groups.map(gp => '<th colspan="' + gp[1] + '">' + esc(gp[0]) + '</th>').join('') + '</tr><tr>' +
      head.map(h => '<th>' + esc(h[0]) + '<span class="unit">' + esc(h[1]) + '</span></th>').join('') + '</tr></thead><tbody>' +
      (parts.join('') || '<tr><td class="l" colspan="' + ncol + '">No reaches on this side: fewer than two consecutive stations with a ditch.</td></tr>') + '</tbody>';
    drawDitchQs(list);
  }

  // one flow box per ditch (high point to low point) on the side on show
  function drawDitchQs(list) {
    const runs = list.runs || [];
    $('ditchQs').innerHTML = runs.length ? '<span class="ttl">Flow per ditch</span>' + runs.map(function (run) {
      const v = state.runQ[rkey(state.side, run)];
      return '<label class="ditchq"><span>' + esc(ditchName(state.side, run)) + ' <small>' + esc(P.formatStation(run.from, 0) + ' to ' + P.formatStation(run.to, 0) + ', ' + (/sag/.test(run.outfallType) ? 'low point ' : 'outfall ') + P.formatStation(run.outfall, 0)) + '</small></span>' +
        '<input type="number" step="any" min="0" data-run="' + run.id + '" value="' + (v != null ? v : '') + '" placeholder="cfs" aria-label="Q for ' + esc(ditchName(state.side, run)) + '"> cfs</label>';
    }).join('') : '';
  }
  $('ditchQs').addEventListener('change', e => {
    const ri = e.target.closest('input[data-run]'); if (!ri) return;
    const run = (state.reaches[state.side].runs || []).find(x => String(x.id) === ri.dataset.run); if (!run) return;
    const v = parseFloat(ri.value); state.runQ[rkey(state.side, run)] = Number.isFinite(v) && v >= 0 ? v : null;
    analyse(); refreshAll();
  });

  function select(i) {
    state.sel = Math.max(0, Math.min(state.sections.length - 1, i));
    $('staSlider').value = String(state.sel);
    drawSection(); drawTable();
    if (window.XS3D) window.XS3D.select(state.sel);
  }

  // ---------- export ----------
  function download(bytes, name, type) {
    const blob = new Blob([bytes], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function exportXlsx() {
    const o = opts();
    const bytes = R.build({ sections: state.sections, results: state.results, reachesL: state.reaches.L, reachesR: state.reaches.R, reachesM: state.reaches.M,
      meta: { file: state.file, n: o.n, storm: $('optStorm').value, date: new Date().toLocaleString(), flow: o.flow, rat: o.rat } });
    const base = (state.file || 'cross-sections').replace(/\.[^.]+$/, '');
    download(bytes, base + '-ditch-hydraulics.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }
  function toDitchTable() {
    const list = state.reaches[state.side];
    if (!list.length) return alert('No reaches on this side to send.');
    const name = SIDE_NAME[state.side];
    let existing = null;
    try { existing = JSON.parse(localStorage.getItem('ditch-table-v1') || 'null'); } catch (_) { /* ignore */ }
    if (existing && existing.rows && existing.rows.length && !M.isTableEmpty(existing.rows) &&
      !confirm('Replace the ' + existing.rows.length + ' rows now in Ditch Table with ' + list.length + ' ' + name.toLowerCase() + ' ditch reaches?')) return;
    const rows = list.map(function (r) {
      const row = Object.assign(M.emptyRow(), {
        staFrom: P.formatStation(r.staFrom, 0), staTo: P.formatStation(r.staTo, 0), offFrom: '', offTo: '',
        flFrom: +r.flFrom.toFixed(3), flTo: +r.flTo.toFixed(3), length: +r.length.toFixed(2),
        Z1: +r.Z1.toFixed(2), B: +r.B.toFixed(2), Z2: +r.Z2.toFixed(2), Dd: +r.Dd.toFixed(2), n: r.n,
        Q: r.Q > 0 ? r.Q : null, comment: name + ' ditch ' + r.run + ' from ORD XS' + (r.note ? ' — ' + r.note : '')
      });
      // Ditch Table needs grade > 0 in its flow direction; carry the magnitude as an override when it flows down-station
      if (r.grade < 0) { row.grade = Math.abs(r.grade); row.gradeOverride = true; }
      let out = M.computeRow(row);
      if (out.Q > 0) out = M.goalSeekRow(out);
      return out;
    });
    try {
      localStorage.setItem('ditch-table-v1', JSON.stringify({ stormLabel: $('optStorm').value || '5-YR', chainQn: false, rows }));
    } catch (e) { return alert('Could not save to Ditch Table: ' + e.message); }
    location.href = '../ditch-table/index.html';
  }

  function view3dOpts() { return { vex: +$('vex').value, lex: +$('lex').value, surf: $('showSurf').checked, onPick: select }; }

  // ---------- wiring ----------
  function readFile(file) {
    const fr = new FileReader();
    fr.onload = () => { let text; try { text = P.decodeBytes(new Uint8Array(fr.result)); } catch (e) { return showStatus('<div class="err">Could not read the file: ' + esc(e.message) + '</div>'); } load(text, file.name); };
    fr.onerror = () => showStatus('<div class="err">Could not read the file.</div>');
    fr.readAsArrayBuffer(file);
  }
  $('fileInput').addEventListener('change', e => { if (e.target.files[0]) readFile(e.target.files[0]); e.target.value = ''; });
  const dz = $('dropZone');
  ['dragenter', 'dragover'].forEach(t => document.addEventListener(t, e => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(t => document.addEventListener(t, e => { e.preventDefault(); if (t === 'drop' || e.target === document.documentElement) dz.classList.remove('drag'); }));
  document.addEventListener('drop', e => { const fl = e.dataTransfer && e.dataTransfer.files[0]; if (fl) readFile(fl); });
  $('loadExample').addEventListener('click', () => { if ($('optFlow').value === 'rational') { if (!$('optI').value) $('optI').value = '6'; if (!$('optA').value) $('optA').value = '0.5'; } load(window.XSExample.inroadsXml({ median: true }), 'example-divided-highway.xml'); });
  ['optCl', 'optMinDepth', 'optFlat', 'optBreak', 'optN', 'optQL', 'optQR', 'optQM', 'optFlow', 'optI', 'optC', 'optA'].forEach(id => $(id).addEventListener('change', () => { if (state.sections.length) { analyse(); refreshAll(); } }));
  $('staSlider').addEventListener('input', e => select(+e.target.value));
  $('prevSta').addEventListener('click', () => select(state.sel - 1));
  $('nextSta').addEventListener('click', () => select(state.sel + 1));
  document.addEventListener('keydown', e => {
    if (!state.sections.length || /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') select(state.sel - 1); else if (e.key === 'ArrowRight') select(state.sel + 1);
  });
  document.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', function () {
    document.querySelectorAll('.seg button').forEach(x => x.classList.toggle('on', x === b));
    state.side = b.dataset.side; syncDitchQ(); drawTable();
  }));
  $('reachTable').addEventListener('change', e => {
    const inp = e.target.closest('input[data-k]'); if (!inp) return;
    const r = state.reaches[state.side][+inp.closest('tr').dataset.i];
    const k = okey(r), v = parseFloat(inp.value), o = state.over[k] || (state.over[k] = {});
    o[inp.dataset.k] = Number.isFinite(v) ? v : null;
    analyse(); summary(); drawTable(); drawSection();
  });
  $('reachTable').addEventListener('click', e => {
    if (e.target.closest('input')) return;
    const tr = e.target.closest('tr[data-i]'); if (!tr) return;
    const r = state.reaches[state.side][+tr.dataset.i];
    const i = state.sections.findIndex(s => s.station === r.staFrom); if (i >= 0) select(i);
  });
  function flowMode() { const m = $('optFlow').value; document.querySelectorAll('[data-flow]').forEach(el => { el.hidden = el.dataset.flow.split(' ').indexOf(m) < 0; }); syncDitchQ(); }
  // the box above the reaches table edits the total Q of the ditch on show (same value as the settings box)
  function syncDitchQ() {
    $('ditchQLabel').textContent = 'Design Q, ' + (state.side === 'M' ? 'median' : SIDE_NAME[state.side].toLowerCase() + ' side');
    $('ditchQ').value = $('optQ' + state.side).value;
  }
  $('ditchQ').addEventListener('change', () => {
    const t = $('optQ' + state.side); t.value = $('ditchQ').value;
    t.dispatchEvent(new Event('change'));
  });
  ['optQL', 'optQR', 'optQM'].forEach(id => $(id).addEventListener('input', syncDitchQ));
  $('optFlow').addEventListener('change', flowMode); flowMode();
  $('exportXlsx').addEventListener('click', exportXlsx);
  $('toDitchTable').addEventListener('click', toDitchTable);
  ['vex', 'lex'].forEach(id => $(id).addEventListener('input', () => { $(id + 'Out').textContent = $(id).value; if (window.XS3D && state.sections.length) window.XS3D.render(state, view3dOpts()); }));
  $('showSurf').addEventListener('change', () => { if (window.XS3D && state.sections.length) window.XS3D.render(state, view3dOpts()); });
  window.addEventListener('xs3d-ready', () => { if (state.sections.length) { window.XS3D.render(state, Object.assign(view3dOpts(), { _refit: true })); state.refit = false; } });
  window.addEventListener('xs3d-failed', () => { $('view3d').innerHTML = '<p class="placeholder">The 3D view could not start here (it needs WebGL and the page served over http(s), not opened as a local file). The section view, table and Excel export still work.</p>'; });
  window.XSApp = { state, load, select };
})();
