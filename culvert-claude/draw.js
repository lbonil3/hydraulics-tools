/* Culvert Claude – drawings: profile scene with animated flow, inlet/outlet sections,
   performance chart, flow-type gallery and riprap apron sketch. Reads results from engine.js. */
(function () {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
function el(tag, a, parent, text) {
  const e = document.createElementNS(NS, tag);
  if (a) for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
const f2 = v => isFinite(v) ? v.toFixed(2) : '—', f1 = v => isFinite(v) ? v.toFixed(1) : '—';
/* velocity color ramp (slow → fast) */
const RAMP = [[0, [56, 128, 214]], [0.35, [38, 190, 220]], [0.6, [88, 205, 140]], [0.8, [245, 190, 60]], [1, [228, 84, 60]]];
function vColor(t) {
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < RAMP.length; i++) if (t <= RAMP[i][0]) {
    const a = RAMP[i - 1], b = RAMP[i], u = (t - a[0]) / (b[0] - a[0]);
    const c = a[1].map((v, k) => Math.round(v + (b[1][k] - v) * u)); return `rgb(${c[0]},${c[1]},${c[2]})`;
  }
  const c = RAMP[RAMP.length - 1][1]; return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function defs(svg) {
  const d = el('defs', null, svg);
  const sky = el('linearGradient', { id: 'ccSky', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
  el('stop', { offset: 0, 'stop-color': 'var(--sky-top)' }, sky); el('stop', { offset: 1, 'stop-color': 'var(--sky-bot)' }, sky);
  const soil = el('pattern', { id: 'ccSoil', width: 14, height: 14, patternUnits: 'userSpaceOnUse' }, d);
  el('rect', { width: 14, height: 14, fill: 'var(--soil)' }, soil);
  el('circle', { cx: 3, cy: 4, r: 1.1, fill: 'var(--soil-dot)' }, soil); el('circle', { cx: 10, cy: 10, r: 0.9, fill: 'var(--soil-dot)' }, soil); el('circle', { cx: 11, cy: 3, r: 0.6, fill: 'var(--soil-dot)' }, soil);
  const fill = el('pattern', { id: 'ccFill', width: 18, height: 18, patternUnits: 'userSpaceOnUse' }, d);
  el('rect', { width: 18, height: 18, fill: 'var(--fill)' }, fill);
  el('path', { d: 'M0 18 L18 0', stroke: 'var(--fill-line)', 'stroke-width': 1 }, fill);
  const conc = el('pattern', { id: 'ccConc', width: 8, height: 8, patternUnits: 'userSpaceOnUse' }, d);
  el('rect', { width: 8, height: 8, fill: 'var(--conc)' }, conc); el('circle', { cx: 2, cy: 2, r: 0.7, fill: 'var(--conc-dot)' }, conc); el('circle', { cx: 6, cy: 5, r: 0.5, fill: 'var(--conc-dot)' }, conc);
  const water = el('linearGradient', { id: 'ccWater', x1: 0, y1: 0, x2: 0, y2: 1 }, d);
  el('stop', { offset: 0, 'stop-color': 'var(--water-top)' }, water); el('stop', { offset: 1, 'stop-color': 'var(--water-bot)' }, water);
  const ar = el('marker', { id: 'ccArrow', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, d);
  el('path', { d: 'M0 0 L10 5 L0 10 z', fill: 'var(--ink)' }, ar);
  const arw = el('marker', { id: 'ccArrowW', viewBox: '0 0 10 10', refX: 5, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto' }, d);
  el('path', { d: 'M0 0 L10 5 L0 10 z', fill: 'var(--water-line)' }, arw);
  return d;
}

/* ================= Profile ================= */
const Profile = {
  state: null, raf: 0, particles: [],
  draw(svg, d, x, opts) {
    opts = opts || {};
    cancelAnimationFrame(this.raf);
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const W = 1000, H = 470; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    defs(svg);
    const b = x.b, p = x.p, D = p.rise, L = p.L, N = p.N;
    const road = x.road, crest = road ? x.crest : Math.max(p.invIn + D + Math.max(2, D * 0.6), +d.allowEl);
    const Lup = Math.max(0.28 * L, 5 * D, 25), Ldn = Math.max(0.28 * L, 5 * D, 25);
    const xmin = -Lup, xmax = L + Ldn;
    const twEl = x.tw.el, HWel = x.el;
    const topEl = Math.max(crest, HWel, +d.allowEl, twEl) + Math.max(1.2, D * 0.35);
    const botEl = Math.min(p.invOut, p.invIn, x.tw.mode === 'channel' ? +d.chInv || p.invOut : p.invOut) - Math.max(1.5, D * 0.45);
    const ml = 64, mr = 30, mt = 34, mb = 38;
    const sx = (W - ml - mr) / (xmax - xmin), sy = (H - mt - mb) / (topEl - botEl);
    const X = v => ml + (v - xmin) * sx, Y = v => mt + (topEl - v) * sy;
    const inv = s => p.invIn - (p.invIn - p.invOut) * (s / L);
    this.state = { svg, d, x, X, Y, sx, sy, xmin, xmax, inv, L, D, Lup, Ldn, opts };
    // sky
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#ccSky)' }, svg);
    // grid + elevation axis
    const grid = el('g', { class: 'grid' }, svg);
    const step = niceStep((topEl - botEl) / 7);
    for (let e = Math.ceil(botEl / step) * step; e <= topEl; e += step) {
      el('line', { x1: ml, x2: W - mr, y1: Y(e), y2: Y(e) }, grid);
      el('text', { x: ml - 8, y: Y(e) + 4, 'text-anchor': 'end', class: 'axis' }, grid, e.toFixed(step < 1 ? 1 : 0));
    }
    el('text', { x: 14, y: mt + (H - mt - mb) / 2, class: 'axis', transform: `rotate(-90 14 ${mt + (H - mt - mb) / 2})`, 'text-anchor': 'middle' }, svg, 'Elevation (ft)');
    const water = el('g', { class: 'water' }, svg);
    // upstream pool
    const bedUp = p.invIn;
    if (HWel > bedUp) el('rect', { x: X(xmin), y: Y(HWel), width: X(L * 0.5) - X(xmin), height: Y(bedUp) - Y(HWel), fill: 'url(#ccWater)', class: 'pool', 'data-hl': 'Q allowEl' }, water);
    // downstream water
    const chInv = x.tw.mode === 'channel' ? (isFinite(+d.chInv) && d.chInv !== '' ? +d.chInv : p.invOut) : p.invOut;
    const outWS = p.invOut + b.yOut;
    const dnWS = x.tw.mode === 'free' ? Math.max(chInv + Math.min(b.yOut, D) * 0.55, chInv) : Math.max(twEl, chInv);
    const jetEnd = Math.min(L + Math.max(D * 2.5, Ldn * 0.35), xmax);
    const dnPath = [`M${X(L * 0.5)},${Y(chInv)}`, `L${X(L * 0.5)},${Y(Math.max(outWS, dnWS))}`, `L${X(L)},${Y(Math.max(outWS, dnWS))}`];
    if (outWS > dnWS + 0.02) dnPath.push(`C${X(L + (jetEnd - L) * 0.45)},${Y(outWS)} ${X(L + (jetEnd - L) * 0.55)},${Y(dnWS)} ${X(jetEnd)},${Y(dnWS)}`);
    dnPath.push(`L${X(xmax)},${Y(dnWS)}`, `L${X(xmax)},${Y(chInv)}`, 'Z');
    el('path', { d: dnPath.join(' '), fill: 'url(#ccWater)', class: 'tail', 'data-hl': 'twMode twEl chB chZ chS chN' }, water);
    // embankment
    const Wtop = Math.min(road ? +d.roadWidth : L * 0.3, L * 0.85), c0 = L / 2 - Wtop / 2, c1 = L / 2 + Wtop / 2;
    const hwTop = s => inv(s) + D + Math.max(0.5, D * 0.12);
    const emb = [[0, hwTop(0)], [c0, crest], [c1, crest], [L, hwTop(L)], [L, inv(L) + D], [0, inv(0) + D]];
    el('path', { d: 'M' + emb.map(q => `${X(q[0])},${Y(q[1])}`).join(' L') + 'Z', fill: 'url(#ccFill)', stroke: 'var(--fill-edge)', 'stroke-width': 1.2, 'data-hl': 'crest roadWidth roadOn' }, svg);
    // grass line on slopes
    el('path', { d: `M${X(xmin)},${Y(bedUp)} L${X(0)},${Y(bedUp)} M${X(0)},${Y(hwTop(0))} L${X(c0)},${Y(crest)} M${X(c1)},${Y(crest)} L${X(L)},${Y(hwTop(L))} M${X(L)},${Y(chInv)} L${X(xmax)},${Y(chInv)}`, stroke: 'var(--grass)', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, svg);
    // pavement
    el('rect', { x: X(c0), y: Y(crest) - 6, width: X(c1) - X(c0), height: 6, fill: 'var(--pave)', rx: 1, 'data-hl': 'crest surface' }, svg);
    for (let s = c0 + Wtop * 0.12; s < c1 - Wtop * 0.1; s += Wtop * 0.2) el('rect', { x: X(s), y: Y(crest) - 3.6, width: Math.max(2, (X(c1) - X(c0)) * 0.07), height: 1.2, fill: 'var(--pave-line)' }, svg);
    // ground under everything
    const gnd = [[xmin, bedUp], [0, bedUp], [0, inv(0)], [L, inv(L)], [L, chInv], [xmax, chInv], [xmax, botEl], [xmin, botEl]];
    el('path', { d: 'M' + gnd.map(q => `${X(q[0])},${Y(q[1])}`).join(' L') + 'Z', fill: 'url(#ccSoil)' }, svg);
    // barrel shell
    const t = Math.max(0.25, D * 0.08);
    const shell = el('g', { class: 'barrel', 'data-hl': 'shape diaIn span rise material n barrels length invIn invOut' }, svg);
    el('path', { d: `M${X(0)},${Y(inv(0) - t)} L${X(L)},${Y(inv(L) - t)} L${X(L)},${Y(inv(L) + D + t)} L${X(0)},${Y(inv(0) + D + t)} Z`, fill: 'url(#ccConc)', stroke: 'var(--conc-edge)' }, shell);
    el('path', { d: `M${X(0)},${Y(inv(0))} L${X(L)},${Y(inv(L))} L${X(L)},${Y(inv(L) + D)} L${X(0)},${Y(inv(0) + D)} Z`, fill: 'var(--barrel-in)' }, shell);
    // headwall + endwall
    el('rect', { x: X(0) - 7, y: Y(hwTop(0)), width: 7, height: Y(inv(0) - t) - Y(hwTop(0)), fill: 'url(#ccConc)', stroke: 'var(--conc-edge)', 'data-hl': 'inlet' }, svg);
    el('rect', { x: X(L), y: Y(hwTop(L)), width: 6, height: Y(inv(L) - t) - Y(hwTop(L)), fill: 'url(#ccConc)', stroke: 'var(--conc-edge)' }, svg);
    // water in barrel
    const prof = b.profile.length ? b.profile : [{ x: 0, h: 0, y: 0, V: 0 }, { x: L, h: 0, y: 0, V: 0 }];
    const vmax = Math.max(1, ...prof.map(q => q.V), b.Vout);
    this.state.vmax = vmax;
    const gid = 'ccVel';
    const vg = el('linearGradient', { id: gid, x1: X(0), x2: X(L), y1: 0, y2: 0, gradientUnits: 'userSpaceOnUse' }, svg.querySelector('defs'));
    for (let i = 0; i < prof.length; i += Math.max(1, Math.floor(prof.length / 24))) el('stop', { offset: prof[i].x / L, 'stop-color': vColor(prof[i].V / vmax) }, vg);
    el('stop', { offset: 1, 'stop-color': vColor(prof[prof.length - 1].V / vmax) }, vg);
    const top = prof.map(q => `${X(q.x)},${Y(inv(q.x) + Math.min(q.h, D))}`);
    const wpath = `M${X(0)},${Y(inv(0))} L${top.join(' L')} L${X(L)},${Y(inv(L))} Z`;
    el('path', { d: wpath, fill: opts.velColor ? `url(#${gid})` : 'url(#ccWater)', opacity: opts.velColor ? 0.85 : 1, class: 'bwater' }, svg);
    el('path', { d: 'M' + top.join(' L'), fill: 'none', stroke: 'var(--water-line)', 'stroke-width': 1.6 }, svg);
    // water surfaces outside
    el('line', { x1: X(xmin), x2: X(0), y1: Y(HWel), y2: Y(HWel), stroke: 'var(--water-line)', 'stroke-width': 1.6 }, svg);
    // overtopping sheet
    if (x.overtop) {
      const sheet = el('g', { class: 'overtop' }, svg);
      el('path', { d: `M${X(c0 - (HWel - crest) * 2)},${Y(HWel)} L${X(c1)},${Y(HWel - (HWel - crest) * 0.35)} L${X(c1 + (HWel - crest) * 3)},${Y(crest - 0.6)} L${X(c1)},${Y(crest)} L${X(c0)},${Y(crest)} Z`, fill: 'var(--water-top)', opacity: 0.85 }, sheet);
      el('path', { d: `M${X(c0 + Wtop * 0.15)},${Y(crest + (HWel - crest) * 0.55)} L${X(c1 - Wtop * 0.1)},${Y(crest + (HWel - crest) * 0.4)}`, stroke: 'var(--water-line)', 'stroke-width': 2, 'marker-end': 'url(#ccArrowW)' }, sheet);
      label(svg, X(L / 2), Y(HWel) - 26, `Road overtops: ${f1(x.Qr)} cfs`, 'bad');
    }
    // overlays
    const ov = el('g', { class: 'overlays' }, svg);
    if (opts.lines !== false) {
      if (b.dc > 0 && b.dc < D * 0.999) el('line', { x1: X(0), x2: X(L), y1: Y(inv(0) + b.dc), y2: Y(inv(L) + b.dc), class: 'ln-dc' }, ov);
      if (isFinite(b.yn) && b.yn > 0 && b.yn < D * 0.999) el('line', { x1: X(0), x2: X(L), y1: Y(inv(0) + b.yn), y2: Y(inv(L) + b.yn), class: 'ln-yn' }, ov);
    }
    if (opts.hgl !== false && prof.some(q => q.full)) {
      const hg = prof.map(q => `${X(q.x)},${Y(inv(q.x) + q.h)}`);
      el('path', { d: 'M' + hg.join(' L'), class: 'ln-hgl' }, ov);
    }
    if (opts.egl !== false && b.Q > 0) {
      const pts = [[xmin, HWel], [0, HWel]];
      const p0 = prof[0];
      pts.push([0, inv(0) + p0.E]);
      for (const q of prof) pts.push([q.x, inv(q.x) + q.E]);
      const ex = prof[prof.length - 1];
      const dnE = x.tw.mode === 'free' ? dnWS : Math.max(twEl, chInv) + (isFinite(x.tw.V) ? x.tw.V * x.tw.V / 64.35 : 0);
      pts.push([L + Math.min(Ldn * 0.3, D * 2), Math.min(inv(L) + ex.E, Math.max(dnE, dnWS))], [xmax, Math.max(dnE, dnWS)]);
      el('path', { d: 'M' + pts.map(q => `${X(q[0])},${Y(q[1])}`).join(' L'), class: 'ln-egl' }, ov);
    }
    // jump marker
    if (b.jump && b.jump.type === 'inside') {
      const jx = X(b.jump.x), jy = Y(inv(b.jump.x) + Math.min(b.jump.y2, D));
      el('path', { d: `M${jx - 10},${jy + 8} q5,-14 10,-2 q5,-14 10,-2`, stroke: 'var(--white)', 'stroke-width': 2, fill: 'none' }, ov);
      label(svg, jx, Y(inv(b.jump.x) + D) - 18, `Hydraulic jump ${f1(b.jump.x)} ft from inlet`, 'note');
    }
    // dimension: HW
    const dimX = X(xmin + Lup * 0.42);
    if (HWel > bedUp) { dim(svg, dimX, Y(bedUp), Y(HWel), `HW ${f2(x.HW)} ft`); }
    label(svg, X(xmin + Lup * 0.42), Y(HWel) - 12, `HW El ${f2(HWel)}`, 'strong', 'data-hl', 'allowEl');
    // allowable HW line
    const aEl = +d.allowEl;
    if (isFinite(aEl)) {
      el('line', { x1: X(xmin), x2: X(c0 - 1), y1: Y(aEl), y2: Y(aEl), class: 'ln-allow', 'data-hl': 'allowEl' }, ov);
      el('text', { x: X(Math.min(c0, L * 0.5)) - 10, y: Y(aEl) + (aEl < HWel ? 14 : -5), 'text-anchor': 'end', class: 'tiny allow' }, ov, `Allowable HW ${f2(aEl)}`);
    }
    if (road) el('text', { x: X(L / 2), y: Y(crest) - 12, 'text-anchor': 'middle', class: 'tiny' }, svg, `Road crest ${f2(crest)}`);
    // tailwater label
    if (x.tw.mode !== 'free') label(svg, X(L + Ldn * 0.62), Y(Math.max(twEl, chInv)) - 12, `TW El ${f2(twEl)}`, '');
    else label(svg, X(L + Ldn * 0.62), Y(dnWS) - 12, 'Free outfall', '');
    // control badge
    const ctlX = b.control === 'outlet' ? X(L) - 6 : X(0) + 6;
    const ctlTxt = b.control === 'outlet' ? 'OUTLET CONTROL' : 'INLET CONTROL';
    badge(svg, b.control === 'outlet' ? X(L * 0.72) : X(L * 0.26), Y(inv(b.control === 'outlet' ? L * 0.72 : L * 0.26) + D) - 22, ctlTxt, b.control);
    el('circle', { cx: ctlX, cy: Y(inv(b.control === 'outlet' ? L : 0) + D / 2), r: 9, class: 'ctlring ' + b.control }, svg);
    // outlet velocity
    label(svg, X(L) - 8, Y(inv(L) - t) + 18, `V out ${f2(b.Vout)} ft/s · y ${f2(b.yOut)} ft`, 'small', null, null, 'end');
    // station labels
    el('text', { x: X(0), y: H - 14, 'text-anchor': 'middle', class: 'axis' }, svg, 'Inlet  ' + f2(p.invIn));
    el('text', { x: X(L), y: H - 14, 'text-anchor': 'middle', class: 'axis' }, svg, 'Outlet  ' + f2(p.invOut));
    el('text', { x: X(L / 2), y: H - 14, 'text-anchor': 'middle', class: 'axis' }, svg, `${f1(L)} ft at ${(b.S * 100).toFixed(2)}%  ·  ${N} barrel${N > 1 ? 's' : ''}`);
    el('text', { x: W - mr, y: 20, 'text-anchor': 'end', class: 'tiny' }, svg, `Vertical exaggeration ≈ ${Math.max(1, Math.round(sy / sx))}×`);
    // legend for lines
    const lg = el('g', { transform: `translate(${ml + 8},14)` }, svg);
    let lx = 0;
    for (const [cls, txt] of [['ln-egl', 'Energy grade line'], ['ln-hgl', 'Pressure (HGL)'], ['ln-yn', 'Normal depth'], ['ln-dc', 'Critical depth']]) {
      el('line', { x1: lx, x2: lx + 22, y1: 0, y2: 0, class: cls }, lg); el('text', { x: lx + 27, y: 4, class: 'tiny' }, lg, txt); lx += 34 + txt.length * 6.1;
    }
    // particles layer
    this.pg = el('g', { class: 'particles' }, svg);
    this.hover = el('g', { class: 'hover', style: 'display:none' }, svg);
    this.setupParticles(prof, HWel, dnWS, chInv, outWS, jetEnd);
    if (opts.animate !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches) this.run();
    this.bindHover(svg, prof, W, H);
  },
  setupParticles(prof, HWel, dnWS, chInv, outWS, jetEnd) {
    // particles keep their place between redraws, so a morphing scene keeps flowing
    const S = this.state, n = 110, old = this.particles || []; this.particles = [];
    S.prof = prof; S.HWel = HWel; S.dnWS = dnWS; S.chInv = chInv; S.outWS = outWS; S.jetEnd = jetEnd;
    if (!(S.x.b.Q > 0)) return;
    for (let i = 0; i < n; i++) {
      const o = old[i] && old[i].s >= S.xmin && old[i].s <= S.xmax ? old[i] : { s: S.xmin + Math.random() * (S.xmax - S.xmin), f: 0.08 + Math.random() * 0.84, w: 0.75 + Math.random() * 0.5, r: 2.2 + Math.random() * 1.4 };
      const P = { s: o.s, f: o.f, w: o.w, r: o.r || 2.6 };
      P.c = el('circle', { r: P.r, class: 'pt' }, this.pg);
      this.placeParticle(P);
      this.particles.push(P);
    }
  },
  placeParticle(P) {
    const S = this.state, a = this.sample(P.s), y = a.bot + (a.top - a.bot) * P.f;
    P.c.setAttribute('cx', S.X(P.s)); P.c.setAttribute('cy', S.Y(y)); P.c.setAttribute('fill', vColor(a.V / S.vmax));
    return a;
  },
  sample(s) { // water surface, bottom and velocity at station s
    const S = this.state, b = S.x.b, prof = S.prof, L = S.L, D = S.D;
    if (s < 0) { const t = (s - S.xmin) / (0 - S.xmin); const V0 = prof[0].V; return { top: S.HWel, bot: S.x.p.invIn, V: V0 * (0.12 + 0.5 * Math.pow(t, 5)) }; }
    if (s <= L) {
      const i = Math.min(prof.length - 1, Math.max(0, Math.round(s / L * (prof.length - 1)))), q = prof[i];
      return { top: S.inv(s) + Math.min(q.h, D), bot: S.inv(s), V: q.V };
    }
    const u = Math.min(1, (s - L) / Math.max(1, S.jetEnd - L)), Vc = isFinite(S.x.tw.V) && S.x.tw.V > 0 ? S.x.tw.V : b.Vout * 0.45;
    const top = S.outWS > S.dnWS ? S.outWS + (S.dnWS - S.outWS) * (u * u * (3 - 2 * u)) : S.dnWS;
    return { top: Math.max(top, S.chInv + 0.05), bot: S.chInv, V: b.Vout + (Vc - b.Vout) * Math.min(1, u * 1.4) };
  },
  run() {
    const S = this.state; let last = performance.now();
    const k = (S.L * 0.9) / Math.max(1, S.vmax) / 2.6; // fastest water crosses the barrel in ~2.6 s
    const tick = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      for (const P of this.particles) {
        const a = this.sample(P.s); P.s += a.V / k * dt * P.w;
        if (P.s > S.xmax) { P.s = S.xmin + Math.random() * 6; P.f = 0.08 + Math.random() * 0.84; }
        this.placeParticle(P);
      }
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  },
  stop() { cancelAnimationFrame(this.raf); },
  bindHover(svg, prof, W, H) {
    const S = this.state, hv = this.hover;
    svg.onmousemove = ev => {
      const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W;
      const s = S.xmin + (px - S.X(S.xmin)) / S.sx;
      if (s < 0 || s > S.L || !prof.length) { hv.style.display = 'none'; return; }
      const i = Math.round(s / S.L * (prof.length - 1)), q = prof[i];
      while (hv.firstChild) hv.removeChild(hv.firstChild);
      hv.style.display = '';
      const xx = S.X(q.x), yTop = S.Y(S.inv(q.x) + Math.min(q.h, S.D));
      el('line', { x1: xx, x2: xx, y1: S.Y(S.inv(q.x) + S.D) - 4, y2: S.Y(S.inv(q.x)) + 4, class: 'hvline' }, hv);
      el('circle', { cx: xx, cy: yTop, r: 4, class: 'hvdot' }, hv);
      const regime = q.full ? 'pressure flow' : (q.Fr > 1.02 ? 'supercritical' : q.Fr < 0.98 ? 'subcritical' : 'critical');
      const lines = [`Station ${f1(q.x)} ft from inlet`, q.full ? `Pressure head ${f2(q.h)} ft (full)` : `Depth ${f2(q.h)} ft  (${(q.h / S.D * 100).toFixed(0)}% full)`, `Velocity ${f2(q.V)} ft/s`, q.full ? 'Froude n/a (full pipe)' : `Froude ${f2(q.Fr)} · ${regime}`, `Energy El ${f2(S.inv(q.x) + q.E)}`];
      const bw = 210, bh = 16 * lines.length + 10, bx = xx + bw + 16 > W ? xx - bw - 12 : xx + 12, by = Math.max(6, yTop - bh - 10);
      el('rect', { x: bx, y: by, width: bw, height: bh, rx: 6, class: 'hvbox' }, hv);
      lines.forEach((t, k) => el('text', { x: bx + 10, y: by + 19 + k * 16, class: k ? 'hvt' : 'hvt b' }, hv, t));
    };
    svg.onmouseleave = () => { hv.style.display = 'none'; };
  },
  highlight(keys) {
    const S = this.state; if (!S) return;
    S.svg.querySelectorAll('[data-hl]').forEach(e => { const on = keys && e.getAttribute('data-hl').split(' ').some(k => keys.includes(k)); e.classList.toggle('hl', !!on); });
  }
};
function niceStep(r) { const p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; }
function label(svg, x, y, txt, cls, ak, av, anchor) {
  const g = el('g', { class: 'lbl ' + (cls || '') }, svg); if (ak) g.setAttribute(ak, av);
  const t = el('text', { x, y, 'text-anchor': anchor || 'middle' }, g, txt);
  const w = txt.length * (cls === 'strong' ? 7.6 : 6.4) + 14, x0 = anchor === 'end' ? x - w + 7 : anchor === 'start' ? x - 7 : x - w / 2;
  const r = el('rect', { x: x0, y: y - 14, width: w, height: 20, rx: 10 }, null); g.insertBefore(r, t);
  return g;
}
function badge(svg, x, y, txt, kind) {
  const g = el('g', { class: 'badge ' + kind }, svg), w = txt.length * 7.4 + 22;
  el('rect', { x: x - w / 2, y: y - 14, width: w, height: 22, rx: 11 }, g); el('text', { x, y: y + 1.5, 'text-anchor': 'middle' }, g, txt);
}
function dim(svg, x, y0, y1, txt) {
  svg = el('g', { class: 'hwdim' }, svg);
  el('line', { x1: x, x2: x, y1: y0, y2: y1, class: 'dim', 'marker-start': 'url(#ccArrow)', 'marker-end': 'url(#ccArrow)' }, svg);
  const g = el('g', { class: 'lbl small' }, svg), my = (y0 + y1) / 2;
  el('rect', { x: x + 6, y: my - 10, width: txt.length * 6.4 + 12, height: 18, rx: 9 }, g); el('text', { x: x + 12, y: my + 3 }, g, txt);
}

/* ================= Cross-sections ================= */
function section(svg, d, x, where) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = 460, H = 250; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); defs(svg);
  const b = x.b, p = x.p, N = p.N, D = p.rise, B = p.span, gap = Math.max(0.5, D * 0.25);
  const wsDepth = where === 'inlet' ? Math.min(x.HW, D * 3) : (x.tw.mode === 'free' ? b.yOut : Math.max(b.yOut, x.tw.depth));
  const inB = where === 'inlet' ? b.profile.length ? Math.min(b.profile[0].h, D) : 0 : Math.min(b.yOut, D);
  const totalW = N * B + (N - 1) * gap, worldW = totalW + 2 * Math.max(D, 3), worldH = Math.max(D * 1.8, wsDepth + D * 0.5, D + 2);
  const s = Math.min((W - 40) / worldW, (H - 46) / worldH), ox = W / 2 - totalW * s / 2, oy = H - 22;
  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#ccSky)' }, svg);
  // fill / headwall
  el('rect', { x: 10, y: oy - (D + Math.max(0.6, D * 0.3)) * s, width: W - 20, height: (D + Math.max(0.6, D * 0.3)) * s, fill: where === 'inlet' ? 'url(#ccConc)' : 'url(#ccFill)', stroke: 'var(--conc-edge)' }, svg);
  el('rect', { x: 0, y: oy, width: W, height: 22, fill: 'url(#ccSoil)' }, svg);
  // pool / tailwater behind
  if (wsDepth > 0) el('rect', { x: 0, y: oy - wsDepth * s, width: W, height: wsDepth * s, fill: 'var(--water-top)', opacity: where === 'inlet' ? 0.38 : 0.3 }, svg);
  for (let i = 0; i < N; i++) {
    const x0 = ox + i * (B + gap) * s;
    if (p.shape === 'box') {
      el('rect', { x: x0, y: oy - D * s, width: B * s, height: D * s, fill: 'var(--barrel-in)', stroke: 'var(--ink)', 'stroke-width': 2 }, svg);
      if (inB > 0) el('rect', { x: x0 + 1, y: oy - inB * s, width: B * s - 2, height: inB * s - 1, fill: 'url(#ccWater)' }, svg);
    } else {
      const r = D / 2 * s, cx = x0 + r, cy = oy - r;
      el('circle', { cx, cy, r, fill: 'var(--barrel-in)', stroke: 'var(--ink)', 'stroke-width': 2 }, svg);
      if (inB > 0) {
        const h = Math.min(inB, D) * s, yy = oy - h;
        if (h >= 2 * r - 0.5) el('circle', { cx, cy, r: r - 1, fill: 'url(#ccWater)' }, svg);
        else { const dx = Math.sqrt(Math.max(0, r * r - (yy - cy) * (yy - cy))); el('path', { d: `M${cx - dx},${yy} A${r - 1},${r - 1} 0 ${h > r ? 1 : 0} 0 ${cx + dx},${yy} Z`, fill: 'url(#ccWater)' }, svg); }
      }
    }
  }
  // water line across
  if (wsDepth > 0) el('line', { x1: 0, x2: W, y1: oy - wsDepth * s, y2: oy - wsDepth * s, stroke: 'var(--water-line)', 'stroke-width': 1.5, 'stroke-dasharray': where === 'inlet' ? '' : '5 4' }, svg);
  el('text', { x: 14, y: 22, class: 'tiny b' }, svg, where === 'inlet' ? `Inlet face · pool HW ${f2(x.HW)} ft` : `Outlet · depth ${f2(b.yOut)} ft, V ${f2(b.Vout)} ft/s`);
  el('text', { x: 14, y: 38, class: 'tiny' }, svg, where === 'inlet' ? `${N} × ${p.shape === 'box' ? `${B}′ × ${D}′ box` : `${Math.round(D * 12)}″ pipe`} · ${b.inlet.name}` : (x.tw.mode === 'free' ? 'Free outfall' : `Tailwater depth ${f2(x.tw.depth)} ft`));
}

/* ================= Performance chart ================= */
function chart(svg, perf, d, x, opts) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = 760, H = 380, ml = 62, mr = 24, mt = 26, mb = 46; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const Qs = perf.map(r => r.Qt), q1 = Math.max(...Qs);
  const icEl = perf.map(r => x.p.invIn + r.b.ic.HW), ocEl = perf.map(r => r.b.oc && !r.b.oc.na ? x.p.invIn + r.b.oc.HW : NaN);
  const all = perf.map(r => r.el).concat(icEl, ocEl.filter(isFinite), [+d.allowEl, x.crest].filter(isFinite));
  const y0 = x.p.invIn, y1 = Math.max(...all) + 0.5;
  const X = q => ml + q / q1 * (W - ml - mr), Y = e => mt + (y1 - e) / (y1 - y0) * (H - mt - mb);
  const g = el('g', { class: 'grid' }, svg);
  const ys = niceStep((y1 - y0) / 6); for (let e = Math.ceil(y0 / ys) * ys; e <= y1; e += ys) { el('line', { x1: ml, x2: W - mr, y1: Y(e), y2: Y(e) }, g); el('text', { x: ml - 8, y: Y(e) + 4, 'text-anchor': 'end', class: 'axis' }, g, e.toFixed(ys < 1 ? 1 : 0)); }
  const xs = niceStep(q1 / 6); for (let q = 0; q <= q1 + 1e-9; q += xs) { el('line', { x1: X(q), x2: X(q), y1: mt, y2: H - mb }, g); el('text', { x: X(q), y: H - mb + 18, 'text-anchor': 'middle', class: 'axis' }, g, q.toFixed(0)); }
  el('text', { x: (ml + W - mr) / 2, y: H - 8, 'text-anchor': 'middle', class: 'axis b' }, svg, 'Total discharge (cfs)');
  el('text', { x: 16, y: (mt + H - mb) / 2, 'text-anchor': 'middle', class: 'axis b', transform: `rotate(-90 16 ${(mt + H - mb) / 2})` }, svg, 'Headwater elevation (ft)');
  const line = (vals, cls) => { let dstr = '', pen = false; vals.forEach((v, i) => { if (!isFinite(v)) { pen = false; return; } dstr += (pen ? 'L' : 'M') + X(Qs[i]) + ',' + Y(v); pen = true; }); el('path', { d: dstr, class: cls }, svg); };
  if (isFinite(+d.allowEl)) { el('line', { x1: ml, x2: W - mr, y1: Y(+d.allowEl), y2: Y(+d.allowEl), class: 'ln-allow' }, svg); el('text', { x: W - mr - 4, y: Y(+d.allowEl) - 5, 'text-anchor': 'end', class: 'tiny allow' }, svg, 'Allowable HW'); }
  if (isFinite(x.crest)) { el('line', { x1: ml, x2: W - mr, y1: Y(x.crest), y2: Y(x.crest), class: 'ln-crest' }, svg); el('text', { x: W - mr - 4, y: Y(x.crest) + 14, 'text-anchor': 'end', class: 'tiny' }, svg, 'Road crest'); }
  line(icEl, 'c-ic'); line(ocEl, 'c-oc'); line(perf.map(r => r.el), 'c-tot');
  // design point
  el('circle', { cx: X(x.Qt), cy: Y(x.el), r: 6, class: 'c-pt' }, svg);
  el('text', { x: X(x.Qt) + 10, y: Y(x.el) - 8, class: 'tiny b' }, svg, `Design ${f1(x.Qt)} cfs → ${f2(x.el)}`);
  (opts && opts.storms || []).forEach(s => { el('circle', { cx: X(s.Qt), cy: Y(s.el), r: 4, class: 'c-storm' }, svg); if (Math.abs(s.Qt - x.Qt) > q1 * 0.03) el('text', { x: X(s.Qt), y: Y(s.el) + 16, 'text-anchor': 'middle', class: 'tiny' }, svg, s.name); });
  const lg = el('g', { transform: `translate(${ml + 10},${mt + 8})` }, svg); let ly = 0;
  for (const [c, t] of [['c-tot', 'Crossing headwater (culvert + road)'], ['c-ic', 'Inlet control'], ['c-oc', 'Outlet control']]) { el('line', { x1: 0, x2: 24, y1: ly, y2: ly, class: c }, lg); el('text', { x: 30, y: ly + 4, class: 'tiny' }, lg, t); ly += 17; }
  // hover readout
  const hv = el('g', { style: 'display:none' }, svg);
  svg.onmousemove = ev => {
    const r = svg.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W; if (px < ml || px > W - mr) { hv.style.display = 'none'; return; }
    const q = (px - ml) / (W - ml - mr) * q1; let i = 0; for (let k = 1; k < Qs.length; k++) if (Math.abs(Qs[k] - q) < Math.abs(Qs[i] - q)) i = k;
    const row = perf[i]; while (hv.firstChild) hv.removeChild(hv.firstChild); hv.style.display = '';
    el('line', { x1: X(row.Qt), x2: X(row.Qt), y1: mt, y2: H - mb, class: 'hvline' }, hv); el('circle', { cx: X(row.Qt), cy: Y(row.el), r: 4, class: 'hvdot' }, hv);
    const t = [`Q ${f1(row.Qt)} cfs`, `HW El ${f2(row.el)} (${row.b.control} control)`, row.overtop ? `Road ${f1(row.Qr)} cfs · culvert ${f1(row.Qc)}` : `HW/D ${f2(row.b.HWD)} · V out ${f2(row.b.Vout)}`];
    const bx = X(row.Qt) + 200 > W ? X(row.Qt) - 196 : X(row.Qt) + 10, by = Math.max(mt, Y(row.el) - 70);
    el('rect', { x: bx, y: by, width: 186, height: 58, rx: 6, class: 'hvbox' }, hv); t.forEach((s, k) => el('text', { x: bx + 9, y: by + 18 + k * 16, class: k ? 'hvt' : 'hvt b' }, hv, s));
  };
  svg.onmouseleave = () => { hv.style.display = 'none'; };
}

/* ================= Flow type gallery (USGS types 1–6) ================= */
function flowTypes(host, current) {
  host.innerHTML = '';
  for (let t = 1; t <= 6; t++) {
    const info = CC.USGS[t], card = document.createElement('div'); card.className = 'ft' + (t === current ? ' on' : '');
    const svg = el('svg', { viewBox: '0 0 200 90' }, card);
    // barrel sloping down to the right
    const inv = s => 58 + s * 12, crown = s => inv(s) - 26;
    el('path', { d: 'M40,' + crown(0) + ' L160,' + crown(1) + ' M40,' + inv(0) + ' L160,' + inv(1), stroke: 'var(--ink)', 'stroke-width': 2.2, fill: 'none' }, svg);
    el('line', { x1: 40, x2: 40, y1: crown(0) - 14, y2: inv(0) + 4, stroke: 'var(--ink)', 'stroke-width': 3 }, svg);
    let pool, ws, tw;
    const lerp = (a, b, u) => a + (b - a) * u;
    if (t === 1) { pool = 44; ws = u => lerp(inv(0) - 13, inv(u) - 7, Math.sqrt(u)) * 1 + 0 * u; tw = inv(1) + 6; }
    if (t === 2) { pool = 42; ws = u => lerp(inv(u) - 18, inv(u) - 12, u * u); tw = inv(1) + 4; }
    if (t === 3) { pool = 40; ws = u => inv(u) - lerp(19, 20, u); tw = inv(1) - 20; }
    if (t === 4) { pool = 18; ws = u => crown(u); tw = crown(1) - 8; }
    if (t === 5) { pool = 12; ws = u => inv(u) - lerp(16, 9, Math.sqrt(u)); tw = inv(1) + 5; }
    if (t === 6) { pool = 12; ws = u => crown(u); tw = inv(1) + 5; }
    const top = []; for (let k = 0; k <= 20; k++) { const u = k / 20; top.push(`${40 + 120 * u},${Math.max(crown(u), ws(u))}`); }
    el('path', { d: `M0,${pool} L40,${pool} L40,${inv(0)} L${top.join(' L')} L160,${inv(1)} L200,${inv(1)} L200,${tw} L160,${tw} L160,${inv(1)} L40,${inv(0)} L40,90 L0,90 Z`, fill: 'var(--water-top)', opacity: 0.8 }, svg);
    el('path', { d: `M40,${inv(0)} L160,${inv(1)}`, stroke: 'var(--ink)', 'stroke-width': 2.2 }, svg);
    if (t === 1) el('text', { x: 46, y: inv(0) - 30, class: 'tiny' }, svg, 'dc');
    if (t === 2) el('text', { x: 146, y: inv(1) - 30, class: 'tiny' }, svg, 'dc');
    const h = document.createElement('div'); h.innerHTML = `<b>Type ${t}</b> · ${info.name}<small>${info.when}</small>`; card.appendChild(h);
    host.appendChild(card);
  }
}

/* ================= Riprap apron sketch ================= */
function apron(svg, rr, b) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  const W = 460, H = 200; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); defs(svg);
  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'var(--panel-2)' }, svg);
  if (!rr || rr.tooBig || !rr.length) { el('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle', class: 'axis' }, svg, rr && rr.tooBig ? 'D50 exceeds the apron classes: use a basin or energy dissipator (HEC-14)' : 'No apron needed'); return; }
  const L = rr.length, w0 = rr.width, w1 = rr.widthEnd, s = Math.min((W - 120) / L, (H - 50) / Math.max(w1, w0));
  const x0 = 70, cy = H / 2;
  el('rect', { x: 20, y: cy - b.D * s / 2 * 0.9, width: x0 - 20, height: b.D * s * 0.9, fill: 'var(--barrel-in)', stroke: 'var(--ink)' }, svg);
  el('path', { d: `M${x0},${cy - w0 * s / 2} L${x0 + L * s},${cy - w1 * s / 2} L${x0 + L * s},${cy + w1 * s / 2} L${x0},${cy + w0 * s / 2} Z`, fill: 'var(--rock)', stroke: 'var(--ink)' }, svg);
  for (let i = 0; i < 70; i++) { const u = Math.random(), v = Math.random() - 0.5, ww = w0 + (w1 - w0) * u; el('circle', { cx: x0 + u * L * s, cy: cy + v * ww * s * 0.9, r: 2 + Math.random() * 3, fill: 'var(--rock-dot)' }, svg); }
  el('text', { x: x0 + L * s / 2, y: cy + w1 * s / 2 + 18, 'text-anchor': 'middle', class: 'tiny b' }, svg, `Apron length ${f1(L)} ft`);
  el('text', { x: x0 + L * s + 8, y: cy + 4, class: 'tiny' }, svg, `${f1(w1)} ft`);
  el('text', { x: x0 - 4, y: cy - w0 * s / 2 - 8, class: 'tiny' }, svg, `${f1(w0)} ft (3D)`);
}

window.CCDraw = { Profile, section, chart, flowTypes, apron, vColor };
})();
