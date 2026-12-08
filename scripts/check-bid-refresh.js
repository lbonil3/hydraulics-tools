#!/usr/bin/env node
/**
 * Safety check for the monthly bid price refresh (.github/workflows/refresh-bid-prices.yml).
 * Compares the freshly built price files in the working tree with the last committed
 * ones (git HEAD) and refuses obviously broken pulls: a short or failed download,
 * a letting window that went backwards, or Houston rows that vanished.
 *
 * Prints a short Markdown summary to stdout (used for the commit message, the run
 * summary and, if needed, the review issue). Exit 0 = looks right, 1 = do not publish.
 *
 * Usage: node scripts/check-bid-refresh.js --snapshot FILE   (before rebuilding: counts from the current files)
 *        node scripts/check-bid-refresh.js [FILE]            (after rebuilding: check, and compare with the snapshot)
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');

const readNew = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
function readOld(f) {
  try { return JSON.parse(execFileSync('git', ['show', 'HEAD:' + f], { cwd: root, encoding: 'utf8', maxBuffer: 64 << 20 })); }
  catch (e) { return null; }
}

/** Low-bid lines per letting month and per district, from the Bid Estimator shards on disk. */
function counts() {
  const dir = path.join(root, 'bid-estimator/data');
  const ix = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  const byMonth = {}, byDistrict = {};
  for (const f of fs.readdirSync(path.join(dir, 'items'))) {
    const sh = JSON.parse(fs.readFileSync(path.join(dir, 'items', f), 'utf8'));
    for (const c of Object.values(sh.codes)) for (const o of c.obs) {
      const m = String(o[3] || '').slice(0, 7), d = ix.districts[o[5]] || '?';
      byMonth[m] = (byMonth[m] || 0) + 1;
      byDistrict[d] = (byDistrict[d] || 0) + 1;
    }
  }
  return { byMonth, byDistrict };
}
if (process.argv[2] === '--snapshot') {
  fs.writeFileSync(process.argv[3], JSON.stringify(counts()));
  process.exit(0);
}
const snapFile = process.argv[2];

// TxDOT's Bid Tabulations keep a rolling window of about two years: each month the oldest
// lettings drop out and new ones come in. Line counts stay steady; rarely bid codes come and
// go (Dec 2026: lines -3%, Houston lines -7%, Houston codes -14%). So lines get the tight limit,
// codes a looser one.
const LINES = 0.9, HOU_LINES = 0.85, CODES = 0.8;
const problems = [];
const lines = [];

const pm = readNew('bid-cost/data/_meta.json');
const pmOld = readOld('bid-cost/data/_meta.json') || {};
const pj = readNew('bid-cost/prices.json');
const pjOld = readOld('bid-cost/prices.json') || { rows: [], meta: {} };
const ix = readNew('bid-estimator/data/index.json').meta;
const ixOld = (readOld('bid-estimator/data/index.json') || { meta: {} }).meta;

function ratio(name, now, before, min) {
  if (!before) return;
  if (!(now >= before * min)) problems.push(name + ' dropped from ' + before + ' to ' + now);
}
ratio('Low-bid lines', pm.n_low_bidder_rows, pmOld.n_low_bidder_rows, LINES);
ratio('Houston low-bid lines', pm.n_houston_rows, pmOld.n_houston_rows, HOU_LINES);
ratio('Bid codes (statewide)', pm.n_statewide, pmOld.n_statewide, CODES);
ratio('Bid codes (Houston)', pm.n_houston_codes, pmOld.n_houston_codes, CODES);
ratio('Bid Cost table rows', pj.rows.length, pjOld.rows.length, CODES);
ratio('Bid Estimator codes', ix.codes, ixOld.codes, CODES);
if (!(pm.n_houston_rows > 1000)) problems.push('Only ' + pm.n_houston_rows + ' Houston rows');
if (!(pj.rows.length > 5000)) problems.push('Only ' + pj.rows.length + ' Bid Cost rows');
if (!/^\d{4}-\d{2}-\d{2}$/.test(pm.max_date || '')) problems.push('No latest letting date');
if (pmOld.max_date && pm.max_date < pmOld.max_date) problems.push('Latest letting went backwards: ' + pmOld.max_date + ' to ' + pm.max_date);
if (ix.let_date_max !== pm.max_date) problems.push('Bid Cost and Bid Estimator disagree on the latest letting (' + pm.max_date + ' vs ' + ix.let_date_max + ')');

