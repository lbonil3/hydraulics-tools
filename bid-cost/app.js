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
  let category = 'all'; // filter button in use
  let selectedCode = null; // row highlighted in the table
  const dock = window.matchMedia ? window.matchMedia('(min-width: 1280px)') : { matches: false };
  const catChips = document.getElementById('catChips');
  const exampleDialog = document.getElementById('exampleSheetDialog');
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

  function rangeHtml(x) {
    const text = escapeHtml(L.formatRange(x.min, x.max));
    if (x.min == null || x.max == null || !(x.max > x.min)) return '<span class="range-single">' + text + '</span>';
    const at = Math.max(0, Math.min(100, ((x.typical - x.min) / (x.max - x.min)) * 100));
    return text + '<span class="range-track" aria-hidden="true"><i style="left:' + at.toFixed(0) + '%"></i></span>';
  }

  function rowHtml(r) {
    const x = L.priceSummary(r);
    if (x.typical == null) return '';
    const cmp = L.compareSides(r);
    const conf = x.confidence;
    const d = L.detailOrSpec(detailMap, r.bid_code);
    let actions = '<a class="est-link" href="../bid-estimator/?code=' + encodeURIComponent(r.bid_code) +
      '" title="Work out a unit price for your quantity in Bid Estimator" aria-label="Estimate ' + escapeHtml(r.bid_code) + '">Estimate</a>';
    if (d && d.kind === 'spec') {
      actions += '<a class="detail-link spec-link" href="' + escapeHtml(d.url) +
        '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(d.title) + '">Spec</a>';
    } else if (d) {
      actions += '<a class="detail-link" href="' + escapeHtml(d.url) +
        '" target="_blank" rel="noopener noreferrer" title="' +
        escapeHtml(d.source + ', ' + d.label + (/\(assumed\)$/.test(d.label) ? ', assumed sheet, verify type' : '')) + '">' + escapeHtml(d.label) + '</a>';
    }
    const hasEx = !!L.resolveExample(exampleCatalog, r.bid_code, r.description);
    if (hasEx) {
      actions += '<button type="button" class="example-toggle" aria-expanded="false" aria-haspopup="dialog" aria-controls="exampleSheetDialog" data-code="' +
        escapeHtml(r.bid_code) + '" data-unit="' + escapeHtml(r.unit || '') +
        '" data-desc="' + escapeHtml(r.description || '') + '" aria-label="Example of ' + escapeHtml(r.bid_code) +
        '">Example</button>';
    }
    return '<tr class="price-row' + (hasEx ? ' has-example' : '') +
      '" tabindex="-1" data-code="' + escapeHtml(r.bid_code) + '">' +
      '<td class="code-cell">' + escapeHtml(r.bid_code) + '</td>' +
      '<td class="desc-cell">' + escapeHtml(r.description) + '</td>' +
      '<td class="unit-cell">' + escapeHtml(r.unit) + '</td>' +
      '<td class="price-cell"><strong>' + L.formatMoney(x.typical) + '</strong></td>' +
      '<td class="range-cell">' + rangeHtml(x) + '</td>' +
      '<td class="conf-cell"><span class="conf conf-' + conf.level + '" title="' + escapeHtml(conf.why + ' behind this price') + '">' + conf.label + '</span>' +
        '<span class="conf-why">' + escapeHtml(conf.why) + ', ' + escapeHtml(x.source || '') + '</span></td>' +
      '<td class="compare-cell' + (cmp.pct == null ? ' compare-none' : '') + '">' + escapeHtml(cmp.text) + '</td>' +
      '<td class="detail-cell"><span class="detail-actions">' + actions + '</span></td>' +
      '</tr>';
  }

  function rowsSignature(rows) {
    // Include map-loaded bit so late detail-map.json refresh invalidates cache
    return sortKey + sortDir + (detailMap ? '1' : '0') + (exampleCatalog ? 'e' : '_') + (exampleSamples ? 's' : '_') +
      '\0' + rows.map(function (r) { return r.bid_code; }).join('\0');
  }

  function fillExample(code, unit, desc) {
    const ex = L.resolveExample(exampleCatalog, code, desc);
    if (!examplePanel) return false;
    if (!ex) {
      // Side panel stays open while stepping through rows; say plainly when a code has no drawing.
      if (!dock.matches || !exampleSheet || exampleSheet.hidden) return false;
      examplePanel.innerHTML = '<p class="example-none"><strong>' + escapeHtml(code) + '</strong> ' + escapeHtml(desc) +
        '</p><p class="example-none">There is no drawing for this code yet.</p>';
      if (exampleTitle) exampleTitle.textContent = 'Example for ' + code;
      return true;
    }
    const stat = exampleSamples && exampleSamples.by_code ? exampleSamples.by_code[code] : null;
    const html = L.examplePanelHtml(ex, unit, L.sampleFacts(stat), desc);
    // chalk-motion.js (optional) morphs the old drawing into the new one; without it the panel is just replaced.
    if (window.BidCostMotion) window.BidCostMotion.swap(examplePanel, html);
    else examplePanel.innerHTML = html;
    if (exampleTitle) exampleTitle.textContent = 'Example for ' + code;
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
    showExample(code, unit, desc, btn);
  }

  // On a wide screen the example sits in a panel beside the table and the table stays usable.
  // On a narrow one it opens as a sheet over the page.
  function showExample(code, unit, desc, returnTo) {
    const wasHidden = exampleSheet.hidden;
    exampleSheet.hidden = false;
    if (!fillExample(code, unit, desc)) { exampleSheet.hidden = wasHidden; return false; }
    openExample = { code: code, unit: unit, desc: desc };
    exampleReturnFocus = returnTo || null;
    document.body.classList.add('example-open');
    if (exampleDialog) exampleDialog.setAttribute('aria-modal', dock.matches ? 'false' : 'true');
    setExampleExpanded(code);
    selectRow(code, false);
    if (!dock.matches && exampleClose) exampleClose.focus();
    return true;
  }

  function rowEls() {
    return Array.prototype.slice.call(sectionsEl.querySelectorAll('.item-section.open tr.price-row'));
  }

  function selectRow(code, focus) {
    selectedCode = code;
    const rows = rowEls();
    let hit = null;
    for (let i = 0; i < rows.length; i++) {
      const on = rows[i].getAttribute('data-code') === code;
      rows[i].classList.toggle('is-sel', on);
      if (on) hit = rows[i];
    }
    if (hit && focus) { hit.focus({ preventScroll: true }); hit.scrollIntoView({ block: 'nearest' }); }
    return hit;
  }

  function rowFacts(tr) {
    const btn = tr.querySelector('.example-toggle');
    const cells = tr.children;
    return {
      code: tr.getAttribute('data-code'),
      unit: btn ? btn.getAttribute('data-unit') : cells[2].textContent,
      desc: btn ? btn.getAttribute('data-desc') : cells[1].textContent
    };
  }

  // Arrow keys step through the visible rows; the side panel follows when it is open.
  function stepRow(delta) {
    const rows = rowEls();
    if (!rows.length) return false;
    let i = -1;
    for (let k = 0; k < rows.length; k++) if (rows[k].getAttribute('data-code') === selectedCode) { i = k; break; }
    const next = rows[Math.max(0, Math.min(rows.length - 1, i === -1 ? 0 : i + delta))];
    const f = rowFacts(next);
    selectRow(f.code, true);
    if (dock.matches && exampleSheet && !exampleSheet.hidden) {
      fillExample(f.code, f.unit, f.desc);
      openExample = f;
      setExampleExpanded(f.code);
    }
    return true;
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
    ['code', 'Bid code', '', 'code-cell'],
    ['description', 'Description', '', 'desc-cell'],
    ['unit', 'Unit', '', 'unit-cell'],
    ['price', 'Typical price', 'The middle (median) low-bid unit price. Half of the bids were below it and half above.', 'price-cell'],
    ['', 'Low to high', 'Lowest and highest low-bid unit price in the data. The mark shows where the typical price sits.', 'range-cell'],
    ['confidence', 'Confidence', 'Strong: 10 or more bids. Fair: 3 to 9 bids. Thin: 1 or 2 bids.', 'conf-cell'],
    ['compare', 'Houston vs statewide', 'Houston typical price compared with the statewide typical price.', 'compare-cell'],
    ['', 'Open', 'Estimate a price for your quantity, read the spec or standard detail, or see a drawing of what the unit covers.', 'detail-cell']
  ];

  function headHtml() {
    return COLUMNS.map(function (c) {
      const title = c[2] ? ' title="' + escapeHtml(c[2]) + '"' : '';
      if (!c[0]) return '<th class="' + c[3] + '"' + title + '>' + c[1] + '</th>';
      const on = sortKey === c[0];
      return '<th class="' + c[3] + '"' + title + ' aria-sort="' + (on ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none') + '">' +
        '<button type="button" class="sort-btn' + (on ? ' sort-on' : '') + '" data-sort="' + c[0] + '">' + c[1] +
        '<span class="sort-mark" aria-hidden="true">' + (on ? (sortDir === 'desc' ? '▼' : '▲') : '') + '</span></button></th>';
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
    if (selectedCode) selectRow(selectedCode, false);
  }

  const CHEVRON = '<svg class="item-chev" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function plural(n, word) { return n.toLocaleString('en-US') + ' ' + word + (n === 1 ? '' : 's'); }

  function renderChips(priced) {
    if (!catChips) return;
    const n = Object.create(null);
    priced.forEach(function (r) { const c = L.categoryOf(r.bid_code); n[c] = (n[c] || 0) + 1; });
    const chips = [{ id: 'all', label: 'All work' }].concat(L.CATEGORIES);
    catChips.innerHTML = chips.map(function (c) {
      const count = c.id === 'all' ? priced.length : (n[c.id] || 0);
      return '<button type="button" class="bc-chip" data-cat="' + c.id + '" aria-pressed="' + (category === c.id ? 'true' : 'false') + '"' +
        (count || c.id === 'all' || c.id === category ? '' : ' disabled') + '>' + escapeHtml(c.label) + '<span class="bc-chip-n">' + count.toLocaleString('en-US') + '</span></button>';
    }).join('');
  }

  function render(filtered) {
    const priced = filtered.filter(function (r) {
      return L.priceSummary(r).typical != null;
    });
    const withPrice = category === 'all' ? priced : priced.filter(function (r) { return L.categoryOf(r.bid_code) === category; });
    const groups = L.groupByItem(withPrice);
    const q = String(search.value || '').trim();
    const start = !q && category === 'all';
    document.body.classList.toggle('bc-start', start);
    renderChips(priced);
    count.textContent = !withPrice.length ? 'No matches' : start ? plural(withPrice.length, 'bid code') + ' with prices'
      : plural(withPrice.length, 'code') + ' in ' + plural(groups.length, 'item');
    const listTitle = document.getElementById('listTitle');
    if (listTitle) {
      const cat = L.CATEGORIES.filter(function (c) { return c.id === category; })[0];
      listTitle.textContent = q ? 'Results for "' + q + '"' + (cat ? ' in ' + cat.label : '') : (cat ? cat.label : 'All spec items');
    }

    rowsByItem = Object.create(null);
    if (!groups.length) {
      sectionsEl.innerHTML = '<div class="empty"><p class="empty-title">Nothing matches "' + escapeHtml(q) + '"' +
        (category === 'all' ? '' : ' in this type of work') + '.</p>' +
        '<p>Try fewer words, the first three digits of the bid code (464 for concrete pipe), or a size such as 24 in.</p>' +
        (category === 'all' ? '' : '<button type="button" class="bc-chip" data-cat="all">Search all work</button>') + '</div>';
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
        '<div class="item-header-row">' +
          '<button type="button" class="item-header" aria-expanded="' + (forceOpen ? 'true' : 'false') + '">' +
            CHEVRON +
            '<span class="item-num">' + escapeHtml(g.item) + '</span>' +
            '<span class="item-text">' +
              '<span class="item-id">' + (info ? escapeHtml(info.title) : 'Item ' + escapeHtml(g.item)) + '</span>' +
              (info && info.summary ? '<span class="item-summary' + (info.source === 'bid-data' ? ' item-summary-data' : '') + '">' + escapeHtml(info.summary) + '</span>' : '') +
            '</span>' +
            '<span class="item-count">' + plural(g.rows.length, 'code') + '</span>' +
          '</button>' +
          (spec ? '<a class="spec-link" href="' + escapeHtml(spec) + '" target="_blank" rel="noopener noreferrer" title="Open the 2024 standard specification for item ' + escapeHtml(g.item) + '">Spec</a>' : '') +
        '</div>' +
        '<div class="item-body"' + (forceOpen ? ' data-filled="1"' : '') + '>' + bodyInner + '</div>' +
      '</section>';
    }).join('');
    syncOpenExample(withPrice);
    if (selectedCode) selectRow(selectedCode, false);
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
    const chip = ev.target.closest('.bc-chip');
    if (chip) { setCategory(chip.getAttribute('data-cat')); return; }
    const tr = ev.target.closest('tr.price-row');
    if (tr && !ev.target.closest('a, button')) {
      const f = rowFacts(tr);
      selectRow(f.code, true);
      if (dock.matches && (tr.classList.contains('has-example') || (exampleSheet && !exampleSheet.hidden))) {
        showExample(f.code, f.unit, f.desc, tr);
      }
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

  function monthYear(iso) {
    const m = /^(\d{4})-(\d{2})/.exec(String(iso || ''));
    if (!m) return 'unknown';
    return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1] + ' ' + m[1];
  }

  function setCategory(id) {
    category = id || 'all';
    onSearch();
  }

  fetch('./prices.json')
    .then(function (res) { return res.json(); })
    .then(function (data) {
      allRows = data.rows || [];
      const m = data.meta || {};
      metaLine.textContent =
        'Bids let ' + monthYear(m.let_date_min) + ' to ' + monthYear(m.let_date_max) + ', pulled ' + monthYear(m.accessed) + '.';
      maybeRender();
    })
    .catch(function (err) {
      metaLine.textContent = 'The price data did not load. Check your connection and reload the page.';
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
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const el = document.activeElement;
    const typing = el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName);
    if (document.querySelector('.ht-pal:not([hidden])')) return; // the tool switcher has the keyboard
    if (ev.key === 'Escape') {
      if (exampleSheet && !exampleSheet.hidden) { ev.preventDefault(); closeExample(); return; }
      if (el === search && search.value) { ev.preventDefault(); search.value = ''; onSearch(); }
      return;
    }
    if (ev.key === '/' && !typing) { ev.preventDefault(); search.focus(); search.select(); return; }
    const inTable = el && el.closest && el.closest('tr.price-row');
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && (el === search || inTable)) {
      if (el === search && ev.key === 'ArrowUp') return;
      if (el === search) selectedCode = null;
      if (stepRow(ev.key === 'ArrowDown' ? 1 : -1)) ev.preventDefault();
      return;
    }
    if (ev.key === 'Enter' && inTable && el === inTable) {
      const f = rowFacts(inTable);
      if (inTable.classList.contains('has-example')) { ev.preventDefault(); showExample(f.code, f.unit, f.desc, inTable); }
    }
  });

  if (catChips) catChips.addEventListener('click', function (ev) {
    const chip = ev.target.closest('.bc-chip');
    if (chip) setCategory(chip.getAttribute('data-cat'));
  });

  const quick = document.getElementById('quick');
  if (quick) quick.addEventListener('click', function (ev) {
    const b = ev.target.closest('button[data-q]');
    if (!b) return;
    search.value = b.getAttribute('data-q');
    onSearch();
    search.focus();
  });

  const aboutBtn = document.getElementById('aboutBtn');
  const sources = document.getElementById('sources');
  if (aboutBtn && sources) aboutBtn.addEventListener('click', function () {
    sources.hidden = !sources.hidden;
    aboutBtn.setAttribute('aria-expanded', sources.hidden ? 'false' : 'true');
  });

  if (dock.addEventListener) dock.addEventListener('change', function () {
    if (exampleDialog) exampleDialog.setAttribute('aria-modal', dock.matches ? 'false' : 'true');
  });

  search.addEventListener('input', onSearch);

  // Column names stay pinned under the sticky notice bar on wide screens.
  function setStickyTop() {
    // Column headers pin just below whatever bars are pinned to the top of the page.
    let h = 0;
    [document.querySelector('header')].forEach(function (el) {
      if (el && getComputedStyle(el).position === 'sticky') h = Math.max(h, el.offsetHeight);
    });
    document.documentElement.style.setProperty('--bc-sticky-top', h + 'px');
  }
  setStickyTop();
  window.addEventListener('resize', setStickyTop);
  window.addEventListener('load', setStickyTop);
})();
