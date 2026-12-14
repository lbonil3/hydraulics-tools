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
    var t0 = null;
    newSvg.classList.add('bc-morph');
    function frame(now) {
      if (!doc.contains(newSvg)) return;   // replaced by a newer drawing: stop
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

  /* ---------- building a drawing, the way it would be drawn on a board ----------
     example-art.js tags every shape with a role (data-m). The picture is laid down in order:
     the heading, the ground, what is already there, the work paid under other items, then the
     work THIS price pays for (outline first, then its fill, then one pulse so the eye finds it),
     then the labels and their leader lines, then the measuring box, then the key.
     Web Animations with fill "backwards": each piece is hidden until its turn, and when the
     animation ends the shape is left exactly as drawn (nothing is rewritten). */
  var SHAPES = 'rect,path,circle,ellipse,polygon,polyline,line';
  var PACE = 1;   // 1 = normal; the replay button can slow it down
  function q(el, sel) { return Array.prototype.slice.call(el.querySelectorAll(sel)); }
  function role(el) { return el.getAttribute('data-m') || 'misc'; }
  function isShape(el) { return SHAPES.indexOf(el.tagName.toLowerCase()) !== -1; }
  function stroked(el) { var s = el.getAttribute('stroke'); return s && s !== 'none' && !el.hasAttribute('stroke-dasharray'); }
  function filled(el) { var f = el.getAttribute('fill'); return f !== 'none'; }
  function ms(x) { return x * PACE; }

  function anim(el, frames, delay, dur, easing) {
    if (!el.animate) return null;
    return el.animate(frames, { delay: ms(delay), duration: ms(dur), easing: easing || 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
  }
  /** Outline drawn by a moving pen, then the fill comes in behind it. */
  function drawShape(el, delay, dur) {
    if (stroked(el) && el.tagName.toLowerCase() !== 'text') {
      el.setAttribute('pathLength', '1');
      anim(el, [{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], delay, dur, 'cubic-bezier(.45,0,.25,1)');
      if (filled(el)) {
        var end = el.getAttribute('fill-opacity') || '1';
        anim(el, [{ fillOpacity: 0 }, { fillOpacity: end }], delay + dur * 0.55, dur * 0.6, 'ease-out');
      }
    } else {
      // dashed or unstroked shapes: wipe in from the left
      anim(el, [{ clipPath: 'inset(-4px 100% -4px -4px)', opacity: 0.2 }, { clipPath: 'inset(-4px -4px -4px -4px)', opacity: 1 }], delay, dur, 'cubic-bezier(.45,0,.25,1)');
    }
  }
  /** A label is written left to right. */
  function write(el, delay) {
    var n = (el.textContent || '').length;
    anim(el, [{ clipPath: 'inset(-6px 100% -6px -6px)' }, { clipPath: 'inset(-6px -6px -6px -6px)' }], delay, Math.min(520, 160 + n * 14), 'linear');
  }
  function fade(el, delay, dur) { anim(el, [{ opacity: 0 }, { opacity: 1 }], delay, dur || 300, 'ease-out'); }
  /** One soft pulse on the paid work, the 3b1b "indicate". */
  function indicate(el, delay) {
    var w = parseFloat(el.getAttribute('stroke-width') || '0');
    if (!w || !el.animate) return;
    el.animate([{ strokeWidth: w }, { strokeWidth: w * 2.2, offset: 0.4 }, { strokeWidth: w }], { delay: ms(delay), duration: ms(620), easing: 'ease-in-out' });
  }
  /** Stagger a group over at most `span` ms. Returns when the group is done. */
  function series(list, t, span, each) {
    if (!list.length) return t;
    var step = list.length > 1 ? Math.min(70, span / (list.length - 1)) : 0;
    list.forEach(function (el, i) { each(el, t + i * step); });
    return t + (list.length - 1) * step;
  }

  function build(svg) {
    if (!svg || calm.matches || !svg.animate) return 0;
    var head = svg.querySelector('.bc-head'), body = svg.querySelector('.bc-body');
    var mbox = svg.querySelector('.bc-mbox'), legend = svg.querySelector('.bc-legend');
    if (!body) return 0;
    var t = 0;
    if (head) {
      q(head, 'text').forEach(function (el, i) { write(el, i * 120); });
      q(head, 'rect').forEach(function (el) { el.style.transformBox = 'fill-box'; el.style.transformOrigin = 'center'; anim(el, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], 120, 380, 'cubic-bezier(.3,1.4,.5,1)'); });
      t = 180;
    }
    var all = q(body, '*').filter(function (el) { return el.tagName.toLowerCase() !== 'g'; });
    function pick(r, kind) { return all.filter(function (el) { return role(el) === r && (kind === 'text' ? el.tagName.toLowerCase() === 'text' : isShape(el)); }); }
    var labels = [];
    [['ground', 360, 360], ['ref', 420, 340], ['misc', 420, 300], ['other', 520, 420], ['this', 620, 520], ['mark', 420, 260]].forEach(function (ph) {
      var shapes = pick(ph[0]), texts = pick(ph[0], 'text');
      if (!shapes.length && !texts.length) return;
      var end = series(shapes, t, ph[2], function (el, at) { drawShape(el, at, ph[1]); });
      if (shapes.length) end += ph[1] * 0.75;
      if (ph[0] === 'this') { var pulse = end + 80; shapes.forEach(function (el) { indicate(el, pulse); }); }
      series(texts, end - 120, 260, function (el, at) { write(el, at); });
      t = Math.max(t, end - 60);
    });
    // leader lines grow from the label to the part, then the plain-ink notes are written
    var leads = all.filter(function (el) { return role(el) === 'lead'; });
    leads.forEach(function (el) { if (el.tagName.toLowerCase() === 'circle') fade(el, t + 280, 200); else drawShape(el, t, 320); });
    labels = all.filter(function (el) { return role(el) === 'ink' && el.tagName.toLowerCase() === 'text'; });
    t = series(labels, t + 60, 300, function (el, at) { write(el, at); }) + 260;
    if (mbox) {
      var parts = q(mbox, '*').filter(function (el) { return el.tagName.toLowerCase() !== 'g'; });
      var figure = q(mbox, '.bc-measure *').filter(function (el) { return el.tagName.toLowerCase() !== 'g'; });
      var frameParts = parts.filter(function (el) { return figure.indexOf(el) === -1; });
      frameParts.filter(isShape).forEach(function (el) { fade(el, t, 300); });
      var mt = series(frameParts.filter(function (el) { return el.tagName.toLowerCase() === 'text'; }).slice(0, 2), t + 120, 120, function (el, at) { write(el, at); });
      var ft = series(figure.filter(isShape), mt + 200, 260, function (el, at) { drawShape(el, at, 640); });
      q(mbox, '.bc-measure text').forEach(function (el) { write(el, ft + 420); });
      series(frameParts.filter(function (el) { return el.tagName.toLowerCase() === 'text'; }).slice(2), ft + 520, 200, function (el, at) { write(el, at); });
      t = ft + 760;
    }
    if (legend) fade(legend, t, 420);
    return t + 420;
  }
  function stop(svg) {
    if (svg && svg.getAnimations) svg.getAnimations({ subtree: true }).forEach(function (a) { a.cancel(); });
  }
  function replay(panel, slow) {
    PACE = slow ? 1.8 : 1;
    q(panel, 'svg.bc-art-light, svg.bc-art-dark').forEach(function (svg) { stop(svg); build(svg); });
    PACE = 1;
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
    if (!morphed) replay(panel);
    var input = panel.querySelector('.bc-formula input');
    if (input && userQty != null) input.value = userQty;
    if (!live) { lastP = null; lastTotal = null; }
    slideDot(panel, live);
    total(panel, live);
  }

  doc.addEventListener('click', function (ev) {
    var btn = ev.target && ev.target.closest && ev.target.closest('.bc-replay');
    if (!btn) return;
    var panel = btn.closest('.example-panel') || doc;
    panel.classList.remove('bc-stepping');
    replay(panel, true);
  });

  doc.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!el || !el.closest || !el.closest('.bc-formula')) return;
    userQty = el.value;
    total(el.closest('.example-panel') || doc, true);
  });

  root.BidCostMotion = { swap: swap, plan: plan, morph: morph, ease: ease, build: build, replay: replay };
})(typeof window !== 'undefined' ? window : this);