// Typical (median) price moves on well-used codes, for the summary.
const oldBy = new Map(pjOld.rows.map((r) => [r.bid_code, r]));
let compared = 0, moved = 0;
const moves = [];
for (const r of pj.rows) {
  const o = oldBy.get(r.bid_code);
  if (!o || !(r.statewide_n >= 20) || !(o.statewide_med > 0) || !(r.statewide_med > 0)) continue;
  compared++;
  const pct = (r.statewide_med / o.statewide_med - 1) * 100;
  if (Math.abs(pct) >= 10) moved++;
  if (pct !== 0) moves.push({ code: r.bid_code, desc: r.description, unit: r.unit, from: o.statewide_med, to: r.statewide_med, pct: pct });
}
moves.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct));
const newCodes = pj.rows.filter((r) => !oldBy.has(r.bid_code)).length;
const money = (x) => '$' + Number(x).toLocaleString('en-US', { maximumFractionDigits: 2 });

lines.push('### Bid price refresh, pulled ' + pm.access_date);
lines.push('');
lines.push('- Lettings: ' + pm.min_date + ' to ' + pm.max_date + (pmOld.max_date ? ' (was to ' + pmOld.max_date + ')' : ''));
lines.push('- Low-bid lines: ' + pm.n_low_bidder_rows.toLocaleString('en-US') + (pmOld.n_low_bidder_rows ? ' (was ' + pmOld.n_low_bidder_rows.toLocaleString('en-US') + ')' : ''));
lines.push('- Houston low-bid lines: ' + pm.n_houston_rows.toLocaleString('en-US') + (pmOld.n_houston_rows ? ' (was ' + pmOld.n_houston_rows.toLocaleString('en-US') + ')' : ''));
lines.push('- Bid codes: ' + pm.n_statewide.toLocaleString('en-US') + ' statewide, ' + pm.n_houston_codes.toLocaleString('en-US') + ' Houston; ' + newCodes + ' new to Bid Cost');
lines.push('- Codes with 20+ bids whose typical price moved 10% or more: ' + moved + ' of ' + compared);
if (moves.length) {
  lines.push('');
  lines.push('Biggest moves among codes with 20+ bids:');
  moves.slice(0, 5).forEach((m) => lines.push('- ' + m.code + ' ' + m.desc + ': ' + money(m.from) + ' to ' + money(m.to) + '/' + m.unit + ' (' + (m.pct >= 0 ? '+' : '') + m.pct.toFixed(0) + '%)'));
}
if (snapFile && fs.existsSync(snapFile)) {
  const before = JSON.parse(fs.readFileSync(snapFile, 'utf8')), after = counts();
  const diffs = (a, b) => [...new Set(Object.keys(a).concat(Object.keys(b)))].sort()
    .map((k) => [k, a[k] || 0, b[k] || 0]).filter((x) => x[1] !== x[2]);
  const dm = diffs(before.byMonth, after.byMonth), dd = diffs(before.byDistrict, after.byDistrict);
  if (dm.length || dd.length) {
    lines.push('');
    lines.push('<details><summary>Low-bid lines that changed, by letting month and district (before → after)</summary>');
    lines.push('');
    dm.forEach((x) => lines.push('- ' + (x[0] || 'no date') + ': ' + x[1] + ' → ' + x[2]));
    lines.push('');
    dd.forEach((x) => lines.push('- ' + x[0] + ': ' + x[1] + ' → ' + x[2]));
    lines.push('</details>');
  }
}
if (problems.length) {
  lines.push('');
  lines.push('**Not published, the pull looks wrong:**');
  problems.forEach((p) => lines.push('- ' + p));
}
console.log(lines.join('\n'));
process.exit(problems.length ? 1 : 0);
