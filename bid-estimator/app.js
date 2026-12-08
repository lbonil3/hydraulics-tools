(function () {
  'use strict';
  const E = window.BidEstimator;
  const C = window.BidEstimatorCharts;
  const STORE = 'bidEstimator.items.v1';
  const SETTINGS = 'bidEstimator.settings.v1';
  const $ = function (id) { return document.getElementById(id); };
  const els = { search: $('codeSearch'), suggest: $('suggest'), picked: $('picked'), qty: $('qty'), qtyUnit: $('qtyUnit'),
    scope: $('scope'), add: $('addBtn'), msg: $('formMsg'), tab: $('tabWrap'), cards: $('cards'), meta: $('metaLine'), method: $('methodData') };
  let idx = null, itemInfo = null, ctx = null, houstonIdx = -1;
  const shards = Object.create(null); // item -> Promise<shard>
  const shardCache = Object.create(null); // item -> loaded shard
  let items = load();               // [{id, code, qty, scope}]
  const results = Object.create(null); // id -> estimate result
  let picked = null;                // index row
  let sugRows = [], sugActive = -1;
  let openId = null;
  let settings = (function () { try { return JSON.parse(localStorage.getItem(SETTINGS) || '{}') || {}; } catch (e) { return {}; } })();

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function load() { try { const a = JSON.parse(localStorage.getItem(STORE) || '[]'); return Array.isArray(a) ? a.filter(function (x) { return x && x.code; }) : []; } catch (e) { return []; } }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(items.map(function (i) { return { id: i.id, code: i.code, qty: i.qty, scope: i.scope, qtyUnit: i.qtyUnit || null, notes: i.notes || '' }; }))); } catch (e) { /* private mode */ } }
  function newId() { return 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function toast(t) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function copyText(text, label) {
    const done = function () { toast(label + ' copied'); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed — select the text manually'); }
      ta.remove();
    }
  }
  function itemOf(code) { return String(code).split('-')[0]; }
  function rowFor(code) { return idx ? idx.index.find(function (r) { return r[0] === code; }) : null; }
  function shard(code) {
    const it = itemOf(code);
    if (!shards[it]) {
      shards[it] = fetch('data/items/' + encodeURIComponent(it) + '.json').then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
      }).then(function (j) { shardCache[it] = j; return j; }).catch(function (e) { delete shards[it]; throw e; });
    }
    return shards[it];
  }

  // ---------- search ----------
  function renderSuggest() {
    const q = els.search.value;
    sugRows = idx ? E.search(idx.index, q, itemInfo, 25) : [];
    sugActive = sugRows.length ? 0 : -1;
    if (!q.trim() || !sugRows.length) {
      els.suggest.hidden = true; els.search.setAttribute('aria-expanded', 'false');
      if (q.trim() && idx) els.suggest.innerHTML = '';
      return;
    }
    els.suggest.innerHTML = sugRows.map(function (r, i) {
      return '<li role="option" id="sg' + i + '" data-i="' + i + '" aria-selected="' + (i === sugActive) + '"><span class="s-code">' + esc(r[0]) +
        '</span><span class="s-desc">' + esc(r[1]) + ' <small>(' + esc(r[2]) + ')</small></span><span class="s-n">' + r[3] + ' bids' + (r[4] ? ' · ' + r[4] + ' Hou' : '') + '</span></li>';
    }).join('');
    els.suggest.hidden = false; els.search.setAttribute('aria-expanded', 'true');
    els.search.setAttribute('aria-activedescendant', 'sg0');
  }
  function setActive(i) {
    sugActive = Math.max(0, Math.min(sugRows.length - 1, i));
    els.suggest.querySelectorAll('li').forEach(function (li, j) { li.setAttribute('aria-selected', String(j === sugActive)); if (j === sugActive) li.scrollIntoView({ block: 'nearest' }); });
    els.search.setAttribute('aria-activedescendant', 'sg' + sugActive);
  }
  function pick(r) {
    picked = r;
    els.search.value = r[0] + ' ' + r[1];
    els.suggest.hidden = true; els.search.setAttribute('aria-expanded', 'false');
    els.picked.textContent = r[0] + ' · ' + r[1] + ' · unit ' + r[2] + ' · ' + r[3] + ' low bids statewide, ' + r[4] + ' Houston';
    els.qtyUnit.textContent = '(' + r[2] + ')';
    const us = E.compatibleUnits(r[2]);
    $('qtyUnitSel').innerHTML = us.map(function (u) { return '<option' + (u === r[2] ? ' selected' : '') + '>' + esc(u) + '</option>'; }).join('');
    $('qtyUnitSel').hidden = us.length < 2;
    els.msg.textContent = '';
    els.qty.focus();
  }
  els.search.addEventListener('input', function () { picked = null; els.picked.textContent = ''; els.qtyUnit.textContent = ''; renderSuggest(); });
  els.search.addEventListener('keydown', function (ev) {
    if (els.suggest.hidden) { if (ev.key === 'Enter') { ev.preventDefault(); addFromForm(); } return; }
    if (ev.key === 'ArrowDown') { ev.preventDefault(); setActive(sugActive + 1); }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive(sugActive - 1); }
    else if (ev.key === 'Enter') { ev.preventDefault(); if (sugRows[sugActive]) pick(sugRows[sugActive]); }
    else if (ev.key === 'Escape') { els.suggest.hidden = true; els.search.setAttribute('aria-expanded', 'false'); }
  });
  els.suggest.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
  els.suggest.addEventListener('click', function (ev) {
    const li = ev.target.closest('li'); if (li) pick(sugRows[Number(li.getAttribute('data-i'))]);
  });
  els.search.addEventListener('blur', function () { setTimeout(function () { els.suggest.hidden = true; els.search.setAttribute('aria-expanded', 'false'); }, 150); });
  els.qty.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); addFromForm(); } });

  function addFromForm() {
    if (!picked) {
      const m = /^\s*(\d{3,4}-\d{4})\b/.exec(els.search.value);
      const r = m && rowFor(m[1]);
      if (r) picked = r;
      else if (sugRows.length === 1) picked = sugRows[0];
    }
    if (!picked) { els.msg.textContent = 'Pick a bid code from the list first.'; els.search.focus(); return; }
    const q = Number(els.qty.value);
    if (!(q > 0)) { els.msg.textContent = 'Enter a quantity greater than zero.'; els.qty.focus(); return; }
    const qu = $('qtyUnitSel').hidden ? picked[2] : $('qtyUnitSel').value;
    addItem(picked[0], q, els.scope.value, qu);
    $('qtyUnitSel').hidden = true;
    els.search.value = ''; els.qty.value = ''; els.picked.textContent = ''; els.qtyUnit.textContent = ''; picked = null;
    els.msg.textContent = '';
  }
  els.add.addEventListener('click', addFromForm);

  function addItem(code, qty, scope, qtyUnit) {
    const it = { id: newId(), code: code, qty: qty, scope: scope || 'auto' };
    if (qtyUnit) it.qtyUnit = qtyUnit;
    items.push(it); openId = it.id; save();
    return compute(it).then(function () {
      renderAll();
      const card = document.getElementById('card-' + it.id);
      if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function compute(it) {
    return shard(it.code).then(function (sh) {
      const e = sh.codes[it.code];
      results[it.id] = e ? E.estimate(Object.assign({ code: it.code, ptot_k: sh.ptot_k }, e), it.qty, ctx, { scope: it.scope, projectTotal: Number(settings.projectTotal) || 0, qtyUnit: it.qtyUnit || null, letDate: settings.letDate || null, annualPct: Number(settings.escPct) || 0 })
        : { ok: false, reason: 'Bid code ' + it.code + ' is not in the data.' };
    }).catch(function () { results[it.id] = { ok: false, reason: 'Could not load data for ' + it.code + '.' }; });
  }

  // ---------- render ----------
  function lineRows() { return items.map(function (it) { return E.lineRow(it, results[it.id]); }); }
  function unitCell(it, unit) {
    const us = E.compatibleUnits(unit);
    if (us.length < 2) return esc(unit);
    const cur = it.qtyUnit || unit;
    return '<select class="unit-in" aria-label="Unit for ' + esc(it.code) + ' quantity (bid in ' + esc(unit) + ')">' + us.map(function (u) { return '<option' + (u === cur ? ' selected' : '') + '>' + esc(u) + '</option>'; }).join('') + '</select>';
  }
  function renderTable() {
    if (!items.length) { els.tab.innerHTML = '<p class="empty-tab">No items yet. Search a bid code above, enter a quantity and press Add item.</p>'; return; }
    const rows = lineRows();
    let total = 0;
    const body = items.map(function (it, i) {
      const r = rows[i], res = results[it.id];
      total += r.extension || 0;
      return '<tr data-id="' + it.id + '"><td class="c-code code">' + esc(it.code) + '</td><td class="c-desc desc">' + esc(r.desc) + '</td><td class="c-unit">' + esc(r.unit) + '</td>' +
        '<td class="c-qty num"><input class="qty-in" type="number" inputmode="decimal" min="0" step="any" value="' + esc(it.qty) + '" aria-label="Quantity for ' + esc(it.code) + '"><span class="m-unit"> ' + esc(it.qtyUnit || r.unit) + '</span></td>' +
        '<td class="c-price num" data-k="Unit price"><b>' + E.fmtMoney(r.unit_price) + '</b></td>' +
        '<td class="c-range num" data-k="Range">' + (res && res.ok ? E.fmtMoney(r.low) + '–' + E.fmtMoney(r.high) : '—') + '</td>' +
        '<td class="c-ext num" data-k="Extension">' + E.fmtMoney(r.extension) + '</td>' +
        '<td class="c-conf">' + (res && res.ok ? '<span class="conf conf-' + res.confidence + '">' + res.confidence + '</span>' : esc(res ? res.reason : '…')) + '</td>' +
        '<td class="c-del"><button type="button" class="btn small ghost del" aria-label="Remove ' + esc(it.code) + '">✕</button></td></tr>';
    }).join('');
    els.tab.innerHTML = '<table class="bidtab"><thead><tr><th>Code</th><th>Description</th><th>Unit</th><th class="num">Qty</th><th class="num">Unit price</th><th class="num hide-sm">Range</th><th class="num">Extension</th><th>Conf.</th><th><span class="sr-only">Remove</span></th></tr></thead><tbody>' +
      body + '</tbody><tfoot><tr><td colspan="4" class="tot-l">Total (' + items.length + ' item' + (items.length === 1 ? '' : 's') + ')</td><td></td><td></td><td class="num tot">' + E.fmtMoney(total) + '</td><td colspan="2"></td></tr></tfoot></table>';
  }

  function statsTable(res) {
    const sw = res.stats;
    const row = function (k, v) { return '<tr><td>' + k + '</td><td>' + v + '</td></tr>'; };
    const f = E.fmtMoney;
    return '<table class="stats-table"><tbody>' +
      row('Bids / projects (' + esc(res.scopeLabel) + ')', sw.n + ' / ' + sw.n_projects) +
      row('Let dates', esc(sw.date_min + ' → ' + sw.date_max)) +
      row('Min · p10 · p25', f(sw.min) + ' · ' + f(sw.p10) + ' · ' + f(sw.p25)) +
      row('Median · mean · qty-weighted', f(sw.median) + ' · ' + f(sw.mean) + ' · ' + f(sw.wmean)) +
      row('p75 · p90 · max', f(sw.p75) + ' · ' + f(sw.p90) + ' · ' + f(sw.max)) +
      row('Quantity min · median · max', E.fmtQty(sw.qty_min) + ' · ' + E.fmtQty(sw.qty_median) + ' · ' + E.fmtQty(sw.qty_max) + ' ' + esc(res.unit)) +
      row('Bands small · medium · large (median, n)', [sw.bands.small, sw.bands.medium, sw.bands.large].map(function (b) { return f(b.median) + ' (' + b.n + ')'; }).join(' · ')) +
      row('Log-log fit slope · R² · p · n', sw.regression.slope == null ? '—' : sw.regression.slope + ' · ' + sw.regression.r2 + ' · ' + sw.regression.p + ' · ' + sw.regression.n + (sw.regression.significant ? '' : ' (not significant)')) +
      row('Engineer\'s estimate median · low/EE', sw.ee_n ? f(sw.ee_median) + ' · ' + Math.round(sw.low_to_ee_median * 100) + '%' : '—') +
      row('Price trend per year', sw.trend ? sw.trend.pct_per_year + '% (p=' + sw.trend.p + (sw.trend.significant ? '' : ', not significant') + ')' : 'too few bids') +
      row('Far outliers', String(sw.outliers)) +
      (res.flagStats.n ? row('Possibly unbalanced (flagged)', res.flagStats.n + ' of ' + res.flagStats.with.n) +
        row('With flagged: median · IQR · range', f(res.flagStats.with.median) + ' · ' + f(res.flagStats.with.p25) + '–' + f(res.flagStats.with.p75) + ' · ' + f(res.flagStats.with.min) + '–' + f(res.flagStats.with.max)) +
        row('Without flagged (info only)', res.flagStats.without ? f(res.flagStats.without.median) + ' · ' + f(res.flagStats.without.p25) + '–' + f(res.flagStats.without.p75) + ' · ' + f(res.flagStats.without.min) + '–' + f(res.flagStats.without.max) : '—') : '') +
      '</tbody></table>';
  }

  function bidsTable(res) {
    const rows = res.obs.slice().sort(function (a, b) { return b[0] - a[0]; });
    return '<div class="bids-wrap"><table class="bids-table"><thead><tr><th>Qty</th><th>Low bid</th><th class="l">Let</th><th class="l">County</th><th>Bidders</th><th>Avg all</th><th class="l">Flag</th></tr></thead><tbody>' +
      rows.map(function (o) {
        const fl = o[9] > 0;
        return '<tr' + (fl ? ' class="is-flag"' : '') + '><td>' + E.fmtQty(o[0]) + '</td><td>' + E.fmtMoney(o[1]) + '</td><td class="l">' + esc(o[3]) + '</td><td class="l">' + esc(ctx.counties[o[4]] || '') +
          '</td><td>' + (o[7] == null ? '—' : o[7]) + '</td><td>' + (o[8] == null ? '—' : E.fmtMoney(o[8])) + '</td><td class="l">' +
          (fl ? '<span class="flagb" title="' + esc(window.BidFlags.describe(o[9]).join('; ')) + '">Possibly unbalanced</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function relatedHtml(it, res) {
    const sh = shardCache[itemOf(it.code)];
    const e = sh && sh.codes[it.code];
    if (!e || !e.related || !e.related.length) return '';
    return '<div class="related"><h4>Often bid with <small>(from the bid data — not engineering advice)</small></h4><ul>' +
      e.related.map(function (r) {
        const row = rowFor(r[0]);
        const sq = r[3] > 0 ? E.roundPrice(res.qty * r[3]) : null;
        const sugQty = sq == null ? null : sq >= 10 ? Math.round(sq) : sq;
        return '<li><button type="button" class="btn small rel-add" data-code="' + esc(r[0]) + '"' + (sugQty ? ' data-qty="' + sugQty + '"' : '') + '>+ ' + esc(r[0]) + '</button> ' +
          '<span class="rel-desc">' + esc(row ? row[1] : '') + (row ? ' (' + esc(row[2]) + ')' : '') + '</span> ' +
          '<span class="rel-stat">co-occurs in ' + Math.round(r[1] * 100) + '% of projects (' + r[2] + ')' + (r[3] > 0 && row ? ' · qty typically ' + fmtRatio(r[3]) + ' this item' : '') + '</span></li>';
      }).join('') + '</ul></div>';
  }
  function fmtRatio(x) { return (x >= 10 ? Math.round(x) : x >= 1 ? x.toFixed(1) : x.toFixed(2)) + '×'; }

  /* The answer first: where the suggested price sits between low and high, then the arithmetic that produced it. */
  function term(cls, value, word, key, num) {
    return '<span class="be-t ' + cls + '"><b' + (key ? ' data-tw="' + key + '" data-num="' + num + '"' : '') + '>' + value + '</b><i>' + word + '</i></span>';
  }
  function op(sym) { return '<span class="be-op" aria-hidden="true">' + sym + '</span>'; }
  function heroHtml(res) {
    const f = E.fmtMoney, u = esc(res.unit);
    const span = res.high - res.low;
    const p = span > 0 ? Math.max(0, Math.min(100, (res.mid - res.low) / span * 100)) : 50;
    const line = '<div class="bc-nline be-nline" style="--p:' + p.toFixed(1) + '%">' +
      '<p class="bc-nline-cap">Likely range per ' + u + ', from ' + res.stats.n + ' low bid' + (res.stats.n === 1 ? '' : 's') + ' (' + res.neighbors + ' of similar size)</p>' +
      '<div class="bc-nline-top"><span class="bc-nline-typ">suggested <strong data-tw="mid" data-num="' + res.mid + '">' + f(res.mid) + '</strong></span></div>' +
      '<div class="bc-nline-axis"><i class="bc-nline-dot"></i></div>' +
      '<div class="bc-nline-ends"><span>low <strong data-tw="low" data-num="' + res.low + '">' + f(res.low) + '</strong><small>total ' + f(res.total.low) + '</small></span>' +
      '<span>high <strong data-tw="high" data-num="' + res.high + '">' + f(res.high) + '</strong><small>total ' + f(res.total.high) + '</small></span></div></div>';
    return '<div class="be-hero">' + line + '<div class="be-work">' + workRows(res).map(function (r) { return '<div class="be-eq">' + r + '</div>'; }).join('') + '</div></div>';
  }
  /** The arithmetic, one line per step. Only steps that really happened are shown, with the numbers the estimator used. */
  function workRows(res) {
    const f = E.fmtMoney, u = esc(res.unit);
    const factor = res.escalation ? res.escalation.factor : 1;
    const preEsc = res.adjusted / factor;
    const rows = [];
    if (res.slope != null && res.anchorQty > 0 && Math.abs(preEsc - res.base) > 1e-9) {
      const raw = res.base * Math.pow(res.qty / res.anchorQty, res.slope);
      const exact = Math.abs(raw - preEsc) <= Math.max(0.005, preEsc * 1e-6);
      rows.push(term('be-c-base', f(res.base), 'base price') + op('\u00d7') +
        '<span class="be-t be-c-qty"><b>(' + E.fmtQty(res.qty) + ' \u00f7 ' + E.fmtQty(res.anchorQty) + ')<sup>' + String(res.slope.toFixed(3)).replace('-', '\u2212') + '</sup></b><i>your quantity \u00f7 typical, to the slope</i></span>' +
        op(exact ? '=' : '\u2192') + term('be-c-price', f(preEsc), exact ? 'adjusted for quantity' : 'adjusted, held at the limit'));
    }
    if (res.escalation && Math.abs(factor - 1) > 1e-9) {
      rows.push(term('be-c-price', f(preEsc), 'before escalation') + op('\u00d7') + term('be-c-esc', factor.toFixed(3), 'escalation factor') + op('=') + term('be-c-price', f(res.adjusted), 'at your letting date'));
    }
    rows.push(term('be-c-qty', E.fmtQty(res.qty) + ' <small>' + u + '</small>', 'quantity') + op('\u00d7') + term('be-c-price', f(res.mid), Math.abs(res.mid - res.adjusted) > 0.005 ? 'suggested unit price, rounded' : 'suggested unit price') + op('=') +
      term('be-c-total', f(res.total.mid), 'total', 'total', res.total.mid));
    return rows;
  }

  function cardHtml(it) {
    const res = results[it.id];
    if (!res) return '';
    if (!res.ok) return '<article class="card" id="card-' + it.id + '"><h3>' + esc(it.code) + '</h3><p>' + esc(res.reason) + '</p></article>';
    const info = itemInfo && itemInfo.items ? itemInfo.items[itemOf(it.code)] : null;
    return '<article class="card" id="card-' + it.id + '" data-id="' + it.id + '">' +
      '<div class="card-head"><div><h3>' + esc(res.code) + ' · ' + esc(res.desc) + '</h3>' +
      '<p class="sub">' + (info ? 'Item ' + esc(itemOf(it.code)) + ' · ' + esc(info.title) + ' · ' : '') + E.fmtQty(res.qty) + ' ' + esc(res.unit) + ' · ' + esc(res.scopeLabel) + '</p></div>' +
      '<div><span class="conf conf-' + res.confidence + '">' + res.confidence + ' confidence</span>' + (res.extrapolated ? '<span class="extrap">Extrapolated beyond data</span>' : '') +
      (res.flagStats.n ? '<span class="flagb">' + res.flagStats.n + ' possibly unbalanced</span>' : '') + '</div></div>' +
      '<label class="notes-field">Notes <input class="notes-in" type="text" maxlength="300" placeholder="e.g. assumes boat access; check channel width" value="' + esc(it.notes || '') + '"></label>' +
      heroHtml(res) +
      (res.warnings.length ? '<ul class="warn">' + res.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') +
      '<div class="backup"><span class="lbl">Suggested wording for your backup</span><p class="sentence">' + esc(res.sentence) + '</p>' +
      '<button type="button" class="btn small copy-sentence">Copy backup sentence</button></div>' +
      '<ul class="comments">' + res.comments.map(function (c) { const i = c.indexOf(': '); return '<li>' + (i > 0 && i < 30 ? '<b>' + esc(c.slice(0, i)) + ':</b> ' + esc(c.slice(i + 2)) : esc(c)) + '</li>'; }).join('') + '</ul>' +
      '<div class="charts"><div>' + C.scatter(res, houstonIdx, chartOpts()) +
      '<p class="legend"><i class="lg-pt"></i>low bid <i class="lg-hou"></i>Houston <i class="lg-band"></i>suggested range <i class="lg-you"></i>your qty / suggested' + (C.adjustCurve(res) ? ' <i class="lg-curve"></i>price vs quantity used' : '') + (res.flagStats.n ? ' <i class="lg-flag"></i>possibly unbalanced (kept)' : '') + '</p></div>' +
      '<div>' + C.strip(res, Object.assign({ houstonIdx: houstonIdx }, chartOpts())) + '<p class="legend">Every low bid on one price line. Shaded = suggested range ' + E.fmtMoney(res.low) + '–' + E.fmtMoney(res.high) + '; half of the bids fall between ' + E.fmtMoney(res.p25) + ' and ' + E.fmtMoney(res.p75) + '.</p>' +
      relatedHtml(it, res) +
      '<details class="more"><summary>Statistics</summary>' + statsTable(res) + '</details>' +
      '<details class="more"><summary>All ' + res.obs.length + ' low bids' + (res.flagStats.n ? ' (' + res.flagStats.n + ' flagged)' : '') + '</summary>' + bidsTable(res) + '</details></div></div>' +
      '</article>';
  }
  function chartOpts() { return window.innerWidth < 700 ? { width: 360, height: 240 } : { width: 560, height: 260 }; }
  function renderCards() {
    const html = items.slice().reverse().map(cardHtml).join('');
    // motion.js (optional) glides charts and numbers from the old values to the new ones.
    if (window.BidEstimatorMotion) window.BidEstimatorMotion.render(els.cards, html);
    else els.cards.innerHTML = html;
  }
  function renderAll() { renderTable(); renderCards(); }

  els.tab.addEventListener('change', function (ev) {
    const us = ev.target.closest('.unit-in');
    if (us) {
      const it0 = items.find(function (x) { return x.id === us.closest('tr').getAttribute('data-id'); });
      if (it0) { it0.qtyUnit = us.value; save(); compute(it0).then(renderAll); }
      return;
    }
    const inp = ev.target.closest('.qty-in'); if (!inp) return;
    const tr = inp.closest('tr'); const it = items.find(function (x) { return x.id === tr.getAttribute('data-id'); });
    const q = Number(inp.value);
    if (!it || !(q > 0)) { inp.value = it ? it.qty : ''; return; }
    it.qty = q; save(); compute(it).then(renderAll);
  });
  els.tab.addEventListener('click', function (ev) {
    const del = ev.target.closest('.del'); if (!del) return;
    const id = del.closest('tr').getAttribute('data-id');
    items = items.filter(function (x) { return x.id !== id; }); delete results[id]; save(); renderAll();
  });
  els.cards.addEventListener('change', function (ev) {
    const n = ev.target.closest('.notes-in'); if (!n) return;
    const it = items.find(function (x) { return x.id === n.closest('.card').getAttribute('data-id'); });
    if (!it) return;
    it.notes = n.value.trim(); save(); renderTable();
  });
  els.cards.addEventListener('click', function (ev) {
    const ra = ev.target.closest('.rel-add');
    if (ra) {
      const r = rowFor(ra.getAttribute('data-code'));
      if (!r) return;
      pick(r);
      if (ra.getAttribute('data-qty')) {
        els.qty.value = ra.getAttribute('data-qty');
        els.msg.textContent = 'Quantity pre-filled from the typical ratio in the data — check it, then press Add item.';
      }
      document.getElementById('addTitle').scrollIntoView({ behavior: 'smooth', block: 'start' });
      els.qty.focus({ preventScroll: true });
      return;
    }
    const b = ev.target.closest('.copy-sentence'); if (!b) return;
    const res = results[b.closest('.card').getAttribute('data-id')];
    if (res && res.ok) copyText(res.sentence, 'Backup sentence');
  });
  $('copyTable').addEventListener('click', function () {
    if (!items.length) return toast('Nothing to copy yet');
    copyText(E.toTSV(lineRows()), 'Table');
  });
  $('downloadCsv').addEventListener('click', function () {
    if (!items.length) return toast('Nothing to export yet');
    const blob = new Blob(['\ufeff' + E.toCSV(lineRows())], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'bid-estimate-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  /* ---------- printed report ----------
     Page 1 answers "how much": the total, the likely range of the total, and one line per item.
     Then one block per item shows how its price was set (the same arithmetic as the card on screen)
     and the backup sentence to paste into an estimate. Plots follow in the appendix. */
  function stageLabel(v) {
    return { planning: 'Planning-level cost estimate', '30': '30% cost estimate', '60': '60% cost estimate', '90': '90% cost estimate', pse: 'Final PS&E cost estimate' }[v || '30'] || '30% cost estimate';
  }
  function escNote() {
    const nh = ctx && ctx.nhcci && ctx.nhcci.rows && ctx.nhcci.rows.length ? ctx.nhcci.rows[ctx.nhcci.rows.length - 1][0] : 'the latest published quarter';
    const rate = Number(settings.escPct) || 0;
    return '<p class="ps-fn"><sup>*</sup> <b>How escalation works.</b> ' + (settings.letDate
      ? 'Each unit price is moved from the middle let date of the bids used for that item to the letting date (' + esc(settings.letDate) + '). ' +
        'Factor = (NHCCI at the letting quarter, or at ' + esc(nh) + ' if later ÷ NHCCI at the bids\' middle quarter) × (1 + ' + rate + '%)<sup>years after ' + esc(nh) + '</sup>. ' +
        'NHCCI is FHWA\'s National Highway Construction Cost Index (seasonally adjusted), which tracks actual highway construction cost changes nationwide and is published quarterly. ' +
        'The ' + rate + '%/yr covers only the time after the latest published quarter and is an assumption entered by the estimator. Each item can have a slightly different factor because its bids have a different middle date; the factor is shown in each item\'s price derivation.'
      : 'No letting date was entered, so prices are not escalated and reflect costs at the time of the bids.') + '</p>';
  }
  function confWords(conf, n) {
    const parts = [['High', conf.High], ['Medium', conf.Medium], ['Low', conf.Low]].filter(function (c) { return c[1]; });
    if (!parts.length) return '—';
    if (parts.length === 1) return parts[0][0] + (n > 1 ? ' on all ' + n + ' items' : '');
    return parts.map(function (c) { return c[1] + ' ' + c[0].toLowerCase(); }).join(', ');
  }
  function lowShare(rows, total) {
    const low = rows.filter(function (r) { return r.confidence === 'Low'; }).reduce(function (t, r) { return t + r.extension; }, 0);
    if (!low) return 'no part of the total rests on Low-confidence prices';
    return E.fmtMoney(low) + ' (' + Math.round(low / total * 100) + '% of the total) rests on Low-confidence prices';
  }
  function printHtml() {
    const withAppx = !$('printAppx') || $('printAppx').checked;
    const rows = lineRows();
    const f = E.fmtMoney;
    const m = idx ? idx.meta : {};
    const okRows = rows.filter(function (r) { return r.extension != null; });
    const total = okRows.reduce(function (t, r) { return t + r.extension; }, 0);
    const totLow = okRows.reduce(function (t, r) { return t + r.low * r.qty; }, 0);
    const totHigh = okRows.reduce(function (t, r) { return t + r.high * r.qty; }, 0);
    const conf = { High: 0, Medium: 0, Low: 0 };
    okRows.forEach(function (r) { if (conf[r.confidence] != null) conf[r.confidence]++; });
    const missing = rows.length - okRows.length;
    const printed = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const escTxt = settings.letDate ? 'FHWA NHCCI' + (Number(settings.escPct) ? ' + ' + Number(settings.escPct) + '%/yr (assumed)' : '') : 'None (prices as bid)';
    const cellTb = function (k, v, cls) { return '<div class="tb-c' + (cls ? ' ' + cls : '') + '"><span class="tb-k">' + k + '</span><span class="tb-v">' + v + '</span></div>'; };
    const fact = function (k, v, sub, cls) { return '<div class="ps-fact' + (cls ? ' ' + cls : '') + '"><span class="ps-k">' + k + '</span><span class="ps-v">' + v + '</span>' + (sub ? '<span class="ps-s">' + sub + '</span>' : '') + '</div>'; };

    // Title block, laid out like the one on a plan sheet.
    const tb = '<div class="ps-tb">' +
      '<div class="tb-title"><span class="tb-k">' + esc(stageLabel(settings.estStage)) + '</span><span class="tb-name">Bid Estimate</span></div>' +
      cellTb('Project', esc(settings.projectName || '—'), 'tb-wide') +
      cellTb('Letting date', settings.letDate ? esc(settings.letDate) : 'Not set', 'tb-let') +
      cellTb('Status', 'Not an official bid', 'tb-status') +
      cellTb('Prepared by', esc(settings.preparedBy || '—')) +
      cellTb('Date', printed) +
      cellTb('Price basis', 'TxDOT bid tabs <span class="nw">' + esc(m.let_date_min) + '</span> to <span class="nw">' + esc(m.let_date_max) + '</span>') +
      cellTb('Escalation <sup>*</sup>', escTxt) +
    '</div>';

    const summary = '<h3><span class="sec">1</span>Summary</h3><div class="ps-facts">' +
        fact('Estimated total', f(total), missing ? missing + ' item' + (missing === 1 ? '' : 's') + ' without a price not included' : rows.length + ' item' + (rows.length === 1 ? '' : 's') + ', quantity × suggested unit price', 'is-total') +
        fact('If every item came in at its low or high', f(totLow) + ' – ' + f(totHigh), 'a wide bound: items rarely all land at one end') +
        fact('Confidence', confWords(conf, okRows.length), lowShare(okRows, total)) +
      '</div>';

    const table = '<h3><span class="sec">2</span>Line items</h3><table class="ps-table"><thead><tr><th>Bid code</th><th>Description</th><th class="n">Quantity</th><th class="n">Unit price</th><th class="n">Likely range</th><th class="n">Amount</th><th>Conf.</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td class="ps-code">' + esc(r.code) + '</td><td>' + esc(r.desc) + (r.notes ? '<span class="ps-note">Note: ' + esc(r.notes) + '</span>' : '') + '</td>' +
          '<td class="n">' + E.fmtQty(r.qty) + ' ' + esc(r.unit) + (r.entered ? '<small>entered as ' + esc(r.entered) + '</small>' : '') + '</td>' +
          '<td class="n ps-price">' + f(r.unit_price) + '</td>' +
          '<td class="n ps-range">' + (r.low != null ? f(r.low) + ' – ' + f(r.high) : '—') + '</td>' +
          '<td class="n ps-amt">' + f(r.extension) + '</td><td><span class="ps-conf c-' + esc(r.confidence || 'none') + '">' + esc(r.confidence || '—') + '</span></td></tr>';
      }).join('') +
      '</tbody><tfoot><tr><td colspan="5">Estimated total</td><td class="n ps-amt">' + f(total) + '</td><td></td></tr></tfoot></table>';

    const blocks = items.map(function (it, i) {
      const res = results[it.id], r = rows[i];
      if (!res || !res.ok) return '<section class="ps-item"><h4>3.' + (i + 1) + ' ' + esc(it.code) + '</h4><p>' + esc(res ? res.reason : 'Estimate not available.') + '</p></section>';
      return '<section class="ps-item"><h4><span class="ps-num">3.' + (i + 1) + '</span><span class="ps-code">' + esc(res.code) + '</span> ' + esc(res.desc) + '</h4>' +
        '<p class="ps-sub">' + E.fmtQty(res.qty) + ' ' + esc(res.unit) + ' · ' + esc(res.scopeLabel) + ' bids · ' + res.stats.n + ' low bid' + (res.stats.n === 1 ? '' : 's') + ', ' + res.neighbors + ' of similar size · ' + esc(res.confidence) + ' confidence' + (res.extrapolated ? ' · extrapolated beyond the data' : '') + (withAppx ? ' · plots in A.' + (i + 1) : '') + '</p>' +
        '<div class="ps-work">' + workRows(res).map(function (w) { return '<div class="be-eq">' + w + '</div>'; }).join('') + '</div>' +
        '<p class="ps-range-line">Likely range ' + f(res.low) + ' to ' + f(res.high) + ' per ' + esc(res.unit) + ' (' + f(res.total.low) + ' to ' + f(res.total.high) + ' for this quantity).</p>' +
        (res.warnings.length ? '<ul class="ps-warn">' + res.warnings.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul>' : '') +
        (withAppx ? '' : '<p class="ps-backup-txt"><b>Backup wording:</b> ' + esc(r.backup) + '</p>') +
        (r.notes ? '<p class="ps-backup-txt"><b>Note:</b> ' + esc(r.notes) + '</p>' : '') + '</section>';
    }).join('');

    return tb + summary + table +
      '<section class="ps-how"><h3><span class="sec">3</span>Price derivation</h3><p class="ps-meta">Base price = median low bid of jobs of similar size (within 3× of your quantity). It is adjusted for your quantity with a price-vs-quantity slope, escalated if a letting date was entered, and rounded. The likely range comes from the spread of low bids for the code.</p>' + blocks + '</section>' +
      escNote() +
      '<div class="ps-foot">Source: Texas Open Data Portal, TxDOT Bid Tabulations (dataset de7b-7dna), low bidder; FHWA NHCCI for escalation. ' + esc(stageLabel(settings.estStage)) + ', not an official bid; ESBD and the Electronic Bidding System remain official. Possibly unbalanced bids are flagged, never removed. Method: Bid Estimator, Sources &amp; method section.</div>' +
      (withAppx ? appendixHtml() : '');
  }
  // ---------- print appendix: per-item plots, in color ----------
  const SYM = {
    pt: '<svg class="sym" viewBox="0 0 12 12"><circle cx="6" cy="6" r="3.5" class="s-pt"/></svg>',
    hou: '<svg class="sym" viewBox="0 0 12 12"><circle cx="6" cy="6" r="4" class="s-hou"/></svg>',
    flag: '<svg class="sym" viewBox="0 0 12 12"><rect x="2.5" y="2.5" width="7" height="7" transform="rotate(45 6 6)" class="s-flag"/></svg>',
    band: '<svg class="sym" viewBox="0 0 12 12"><rect x="0" y="3" width="12" height="6" class="s-band"/><line x1="0" x2="12" y1="6" y2="6" class="s-mid"/></svg>',
    curve: '<svg class="sym" viewBox="0 0 12 12"><path d="M0 4 Q6 7 12 8" class="s-curve"/></svg>',
    qty: '<svg class="sym" viewBox="0 0 12 12"><line x1="6" x2="6" y1="0" y2="12" class="s-qty"/></svg>',
    you: '<svg class="sym" viewBox="0 0 12 12"><path d="M6 1l5 5-5 5-5-5z" class="s-you"/></svg>'
  };
  function appendixBlock(it, n) {
    const res = results[it.id];
    const head = function (code, desc, qty, unit, price) {
      return '<h4><span class="ps-num">A.' + n + '</span><span class="ps-code">' + esc(code) + '</span> ' + (desc ? esc(desc) : '') + '</h4><p class="ax-sub">Quantity ' + qty + (unit ? ' ' + esc(unit) : '') + ' · Suggested unit price ' + price + '</p>';
    };
    if (!res || !res.ok) {
      const row = rowFor(it.code);
      return '<section class="ax-item ax-none">' + head(it.code, row ? row[1] : '', E.fmtQty(it.qty), row ? row[2] : '', '—') +
        '<p class="ax-note">No plot: ' + esc(res ? res.reason : 'estimate not available') + '</p></section>';
    }
    const h = head(res.code, res.desc, E.fmtQty(res.qty), res.unit, E.fmtMoney(res.mid));
    const bk = '<p class="ax-backup"><b>Backup wording:</b> ' + esc(res.sentence) + '</p>';
    const nobs = (res.obs || []).length;
    if (nobs < 2) return '<section class="ax-item ax-none">' + h + bk + '<p class="ax-note">No plot: only ' + nobs + ' low bid' + (nobs === 1 ? '' : 's') + ' in the data for this code (' + esc(res.scopeLabel) + '); at least 2 are needed for a plot.</p></section>';
    const fl = res.flagStats.n;
    const cv = !!C.adjustCurve(res);
    return '<section class="ax-item">' + h + bk +
      '<div class="ax-pair"><div>' + C.scatter(res, houstonIdx, { width: 640, height: 175 }) +
      '<p class="ax-cap"><b>Price vs. quantity.</b> ' + nobs + ' low bids (' + esc(res.scopeLabel) + ').' + (cv ? ' Dashed curve = quantity adjustment used.' : '') + ' Shaded = suggested range.</p></div>' +
      '<div>' + C.strip(res, { width: 640, houstonIdx: houstonIdx }) +
      '<p class="ax-cap"><b>Price spread.</b> Every low bid on one price line; half fall between ' + E.fmtMoney(res.p25) + ' and ' + E.fmtMoney(res.p75) + '.' + (fl ? ' ' + fl + ' possibly unbalanced bid' + (fl === 1 ? ' is' : 's are') + ' kept and drawn as red diamonds.' : '') + '</p></div></div>' +
      '</section>';
  }
  function legendHtml() {
    return '<p class="ax-leg ax-leg-top"><span>' + SYM.pt + 'low bid</span><span>' + SYM.hou + 'Houston District</span><span>' + SYM.flag + 'possibly unbalanced (kept)</span><span>' + SYM.band + 'suggested range / price</span><span>' + SYM.curve + 'price vs quantity used</span><span>' + SYM.qty + 'your quantity</span><span>' + SYM.you + 'your estimate</span></p>';
  }
  function appendixHtml() {
    return '<section class="ps-appx"><h3><span class="sec">A</span>Appendix: bid data plots</h3><p class="ps-meta">One block per bid item, in the order of the line items. Same plots as the item cards on screen.</p>' + legendHtml() +
      items.map(function (it, i) { return appendixBlock(it, i + 1); }).join('') + '</section>';
  }
  $('printBtn').addEventListener('click', function () {
    if (!items.length) return toast('Nothing to print yet');
    $('printSummary').innerHTML = printHtml();
    window.print();
  });
  window.addEventListener('beforeprint', function () { $('printSummary').innerHTML = printHtml(); });
  $('clearAll').addEventListener('click', function () {
    if (!items.length || !window.confirm('Remove all ' + items.length + ' items?')) return;
    items = []; save(); renderAll();
  });

  if ($('printAppx')) {
    if (settings.printAppx === false) $('printAppx').checked = false;
    $('printAppx').addEventListener('change', function () { settings.printAppx = $('printAppx').checked; try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch (e) { /* ignore */ } });
  }
  // ---------- settings ----------
  const letEl = $('letDate'), escEl = $('escPct'), ptEl = $('projTotal'), pnEl = $('projName'), pbEl = $('prepBy'), stEl = $('estStage');
  if (settings.estStage) stEl.value = settings.estStage;
  if (settings.projectName) pnEl.value = settings.projectName;
  if (settings.preparedBy) pbEl.value = settings.preparedBy;
  if (settings.projectTotal) ptEl.value = settings.projectTotal;
  if (settings.letDate) letEl.value = settings.letDate;
  if (settings.escPct != null) escEl.value = settings.escPct;
  if (settings.letDate || settings.projectTotal) $('settings').open = true;
  function onSettings() {
    settings = { printAppx: settings.printAppx, letDate: letEl.value || '', escPct: escEl.value === '' ? 0 : Number(escEl.value), projectTotal: Number(ptEl.value) > 0 ? Number(ptEl.value) : '', projectName: pnEl.value.trim(), preparedBy: pbEl.value.trim(), estStage: stEl.value };
    try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch (e) { /* ignore */ }
    if (ctx) Promise.all(items.map(compute)).then(renderAll);
  }
  letEl.addEventListener('change', onSettings);
  escEl.addEventListener('change', onSettings);
  ptEl.addEventListener('change', onSettings);
  // Report labels only: saving them does not change any price.
  [pnEl, pbEl, stEl].forEach(function (el) { el.addEventListener('change', function () { settings.projectName = pnEl.value.trim(); settings.preparedBy = pbEl.value.trim(); settings.estStage = stEl.value; try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch (e) { /* ignore */ } }); });

  // ---------- boot ----------
  Promise.all([
    fetch('data/index.json').then(function (r) { return r.json(); }),
    fetch('../bid-cost/item-info.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
    fetch('data/nhcci.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
  ]).then(function (v) {
    idx = v[0]; itemInfo = v[1];
    const nh = v[2];
    houstonIdx = idx.districts.indexOf('Houston');
    ctx = { districts: idx.districts, counties: idx.counties, pooled_slope: idx.pooled_slope, data_date_max: idx.meta.let_date_max, nhcci: nh };
    if (nh && nh.rows.length) $('escHint').textContent += ' NHCCI loaded: ' + nh.rows[0][0] + ' to ' + nh.rows[nh.rows.length - 1][0] + ' (accessed ' + nh.accessed + ').';
    const m = idx.meta;
    els.meta.textContent = 'Data accessed ' + m.accessed + '. Lettings ' + m.let_date_min + ' → ' + m.let_date_max + ' (all the dataset holds). ' +
      m.rows_used.toLocaleString('en-US') + ' low bids, ' + m.codes.toLocaleString('en-US') + ' bid codes.';
    els.method.textContent = 'Data: ' + m.rows_used.toLocaleString('en-US') + ' low-bid rows for ' + m.codes.toLocaleString('en-US') + ' bid codes, lettings ' + m.let_date_min + ' to ' + m.let_date_max +
      ' (the dataset has no earlier years), accessed ' + m.accessed + '. All-items within-code price-vs-quantity slope: ' + idx.global_within_slope + ' (about ' + Math.round((1 - Math.pow(10, idx.global_within_slope)) * 100) + '% lower unit price per 10x quantity); Item-family and code slopes are shrunk toward it with a weight of ' + idx.shrink_k + ' bids.';
    const q = E.parseQuery(location.search);
    const pending = items.map(compute);
    if (q.code) {
      const r = rowFor(q.code);
      if (r && q.qty > 0) {
        const dup = items.find(function (x) { return x.code === q.code && Number(x.qty) === q.qty; });
        if (!dup) pending.push(addItem(q.code, q.qty, q.scope || 'auto'));
      } else if (r) { pick(r); }
      else els.msg.textContent = 'Bid code ' + q.code + ' from the link is not in the data.';
      if (history.replaceState) history.replaceState(null, '', location.pathname);
    }
    return Promise.all(pending).then(renderAll);
  }).catch(function (e) {
    els.meta.textContent = 'Could not load bid data.'; console.error(e);
  });
  renderTable();
})();
