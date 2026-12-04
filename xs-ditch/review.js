/* XS Ditch review: what needs an engineer's eye, worst first.
   issues(model) -> [{id, sev: 'bad'|'warn'|'info', kind, side, station, staTo, ditch, title, detail, fixes}]
   diagnose(parse, model) -> import check lines [{level: 'ok'|'warn'|'bad'|'info', text}] and stats. */
(function (root) {
  'use strict';
  const req = n => (typeof require !== 'undefined' ? require(n) : null);
  const M = root.XSModel || req('./model.js');
  const P = root.XSParse || req('./parse.js');
  const fs = (v, d) => v == null || !Number.isFinite(v) ? '–' : Number(v).toFixed(d);
  const sta = v => P.formatStation(v, 2);
  const SEV = { bad: 0, warn: 1, info: 2 };

  /* Station-to-station jumps bigger than these usually mean the detection grabbed the wrong valley or edge. */
  const JUMP = { flOff: 8, B: 3, zRatio: 2.5, grade: 0.08 };

  function issues(model) {
    const st = model.settings, out = [];
    const push = o => { o.id = o.kind + ':' + o.side + ':' + (o.station != null ? o.station.toFixed(3) : '') + ':' + (o.staTo != null ? o.staTo.toFixed(3) : ''); out.push(o); };
    for (const side of M.SIDES) {
      const list = model.reaches[side] || [];
      const sn = M.SIDE_NAME[side].toLowerCase();
      const name = r => r.runName || M.SIDE_NAME[side] + ' ditch ' + r.run;
      // reach checks, grouped into one issue per stretch of a ditch with the same problem (worst reach carries the fix)
      const groups = [], open = {};
      let idx = -1;
      const add = (kind, r, score, make) => {
        const k = kind + ':' + r.run;
        let g = open[k];
        if (!g || g.idx !== idx - 1) { g = open[k] = { kind, list: [], worst: r, score, make, first: r.staFrom, last: r.staTo }; groups.push(g); }
        g.idx = idx; g.list.push(r); g.first = Math.min(g.first, r.staFrom); g.last = Math.max(g.last, r.staTo);
        if (score > g.score) { g.score = score; g.worst = r; }
      };
      for (const r of list) {
        idx++;
        if (r.cap === 'OVER') add('capacity', r, r.Q / Math.max(1e-6, r.Qfull), w => ({ sev: 'bad', title: name(w) + ' overflows', detail: 'Worst at ' + sta(w.staFrom) + ': Q ' + fs(w.Q, 1) + ' cfs is more than the full capacity ' + fs(w.Qfull, 1) + ' cfs (ditch depth ' + fs(w.Dd, 2) + ' ft, grade ' + fs(Math.abs(w.grade) * 100, 2) + '%).', fixes: M.fixes(w, st) }));
        else if (r.fbOk === false) add('freeboard', r, -r.fb, w => ({ sev: 'warn', title: name(w) + ': freeboard down to ' + fs(w.fb, 2) + ' ft', detail: 'Worst at ' + sta(w.staFrom) + ': flow depth ' + fs(w.y, 2) + ' ft in a ' + fs(w.Dd, 2) + ' ft deep ditch leaves less than the ' + st.fb + ' ft freeboard (HEC-15 2.3.4).', fixes: M.fixes(w, st) }));
        if (r.erodes) add('erosion', r, r.h.tau, w => { const lin = M.LININGS[w.lining]; return { sev: 'bad', title: name(w) + ' erodes the ' + lin.name.toLowerCase(), detail: 'Worst at ' + sta(w.staFrom) + ': shear τd = γ·y·S = ' + fs(w.h.tau, 2) + ' lb/ft² is above τp = ' + fs(lin.tp, 2) + ' lb/ft² (TxDOT HDM Ch. 7 Sec. 3). Velocity ' + fs(w.h.V, 1) + ' ft/s.', fixes: M.fixes(Object.assign({}, w, { cap: null, fbOk: true }), st) }; });
        if (r.h && r.h.Fr > 1 && r.cap !== 'OVER') add('supercritical', r, r.h.Fr, w => ({ sev: 'warn', title: name(w) + ' is supercritical (Fr up to ' + fs(w.h.Fr, 2) + ')', detail: 'HEC-15 2.3.4: steep channels should have freeboard equal to the flow depth. Worst at ' + sta(w.staFrom) + ': depth ' + fs(w.y, 2) + ' ft, freeboard ' + fs(w.fb, 2) + ' ft.', fixes: [] }));
        if (Math.abs(r.grade) < 0.001) add('flat', r, -Math.abs(r.grade), w => ({ sev: 'warn', title: name(w) + ' is nearly flat (' + fs(Math.abs(w.grade) * 100, 3) + '%)', detail: 'Grades under 0.1% pond. Check the profile, or add an outfall.', fixes: [] }));
      }
      for (const g of groups) {
        const o = g.make(g.worst);
        const n = g.list.length;
        if (n > 1) o.title += ' over ' + n + ' reaches';
        push(Object.assign(o, { kind: g.kind, side, station: g.first, staTo: g.last, ditch: g.worst.run, focus: g.worst.staFrom, count: n }));
      }
      for (const run of list.runs || []) {
        if (run.joins && run.id < run.joins) {
          const other = list.runs.find(o => o.id === run.joins);
          const q = (run.Qout || run.Qtotal || 0) + (other ? other.Qout || other.Qtotal || 0 : 0);
          const qq = (other && other.reaches) || [];
          const qMax = Math.max.apply(null, [0].concat(run.reaches.concat(qq).filter(r => r.Q > 0).map(r => r.Q)));
          push({ sev: 'info', kind: 'sag', side, station: run.outfall, ditch: run.id, title: M.SIDE_NAME[side] + ' low point at ' + sta(run.outfall), detail: (run.name || 'Ditch ' + run.id) + ' and ' + ((other && other.name) || 'ditch ' + run.joins) + ' meet here' + (q > 0 ? ', bringing ' + fs(q, 1) + ' cfs' : qMax > 0 ? ', bringing up to ' + fs(qMax, 1) + ' cfs per side' : '') + '. It needs an outfall, an inlet or a culvert.', fixes: [] });
        }
      }
      // detection: gaps and jumps between neighbouring stations
      const res = model.results;
      const shapeOpen = {};
      for (let i = 0; i < res.length; i++) {
        const d = res[i][side];
        if (!d) continue;
        if (d.none) {
          if (side === 'M') continue;
          if (d.excluded) continue;
          const before = res.slice(0, i).some(q => q[side] && !q[side].none), after = res.slice(i + 1).some(q => q[side] && !q[side].none);
          if (before && after) push({ sev: 'warn', kind: 'gap', side, station: res[i].station, title: 'No ' + sn + ' ditch found at ' + sta(res[i].station), detail: 'Found on both sides of this station but not here: ' + d.reason + '. The ditch is split here. Pick its edges on the section if there is one.', fixes: [{ kind: 'pick', text: 'Pick the ditch edges on the section' }] });
          continue;
        }
        if (d.warn && d.warn.length) {
          // one note per run of neighbouring stations with the same kind of shape note
          const kindOf = w => w.replace(/[0-9.]+/g, '#');
          const k0 = kindOf(d.warn[0]), prevIt = shapeOpen[side];
          if (prevIt && prevIt.kindKey === k0 && prevIt.lastIdx === i - 1) { prevIt.lastIdx = i; prevIt.staTo = res[i].station; prevIt.count++; prevIt.title = M.SIDE_NAME[side] + ' ditch, ' + prevIt.count + ' stations: ' + prevIt.base; prevIt.detail = prevIt.first + ' Last at ' + sta(res[i].station) + ': ' + d.warn.join('; ') + '.'; }
          else {
            const it = { sev: 'info', kind: 'shape', side, station: res[i].station, title: M.SIDE_NAME[side] + ' ditch at ' + sta(res[i].station) + ': ' + d.warn[0], detail: d.warn.join('; ') + '.', fixes: [], kindKey: k0, lastIdx: i, count: 1, base: d.warn[0].replace(/[0-9.]+ ft/, 'shallow').replace(/^only shallow deep$/, 'shallower than ' + st.minDepth + ' ft'), first: 'At ' + sta(res[i].station) + ': ' + d.warn.join('; ') + '.' };
            shapeOpen[side] = it; push(it);
          }
        }
        const p = i > 0 ? res[i - 1][side] : null;
        if (!p || p.none) continue;
        const L = res[i].station - res[i - 1].station, why = [];
        if (Math.abs(d.flOff - p.flOff) > JUMP.flOff) why.push('flowline moves ' + fs(Math.abs(d.flOff - p.flOff), 1) + ' ft sideways');
        if (Math.abs(d.B - p.B) > JUMP.B) why.push('bottom width ' + fs(p.B, 1) + ' → ' + fs(d.B, 1) + ' ft');
        const zr = (a, b) => Math.max(a, b) / Math.max(0.1, Math.min(a, b));
        if (zr(d.Zfore, p.Zfore) > JUMP.zRatio) why.push('foreslope ' + fs(p.Zfore, 1) + ':1 → ' + fs(d.Zfore, 1) + ':1');
        if (zr(d.Zback, p.Zback) > JUMP.zRatio) why.push('backslope ' + fs(p.Zback, 1) + ':1 → ' + fs(d.Zback, 1) + ':1');
        if (L > 0 && Math.abs(d.fl - p.fl) / L > JUMP.grade) why.push('flowline grade ' + fs(Math.abs(d.fl - p.fl) / L * 100, 1) + '%');
        if (why.length && !d.edited && !p.edited) push({ sev: 'warn', kind: 'jump', side, station: res[i].station, staTo: null, title: M.SIDE_NAME[side] + ' ditch changes abruptly at ' + sta(res[i].station), detail: 'From ' + sta(res[i - 1].station) + ': ' + why.join(', ') + '. Check that the right valley was picked.', fixes: [{ kind: 'pick', text: 'Compare with the previous station, then re-pick the edges if needed' }] });
        if (/^geometry/.test(d.how) && /named/.test(p.how || '')) push({ sev: 'info', kind: 'unnamed', side, station: res[i].station, title: M.SIDE_NAME[side] + ' ditch at ' + sta(res[i].station) + ' found by shape, not by point names', detail: 'The neighbouring station used named points (' + p.how + '). Here: ' + d.how + '.', fixes: [] });
      }
    }
    out.sort((a, b) => SEV[a.sev] - SEV[b.sev] || (a.station - b.station) || a.side.localeCompare(b.side));
    return out;
  }

  /** Worst issue severity at each station and side, for the station list and the profile. */
  function byStation(list, stations) {
    const map = new Map();
    for (const it of list) {
      const hit = it.staTo != null && stations ? stations.filter(s => s >= it.station - 1e-6 && s <= it.staTo + 1e-6) : [it.station];
      for (const s of hit) { const k = M.skey(s, it.side), cur = map.get(k); if (!cur || SEV[it.sev] < SEV[cur]) map.set(k, it.sev); }
    }
    return map;
  }

  function median(a) { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; }

  /** Import check: what was read, how complete it is, and how the ditches were found. */
  function diagnose(parse, model, meta) {
    const lines = [], secs = parse.sections, res = model ? model.results : [];
    const m = meta || {};
    if (!secs.length) {
      lines.push({ level: 'bad', text: 'No cross sections with offset and elevation points were found.' });
      parse.warnings.forEach(w => lines.push({ level: 'bad', text: w }));
      return { lines, stats: {} };
    }
    const nPts = secs.reduce((a, s) => a + s.points.length, 0);
    lines.push({ level: 'ok', text: 'Read as ' + parse.format + (m.ms != null ? ' in ' + (m.ms < 1000 ? Math.round(m.ms) + ' ms' : (m.ms / 1000).toFixed(1) + ' s') : '') + ': ' + secs.length + ' stations, ' + sta(secs[0].station) + ' to ' + sta(secs[secs.length - 1].station) + ', ' + nPts.toLocaleString() + ' points.' });
    const gaps = []; for (let i = 1; i < secs.length; i++) gaps.push(secs[i].station - secs[i - 1].station);
    if (gaps.length) {
      const mn = Math.min.apply(null, gaps), mx = Math.max.apply(null, gaps), md = median(gaps);
      const big = gaps.map((g, i) => [g, i]).filter(x => x[0] > md * 2.5 && x[0] - md > 10);
      lines.push({ level: big.length ? 'warn' : 'ok', text: 'Station spacing ' + (Math.abs(mx - mn) < 0.01 ? fs(md, 1) + ' ft throughout.' : fs(mn, 1) + ' to ' + fs(mx, 1) + ' ft (typical ' + fs(md, 1) + ' ft).') + (big.length ? ' Long gap' + (big.length > 1 ? 's' : '') + ' after ' + big.slice(0, 4).map(x => sta(secs[x[1]].station)).join(', ') + (big.length > 4 ? ' and ' + (big.length - 4) + ' more' : '') + ': reaches there are long and average the shape over it.' : '') });
    }
    const named = secs.filter(s => s.points.some(p => p.name)).length;
    lines.push({ level: named === secs.length ? 'ok' : named ? 'warn' : 'info', text: named === secs.length ? 'Every station has named points (flowline, hinge, backslope names are used first).' : named ? named + ' of ' + secs.length + ' stations have point names; the rest are found from shape only.' : 'No point names: ditches are found from the section shape only. Check a few stations by eye.' });
    const corridors = new Set(); secs.forEach(s => s.points.forEach(p => { if (p.corridor) corridors.add(p.corridor); }));
    if (corridors.size) lines.push({ level: 'info', text: 'Corridors: ' + Array.from(corridors).slice(0, 6).join(', ') + (corridors.size > 6 ? ' and ' + (corridors.size - 6) + ' more' : '') + '.' });
    if (secs.some(s => s.eg)) lines.push({ level: 'info', text: 'Existing ground is in the report and is drawn on the sections and profile.' });
    if (model) {
      for (const side of M.SIDES) {
        const found = res.filter(r => r[side] && !r[side].none), nm = found.filter(r => /named|picked/.test(r[side].how)).length;
        if (side === 'M' && !found.length) continue;
        const lvl = found.length === res.length ? 'ok' : found.length ? 'warn' : 'bad';
        const why = {};
        res.forEach(r => { const d = r[side]; if (d && d.none) why[d.reason] = (why[d.reason] || 0) + 1; });
        const top = Object.keys(why).sort((a, b) => why[b] - why[a])[0];
        const runs = (model.reaches[side].runs || []).length;
        lines.push({ level: lvl, text: M.SIDE_NAME[side] + ' ditch found at ' + found.length + ' of ' + res.length + ' stations' + (found.length ? ' (' + (nm === found.length ? 'all by point names' : nm ? nm + ' by names, ' + (found.length - nm) + ' by shape' : 'all by shape') + ')' : '') + (runs ? ', split into ' + runs + (runs === 1 ? ' ditch' : ' ditches') + ' at its high and low points' : '') + '.' + (top && found.length < res.length ? ' Missing: ' + top + ' (' + why[top] + ').' : '') });
      }
    }
    parse.warnings.forEach(w => { if (!/No point\/feature names/.test(w)) lines.push({ level: 'warn', text: w }); });
    return { lines, stats: { stations: secs.length, points: nPts, named } };
  }

  const API = { issues, byStation, diagnose, JUMP };
  if (typeof module !== 'undefined') module.exports = API; else root.XSReview = API;
})(typeof window !== 'undefined' ? window : globalThis);
