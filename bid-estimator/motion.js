/* Bid Estimator motion. A new card writes itself (CSS in chalk.css; this file only
   sets the left-to-right order of the bid dots). When a quantity or setting changes,
   the card is rebuilt, so here the old card is compared with the new one and the
   charts, the dot on the number line and the money figures glide to their new values.
   Optional: without this file the cards are simply replaced. */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc) return;
  var M = root.BidCostMotion || null;   // shared drawing morph from Bid Cost
  var E = root.BidEstimator || {};
  var calm = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var DUR = 480;

  function money(n) { return E.fmtMoney ? E.fmtMoney(n) : '$' + Number(n).toFixed(2); }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* What a card showed before it was rebuilt. */
  function snapshot(card) {
    var nums = {};
    Array.prototype.forEach.call(card.querySelectorAll('[data-tw]'), function (el) { nums[el.getAttribute('data-tw')] = Number(el.getAttribute('data-num')); });
    var line = card.querySelector('.bc-nline');
    return { nums: nums, p: line ? line.style.getPropertyValue('--p').trim() : null, charts: Array.prototype.slice.call(card.querySelectorAll('svg.chart')) };
  }

  function tween(el, from, to) {
    var t0 = null;
    (function tick(now) {
      if (!doc.contains(el)) return;
      if (t0 == null) t0 = now || 0;
      var raw = Math.min(1, ((now || 0) - t0) / DUR);
      el.textContent = money(raw === 1 ? to : from + (to - from) * ease(raw));
      if (raw < 1) root.requestAnimationFrame(tick);
    })(root.performance ? root.performance.now() : 0);
  }

  /* Bids appear in order of quantity, like plotting them one at a time. */
  function order(card) {
    Array.prototype.forEach.call(card.querySelectorAll('svg.chart'), function (svg) {
      var pts = svg.querySelectorAll('.pt');
      var w = (svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width) || 560;
      for (var i = 0; i < pts.length; i++) {
        var x = parseFloat(pts[i].getAttribute('cx') || pts[i].getAttribute('x')) || 0;
        pts[i].style.animationDelay = (0.25 + 0.75 * Math.max(0, Math.min(1, x / w))).toFixed(2) + 's';
      }
    });
  }

  function glide(card, old) {
    card.classList.add('be-still');
    Array.prototype.forEach.call(card.querySelectorAll('[data-tw]'), function (el) {
      var from = old.nums[el.getAttribute('data-tw')], to = Number(el.getAttribute('data-num'));
      if (isFinite(from) && isFinite(to) && from !== to) tween(el, from, to);
    });
    var line = card.querySelector('.bc-nline');
    if (line) {
      var p = line.style.getPropertyValue('--p').trim();
      var dot = line.querySelector('.bc-nline-dot'), label = line.querySelector('.bc-nline-typ');
      dot.style.animation = 'none'; label.style.animation = 'none';
      if (old.p && old.p !== p && dot.animate) {
        var opt = { duration: DUR, easing: 'cubic-bezier(.65,0,.35,1)' };
        dot.animate([{ left: old.p }, { left: p }], opt);
        label.animate([{ left: old.p, transform: 'translateX(-' + old.p + ')' }, { left: p, transform: 'translateX(-' + p + ')' }], opt);
      }
    }
    if (M && M.morph) {
      Array.prototype.forEach.call(card.querySelectorAll('svg.chart'), function (svg, i) { if (old.charts[i]) M.morph(old.charts[i], svg); });
    }
  }

  /** Replace the cards. Cards that were already on the page glide to their new numbers; new ones play their entrance. */
  function render(host, html) {
    var before = {};
    if (!calm.matches) Array.prototype.forEach.call(host.querySelectorAll('.card[data-id]'), function (c) { before[c.getAttribute('data-id')] = snapshot(c); });
    host.innerHTML = html;
    if (calm.matches) return;
    Array.prototype.forEach.call(host.querySelectorAll('.card[data-id]'), function (c) {
      var old = before[c.getAttribute('data-id')];
      if (old) glide(c, old); else order(c);
    });
  }

  root.BidEstimatorMotion = { render: render };
})(typeof window !== 'undefined' ? window : this);
