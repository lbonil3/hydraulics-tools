/* Pipe Size: page logic. Math lives in calc.js (PipeCalc). */
(function () {
  var P = window.PipeCalc;
  var KEY = 'ht-pipe-size-v1';
  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f = function (v, d) { return v == null || !isFinite(v) ? '–' : Number(v).toFixed(d == null ? 2 : d); };
  var money = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };
  var HDM = 'https://www.txdot.gov/manuals/des/hyd/';
  var REF = {
    'hdm-10-2': ['HDM Ch. 10, Sec. 2', HDM + 'chapter-10--storm-drains/section-2--preliminary-concept-development.html'],
    'hdm-10-7': ['HDM Ch. 10, Sec. 7', HDM + 'chapter-10--storm-drains/section-7--conduit-systems.html'],
    'hdm-6-2': ['HDM Ch. 6, Sec. 2', HDM + 'chapter-6--hydraulic-principles/section-2--flow-in-conduits.html']
  };
  var refLink = function (k) { var r = REF[k]; return r ? '<a href="' + r[1] + '" target="_blank" rel="noopener">' + r[0] + '</a>' : ''; };

  var EXAMPLE = [
    { name: 'P-1', to: 'P-2', Q: 6.5, Spct: 0.5, L: 280 },
    { name: 'P-2', to: 'P-4', Q: 11.8, Spct: 0.4, L: 300 },
    { name: 'P-3', to: 'P-4', Q: 4.2, Spct: 1.2, L: 120 },
    { name: 'P-4', to: 'P-5', Q: 19.5, Spct: 0.3, L: 350 },
    { name: 'P-5', to: '', Q: 31, Spct: 0.6, L: 220 }
  ];
  function defaults() {
    return { mat: 'rcp', n: 0.012, minIn: 18, maxRatio: 1, vMin: 3, vMax: 12, skipOdd: true, noShrink: true,
      runs: EXAMPLE.map(function (r) { return Object.assign({ force: null }, r); }), sel: 0 };
  }
  var S;
  try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || 'null') || {}); } catch (e) { S = defaults(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- bid prices from Bid Cost (TxDOT Item 464, RC pipe class III) ---------- */
  var PRICES = null, priceMeta = null;
  function loadPrices() {
    if (!window.fetch) return;
    fetch('../bid-cost/prices.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.rows) return;
      PRICES = {}; priceMeta = d.meta || {};
      d.rows.forEach(function (row) {
        var m = /^RC PIPE \(CL III\)\((\d+) IN\)$/.exec(row.description || '');
        if (!m || !/^464-7/.test(row.bid_code)) return;
        var size = +m[1], hn = row.houston_n || 0, sn = row.statewide_n || 0;
        var use = hn >= 3 ? { v: row.houston_med, where: 'Houston', n: hn } : sn > 0 ? { v: row.statewide_med, where: 'statewide', n: sn } : null;
        if (use) PRICES[size] = { code: row.bid_code, v: use.v, where: use.where, n: use.n };
      });
      renderAll();
    }).catch(function () {});
  }
  function price(Din) { return S.mat === 'rcp' && PRICES ? PRICES[Din] || null : null; }

  function opt() {
    return { n: +S.n, minIn: +S.minIn, maxRatio: +S.maxRatio, vMin: +S.vMin, vMax: +S.vMax,
      skip: S.skipOdd ? P.ODD : [], noShrink: !!S.noShrink };
  }
  function runsForCalc() {
    return S.runs.map(function (r) { return { name: r.name, to: r.to, Q: +r.Q, S: +r.Spct / 100, L: +r.L, force: r.force ? +r.force : null }; });
  }

  /* ---------- form ---------- */
  function initForm() {
    $('#mat').innerHTML = Object.keys(P.MATERIALS).map(function (k) { return '<option value="' + k + '">' + esc(P.MATERIALS[k].label) + '</option>'; }).join('');
    $('#minIn').innerHTML = [12, 15, 18, 24].map(function (d) { return '<option value="' + d + '">' + d + ' in</option>'; }).join('');
    syncForm();
    $('#mat').onchange = function () { S.mat = this.value; var m = P.MATERIALS[S.mat]; if (m.n) S.n = m.n; syncForm(); renderAll(); };
    $('#n').oninput = function () { var v = parseFloat(this.value); if (v > 0) { S.n = v; renderAll(); } };
    $('#minIn').onchange = function () { S.minIn = +this.value; renderAll(); };
    $('#maxRatio').onchange = function () { S.maxRatio = +this.value; renderAll(); };
    $('#skipOdd').onchange = function () { S.skipOdd = this.checked; renderAll(); };
    $('#noShrink').onchange = function () { S.noShrink = this.checked; renderAll(); };
    $('#vMin').oninput = function () { var v = parseFloat(this.value); if (v >= 0) { S.vMin = v; renderAll(); } };
    $('#vMax').oninput = function () { var v = parseFloat(this.value); if (v > 0) { S.vMax = v; renderAll(); } };
    $('#example').onclick = function () { var d = defaults(); S.runs = d.runs; S.sel = 0; buildRuns(); renderAll(); };
    $('#clear').onclick = function () { S.runs = [{ name: 'P-1', to: '', Q: '', Spct: '', L: '', force: null }]; S.sel = 0; buildRuns(); renderAll(); };
    $('#add').onclick = function () {
      var last = S.runs[S.runs.length - 1];
      S.runs.push({ name: 'P-' + (S.runs.length + 1), to: '', Q: last ? last.Q : '', Spct: last ? last.Spct : '', L: '', force: null });
      S.sel = S.runs.length - 1; buildRuns(); renderAll();
      var row = $('#runs tbody tr:last-child input[data-k="Q"]'); if (row) row.focus();
    };
  }
  function syncForm() {
    $('#mat').value = S.mat; $('#n').value = S.n; $('#minIn').value = S.minIn; $('#maxRatio').value = String(S.maxRatio);
    $('#skipOdd').checked = !!S.skipOdd; $('#noShrink').checked = !!S.noShrink; $('#vMin').value = S.vMin; $('#vMax').value = S.vMax;
    var m = P.MATERIALS[S.mat];
    $('#nNote').innerHTML = m.ref ? 'TxDOT value for this material (' + refLink(m.ref) + ').' + (S.mat === 'plastic' ? ' HDM gives 0.012 to 0.024 for plastic; use the higher end for corrugated.' : S.mat === 'cmp' ? ' HDM says 0.024 or greater.' : '') : 'Type the n for your pipe.';
  }

  /* ---------- runs table (inputs built once, results updated in place) ---------- */
  function buildRuns() {
    var h = '<thead><tr><th>Run</th><th>Flows into</th><th>Design Q (cfs)</th><th>Slope (%)</th><th>Length (ft)</th><th>Pipe size</th><th>Full</th><th>V (ft/s)</th><th>Checks</th><th>Cost</th><th></th></tr></thead><tbody>';
    S.runs.forEach(function (r, i) {
      h += '<tr data-i="' + i + '"><td><input class="nm" data-k="name" value="' + esc(r.name) + '" aria-label="Run name"></td>' +
        '<td><input class="nm" data-k="to" value="' + esc(r.to) + '" placeholder="outfall" aria-label="Flows into run"></td>' +
        '<td><input type="number" step="0.1" min="0" data-k="Q" value="' + esc(r.Q) + '" aria-label="Design flow, cfs"></td>' +
        '<td><input type="number" step="0.05" min="0" data-k="Spct" value="' + esc(r.Spct) + '" aria-label="Slope, percent"></td>' +
        '<td><input type="number" step="1" min="0" data-k="L" value="' + esc(r.L) + '" aria-label="Length, ft"></td>' +
        '<td class="size"><select data-k="force" aria-label="Pipe size"></select></td><td class="pf"></td><td class="v"></td><td class="ck"></td><td class="cost"></td>' +
        '<td><button type="button" class="del" title="Delete run" aria-label="Delete run">&times;</button></td></tr>';
    });
    $('#runs').innerHTML = h + '</tbody>';
  }
  function bindRuns() {
    var t = $('#runs');
    t.addEventListener('input', function (e) {
      var k = e.target.dataset.k, tr = e.target.closest('tr'); if (!k || !tr || k === 'force') return;
      var i = +tr.dataset.i; S.runs[i][k] = e.target.value; S.sel = i; renderAll();
    });
    t.addEventListener('change', function (e) {
      if (e.target.dataset.k !== 'force') return;
      var i = +e.target.closest('tr').dataset.i; S.runs[i].force = e.target.value ? +e.target.value : null; S.sel = i; renderAll();
    });
    t.addEventListener('focusin', function (e) { var tr = e.target.closest('tbody tr'); if (tr && +tr.dataset.i !== S.sel) { S.sel = +tr.dataset.i; renderAll(); } });
    t.addEventListener('click', function (e) {
      var tr = e.target.closest('tbody tr'); if (!tr) return;
      var i = +tr.dataset.i;
      if (e.target.classList.contains('del')) {
        S.runs.splice(i, 1); if (!S.runs.length) S.runs.push({ name: 'P-1', to: '', Q: '', Spct: '', L: '', force: null });
        S.sel = Math.min(S.sel, S.runs.length - 1); buildRuns(); renderAll(); return;
      }
      if (i !== S.sel) { S.sel = i; renderAll(); }
    });
  }

  function checksOf(res, o) {
    var c = res.chosen, out = [];
    if (res.err && !c) return [['bad', res.err]];
    if (res.err) out.push(['bad', res.err]);
    if (!c.fits) out.push(['bad', 'Too small: needs ' + f(res.run.Q, 1) + ' cfs, carries ' + f(c.cap, 1)]);
    if (c.belowMin) out.push(['bad', 'Below the ' + o.minIn + ' in minimum']);
    if (c.tooSlow) out.push(['warnc', 'Slow: ' + f(c.V, 1) + ' ft/s is under ' + o.vMin]);
    if (c.tooFast) out.push(['warnc', 'Fast: ' + f(c.V, 1) + ' ft/s is over ' + o.vMax]);
    if (res.shrinks) out.push(['bad', 'Flows into a smaller pipe (' + res.down.run.name + ')']);
    if (res.bumpedBy) out.push(['warnc', 'Upsized to match ' + res.bumpedBy + ' upstream']);
    if (res.toMissing) out.push(['warnc', 'No run named "' + res.run.to + '"']);
    if (res.forced && res.pick && c.Din !== res.pick.Din) out.push(['warnc', 'Size picked by hand (auto: ' + res.pick.Din + ' in)']);
    return out;
  }

  /* ---------- render ---------- */
  var RES = [];
  function renderAll() {
    save();
    var o = opt();
    RES = P.sizeNetwork(runsForCalc(), o);
    var total = 0, totalL = 0, priced = true;
    var trs = document.querySelectorAll('#runs tbody tr');
    RES.forEach(function (res, i) {
      var tr = trs[i]; if (!tr) return;
      tr.classList.toggle('on', i === S.sel);
      var c = res.chosen, sel = tr.querySelector('select');
      var auto = c && !res.forced ? 'Auto: ' + c.Din + ' in' : res.pick ? 'Auto (' + res.pick.Din + ' in)' : 'Auto';
      var opts = '<option value="">' + auto + '</option>' + P.SIZES.map(function (d) { return '<option value="' + d + '">' + d + ' in</option>'; }).join('');
      if (sel.__o !== opts) { sel.innerHTML = opts; sel.__o = opts; }
      sel.value = S.runs[i].force ? String(S.runs[i].force) : '';
      tr.querySelector('.pf').textContent = c && c.ratio != null ? f(c.ratio * 100, 0) + '%' : c ? 'over' : '';
      tr.querySelector('.v').textContent = c ? f(c.V, 1) : '';
      var ck = checksOf(res, o);
      tr.querySelector('.ck').innerHTML = !res.run.Q && !res.run.S ? '' : ck.length ? ck.map(function (x) { return '<div class="' + x[0] + '">' + esc(x[1]) + '</div>'; }).join('') : '<span class="ok">OK</span>';
      var p = c ? price(c.Din) : null, L = res.run.L;
      tr.querySelector('.cost').innerHTML = p && L > 0 ? money(p.v * L) : '';
      if (c && L > 0) { totalL += L; if (p) total += p.v * L; else priced = false; }
    });
    $('#totals').innerHTML = totalL ? f(totalL, 0) + ' ft of pipe' + (total ? ' · about ' + money(total) + (priced ? '' : ' (some sizes have no price)') : '') : '';
    renderDetail(RES[S.sel], o);
  }

  function renderDetail(res, o) {
    if (!res) return;
    var run = res.run, c = res.chosen;
    $('#selTitle').textContent = 'Run ' + (run.name || (S.sel + 1)) + (run.to ? ' → ' + run.to : ' → outfall');
    if (res.err && !c) {
      $('#summary').innerHTML = '<div class="flag">' + esc(res.err) + '</div>';
      if (window.HTChalk) HTChalk.eq($('#summary'), 'pseq', null);
      $('#xs').innerHTML = ''; $('#chart').innerHTML = ''; $('#sizes').innerHTML = ''; $('#explain').innerHTML = ''; refs(); return;
    }
    var p = price(c.Din);
    var k = function (l, v, u, sub, gov) { return '<div class="kpi' + (gov ? ' gov' : '') + '">' + l + '<b>' + v + ' ' + (u || '') + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>'; };
    $('#summary').innerHTML =
      k('Pipe size', c.Din, 'in', res.forced ? 'picked by hand' : res.bumpedBy ? 'upsized to match ' + esc(res.bumpedBy) : 'smallest that works', 1) +
      k('Needed diameter', f(res.Dreq * 12, 1), 'in', 'exact size flowing just full') +
      k('Capacity', f(c.cap, 1), 'cfs', f(run.Q / c.cap * 100, 0) + '% of it used') +
      k('Flow depth', c.yn != null ? f(c.yn, 2) : 'full', c.yn != null ? 'ft' : '', c.ratio != null ? f(c.ratio * 100, 0) + '% of the diameter' : 'pressure flow') +
      k('Velocity', f(c.V, 1), 'ft/s', c.tooSlow ? 'under ' + o.vMin + ' ft/s' : c.tooFast ? 'over ' + o.vMax + ' ft/s' : 'within ' + o.vMin + ' to ' + o.vMax) +
      (p ? k('Bid price', money(p.v), '/ LF', p.code + ', ' + p.where + ' median, ' + p.n + ' bids') : '');
    if (window.HTChalk) HTChalk.eq($('#summary'), 'pseq', [
      { cap: "Diameter that carries Q flowing just full (Manning's equation solved for D)", terms: ['D = (', { v: f(run.Q, 2), u: 'cfs', n: 'design flow Q', c: 'b' }, '×', { v: f(o.n, 3), n: "Manning's n", c: 'e' }, '÷ (0.4632 ×', { v: f(run.S, 4), sup: '0.5', n: 'slope S, ft/ft', c: 'g' }, '))', { v: '', sup: '3/8' }, '=', { v: f(res.Dreq * 12, 1), u: 'in', n: 'needed diameter', c: 'y' }, '→', { v: String(c.Din), u: 'in', n: 'next standard size', c: 'b' }] }
    ]);
    drawXS(c, run); drawChart(res, o); sizesTable(res, o); explain(res, o); refs();
  }

  function drawXS(c, run) {
    var cx = 180, cy = 150, R = 110, y = c.yn == null ? c.D : c.yn, wy = cy + R - (y / c.D) * 2 * R;
    var water = '';
    if (y >= c.D * 0.999) water = '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#9cc9f0"/>';
    else if (y > 0) {
      var half = Math.sqrt(Math.max(0, R * R - (wy - cy) * (wy - cy))), large = wy < cy ? 1 : 0;
      water = '<path d="M' + (cx - half) + ' ' + wy + ' A' + R + ' ' + R + ' 0 ' + large + ' 0 ' + (cx + half) + ' ' + wy + ' Z" fill="#9cc9f0"/>' +
        '<line x1="' + (cx - half) + '" y1="' + wy + '" x2="' + (cx + half) + '" y2="' + wy + '" stroke="#1f77b4" stroke-width="2"/>';
    }
    $('#xs').innerHTML = water +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="#333" stroke-width="5"/>' +
      '<line x1="' + (cx + R + 22) + '" y1="' + (cy - R) + '" x2="' + (cx + R + 22) + '" y2="' + (cy + R) + '" stroke="#555" stroke-width="1.5"/>' +
      '<text x="' + (cx + R + 28) + '" y="' + (cy + 4) + '" font-size="14" fill="#333">D</text>' +
      '<text x="' + cx + '" y="' + (cy - R - 12) + '" font-size="20" text-anchor="middle" fill="#1f4e79" font-weight="700">' + c.Din + ' in pipe</text>' +
      (c.yn != null ? '<text x="' + cx + '" y="' + Math.min(cy + R - 30, wy + 22) + '" font-size="14" text-anchor="middle" fill="#c0392b">depth ' + f(c.yn, 2) + ' ft (' + f(c.ratio * 100, 0) + '%)</text>'
        : '<text x="' + cx + '" y="' + (cy + 24) + '" font-size="14" text-anchor="middle" fill="#c0392b">flowing full</text>') +
      '<text x="' + cx + '" y="' + Math.min(cy + R - 12, Math.max(wy + 44, cy + 46)) + '" font-size="14" text-anchor="middle" fill="#2e8b57">V = ' + f(c.V, 1) + ' ft/s</text>' +
      '<text x="' + cx + '" y="292" font-size="13" text-anchor="middle" fill="#333">Q = ' + f(run.Q, 1) + ' cfs at ' + f(run.S * 100, 2) + '%</text>';
  }

  function drawChart(res, o) {
    var rows = res.rows.filter(function (r) { return !r.skipped && r.Din <= Math.max(48, res.chosen.Din + 18); });
    var W = 640, H = 300, L = 46, B = 250, T = 20, bw = (W - L - 10) / rows.length;
    var max = Math.max(res.run.Q * 1.3, rows[rows.length - 1].cap);
    var Y = function (q) { return B - (q / max) * (B - T); };
    var s = '<line x1="' + L + '" y1="' + B + '" x2="' + (W - 6) + '" y2="' + B + '" stroke="#333"/><line x1="' + L + '" y1="' + T + '" x2="' + L + '" y2="' + B + '" stroke="#333"/>';
    var step = max > 400 ? 100 : max > 150 ? 50 : max > 60 ? 20 : max > 25 ? 10 : 5;
    for (var g = step; g < max; g += step) s += '<line x1="' + L + '" y1="' + Y(g) + '" x2="' + (W - 6) + '" y2="' + Y(g) + '" stroke="#ccc" stroke-dasharray="3 4"/><text x="' + (L - 6) + '" y="' + (Y(g) + 4) + '" font-size="11" text-anchor="end" fill="#555">' + g + '</text>';
    rows.forEach(function (r, i) {
      var x = L + i * bw + bw * 0.15, w = bw * 0.7, on = r.Din === res.chosen.Din;
      var col = on ? '#1f77b4' : r.fits && !r.belowMin ? '#7fb3d5' : '#cfd8e3';
      s += '<rect x="' + x + '" y="' + Y(r.cap) + '" width="' + w + '" height="' + (B - Y(r.cap)) + '" fill="' + col + '"' + (on ? ' stroke="#1f4e79" stroke-width="2"' : '') + '/>' +
        '<text x="' + (x + w / 2) + '" y="' + (B + 15) + '" font-size="11" text-anchor="middle" fill="#333"' + (on ? ' font-weight="700"' : '') + '>' + r.Din + '</text>';
    });
    s += '<line x1="' + L + '" y1="' + Y(res.run.Q) + '" x2="' + (W - 6) + '" y2="' + Y(res.run.Q) + '" stroke="#c0392b" stroke-width="2.5"/>' +
      '<text x="' + (W - 8) + '" y="' + (Y(res.run.Q) - 6) + '" font-size="13" text-anchor="end" fill="#c0392b">design Q = ' + f(res.run.Q, 1) + ' cfs</text>' +
      '<text x="' + ((W + L) / 2) + '" y="' + (H - 12) + '" font-size="12" text-anchor="middle" fill="#555">pipe diameter (in)</text>' +
      '<text x="12" y="' + ((B + T) / 2) + '" font-size="12" text-anchor="middle" fill="#555" transform="rotate(-90 12 ' + ((B + T) / 2) + ')">capacity (cfs)</text>';
    $('#chart').innerHTML = s;
  }

  function sizesTable(res, o) {
    var h = '<table><thead><tr><th>Size</th><th>Capacity (cfs)</th><th>Full-flow V (ft/s)</th><th>Flow depth (ft)</th><th>Full</th><th>V at design Q (ft/s)</th><th>Bid price</th><th>Result</th></tr></thead><tbody>';
    res.rows.forEach(function (r) {
      var p = price(r.Din), why = r.skipped ? 'skipped (rarely bid)' : r.belowMin ? 'below the ' + o.minIn + ' in minimum' : !r.fits ? 'too small' : r.tooSlow ? 'carries it, slow' : r.tooFast ? 'carries it, fast' : 'carries it';
      h += '<tr class="' + (r.Din === res.chosen.Din ? 'pick' : '') + (r.skipped || r.belowMin ? ' off' : '') + '"><td>' + r.Din + ' in</td><td>' + f(r.cap, 1) + '</td><td>' + f(r.Vfull, 1) + '</td><td>' + (r.yn == null ? 'full' : f(r.yn, 2)) + '</td><td>' + (r.ratio == null ? '–' : f(r.ratio * 100, 0) + '%') + '</td><td>' + f(r.V, 1) + '</td><td>' + (p ? money(p.v) + '/LF' : '') + '</td><td class="' + (!r.fits || r.belowMin ? 'bad' : r.tooSlow || r.tooFast ? 'warnc' : 'ok') + '">' + why + (r.Din === res.chosen.Din ? ' ◀' : '') + '</td></tr>';
    });
    $('#sizes').innerHTML = h + '</tbody></table>';
  }

  function explain(res, o) {
    var run = res.run, c = res.chosen, depthTxt = o.maxRatio >= 1 ? 'just full' : f(o.maxRatio * 100, 0) + '% of the diameter';
    var steps = [
      'Design flow Q = ' + f(run.Q, 2) + ' cfs on a slope of ' + f(run.S * 100, 2) + '% (S = ' + f(run.S, 4) + ' ft/ft), n = ' + f(o.n, 3) + '.',
      "Manning's equation for a round pipe flowing full is Q = (1.486 / n) × A × R<sup>2/3</sup> × S<sup>1/2</sup>, with A = πD²/4 and R = D/4. Solved for D it gives D = (Q·n / (0.4632·√S))<sup>3/8</sup> = " + f(res.Dreq, 3) + ' ft = ' + f(res.Dreq * 12, 1) + ' in.',
      'Each standard size is checked with the water no higher than ' + depthTxt + '. The smallest size at or above ' + o.minIn + ' in that carries ' + f(run.Q, 1) + ' cfs is ' + (res.pick ? res.pick.Din + ' in (capacity ' + f(res.pick.cap, 1) + ' cfs)' : 'none of them') + '.' + (o.skip.length ? ' 21, 27 and 33 in are skipped because they are rarely bid.' : ''),
      res.bumpedBy ? 'Run ' + esc(res.bumpedBy) + ' flows into this run with a bigger pipe, so this run is raised to ' + c.Din + ' in.' : null,
      res.forced ? 'You picked ' + c.Din + ' in by hand.' : null,
      c.yn != null ? 'At the design flow the water runs ' + f(c.yn, 2) + ' ft deep (normal depth, ' + f(c.ratio * 100, 0) + '% of the diameter), so the velocity is Q / A = ' + f(c.V, 2) + ' ft/s.' : 'The pipe cannot carry the design flow without pressure; velocity shown is Q / full area = ' + f(c.V, 2) + ' ft/s.',
      'Velocity check: ' + f(c.V, 1) + ' ft/s ' + (c.tooSlow ? 'is under ' + o.vMin + ' ft/s, so sediment may settle. Try a steeper slope or plan for cleanout access.' : c.tooFast ? 'is over ' + o.vMax + ' ft/s. Consider a flatter slope, drop structures or stronger joints.' : 'is within ' + o.vMin + ' to ' + o.vMax + ' ft/s.'),
      'This sizes each pipe for uniform flow only. Still run the hydraulic grade line (structure losses, tailwater at the outfall) in your storm drain design software before final design.'
    ];
    $('#explain').innerHTML = '<ol>' + steps.filter(Boolean).map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</ol>';
  }

  function refs() {
    var pm = priceMeta ? ' Bid prices: TxDOT bid tabulations, low bidder, ' + esc(priceMeta.let_date_min) + ' to ' + esc(priceMeta.let_date_max) + ' lettings (Item 464 RC pipe, class III), the same data as Bid Cost. Houston median when Houston has 3 or more bids, otherwise statewide. Planning-level only; it is the pipe item alone, without excavation, bedding or structures.' : (S.mat === 'rcp' ? ' Bid prices show when the page is opened from the website.' : '');
    $('#refs').innerHTML = '<b>Sources:</b> Non-pressure design, 3 to about 12 ft/s, n = 0.012 RCP and 0.024+ CMP: ' + refLink('hdm-10-2') +
      '. 18 in minimum, and avoid a larger conduit discharging into a smaller one: ' + refLink('hdm-10-7') + '. Plastic pipe n range: ' + refLink('hdm-6-2') + '.' + pm +
      '<br>US customary units. Engineering aid — verify with your own judgment and the governing agency criteria.';
  }

  initForm(); buildRuns(); bindRuns(); renderAll(); loadPrices();
})();
