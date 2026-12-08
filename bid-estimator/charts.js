/* Inline SVG charts for the Bid Estimator (no external libraries). Pure string builders. */
(function (root) {
  'use strict';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function niceMoney(v) {
    if (v === 0) return '$0';
    if (v >= 1000) return '$' + (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k';
    if (v >= 10) return '$' + Math.round(v);
    return '$' + v.toFixed(v >= 1 ? 1 : 2);
  }
  function niceQty(v) {
    if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M';
    if (v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + 'k';
    return String(Math.round(v * 100) / 100);
  }
  function log10(x) { return Math.log(x) / Math.LN10; }
  function decadeTicks(lo, hi) {
    const out = [];
    for (let e = Math.floor(lo); e <= Math.ceil(hi); e++) {
      [1, 2, 5].forEach(function (m) { const v = m * Math.pow(10, e); if (log10(v) >= lo - 1e-9 && log10(v) <= hi + 1e-9) out.push(v); });
    }
    if (out.length > 7) return out.filter(function (v) { return Math.abs(log10(v) - Math.round(log10(v))) < 1e-9; });
    return out;
  }

  /**
   * Scatter of low-bid unit price vs quantity (log x; log y when prices span > 20x).
   * res: estimator result (obs, qty, low, mid, high, unit). houstonIdx: district index of Houston.
   */
  function scatter(res, houstonIdx, opts) {
    opts = opts || {};
    const W = opts.width || 560, H = opts.height || 260, L = 54, R = 14, T = 14, B = 40;
    const obs = res.obs || [];
    const qs = obs.map(function (o) { return o[0]; }).concat([res.qty]);
    const ps = obs.map(function (o) { return o[1]; }).concat([res.low, res.high]);
    let x0 = log10(Math.min.apply(null, qs)), x1 = log10(Math.max.apply(null, qs));
    if (x1 - x0 < 0.5) { x0 -= 0.25; x1 += 0.25; }
    const pad = (x1 - x0) * 0.06; x0 -= pad; x1 += pad;
    const pmin = Math.min.apply(null, ps), pmax = Math.max.apply(null, ps);
    const logY = pmax / Math.max(pmin, 1e-9) > 20;
    let y0, y1;
    if (logY) { y0 = log10(pmin) - 0.08; y1 = log10(pmax) + 0.08; } else { y0 = 0; y1 = pmax * 1.1; }
    const X = function (q) { return L + (log10(q) - x0) / (x1 - x0) * (W - L - R); };
    const Y = function (p) { const v = logY ? log10(Math.max(p, 1e-9)) : p; return T + (1 - (v - y0) / (y1 - y0)) * (H - T - B); };
    const s = [];
    s.push('<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc('Unit price vs quantity for ' + res.code + ': ' + obs.length + ' low bids, your quantity marked') + '">');
    // y grid
    let yt = [];
    if (logY) yt = decadeTicks(y0, y1);
    else { const step = Math.pow(10, Math.floor(log10(y1 / 4))); const m = [1, 2, 5, 10].find(function (k) { return y1 / (k * step) <= 5; }) * step; for (let v = 0; v <= y1; v += m) yt.push(v); }
    yt.forEach(function (v) {
      const y = Y(v).toFixed(1);
      s.push('<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text class="tick" x="' + (L - 6) + '" y="' + y + '" dy="4" text-anchor="end">' + niceMoney(v) + '</text>');
    });
    decadeTicks(x0, x1).forEach(function (v) {
      const x = X(v).toFixed(1);
      s.push('<line class="grid" x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (H - B) + '"/><text class="tick" x="' + x + '" y="' + (H - B + 15) + '" text-anchor="middle">' + niceQty(v) + '</text>');
    });
    // suggested range band (horizontal) and your-qty line
    s.push('<rect class="band" x="' + L + '" width="' + (W - L - R) + '" y="' + Y(res.high).toFixed(1) + '" height="' + Math.max(1, Y(res.low) - Y(res.high)).toFixed(1) + '"/>');
    s.push('<line class="mid" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(res.mid).toFixed(1) + '" y2="' + Y(res.mid).toFixed(1) + '"/>');
    // The quantity adjustment the estimator applied, drawn around your quantity (within 3x, the
    // "similar size" window its base price comes from): shows why a bigger or smaller job moves the price.
    const cv = adjustCurve(res);
    if (cv) {
      const lo = Math.max(res.qty / 3, Math.pow(10, x0)), hi = Math.min(res.qty * 3, Math.pow(10, x1));
      const pts = [];
      for (let i = 0; i <= 40; i++) { const q = lo * Math.pow(hi / lo, i / 40); pts.push(X(q).toFixed(1) + ',' + Y(cv(q)).toFixed(1)); }
      s.push('<polyline class="curve" fill="none" points="' + pts.join(' ') + '"><title>' + esc('Price vs quantity used for this estimate (slope ' + res.slope.toFixed(3) + ')') + '</title></polyline>');
    }
    const xq = X(res.qty).toFixed(1);
    s.push('<line class="yourq" x1="' + xq + '" x2="' + xq + '" y1="' + T + '" y2="' + (H - B) + '"/>');
    obs.forEach(function (o) {
      const h = o[5] === houstonIdx;
      if (o[9] > 0) {
        const cx = X(o[0]), cy = Y(o[1]);
        s.push('<rect class="pt flag" x="' + (cx - 5).toFixed(1) + '" y="' + (cy - 5).toFixed(1) + '" width="10" height="10" transform="rotate(45 ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')"><title>' + esc('Possibly unbalanced: ' + niceQty(o[0]) + ' ' + res.unit + ' @ $' + o[1] + ' (' + o[3] + ')') + '</title></rect>');
        return;
      }
      s.push('<circle class="pt' + (h ? ' hou' : '') + '" cx="' + X(o[0]).toFixed(1) + '" cy="' + Y(o[1]).toFixed(1) + '" r="' + (h ? 4.5 : 3.5) + '"><title>' + esc(niceQty(o[0]) + ' ' + res.unit + ' @ $' + o[1] + ' (' + o[3] + ')') + '</title></circle>');
    });
    const ym = Y(res.mid);
    s.push('<path class="you" d="M' + xq + ' ' + (ym - 7).toFixed(1) + 'l7 7-7 7-7-7z"/>');
    const lx = Number(xq) > W - 120 ? Number(xq) - 6 : Number(xq) + 6;
    s.push('<text class="lbl" x="' + lx + '" y="' + (T + 11) + '" text-anchor="' + (Number(xq) > W - 120 ? 'end' : 'start') + '">your qty ' + niceQty(res.qty) + '</text>');
    s.push('<text class="axis" x="' + ((L + W - R) / 2) + '" y="' + (H - 6) + '" text-anchor="middle">Quantity (' + esc(res.unit) + ', log scale)</text>');
    s.push('<text class="axis" transform="translate(12 ' + ((T + H - B) / 2) + ') rotate(-90)" text-anchor="middle">Low-bid $/' + esc(res.unit) + (logY ? ' (log)' : '') + '</text>');
    s.push('</svg>');
    return s.join('');
  }

  /** Price at quantity q using the same steps as estimate(): slope from the base at the typical quantity, then its caps and escalation. */
  function adjustCurve(res) {
    if (res.slope == null || !(res.anchorQty > 0) || !(res.base > 0)) return null;
    const f = res.escalation ? res.escalation.factor : 1;
    return function (q) {
      let a = res.base * Math.pow(q / res.anchorQty, res.slope);
      const lo = res.base * 0.75, hi = Math.min(res.base * 1.25, res.p90);
      if (a < lo) a = lo;
      if (a > Math.max(hi, res.base)) a = Math.max(hi, res.base);
      if (a > res.p90 && a > res.base) a = Math.max(res.base, res.p90);
      return a * f;
    };
  }

  /**
   * Price strip: every low bid on one price line, the suggested range shaded, the suggested price marked,
   * and the lowest, median and highest bids labeled in dollars. Replaces the box plot, which needs a
   * statistics key to read; this one reads like a ruler.
   */
  function strip(res, opts) {
    opts = opts || {};
    const W = opts.width || 560, H = 118, L = 16, R = 16, AX = 74;
    const obs = res.obs || [];
    const ps = obs.map(function (o) { return o[1]; });
    if (!ps.length) return '';
    const sorted = ps.slice().sort(function (a, b) { return a - b; });
    const lo = sorted[0], hi = sorted[sorted.length - 1];
    const med = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2;
    const all = ps.concat([res.low, res.high, res.mid]);
    const pmin = Math.min.apply(null, all), pmax = Math.max.apply(null, all);
    const logX = pmax / Math.max(pmin, 1e-9) > 20;
    const f = function (v) { return logX ? log10(Math.max(v, 1e-9)) : v; };
    const span = f(pmax) - f(pmin) || 1;
    const a = f(pmin) - span * 0.04, b = f(pmax) + span * 0.04;
    const X = function (v) { return L + (f(v) - a) / (b - a) * (W - L - R); };
    const s = ['<svg class="chart strip" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(obs.length + ' low-bid unit prices from ' + niceMoney(lo) + ' to ' + niceMoney(hi) + '; suggested ' + niceMoney(res.mid)) + '">'];
    s.push('<rect class="band" x="' + X(res.low).toFixed(1) + '" y="22" width="' + Math.max(2, X(res.high) - X(res.low)).toFixed(1) + '" height="' + (AX - 22) + '"/>');
    // stack dots that would overlap, like beads on a wire
    const cols = {};
    obs.slice().sort(function (p, q) { return p[1] - q[1]; }).forEach(function (o) {
      const x = X(o[1]), k = Math.round(x / 7);
      const n = cols[k] = (cols[k] || 0) + 1;
      const y = AX - 6 - (n - 1) * 7;
      if (o[9] > 0) s.push('<rect class="pt flag" x="' + (x - 3.5).toFixed(1) + '" y="' + (y - 3.5).toFixed(1) + '" width="7" height="7" transform="rotate(45 ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><title>' + esc('Possibly unbalanced: ' + niceMoney(o[1]) + ' (' + o[3] + ')') + '</title></rect>');
      else s.push('<circle class="pt' + (opts.houstonIdx != null && o[5] === opts.houstonIdx ? ' hou' : '') + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3"><title>' + esc(niceMoney(o[1]) + ' (' + o[3] + ')') + '</title></circle>');
    });
    s.push('<line class="axisline" x1="' + L + '" x2="' + (W - R) + '" y1="' + AX + '" y2="' + AX + '"/>');
    const xm = X(res.mid);
    s.push('<line class="mid" x1="' + xm.toFixed(1) + '" x2="' + xm.toFixed(1) + '" y1="18" y2="' + AX + '"/>');
    s.push('<path class="you" d="M' + xm.toFixed(1) + ' 18l-5-8h10z"/>');
    s.push('<text class="lbl" x="' + Math.min(Math.max(xm, L + 60), W - R - 60).toFixed(1) + '" y="9" text-anchor="middle">suggested ' + esc(niceMoney(res.mid)) + '</text>');
    // labeled ticks for lowest, median, highest; nudged apart so the words never overlap
    const marks = [[lo, 'lowest'], [med, 'median'], [hi, 'highest']].map(function (m) { return { v: m[0], w: m[1], x: X(m[0]) }; });
    const pos = marks.map(function (m) { return m.x; });
    const gap = 74;
    pos[0] = Math.max(pos[0], L + 30);
    for (let i = 1; i < 3; i++) pos[i] = Math.max(pos[i], pos[i - 1] + gap);
    pos[2] = Math.min(pos[2], W - R - 30);
    for (let i = 1; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - gap);
    marks.forEach(function (m, i) {
      if (i === 1 && sorted.length < 3) return;
      s.push('<line class="tickm" x1="' + m.x.toFixed(1) + '" x2="' + m.x.toFixed(1) + '" y1="' + AX + '" y2="' + (AX + 6) + '"/>');
      if (Math.abs(pos[i] - m.x) > 2) s.push('<line class="leader" x1="' + m.x.toFixed(1) + '" y1="' + (AX + 6) + '" x2="' + pos[i].toFixed(1) + '" y2="' + (AX + 12) + '"/>');
      s.push('<text class="tick" x="' + pos[i].toFixed(1) + '" y="' + (AX + 24) + '" text-anchor="middle">' + m.w + '</text><text class="val" x="' + pos[i].toFixed(1) + '" y="' + (AX + 38) + '" text-anchor="middle">' + esc(niceMoney(m.v)) + '</text>');
    });
    if (logX) s.push('<text class="tick" x="' + (W - R) + '" y="' + (H - 2) + '" text-anchor="end">log scale</text>');
    s.push('</svg>');
    return s.join('');
  }

  /**
   * Overview for the report: one bar per item for its amount, with a whisker from its low to its high
   * total. Sorted by amount, so the items that drive the cost and its uncertainty are on top.
   * rows: [{ code, desc, mid, low, high }] in dollars (totals, not unit prices).
   */
  function itemsChart(rows, opts) {
    opts = opts || {};
    rows = rows.filter(function (r) { return r.mid > 0; }).slice().sort(function (p, q) { return q.mid - p.mid; });
    if (!rows.length) return '';
    const W = opts.width || 640, rowH = 22, T = 8, B = 30, LBL = 92, R = 96;
    const H = T + rows.length * rowH + B;
    const max = Math.max.apply(null, rows.map(function (r) { return r.high; }));
    const step0 = Math.pow(10, Math.floor(log10(max / 4)));
    const stp = [1, 2, 5, 10].find(function (k) { return max / (k * step0) <= 5; }) * step0;
    const top = Math.ceil(max / stp) * stp;
    const X = function (v) { return LBL + v / top * (W - LBL - R); };
    const total = rows.reduce(function (t, r) { return t + r.mid; }, 0);
    const s = ['<svg class="chart items" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Amount of each item with its low-to-high range">'];
    for (let v = 0; v <= top + 1e-9; v += stp) {
      const x = X(v).toFixed(1);
      s.push('<line class="grid" x1="' + x + '" x2="' + x + '" y1="' + T + '" y2="' + (H - B) + '"/><text class="tick" x="' + x + '" y="' + (H - B + 14) + '" text-anchor="middle">' + niceMoney(v) + '</text>');
    }
    rows.forEach(function (r, i) {
      const y = T + i * rowH, cy = y + rowH / 2;
      s.push('<text class="code" x="' + (LBL - 8) + '" y="' + (cy + 4) + '" text-anchor="end">' + esc(r.code) + '</text>');
      s.push('<rect class="bar" x="' + X(0).toFixed(1) + '" y="' + (y + 5) + '" width="' + Math.max(1, X(r.mid) - X(0)).toFixed(1) + '" height="' + (rowH - 10) + '"><title>' + esc(r.code + ' ' + (r.desc || '') + ': ' + niceMoney(r.mid)) + '</title></rect>');
      s.push('<line class="whisk" x1="' + X(r.low).toFixed(1) + '" x2="' + X(r.high).toFixed(1) + '" y1="' + cy + '" y2="' + cy + '"/>');
      s.push('<line class="whisk" x1="' + X(r.low).toFixed(1) + '" x2="' + X(r.low).toFixed(1) + '" y1="' + (cy - 5) + '" y2="' + (cy + 5) + '"/><line class="whisk" x1="' + X(r.high).toFixed(1) + '" x2="' + X(r.high).toFixed(1) + '" y1="' + (cy - 5) + '" y2="' + (cy + 5) + '"/>');
      s.push('<text class="val" x="' + (W - R + 8) + '" y="' + (cy + 4) + '">' + Math.round(r.mid / total * 100) + '% of total</text>');
    });
    s.push('<text class="axis" x="' + ((LBL + W - R) / 2) + '" y="' + (H - 4) + '" text-anchor="middle">Amount (bar) and low-to-high range (whisker), dollars</text>');
    s.push('</svg>');
    return s.join('');
  }

  /** Box plot of low-bid unit prices (p10–p90 whiskers, IQR box, median) with all bids as dots and the suggestion marked. */
  function boxplot(res, opts) {
    opts = opts || {};
    const W = opts.width || 560, H = 88, L = 14, R = 14;
    const ps = (res.obs || []).map(function (o) { return o[1]; });
    const all = ps.concat([res.low, res.high]);
    const pmin = Math.min.apply(null, all), pmax = Math.max.apply(null, all);
    const logX = pmax / Math.max(pmin, 1e-9) > 20;
    const f = function (v) { return logX ? log10(Math.max(v, 1e-9)) : v; };
    const a = f(pmin) - (f(pmax) - f(pmin)) * 0.04 - (pmax === pmin ? 1 : 0), b = f(pmax) + (f(pmax) - f(pmin)) * 0.04 + (pmax === pmin ? 1 : 0);
    const X = function (v) { return L + (f(v) - a) / (b - a) * (W - L - R); };
    const s = ['<svg class="chart box" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc('Spread of ' + ps.length + ' low-bid unit prices') + '">'];
    s.push('<rect class="band" x="' + X(res.low).toFixed(1) + '" y="8" width="' + Math.max(1, X(res.high) - X(res.low)).toFixed(1) + '" height="50"/>');
    if (ps.length >= 3) {
      const yc = 33;
      s.push('<line class="whisk" x1="' + X(res.p10).toFixed(1) + '" x2="' + X(res.p90).toFixed(1) + '" y1="' + yc + '" y2="' + yc + '"/>');
      s.push('<rect class="iqr" x="' + X(res.p25).toFixed(1) + '" y="' + (yc - 12) + '" width="' + Math.max(1, X(res.p75) - X(res.p25)).toFixed(1) + '" height="24"/>');
      s.push('<line class="med" x1="' + X(res.p50).toFixed(1) + '" x2="' + X(res.p50).toFixed(1) + '" y1="' + (yc - 12) + '" y2="' + (yc + 12) + '"/>');
    }
    (res.obs || []).forEach(function (o, i) {
      if (o[9] > 0) s.push('<rect class="pt flag" x="' + (X(o[1]) - 3).toFixed(1) + '" y="' + (47 - (i % 3) * 3) + '" width="6" height="6"/>');
      else s.push('<circle class="pt" cx="' + X(o[1]).toFixed(1) + '" cy="' + (50 - (i % 3) * 3) + '" r="2.6"/>');
    });
    const xm = X(res.mid).toFixed(1);
    s.push('<path class="you" d="M' + xm + ' 4l6 7h-12z"/>');
    // axis ticks (log or linear), clamped inside the plot
    const ticks = logX ? decadeTicks(a, b) : (function () {
      const span = b - a, step0 = Math.pow(10, Math.floor(log10(span / 4)));
      const m = [1, 2, 5, 10].find(function (k) { return span / (k * step0) <= 5; }) * step0;
      const out = []; for (let v = Math.ceil(a / m) * m; v <= b; v += m) if (v >= 0) out.push(v); return out;
    })();
    s.push('<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="64" y2="64"/>');
    ticks.forEach(function (v) {
      const x = X(v);
      if (x < L - 0.5 || x > W - R + 0.5) return;
      s.push('<line class="grid" x1="' + x.toFixed(1) + '" x2="' + x.toFixed(1) + '" y1="64" y2="68"/><text class="tick" x="' + Math.min(Math.max(x, L + 14), W - R - 14).toFixed(1) + '" y="80" text-anchor="middle">' + niceMoney(v) + '</text>');
    });
    s.push('</svg>');
    return s.join('');
  }

  const api = { scatter: scatter, boxplot: boxplot, strip: strip, itemsChart: itemsChart, adjustCurve: adjustCurve };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BidEstimatorCharts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
