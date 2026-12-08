/* Hydraulics Tools "chalk" look for the classic engineering tools (Tc Studio,
   Drainage Studio, Ditch Table, Culvert Studio), the same hand as Bid Cost.
   Load in <head> after ui/shell.js on a page whose <html> has class "ht-chalk".

   It only changes how things look, never what is computed:
   - Drawings: the tools paint their SVGs with fixed colors. Each color is moved
     onto the chalk palette (blue, teal, green, yellow, gold, red, purple) for the
     current day or night scheme, keeping the hue family and the light/dark order
     so different series stay different. Night inverts lightness, so dark lines
     become chalk on the slate and pale water fills become deep water.
   - Numbers in the result cards glide from the old value to the new one.
   - On first load the cards and drawings are laid down one after another. */
(function () {
  'use strict';
  var html = document.documentElement;
  if (!html.classList.contains('ht-chalk')) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- page intro: plays once on load, never on every recalculation ---------- */
  if (!reduce) {
    html.classList.add('ht-chalk-intro');
    setTimeout(function () { html.classList.remove('ht-chalk-intro'); }, 2200);
  }

  /* ---------- color mapping ---------- */
  var ctx = null;
  var parseCache = Object.create(null);
  function parse(c) {
    if (c in parseCache) return parseCache[c];
    var out = null, v = String(c).trim().toLowerCase();
    if (v && v !== 'none' && v !== 'transparent' && v !== 'currentcolor' && v !== 'inherit' && v.indexOf('url(') < 0 && v.indexOf('var(') < 0) {
      if (!ctx) { try { ctx = document.createElement('canvas').getContext('2d'); } catch (e) {} }
      if (ctx) {
        ctx.fillStyle = '#010203';
        ctx.fillStyle = v;
        var s = ctx.fillStyle;
        if (s !== '#010203' || v === '#010203') {
          var m;
          if (s[0] === '#') out = { r: parseInt(s.substr(1, 2), 16), g: parseInt(s.substr(3, 2), 16), b: parseInt(s.substr(5, 2), 16), a: 1 };
          else if ((m = s.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/))) out = { r: +m[1], g: +m[2], b: +m[3], a: m[4] == null ? 1 : +m[4] };
        }
      }
    }
    parseCache[c] = out;
    return out;
  }
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: s, l: l };
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  /* the chalk hues: red, gold, yellow, green, teal, blue, purple, pink */
  function snapHue(h) {
    if (h < 18 || h >= 345) return 6;
    if (h < 42) return 33;
    if (h < 68) return 48;
    if (h < 160) return 100;
    if (h < 182) return 166;
    if (h < 250) return 194;
    if (h < 300) return 281;
    return 318;
  }
  var mapCache = { light: Object.create(null), dark: Object.create(null) };
  /* kind: 'line' for strokes and text (must read against the page), 'area' for filled shapes */
  function mapColor(raw, scheme, kind) {
    var key = raw + '|' + kind, cache = mapCache[scheme];
    if (key in cache) return cache[key];
    var c = parse(raw), out = null;
    if (c) {
      var x = hsl(c.r, c.g, c.b), dark = scheme === 'dark', h, s, l;
      var neutral = x.s < 0.16 || x.l > 0.95 || x.l < 0.08 || (x.s < 0.3 && (x.l > 0.85 || x.l < 0.2));
      if (neutral) {
        h = 42;
        if (dark) { l = 0.12 + (1 - x.l) * 0.78; s = l > 0.6 ? 0.28 : 0.06; }
        else { l = x.l > 0.9 ? 0.93 + (x.l - 0.9) * 0.6 : x.l; s = x.l > 0.85 ? 0.24 : 0.05; }
      } else {
        h = snapHue(x.h);
        if (dark) {
          l = 1 - x.l;
          if (kind === 'line') l = clamp(l < 0.5 ? 1 - l * 0.6 : l, 0.6, 0.86);
          else l = clamp(l, 0.16, 0.62);
          s = kind === 'line' ? clamp(x.s * 1.05, 0.45, 0.8) : clamp(x.s * 0.6, 0.2, 0.5);
        } else {
          l = kind === 'line' ? clamp(x.l, 0.22, 0.46) : clamp(x.l, 0.25, 0.9);
          s = kind === 'line' ? clamp(x.s, 0.35, 0.68) : clamp(x.s * 0.75, 0.25, 0.5);
        }
        if (h === 48 && !dark && kind === 'line') { h = 40; l = Math.min(l, 0.42); s = 0.72; } /* yellow lines turn gold on paper */
      }
      out = 'hsl(' + h.toFixed(0) + ' ' + (s * 100).toFixed(1) + '% ' + (l * 100).toFixed(1) + '%' + (c.a < 1 ? ' / ' + c.a : '') + ')';
    }
    cache[key] = out;
    return out;
  }

  var SHAPES = { path: 1, line: 1, polyline: 1, polygon: 1, rect: 1, circle: 1, ellipse: 1, text: 1, tspan: 1, g: 1, stop: 1, use: 1, textPath: 1, marker: 1 };
  function scheme() { return html.getAttribute('data-ht-scheme') === 'dark' ? 'dark' : 'light'; }
  function skipSvg(svg) {
    return !svg || svg.hasAttribute('data-ht-dark-ok') || svg.hasAttribute('data-chalk-skip') || svg.closest('[data-ht-dark-ok], [data-chalk-skip], #profilecard, header, button, a, label, summary, .ht-btn, .ht-glyph');
  }
  function own(el, prop) {
    var st = el.style && el.style.getPropertyValue(prop);
    var orig = el.__htc && el.__htc[prop];
    if (orig !== undefined) return orig;
    return st || el.getAttribute(prop);
  }
  function paint(el, sch) {
    var tag = el.tagName;
    if (!SHAPES[tag] && !SHAPES[tag.toLowerCase()]) return;
    var memo = el.__htc || (el.__htc = {});
    var props = tag === 'stop' ? ['stop-color'] : ['fill', 'stroke'];
    for (var i = 0; i < props.length; i++) {
      var p = props[i];
      if (memo[p] === undefined) {
        var st = el.style.getPropertyValue(p);
        memo[p] = st || el.getAttribute(p) || '';
      }
      var raw = memo[p];
      if (!raw && p === 'fill' && (tag === 'text' || tag === 'tspan') && !inheritsFill(el)) raw = '#000';
      if (!raw) continue;
      var kind = p === 'stroke' || tag === 'text' || tag === 'tspan' || tag === 'textPath' ? 'line' : tag === 'stop' ? 'area' : areaKind(el);
      var m = mapColor(raw, sch, kind);
      if (m) el.style.setProperty(p, m);
    }
  }
  /* a small filled dot or marker is a line-like mark: keep it bright */
  function areaKind(el) {
    var t = el.tagName;
    if (t === 'circle') return (+el.getAttribute('r') || 0) <= 8 ? 'line' : 'area';
    if (el.closest('marker')) return 'line';
    return 'area';
  }
  function inheritsFill(el) {
    for (var p = el.parentNode; p && p.tagName && p.tagName.toLowerCase() !== 'svg'; p = p.parentNode) {
      if (p.getAttribute && (p.getAttribute('fill') || (p.style && p.style.fill))) return true;
    }
    var svg = el.ownerSVGElement;
    return !!(svg && (svg.getAttribute('fill') || svg.style.fill));
  }
  function paintSvg(svg, sch) {
    if (skipSvg(svg)) return;
    var all = svg.querySelectorAll('*');
    for (var i = 0; i < all.length; i++) paint(all[i], sch);
  }
  function paintAll() {
    var sch = scheme(), list = document.querySelectorAll('svg');
    for (var i = 0; i < list.length; i++) paintSvg(list[i], sch);
  }

  /* repaint whatever the tool redraws; attribute changes reset the remembered color */
  var pending = new Set(), queued = false;
  function flush() {
    queued = false;
    var sch = scheme();
    pending.forEach(function (n) {
      if (!n.isConnected) return;
      if (n.tagName && n.tagName.toLowerCase() === 'svg') paintSvg(n, sch);
      else {
        var svg = n.ownerSVGElement || (n.closest && n.closest('svg'));
        if (!svg) { if (n.querySelectorAll) { var s = n.querySelectorAll('svg'); for (var i = 0; i < s.length; i++) paintSvg(s[i], sch); } return; }
        if (skipSvg(svg)) return;
        paint(n, sch);
        if (n.querySelectorAll) { var k = n.querySelectorAll('*'); for (var j = 0; j < k.length; j++) paint(k[j], sch); }
      }
    });
    pending.clear();
  }
  function queue(n) {
    pending.add(n);
    if (!queued) { queued = true; (window.queueMicrotask || setTimeout)(flush); }
  }
  var mo = new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.type === 'attributes') {
        if (r.target.__htc) delete r.target.__htc[r.attributeName];
        queue(r.target);
      } else {
        var t = r.target;
        if (t.namespaceURI === 'http://www.w3.org/2000/svg') queue(t);
        for (var j = 0; j < r.addedNodes.length; j++) if (r.addedNodes[j].nodeType === 1) queue(r.addedNodes[j]);
      }
    }
    tweenSummary();
  });

  /* ---------- result numbers glide to their new value ---------- */
  var last = Object.create(null), tweening = false;
  var NUM = /^([^\d\-]*)(-?[\d,]*\.?\d+)(.*)$/;
  function tweenSummary() {
    if (tweening || reduce) return;
    var vals = document.querySelectorAll('#summary .kpi b, #summary .kpi strong');
    for (var i = 0; i < vals.length; i++) {
      var b = vals[i];
      if (b.children.length) continue;
      var label = (b.parentNode.firstChild && b.parentNode.firstChild.textContent || '').trim() + '#' + i;
      if (b.__htcT) continue;
      var txt = b.textContent, prev = last[label];
      last[label] = txt;
      if (prev == null || prev === txt) continue;
      var a = NUM.exec(prev), z = NUM.exec(txt);
      if (!a || !z || a[1] !== z[1] || a[3] !== z[3]) continue;
      var from = +a[2].replace(/,/g, ''), to = +z[2].replace(/,/g, '');
      if (!isFinite(from) || !isFinite(to) || from === to) continue;
      animateNum(b, from, z, to);
    }
  }
  function animateNum(b, from, z, to) {
    var dec = (z[2].split('.')[1] || '').length, comma = z[2].indexOf(',') >= 0, t0 = performance.now(), dur = 520;
    b.__htcT = 1;
    b.classList.add('ht-chalk-moving');
    function fmt(v) { var s = v.toFixed(dec); return comma ? Number(s).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; }
    function step(now) {
      if (!b.isConnected) return;
      var k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      tweening = true;
      b.textContent = k < 1 ? z[1] + fmt(from + (to - from) * e) + z[3] : z.input;
      tweening = false;
      if (k < 1) requestAnimationFrame(step);
      else { b.__htcT = 0; b.classList.remove('ht-chalk-moving'); }
    }
    requestAnimationFrame(step);
  }

  function start() {
    paintAll();
    tweenSummary();
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['fill', 'stroke', 'stop-color'] });
  }
  window.addEventListener('ht-theme', function () { paintAll(); });
  /* paper colors on the printed page, whatever the screen shows */
  var printing = false;
  window.addEventListener('beforeprint', function () { if (scheme() === 'dark') { printing = true; html.setAttribute('data-ht-scheme', 'light'); paintAll(); } });
  window.addEventListener('afterprint', function () { if (printing) { printing = false; html.setAttribute('data-ht-scheme', 'dark'); paintAll(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
  /* ---------- the governing equation with this run's numbers ----------
     HTChalk.eq(anchor, id, rows): rows = [{ cap: 'Rational Method', terms: [...] }];
     a term is an operator string ('=', '×', '+') or { v: '0.500', n: 'name under it', c: 'b|g|y|r|e', u: 'unit', sup: 'exponent' }.
     Pass rows = null to remove the line. Display only: the numbers come from the tool. */
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function eqHtml(rows) {
    return rows.map(function (r) {
      return (r.cap ? '<p class="hc-eq-cap">' + esc(r.cap).replace(/\^([\w.\/]+)/g, '<sup>$1</sup>') + '</p>' : '') + r.terms.map(function (t) {
        if (typeof t === 'string') return '<span class="hc-op">' + esc(t) + '</span>';
        return '<span class="hc-t' + (t.c ? ' hc-' + t.c : '') + '"><b>' + esc(t.v) + (t.sup ? '<sup>' + esc(t.sup) + '</sup>' : '') + (t.u ? '<small>' + esc(t.u) + '</small>' : '') + '</b>' + (t.n ? '<i>' + esc(t.n) + '</i>' : '') + '</span>';
      }).join('');
    }).join('<span class="hc-eq-br"></span>');
  }
  function eq(anchor, id, rows) {
    var el = document.getElementById(id);
    if (!rows || !rows.length || !anchor) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = id; el.className = 'hc-eq'; el.setAttribute('aria-label', 'Worked equation'); anchor.after(el); }
    var h = eqHtml(rows);
    if (el.__h !== h) { el.innerHTML = h; el.__h = h; }
  }
  window.HTChalk = { mapColor: mapColor, repaint: paintAll, eq: eq };
})();
