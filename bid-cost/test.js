const assert = require('assert');
const L = require('./lookup.js');

const houstonRow = {
  bid_code: '464-7005',
  description: 'RC PIPE (CL III)(24 IN)',
  unit: 'LF',
  houston_avg: 130.5,
  houston_n: 12,
  statewide_avg: 123.64,
  statewide_n: 371
};
const statewideOnly = {
  bid_code: '999-6001',
  description: 'FAKE ITEM STATEWIDE ONLY',
  unit: 'EA',
  houston_avg: null,
  houston_n: 0,
  statewide_avg: 50,
  statewide_n: 3
};
const none = {
  bid_code: '000-0000',
  description: 'NO DATA',
  unit: 'LF',
  houston_avg: null,
  houston_n: 0,
  statewide_avg: null,
  statewide_n: 0
};

const r1 = L.resolvePrice(houstonRow);
assert.strictEqual(r1.source, 'Houston');
assert.strictEqual(r1.price, 130.5);
assert.strictEqual(r1.n, 12);

const r2 = L.resolvePrice(statewideOnly);
assert.strictEqual(r2.source, 'Statewide');
assert.strictEqual(r2.price, 50);
assert.strictEqual(r2.n, 3);

const r3 = L.resolvePrice(none);
assert.strictEqual(r3.source, null);
assert.strictEqual(r3.price, null);

const rows = [houstonRow, statewideOnly, none];
assert.strictEqual(L.filterRows(rows, '').length, 3);
assert.strictEqual(L.filterRows(rows, '  ').length, 3);
assert.strictEqual(L.filterRows(rows, '464').length, 1);
assert.strictEqual(L.filterRows(rows, 'pipe').length, 1);
assert.strictEqual(L.filterRows(rows, 'PIPE').length, 1);
assert.strictEqual(L.filterRows(rows, 'no-match-xyz').length, 0);

assert.strictEqual(L.formatMoney(1234.5), '$1,234.50');
assert.strictEqual(L.formatMoney(null), '—');

assert.strictEqual(L.itemFromBidCode('464-6001'), '464');
assert.strictEqual(L.itemFromBidCode('100-6001'), '100');
assert.strictEqual(L.itemFromBidCode('bad'), null);
// 4-digit special specifications are their own item, not the 3-digit item they start with
assert.strictEqual(L.itemFromBidCode('8032-6001'), '8032');
assert.strictEqual(L.itemFromBidCode('1000-7001'), '1000');
assert.strictEqual(L.itemFromBidCode('12345-6001'), null);
assert.strictEqual(L.categoryOf('1000-7001'), 'special');
assert.strictEqual(L.categoryOf('3076-6001'), 'special');
assert.strictEqual(L.detailOrSpec({ by_code: {} }, '1000-7001'), null); // no Item 100 spec link
const grouped4 = L.groupByItem([{ bid_code: '8032-6001' }, { bid_code: '803-6001' }, { bid_code: '100-6001' }, { bid_code: '1000-7001' }]);
assert.deepStrictEqual(grouped4.map(function (g) { return g.item; }), ['100', '803', '1000', '8032']);
(function () {
  const info = require('./item-info.json').items;
  const rows = require('./prices.json').rows;
  rows.forEach(function (r) {
    const it = L.itemFromBidCode(r.bid_code);
    assert.ok(it, 'every priced code has an item: ' + r.bid_code);
    assert.strictEqual(r.bid_code.split('-')[0], it, r.bid_code);
    assert.ok(info[it], 'item-info has an entry for ' + it);
  });
  assert.strictEqual(info['8032'].title, 'Special specification 8032');
})();

const grouped = L.groupByItem([
  { bid_code: '465-6001' },
  { bid_code: '464-6001' },
  { bid_code: '464-6002' },
  { bid_code: 'nope' }
]);
assert.strictEqual(grouped.length, 2);
assert.strictEqual(grouped[0].item, '464');
assert.strictEqual(grouped[0].rows.length, 2);
assert.strictEqual(grouped[1].item, '465');

assert.strictEqual(
  L.specPdfUrl('464'),
  'https://ftp.txdot.gov/pub/txdot-info/cmd/cserve/specs/2024/standard/s464.pdf'
);

const b1 = L.barPercents(100, 50);
assert.strictEqual(b1.houston, 100);
assert.strictEqual(b1.statewide, 50);
const b2 = L.barPercents(null, 80);
assert.strictEqual(b2.houston, 0);
assert.strictEqual(b2.statewide, 100);
const b3 = L.barPercents(null, null);
assert.strictEqual(b3.houston, 0);
assert.strictEqual(b3.statewide, 0);

const detailMap = {
  by_code: {
    '465-6001': {
      houston_url: 'https://example.com/hil.pdf',
      statewide_url: 'https://example.com/sw.pdf',
      label: 'HIL-C-25'
    },
    '464-6001': {
      houston_url: null,
      statewide_url: 'https://example.com/pipe.pdf',
      label: 'SCP'
    },
    '999-6001': {
      houston_url: '',
      statewide_url: null
    }
  }
};

const d1 = L.resolveDetail(detailMap, '465-6001');
assert.strictEqual(d1.source, 'Houston');
assert.strictEqual(d1.url, 'https://example.com/hil.pdf');
assert.strictEqual(d1.label, 'HIL-C-25');

const d2 = L.resolveDetail(detailMap, '464-6001');
assert.strictEqual(d2.source, 'Statewide');
assert.strictEqual(d2.url, 'https://example.com/pipe.pdf');

assert.strictEqual(L.resolveDetail(detailMap, '999-6001'), null);
assert.strictEqual(L.resolveDetail(detailMap, 'no-such'), null);
assert.strictEqual(L.resolveDetail(null, '465-6001'), null);
assert.strictEqual(L.resolveDetail(detailMap, '465-6001').label.length > 0, true);

