/* Culvert Claude – inputs, state, tabs, saving and rendering. */
(function () {
'use strict';
const $ = id => document.getElementById(id);
const f1 = v => isFinite(v) ? (+v).toFixed(1) : '—', f2 = v => isFinite(v) ? (+v).toFixed(2) : '—';
const KEY = 'culvertClaude.current.v1', DKEY = 'culvertClaude.designs.v1';
const DEFAULTS = {
  name: 'Example crossing', Q: 300, Qmin: 0, Qmax: 500, storms: '2-yr 120\n10-yr 210\n25-yr 255\n50-yr 300\n100-yr 345',
  shape: 'box', diaIn: 60, span: 7, rise: 5, material: 'concrete', n: 0.012, barrels: 1, inlet: 'b_30',
  invIn: 100, invOut: 99, length: 200,
  twMode: 'const', twEl: 101.5, chB: 10, chZ: 3, chS: 0.005, chN: 0.035, chInv: '',
  roadOn: true, crest: 108, roadLen: 100, roadWidth: 30, surface: 'paved', Cr: 3.0, sagDepth: 0,
  allowEl: 107, maxHWD: 1.5, maxV: 15, minV: 3, maxBarrels: 3
};
const isBox = d => d.shape === 'box', twIs = m => d => d.twMode === m, road = d => !!d.roadOn;
const FIELDS = [
  { g: 'Flow', items: [
    { k: 'name', label: 'Design name', type: 'text', help: 'A label for saving and comparing designs.' },
    { k: 'Q', label: 'Design discharge', unit: 'cfs', help: 'The flow the crossing must pass, e.g. the 50-year peak from Tc Studio. All checks use this flow.' },
    { k: 'Qmin', label: 'Curve from', unit: 'cfs', help: 'Lowest flow on the performance curve and summary table.' },
    { k: 'Qmax', label: 'Curve to', unit: 'cfs', help: 'Highest flow on the performance curve. Go above the design flow to see when the road overtops.' },
    { k: 'storms', label: 'Storm flows (label and cfs, one per line)', type: 'area', help: 'Each line becomes a row in the summary table and a point on the curve, e.g. "100-yr 345".' }]},
  { g: 'Barrel', items: [
    { k: 'shape', label: 'Shape', type: 'sel', opts: [['circular', 'Circular pipe'], ['box', 'Box culvert']], help: 'Pipes and boxes use different HDS-5 inlet charts.' },
    { k: 'diaIn', label: 'Diameter', unit: 'in', show: d => !isBox(d), help: 'Inside diameter of the pipe.' },
    { k: 'span', label: 'Span (width)', unit: 'ft', show: isBox, help: 'Inside width of each box cell.' },
    { k: 'rise', label: 'Rise (height)', unit: 'ft', show: isBox, help: 'Inside height of each box cell. HW/D uses this.' },
    { k: 'barrels', label: 'Number of barrels', unit: '#', help: 'Identical barrels side by side share the flow equally.' },
    { k: 'material', label: 'Material', type: 'sel', opts: Object.entries(CC.MATERIALS).map(([k, v]) => [k, v.name + (v.n ? ` (n ${v.n})` : '')]), help: 'Sets Manning n, which drives friction loss in outlet control.' },
    { k: 'n', label: 'Manning n', unit: '', show: d => d.material === 'custom', help: 'Roughness of the barrel. Concrete is about 0.012. Corrugated metal ranges from 0.022 to 0.027.' }]},
  { g: 'Inlet', items: [
    { k: 'inlet', label: 'Entrance type', type: 'sel', opts: d => CC.INLETS[d.shape].map(i => [i.id, i.name]), help: 'The edge and wingwall treatment sets the inlet-control equation and the entrance loss Ke.' }]},
  { g: 'Site', items: [
    { k: 'invIn', label: 'Inlet invert El', unit: 'ft', help: 'Flow line elevation at the upstream end.' },
    { k: 'invOut', label: 'Outlet invert El', unit: 'ft', help: 'Flow line elevation at the downstream end.' },
    { k: 'length', label: 'Barrel length', unit: 'ft', help: 'Length of the barrel along the flow line.' }]},
  { g: 'Tailwater', items: [
    { k: 'twMode', label: 'Tailwater from', type: 'sel', opts: [['free', 'Free outfall (none)'], ['const', 'Constant elevation'], ['channel', 'Downstream channel (Manning)']], help: 'Tailwater above critical depth backs water into the barrel and can switch the culvert to outlet control.' },
    { k: 'twEl', label: 'Tailwater El', unit: 'ft', show: twIs('const'), help: 'Water-surface elevation just downstream of the outlet.' },
    { k: 'chB', label: 'Channel bottom width', unit: 'ft', show: twIs('channel'), help: 'Trapezoidal channel bottom width.' },
    { k: 'chZ', label: 'Side slope (H:1V)', unit: 'H:V', show: twIs('channel'), help: 'Horizontal run per 1 ft of rise.' },
    { k: 'chS', label: 'Channel slope', unit: 'ft/ft', show: twIs('channel'), help: 'Longitudinal slope of the outfall channel.' },
    { k: 'chN', label: 'Channel n', unit: '', show: twIs('channel'), help: 'Manning n of the channel, e.g. 0.030–0.040 for grass.' },
    { k: 'chInv', label: 'Channel invert El', unit: 'ft', show: twIs('channel'), help: 'Leave blank to use the outlet invert.' }]},
  { g: 'Roadway', items: [
    { k: 'roadOn', label: 'Model overtopping', type: 'chk', help: 'When the pool rises above the crest, water flows over the road as a broad-crested weir.' },
    { k: 'crest', label: 'Low point of road El', unit: 'ft', show: road, help: 'Lowest elevation of the roadway profile.' },
    { k: 'roadLen', label: 'Overtopping length', unit: 'ft', show: road, help: 'Length of road (across the stream) that can carry flow.' },
    { k: 'sagDepth', label: 'Sag depth to ends', unit: 'ft', show: road, help: '0 for a flat crest. Otherwise the road rises this much from the low point to each end (V-shaped sag).' },
    { k: 'roadWidth', label: 'Road top width', unit: 'ft', show: road, help: 'Width of the embankment top in the direction of flow. Used for the weir coefficient.' },
    { k: 'surface', label: 'Surface', type: 'sel', show: road, opts: [['paved', 'Paved'], ['gravel', 'Gravel'], ['custom', 'Custom Cr']], help: 'HDS-5 Figure 3.11 gives Cr and submergence for paved and gravel roads.' },
    { k: 'Cr', label: 'Weir coefficient Cr', unit: '', show: d => road(d) && d.surface === 'custom', help: 'Typical 2.6–3.1 in US units.' }]},
  { g: 'Criteria', items: [
    { k: 'allowEl', label: 'Allowable HW El', unit: 'ft', help: 'Highest pool elevation allowed, e.g. shoulder elevation minus freeboard, or a building floor.' },
    { k: 'maxHWD', label: 'Max HW/D', unit: '', help: 'Limit on headwater depth over barrel rise. Many agencies use 1.2 to 1.5.' },
    { k: 'maxV', label: 'Max outlet velocity', unit: 'ft/s', help: 'Above this, plan outlet protection. Limits vary by agency and soil, often 10–15 ft/s.' },
    { k: 'minV', label: 'Min velocity (self-cleaning)', unit: 'ft/s', help: 'A warning only: below this, sediment may deposit.' },
    { k: 'maxBarrels', label: 'Max barrels for sizing', unit: '#', help: 'Upper limit used by "Size it".' }]}
];

let d = load();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) return Object.assign({}, DEFAULTS, s); } catch (e) {} return Object.assign({}, DEFAULTS); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} }
function designs() { try { return JSON.parse(localStorage.getItem(DKEY)) || []; } catch (e) { return []; } }
function setDesigns(a) { try { localStorage.setItem(DKEY, JSON.stringify(a)); } catch (e) {} }

