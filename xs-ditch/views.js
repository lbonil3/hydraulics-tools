/* XS Ditch drawings as SVG strings: the cross section at one station and the flowline profile of one ditch line.
   Pure functions (no DOM), so the page, the printed report and the tests share them. */
(function (root) {
  'use strict';
  const req = n => (typeof require !== 'undefined' ? require(n) : null);
  const P = root.XSParse || req('./parse.js');
  const M = root.XSModel || req('./model.js');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = (v, d) => v == null || !Number.isFinite(v) ? '' : Number(v).toFixed(d);
  const r1 = v => Math.round(v * 10) / 10;
  function niceStep(raw) { if (!(raw > 0)) return 1; const p = Math.pow(10, Math.floor(Math.log10(raw))); const m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
  const C = { ink: '#2f3b48', grid: '#e3e9ef', grid2: '#eef2f5', label: '#5b6b78', fl: '#1565c0', top: '#b86200', water: '#1e88e5', fb: '#d98b00', over: '#c62828', eg: '#8d6e63', sel: '#0f2a3d', edit: '#7b1fa2', ok: '#2c7a4b' };
  const STATUS_COLOR = { ok: C.water, freeboard: C.fb, over: C.over, erodes: '#8e24aa' };

  function reachAt(list, station) {
    return (list || []).find(q => Math.abs(q.staFrom - station) < 1e-6) || (list || []).find(q => Math.abs(q.staTo - station) < 1e-6) || null;
  }
  function reachStatus(r) { return !r || r.y == null ? null : r.cap === 'OVER' ? 'over' : r.erodes ? 'erodes' : r.fbOk === false ? 'freeboard' : 'ok'; }

  function waterPoly(pts, wl) {
    const poly = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      if (y1 < wl) poly.push([x1, y1]);
      if ((y1 < wl) !== (y2 < wl)) { const t = (wl - y1) / (y2 - y1); poly.push([x1 + t * (x2 - x1), wl]); }
    }
    const last = pts[pts.length - 1]; if (last[1] < wl) poly.push(last);
    return poly.length >= 3 ? poly : null;
  }

  /** Cross section. o: {reaches:{L,M,R}, side (highlighted), pick: {side, a} (picking edges), W, H, compact} */
  function section(sec, res, o) {
    o = o || {};
    const W = o.W || 760, H = o.H || 340, pad = { l: 48, r: 14, t: 18, b: 32 };
    const eg = sec.eg || [];
    const xs = sec.points.map(p => p.off).concat(eg.map(p => p.off)), zs = sec.points.map(p => p.z).concat(eg.map(p => p.z));
    let x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
    const xr = Math.max(x1 - x0, 1); x0 -= xr * 0.01; x1 += xr * 0.01;
    const zr = Math.max(z1 - z0, 2); z0 -= zr * 0.14; z1 += zr * 0.22;
    const sx = v => r1(pad.l + (v - x0) / (x1 - x0) * (W - pad.l - pad.r));
    const sy = v => r1(pad.t + (z1 - v) / (z1 - z0) * (H - pad.t - pad.b));
    const out = [];
    const zstep = niceStep((z1 - z0) / 5), xstep = niceStep((x1 - x0) / 9);
    for (let z = Math.ceil(z0 / zstep) * zstep; z <= z1; z += zstep) out.push('<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + sy(z) + '" y2="' + sy(z) + '" stroke="' + C.grid + '"/><text x="' + (pad.l - 5) + '" y="' + (sy(z) + 3.5) + '" font-size="10" text-anchor="end" fill="' + C.label + '">' + z.toFixed(zstep < 1 ? 1 : 0) + '</text>');
    for (let x = Math.ceil(x0 / xstep) * xstep; x <= x1; x += xstep) out.push('<line y1="' + pad.t + '" y2="' + (H - pad.b) + '" x1="' + sx(x) + '" x2="' + sx(x) + '" stroke="' + C.grid2 + '"/><text y="' + (H - pad.b + 14) + '" x="' + sx(x) + '" font-size="10" text-anchor="middle" fill="' + C.label + '">' + (Math.abs(x) < 1e-9 ? 'CL' : Math.abs(x).toFixed(0) + (x < 0 ? ' L' : ' R')) + '</text>');
    const reaches = o.reaches || {};
    for (const side of M.SIDES) {
      const d = res && res[side]; if (!d || d.none || !d.pts) continue;
      const r = reachAt(reaches[side], sec.station), st = reachStatus(r);
      const full = waterPoly(d.pts, d.fl + d.Dd);
      if (full) out.push('<polygon points="' + full.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ') + '" fill="rgba(30,136,229,.07)" stroke="rgba(30,136,229,.35)" stroke-dasharray="4 3"><title>' + esc(M.SIDE_NAME[side] + ' ditch full depth ' + f(d.Dd, 2) + ' ft') + '</title></polygon>');
      if (r && r.y != null) {
        const wp = waterPoly(d.pts, d.fl + Math.min(r.y, d.Dd + 0.001));
        const col = STATUS_COLOR[st] || C.water;
        if (wp) out.push('<polygon points="' + wp.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ') + '" fill="' + col + '" fill-opacity=".38" stroke="' + col + '" stroke-width="1.5"><title>' + esc('Water at normal depth ' + f(r.y, 2) + ' ft, Q ' + f(r.Q, 1) + ' cfs') + '</title></polygon>');
      }
    }
    if (eg.length) out.push('<polyline fill="none" stroke="' + C.eg + '" stroke-width="1.4" stroke-dasharray="6 4" points="' + eg.map(p => sx(p.off) + ',' + sy(p.z)).join(' ') + '"><title>Existing ground (from the report)</title></polyline>');
    // design line: join only points of the same corridor (ORD lists each corridor separately)
    let run = [];
    const flush = () => { if (run.length > 1) out.push('<polyline fill="none" stroke="' + C.ink + '" stroke-width="2" stroke-linejoin="round" points="' + run.map(p => sx(p.off) + ',' + sy(p.z)).join(' ') + '"/>'); run = []; };
    sec.points.forEach(p => { if (run.length && (run[run.length - 1].corridor || '') !== (p.corridor || '')) flush(); run.push(p); });
    flush();
    // ditch annotations
    for (const side of M.SIDES) {
      const d = res && res[side]; if (!d || d.none) continue;
      const hi = o.side === side, col = d.edited ? C.edit : C.fl, w = hi ? 2.4 : 1.6;
      const mk = (x, z, c, label, above, anchor) => '<circle cx="' + sx(x) + '" cy="' + sy(z) + '" r="' + (hi ? 5.5 : 4.5) + '" fill="#fff" fill-opacity=".6" stroke="' + c + '" stroke-width="' + w + '"/>' + (label ? '<text x="' + sx(x) + '" y="' + (sy(z) + (above ? -9 : 17)) + '" font-size="10.5" font-weight="600" text-anchor="' + (anchor || 'middle') + '" fill="' + c + '">' + esc(label) + '</text>' : '');
      out.push(mk(d.foreTop.off, d.foreTop.z, C.top, o.compact ? '' : 'top', true));
      out.push(mk(d.backTop.off, d.backTop.z, C.top, o.compact ? '' : 'top', true));
      out.push(mk(d.flOff, d.fl, col, 'FL ' + d.fl.toFixed(2) + (d.edited ? ' ✎' : ''), false));
      if (d.B > 0.01 && d.bottomL) out.push('<line x1="' + sx(d.bottomL.off) + '" x2="' + sx(d.bottomR.off) + '" y1="' + (sy(d.fl) + 3) + '" y2="' + (sy(d.fl) + 3) + '" stroke="' + col + '" stroke-width="3"/>');
      if (!o.compact) {
        // slope labels at mid-slope, depth tick at the flowline
        const sl = (a, b, z) => { const mx = (sx(a.off) + sx(b.off)) / 2, my = (sy(a.z) + sy(b.z)) / 2; return '<text x="' + mx + '" y="' + (my - 4) + '" font-size="10" text-anchor="middle" fill="' + C.label + '" paint-order="stroke" stroke="#fff" stroke-width="3">' + f(z, 1) + ':1</text>'; };
        const bl = d.bottomL || { off: d.flOff, z: d.fl }, br = d.bottomR || { off: d.flOff, z: d.fl };
        const inner = Math.abs(d.foreTop.off - bl.off) < Math.abs(d.foreTop.off - br.off) ? bl : br, outer = inner === bl ? br : bl;
        out.push(sl(d.foreTop, inner, d.Zfore), sl(outer, d.backTop, d.Zback));
        const ytop = d.fl + d.Dd, xL = sx(d.flOff) + (side === 'L' ? -14 : 14);
        out.push('<line x1="' + xL + '" x2="' + xL + '" y1="' + sy(ytop) + '" y2="' + sy(d.fl) + '" stroke="' + C.label + '" stroke-width="1" marker-start="url(#tk)" marker-end="url(#tk)"/><text x="' + (xL + (side === 'L' ? -4 : 4)) + '" y="' + ((sy(ytop) + sy(d.fl)) / 2 + 3) + '" font-size="10" text-anchor="' + (side === 'L' ? 'end' : 'start') + '" fill="' + C.label + '" paint-order="stroke" stroke="#fff" stroke-width="3">Dd ' + f(d.Dd, 2) + '</text>');
      }
    }
    // points (clickable when picking edges)
    const pk = o.pick;
    for (const p of sec.points) {
      const isA = pk && pk.a != null && Math.abs(pk.a - p.off) < 1e-6;
      out.push('<circle class="pt' + (pk ? ' pickable' : '') + '" data-off="' + p.off + '" cx="' + sx(p.off) + '" cy="' + sy(p.z) + '" r="' + (pk ? 6 : 2.6) + '" fill="' + (isA ? C.edit : pk ? '#fff' : C.ink) + '" stroke="' + (pk ? C.edit : 'none') + '" stroke-width="2"><title>' + esc((p.name ? p.name + '  ' : '') + (p.corridor ? '[' + p.corridor + ']  ' : '') + 'offset ' + p.off.toFixed(2) + ', elev ' + p.z.toFixed(3)) + '</title></circle>');
    }
    out.push('<text x="' + (W - pad.r) + '" y="' + (H - 4) + '" font-size="10" text-anchor="end" fill="' + C.label + '">offset (ft) · elevation (ft)</text>');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Cross section at ' + esc(P.formatStation(sec.station)) + '" font-family="Barlow, system-ui, sans-serif">' +
      '<defs><marker id="tk" viewBox="0 0 10 2" refX="5" refY="1" markerWidth="10" markerHeight="2" orient="auto"><rect width="10" height="2" fill="' + C.label + '"/></marker></defs>' + out.join('') + '</svg>';
  }

  /** Flowline profile of one ditch line. o: {sel (station), issues (Map from review.byStation), W, H, sections}.
      Returns {svg, x0, x1, padL, padR, W} so the page can turn a click into a station. */
  function profile(model, side, o) {
    o = o || {};
    const W = o.W || 1200, H = o.H || 260, pad = { l: 52, r: 16, t: 22, b: 40 };
    const res = model.results, list = model.reaches[side] || [];
    const found = res.filter(r => r[side] && !r[side].none);
    if (!res.length) return { svg: '', x0: 0, x1: 1, padL: pad.l, padR: pad.r, W };
    const x0 = res[0].station, x1 = Math.max(res[res.length - 1].station, x0 + 1);
    const egAt = (sec, off) => {
      const e = sec && sec.eg; if (!e || e.length < 2) return null;
      for (let i = 0; i + 1 < e.length; i++) if (off >= e[i].off && off <= e[i + 1].off) { const t = (off - e[i].off) / Math.max(1e-9, e[i + 1].off - e[i].off); return e[i].z + t * (e[i + 1].z - e[i].z); }
      return null;
    };
    const zs = [];
    found.forEach(r => { const d = r[side]; zs.push(d.fl, d.fl + d.Dd); });
    const secs = o.sections || [];
    const egs = found.map(r => { const s = secs.find(q => q.station === r.station); return egAt(s, r[side].flOff); });
    egs.forEach(z => { if (z != null) zs.push(z); });
    if (!zs.length) return { svg: '<svg viewBox="0 0 ' + W + ' 60"><text x="12" y="34" font-size="13" fill="' + C.label + '">No ' + M.SIDE_NAME[side].toLowerCase() + ' ditch to profile.</text></svg>', x0, x1, padL: pad.l, padR: pad.r, W };
    let z0 = Math.min.apply(null, zs), z1 = Math.max.apply(null, zs);
    const zr = Math.max(z1 - z0, 1); z0 -= zr * 0.08; z1 += zr * 0.1;
    const sx = v => r1(pad.l + (v - x0) / (x1 - x0) * (W - pad.l - pad.r));
    const sy = v => r1(pad.t + (z1 - v) / (z1 - z0) * (H - pad.t - pad.b));
    const out = [];
    const zstep = niceStep((z1 - z0) / 5), xstep = niceStep((x1 - x0) / 10);
    for (let z = Math.ceil(z0 / zstep) * zstep; z <= z1; z += zstep) out.push('<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + sy(z) + '" y2="' + sy(z) + '" stroke="' + C.grid + '"/><text x="' + (pad.l - 5) + '" y="' + (sy(z) + 3.5) + '" font-size="10" text-anchor="end" fill="' + C.label + '">' + z.toFixed(zstep < 1 ? 1 : 0) + '</text>');
    for (let x = Math.ceil(x0 / xstep) * xstep; x <= x1 + 1e-6; x += xstep) out.push('<line y1="' + pad.t + '" y2="' + (H - pad.b) + '" x1="' + sx(x) + '" x2="' + sx(x) + '" stroke="' + C.grid2 + '"/><text y="' + (H - pad.b + 13) + '" x="' + sx(x) + '" font-size="10" text-anchor="middle" fill="' + C.label + '">' + P.formatStation(x, 0) + '</text>');
    // stretches where the ditch was found
    const segs = []; let cur = [];
    res.forEach(r => { const d = r[side]; if (d && !d.none) cur.push(r); else { if (cur.length) segs.push(cur); cur = []; } });
    if (cur.length) segs.push(cur);
    // ditch top band (FL to FL + Dd), then water, then the lines
    for (const sg of segs) {
      if (sg.length < 2) continue;
      const top = sg.map(r => sx(r.station) + ',' + sy(r[side].fl + r[side].Dd)), bot = sg.slice().reverse().map(r => sx(r.station) + ',' + sy(r[side].fl));
      out.push('<polygon points="' + top.concat(bot).join(' ') + '" fill="rgba(184,98,0,.07)"/>');
    }
    for (const r of list) {
      if (r.y == null) continue;
      const st = reachStatus(r), col = STATUS_COLOR[st] || C.water;
      const a = [sx(r.staFrom), sy(r.flFrom + r.y)], b = [sx(r.staTo), sy(r.flTo + r.y)];
      out.push('<polygon points="' + a.join(',') + ' ' + b.join(',') + ' ' + sx(r.staTo) + ',' + sy(r.flTo) + ' ' + sx(r.staFrom) + ',' + sy(r.flFrom) + '" fill="' + col + '" fill-opacity=".35"><title>' + esc(P.formatStation(r.staFrom) + ' to ' + P.formatStation(r.staTo) + ': Q ' + f(r.Q, 1) + ' cfs, depth ' + f(r.y, 2) + ' ft, freeboard ' + f(r.fb, 2) + ' ft' + (r.h ? ', V ' + f(r.h.V, 1) + ' ft/s, τ ' + f(r.h.tau, 2) + ' lb/ft²' : '')) + '</title></polygon>');
      out.push('<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="' + col + '" stroke-width="1.6"/>');
    }
    const eline = [];
    found.forEach((r, i) => { if (egs[i] != null) eline.push(sx(r.station) + ',' + sy(egs[i])); });
    if (eline.length > 1) out.push('<polyline fill="none" stroke="' + C.eg + '" stroke-width="1.3" stroke-dasharray="6 4" points="' + eline.join(' ') + '"><title>Existing ground at the flowline offset</title></polyline>');
    for (const sg of segs) {
      out.push('<polyline fill="none" stroke="' + C.top + '" stroke-width="1.3" stroke-dasharray="5 3" points="' + sg.map(r => sx(r.station) + ',' + sy(r[side].fl + r[side].Dd)).join(' ') + '"><title>Top of ditch (lower slope top)</title></polyline>');
      out.push('<polyline fill="none" stroke="' + C.fl + '" stroke-width="2.4" stroke-linejoin="round" points="' + sg.map(r => sx(r.station) + ',' + sy(r[side].fl)).join(' ') + '"/>');
    }
    // edited stations
    found.forEach(r => { if (r[side].edited) out.push('<circle cx="' + sx(r.station) + '" cy="' + sy(r[side].fl) + '" r="4" fill="' + C.edit + '"><title>' + esc('Edited by you at ' + P.formatStation(r.station)) + '</title></circle>'); });
    // ditches: name, flow arrow, outfall markers
    for (const run of list.runs || []) {
      const mid = (run.from + run.to) / 2, rr = run.reaches[Math.floor(run.reaches.length / 2)];
      if (!rr) continue;
      const yl = Math.min(sy(rr.flFrom + rr.Dd), sy(rr.flFrom)) - 16;
      out.push('<text x="' + sx(mid) + '" y="' + Math.max(pad.t + 10, yl) + '" font-size="11" font-weight="600" text-anchor="middle" fill="' + C.fl + '" paint-order="stroke" stroke="#fff" stroke-width="3">' + esc((run.customName || 'Ditch ' + run.id) + ' ' + (run.dir > 0 ? '→' : '←')) + '</text>');
      const ox = sx(run.outfall), oz = run.dir > 0 ? run.reaches[run.reaches.length - 1].flTo : run.reaches[0].flFrom;
      out.push('<path d="M' + (ox - 6) + ',' + (sy(oz) + 8) + ' L' + (ox + 6) + ',' + (sy(oz) + 8) + ' L' + ox + ',' + (sy(oz) + 1) + 'Z" fill="' + (run.joins ? C.over : C.fl) + '"><title>' + esc((run.joins ? 'Low point (sag)' : 'Outfall') + ' at ' + P.formatStation(run.outfall)) + '</title></path>');
    }
    // issue strip under the axis
    if (o.issues) {
      res.forEach(r => {
        const sev = o.issues.get(M.skey(r.station, side));
        if (sev) out.push('<rect x="' + (sx(r.station) - 2.5) + '" y="' + (H - pad.b + 19) + '" width="5" height="8" rx="1.5" fill="' + (sev === 'bad' ? C.over : sev === 'warn' ? C.fb : '#90a4ae') + '"/>');
      });
    }
    if (o.sel != null) out.push('<line x1="' + sx(o.sel) + '" x2="' + sx(o.sel) + '" y1="' + (pad.t - 8) + '" y2="' + (H - pad.b + 4) + '" stroke="' + C.sel + '" stroke-width="1.5"/><text x="' + sx(o.sel) + '" y="' + (pad.t - 10) + '" font-size="10.5" font-weight="700" text-anchor="middle" fill="' + C.sel + '">' + P.formatStation(o.sel) + '</text>');
    return { svg: '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + esc(M.SIDE_NAME[side]) + ' ditch flowline profile" font-family="Barlow, system-ui, sans-serif">' + out.join('') + '</svg>', x0, x1, padL: pad.l, padR: pad.r, W };
  }

  const API = { section, profile, reachAt, reachStatus, STATUS_COLOR, niceStep };
  if (typeof module !== 'undefined') module.exports = API; else root.XSViews = API;
})(typeof window !== 'undefined' ? window : globalThis);