// Real generated map: statewide drainage sheets keyed on description
const real = require('./detail-map.json');
const pick = function (c) { return L.resolveDetail(real, c); };
assert.strictEqual(pick('465-6001').source, 'Houston');
assert.strictEqual(pick('466-6024').label, 'CH-FW-15');
assert.strictEqual(pick('466-6024').source, 'Statewide');
assert.strictEqual(pick('466-6143').label, 'FW-0');
assert.strictEqual(pick('467-6045').label, 'SETB-CD');
assert.strictEqual(pick('467-6110').label, 'SETB-PD');
assert.strictEqual(pick('467-7001'), null); // pipe runner
assert.strictEqual(pick('467-6006').label, 'SETP-FW-0 (assumed)');
assert.strictEqual(pick('462-6001').label, 'SCP-MD (assumed)');
assert.strictEqual(pick('460-6001'), null); // CMP: no sheet
Object.keys(real.by_code).forEach(function (c) {
  const e = real.by_code[c];
  if (e.assumed) assert.ok(/ \(assumed\)$/.test(e.label), c);
  if (/assumed/.test(e.label)) assert.ok(e.assumed, c);
});
Object.keys(real.by_code).forEach(function (c) {
  const e = real.by_code[c];
  const u = e.houston_url || e.statewide_url;
  assert.ok(/^https:\/\/ftp\.dot\.state\.tx\.us\/pub\/txdot-info\//.test(u), c);
});

// detailOrSpec fallback
const ds1 = L.detailOrSpec(real, '465-6001');
assert.strictEqual(ds1.kind, 'sheet');
assert.strictEqual(ds1.source, 'Houston');
const ds2 = L.detailOrSpec(real, '104-6001'); // removing concrete: no sheet
assert.strictEqual(ds2.kind, 'spec');
assert.strictEqual(ds2.url, L.specPdfUrl('104'));
assert.strictEqual(ds2.title, 'No standard sheet; spec only');
assert.strictEqual(L.detailOrSpec(real, '800-6001'), null); // 8xx: no verified spec
assert.strictEqual(L.detailOrSpec(real, '999-6001'), null);
assert.strictEqual(L.detailOrSpec(null, '420-6001').kind, 'spec');
assert.strictEqual(L.hasSpecPdf('801'), false);
assert.strictEqual(L.detailOrSpec(real, '666-6017') && L.detailOrSpec(real, '666-6017').kind, 'sheet');
assert.strictEqual(L.detailOrSpec(real, '450-6122').kind, 'spec'); // T80PP RF vs TS ambiguous

console.log('ok');

// Items without a 2024 standard spec PDF (e.g. 704, 708) must not get a header Spec link.
{
  const assert = require('assert');
  const L2 = require('./lookup.js');
  ['704', '708', '701', '800'].forEach(function (i) { assert.strictEqual(L2.hasSpecPdf(i), false, i); });
  ['700', '712', '464'].forEach(function (i) { assert.strictEqual(L2.hasSpecPdf(i), true, i); });
  const appSrc = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8');
  assert.ok(/L\.hasSpecPdf\(g\.item\) \? L\.specPdfUrl/.test(appSrc), 'header spec link gated');
  console.log('ok header spec gating');
}

// item-info.json: official titles + search on title/summary
{
  const assert = require('assert');
  const L3 = require('./lookup.js');
  const info = require('./item-info.json');
  assert.strictEqual(info.items['451'].title, 'Retrofit Railing');
  assert.strictEqual(info.items['451'].source, 'spec-2024');
  assert.strictEqual(info.items['464'].title, 'Reinforced Concrete Pipe');
  assert.strictEqual(info.items['800'].source, 'bid-data');
  Object.keys(info.items).forEach(function (k) {
    const e = info.items[k];
    assert.ok(e.title && e.title.length < 80, k);
    assert.strictEqual(e.source === 'spec-2024', L3.hasSpecPdf(k), k);
    if (e.summary) assert.ok(e.summary.length <= 300, k);
  });
  const rows = [{ bid_code: '451-6001', description: 'RAIL (TY T)' }, { bid_code: '464-6001', description: 'RC PIPE' }];
  assert.strictEqual(L3.filterRows(rows, 'retrofit').length, 0);
  assert.deepStrictEqual(L3.filterRows(rows, 'retrofit', info).map(r => r.bid_code), ['451-6001']);
  assert.deepStrictEqual(L3.filterRows(rows, 'storm drain', info).map(r => r.bid_code), ['464-6001']);
  const app = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8');
  assert.ok(/fetch\('\.\/item-info\.json'\)/.test(app));
  console.log('ok item-info');
}

// In-tool drainage examples: diagram + what the unit price covers + extract prices.
// No external example links. Unmapped codes and a missing catalog add nothing.
{
  const assert = require('assert');
  const fs = require('fs');
  const path = require('path');
  const L = require('./lookup.js');
  require('./examples.js');

  const catalog = {
    rules: [
      { item: '464', diagram: '', unit_how: 'skip me', included: ['no'], separate: ['no'], spec: 'x' },
      {
        item: '464',
        diagram: 'rcp',
        unit_how: 'Foot along the flow line of the barrel.',
        included: ['Furnish and join the pipe.'],
        separate: ['Excavation, bedding, and backfill are Item 400.'],
        spec: 'TxDOT 2024 Item 464, Measurement and Payment'
      },
      {
        item: '467',
        when: 'PIPE RUNNER',
        diagram: 'runners',
        unit_how: 'Each runner or assembly on one structure end.',
        included: ['Install the runners.'],
        separate: ['The pipe run is not this bid.'],
        spec: 'TxDOT 2024 Item 467, Payment'
      },
      {
        item: '467',
        diagram: 'set',
        unit_how: 'Each barrel at one structure end.',
        included: ['The sloped end treatment.'],
        separate: ['Riprap outside the plan limits is Item 432.'],
        spec: 'TxDOT 2024 Item 467, Payment'
      },
      {
        item: '496',
        when: 'PIPE',
        diagram: 'remove',
        unit_how: 'Foot of pipe removed.',
        included: ['Remove and dispose of the pipe.'],
        separate: ['The replacement pipe is its own item.'],
        spec: 'TxDOT 2024 Item 496, Payment'
      }
    ]
  };

  assert.strictEqual(L.resolveExample(null, '464-6001', 'RC PIPE'), null);
  assert.strictEqual(L.resolveExample({}, '464-6001', 'RC PIPE'), null);
  assert.strictEqual(L.resolveExample(catalog, '100-6001', 'PREPARING ROW'), null);
  assert.strictEqual(L.resolveExample(catalog, 'bad', 'RC PIPE'), null);

  const pipe = L.resolveExample(catalog, '464-6001', 'RC PIPE (CL III)(24 IN)');
  assert.strictEqual(pipe.diagram, 'rcp');
  assert.ok(pipe.separate.some(s => /Item 400/.test(s)));
  assert.ok(/Item 464/.test(pipe.spec));

  const runner = L.resolveExample(catalog, '467-7001', 'SET (PIPE RUNNER ASSEMBLY)');
  assert.strictEqual(runner.diagram, 'runners');
  const set = L.resolveExample(catalog, '467-6390', 'SET (TY II) (24 IN) (RCP) (4: 1) (C)');
  assert.strictEqual(set.diagram, 'set');

  assert.strictEqual(L.resolveExample(catalog, '496-6009', 'REMOV STR (BRIDGE 0 - 99 FT LENGTH)'), null);
  assert.strictEqual(L.resolveExample(catalog, '496-6007', 'REMOV STR (PIPE)').diagram, 'remove');

  const one = L.sampleFacts({
    side: 'Houston', n: 1, total_qty: 40, min: 10, median: 10, max: 10, unit: 'LF',
    let_date_min: '2024-09-06', let_date_max: '2026-10-22'
  });
  assert.strictEqual(one.lines.length, 1);
  assert.strictEqual(one.lines[0].price, 10);
  assert.strictEqual(one.lines[0].project, null);
  assert.strictEqual(one.lines[0].county, null);
  assert.strictEqual(one.lines[0].bid_qty, null);
  assert.strictEqual(one.lines[0].let_scope, 'dataset');

  const two = L.sampleFacts({ side: 'Statewide', n: 2, total_qty: 5, min: 8, median: 9, max: 11, unit: 'EA' });
  assert.strictEqual(two.lines.length, 2);
  assert.strictEqual(two.lines[0].price, 8);
  assert.strictEqual(two.lines[1].price, 11);

  const three = L.sampleFacts({ side: 'Houston', n: 12, total_qty: 1000, min: 70, median: 120, max: 400, unit: 'LF' });
  assert.strictEqual(three.lines.length, 3);
  assert.deepStrictEqual(three.lines.map(l => l.price), [70, 120, 400]);
  assert.ok(three.lines.every(l => l.project == null && l.county == null && l.bid_qty == null));

  assert.strictEqual(L.sampleFacts(null).lines.length, 0);
  assert.strictEqual(L.sampleFacts({ n: 0, min: 5 }).lines.length, 0);

  const svg = L.exampleSvg('rcp', 'LF');
  assert.ok(svg.indexOf('<svg') === 0);
  assert.ok(svg.indexOf('LF') !== -1);
  assert.ok(/pipe/i.test(svg));
  assert.ok(!/https?:|<(image|img|script)\b/i.test(svg));
  const unk = L.exampleSvg('not-a-diagram', 'CY');
  assert.ok(unk.indexOf('CY') !== -1);
  assert.ok(/No diagram/.test(unk));
  assert.ok(unk.indexOf('<svg') === 0);

  const html = L.examplePanelHtml(pipe, 'LF', three);
  // number line for low / typical / high, and the worked total at the typical price
  assert.ok(/class="bc-nline" style="--p:15\.2%"/.test(html), 'typical price placed on the number line');
  assert.ok(/class="bc-formula" data-price="120"/.test(html) && /\$12,000\.00/.test(html), 'quantity x typical price = total');
  assert.strictEqual(three.typical, 120);
  assert.ok(/class="bc-measure"/.test(html) && /class="bc-dim"/.test(html), 'measured part is marked for tracing');
  assert.ok(/bc-art-light/.test(html) && /bc-art-dark/.test(html), 'day and night drawings');
  // the drawing is built up in layers and every shape carries a role, so it can be drawn in order
  assert.ok(/<div class="bc-art">/.test(html) && /class="bc-replay"/.test(html), 'replay button beside the drawing');
  ['bc-head', 'bc-body', 'bc-mbox', 'bc-legend'].forEach(function (g) { assert.ok(html.indexOf('<g class="' + g + '">') !== -1, g); });
  ['this', 'other', 'ground', 'lead'].forEach(function (r) { assert.ok(html.indexOf('data-m="' + r + '"') !== -1, 'role ' + r); });
  assert.ok(!/<(rect|path|circle|ellipse|polygon|line|text)\b(?![^>]*data-m=)[^>]*>/.test(html.slice(html.indexOf('<svg'), html.lastIndexOf('</svg>'))), 'every shape has a role');
  assert.ok(html.indexOf('LF') !== -1);
  assert.ok(html.indexOf('Item 400') !== -1);
  assert.ok(html.indexOf('$70.00') !== -1);
  assert.ok(/Included in this price/.test(html) && /Paid separately/.test(html));
  assert.ok(/Individual projects are not shown/.test(html));
  assert.ok(!/not in this repo|build-prices/.test(html), 'no developer notes in the panel');
  assert.ok(!/<a\b/i.test(html));
  assert.ok(!/https?:/i.test(html));
  const bare = L.examplePanelHtml(pipe, 'LF', L.sampleFacts(null));
  assert.ok(/No low, typical, or high price is stored/.test(bare));
  assert.ok(!/<a\b/i.test(bare));

  const shipped = require('./code-examples.json');
  const samples = require('./code-example-samples.json');
  assert.ok(shipped.rules.length > 10);
  const known = new Set();
  shipped.rules.forEach(function (rule) {
    assert.ok(rule.diagram && rule.unit_how && rule.spec, rule.item);
    assert.ok(Array.isArray(rule.included) && rule.included.length, rule.item);
    assert.ok(Array.isArray(rule.separate) && rule.separate.length, rule.item);
    known.add(rule.diagram);
    const drawn = L.exampleSvg(rule.diagram, 'LF');
    assert.ok(drawn.indexOf('<svg') === 0, rule.diagram);
    assert.ok(!/https?:|<(image|img|script)\b/i.test(drawn), rule.diagram);
  });
  assert.ok(known.has('rcp') && known.has('set') && known.has('riprap-stone'));

  const prices = require('./prices.json');
  function row(code) {
    return prices.rows.find(function (r) { return r.bid_code === code; });
  }
  // Descriptions as of the Oct 2026 pull: the monthly refresh drops bids older than about two
  // years, so a code below may leave prices.json. These checks are about the example picked for
  // a code, so they use the stored description when the code is no longer in the price table.
  const DESC = {"400-6003":"STRUCT EXCAV (PIPE)","400-6025":"ROCK EXCAV (TUNNEL)","432-6001":"RIPRAP (CONC)(4 IN)","432-6031":"RIPRAP (STONE PROTECTION)(12 IN)","460-6001":"CMP (GAL STL 12 IN)","462-6001":"CONC BOX CULV (3 FT X 2 FT)","464-6001":"RC PIPE (CL III)(12 IN)","467-6390":"SET (TY II) (24 IN) (RCP) (4: 1) (C)","467-7001":"SET (PIPE RUNNER ASSEMBLY)","479-6002":"ADJUSTING INLETS","479-6005":"ADJUSTING MANHOLES (WATER VALVE BOX)","496-6007":"REMOV STR (PIPE)","496-6009":"REMOV STR (BRIDGE 0 - 99 FT LENGTH)"};
  function ex(code) {
    const r = row(code);
    const desc = r ? r.description : DESC[code];
    assert.ok(desc, code);
    return L.resolveExample(shipped, code, desc);
  }
  assert.strictEqual(ex('464-6001').diagram, 'rcp');
  assert.ok(/Item 400/.test(ex('464-6001').separate.join(' ')));
  assert.ok(/shaping the bed/i.test(ex('464-6001').included.join(' ')));
  assert.strictEqual(ex('460-6001').diagram, 'cmp');
  assert.strictEqual(ex('462-6001').diagram, 'box');
  assert.strictEqual(ex('467-7001').diagram, 'runners');
  assert.strictEqual(ex('467-6390').diagram, 'set');
  assert.ok(ex('432-6031'));
  assert.strictEqual(ex('432-6031').diagram, 'riprap-stone');
  assert.strictEqual(ex('432-6001').diagram, 'riprap-conc');
  assert.strictEqual(ex('400-6003').diagram, 'struct-ex-pipe');
  assert.strictEqual(ex('496-6007').diagram, 'remove');
  assert.strictEqual(ex('496-6009').diagram, 'remove-struct');
  assert.strictEqual(ex('479-6002').diagram, 'adjust');
  assert.strictEqual(ex('479-6005').diagram, 'adjust');
  assert.strictEqual(L.resolveExample(shipped, '100-6001', 'PREPARING ROW').diagram, 'prep-row');
  assert.strictEqual(L.resolveExample(shipped, '666-6017', 'REFL PAV MRKR TY I-C').diagram, 'marking');
  assert.strictEqual(L.resolveExample(shipped, '730-6001', 'FULL - WIDTH MOWING').diagram, 'roadside-maint');
  assert.strictEqual(ex('400-6025').diagram, 'deep-excav');
  // Four-digit special specs share the first three digits but are not that Item.
  // (they may borrow a standard drawing by their wording, but always through a special-spec rule)
  assert.ok(/^ss-/.test(L.resolveExample(shipped, '4021-6001', 'TIP TESTING(DRILL SHAFT)').id));
  assert.ok(/^ss-/.test(L.resolveExample(shipped, '4008-6001', 'TRENCH DRAIN').id));
  assert.ok(/^ss-/.test(L.resolveExample(shipped, '5061-7001', 'SUBSURFACE UTIL LOCATE (NON-PAVED AREA)').id));

  // Samples are the CSV min/median/max, Houston first. Not invented bid lines.
  function csvIndex(file) {
    const text = fs.readFileSync(path.join(__dirname, 'data', file), 'utf8');
    const lines = text.split(/\r?\n/);
    const head = lines[0].split(',');
    const idx = {};
    head.forEach(function (h, i) { idx[h] = i; });
    const map = Object.create(null);
    for (let i = 1; i < lines.length; i++) {
      if (!lines[i]) continue;
      const cols = lines[i].split(',');
      if (cols.length < head.length) continue;
      map[cols[0]] = cols;
    }
    return { idx: idx, map: map };
  }
  const hou = csvIndex('bid-unit-prices-houston.csv');
  const sw = csvIndex('bid-unit-prices-statewide.csv');
  function csvNum(cols, idx, name) { return Number(cols[idx[name]]); }
  ['464-6001', '465-6001', '402-6001', '506-6038'].forEach(function (code) {
    const sample = samples.by_code[code];
    const r = row(code);
    assert.ok(sample, code);
    assert.strictEqual(sample.project, null, code);
    assert.strictEqual(sample.county, null, code);
    assert.strictEqual(sample.bid_qty, null, code);
    assert.strictEqual(sample.let_scope, 'dataset', code);
    const preferHou = hou.map[code] && Number(hou.map[code][hou.idx.n_observations]) > 0;
    const src = preferHou ? hou : sw;
    const cols = src.map[code];
    assert.ok(cols, code);
    assert.strictEqual(sample.side, preferHou ? 'Houston' : 'Statewide', code);
    assert.strictEqual(sample.n, csvNum(cols, src.idx, 'n_observations'), code);
    assert.strictEqual(sample.min, csvNum(cols, src.idx, 'min_unit_price'), code);
    assert.strictEqual(sample.median, csvNum(cols, src.idx, 'median_unit_price'), code);
    assert.strictEqual(sample.max, csvNum(cols, src.idx, 'max_unit_price'), code);
    assert.strictEqual(sample.total_qty, csvNum(cols, src.idx, 'total_qty'), code);
    assert.strictEqual(sample.unit, r.unit, code);
    const facts = L.sampleFacts(sample);
    assert.ok(facts.lines.length >= 1 && facts.lines.length <= 3, code);
    facts.lines.forEach(function (line) {
      assert.strictEqual(line.project, null);
      assert.strictEqual(line.county, null);
    });
  });
  // by Item rather than one code each (730-6107, 496-6009, 100-6001 in Oct 2026), since the monthly refresh drops old bids
  const sampled = function (item) { return Object.keys(samples.by_code).some(function (c) { return c.indexOf(item + '-') === 0; }); };
  assert.ok(sampled('730'), 'maintenance codes have stored prices for their example');
  assert.ok(sampled('496'), 'bridge removal codes now have stored prices for their example');
  assert.ok(sampled('100'), 'earthwork codes now have stored prices for their example');

  const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8') +
    fs.readFileSync(path.join(__dirname, 'mobile.css'), 'utf8');
  assert.ok(/fetch\('\.\/code-examples\.json'\)/.test(app));
  assert.ok(/fetch\('\.\/code-example-samples\.json'\)/.test(app));
  assert.ok(/example-toggle/.test(app));
  assert.ok(/type="button"/.test(app));
  assert.ok(!/example\.json/.test(app));
  // Example sits in the existing Detail cell. It does not add a row under the code.
  assert.ok(/class="detail-actions"/.test(app));
  assert.ok(/aria-haspopup="dialog"/.test(app));
  assert.ok(/aria-controls="exampleSheetDialog"/.test(app));
  assert.ok(!/example-toggle-row/.test(app));
  assert.ok(!/example-panel-row/.test(app));
  assert.ok(!/colspan="8"/.test(app));
  assert.ok(/resolveExample\(exampleCatalog/.test(app));
  // One shared sheet: diagram, coverage, and stored prices. Close by button, Esc, or backdrop.
  assert.strictEqual((page.match(/id="exampleSheet"/g) || []).length, 1);
  assert.ok(/id="exampleSheetDialog"/.test(page));
  assert.ok(/role="dialog"/.test(page));
  assert.ok(/aria-modal="true"/.test(page));
  assert.ok(/class="example-close"/.test(page));
  assert.ok(/class="example-backdrop"/.test(page));
  assert.strictEqual((page.match(/id="examplePanel"/g) || []).length, 1);
  assert.ok(/example-close/.test(app));
  assert.ok(/example-backdrop/.test(app));
  assert.ok(/examplePanelHtml/.test(app));
  assert.ok(/keydown/.test(app) && /Escape/.test(app));
  assert.ok(/\.example-toggle\{[^}]*min-height:\s*44px/.test(css));
  assert.ok(/\.example-close\{[^}]*min-height:\s*44px/.test(css));
  assert.ok(/\.example-sheet\[hidden\]\{[^}]*display:\s*none/.test(css));
  console.log('ok code examples');
}

// Clearer prices: typical (median) price, range, confidence, and plain-word comparison.
{
  const row = { bid_code: '464-7005', description: 'RC PIPE', unit: 'LF',
    houston_avg: 200, houston_med: 120, houston_min: 70, houston_max: 400, houston_n: 12,
    statewide_avg: 110, statewide_med: 100, statewide_min: 50, statewide_max: 500, statewide_n: 300 };
  const p = L.priceSummary(row);
  assert.strictEqual(p.typical, 120, 'median, not the average, is the typical price');
  assert.strictEqual(p.source, 'Houston');
  assert.strictEqual(L.formatRange(p.min, p.max), '$70.00 to $400.00');
  assert.strictEqual(p.confidence.label, 'Strong');
  assert.strictEqual(L.confidence(5).label, 'Fair');
  assert.strictEqual(L.confidence(2).label, 'Thin');
  assert.strictEqual(L.confidence(1).why, '1 bid only');
  assert.strictEqual(L.compareSides(row).text, 'Houston 20% higher');
  assert.strictEqual(L.compareSides(Object.assign({}, row, { houston_n: 2 })).text, 'Too few Houston bids to compare');
  assert.strictEqual(L.compareSides(Object.assign({}, row, { houston_n: 0 })).text, 'Statewide only');
  assert.strictEqual(L.formatRange(5, 5), 'single price');
  // old data without a median still works, and resolvePrice (used by other tools) is unchanged
  assert.strictEqual(L.priceSummary(houstonRow).typical, 130.5);
  assert.strictEqual(L.resolvePrice(row).price, 200);
  const sw = L.priceSummary(Object.assign({}, row, { houston_n: 0 }));
  assert.strictEqual(sw.source, 'Statewide');
  assert.strictEqual(sw.typical, 100);
  const cheap = Object.assign({}, row, { bid_code: '464-7001', houston_med: 10 });
  const blank = { bid_code: '464-7009', description: 'X', unit: 'LF', houston_n: 0, statewide_n: 0 };
  assert.deepStrictEqual(L.sortRows([row, blank, cheap], 'price', 'asc').map(function (r) { return r.bid_code; }), ['464-7001', '464-7005', '464-7009']);
  assert.deepStrictEqual(L.sortRows([row, blank, cheap], 'price', 'desc').map(function (r) { return r.bid_code; }), ['464-7005', '464-7001', '464-7009']);
  assert.deepStrictEqual(L.sortRows([row, cheap], 'code', 'asc').map(function (r) { return r.bid_code; }), ['464-7001', '464-7005']);
  const shipped = require('./prices.json').rows;
  const withMed = shipped.filter(function (r) { return r.houston_med != null || r.statewide_med != null; });
  assert.strictEqual(withMed.length, shipped.length, 'every shipped row carries a median');
  const prow = shipped.find(function (r) { return r.bid_code === '100-6001'; });
  // the label follows the shipped bid count (Thin with Oct 2026's 2 Houston bids; it changes as bids come and go)
  const psum = L.priceSummary(prow);
  assert.strictEqual(psum.confidence.label, L.confidence(psum.n).label);
  const appSrc = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8');
  assert.ok(/Typical price/.test(appSrc) && /Confidence/.test(appSrc) && /sort-btn/.test(appSrc));
  assert.ok(!/price-bars|<th>n<\/th>|H \/ SW/.test(appSrc), 'old n column and bars are gone');
  console.log('ok clearer prices');
}

// Example graphics: every code draws its own picture from its own description.
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  let drawn = 0;
  prices.rows.forEach(function (r) {
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    if (!e) return;
    const svg = L.exampleSvg(e.diagram, r.unit, r.description);
    assert.ok(svg.indexOf('<svg') === 0 && !/No diagram|NaN|undefined/.test(svg), r.bid_code + ' ' + r.description);
    assert.ok(svg.indexOf('Unit: ' + r.unit) !== -1, r.bid_code);
    assert.ok(/HOW IT IS MEASURED/.test(svg) && /Paid by this price/.test(svg), r.bid_code);
    drawn++;
  });
  assert.ok(drawn > 1500, 'drainage and SW3P codes have graphics: ' + drawn);
  // the size, class and type in the description show up in the picture
  const p12 = A.exampleSvg('rcp', 'LF', 'RC PIPE (CL III)(12 IN)');
  const p60 = A.exampleSvg('rcp', 'LF', 'RC PIPE (CL V)(60 IN)');
  assert.ok(/12 in/.test(p12) && /Class III/.test(p12) && /60 in/.test(p60) && /Class V/.test(p60));
  assert.notStrictEqual(p12.replace(/12 in|Class III/g, ''), p60.replace(/60 in|Class V/g, ''), 'bigger pipe is drawn bigger');
  assert.ok(/3 ft x 2 ft/.test(A.exampleSvg('box', 'LF', 'CONC BOX CULV (3 FT X 2 FT)')));
  assert.ok(/arch/.test(A.exampleSvg('rcp', 'LF', 'RC PIPE (ARCH)(CL III)(DES 1)')));
  assert.ok(/slope 6:1/.test(A.exampleSvg('set', 'EA', 'SET (TY II) (18 IN) (CMP) (6: 1) (P)')));
  assert.ok(/flared wings/.test(A.exampleSvg('headwall', 'EA', 'HEADWALL (CH - FW - 30) (DIA= 36 IN)')));
  assert.ok(/30 degree skew/.test(A.exampleSvg('headwall', 'EA', 'HEADWALL (CH - FW - 30) (DIA= 36 IN)')));
  assert.ok(/wall height 11 ft/.test(A.exampleSvg('wingwall', 'EA', 'WINGWALL (FW - 0) (HW=11 FT)')));
  assert.ok(/box under the roadway/.test(A.exampleSvg('inlet', 'EA', 'INLET (COMPL)(PCU)(4FT)(BOTH)')));
  assert.ok(/grate/.test(A.exampleSvg('inlet', 'EA', 'INLET (COMPL)(PSL)(FG)(3FTX3FT-3FTX3FT)')));
  // the trench is drawn below the ground line, not above it
  assert.ok(/M48 92 L70 214 H194 L216 92 Z/.test(p12), 'trench runs from the ground (y 92) down to y 214');
  // removal codes and install codes of the same item differ
  assert.notStrictEqual(A.exampleSvg('silt-fence', 'LF', 'TEMP SEDMT CONT FENCE (INSTALL)'), A.exampleSvg('silt-fence', 'LF', 'TEMP SEDMT CONT FENCE (REMOVE)'));
  assert.notStrictEqual(A.exampleSvg('remove', 'EA', 'REMOV STR (INLET)'), A.exampleSvg('remove', 'EA', 'REMOV STR (HEADWALL)'));
  ['164-6001', '162-6002', '169-6001', '160-6003', '506-6001'].forEach(function (code) {
    const r = prices.rows.find(function (x) { return x.bid_code === code; });
    if (r) assert.ok(L.resolveExample(catalog, r.bid_code, r.description), 'SW3P code has an example: ' + code);
  });
  console.log('ok example graphics (' + drawn + ' codes)');
}

{
  const appSrc = require('fs').readFileSync(require('path').join(__dirname, 'app.js'), 'utf8');
  assert(/class="est-link" href="\.\.\/bid-estimator\/\?code=' \+ encodeURIComponent\(r\.bid_code\)/.test(appSrc), 'Estimate deep link on each row');
  console.log('ok estimate link');
}

// Forgiving search and work-type filters.
{
  const prices = require('./prices.json').rows;
  const info = require('./item-info.json');
  const find = function (q) { return L.filterRows(prices, q, info); };
  const codes = function (q) { return find(q).map(function (r) { return r.bid_code; }); };
  // a code typed with or without the dash, or with a space
  assert.deepStrictEqual(codes('4646003'), ['464-6003']);
  assert.deepStrictEqual(codes('464 6003'), ['464-6003']);
  assert.deepStrictEqual(codes('464-6003'), ['464-6003']);
  // plain words, any order, with the everyday name for the abbreviation TxDOT uses
  assert.ok(find('rcp 24 in').length > 0 && find('rcp 24 in').every(function (r) { return /24 ?IN/.test(r.description); }));
  assert.deepStrictEqual(codes('24" rcp'), codes('rcp 24 in'));
  assert.ok(find('silt fence').every(function (r) { return /SEDMT CONT FENCE/.test(r.description); }) && find('silt fence').length > 0);
  assert.ok(find('curb inlets').length > 0 && find('curb inlets').every(function (r) { return /INLET/.test(r.description) && /CURB/.test(r.description); }));
  assert.ok(find('manhole').every(function (r) { return /MANH/.test(r.description); }), 'a word found in descriptions does not pull in the whole item');
  assert.ok(find('reinforced concrete pipe').some(function (r) { return r.bid_code === '464-6003'; }));
  assert.strictEqual(find('qwertyz').length, 0);
  // work types
  assert.strictEqual(L.categoryOf('464-6003'), 'drainage');
  assert.strictEqual(L.categoryOf('506-6038'), 'erosion');
  assert.strictEqual(L.categoryOf('164-6001'), 'erosion');
  assert.strictEqual(L.categoryOf('360-6001'), 'pavement');
  assert.strictEqual(L.categoryOf('666-6001'), 'signs');
  const ids = L.CATEGORIES.map(function (c) { return c.id; });
  prices.forEach(function (r) { assert.ok(ids.indexOf(L.categoryOf(r.bid_code)) !== -1, r.bid_code); });
  // page wiring
  const fs = require('fs'), path = require('path');
  const app = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');
  const page = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  assert.ok(/id="catChips"/.test(page) && /id="quick"/.test(page) && /id="aboutBtn"/.test(page));
  assert.strictEqual((page.match(/class="disclaimer"/g) || []).length, 1, 'one info line');
  assert.ok(/ArrowDown/.test(app) && /stepRow/.test(app) && /ev\.key === '\/'/.test(app));
  assert.ok(/min-width: 1280px/.test(app), 'example docks beside the table on wide screens');
  console.log('ok search and filters');
}

// Earthwork, landscape, base and pavement examples (items 100 to 361).
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  let n = 0;
  prices.rows.forEach(function (r) {
    const m = /^(\d{3})-/.exec(r.bid_code);
    if (!m || Number(m[1]) > 361) return;
    assert.ok(L.resolveExample(catalog, r.bid_code, r.description), 'has an example: ' + r.bid_code + ' ' + r.description);
    n++;
  });
  // Floors here and below are about 75% of the Oct 2026 counts: they catch a broken or empty
  // price table but allow for codes that come and go with the monthly refresh.
  assert.ok(n > 1050, 'codes in items 100 to 361: ' + n);
  catalog.meta.road_set.items.forEach(function (item) {
    catalog.rules.filter(function (r) { return r.item === item; }).forEach(function (r) {
      assert.strictEqual(r.unverified, true, 'road rule is flagged until checked against the spec: ' + r.id);
      assert.ok(A.kinds.indexOf(r.diagram) !== -1, 'drawing exists: ' + r.diagram);
    });
  });
  // the depth, mix type and material in the description show up in the picture
  assert.ok(/flexible base, 8 in thick/.test(A.exampleSvg('flex-base', 'SY', 'FL BS (CMP IN PLACE)(TY A GR 1-2)(8")')));
  assert.ok(/2 to 6 in deep/.test(A.exampleSvg('remove-base', 'SY', 'REMOVING STAB BASE AND ASPH PAV (2"-6")')));
  assert.ok(/Superpave mix, Type B/.test(A.exampleSvg('hma', 'TON', 'SP MIXES SP-B PG64-22')) && /PG64-22/.test(A.exampleSvg('hma', 'TON', 'SP MIXES SP-B PG64-22')));
  assert.ok(/continuously reinforced/.test(A.exampleSvg('conc-pav', 'SY', 'CONC PVMT (CONT REINF - CRCP) (10")')));
  assert.ok(/0 to 2 in/.test(A.exampleSvg('planing', 'SY', 'PLANE ASPH CONC PAV(0" TO 2")')));
  assert.ok(/trunk 24 to 36 in/.test(A.exampleSvg('prep-row', 'EA', 'PREP ROW (TREE REMOVE) (24"-36" DIA)')));
  assert.ok(/30 gallon/.test(A.exampleSvg('planting', 'EA', 'PLANT MATERIAL (30 GAL) (TREE)')));
  assert.notStrictEqual(A.exampleSvg('remove-conc', 'LF', 'REMOVING CONC (CURB)'), A.exampleSvg('remove-conc', 'SY', 'REMOVING CONC (SIDEWALKS)'));
  console.log('ok road examples (' + n + ' codes)');
}

// Roadside and traffic control examples (items 500 to 585).
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  let n = 0;
  prices.rows.forEach(function (r) {
    const m = /^(5\d\d)-/.exec(r.bid_code);
    if (!m) return;
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    assert.ok(e, 'has an example: ' + r.bid_code + ' ' + r.description);
    assert.ok(A.kinds.indexOf(e.diagram) !== -1, e.diagram);
    n++;
  });
  assert.ok(n > 440, 'codes in the 500 items: ' + n);
  catalog.meta.roadside_set.items.forEach(function (item) {
    catalog.rules.filter(function (r) { return r.item === item; }).forEach(function (r) { assert.strictEqual(r.unverified, true, r.id); });
  });
  assert.ok(/low-profile/.test(A.exampleSvg('barrier', 'LF', 'PORT CTB (REMOVE)(LOW PROF)(TY 1)')) && /removed and hauled off/.test(A.exampleSvg('barrier', 'LF', 'PORT CTB (REMOVE)(LOW PROF)(TY 1)')));
  assert.ok(/42 in tall/.test(A.exampleSvg('barrier', 'LF', 'PERM CTB (SGL SLOPE) (TY 1) (42 )')));
  assert.ok(/6 ft tall/.test(A.exampleSvg('fence', 'LF', "CHAIN LINK FENCE (INSTALL) (6')")));
  assert.ok(/timber posts/.test(A.exampleSvg('guard-fence', 'LF', 'MTL W-BEAM GD FEN (TIM POST)')));
  assert.ok(/4 in thick/.test(A.exampleSvg('flatwork', 'SY', 'CONC SIDEWALKS (4")')));
  assert.ok(/double mailbox/.test(A.exampleSvg('mailbox', 'EA', 'MAILBOX INSTALL-D (TWG-POST) TY 1')));
  assert.notStrictEqual(A.exampleSvg('curb', 'LF', 'CONC CURB (TY II)'), A.exampleSvg('curb', 'LF', 'CONC CURB & GUTTER (TY I)'));
  console.log('ok roadside examples (' + n + ' codes)');
}

