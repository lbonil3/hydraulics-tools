(function (root) {
  function resolvePrice(row) {
    const hn = Number(row.houston_n) || 0;
    const sn = Number(row.statewide_n) || 0;
    if (hn > 0 && row.houston_avg != null && !Number.isNaN(Number(row.houston_avg))) {
      return { price: Number(row.houston_avg), n: hn, source: 'Houston' };
    }
    if (sn > 0 && row.statewide_avg != null && !Number.isNaN(Number(row.statewide_avg))) {
      return { price: Number(row.statewide_avg), n: sn, source: 'Statewide' };
    }
    return { price: null, n: null, source: null };
  }

  function numOrNull(v) {
    return v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v);
  }

  /** How much to trust a price, from the number of low bids behind it. */
  function confidence(n) {
    const k = Number(n) || 0;
    if (k >= 10) return { level: 'strong', label: 'Strong', why: k + ' bids' };
    if (k >= 3) return { level: 'fair', label: 'Fair', why: k + ' bids' };
    if (k >= 1) return { level: 'thin', label: 'Thin', why: k === 1 ? '1 bid only' : k + ' bids only' };
    return { level: 'none', label: '—', why: 'no bids' };
  }

  /**
   * Price summary for the Bid Cost table: the typical (median) low-bid unit price,
   * the low-to-high range, and a confidence level. Houston first, statewide when
   * Houston has no bids. Falls back to the average when no median is stored.
   */
  function priceSummary(row) {
    const hn = Number(row.houston_n) || 0;
    const sn = Number(row.statewide_n) || 0;
    function side(prefix, n, source) {
      const avg = numOrNull(row[prefix + '_avg']);
      const med = numOrNull(row[prefix + '_med']);
      const typical = med != null ? med : avg;
      if (!(n > 0) || typical == null) return null;
      return { typical: typical, avg: avg, min: numOrNull(row[prefix + '_min']), max: numOrNull(row[prefix + '_max']), n: n, source: source, confidence: confidence(n) };
    }
    return side('houston', hn, 'Houston') || side('statewide', sn, 'Statewide') ||
      { typical: null, avg: null, min: null, max: null, n: null, source: null, confidence: confidence(0) };
  }

  function formatRange(min, max) {
    if (min == null || max == null) return '—';
    if (min === max) return 'single price';
    return formatMoney(min) + ' to ' + formatMoney(max);
  }

  /** Plain words comparing the Houston typical price with the statewide one. */
  function compareSides(row) {
    const hn = Number(row.houston_n) || 0;
    const sn = Number(row.statewide_n) || 0;
    const h = numOrNull(row.houston_med) != null ? numOrNull(row.houston_med) : numOrNull(row.houston_avg);
    const s = numOrNull(row.statewide_med) != null ? numOrNull(row.statewide_med) : numOrNull(row.statewide_avg);
    if (!(hn > 0) || h == null) return { text: 'Statewide only', pct: null };
    if (!(sn > hn) || s == null || !(s > 0)) return { text: 'Houston only', pct: null };
    if (hn < 3) return { text: 'Too few Houston bids to compare', pct: null };
    const pct = Math.round((h / s - 1) * 100);
    if (Math.abs(pct) < 3) return { text: 'About the same as statewide', pct: pct };
    return { text: 'Houston ' + Math.abs(pct) + '% ' + (pct > 0 ? 'higher' : 'lower'), pct: pct };
  }

  /** Sort rows for the table. key: code | description | unit | price | confidence | compare. */
  function sortRows(rows, key, dir) {
    const sign = dir === 'desc' ? -1 : 1;
    function val(r) {
      if (key === 'price') return priceSummary(r).typical;
      if (key === 'confidence') return priceSummary(r).n;
      if (key === 'compare') return compareSides(r).pct;
      if (key === 'description') return String(r.description || '');
      if (key === 'unit') return String(r.unit || '');
      return String(r.bid_code || '');
    }
    return rows.slice().sort(function (a, b) {
      const x = val(a), y = val(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1; // blanks always last
      if (y == null) return -1;
      if (typeof x === 'number') return (x - y) * sign;
      return String(x).localeCompare(String(y)) * sign;
    });
  }

  /** itemInfo (optional): item-info.json; also matches Item title/summary. */
  // Everyday words people type, and the abbreviations TxDOT descriptions use for them.
  const SEARCH_ALIASES = {
    rcp: ['rc pipe'], silt: ['sedmt'], sediment: ['sedmt'], concrete: ['conc'], pavement: ['pav', 'pvmt'],
    remove: ['remov', 'rmv'], removal: ['remov', 'rmv'], removing: ['remov', 'rmv'],
    install: ['instl', 'inst'], temporary: ['temp'], excavation: ['excav'], culvert: ['culv'],
    structure: ['str'], steel: ['stl'], signal: ['sig'], marking: ['mrk'], markings: ['mrk'],
    manhole: ['manh'], reinforced: ['reinf', 'rc '], treatment: ['trt', 'treat'], existing: ['exist'],
    replace: ['repl'], asphalt: ['asph'], sewer: ['swr'], cable: ['cbl'], conduit: ['condt'],
    electrical: ['elc', 'elec'], bridge: ['brdg'], erosion: ['sedmt', 'rock filter', 'eros'],
    corrugated: ['cmp', 'corr'], metal: ['mtl'], guardrail: ['mtl w-beam', 'mbgf', 'gd fen'],
    'safety end': ['set '], embankment: ['embank'], mobilization: ['mobiliz'], sidewalk: ['sidewalk', 'conc sidewalks']
  };

  function searchText(s) {
    return String(s || '').toLowerCase()
      .replace(/(\d)\s*(?:"|''|inch(?:es)?\b)/g, '$1 in ')
      .replace(/(\d)\s*(?:'|foot\b|feet\b)/g, '$1 ft ')
      .replace(/(\d)([a-z])/g, '$1 $2')
      .replace(/[^a-z0-9.:\-]+/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }

  // Split what was typed into words; "24 in" and "4 ft" stay together as one size.
  function searchTokens(query) {
    const out = [];
    searchText(query).replace(/(\d+(?:\.\d+)?) (in|ft)\b|\S+/g, function (m) { out.push(m); return m; });
    return out;
  }

  function has(hay, tok) {
    // numbers match anywhere; words must start a word, so "sod" does not find "episode"
    return /^[\d.:\-]+$/.test(tok) ? hay.indexOf(tok) !== -1 : hay.indexOf(' ' + tok) !== -1;
  }

  function tokenHits(hay, tok) {
    if (has(hay, tok)) return true;
    const alias = SEARCH_ALIASES[tok];
    if (alias && alias.some(function (a) { return has(hay, a); })) return true;
    if (tok.length > 3 && /s$/.test(tok)) {
      const one = tok.replace(/(es|s)$/, '');
      if (has(hay, one)) return true;
      const a1 = SEARCH_ALIASES[one];
      if (a1 && a1.some(function (a) { return has(hay, a); })) return true;
    }
    return false;
  }

  // Forgiving search: every word typed must appear in the code or the description. Order, case, dashes and punctuation do not matter. When nothing
  // matches that way it also looks in the item's title, then its longer summary.
  function filterRows(rows, query, itemInfo) {
    const toks = searchTokens(query);
    if (!toks.length) return rows.slice();
    const items = (itemInfo && itemInfo.items) || null;
    const digits = String(query || '').replace(/[\s\-]/g, '');
    if (/^\d{4,}$/.test(digits)) {
      return rows.filter(function (r) { return String(r.bid_code || '').replace(/-/g, '').indexOf(digits) === 0; });
    }
    function run(field) {
      const itemText = Object.create(null);
      return rows.filter(function (r) {
        const it = itemFromBidCode(r.bid_code);
        if (!(it in itemText)) {
          const e = items && items[it];
          itemText[it] = e ? searchText(field(e)) : '';
        }
        const hay = ' ' + String(r.bid_code || '').toLowerCase() + ' ' + searchText(r.description) + ' ' + itemText[it] + ' ';
        return toks.every(function (t) { return tokenHits(hay, t); });
      });
    }
    const byDesc = run(function () { return ''; });
    if (byDesc.length || !items) return byDesc;
    const byTitle = run(function (e) { return e.title || ''; });
    if (byTitle.length) return byTitle;
    return run(function (e) { return (e.title || '') + ' ' + (e.summary || ''); });
  }

  // Plain-word groups for the filter buttons, by spec item number.
  const CATEGORIES = [
    { id: 'drainage', label: 'Drainage' },
    { id: 'erosion', label: 'Erosion control (SW3P)' },
    { id: 'earthwork', label: 'Earthwork' },
    { id: 'pavement', label: 'Base and pavement' },
    { id: 'structures', label: 'Bridges and structures' },
    { id: 'roadside', label: 'Roadside and traffic control' },
    { id: 'signs', label: 'Signs, signals, lighting' },
    { id: 'maintenance', label: 'Maintenance' },
    { id: 'special', label: 'Special items' }
  ];
  const DRAINAGE_ITEMS = { 400: 1, 402: 1, 432: 1, 459: 1, 460: 1, 462: 1, 464: 1, 465: 1, 466: 1, 467: 1, 468: 1,
    471: 1, 472: 1, 474: 1, 476: 1, 479: 1, 480: 1, 481: 1, 556: 1, 760: 1, 764: 1 };

  function categoryOf(bidCode) {
    const n = Number(itemFromBidCode(bidCode));
    if (!n) return 'special';
    if (DRAINAGE_ITEMS[n]) return 'drainage';
    if ((n >= 160 && n <= 194) || n === 506) return 'erosion';
    if (n < 200) return 'earthwork';
    if (n < 400) return 'pavement';
    if (n < 500) return 'structures';
    if (n < 600) return 'roadside';
    if (n < 700) return 'signs';
    if (n < 800) return 'maintenance';
    return 'special';
  }

  function formatMoney(n) {
    if (n == null || Number.isNaN(Number(n))) return '—';
    return '$' + Number(n).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Standard spec items have 3 digits (464-6003 -> 464). Special specifications have 4
  // (8032-6001 -> 8032) and are their own item, not part of the 3-digit item they start with.
  function itemFromBidCode(bidCode) {
    const m = String(bidCode || '').match(/^(\d{3,4})(?=-|$)/);
    return m ? m[1] : null;
  }

  function groupByItem(rows) {
    const map = Object.create(null);
    (rows || []).forEach(function (r) {
      const item = itemFromBidCode(r.bid_code);
      if (!item) return;
      if (!map[item]) map[item] = [];
      map[item].push(r);
    });
    return Object.keys(map)
      .sort(function (a, b) { return Number(a) - Number(b); })
      .map(function (item) { return { item: item, rows: map[item] }; });
  }

  function specPdfUrl(item) {
    return 'https://ftp.txdot.gov/pub/txdot-info/cmd/cserve/specs/2024/standard/s' +
      String(item) + '.pdf';
  }

  function barPercents(houstonAvg, statewideAvg) {
    const h = houstonAvg == null || Number.isNaN(Number(houstonAvg)) ? null : Number(houstonAvg);
    const s = statewideAvg == null || Number.isNaN(Number(statewideAvg)) ? null : Number(statewideAvg);
    const max = Math.max(h == null ? 0 : h, s == null ? 0 : s);
    if (max <= 0) return { houston: 0, statewide: 0 };
    return {
      houston: h == null ? 0 : Math.round((h / max) * 100),
      statewide: s == null ? 0 : Math.round((s / max) * 100)
    };
  }

  function resolveDetail(map, bidCode) {
    if (!map || !map.by_code) return null;
    const entry = map.by_code[String(bidCode || '')];
    if (!entry) return null;
    const hou = entry.houston_url && String(entry.houston_url).trim();
    const sw = entry.statewide_url && String(entry.statewide_url).trim();
    const label = (entry.label && String(entry.label).trim()) || 'Detail';
    if (hou) return { url: hou, source: 'Houston', label: label };
    if (sw) return { url: sw, source: 'Statewide', label: label };
    return null;
  }
  /**
   * Items with a 2024 standard spec PDF listed in the official directory
   * https://ftp.txdot.gov/pub/txdot-info/cmd/cserve/specs/2024/standard/ (accessed 2026-10-23).
   * 8xx and other non-listed Items are excluded (no verified spec URL).
   */
  const SPEC_ITEMS = new Set('001 002 003 004 005 006 007 008 009 010 100 103 104 105 106 110 112 132 134 150 152 154 156 158 160 161 162 164 166 168 169 170 180 192 193 194 204 210 216 247 250 251 260 275 276 290 291 292 295 300 301 302 305 310 314 315 316 320 330 334 341 342 344 346 347 348 350 351 354 356 358 360 361 400 401 402 403 404 405 406 407 409 410 411 416 419 420 421 422 423 424 425 426 427 429 431 432 434 438 439 440 441 442 445 446 447 448 449 450 451 454 458 459 460 462 464 465 466 467 468 471 472 474 476 479 480 481 483 490 491 492 495 496 499 500 502 503 504 505 506 508 510 512 514 520 527 528 529 530 531 533 536 538 540 542 543 544 545 550 552 556 560 585 610 613 614 616 617 618 619 620 621 623 624 625 627 628 636 644 647 650 654 656 658 662 666 667 668 672 677 678 680 681 682 684 685 686 687 688 690 700 712 713 720 721 730 731 734 735 738 740 745 751 752 760 764 770 771 772 774 776 777 778 780 784 785 786 787 788 790'.split(' '));

  function hasSpecPdf(item) {
    return SPEC_ITEMS.has(String(item || ''));
  }

  /** Sheet if mapped, else Item spec PDF (if verified), else null. */
  function detailOrSpec(map, bidCode) {
    const d = resolveDetail(map, bidCode);
    if (d) return Object.assign({ kind: 'sheet' }, d);
    const item = itemFromBidCode(bidCode);
    if (!item || !hasSpecPdf(item)) return null;
    return {
      kind: 'spec',
      url: specPdfUrl(item),
      source: 'Spec',
      label: 'Spec',
      title: 'No standard sheet; spec only'
    };
  }

  const api = {
    resolveDetail: resolveDetail,
    detailOrSpec: detailOrSpec,
    hasSpecPdf: hasSpecPdf,

    resolvePrice: resolvePrice,
    priceSummary: priceSummary,
    confidence: confidence,
    formatRange: formatRange,
    compareSides: compareSides,
    sortRows: sortRows,
    filterRows: filterRows,
    searchTokens: searchTokens,
    CATEGORIES: CATEGORIES,
    categoryOf: categoryOf,
    formatMoney: formatMoney,
    itemFromBidCode: itemFromBidCode,
    groupByItem: groupByItem,
    specPdfUrl: specPdfUrl,
    barPercents: barPercents
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BidCostLookup = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
