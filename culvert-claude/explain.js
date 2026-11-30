/* Culvert Claude – plain-language explanation and the worked calculation, generated from the results. */
(function () {
'use strict';
const f1 = v => isFinite(v) ? (+v).toFixed(1) : '—', f2 = v => isFinite(v) ? (+v).toFixed(2) : '—', f3 = v => isFinite(v) ? (+v).toFixed(3) : '—';
const pct = v => (v * 100).toFixed(2) + '%';
function barrelName(p) { return p.shape === 'box' ? `${trim(p.span)}′ × ${trim(p.rise)}′ box` : `${Math.round(p.rise * 12)}″ pipe`; }
function trim(v) { return (+v).toFixed(2).replace(/\.?0+$/, ''); }

function narrative(d, x, ctx) {
  const b = x.b, p = x.p, N = p.N, D = p.rise, ck = ctx.checks, out = [];
  const fails = ck.filter(c => !c.ok && !c.warn), warns = ck.filter(c => !c.ok && c.warn);
  const margin = +d.allowEl - x.el;
  const what = `${N > 1 ? N + ' × ' : ''}${barrelName(p)}`;
  out.push(`<p class="lead">${fails.length ? '<span class="tag bad">Does not pass</span>' : '<span class="tag ok">Passes</span>'} The ${what} carries <b>${f1(x.Qc)} cfs</b>${x.overtop ? ` while <b>${f1(x.Qr)} cfs</b> spills over the road` : ''}. The pool upstream stands at <b>El ${f2(x.el)}</b>, ${margin >= 0 ? `<b>${f2(margin)} ft below</b>` : `<b>${f2(-margin)} ft above</b>`} the allowable headwater. <b>${b.control === 'inlet' ? 'Inlet' : 'Outlet'} control</b> governs.</p>`);

  // control
  const icHW = b.ic.HW, ocHW = b.oc && !b.oc.na ? b.oc.HW : null;
  if (b.control === 'inlet') {
    const reg = { unsubmerged: 'The entrance is not submerged, so it behaves like a <b>weir</b>: water spills over the invert lip and passes through critical depth just inside the barrel.',
      submerged: 'The entrance is submerged, so it behaves like an <b>orifice</b>: the pool pushes water through the opening, and its capacity grows only with the square root of the head.',
      transition: 'The entrance sits between weir and orifice behavior. HDS-5 blends the two equations across this transition zone.' }[b.ic.regime] || '';
    out.push(sec('Why the inlet controls', `<p>The opening itself is the bottleneck. To force ${f1(b.Q)} cfs into each barrel, the pool must rise to <b>${f2(icHW)} ft</b> above the inlet invert (HW/D = ${f2(b.ic.ratio)}). ${ocHW != null ? `Downstream friction, losses and tailwater would only need <b>${f2(ocHW)} ft</b>, so the barrel has spare capacity it cannot use.` : 'The barrel runs supercritical and cannot back water up to the inlet, so outlet control does not apply.'}</p><p>${reg}</p>`));
  } else {
    out.push(sec('Why the outlet controls', `<p>The barrel, not the entrance, limits the flow. Friction along ${f1(p.L)} ft of ${b.n === 0.012 ? 'smooth' : 'rough'} barrel (n = ${b.n}), the entrance and exit losses${b.tw > 0 ? ', and the tailwater pressing back on the outlet' : ''} need a pool <b>${f2(ocHW)} ft</b> deep. The entrance alone would only need ${f2(icHW)} ft.</p><p>Here, inlet improvements such as bevels or flared wingwalls <b>will not lower the headwater</b> much. A larger or smoother barrel, an extra barrel, or a lower tailwater will.</p>`));
  }

  // inside the barrel
  const sc = { mild: 'mild', steep: 'steep', critical: 'critical', horizontal: 'flat', adverse: 'adverse' }[b.slopeClass];
  let inside = `<p>The barrel slope is ${pct(b.S)}. Normal depth (where gravity and friction balance) is <b>${isFinite(b.yn) ? f2(b.yn) + ' ft' : 'undefined on this slope'}</b>, and critical depth (the minimum-energy depth) is <b>${f2(b.dc)} ft</b>. That makes this a <b>${sc} slope</b>`;
  inside += b.slopeClass === 'steep' ? ': left alone, the water runs fast and shallow (supercritical).' : b.slopeClass === 'mild' ? ': left alone, the water runs deep and slow (subcritical).' : '.';
  inside += `</p><p><b>${b.profType.code}</b> · ${b.profType.text}.`;
  if (b.jump && b.jump.type === 'inside') inside += ` The tailwater forces a <b>hydraulic jump ${f1(b.jump.x)} ft from the inlet</b>: the depth leaps from ${f2(b.jump.y1)} ft to ${f2(b.jump.y2)} ft. That turbulence is hard on joints and the barrel floor.`;
  if (b.profile.some(q => q.full)) { const nf = b.profile.filter(q => q.full).length / b.profile.length; inside += ` About <b>${Math.round(nf * 100)}%</b> of the barrel flows full, under pressure.`; }
  inside += '</p>';
  if (b.usgs) inside += `<p>USGS flow <b>type ${b.usgs}</b> (${CC.USGS[b.usgs].name.toLowerCase()}). ${CC.USGS[b.usgs].when}</p>`;
  out.push(sec('Inside the barrel', inside));

  // outlet
  const Vch = x.tw.V;
  let o = `<p>Water leaves the barrel at <b>${f2(b.Vout)} ft/s</b> with a depth of ${f2(b.yOut)} ft${isFinite(b.FrOut) ? ` (Froude ${f2(b.FrOut)}, ${b.FrOut > 1 ? 'supercritical' : 'subcritical'})` : ', barrel full'}.`;
  if (isFinite(Vch) && Vch > 0) o += ` The downstream channel runs ${f2(Vch)} ft/s, so the outlet jet is <b>${f1(b.Vout / Vch)}×</b> faster than the channel.`;
  o += '</p>';
  const rr = ctx.riprap;
  if (b.Vout > +d.maxV) o += `<p class="warn">The outlet velocity is over the ${f1(+d.maxV)} ft/s limit. Expect scour without protection or an energy dissipator.</p>`;
  if (rr && !rr.tooBig && rr.cls) o += `<p>A HEC-14 riprap apron would use <b>class ${rr.cls}</b> stone (D50 ≈ ${f1(rr.D50in)} in), about <b>${f1(rr.length)} ft long</b> and ${f1(rr.thick)} ft thick.</p>`;
  else if (rr && rr.tooBig) o += '<p class="warn">The stone size needed is larger than any HEC-14 apron class. Use a riprap basin or a stilling structure.</p>';
  out.push(sec('At the outlet', o));

  // road
  if (x.road) {
    let r = '';
    if (x.overtop) r = `<p>The road overtops at the design flow: <b>${f1(x.Qr)} cfs</b> spills across ${f1(x.roadFlow.wet)} ft of roadway, up to ${f2(x.roadFlow.hmax)} ft deep (weir coefficient Cr ≈ ${f2(x.roadFlow.Cr)}${x.roadFlow.kt < 0.999 ? `, submergence factor kt ${f2(x.roadFlow.kt)}` : ''}). The culvert and the road share the flow at the same headwater.</p>`;
    else r = `<p>The pool stays <b>${f2(x.crest - x.el)} ft below</b> the road crest (El ${f2(x.crest)}).${ctx.Qover ? ` The road starts to overtop at about <b>${f1(ctx.Qover)} cfs</b>, ${f1(ctx.Qover / x.Qt * 100 - 100)}% above the design flow.` : ''}</p>`;
    out.push(sec('Roadway', r));
  }

  // checks and suggestions
  let c = '<ul class="checks">' + ck.map(k => `<li class="${k.ok ? 'ok' : k.warn ? 'warn' : 'bad'}"><b>${k.label}</b> ${k.txt}</li>`).join('') + '</ul>';
  const tips = [];
  if (fails.some(k => k.id === 'hwel' || k.id === 'hwd' || k.id === 'over')) {
    if (b.control === 'inlet') tips.push('Improve the entrance: a beveled or tapered inlet can cut inlet-control headwater by 10–25%.', 'Add a barrel or go up one size to increase the opening area.');
    else tips.push('Increase the barrel size or add a barrel. Outlet-control head falls quickly with area.', 'Use a smoother material (concrete, or lined pipe instead of corrugated metal).', 'Check whether the tailwater is realistic. A high constant tailwater dominates outlet control.');
  }
  if (fails.some(k => k.id === 'vout')) tips.push('Lower the outlet velocity: flatten the outlet end, add barrels, or plan an energy dissipator (HEC-14).');
  if (warns.some(k => k.id === 'vmin')) tips.push('At this velocity sediment may settle in the barrel. A smaller barrel or a low-flow channel keeps it cleaner.');
  if (tips.length) c += '<p><b>What would help</b></p><ul class="tips">' + tips.map(t => `<li>${t}</li>`).join('') + '</ul>';
  if (!fails.length) c += '<p>All required checks pass. Use <b>Size it</b> to see whether a smaller, cheaper barrel would still work.</p>';
  out.push(sec('Design checks', c));
  return out.join('');
}
function sec(h, body) { return `<section class="ex"><h4>${h}</h4>${body}</section>`; }

function steps(d, x) {
  const b = x.b, p = x.p, D = p.rise, s = [], g = CC.g;
  const st = (t, eq, note) => s.push(`<div class="step"><h4><span>${s.length + 1}</span>${t}</h4>${eq ? `<div class="eq">${eq}</div>` : ''}${note ? `<p>${note}</p>` : ''}</div>`);
  st('Barrel geometry', `A = ${f3(b.A)} ft² &nbsp; R = A/P = ${f3(b.R)} ft &nbsp; S = (${f2(p.invIn)} − ${f2(p.invOut)}) / ${f1(p.L)} = ${pct(b.S)}`, `${barrelName(p)}, n = ${b.n}. Full-flow capacity at normal depth ≈ ${f1(b.capFull)} cfs per barrel.`);
  st('Flow per barrel', `Q<sub>barrel</sub> = ${f1(x.Qc)} / ${p.N} = <b>${f2(b.Q)} cfs</b>`, x.overtop ? `The culvert carries ${f1(x.Qc)} of the ${f1(x.Qt)} cfs total. The rest crosses the road (step 9).` : '');
  st('Tailwater', x.tw.mode === 'channel' ? `Manning: Q = 1.486/n · A R<sup>2/3</sup> S<sup>1/2</sup> → y = ${f2(x.tw.y)} ft, V = ${f2(x.tw.V)} ft/s` : '', `${x.tw.note}. TW elevation ${f2(x.tw.el)}, depth above the outlet invert <b>${f2(x.tw.depth)} ft</b>.`);
  st('Critical depth', `Q²/g = A³/T &nbsp;→&nbsp; d<sub>c</sub> = <b>${f2(b.dc)} ft</b>`, 'Critical depth is the depth of minimum specific energy. Water passing through it changes between fast and slow flow.');
  st('Normal depth', `Q = 1.486/n · A R<sup>2/3</sup> √S &nbsp;→&nbsp; y<sub>n</sub> = <b>${isFinite(b.yn) ? f2(b.yn) + ' ft' : '∞ (no normal depth)'}</b>`, `y<sub>n</sub> ${b.yn < b.dc ? '<' : '>'} d<sub>c</sub> → ${b.slopeClass} slope.`);
  const inl = b.inlet, X = b.ic.X;
  let icEq = `Q/(A·D<sup>0.5</sup>) = ${f2(b.Q)} / (${f3(b.A)} × ${f3(Math.sqrt(D))}) = <b>${f3(X)}</b><br>`;
  if (inl.form === 1) icEq += `Unsubmerged (Form 1): HW/D = H<sub>c</sub>/D + K·X<sup>M</sup> + K<sub>s</sub>·S, &nbsp;K = ${inl.K}, M = ${inl.M}, K<sub>s</sub> = ${inl.Ks}<br>`;
  else icEq += `Unsubmerged (Form 2): HW/D = K·X<sup>M</sup>, &nbsp;K = ${inl.K}, M = ${inl.M}<br>`;
  icEq += `Submerged: HW/D = c·X² + Y + K<sub>s</sub>·S, &nbsp;c = ${inl.c}, Y = ${inl.Y}<br>`;
  icEq += `X ${X <= 3.5 ? '≤ 3.5 → unsubmerged' : X >= 4 ? '≥ 4.0 → submerged' : 'between 3.5 and 4.0 → interpolate'} &nbsp;→&nbsp; HW/D = <b>${f3(b.ic.ratio)}</b>, HW<sub>i</sub> = <b>${f2(b.ic.HW)} ft</b>`;
  st('Inlet-control headwater (HDS-5 App. A)', icEq, `${inl.name} · ${inl.chart}.`);
  const hv = b.hvFull;
  let ocEq = `V<sub>full</sub> = ${f2(b.Vfull)} ft/s, &nbsp;V²/2g = ${f3(hv)} ft<br>H<sub>e</sub> = K<sub>e</sub>·V²/2g = ${inl.Ke} × ${f3(hv)} = ${f3(b.He)} ft<br>H<sub>f</sub> = (29·n²·L / R<sup>4/3</sup>)·V²/2g = ${f3(b.Hf)} ft<br>H<sub>o</sub> = 1.0·V²/2g = ${f3(b.Ho)} ft &nbsp; → &nbsp; H = ${f3(b.H)} ft<br>`;
  ocEq += `HDS-5 nomograph method: h<sub>o</sub> = max(TW, (d<sub>c</sub>+D)/2) = ${f2(b.hoNomo)} ft, &nbsp;HW = h<sub>o</sub> + H − L·S = <b>${f2(b.HWnomo)} ft</b><br>`;
  ocEq += b.oc && !b.oc.na ? `Water-surface profile method (used here, as in HY-8): <b>HW<sub>o</sub> = ${f2(b.oc.HW)} ft</b>` : `Profile method: ${b.oc ? b.oc.method : 'n/a'}`;
  st('Outlet-control headwater', ocEq, 'The profile method steps the water surface upstream from the outlet with Manning friction. It switches to pressure flow where the water reaches the crown, then adds the entrance loss at the inlet. Where the barrel is not full, it is more accurate than the full-flow nomograph shortcut.');
  st('Which control governs', `HW = max(HW<sub>i</sub>, HW<sub>o</sub>) = max(${f2(b.ic.HW)}, ${b.oc && !b.oc.na ? f2(b.oc.HW) : 'n/a'}) = <b>${f2(b.HW)} ft</b> → <b>${b.control} control</b>`, `Headwater elevation = ${f2(p.invIn)} + ${f2(b.HW)} = <b>${f2(p.invIn + b.HW)}</b>.`);
  if (x.road) {
    if (x.overtop) st('Roadway overtopping (HDS-5 Eq. 3.9)', `Q<sub>r</sub> = k<sub>t</sub>·C<sub>r</sub>·L·HW<sub>r</sub><sup>1.5</sup> summed along the road profile = <b>${f1(x.Qr)} cfs</b><br>Balance: Q<sub>culvert</sub> + Q<sub>road</sub> = ${f1(x.Qc)} + ${f1(x.Qr)} = ${f1(x.Qc + x.Qr)} cfs at El ${f2(x.el)} (${x.iter} iterations)`, 'The culvert and the road see the same pool. The split is found by bisection until both carry their share at one headwater.');
    else st('Roadway check', `HW El ${f2(x.el)} &lt; crest ${f2(x.crest)} → no overtopping`, '');
  }
  st('Outlet velocity', `y<sub>out</sub> = ${f2(b.yOut)} ft → A = ${f3(CC.geo(b.s, b.yOut).A)} ft², &nbsp; V<sub>out</sub> = Q/A = <b>${f2(b.Vout)} ft/s</b>`, b.method === 'super' ? 'From the S2 profile at the barrel exit.' : 'Outlet depth = max(d<sub>c</sub>, TW), capped at the crown.');
  return s.join('');
}

const GLOSSARY = [
  ['Headwater (HW)', 'Depth of the pool above the inlet invert. Its elevation is what floods the land upstream.'],
  ['Inlet control', 'The entrance limits the flow. Only the opening shape, size and edge treatment matter. The barrel has spare capacity.'],
  ['Outlet control', 'The barrel and tailwater limit the flow. Friction, length, roughness, slope and tailwater all matter.'],
  ['Critical depth (dc)', 'The depth with the least energy for a given flow. It is the dividing line between fast/shallow and slow/deep flow.'],
  ['Normal depth (yn)', 'The depth a long barrel settles to when gravity exactly balances friction.'],
  ['Froude number', 'Velocity divided by wave speed. Above 1 is supercritical (fast), below 1 is subcritical (slow).'],
  ['Hydraulic jump', 'A sudden, turbulent rise from fast shallow flow to slow deep flow. It dissipates energy and can damage the barrel.'],
  ['Energy grade line', 'Water-surface (or pressure) elevation plus velocity head. It always falls in the direction of flow.'],
  ['Ke', 'Entrance loss coefficient. A rounded or beveled entrance loses less energy than a square, projecting one.'],
  ['Tailwater (TW)', 'Water depth in the channel just downstream of the outlet.'],
  ['Overtopping', 'Flow over the road, treated as a broad-crested weir that shares the same pool as the culvert.']
];
function glossary() { return '<dl class="gloss">' + GLOSSARY.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join('') + '</dl>'; }

window.CCExplain = { narrative, steps, glossary, barrelName };
})();