// Signs and pavement marking examples (items 636 to 678).
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  let n = 0;
  prices.rows.forEach(function (r) {
    if (!/^6(36|44|47|50|54|58|62|66|67|68|72|77|78)-/.test(r.bid_code)) return;
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    assert.ok(e, 'has an example: ' + r.bid_code + ' ' + r.description);
    assert.ok(A.kinds.indexOf(e.diagram) !== -1, e.diagram);
    const svg = A.exampleSvg(e.diagram, r.unit, r.description);
    assert.ok(!/NaN|undefined/.test(svg), 'clean drawing: ' + r.bid_code);
    n++;
  });
  assert.ok(n > 960, 'sign and marking codes: ' + n);
  catalog.meta.signs_set.items.forEach(function (item) {
    catalog.rules.filter(function (r) { return r.item === item; }).forEach(function (r) { assert.strictEqual(r.unverified, true, r.id); });
  });
  // color, width, pattern and material come from the description
  assert.ok(/yellow 6 in broken line/.test(A.exampleSvg('marking', 'LF', 'REFL PAV MRK TY I (Y)6"(BRK)(100MIL)')));
  assert.ok(/white arrow/.test(A.exampleSvg('marking', 'EA', 'REFL PAV MRK TY I (W)(ARROW)(100MIL)')));
  assert.ok(/110 ft span/.test(A.exampleSvg('overhead-sign', 'EA', 'INS OH SN SUP(110 FT BRDG)')));
  assert.ok(/15 ft arm/.test(A.exampleSvg('overhead-sign', 'EA', 'INS OH SN SUP(15 FT CANT)')));
  assert.ok(/two/.test(A.exampleSvg('small-sign', 'EA', 'IN SM RD SN SUP&AM TYS80(2)SA(U)')) && /Schedule 80/.test(A.exampleSvg('small-sign', 'EA', 'IN SM RD SN SUP&AM TYS80(2)SA(U)')));
  assert.ok(/mounted on guard fence/.test(A.exampleSvg('delineator', 'EA', 'INSTL DEL ASSM (D-SW)SZ (BRF)GF1 (BI)')));
  assert.ok(/removing the old 8 in/.test(A.exampleSvg('marking-elim', 'LF', 'ELIM EXT PAV MRK & MRKS (8")')));
  console.log('ok signs and markings examples (' + n + ' codes)');
}

