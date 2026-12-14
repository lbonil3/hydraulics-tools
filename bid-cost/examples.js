/**
 * In-tool examples for bid codes.
 * Graphics are drawn by example-art.js (inline SVG). Payment notes follow the TxDOT 2024 spec items.
 * Prices shown with an example are aggregate columns from the CSV extracts,
 * not individual projects. See code-examples.json meta.extend.
 */
(function (root) {
  const L = root.BidCostLookup;
  if (!L) return;

  function xml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function asList(value) {
    if (!value) return null;
    return Array.isArray(value) ? value : [value];
  }

  function hasAll(desc, value) {
    const list = asList(value);
    if (!list) return true;
    return list.every(function (w) { return desc.indexOf(String(w).toUpperCase()) !== -1; });
  }

  function hasAny(desc, value) {
    const list = asList(value);
    if (!list) return false;
    return list.some(function (w) { return desc.indexOf(String(w).toUpperCase()) !== -1; });
  }

  function ruleOk(rule) {
    return !!(rule && rule.diagram && rule.unit_how && Array.isArray(rule.included) && Array.isArray(rule.separate));
  }

  function resolveExample(catalog, bidCode, description) {
    if (!catalog || !Array.isArray(catalog.rules)) return null;
    const m = String(bidCode || '').match(/^(\d{3,4})-/);
    const item = m ? m[1] : null;
    if (!item) return null;
    // Four-digit items are special specifications. They are matched by number range and wording, not by Item.
    const special = item.length === 4, num = Number(item);
    const desc = String(description || '').toUpperCase();
    for (let i = 0; i < catalog.rules.length; i++) {
      const rule = catalog.rules[i];
      if (special) {
        if (rule.item !== 'special') continue;
        if (rule.range && (num < rule.range[0] || num > rule.range[1])) continue;
        if (rule.items && rule.items.indexOf(item) === -1) continue;
      } else if (String(rule.item) !== item) continue;
      if (!ruleOk(rule)) continue;
      if (!hasAll(desc, rule.when)) continue;
      if (rule.when_any && !hasAny(desc, rule.when_any)) continue;
      if (rule.unless && hasAny(desc, rule.unless)) continue;
      if (rule.when_re && !new RegExp(rule.when_re).test(desc)) continue;
      return {
        id: rule.id || String(rule.item),
        item: item,
        diagram: rule.diagram,
        unit_how: rule.unit_how,
        included: rule.included.slice(),
        separate: rule.separate.slice(),
        spec: rule.spec || '',
        unverified: !!rule.unverified
      };
    }
    return null;
  }

  function num(v) {
    if (v == null || v === '') return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  }

  function fact(stat, label, price) {
    return {
      label: label,
      price: price,
      project: null,
      county: null,
      bid_qty: null,
      total_qty: num(stat.total_qty),
      unit: stat.unit || '',
      n: Number(stat.n),
      geography: stat.side || null,
      let_date_min: stat.let_date_min || null,
      let_date_max: stat.let_date_max || null,
      let_scope: 'dataset'
    };
  }

  /** Price facts for the example panel. typical is the price the table shows (the median). */
  function sampleFacts(stat) {
    const f = factLines(stat);
    if (f.lines.length) {
      const med = num(stat.median);
      f.typical = med != null ? med : num(stat.min);
    }
    return f;
  }
  function factLines(stat) {
    if (!stat || !(Number(stat.n) > 0)) return { lines: [] };
    const n = Number(stat.n);
    const min = num(stat.min);
    const med = num(stat.median);
    const max = num(stat.max);
    if (min == null) return { lines: [] };
    if (n === 1 || (min === med && med === max)) {
      return {
        lines: [fact(stat, n === 1 ? 'Only low-bid unit price in this extract' : 'Low-bid unit prices in this extract are the same', min)]
      };
    }
    if (n === 2) {
      return {
        lines: [
          fact(stat, 'Lower of the two low-bid unit prices', min),
          fact(stat, 'Higher of the two low-bid unit prices', max)
        ]
      };
    }
    const lines = [];
    if (min != null) lines.push(fact(stat, 'Lowest low-bid unit price', min));
    if (med != null) lines.push(fact(stat, 'Median low-bid unit price', med));
    if (max != null) lines.push(fact(stat, 'Highest low-bid unit price', max));
    return { lines: lines.slice(0, 3) };
  }

  const ART = root.BidCostExampleArt || (typeof require === 'function' ? require('./example-art.js') : null);

  /** Graphic for one bid code. desc (the bid description) lets it show that code's own size, type and material. */
  function exampleSvg(kind, unit, desc, scheme) {
    return ART.exampleSvg(kind, unit, desc, scheme);
  }
  /* Both versions go in the page; chalk.css shows the one that fits the theme, so the switch needs no redraw. */
  function exampleSvgPair(kind, unit, desc) {
    return exampleSvg(kind, unit, desc, 'light').replace('<svg ', '<svg class="bc-art-light" ') +
      exampleSvg(kind, unit, desc, 'dark').replace('<svg ', '<svg class="bc-art-dark" ');
  }

  function examplePanelHtml(example, unit, facts, desc) {
    if (!example) return '';
    const lines = (facts && facts.lines) || [];
    const unitText = unit || '—';
    function items(list) {
      return (list || []).map(function (s) { return '<li>' + xml(s) + '</li>'; }).join('');
    }
    let cards = '';
    const spread = lines.length === 3 && Number(lines[2].price) > Number(lines[0].price);
    if (spread) {
      // Low, typical and high on one number line: where the typical price sits says more than three boxes.
      const lo = Number(lines[0].price), mid = Number(lines[1].price), hi = Number(lines[2].price);
      const p = Math.max(0, Math.min(100, (mid - lo) / (hi - lo) * 100));
      cards = '<div class="bc-nline" style="--p:' + p.toFixed(1) + '%">' +
        '<p class="bc-nline-cap">Low-bid unit prices, per ' + xml(lines[1].unit || unitText) + '</p>' +
        '<div class="bc-nline-top"><span class="bc-nline-typ">typical <strong>' + L.formatMoney(mid) + '</strong></span></div>' +
        '<div class="bc-nline-axis"><i class="bc-nline-dot"></i></div>' +
        '<div class="bc-nline-ends"><span>lowest <strong>' + L.formatMoney(lo) + '</strong></span><span>highest <strong>' + L.formatMoney(hi) + '</strong></span></div>' +
      '</div>';
    } else {
      lines.forEach(function (line) {
        cards += '<div class="example-price"><span class="example-price-label">' + xml(line.label) + '</span>' +
          '<strong>' + L.formatMoney(line.price) + '</strong><span class="example-price-unit">per ' + xml(line.unit || unitText) + '</span></div>';
      });
      if (cards) cards = '<div class="example-prices">' + cards + '</div>';
    }
    // Worked line: quantity x unit price = total, at the typical price.
    const typical = facts && facts.typical != null ? Number(facts.typical) : null;
    let formula = '';
    if (typical != null && !Number.isNaN(typical)) {
      const qty = /^(EA|LS|MO|DAY|HR|WK)$/.test(String(unitText).toUpperCase()) ? 1 : 100;
      formula = '<div class="bc-formula" data-price="' + typical + '">' +
        '<label class="bc-f-qty"><input type="number" min="0" step="any" inputmode="decimal" value="' + qty + '" aria-label="Quantity in ' + xml(unitText) + '"><span>' + xml(unitText) + '</span></label>' +
        '<span class="bc-f-op" aria-hidden="true">\u00d7</span>' +
        '<span class="bc-f-price">' + L.formatMoney(typical) + '</span>' +
        '<span class="bc-f-op" aria-hidden="true">=</span>' +
        '<strong class="bc-f-total" aria-live="polite">' + L.formatMoney(qty * typical) + '</strong>' +
        '<span class="bc-f-word">quantity</span><span></span><span class="bc-f-word">typical unit price</span><span></span><span class="bc-f-word">total</span>' +
      '</div>';
    }
    const first = lines[0];
    const source = first
      ? '<p class="example-source">From ' + xml(first.n) + ' ' + xml(first.geography || '') + ' low bid' + (Number(first.n) === 1 ? '' : 's') +
        (first.let_date_min && first.let_date_max ? ', lettings ' + xml(first.let_date_min) + ' to ' + xml(first.let_date_max) : '') +
        '. These are summary prices. Individual projects are not shown.</p>'
      : '<p class="example-source">No low, typical, or high price is stored for this code.</p>';
    return '<div class="bc-art">' + exampleSvgPair(example.diagram, unitText, desc) +
      '<button type="button" class="bc-replay" title="Draw it again, slowly">\u21bb Replay</button></div>' +
      '<p class="example-unit"><strong>Bid unit: ' + xml(unitText) + '.</strong> ' + xml(example.unit_how) + '</p>' +
      cards + formula + source +
      '<div class="example-cols">' +
        '<div class="example-in"><h3>Included in this price</h3><ul>' + items(example.included) + '</ul></div>' +
        '<div class="example-out"><h3>Paid separately</h3><ul>' + items(example.separate) + '</ul></div>' +
      '</div>' +
      (example.unverified ? '<p class="example-check">These notes are a general guide. They have not been checked line by line against the spec yet, so use the Spec link before relying on them.</p>' : '') +
      (example.spec ? '<p class="example-spec">' + xml(example.spec) + '</p>' : '');
  }

  L.resolveExample = resolveExample;
  L.sampleFacts = sampleFacts;
  L.exampleSvg = exampleSvg;
  L.examplePanelHtml = examplePanelHtml;
})(typeof globalThis !== 'undefined' ? globalThis : this);
