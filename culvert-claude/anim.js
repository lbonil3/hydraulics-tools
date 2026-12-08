/* Culvert Claude – motion layer for the profile.
   1) Morph: every change glides from the old state to the new one. Two solved crossings are blended
      number by number (levels, the water-surface profile, velocities), and each frame is drawn by
      the normal profile renderer, so what moves is always a real in-between picture.
   2) Sweep: discharge rises and falls smoothly. Real solutions are cached at fixed flows (keyframes)
      and blended between them, so the sweep runs at full frame rate.
   3) Mini curve: a small headwater–discharge plot in the corner with a dot that rides along.
   4) Energy budget: braces that build the HDS-5 outlet-control head term by term.
   5) Walk-through: a guided camera tour (inlet control, outlet control, who wins, verdict).
   Reads engine.js (CC) and draw.js (CCDraw). Respects prefers-reduced-motion. */
(function () {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const f1 = v => isFinite(v) ? (+v).toFixed(1) : '—', f2 = v => isFinite(v) ? (+v).toFixed(2) : '—';
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // smooth in and out
const clamp01 = t => Math.max(0, Math.min(1, t));
function el(tag, a, parent, text) {
  const e = document.createElementNS(NS, tag);
  if (a) for (const k in a) if (a[k] != null) e.setAttribute(k, a[k]);
  if (text != null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

/* ---------- blending two solved crossings ---------- */
const INT_KEYS = { N: 1, usgs: 1 }, ATOMIC = { inlet: 1, s: 1, profType: 1, pts: 1, jump: 1 };
function lerpNum(a, b, u) { return a + (b - a) * u; }
function blendProfile(a, b, u) {
  if (!b.length && !a.length) return [];
  if (!a.length) return b.map(q => Object.assign({}, q, { h: q.h * u, y: q.y * u, V: q.V * u, E: q.E * u }));
  if (!b.length) return a.map(q => Object.assign({}, q, { h: q.h * (1 - u), y: q.y * (1 - u), V: q.V * (1 - u), E: q.E * (1 - u) }));
  const La = a[a.length - 1].x || 1, Lb = b[b.length - 1].x || 1;
  return b.map((q, i) => {
    const t = q.x / Lb, j = Math.min(a.length - 1, Math.round(t * (a.length - 1))), p = a[j];
    return blend(p, q, u, La === Lb ? null : { x: q.x });
  });
}
function blend(a, b, u, force) {
  if (u >= 1) return b;
  if (a == null || b == null) return u < 0.5 ? a : b;
  if (typeof a === 'number' && typeof b === 'number') return isFinite(a) && isFinite(b) ? lerpNum(a, b, u) : (u < 0.5 ? a : b);
  if (typeof a !== 'object' || typeof b !== 'object') return u < 0.5 ? a : b;
  if (Array.isArray(b)) {
    if (!Array.isArray(a)) return b;
    if (b.length && typeof b[0] === 'object' && b[0] && 'x' in b[0] && 'h' in b[0]) return blendProfile(a, b, u);
    return u < 0.5 ? a : b;
  }
  const out = {};
  for (const k in b) {
    if (ATOMIC[k] || a[k] === undefined) { out[k] = u < 0.5 && a[k] != null ? a[k] : b[k]; continue; } // whole objects: switch at halfway
    const v = blend(a[k], b[k], u);
    out[k] = INT_KEYS[k] && typeof v === 'number' ? Math.round(v) : v;
  }
  if (force) Object.assign(out, force);
  return out;
}

/* ---------- the profile stage: one place that draws, morphs and overlays ---------- */
const Stage = {
  svg: null, shown: null, raf: 0, opts: () => ({}), ctx: () => ({}), onFrame: null,
  init(svg, opts, ctx, onFrame) { this.svg = svg; this.opts = opts; this.ctx = ctx; this.onFrame = onFrame; },
  paint(x) {
    this.shown = x; cancelAnimationFrame(Tour.camRaf);
    const o = this.opts(), c = this.ctx();
    CCDraw.Profile.draw(this.svg, c.d, x, o);
    if (o.mini) Mini.draw(this.svg, c, x);
    if (o.budget) Budget.draw(this.svg, c.d, x, { instant: true });
    if (this.onFrame) this.onFrame(x);
  },
  /* glide from what is on screen to target over dur ms */
  to(target, dur) {
    cancelAnimationFrame(this.raf);
    const from = this.shown;
    if (!from || reduce() || !(dur > 0) || from.p.shape !== target.p.shape) { this.paint(target); return; }
    const t0 = performance.now();
    const step = now => {
      const u = ease(clamp01((now - t0) / dur));
      this.paint(u >= 1 ? target : blend(from, target, u));
      if (u < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  },
  stop() { cancelAnimationFrame(this.raf); },
  /* page intro: the pool fills from a trickle up to the design flow, then the lines write on */
  intro(d, target) {
    if (reduce()) { this.paint(target); return; }
    this.paint(CC.crossing(d, Math.max(0.01, target.Qt * 0.03)));
    this.to(target, 1700);
    setTimeout(() => writeOn(this.svg), 1650);
  }
};
/* lines and labels appear from left to right, like being drawn */
function writeOn(svg) {
  if (reduce()) return;
  const ov = svg.querySelector('.overlays'); if (!ov) return;
  const defs = svg.querySelector('defs'), id = 'ccWrite';
  const vb = svg.viewBox.baseVal, cp = el('clipPath', { id }, defs), r = el('rect', { x: 0, y: 0, width: 0, height: vb.height }, cp);
  ov.setAttribute('clip-path', `url(#${id})`);
  const t0 = performance.now(), dur = 900;
  const step = now => { const u = ease(clamp01((now - t0) / dur)); r.setAttribute('width', vb.width * u); if (u < 1) requestAnimationFrame(step); else ov.removeAttribute('clip-path'); };
  requestAnimationFrame(step);
}

/* ---------- smooth sweep over discharge, from cached keyframes ---------- */
const Sweep = {
  raf: 0, cache: new Map(), key: '', on: false,
  start(d, qmax, onQ, onEnd) {
    this.stop(); this.on = true; this.onEnd = onEnd;
    const key = JSON.stringify(d) + '|' + qmax; if (key !== this.key) { this.cache.clear(); this.key = key; }
    const K = 48, q0 = qmax * 0.02, qk = k => q0 + (qmax - q0) * k / K;
    const frame = k => { if (!this.cache.has(k)) this.cache.set(k, CC.crossing(d, qk(k))); return this.cache.get(k); };
    const startQ = Stage.shown ? Stage.shown.Qt : q0;
    const period = 14000; // up and back down
    const phase0 = Math.acos(clamp01((startQ - q0) / (qmax - q0)) * 2 - 1) / (2 * Math.PI); // start where we are now
    const t0 = performance.now();
    const step = now => {
      const ph = phase0 + (now - t0) / period, s = (1 - Math.cos(2 * Math.PI * ph)) / 2; // eased up/down
      const kf = s * K, k = Math.min(K - 1, Math.floor(kf)), u = kf - k;
      const x = blend(frame(k), frame(k + 1), u);
      x.Qt = q0 + (qmax - q0) * s;
      Stage.paint(x); if (onQ) onQ(x.Qt, x);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  },
  stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; if (this.on && this.onEnd) this.onEnd(); this.on = false; }
};

/* ---------- mini headwater–discharge curve inside the profile ---------- */
const Mini = {
  draw(svg, c, x) {
    const perf = c.perf; if (!perf || perf.length < 2) return;
    const W = 1000, w = 220, h = 118, x0 = W - w - 18, y0 = 34, ml = 30, mb = 18, mt = 16;
    const g = el('g', { class: 'mini', transform: `translate(${x0},${y0})` }, svg);
    el('rect', { x: 0, y: 0, width: w, height: h, rx: 8, class: 'mini-bg' }, g);
    const inv = x.p.invIn, Qs = perf.map(r => r.Qt), q1 = Math.max(...Qs, x.Qt);
    const ic = perf.map(r => inv + r.b.ic.HW), oc = perf.map(r => r.b.oc && !r.b.oc.na ? inv + r.b.oc.HW : NaN), tot = perf.map(r => r.el);
    const e1 = Math.max(...tot, ...ic, ...oc.filter(isFinite), x.el) + 0.3, e0 = inv;
    const X = q => ml + q / q1 * (w - ml - 10), Y = e => mt + (e1 - e) / (e1 - e0) * (h - mt - mb);
    el('line', { x1: ml, x2: w - 10, y1: h - mb, y2: h - mb, class: 'mini-axis' }, g);
    el('line', { x1: ml, x2: ml, y1: mt - 4, y2: h - mb, class: 'mini-axis' }, g);
    el('text', { x: w - 10, y: h - 5, 'text-anchor': 'end', class: 'mini-t' }, g, 'Q →');
    el('text', { x: 6, y: mt + 2, class: 'mini-t' }, g, 'HW');
    const line = (vals, cls) => { let s = '', pen = false; vals.forEach((v, i) => { if (!isFinite(v)) { pen = false; return; } s += (pen ? 'L' : 'M') + X(Qs[i]).toFixed(1) + ',' + Y(v).toFixed(1); pen = true; }); if (s) el('path', { d: s, class: cls }, g); };
    line(ic, 'c-ic'); line(oc, 'c-oc'); line(tot, 'mini-tot');
    const cx = X(x.Qt), cy = Y(x.el);
    el('line', { x1: cx, x2: cx, y1: cy, y2: h - mb, class: 'mini-drop' }, g);
    el('line', { x1: ml, x2: cx, y1: cy, y2: cy, class: 'mini-drop' }, g);
    el('circle', { cx, cy, r: 4.5, class: 'mini-dot ' + (x.b.control || '') }, g);
    el('text', { x: Math.min(cx + 6, w - 66), y: Math.max(cy - 6, mt + 8), class: 'mini-t b' }, g, f1(x.Qt) + ' cfs');
  }
};

/* ---------- braces and colored math ---------- */
function bracePath(x, y0, y1, dir, w) {
  if (y1 < y0) { const t = y0; y0 = y1; y1 = t; }
  const hgt = y1 - y0, q = (w || 9) * dir, r = Math.min(Math.abs(q) * 0.5, hgt / 4), m = (y0 + y1) / 2, xm = x + q / 2;
  return `M${x},${y0} Q${xm},${y0} ${xm},${y0 + r} L${xm},${m - r} Q${xm},${m} ${x + q},${m} Q${xm},${m} ${xm},${m + r} L${xm},${y1 - r} Q${xm},${y1} ${x},${y1}`;
}
/* draw a path over dur ms (stroke dash trick) */
function drawIn(path, dur, delay) {
  if (reduce() || !dur) return;
  const len = path.getTotalLength ? path.getTotalLength() : 200;
  path.style.strokeDasharray = len + ' ' + len; path.style.strokeDashoffset = len;
  const t0 = performance.now() + (delay || 0);
  const step = now => { const u = ease(clamp01((now - t0) / dur)); path.style.strokeDashoffset = len * (1 - u); if (u < 1) requestAnimationFrame(step); else { path.style.strokeDasharray = ''; path.style.strokeDashoffset = ''; } };
  requestAnimationFrame(step);
}
function fadeIn(node, dur, delay) {
  if (reduce() || !dur) return;
  node.style.opacity = 0; const t0 = performance.now() + (delay || 0);
  const step = now => { const u = ease(clamp01((now - t0) / dur)); node.style.opacity = u; if (u < 1) requestAnimationFrame(step); else node.style.opacity = ''; };
  requestAnimationFrame(step);
}
/* math label: parts are [text, class] pairs; class "v" = italic variable */
function mathText(g, x, y, parts, anchor) {
  const t = el('text', { x, y, class: 'mth', 'text-anchor': anchor || 'start' }, g);
  parts.forEach(([s, cls]) => { const sp = el('tspan', { class: cls || '' }, t, s); if (cls && cls.indexOf('sub') >= 0) { sp.setAttribute('dy', 4); sp.setAttribute('font-size', '0.78em'); } });
  // reset baseline after a subscript
  t.querySelectorAll('tspan.sub').forEach(sp => { const nx = sp.nextSibling; if (nx) nx.setAttribute('dy', -4); });
  return t;
}
/* labelAt 'top': the label sits above the brace's upper end instead of at its tip */
function brace(g, x, eLo, eHi, dir, cls, label, Y, dur, delay, labelAt) {
  const y0 = Y(eHi), y1 = Y(eLo); if (Math.abs(y1 - y0) < 3) return null;
  const p = el('path', { d: bracePath(x, y0, y1, dir, 10), class: 'brace ' + cls }, g);
  drawIn(p, dur, delay);
  let t = null;
  if (label) {
    t = labelAt === 'top' ? mathText(g, x + 8, y0 - 10, label, 'end') : labelAt === 'topr' ? mathText(g, x - 4, y0 - 10, label, 'start')
      : mathText(g, x + dir * 16, (y0 + y1) / 2 + 4, label, dir < 0 ? 'end' : 'start');
    t.classList.add(cls); fadeIn(t, dur * 0.6, (delay || 0) + dur * 0.5);
  }
  return { p, t };
}

/* ---------- energy budget: HDS-5 outlet control, built term by term ----------
   From the outlet: water at ho, plus the exit loss Ho gives the energy just inside the outlet.
   Friction Hf raises it toward the inlet, the entrance loss He raises it again: that level is the
   outlet-control headwater. Measured from the inlet invert this is ho + Ho + Hf + He − L·S. */
const Budget = {
  terms(x) {
    const b = x.b, p = x.p;
    const base = p.invOut + b.hoNomo, Eo = base + b.Ho, Ei = Eo + b.Hf, top = Ei + b.He;
    return { b, p, base, Eo, Ei, top, HWoc: top - p.invIn };
  },
  draw(svg, d, x, o) {
    o = o || {};
    const S = CCDraw.Profile.state, b = x.b; if (!S || !(b.Q > 0)) return null;
    const T = this.terms(x), X = S.X, Y = S.Y, L = S.L, p = x.p;
    const g = el('g', { class: 'budget' }, svg), dur = o.instant ? 0 : 700, gap = o.instant ? 0 : 650;
    let k = 0; const next = () => (k++) * gap;
    // reference: energy just inside the outlet, carried upstream as a level
    el('line', { x1: X(L), x2: X(0), y1: Y(T.Eo), y2: Y(T.Eo), class: 'b-ref' }, g);
    // at the outlet: ho and the exit loss
    const xo = X(L) + 16;
    brace(g, xo, p.invOut, T.base, 1, 'k-ho', [['h', 'v'], ['o', 'sub'], [' ' + f2(b.hoNomo)]], Y, dur, next());
    brace(g, xo, T.base, T.Eo, 1, 'k-Ho', [['H', 'v'], ['o', 'sub'], [' exit ' + f2(b.Ho)]], Y, dur, next());
    // along the barrel: the friction slope
    const fl = el('path', { d: `M${X(L)},${Y(T.Eo)} L${X(0)},${Y(T.Ei)}`, class: 'b-fric' }, g); drawIn(fl, dur * 1.4, next());
    // at the inlet: friction rise, then the entrance loss
    const xi = X(0) - 16;
    brace(g, xi, T.Eo, T.Ei, -1, 'k-Hf', [['H', 'v'], ['f', 'sub'], [' friction ' + f2(b.Hf)]], Y, dur, next());
    brace(g, xi, T.Ei, T.top, -1, 'k-He', [['H', 'v'], ['e', 'sub'], [' entrance ' + f2(b.He)]], Y, dur, next());
    const lvl = el('line', { x1: X(-S.Lup * 0.55), x2: X(L * 0.25), y1: Y(T.top), y2: Y(T.top), class: 'b-top' }, g); fadeIn(lvl, dur, next());
    return { g, T, end: k * gap + dur };
  }
};

/* ---------- guided walk-through with a moving camera ---------- */
const Tour = {
  on: false, i: 0, timer: 0, cap: null, bar: null, layer: null, vb0: null, camRaf: 0,
  mount(stageEl) {
    this.stageEl = stageEl;
    this.cap = document.createElement('div'); this.cap.className = 'tourcap'; this.cap.setAttribute('aria-live', 'polite');
    this.bar = document.createElement('div'); this.bar.className = 'tourbar';
    this.bar.innerHTML = '<button type="button" class="ghost sm" data-t="prev" aria-label="Previous step">◀</button><span class="dots"></span><button type="button" class="ghost sm" data-t="next" aria-label="Next step">▶</button><button type="button" class="ghost sm" data-t="close" aria-label="Close walk-through">✕</button>';
    stageEl.appendChild(this.cap); stageEl.appendChild(this.bar);
    this.bar.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const a = t.dataset.t; if (a === 'close') this.stop(); else this.go(this.i + (a === 'next' ? 1 : -1)); });
  },
  start(get) {
    this.get = get; this.on = true; this.stageEl.classList.add('touring');
    this.vb0 = Stage.svg.getAttribute('viewBox');
    this.go(0);
  },
  stop() {
    if (!this.on) return;
    this.on = false; clearTimeout(this.timer); this.clear();
    this.stageEl.classList.remove('touring');
    this.camera(this.vb0, 700);
    if (this.onStop) this.onStop();
  },
  clear() { Stage.svg.querySelectorAll('.tour, .budget').forEach(n => n.remove()); Stage.svg.classList.remove('dim-ic', 'dim-oc'); },
  camera(vb, dur) {
    cancelAnimationFrame(this.camRaf);
    const svg = Stage.svg, a = svg.getAttribute('viewBox').split(/[ ,]+/).map(Number), b = vb.split(/[ ,]+/).map(Number);
    if (reduce() || !dur) { svg.setAttribute('viewBox', vb); return; }
    const t0 = performance.now();
    const step = now => { const u = ease(clamp01((now - t0) / dur)); svg.setAttribute('viewBox', a.map((v, i) => v + (b[i] - v) * u).join(' ')); if (u < 1) this.camRaf = requestAnimationFrame(step); };
    this.camRaf = requestAnimationFrame(step);
  },
  /* a camera box around stations s0..s1 and elevations e0..e1, kept at the profile's aspect */
  frame(s0, s1, e0, e1) {
    const S = CCDraw.Profile.state, vb = this.vb0.split(/[ ,]+/).map(Number), asp = vb[3] / vb[2];
    let x0 = S.X(s0), x1 = S.X(s1), y0 = S.Y(e1), y1 = S.Y(e0);
    let w = x1 - x0, h = y1 - y0;
    if (h / w > asp) { const nw = h / asp; x0 -= (nw - w) / 2; w = nw; } else { const nh = w * asp; y0 -= (nh - h) / 2; h = nh; }
    w = Math.min(w, vb[2]); h = w * asp;
    x0 = Math.max(0, Math.min(vb[2] - w, x0)); y0 = Math.max(0, Math.min(vb[3] - h, y0));
    return [x0, y0, w, h].map(v => v.toFixed(1)).join(' ');
  },
  steps() {
    const { d, x, checks } = this.get(), b = x.b, p = x.p, T = Budget.terms(x), D = p.rise;
    const ocHW = b.oc && !b.oc.na ? b.oc.HW : T.HWoc, icHW = b.ic.HW, win = b.control === 'outlet' ? 'outlet' : 'inlet';
    const fail = checks.some(c => !c.ok && !c.warn), S = CCDraw.Profile.state, L = p.L;
    const top = Math.max(x.el, T.top, p.invIn + icHW) + D * 0.35;
    const m = (s, c) => `<span class="m ${c || ''}">${s}</span>`;
    const icVar = m('HW<sub>ic</sub>', 'c-ic'), ocVar = m('HW<sub>oc</sub>', 'c-oc');
    return [
      { cam: this.vb0, cap: `${m('Q')} = <b>${f1(x.Qt)} cfs</b> has to get from the pool to the channel. Two things can set how high the pool rises: the ${m('entrance', 'c-ic')} or the ${m('barrel and tailwater', 'c-oc')}. Whichever needs more head wins.`,
        draw: g => { pulse(g, S.X(0) + 6, S.Y(p.invIn + D / 2), 'inlet'); pulse(g, S.X(L) - 6, S.Y(p.invOut + D / 2), 'outlet'); } },
      { cam: this.frame(-S.Lup, L * 0.32, p.invIn - D * 0.3, top), cap: `<b>Inlet control.</b> Only the opening matters: water has to squeeze in. HDS-5 turns ${m('Q/AD<sup>0.5</sup>')} = ${f2(b.ic.X)} into ${m('HW/D')} = ${f2(b.ic.ratio)}, so ${icVar} = ${f2(b.ic.ratio)} × ${f2(D)} = <b class="c-ic">${f2(icHW)} ft</b>.`,
        draw: g => { brace(g, S.X(0) - 22, p.invIn, p.invIn + icHW, -1, 'k-ic', [['HW', 'v'], ['ic', 'sub'], [' = ' + f2(icHW)]], S.Y, 800, 200); } },
      { cam: this.vb0, cap: `<b>Outlet control.</b> Start from the water at the outlet and add up the losses going upstream: ${ocVar} = ${m('h<sub>o</sub>', 'c-ho')} + ${m('H<sub>o</sub>', 'c-Ho')} + ${m('H<sub>f</sub>', 'c-Hf')} + ${m('H<sub>e</sub>', 'c-He')} − ${m('L × S')}<br><span class="sub2">= ${m(f2(b.hoNomo), 'c-ho')} + ${m(f2(b.Ho), 'c-Ho')} + ${m(f2(b.Hf), 'c-Hf')} + ${m(f2(b.He), 'c-He')} − ${m(f2(b.S * L))} = <b class="c-oc">${f2(T.HWoc)} ft</b>${b.oc && b.oc.na ? ' <i>(for reference: the barrel runs supercritical, so outlet control cannot govern)</i>' : (Math.abs(ocHW - T.HWoc) > 0.01 ? ` <i>(the step-by-step profile refines this to ${f2(ocHW)} ft)</i>` : '')}</span>`,
        draw: g => { const r = Budget.draw(Stage.svg, d, x, {}); if (r) r.g.classList.add('tour'); } },
      { cam: this.frame(-S.Lup, L * 0.3, p.invIn - D * 0.3, top), cap: `<b>Who wins?</b> The higher headwater governs: ${icVar} = ${f2(icHW)} ft ${icHW >= ocHW ? '>' : '<'} ${ocVar} = ${f2(ocHW)} ft${b.oc && b.oc.na ? ' (reference)' : ''}. ${win === 'inlet' ? `The entrance is the bottleneck: <b class="c-ic">INLET CONTROL</b>.` : `The barrel and tailwater hold the water back: <b class="c-oc">OUTLET CONTROL</b>.`}`,
        draw: g => {
          const a = brace(g, S.X(0) - 18, p.invIn, p.invIn + icHW, -1, 'k-ic', [['HW', 'v'], ['ic', 'sub'], [' ' + f2(icHW)]], S.Y, 700, 0, 'topr');
          const o = brace(g, S.X(0) - 100, p.invIn, p.invIn + ocHW, -1, 'k-oc', [['HW', 'v'], ['oc', 'sub'], [' ' + f2(ocHW)]], S.Y, 700, 250, 'top');
          setTimeout(() => {
            const keep = win === 'inlet' ? a : o, lose = win === 'inlet' ? o : a;
            [[keep, 'win'], [lose, 'lose']].forEach(([br, cls]) => { if (!br) return; br.p.classList.add(cls); if (br.t) br.t.classList.add(cls); });
          }, reduce() ? 0 : 1300);
        } },
      { cam: this.vb0, cap: `<b>Verdict.</b> The pool stands at El <b>${f2(x.el)}</b>, ${x.el <= +d.allowEl ? `<b>${f2(+d.allowEl - x.el)} ft below</b>` : `<b class="bad">${f2(x.el - +d.allowEl)} ft above</b>`} the allowable ${f2(+d.allowEl)}${x.road ? (x.overtop ? `, and ${f1(x.Qr)} cfs goes over the road` : ', and the road stays dry') : ''}. ${fail ? '<b class="bad">The design fails a check.</b>' : '<b class="ok">The design passes.</b>'}`,
        draw: g => { const yA = S.Y(+d.allowEl), yH = S.Y(x.el), xa = S.X(-S.Lup * 0.95), xb = S.X(L * 0.42); const ln = el('path', { d: `M${xa},${yH} L${xb},${yH}`, class: 'tour-hw' }, g); drawIn(ln, 900, 100); if (isFinite(yA)) { const ln2 = el('path', { d: `M${xa},${yA} L${xb},${yA}`, class: 'tour-allow' }, g); drawIn(ln2, 900, 400); } } }
    ];
  },
  go(i) {
    const list = this.steps(); if (i < 0) i = 0; if (i >= list.length) { this.stop(); return; }
    this.i = i; clearTimeout(this.timer); this.clear();
    const st = list[i], svg = Stage.svg;
    this.camera(st.cam, 1100);
    this.bar.querySelector('.dots').innerHTML = list.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    this.cap.innerHTML = st.cap; this.cap.classList.remove('in'); void this.cap.offsetWidth; this.cap.classList.add('in');
    setTimeout(() => { if (!this.on || this.i !== i) return; const g = el('g', { class: 'tour' }, svg); st.draw(g); }, reduce() ? 0 : 900);
    this.timer = setTimeout(() => this.go(i + 1), i === 2 ? 11000 : 7000);
  }
};
function pulse(g, cx, cy, kind) { el('circle', { cx, cy, r: 9, class: 'ctlring ' + kind }, g); el('circle', { cx, cy, r: 9, class: 'ctlring late ' + kind }, g); }

window.CCAnim = { blend, Stage, Sweep, Mini, Budget, Tour, ease, writeOn };
})();