// Bridge and structure examples (items 400 to 499).
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  let n = 0;
  prices.rows.forEach(function (r) {
    if (!/^4\d\d-/.test(r.bid_code)) return;
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    assert.ok(e, 'has an example: ' + r.bid_code + ' ' + r.description);
    assert.ok(A.kinds.indexOf(e.diagram) !== -1, e.diagram);
    assert.ok(!/NaN|undefined/.test(A.exampleSvg(e.diagram, r.unit, r.description)), 'clean drawing: ' + r.bid_code);
    n++;
  });
  assert.ok(n > 1590, 'codes in the 400 items: ' + n);
  catalog.rules.filter(function (r) { return /not yet been checked/.test(r.spec); }).forEach(function (r) { assert.strictEqual(r.unverified, true, r.id); });
  assert.ok(catalog.meta.structures_set.items.length > 25);
  // drainage rules still win over the new general ones
  assert.strictEqual(L.resolveExample(catalog, '496-6007', 'REMOV STR (PIPE)').diagram, 'remove');
  // the part, size and type in the description show up in the picture
  assert.ok(/I-girder, 54 in deep/.test(A.exampleSvg('bridge-part', 'LF', 'PRESTR CONC GIRDER (TX54)')));
  assert.ok(/box beam, 5 ft wide, 34 in deep/.test(A.exampleSvg('bridge-part', 'LF', 'PRESTR CONC BOX BEAM (5B34)')));
  assert.ok(/straddle cap/.test(A.exampleSvg('bridge-part', 'CY', 'CL C CONC (CAP)(STRDL)(MASS)')) && /mass concrete/.test(A.exampleSvg('bridge-part', 'CY', 'CL C CONC (CAP)(STRDL)(MASS)')));
  assert.ok(/Type T223, traffic rail/.test(A.exampleSvg('bridge-part', 'LF', 'RAIL (TY T223)')));
  assert.ok(/100 to 499 ft long/.test(A.exampleSvg('remove-struct', 'EA', 'REMOV STR (BRIDGE 100 - 499 FT LENGTH)')));
  const words = function (kind, unit, desc) { return A.exampleSvg(kind, unit, desc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  assert.ok(/36 in diameter/.test(words('drill-shaft', 'LF', 'DRILL SHAFT (36 IN)')) && /traffic signal pole/.test(words('drill-shaft', 'LF', 'DRILL SHAFT (TRF SIG POLE) (36 IN)')));
  assert.ok(/MSE wall/.test(words('ret-wall', 'SF', 'RETAINING WALL (MSE)')));
  assert.ok(/for a headwall/.test(A.exampleSvg('conc-pour', 'CY', 'CL C CONC (HEADWALL)')));
  assert.notStrictEqual(A.exampleSvg('bridge-part', 'CY', 'CL C CONC (ABUT)'), A.exampleSvg('bridge-part', 'CY', 'CL C CONC (COLUMN)'));
  console.log('ok structure examples (' + n + ' codes)');
}

// Signal, lighting and electrical examples (items 610 to 690).
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  const words = function (kind, unit, desc) { return A.exampleSvg(kind, unit, desc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  let n = 0;
  prices.rows.forEach(function (r) {
    if (!/^6\d\d-/.test(r.bid_code)) return;
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    assert.ok(e, 'has an example: ' + r.bid_code + ' ' + r.description);
    assert.ok(A.kinds.indexOf(e.diagram) !== -1, e.diagram);
    assert.ok(!/NaN|undefined/.test(A.exampleSvg(e.diagram, r.unit, r.description)), 'clean drawing: ' + r.bid_code);
    n++;
  });
  assert.ok(n > 1800, 'codes in the 600 items: ' + n);
  catalog.meta.electrical_set.items.forEach(function (item) {
    catalog.rules.filter(function (r) { return r.item === item; }).forEach(function (r) { assert.strictEqual(r.unverified, true, r.id); });
  });
  assert.ok(/40 ft above the road/.test(words('light-pole', 'EA', 'IN RD IL (TY SA) 40T-8 (250W EQ) LED')) && /transformer base/.test(words('light-pole', 'EA', 'IN RD IL (TY SA) 40T-8 (250W EQ) LED')));
  assert.ok(/150 ft tall/.test(words('high-mast', 'EA', 'HI MST IL POLE (150 FT)( 80 MPH)')));
  assert.ok(/Schedule 40/.test(words('conduit', 'LF', 'CONDT (PVC) (SCH 40) (2") (BORE)')) && /bored under the road/.test(words('conduit', 'LF', 'CONDT (PVC) (SCH 40) (2") (BORE)')));
  assert.ok(/5 wires inside one jacket/.test(words('wire', 'LF', 'TRF SIG CBL (TY A)(12 AWG)(5 CONDR)')));
  assert.ok(/24 x 36 x 36 in/.test(words('ground-box', 'EA', 'ITS GND BOX(PCAST) TY 1 (243636)')));
  assert.ok(/240\/480 volts, 100 amp/.test(words('elec-service', 'EA', 'ELC SRV TY A 240/480 100(SS)SS(E)GC(U)')));
  assert.ok(/two mast arms, 50 and 44 ft/.test(words('signal-pole', 'EA', "INS TRF SIG PL AM(S)2 ARM(50-44')LUM")));
  assert.ok(/green arrow/.test(words('signal-head', 'EA', 'VEH SIG SEC (12")LED(GRN ARW)')));
  assert.ok(/replacing: luminaire fixture \(LED\)/.test(words('elec-work', 'EA', 'REPLACE LUMINAIRE FIXTURE (LED)')));
  console.log('ok signal and lighting examples (' + n + ' codes)');
}

// Maintenance examples (items 700 to 800), and every standard item now has an example.
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  const words = function (kind, unit, desc) { return A.exampleSvg(kind, unit, desc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  let n = 0, all = 0;
  prices.rows.forEach(function (r) {
    if (!/^\d{3}-/.test(r.bid_code)) return;
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    assert.ok(e, 'has an example: ' + r.bid_code + ' ' + r.description);
    assert.ok(!/NaN|undefined/.test(A.exampleSvg(e.diagram, r.unit, r.description)), 'clean drawing: ' + r.bid_code);
    all++;
    if (/^[78]/.test(r.bid_code)) n++;
  });
  assert.ok(n > 550 && all > 5400, 'maintenance ' + n + ', all standard items ' + all);
  catalog.meta.maintenance_set.items.forEach(function (item) {
    catalog.rules.filter(function (r) { return r.item === item; }).forEach(function (r) { assert.strictEqual(r.unverified, true, r.id); });
  });
  assert.ok(/0 to 5 in deep/.test(words('pave-maint', 'SY', 'POTHOLE REPAIR(STANDARD)(0"-5" DEEP)')));
  assert.ok(/work tract 3 on the plans/.test(words('roadside-maint', 'AC', 'FULL - WIDTH MOWING - TRACT (3)')));
  assert.ok(/frontage roads/.test(words('roadside-maint', 'CYC', 'DEBRIS REMOVAL (FRONTAGE ROADS)')));
  assert.ok(/trunk 18 to 24 in across/.test(words('tree-work', 'EA', 'TREE REMOVAL (18" - 24" DIA)')));
  assert.ok(/19 to 24 in across/.test(words('drain-clean', 'LF', 'STORM SEWER CLEANING (PIPE)(19"-24"DIA)')));
  assert.ok(/model QUAD-ELITE, narrow/.test(words('rail-repair', 'EA', 'REMOVE (QUAD - ELITE) NARROW')));
  assert.ok(/layout type 3/.test(words('lane-closure', 'HR', 'LANE CLOSURE(HOURLY ONLY)(TYP 3)')));
  console.log('ok maintenance examples (' + n + ' codes, ' + all + ' standard codes in all)');
}

// Special-specification examples (four-digit items): every priced code now has an example.
{
  const A = require('./example-art.js');
  const catalog = require('./code-examples.json');
  const prices = require('./prices.json');
  const words = function (kind, unit, desc) { return A.exampleSvg(kind, unit, desc).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); };
  let n = 0, generic = 0;
  prices.rows.forEach(function (r) {
    const e = L.resolveExample(catalog, r.bid_code, r.description);
    assert.ok(e, 'has an example: ' + r.bid_code + ' ' + r.description);
    if (!/^\d{4}-/.test(r.bid_code)) return;
    assert.ok(/^ss-/.test(e.id), 'special specs use the special rules, not a standard Item: ' + r.bid_code + ' ' + e.id);
    assert.strictEqual(e.unverified, true);
    assert.ok(!/NaN|undefined/.test(A.exampleSvg(e.diagram, r.unit, r.description)), 'clean drawing: ' + r.bid_code);
    n++;
    if (e.diagram === 'special-item') generic++;
  });
  assert.ok(n > 3950, 'special-spec codes: ' + n);
  assert.ok(generic < n * 0.2, 'most special specs get a real drawing, generic: ' + generic);
  // a three-digit item never picks up a special rule
  assert.ok(!/^ss-/.test(L.resolveExample(catalog, '464-6001', 'RC PIPE (CL III)(24 IN)').id));
  assert.ok(/road salt/.test(words('material-supply', 'TON', 'CAT 4A SOD CHLORIDE (DEL)(SITE 1)')) && /site 1/.test(words('material-supply', 'TON', 'CAT 4A SOD CHLORIDE (DEL)(SITE 1)')));
  assert.ok(/State picks it up/.test(words('material-supply', 'TON', 'AGGR (TY B GR 4) (PICKUP)')));
  assert.ok(/sanitary sewer/.test(words('utility-line', 'EA', "SWR(MANHOLE 4'DIA)DEPTH 8'-10'")));
  assert.ok(/dry dock/.test(words('vessel-work', 'EA', 'DRY DOCKING')));
  assert.ok(/144 glass fibers/.test(words('wire', 'LF', 'FO CBL (144 SMF) (INS ONLY)')));
  assert.ok(/solid line/.test(words('marking', 'LF', 'MULTIPOLYMER PAV MRK (W)(4")(SLD)')) && /multipolymer/.test(words('marking', 'LF', 'MULTIPOLYMER PAV MRK (W)(4")(SLD)')));
  assert.ok(/no standard drawing/.test(words('special-item', 'EA', 'SOFTWARE PACKAGE')));
  assert.ok(generic < 250, 'special specs left on the general card: ' + generic);
  // special-only work gets its own picture, matched by its wording
  const kindOf = function (code, desc) { return L.resolveExample(catalog, code, desc).diagram; };
  assert.strictEqual(kindOf('5193-6105', 'CATENARY ASSEMBLY CA-06'), 'catenary');
  assert.strictEqual(kindOf('5195-6015', 'FURN&INST#15 LH POTO 136# WD,SW STD IN'), 'rail-track');
  assert.strictEqual(kindOf('4233-6001', "BORE 22' TUNNEL W/SEG LIN"), 'tunnel');
  assert.strictEqual(kindOf('4233-6009', 'INCLINOMETERS'), 'monitor');
  assert.strictEqual(kindOf('2001-7001', 'SNOW AND ICE CONTROL (TRUCK)'), 'snow-ice');
  assert.strictEqual(kindOf('7011-7003', 'CARPET CLEANING'), 'building-care');
  assert.strictEqual(kindOf('7040-7001', 'TRENCH EXCAVATION PROTECTION'), 'trench-protect');
  assert.strictEqual(kindOf('4122-6024', 'THERMO PIPE(24")(PP)(TY S)(TY II)'), 'thermo');
  assert.strictEqual(kindOf('8000-7008', 'AGGR (TY B GR 4) (PICKUP)'), 'material-supply', 'earlier special rules still win');
  assert.ok(/switch points/.test(words('rail-track', 'EA', 'FURN&INST#15 LH POTO 136# WD,SW STD IN')));
  assert.ok(/train/.test(words('catenary', 'EA', 'HANGER HA-100')) && /crossarm/.test(words('catenary', 'EA', 'PH(3) SINGLE X-ARM CONST')));
  console.log('ok special-spec examples (' + n + ' codes, ' + generic + ' with the general card)');
}

// Monthly refresh: build-csv.js turns raw low-bid lines into the Bid Cost price tables.
{
  const B = require('./build-csv.js');
  const fs = require('fs'), path = require('path'), os = require('os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bidcsv-'));
  const raw = path.join(tmp, 'lowbid.ndjson');
  const line = (code, desc, qty, price, district) => JSON.stringify({ bid_code: code, bid_item_description: desc, measurement_unit: 'LF',
    bid_item_quantity: String(qty), bid_item_unit_price_amount: String(price), project_actual_let_date: '2026-11-05T00:00:00.000', district_division: district });
  fs.writeFileSync(raw, [
    line('464-7001', 'RC PIPE (CL III)(18 IN)', 100, 80, 'Houston'),
    line('464-7001', 'RC PIPE (CL III)(18 IN)', 300, 100, 'Austin'),
    line('464-7001', 'RC PIPE (CL III)(18 IN)', 100, 120, 'Houston'),
    line('464-7001', 'RC PIPE (CL III)(18 IN)', 50, 0, 'Houston'),    // $0 bid: left out
    line('464-7001', 'RC PIPE (CL III)(18 IN)', 0, 90, 'Houston'),    // no quantity: left out
    line('432-7001', 'RIPRAP (CONC)(5 IN), "TY A"', 10, 700, 'Dallas')
  ].join('\n') + '\n');
  const r = B.readRaw(raw);
  assert.strictEqual(r.total, 6);
  assert.strictEqual(r.rows.length, 4);
  const sw = B.aggregate(r.rows);
  const pipe = sw.find(function (a) { return a.bid_code === '464-7001'; });
  assert.strictEqual(pipe.n_observations, 3);
  assert.strictEqual(pipe.median_unit_price, 100);
  assert.strictEqual(pipe.min_unit_price, 80);
  assert.strictEqual(pipe.max_unit_price, 120);
  assert.strictEqual(pipe.total_qty, 500);
  assert.strictEqual(pipe.weighted_avg_unit_price, 100);
  const hou = B.aggregate(r.rows.filter(function (x) { return x.district === 'Houston'; }));
  assert.strictEqual(hou.length, 1);
  assert.strictEqual(hou[0].median_unit_price, 100);
  const csv = B.toCsv(sw);
  assert.ok(csv.indexOf('"RIPRAP (CONC)(5 IN), ""TY A"""') > 0, 'quotes descriptions with commas');
  assert.strictEqual(csv.split('\n')[0], B.HEADER.join(','));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('ok monthly refresh price tables');
}
