/* Hydraulics Tools home: the roadway section.
   On load, one storm: rain falls, the gutter spreads, the inlet pipe, the
   ditch and the culvert fill, then the rain stops. Pointing at a callout or
   a tool card lights the part of the section that tool designs. */
(function () {
  'use strict';
  var svg = document.querySelector('.xs');
  if (!svg) return;
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* circular segment path, water up to level y in a circle (cx, cy, r) */
  function segment(cx, cy, r, y) {
    var h = Math.max(-r, Math.min(r, y - cy));
    var half = Math.sqrt(Math.max(0, r * r - h * h));
    var large = h < 0 ? 1 : 0;
    return 'M' + (cx - half) + ' ' + y + ' A' + r + ' ' + r + ' 0 ' + large + ' 0 ' + (cx + half) + ' ' + y + ' Z';
  }
  var culvert = document.getElementById('culvert-water');
  var pipe = document.getElementById('pipe-water');
  culvert.setAttribute('d', segment(600, 305, 42, 318));
  pipe.setAttribute('d', segment(810, 328, 22, 334));
  culvert.removeAttribute('clip-path');
  pipe.removeAttribute('clip-path');

  /* phones: crop the empty sky so the road reads larger */
  var narrow = window.matchMedia && matchMedia('(max-width: 879px)');
  function frame() { svg.setAttribute('viewBox', narrow && narrow.matches ? '0 70 1200 300' : '0 0 1200 420'); }
  frame();
  if (narrow && narrow.addEventListener) narrow.addEventListener('change', frame);

  /* rain */
  var rain = document.getElementById('rain');
  var drops = [];
  for (var i = 0; i < 70; i++) {
    var l = document.createElementNS(NS, 'line');
    var x = (i * 173) % 1200 + (i % 3) * 7;
    var y = (i * 61) % 150;
    l.setAttribute('x1', x); l.setAttribute('y1', y);
    l.setAttribute('x2', x - 5); l.setAttribute('y2', y + 16);
    rain.appendChild(l);
    drops.push({ el: l, x: x, y: y, v: 5 + (i % 5) });
  }

  function ease(t) { return t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3); }
  function setLevels(p) {
    // p in 0..1 across the storm; each element fills on its own schedule
    var g = ease(p / 0.45), d = ease((p - 0.15) / 0.6), pp = ease((p - 0.3) / 0.5), c = ease((p - 0.4) / 0.6);
    var gutter = document.getElementById('gutter-level');
    gutter.setAttribute('x', 826 - 80 * g); gutter.setAttribute('width', 80 * g + 1);
    var ditch = document.getElementById('ditch-level');
    var dy = 262 - 22 * d;
    ditch.setAttribute('y', dy);
    var wl = document.getElementById('ditch-wl');
    var xl = 40 + (dy - 148) * (110 / 114), xr = 200 + (262 - dy) * (140 / 66);
    wl.setAttribute('d', 'M' + xl.toFixed(1) + ' ' + dy.toFixed(1) + ' L' + xr.toFixed(1) + ' ' + dy.toFixed(1));
    wl.style.opacity = d > 0.02 ? 1 : 0;
    pipe.setAttribute('d', segment(810, 328, 22, 350 - 16 * pp));
    culvert.setAttribute('d', segment(600, 305, 42, 347 - 29 * c));
  }

  if (reduce) {
    setLevels(1);
    drops.forEach(function (d) { d.el.style.opacity = 0.35; });
  } else {
    setLevels(0);
    var start = 0, DUR = 4200;
    var step = function (ts) {
      if (!start) start = ts;
      var t = (ts - start) / DUR;
      setLevels(Math.min(1, t));
      var fade = t < 0.75 ? 1 : Math.max(0, 1 - (t - 0.75) / 0.25);
      for (var k = 0; k < drops.length; k++) {
        var dr = drops[k];
        dr.y += dr.v;
        if (dr.y > 150) dr.y -= 160;
        dr.x -= dr.v * 0.3;
        if (dr.x < -10) dr.x += 1210;
        dr.el.setAttribute('x1', dr.x); dr.el.setAttribute('y1', dr.y);
        dr.el.setAttribute('x2', dr.x - 5); dr.el.setAttribute('y2', dr.y + 16);
        dr.el.style.opacity = (fade * (dr.y < 120 ? 1 : (150 - dr.y) / 30)).toFixed(2);
      }
      if (t < 1) requestAnimationFrame(step);
      else drops.forEach(function (d) { d.el.style.opacity = 0.18; });
    };
    requestAnimationFrame(step);
  }

  /* link callouts, cards and the drawing */
  var els = svg.querySelectorAll('.el');
  function light(name, cardCls) {
    if (name) svg.setAttribute('data-focus', name); else svg.removeAttribute('data-focus');
    for (var i = 0; i < els.length; i++) {
      if (els[i].getAttribute('data-el') === name) els[i].setAttribute('data-el-on', ''); else els[i].removeAttribute('data-el-on');
    }
    var cards = document.querySelectorAll('.tool');
    for (var j = 0; j < cards.length; j++) cards[j].classList.toggle('lit', !!cardCls && cards[j].classList.contains(cardCls));
  }
  function elOfCard(a) {
    var m = a.className.match(/\bel-([a-z]+)/);
    return m ? m[1] : null;
  }
  [].forEach.call(document.querySelectorAll('.callout-link'), function (a) {
    var name = a.closest('.callout').getAttribute('data-el');
    var on = function () { light(name, a.getAttribute('data-for')); };
    a.addEventListener('mouseenter', on);
    a.addEventListener('focus', on);
    a.addEventListener('mouseleave', function () { light(null); });
    a.addEventListener('blur', function () { light(null); });
  });
  [].forEach.call(document.querySelectorAll('.tool'), function (a) {
    var name = elOfCard(a);
    if (!name) return;
    var on = function () { light(name, null); };
    a.addEventListener('mouseenter', on);
    a.addEventListener('focus', on);
    a.addEventListener('mouseleave', function () { light(null); });
    a.addEventListener('blur', function () { light(null); });
  });

  /* arrow keys move between tool cards */
  var cards = [].slice.call(document.querySelectorAll('.tool'));
  document.addEventListener('keydown', function (e) {
    var i = cards.indexOf(document.activeElement);
    if (i < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    var cols = getComputedStyle(cards[i].parentNode).gridTemplateColumns.split(' ').length;
    var next = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols }[e.key];
    if (next == null) return;
    // stay within a row's group when moving down past a short row
    next = Math.max(0, Math.min(cards.length - 1, next));
    cards[next].focus();
    e.preventDefault();
  });

  var keys = document.querySelector('.keys-btn');
  if (keys) keys.addEventListener('click', function () {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '?', bubbles: true }));
  });
})();
