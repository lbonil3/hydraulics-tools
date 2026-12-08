#!/usr/bin/env node
/**
 * Build the Bid Cost price tables in bid-cost/data/ from the raw low-bidder pull
 * made by bid-estimator/scripts/fetch-bids.js (TxDOT Open Data Bid Tabulations,
 * data.texas.gov de7b-7dna, bid_rank_sequence_number = 1):
 *
 *   data/bid-unit-prices-statewide.csv   one row per bid code, every district
 *   data/bid-unit-prices-houston.csv     one row per bid code, Houston District only
 *   data/_meta.json                      pull date, letting window and row counts
 *
 * Then run build-prices.js and build-example-samples.js (the monthly refresh
 * workflow does all of this; see .github/workflows/refresh-bid-prices.yml).
 *
 * Usage: node bid-cost/build-csv.js [raw=/tmp/estimator-raw/lowbid.ndjson]
 */
const fs = require('fs');
const path = require('path');

const HEADER = ['bid_code', 'description', 'unit', 'n_observations', 'total_qty', 'avg_unit_price',
  'median_unit_price', 'min_unit_price', 'max_unit_price', 'weighted_avg_unit_price'];

const num = (x) => (x == null || x === '' || Number.isNaN(Number(x)) ? null : Number(x));

function median(sorted) {
  const n = sorted.length;
  if (!n) return null;
  return n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
}

/** Round to 6 decimals and drop float noise (matches the October extract). */
function r6(x) {
  return Math.round(x * 1e6) / 1e6;
}

function top(map) {
  let best = '', bestN = -1;
  for (const [k, n] of map) if (n > bestN || (n === bestN && k < best)) { best = k; bestN = n; }
  return best;
}

/**
 * rows: [{ code, desc, unit, qty, price }]  (low-bidder lines with qty > 0 and price > 0)
 * returns one aggregate object per code, sorted by code.
 */
function aggregate(rows) {
  const by = new Map();
  for (const r of rows) {
    let c = by.get(r.code);
    if (!c) { c = { descs: new Map(), units: new Map(), prices: [], qty: 0, pq: 0 }; by.set(r.code, c); }
    c.descs.set(r.desc || '', (c.descs.get(r.desc || '') || 0) + 1);
    c.units.set(r.unit || '', (c.units.get(r.unit || '') || 0) + 1);
    c.prices.push(r.price);
    c.qty += r.qty;
    c.pq += r.qty * r.price;
  }
  return [...by.keys()].sort().map((code) => {
    const c = by.get(code);
    const p = c.prices.slice().sort((a, b) => a - b);
    const sum = p.reduce((a, b) => a + b, 0);
    return {
      bid_code: code,
      description: top(c.descs),
      unit: top(c.units),
      n_observations: p.length,
      total_qty: r6(c.qty),
      avg_unit_price: r6(sum / p.length),
      median_unit_price: r6(median(p)),
      min_unit_price: p[0],
      max_unit_price: p[p.length - 1],
      weighted_avg_unit_price: c.qty > 0 ? r6(c.pq / c.qty) : null
    };
  });
}

function csvField(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function toCsv(aggs) {
  return HEADER.join(',') + '\n' + aggs.map((a) => HEADER.map((h) => csvField(a[h])).join(',')).join('\n') + '\n';
}

/** Read the NDJSON pull into clean rows; also returns counts and the letting window. */
function readRaw(file) {
  const rows = [];
  let total = 0, dmin = '9', dmax = '0';
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line) continue;
    total++;
    const r = JSON.parse(line);
    const qty = num(r.bid_item_quantity), price = num(r.bid_item_unit_price_amount);
    if (!r.bid_code || !(qty > 0) || !(price > 0)) continue;
    const d = (r.project_actual_let_date || '').slice(0, 10);
    if (d && d < dmin) dmin = d;
    if (d && d > dmax) dmax = d;
    rows.push({ code: r.bid_code, desc: (r.bid_item_description || '').trim(), unit: (r.measurement_unit || '').trim(),
      qty: qty, price: price, district: r.district_division || '' });
  }
  return { rows, total, dmin, dmax };
}

function main() {
  const raw = process.argv[2] || '/tmp/estimator-raw/lowbid.ndjson';
  const dataDir = path.join(__dirname, 'data');
  const metaFile = path.join(path.dirname(raw), 'fetch-meta.json');
  const fetched = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : {};
  const { rows, total, dmin, dmax } = readRaw(raw);
  const houRows = rows.filter((r) => r.district === 'Houston');
  const sw = aggregate(rows);
  const hou = aggregate(houRows);
  fs.writeFileSync(path.join(dataDir, 'bid-unit-prices-statewide.csv'), toCsv(sw));
  fs.writeFileSync(path.join(dataDir, 'bid-unit-prices-houston.csv'), toCsv(hou));
  const meta = {
    access_date: fetched.accessed || new Date().toISOString().slice(0, 10),
    n_low_bidder_rows: total,
    n_rows_used: rows.length,
    n_master_codes: sw.length,
    n_statewide: sw.length,
    n_houston_rows: houRows.length,
    n_houston_codes: hou.length,
    min_date: dmin,
    max_date: dmax,
    source_url: 'https://data.texas.gov/dataset/Bid-Tabulations/de7b-7dna',
    total_dataset_note: 'Low bidder rows (bid_rank_sequence_number=1) with quantity and unit price above zero; Houston = district_division Houston'
  };
  fs.writeFileSync(path.join(dataDir, '_meta.json'), JSON.stringify(meta, null, 2));
  console.log('statewide ' + sw.length + ' codes, Houston ' + hou.length + ' codes, lettings ' + dmin + ' to ' + dmax);
}

if (require.main === module) main();
module.exports = { aggregate, toCsv, readRaw, HEADER };