/* ---------- form ---------- */
function buildForm() {
  const host = $('form'); host.innerHTML = '';
  FIELDS.forEach((grp, gi) => {
    const fs = document.createElement('fieldset'); fs.innerHTML = `<legend><i>${gi + 1}</i>${grp.g}</legend>`;
    grp.items.forEach(it => {
      if (it.show && !it.show(d)) return;
      const row = document.createElement('div'); row.className = 'f' + (it.type === 'chk' ? ' chk' : it.type === 'area' ? ' wide' : ''); row.dataset.k = it.k;
      const id = 'in_' + it.k;
      const lab = `<label for="${id}">${it.label}<span class="help" title="${it.help.replace(/"/g, '&quot;')}" aria-hidden="true">?</span></label>`;
      let ctl;
      if (it.type === 'sel') { const opts = typeof it.opts === 'function' ? it.opts(d) : it.opts; ctl = `<select id="${id}">${opts.map(([v, t]) => `<option value="${v}"${String(d[it.k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`; }
      else if (it.type === 'chk') ctl = `<input type="checkbox" id="${id}"${d[it.k] ? ' checked' : ''}>`;
      else if (it.type === 'area') ctl = `<textarea id="${id}" spellcheck="false">${esc(d[it.k])}</textarea>`;
      else if (it.type === 'text') ctl = `<input type="text" id="${id}" value="${esc(d[it.k])}">`;
      else ctl = `<div class="u"><input type="number" id="${id}" step="any" value="${d[it.k]}" inputmode="decimal">${it.unit ? `<em>${it.unit}</em>` : ''}</div>`;
      row.innerHTML = lab + ctl + `<div class="fhelp">${it.help}</div>`;
      fs.appendChild(row);
      const inp = row.querySelector('input,select,textarea');
      inp.addEventListener(it.type === 'sel' || it.type === 'chk' ? 'change' : 'input', () => {
        const v = it.type === 'chk' ? inp.checked : (it.type === 'sel' || it.type === 'text' || it.type === 'area' || inp.value === '') ? inp.value : +inp.value;
        d[it.k] = v;
        if (it.k === 'shape') { d.inlet = CC.INLETS[d.shape][d.shape === 'box' ? 1 : 0].id; d.material = d.shape === 'box' ? 'concrete' : d.material; }
        persist();
        if (it.type === 'sel' || it.type === 'chk') { buildForm(); focusField(it.k); }
        schedule();
      });
      row.addEventListener('mouseenter', () => CCDraw.Profile.highlight([it.k]));
      row.addEventListener('mouseleave', () => CCDraw.Profile.highlight(null));
    });
    if (grp.g === 'Site') { const s = (d.invIn - d.invOut) / d.length; fs.insertAdjacentHTML('beforeend', `<div class="derived">Slope ${isFinite(s) ? (s * 100).toFixed(2) + '%' : '—'}</div>`); }
    if (grp.g === 'Inlet') { const inl = CC.inletById(d.shape, d.inlet); fs.insertAdjacentHTML('beforeend', `<div class="derived">${inl.chart} · Form ${inl.form} · Ke ${inl.Ke}</div>`); }
    host.appendChild(fs);
  });
}
function focusField(k) { const e = $('in_' + k); if (e) e.focus({ preventScroll: true }); }
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }

function valid() {
  const errs = [];
  if (!(+d.Q > 0)) errs.push('Enter a design discharge above 0.');
  if (!(+d.length > 0)) errs.push('Barrel length must be above 0.');
  if (d.shape === 'box' ? !(+d.span > 0 && +d.rise > 0) : !(+d.diaIn > 0)) errs.push('Enter the barrel size.');
  if (!(+d.barrels >= 1)) errs.push('Use at least one barrel.');
  if (d.material === 'custom' && !(+d.n > 0)) errs.push('Enter Manning n.');
  if (d.twMode === 'channel' && !(+d.chS > 0 && +d.chN > 0)) errs.push('The channel needs a slope and n above 0.');
  if (d.roadOn && !(+d.roadLen > 0)) errs.push('Overtopping length must be above 0.');
  return errs;
}
function storms() {
  return String(d.storms || '').split(/\n+/).map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^(.*?)[\s,=:]+(-?[\d.]+)\s*$/); return m ? { name: m[1].trim() || 'Q', Q: +m[2] } : null; }).filter(s => s && s.Q > 0);
}

/* ---------- render ---------- */
let timer = 0, current = null, scrubQ = null;
function schedule() { clearTimeout(timer); timer = setTimeout(render, 140); }
function render() {
  const errs = valid();
  if (errs.length) { $('verdict').innerHTML = `<div class="big">Check inputs</div><div>${errs.join('<br>')}</div>`; return; }
  const Q = +d.Q, x = CC.crossing(d, Q), ck = CC.checks(d, x), Qover = CC.overtopQ(d);
  const rr = CC.riprap(x.b, x.b.Q);
  current = { x, ck, Qover, rr };
  verdict(x, ck);
  CCAnim.Tour.stop(); if (sweeping) sweep();
  scrubQ = null; setupScrub();
  $('story').innerHTML = CCExplain.narrative(d, x, { checks: ck, Qover, riprap: rr });
  $('steps').innerHTML = CCExplain.steps(d, x);
  $('gloss').innerHTML = CCExplain.glossary();
  const q0 = Math.max(0.5, +d.Qmin || 0), q1 = Math.max(+d.Qmax || Q * 1.5, Q * 1.05, q0 + 1);
  const perf = CC.performance(d, q0, q1, 40), st = storms().map(s => Object.assign(CC.crossing(d, s.Q), { name: s.name }));
  current.perf = perf; current.storms = st;
  if (!CCAnim.Stage.shown) CCAnim.Stage.intro(d, x); else CCAnim.Stage.to(x, 650);
  CCDraw.chart($('chart'), perf, d, x, { storms: st });
  table(q0, q1, st);
  CCDraw.section($('secIn'), d, x, 'inlet'); CCDraw.section($('secOut'), d, x, 'outlet');
  CCDraw.flowTypes($('ftypes'), x.b.usgs);
  outlet(x, rr);
  compare();
  $('sizeOut').innerHTML = '';
}
function verdict(x, ck) {
  const b = x.b, fail = ck.some(c => !c.ok && !c.warn);
  const k = (lab, val, cls) => `<div class="kpi ${cls || ''}"><span>${lab}</span><b>${val}</b></div>`;
  const c = id => { const e = ck.find(q => q.id === id); return e ? (e.ok ? 'ok' : e.warn ? 'warn' : 'bad') : ''; };
  $('verdict').innerHTML = `<div class="big">Headwater El<b>${f2(x.el)}</b><small>${CCExplain.barrelName(x.p)}${x.p.N > 1 ? ' × ' + x.p.N : ''} · <span class="pill ${b.control}">${b.control.toUpperCase()} CONTROL</span></small></div>
  <div class="kpis">${k('Result', fail ? 'Fails' : 'Passes', fail ? 'bad' : 'ok')}${k('HW depth', f2(x.HW) + ' ft')}${k('HW / D', f2(b.HWD), c('hwd'))}${k('Margin to allowable', f2(+d.allowEl - x.el) + ' ft', c('hwel'))}${k('Outlet V', f2(b.Vout) + ' ft/s', c('vout'))}${x.road ? k('Road', x.overtop ? f1(x.Qr) + ' cfs over' : 'No overtopping', c('over')) : ''}${k('Flow type', b.profType.code + (b.usgs ? ' · USGS ' + b.usgs : ''))}</div>`;
}
/* the profile is painted by the motion layer (anim.js): every change glides into place */
function profileOpts() { return { animate: $('tgAnim').checked, velColor: $('tgVel').checked, egl: $('tgEgl').checked, lines: $('tgLines').checked, mini: $('tgMini').checked, budget: $('tgBudget').checked }; }
CCAnim.Stage.init($('profile'), profileOpts, () => ({ d, perf: current && current.perf }), () => { $('vhi').textContent = f1(CCDraw.Profile.state.vmax) + ' ft/s'; $('vlo').textContent = '0'; });
function drawProfile(x, dur) { CCAnim.Stage.to(x, dur || 0); }
function setupScrub() {
  const s = $('qscrub'), top = Math.max(+d.Qmax || 0, +d.Q * 1.6);
  s.max = Math.ceil(top); s.step = top > 200 ? 1 : 0.1; s.value = +d.Q; $('qscrubv').textContent = f1(+d.Q) + ' cfs (design)';
}
function scrubLabel(q, x) { $('qscrubv').textContent = f1(q) + ' cfs' + (Math.abs(q - d.Q) < 1e-6 ? ' (design)' : '') + ` · HW El ${f2(x.el)} · ${x.b.control}`; }
let scrubRaf = 0;
function scrubTo(q) {
  scrubQ = q; CCAnim.Tour.stop();
  cancelAnimationFrame(scrubRaf); // solve at most once per frame while dragging
  scrubRaf = requestAnimationFrame(() => { const x = CC.crossing(d, Math.max(q, 0.01)); scrubLabel(q, x); drawProfile(x, 260); });
}
let sweeping = false;
function sweep() {
  if (sweeping) { CCAnim.Sweep.stop(); return; }
  CCAnim.Tour.stop(); sweeping = true; $('btnSweep').textContent = '■ Stop';
  const s = $('qscrub');
  CCAnim.Sweep.start(Object.assign({}, d), +s.max, (q, x) => { s.value = q; scrubQ = q; scrubLabel(q, x); }, () => { sweeping = false; $('btnSweep').textContent = '▶ Sweep'; });
}
function table(q0, q1, st) {
  const rows = [];
  const addRow = (lab, r, cls) => rows.push({ lab, r, cls });
  CC.performance(d, q0, q1, 10).forEach(r => addRow('', r));
  st.forEach(r => addRow(r.name, r));
  addRow('Design', current.x, 'design');
  rows.sort((a, b) => a.r.Qt - b.r.Qt);
  const H = ['Label', 'Total Q', 'Culvert Q', 'Road Q', 'HW El', 'HW/D', 'IC depth', 'OC depth', 'Control', 'Flow', 'yn', 'dc', 'y out', 'TW depth', 'V out', 'TW V'];
  const body = rows.map(({ lab, r, cls }) => { const b = r.b; return `<tr class="${cls || ''}${r.overtop ? ' over' : ''}"><td>${esc(lab)}</td><td>${f1(r.Qt)}</td><td>${f1(r.Qc)}</td><td>${f1(r.Qr)}</td><td>${f2(r.el)}</td><td>${f2(b.HWD)}</td><td>${f2(b.ic.HW)}</td><td>${b.oc && !b.oc.na ? f2(b.oc.HW) : 'n/a'}</td><td><span class="pill ${b.control}">${b.control}</span></td><td>${b.profType.code}</td><td>${isFinite(b.yn) ? f2(b.yn) : '∞'}</td><td>${f2(b.dc)}</td><td>${f2(b.yOut)}</td><td>${f2(r.tw.depth)}</td><td>${f2(b.Vout)}</td><td>${isFinite(r.tw.V) ? f2(r.tw.V) : '—'}</td></tr>`; }).join('');
  $('sumtable').innerHTML = `<table class="sum"><thead><tr>${H.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table><p class="note">Flows in cfs, depths and elevations in ft, velocities in ft/s. IC/OC depth = inlet/outlet-control headwater depth above the inlet invert.</p>`;
  current.tableRows = rows; current.tableHead = H;
}
function csv() {
  const r = current.tableRows, H = current.tableHead;
  const lines = [H.join(',')].concat(r.map(({ lab, r: x }) => { const b = x.b; return [lab, x.Qt, x.Qc, x.Qr, x.el, b.HWD, b.ic.HW, b.oc && !b.oc.na ? b.oc.HW : '', b.control, b.profType.code, isFinite(b.yn) ? b.yn : '', b.dc, b.yOut, x.tw.depth, b.Vout, isFinite(x.tw.V) ? x.tw.V : ''].map(v => typeof v === 'number' ? v.toFixed(3) : '"' + String(v).replace(/"/g, '""') + '"').join(','); }));
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = (d.name || 'culvert').replace(/[^\w-]+/g, '_') + '_summary.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function outlet(x, rr) {
  const b = x.b, kv = (k, v) => `<span>${k}</span><b>${v}</b>`;
  $('outletInfo').innerHTML = `<div class="kv">${kv('Outlet depth', f2(b.yOut) + ' ft')}${kv('Outlet velocity', f2(b.Vout) + ' ft/s')}${kv('Outlet Froude', isFinite(b.FrOut) ? f2(b.FrOut) : 'full barrel')}${kv('Tailwater depth', f2(x.tw.depth) + ' ft')}${kv('Channel velocity', isFinite(x.tw.V) ? f2(x.tw.V) + ' ft/s' : '—')}${x.tw.shear ? kv('Channel shear', f2(x.tw.shear) + ' lb/ft²') : ''}${kv('Velocity limit', f1(+d.maxV) + ' ft/s')}</div>
  <p class="note">${b.Vout > +d.maxV ? 'Outlet velocity exceeds the limit: protect the outlet.' : 'Outlet velocity is within the limit.'} ${rr.basin ? 'Froude above 2.5: HEC-14 points to a stilling basin rather than an apron.' : ''}</p>`;
  CCDraw.apron($('apron'), rr, b);
  $('apronInfo').innerHTML = rr.tooBig ? '<p class="note">The computed D50 is above class 6 (22 in): consider a riprap basin or a USBR stilling structure (HEC-14 Ch. 10–11).</p>' :
    `<div class="kv">${kv('D50', f1(rr.D50in) + ' in')}${kv('Apron class', rr.cls)}${kv('Length', f1(rr.length) + ' ft')}${kv('Width at outlet / end', f1(rr.width) + ' / ' + f1(rr.widthEnd) + ' ft')}${kv('Thickness', f1(rr.thick) + ' ft')}${kv('TW used', f2(rr.TWused) + ' ft')}</div><p class="note">D50 = 0.2·D·(Q/(√g·D<sup>2.5</sup>))<sup>4/3</sup>·(D/TW), with TW held between 0.4D and D.</p>`;
}

/* ---------- sizing ---------- */
function size() {
  $('sizeOut').innerHTML = '<p>Working…</p>';
  setTimeout(() => {
    const a = CC.autosize(d);
    if (!a.best) { $('sizeOut').innerHTML = `<p class="warn">No ${d.shape === 'box' ? 'box' : 'pipe'} size up to ${d.maxBarrels} barrels passes at ${f1(+d.Q)} cfs. Try another inlet, allow more barrels, or check the allowable headwater.</p>`; return; }
    $('sizeOut').innerHTML = '<div class="opts">' + a.options.map((o, i) => `<div class="opt ${i ? '' : 'best'}"><div><b>${o.N} × ${o.size.label}</b> ${i ? '' : '· smallest that works'}<br><small>HW El ${f2(o.x.el)} · HW/D ${f2(o.x.b.HWD)} · ${o.x.b.control} control · V out ${f2(o.x.b.Vout)} ft/s${o.vOK ? '' : ' (over velocity limit)'} · opening ${f1(o.area)} ft²</small></div><button type="button" data-i="${i}">Use</button></div>`).join('') + `</div><p class="note">${a.tried} combinations checked.</p>`;
    $('sizeOut').querySelectorAll('button[data-i]').forEach(btn => btn.onclick = () => { const o = a.options[+btn.dataset.i]; Object.assign(d, o.size, { barrels: o.N }); delete d.A; delete d.label; persist(); buildForm(); render(); toast('Applied ' + o.N + ' × ' + o.size.label); });
  }, 30);
}

/* ---------- saved designs ---------- */
function save() {
  const list = designs(), name = (d.name || 'Design').trim(), i = list.findIndex(x => x.name === name), item = { name, d: Object.assign({}, d), at: new Date().toISOString() };
  if (i >= 0) list[i] = item; else list.push(item); setDesigns(list); compare(); toast('Saved "' + name + '"');
}
function compare() {
  const list = designs();
  if (!list.length) { $('compareOut').innerHTML = '<p class="note">No saved designs yet. Change the name under Flow, then press <b>Save design</b> to keep alternatives side by side.</p>'; return; }
  const rows = list.map((it, i) => { const dd = Object.assign({}, DEFAULTS, it.d), x = CC.crossing(dd, +dd.Q), ck = CC.checks(dd, x), fail = ck.some(c => !c.ok && !c.warn);
    return `<tr><td>${esc(it.name)}</td><td>${dd.barrels} × ${CCExplain.barrelName(x.p)}</td><td>${f1(+dd.Q)}</td><td>${f2(x.el)}</td><td>${f2(x.b.HWD)}</td><td><span class="pill ${x.b.control}">${x.b.control}</span></td><td>${f2(x.b.Vout)}</td><td>${x.overtop ? f1(x.Qr) : '0'}</td><td>${fail ? '✕' : '✓'}</td><td><button class="ghost sm" data-load="${i}">Open</button><button class="ghost sm" data-del="${i}">Delete</button></td></tr>`; }).join('');
  $('compareOut').innerHTML = `<div class="tablewrap"><table class="sum"><thead><tr><th>Name</th><th>Barrel</th><th>Q</th><th>HW El</th><th>HW/D</th><th>Control</th><th>V out</th><th>Road Q</th><th>Pass</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  $('compareOut').querySelectorAll('[data-load]').forEach(b => b.onclick = () => { d = Object.assign({}, DEFAULTS, list[+b.dataset.load].d); persist(); buildForm(); render(); toast('Opened "' + d.name + '"'); });
  $('compareOut').querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const it = list[+b.dataset.del]; if (!confirm('Delete saved design "' + it.name + '"?')) return; list.splice(+b.dataset.del, 1); setDesigns(list); compare(); });
}
function toast(msg) { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800); }

/* ---------- wiring ---------- */
document.querySelectorAll('.tabs button').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('on', b === btn));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('on', p.id === 'p-' + btn.dataset.tab));
}));
['tgAnim', 'tgVel', 'tgEgl', 'tgLines', 'tgMini'].forEach(id => $(id).addEventListener('change', () => { if (current && CCAnim.Stage.shown && !CCAnim.Tour.on) CCAnim.Stage.paint(CCAnim.Stage.shown); }));
$('tgBudget').addEventListener('change', () => { if (!current || !CCAnim.Stage.shown || CCAnim.Tour.on) return; CCAnim.Stage.paint(CCAnim.Stage.shown); if ($('tgBudget').checked) { CCAnim.Stage.svg.querySelectorAll('.budget').forEach(n => n.remove()); CCAnim.Budget.draw(CCAnim.Stage.svg, d, CCAnim.Stage.shown, {}); } });
$('qscrub').addEventListener('input', e => scrubTo(+e.target.value));
$('btnSweep').onclick = sweep;
$('btnDesignQ').onclick = () => { if (sweeping) sweep(); CCAnim.Tour.stop(); $('qscrub').value = d.Q; scrubQ = null; $('qscrubv').textContent = f1(+d.Q) + ' cfs (design)'; drawProfile(current.x, 800); };
CCAnim.Tour.mount($('stage'));
CCAnim.Tour.onStop = () => { $('btnTour').textContent = '▶ Walk me through it'; };
$('btnTour').onclick = () => {
  if (CCAnim.Tour.on) { CCAnim.Tour.stop(); return; }
  if (sweeping) sweep();
  const go = () => { $('btnTour').textContent = '■ End walk-through'; CCAnim.Tour.start(() => ({ d, x: current.x, checks: current.ck })); };
  if (scrubQ != null) { $('btnDesignQ').onclick(); setTimeout(go, 850); } else go();
};
$('btnSize').onclick = size; $('btnSave').onclick = save; $('btnCsv').onclick = csv;
$('btnPrint').onclick = () => window.print();
$('btnReset').onclick = () => { if (!confirm('Replace the current inputs with the example crossing? Saved designs are kept.')) return; d = Object.assign({}, DEFAULTS); persist(); buildForm(); render(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { CCDraw.Profile.stop(); if (sweeping) sweep(); } else if (current && $('tgAnim').checked) CCDraw.Profile.run(); });
buildForm(); render();
window.CCApp = { get d() { return d; }, get current() { return current; }, render };
})();
