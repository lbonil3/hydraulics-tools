/* Bid Cost motion: the example drawing changes shape instead of being swapped,
   the measured part is traced, the typical-price dot slides along the number
   line, and the worked total (quantity x unit price) recalculates as you type.
   Everything here is optional polish: without this file the panel still works. */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc) return;
  var L = root.BidCostLookup || {};
  var calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var NUM_ATTRS = ['x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2'];
  var NUM = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi;
  var DUR = 480;
  var running = 0;       // id of the morph in flight; a newer swap cancels the older one
  var userQty = null;    // quantity the person typed, kept while stepping through codes
  var lastP = null;      // last dot position on the number line
  var lastTotal = null;

  function money(n) { return L.formatMoney ? L.formatMoney(n) : '$' + Number(n).toFixed(2); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function shown(el) { return !!(el && el.getClientRects && el.getClientRects().length); }
  function leaves(svg) { return Array.prototype.slice.call(svg.querySelectorAll('*')).filter(function (e) { return e.tagName !== 'title'; }); }

  /* Numbers of a path or points list, plus the text between them. Two shapes can be
     blended only when that in-between text matches (same commands, same count). */
  function split(v) { return { nums: (v.match(NUM) || []).map(Number), shell: v.replace(NUM, '#') }; }

  /** Pairs of [element, attribute, from, to] for everything that can glide from the old drawing to the new one. */
  function plan(oldSvg, newSvg) {
    var a = leaves(oldSvg), b = leaves(newSvg);
    if (a.length !== b.length) return null;
    var steps = [], fades = [];
    for (var i = 0; i < b.length; i++) {
      if (a[i].tagName !== b[i].tagName) return null;
      var from = a[i], to = b[i];
      NUM_ATTRS.forEach(function (k) {
        if (!to.hasAttribute(k) || !from.hasAttribute(k)) return;
        var f = parseFloat(from.getAttribute(k)), t = parseFloat(to.getAttribute(k));
        if (isFinite(f) && isFinite(t) && f !== t) steps.push({ el: to, k: k, f: [f], t: [t], shell: '#', end: to.getAttribute(k) });
      });
      ['d', 'points'].forEach(function (k) {
        var fv = from.getAttribute(k), tv = to.getAttribute(k);
        if (!fv || !tv || fv === tv || /[Aa]/.test(tv)) return;   // arcs carry on/off flags that cannot be blended
        var f = split(fv), t = split(tv);
        if (f.shell === t.shell && f.nums.length === t.nums.length) steps.push({ el: to, k: k, f: f.nums, t: t.nums, shell: t.shell, end: tv });
      });
      if (to.tagName === 'text' && from.textContent !== to.textContent) fades.push(to);
    }
    return { steps: steps, fades: fades };
  }

  function morph(oldSvg, newSvg) {
    var p = plan(oldSvg, newSvg);
    if (!p) return false;
    var id = ++running, t0 = null;
    newSvg.classList.add('bc-morph');
    function frame(now) {
      if (id !== running || !doc.contains(newSvg)) return;
      if (t0 == null) t0 = now;
      var raw = Math.min(1, (now - t0) / DUR), e = ease(raw);
      p.steps.forEach(function (s) {
        if (raw === 1) { s.el.setAttribute(s.k, s.end); return; }
        var i = 0;
        s.el.setAttribute(s.k, s.shell.replace(/#/g, function () { var v = s.f[i] + (s.t[i] - s.f[i]) * e; i++; return Math.round(v * 100) / 100; }));
      });
      p.fades.forEach(function (el) { el.style.opacity = raw === 1 ? '' : String(Math.max(0, raw * 2 - 1)); });
      if (raw < 1) root.requestAnimationFrame(frame);
    }
    frame(root.performance ? root.performance.now() : 0);   // first frame now, so the new drawing never flashes in its final shape
    root.requestAnimationFrame(frame);
    return true;
  }

  /* The part the unit counts gets drawn by hand: dimension lines and the little
     "how it is measured" figure. pathLength lets one dash stand for the whole outline. */
  function trace(panel) {
    if (calm.matches) return;
    var els = panel.querySelectorAll('svg .bc-dim, svg .bc-measure > *:not(text):not(g)');
    for (var i = 0; i < els.length; i++) {
      if (els[i].hasAttribute('stroke-dasharray') || !els[i].hasAttribute('stroke')) continue;
      els[i].setAttribute('pathLength', '1');
      els[i].classList.add('bc-trace');
    }
  }

  function total(panel, animate) {
    var box = panel.querySelector('.bc-formula');
    if (!box) { lastTotal = null; return; }
    var input = box.querySelector('input'), out = box.querySelector('.bc-f-total');
    var price = Number(box.getAttribute('data-price'));
    var qty = input.value === '' ? 0 : Number(input.value);
    var value = isFinite(qty) && qty >= 0 ? qty * price : 0;
    var from = lastTotal;
    lastTotal = value;
    if (!animate || calm.matches || from == null || from === value) { out.textContent = money(value); return; }
    var t0 = null;
    out.setAttribute('data-to', String(value));
    (function tick(now) {
      if (!doc.contains(out) || out.getAttribute('data-to') !== String(value)) return;
      if (t0 == null) t0 = now || 0;
      var raw = Math.min(1, ((now || 0) - t0) / 360);
      out.textContent = money(from + (value - from) * ease(raw));
      if (raw < 1) root.requestAnimationFrame(tick);
    })(root.performance ? root.performance.now() : 0);
  }

  function slideDot(panel, stepping) {
    var line = panel.querySelector('.bc-nline');
    if (!line) { lastP = null; return; }
    var p = line.style.getPropertyValue('--p').trim();
    var dot = line.querySelector('.bc-nline-dot'), label = line.querySelector('.bc-nline-typ');
    if (stepping && lastP != null && dot.animate && !calm.matches) {
      // Stepping between codes: the dot travels from where it was, not from the low end again.
      dot.style.animation = 'none'; label.style.animation = 'none';
      line.classList.add('bc-nline-still');
      var opt = { duration: DUR, easing: 'cubic-bezier(.65,0,.35,1)' };
      dot.animate([{ left: lastP }, { left: p }], opt);
      label.animate([{ left: lastP, transform: 'translateX(-' + lastP + ')' }, { left: p, transform: 'translateX(-' + p + ')' }], opt);
    }
    lastP = p;
  }

  /** Replace the panel's content. When the panel is already showing a drawing of the same build, morph into the new one. */
  function swap(panel, html) {
    var live = shown(panel);
    var old = {};
    if (live && !calm.matches) {
      ['bc-art-light', 'bc-art-dark'].forEach(function (c) {
        var el = panel.querySelector('svg.' + c);
        if (shown(el)) old[c] = el;
      });
    }
    panel.innerHTML = html;
    var morphed = false;
    Object.keys(old).forEach(function (c) {
      var fresh = panel.querySelector('svg.' + c);
      if (fresh && morph(old[c], fresh)) morphed = true;
    });
    panel.classList.toggle('bc-stepping', morphed);
    if (!morphed) trace(panel);
    var input = panel.querySelector('.bc-formula input');
    if (input && userQty != null) input.value = userQty;
    if (!live) { lastP = null; lastTotal = null; }
    slideDot(panel, live);
    total(panel, live);
  }

  doc.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!el || !el.closest || !el.closest('.bc-formula')) return;
    userQty = el.value;
    total(el.closest('.example-panel') || doc, true);
  });

  root.BidCostMotion = { swap: swap, plan: plan };
})(typeof window !== 'undefined' ? window : this);
