(function () {
  const L = window.BidCostLookup;
  const sectionsEl = document.getElementById('sections');
  const search = document.getElementById('search');
  const count = document.getElementById('count');
  const metaLine = document.getElementById('metaLine');
  let allRows = [];
  let detailMap = null;
  let itemInfo = null;
  let exampleCatalog = null;
  let exampleSamples = null;
  const openItems = Object.create(null); // item -> true when user toggled open
  const bodyCache = Object.create(null); // item -> { sig, html }
  let rowsByItem = Object.create(null); // item -> rows for current filter
  let sortKey = 'code'; // column the tables are sorted by
  let sortDir = 'asc';
  let openExample = null; // { code, unit, desc } while the shared sheet is open
  let exampleReturnFocus = null;
  const exampleSheet = document.getElementById('exampleSheet');
  const examplePanel = document.getElementById('examplePanel');
  const exampleTitle = document.getElementById('exampleSheetTitle');
  const exampleClose = exampleSheet ? exampleSheet.querySelector('.example-close') : null;

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function rowHtml(r) {
    const x = L.priceSummary(r);
    if (x.typical == null) return '';
    const cmp = L.compareSides(r);
    const conf = x.confidence;
    const d = L.detailOrSpec(detailMap, r.bid_code);
    let detailCell = '';
    if (d && d.kind === 'spec') {
      detailCell = '<a class="detail-link spec-link" href="' + escapeHtml(d.url) +
        '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(d.title) + '">Spec</a>';
    } else if (d) {
      detailCell = '<a class="detail-link" href="' + escapeHtml(d.url) +
        '" target="_blank" rel="noopener noreferrer" title="' +
        escapeHtml(d.source + ' · ' + d.label + (/\(assumed\)$/.test(d.label) ? ' · assumed sheet, verify type' : '')) + '">' + escapeHtml(d.label) + '</a>';
    }
    if (L.resolveExample(exampleCatalog, r.bid_code, r.description)) {
      detailCell = '<span class="detail-actions">' + detailCell +
        '<button type="button" class="example-toggle" aria-expanded="false" aria-haspopup="dialog" aria-controls="exampleSheetDialog" data-code="' +
        escapeHtml(r.bid_code) + '" data-unit="' + escapeHtml(r.unit || '') +
        '" data-desc="' + escapeHtml(r.description || '') + '" aria-label="Example of ' + escapeHtml(r.bid_code) +
        '">Example</button></span>';
    }
    return '<tr>' +
      '<td>' + escapeHtml(r.bid_code) +
        ' <a class="est-link" href="../bid-estimator/?code=' + encodeURIComponent(r.bid_code) +
        '" title="Estimate a unit price for a quantity" aria-label="Estimate ' + escapeHtml(r.bid_code) + '">Estimate</a></td>' +
      '<td>' + escapeHtml(r.description) + '</td>' +
      '<td>' + escapeHtml(r.unit) + '</td>' +
      '<td class="price-cell"><strong>' + L.formatMoney(x.typical) + '</strong></td>' +
      '<td class="range-cell">' + escapeHtml(L.formatRange(x.min, x.max)) + '</td>' +
      '<td class="conf-cell"><span class="conf conf-' + conf.level + '" title="' + escapeHtml(conf.why + ' behind this price') + '">' + conf.label + '</span>' +
        '<span class="conf-why">' + escapeHtml(conf.why) + ' · ' + escapeHtml(x.source || '') + '</span></td>' +
      '<td class="compare-cell' + (cmp.pct == null ? ' compare-none' : '') + '">' + escapeHtml(cmp.text) + '</td>' +
      '<td class="detail-cell">' + detailCell + '</td>' +
      '</tr>';
  }

  function rowsSignature(rows) {
    // Include map-loaded bit so late detail-map.json refresh invalidates cache
    return sortKey + sortDir + (detailMap ? '1' : '0') + (exampleCatalog ? 'e' : '_') + (exampleSamples ? 's' : '_') +
      '\0' + rows.map(function (r) { return r.bid_code; }).join('\0');
  }

  function fillExample(code, unit, desc) {
    const ex = L.resolveExample(exampleCatalog, code, desc);
    if (!ex || !examplePanel) return false;
    const stat = exampleSamples && exampleSamples.by_code ? exampleSamples.by_code[code] : null;
    examplePanel.innerHTML = L.examplePanelHtml(ex, unit, L.sampleFacts(stat), desc);
    if (exampleTitle) exampleTitle.textContent = 'Example · ' + code;
    return true;
  }

  function setExampleExpanded(code) {
    const buttons = sectionsEl.querySelectorAll('.example-toggle');
    for (let i = 0; i < buttons.length; i++) {
      const on = !!code && buttons[i].getAttribute('data-code') === code;
      buttons[i].setAttribute('aria-expanded', on ? 'true' : 'false');
    }
  }

  function closeExample() {
    if (!exampleSheet || exampleSheet.hidden) {
      openExample = null;
      return;
    }
    exampleSheet.hidden = true;
    document.body.classList.remove('example-open');
    openExample = null;
    setExampleExpanded(null);
    const back = exampleReturnFocus;
    exampleReturnFocus = null;
    if (back && document.contains(back)) back.focus();
  }

  function openExampleFromButton(btn) {
    const code = btn.getAttribute('data-code');
    const unit = btn.getAttribute('data-unit') || '';
    const desc = btn.getAttribute('data-desc') || '';
    if (openExample && openExample.code === code && exampleSheet && !exampleSheet.hidden) {
      exampleReturnFocus = btn;
      closeExample();
      return;
    }
    if (!fillExample(code, unit, desc)) return;
    openExample = { code: code, unit: unit, desc: desc };
    exampleReturnFocus = btn;
    exampleSheet.hidden = false;
    document.body.classList.add('example-open');
    setExampleExpanded(code);
    if (exampleClose) exampleClose.focus();
  }

  function syncOpenExample(rows) {
    if (!openExample) return;
    const still = rows.some(function (r) { return r.bid_code === openExample.code; });
    if (!still) {
      closeExample();
      return;
    }
    fillExample(openExample.code, openExample.unit, openExample.desc);
    setExampleExpanded(openExample.code);
  }

  const COLUMNS = [
    ['code', 'Bid code', ''],
    ['description', 'Description', ''],
    ['unit', 'Unit', ''],
    ['price', 'Typical price', 'The middle (median) low-bid unit price. Half of the bids were below it and half above.'],
    ['', 'Low to high', 'Lowest and highest low-bid unit price in the data.'],
    ['confidence', 'Confidence', 'Strong: 10 or more bids. Fair: 3 to 9 bids. Thin: 1 or 2 bids.'],
    ['compare', 'Houston vs statewide', 'Houston typical price compared with the statewide typical price.'],
    ['', 'Detail', '']
  ];

  function headHtml() {
    return COLUMNS.map(function (c) {
      const title = c[2] ? ' title="' + escapeHtml(c[2]) + '"' : '';
      if (!c[0]) return '<th' + title + '>' + c[1] + '</th>';
      const on = sortKey === c[0];
      return '<th' + title + ' aria-sort="' + (on ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none') + '">' +
        '<button type="button" class="sort-btn' + (on ? ' sort-on' : '') + '" data-sort="' + c[0] + '">' + c[1] +
        '<span class="sort-mark" aria-hidden="true">' + (on ? (sortDir === 'desc' ? '▼' : '▲') : '↕') + '</span></button></th>';
    }).join('');
  }

  function tableHtml(rows) {
    return '<table><thead><tr>' + headHtml() +
      '</tr></thead><tbody>' + L.sortRows(rows, sortKey, sortDir).map(function (r) {
        return rowHtml(r);
      }).join('') + '</tbody></table>';
  }

  function getBodyHtml(item, rows) {
    const sig = rowsSignature(rows);
    const cached = bodyCache[item];
    if (cached && cached.sig === sig) return cached.html;
    const html = tableHtml(rows);
    bodyCache[item] = { sig: sig, html: html };
    return html;
  }

  function ensureBodyFilled(section) {
    const body = section.querySelector('.item-body');
    if (!body || body.getAttribute('data-filled') === '1') return;
    const item = section.getAttribute('data-item');
    const rows = rowsByItem[item];
    if (!rows) return;
    body.innerHTML = getBodyHtml(item, rows);
    body.setAttribute('data-filled', '1');
    if (openExample) setExampleExpanded(openExample.code);
  }

  function render(filtered) {
    const withPrice = filtered.filter(function (r) {
      return L.priceSummary(r).typical != null;
    });
    const groups = L.groupByItem(withPrice);
    const q = String(search.value || '').trim();
    count.textContent = withPrice.length + ' code' + (withPrice.length === 1 ? '' : 's') +
      ' · ' + groups.length + ' item' + (groups.length === 1 ? '' : 's');

    rowsByItem = Object.create(null);
    if (!groups.length) {
      sectionsEl.innerHTML = '<p class="empty">No matches</p>';
      syncOpenExample(withPrice);
      return;
    }

    groups.forEach(function (g) {
      rowsByItem[g.item] = g.rows;
    });

    sectionsEl.innerHTML = groups.map(function (g) {
      const forceOpen = !!q || openItems[g.item];
      const bodyInner = forceOpen ? getBodyHtml(g.item, g.rows) : '';
      const info = itemInfo && itemInfo.items ? itemInfo.items[g.item] : null;
      const spec = L.hasSpecPdf(g.item) ? L.specPdfUrl(g.item) : null;
      return '<section class="item-section' + (forceOpen ? ' open' : '') + '" data-item="' + escapeHtml(g.item) + '">' +
        '<div class="item-header-row" style="display:flex;align-items:stretch">' +
          '<button type="button" class="item-header" aria-expanded="' + (forceOpen ? 'true' : 'false') + '">' +
            '<span class="item-text">' +
              '<span class="item-id">' + escapeHtml(g.item) + (info ? ' · ' + escapeHtml(info.title) : '') + '</span>' +
              (info && info.summary ? '<span class="item-summary' + (info.source === 'bid-data' ? ' item-summary-data' : '') + '">' + escapeHtml(info.summary) + '</span>' : '') +
            '</span>' +
            '<span class="item-count">' + g.rows.length + '</span>' +
          '</button>' +
          (spec ? '<a class="spec-link" href="' + escapeHtml(spec) + '" target="_blank" rel="noopener noreferrer">Spec</a>' : '') +
        '</div>' +
        '<div class="item-body"' + (forceOpen ? ' data-filled="1"' : '') + '>' + bodyInner + '</div>' +
      '</section>';
    }).join('');
    syncOpenExample(withPrice);
  }

  function onSearch() {
    render(L.filterRows(allRows, search.value, itemInfo));
  }

  function maybeRender() {
    if (allRows.length) onSearch();
  }

  sectionsEl.addEventListener('click', function (ev) {
    const exBtn = ev.target.closest('.example-toggle');
    if (exBtn) {
      openExampleFromButton(exBtn);
      return;
    }
    const sortBtn = ev.target.closest('.sort-btn');
    if (sortBtn) {
      const key = sortBtn.getAttribute('data-sort');
      if (sortKey === key) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else { sortKey = key; sortDir = key === 'price' || key === 'confidence' || key === 'compare' ? 'desc' : 'asc'; }
      onSearch();
      return;
    }
    const btn = ev.target.closest('.item-header');
    if (!btn) return;
    const section = btn.closest('.item-section');
    if (!section) return;
    const item = section.getAttribute('data-item');
    const open = !section.classList.contains('open');
    section.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      openItems[item] = true;
      ensureBodyFilled(section);
    } else {
      delete openItems[item];
    }
  });

  fetch('./prices.json')
    .then(function (res) { return res.json(); })
    .then(function (data) {
      allRows = data.rows || [];
      const m = data.meta || {};
      metaLine.textContent =
        'Data accessed ' + (m.accessed || '—') +
        '. Lettings ' + (m.let_date_min || '—') + ' → ' + (m.let_date_max || '—') +
        '. Typical price is the middle (median) low bid. Houston bids are used first, statewide when Houston has none.';
      maybeRender();
    })
    .catch(function (err) {
      metaLine.textContent = 'Could not load prices.json';
      console.error(err);
    });

  fetch('./detail-map.json')
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      detailMap = data;
      maybeRender();
    })
    .catch(function () {
      detailMap = null;
    });

  fetch('./item-info.json')
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      itemInfo = data;
      maybeRender();
    })
    .catch(function () {
      itemInfo = null;
    });

  fetch('./code-examples.json')
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      exampleCatalog = data && data.rules ? data : null;
      maybeRender();
    })
    .catch(function () {
      exampleCatalog = null;
    });

  fetch('./code-example-samples.json')
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (data) {
      exampleSamples = data && data.by_code ? data : null;
      maybeRender();
    })
    .catch(function () {
      exampleSamples = null;
    });

  if (exampleSheet) {
    exampleSheet.addEventListener('click', function (ev) {
      if (ev.target === exampleSheet || ev.target.closest('.example-close') || ev.target.closest('.example-backdrop')) closeExample();
    });
  }

  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !exampleSheet || exampleSheet.hidden) return;
    ev.preventDefault();
    closeExample();
  });

  search.addEventListener('input', onSearch);

  // Column names stay pinned under the sticky notice bar on wide screens.
  function setStickyTop() {
    // Column headers pin just below whatever bars are pinned to the top of the page.
    let h = 0;
    [document.querySelector('header'), document.getElementById('disclaimer')].forEach(function (el) {
      if (el && getComputedStyle(el).position === 'sticky') h = Math.max(h, el.offsetHeight);
    });
    document.documentElement.style.setProperty('--bc-sticky-top', h + 'px');
  }
  setStickyTop();
  window.addEventListener('resize', setStickyTop);
  window.addEventListener('load', setStickyTop);
})();
