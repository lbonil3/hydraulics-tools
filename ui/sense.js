/* Hydraulics Tools: engineering sense checks for number fields.
   Reads what a field is from its label (or table column), and flags
   values that are probably a slip: a percent typed where ft/ft is asked,
   inches typed into a feet field, a Manning n off by ten, a negative
   width. It never blocks input and never changes a value: it shows a
   short note next to the field, with the reason and the usual range.

   assess(label, value) is pure and has node tests in ui/test.js. */
(function (root) {
  'use strict';

  function has(re, s) { return re.test(s); }

  /* Each rule: when(label) decides if the rule is about this field,
     check(v, label) returns null or { level: 'warn'|'error', msg }. */
  var RULES = [
    {
      id: 'negative',
      when: function (l) { return has(/\b(width|length|depth|diameter|span|rise|area|flow|discharge|\bq\b|height|distance|station spacing|cost|price|quantity|qty)\b/, l) && !has(/\b(offset|elev|elevation|invert|difference|change)\b/, l); },
      check: function (v) { return v < 0 ? { level: 'error', msg: 'This can\'t be negative.' } : null; }
    },
    {
      id: 'manning',
      when: function (l) { return has(/manning|roughness|(^|[^a-z])n( value|-value)?($|[^a-z])/, l) && !has(/\b(no\.?|number|count|barrels?)\b/, l); },
      check: function (v) {
        if (v <= 0) return { level: 'error', msg: 'Manning\'s n must be greater than 0.' };
        if (v >= 0.25 && v <= 25) return { level: 'warn', msg: 'n = ' + v + ' is far above any lining. Concrete is about 0.013, grass 0.03 to 0.05 (HEC-15). Was a decimal point dropped?' };
        if (v > 25) return { level: 'error', msg: 'n = ' + v + ' is not a Manning\'s n. Typical values run 0.011 to 0.10.' };
        if (v < 0.009) return { level: 'warn', msg: 'n = ' + v + ' is smoother than glass-lined pipe. Concrete is about 0.012 to 0.015.' };
        return null;
      }
    },
    {
      id: 'runoff-c',
      when: function (l) { return has(/runoff coef|(^|[^a-z])c( value|-value)?($|[^a-z])|rational c/, l) && !has(/\b(cost|class|culvert|conc)\b/, l); },
      check: function (v) {
        if (v < 0 || v > 1) return { level: 'error', msg: 'A runoff coefficient is between 0 and 1. Pavement is about 0.9, grass 0.2 to 0.35.' };
        return null;
      }
    },
    {
      id: 'side-slope',
      when: function (l) { return has(/side ?slope|\bz ?[12]?\b|h:v|fore ?slope|back ?slope/, l) && !has(/ft\/ft|%|percent|grade|longitudinal/, l); },
      check: function (v) {
        if (v < 0) return { level: 'error', msg: 'Side slope is horizontal over vertical (z:1), so it can\'t be negative.' };
        if (v > 0 && v < 1) return { level: 'warn', msg: 'z = ' + v + ' is steeper than 1:1. Side slopes here are H:V, so 4:1 is entered as 4.' };
        if (v > 30) return { level: 'warn', msg: 'z = ' + v + ' is flatter than 30:1, which is nearly a level bottom. Check the units.' };
        return null;
      }
    },
    {
      id: 'ftft-slope',
      when: function (l) { return has(/ft\/ft|m\/m|longitudinal slope|channel slope|bed slope|\bslope \(s|\bs0\b|\bso\b/, l) && !has(/%|percent/, l); },
      check: function (v) {
        if (v < 0) return { level: 'warn', msg: 'A negative slope runs uphill. Check the flow direction.' };
        if (v >= 0.5 && v <= 100) return { level: 'warn', msg: v + ' ft/ft is a ' + Math.round(v * 100) + '% grade. If you meant ' + v + '%, enter ' + +(v / 100).toFixed(5) + '.' };
        return null;
      }
    },
    {
      id: 'percent',
      when: function (l) { return has(/%|percent/, l) && !has(/ft\/ft/, l); },
      check: function (v, l) {
        if (v < 0 && !has(/slope|grade|change/, l)) return { level: 'error', msg: 'A share can\'t be negative.' };
        if (v > 100 && !has(/slope|grade|markup|growth|escalat/, l)) return { level: 'error', msg: 'A share can\'t be more than 100%.' };
        if (v > 0 && v < 0.1 && has(/slope|grade/, l)) return { level: 'warn', msg: v + '% is nearly flat. If you meant ' + v + ' ft/ft, enter ' + +(v * 100).toFixed(3) + '%.' };
        return null;
      }
    },
    {
      id: 'tc-min',
      when: function (l) { return has(/\btc\b|time of concentration/, l) && has(/min/, l); },
      check: function (v) {
        if (v > 0 && v < 10) return { level: 'warn', msg: 'TxDOT HDM Ch. 4 uses a 10-minute minimum Tc for the Rational Method.' };
        return null;
      }
    },
    {
      id: 'rational-area',
      when: function (l) { return has(/area/, l) && has(/\bac\b|acre/, l); },
      check: function (v) {
        if (v > 200) return { level: 'warn', msg: v + ' acres is past the 200-acre limit TxDOT HDM Ch. 4 sets for the Rational Method. Consider a hydrograph method.' };
        return null;
      }
    },
    {
      id: 'feet-vs-inches',
      when: function (l) { return has(/diam|span|rise|pipe size|barrel size/, l) && has(/\(ft\)|\bft\b|feet/, l) && !has(/\bin\b|inch/, l); },
      check: function (v) {
        if (v >= 12 && v <= 144) return { level: 'warn', msg: v + ' ft is very large for a barrel. If you meant ' + v + ' inches, that is ' + +(v / 12).toFixed(3) + ' ft.' };
        return null;
      }
    },
    {
      id: 'inches-vs-feet',
      when: function (l) { return has(/diam|span|rise|pipe size/, l) && has(/\(in\)|\binch|\bin\.?\)/, l); },
      check: function (v) {
        if (v > 0 && v < 10) return { level: 'warn', msg: v + ' in is smaller than any storm pipe. If you meant ' + v + ' ft, that is ' + Math.round(v * 12) + ' in.' };
        return null;
      }
    },
    {
      id: 'return-period',
      when: function (l) { return has(/return period|frequency|design storm|\byr\b|year storm|aep/, l) && !has(/%/, l); },
      check: function (v) {
        var std = [1, 2, 5, 10, 25, 50, 100, 200, 500];
        if (v > 0 && std.indexOf(v) < 0 && v < 1000) return { level: 'warn', msg: 'Design storms are usually 2, 5, 10, 25, 50 or 100 year. ' + v + ' is not one of those.' };
        return null;
      }
    }
  ];

  function normalize(label) {
    return String(label || '').toLowerCase().replace(/\s+/g, ' ').trim();
  }

  function parse(raw) {
    if (typeof raw === 'number') return raw;
    var s = String(raw == null ? '' : raw).replace(/,/g, '').trim();
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return NaN;
    return parseFloat(s);
  }

  /* Returns the most serious finding, or null. */
  function assess(label, raw) {
    var l = normalize(label);
    var v = parse(raw);
    if (!l || !isFinite(v)) return null;
    var best = null;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i];
      if (!r.when(l)) continue;
      var f = r.check(v, l);
      if (!f) continue;
      f.rule = r.id;
      if (!best || (f.level === 'error' && best.level !== 'error')) best = f;
    }
    return best;
  }

  var api = { assess: assess, rules: RULES.map(function (r) { return r.id; }) };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  root.HTSense = api;

  /* ---------- browser: attach to number fields ---------- */
  var doc = root.document;
  if (!doc) return;

  function textOf(el) { return el ? (el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }

  function labelFor(input) {
    var parts = [];
    if (input.getAttribute('aria-label')) parts.push(input.getAttribute('aria-label'));
    if (input.id) {
      var lab = doc.querySelector('label[for="' + (root.CSS && CSS.escape ? CSS.escape(input.id) : input.id) + '"]');
      if (lab) parts.push(textOf(lab));
    }
    var wrap = input.closest('label');
    if (wrap) parts.push(textOf(wrap));
    var cell = input.closest('td');
    if (cell) {
      var table = cell.closest('table');
      var idx = cell.cellIndex;
      var head = table && table.tHead && table.tHead.rows.length ? table.tHead.rows[table.tHead.rows.length - 1] : null;
      if (head && head.cells[idx]) parts.push(textOf(head.cells[idx]) + ' ' + (head.cells[idx].title || ''));
    }
    if (!parts.length && input.title) parts.push(input.title);
    if (!parts.length && input.placeholder) parts.push(input.placeholder);
    if (!parts.length) {
      var prev = input.previousElementSibling;
      if (prev && /^(LABEL|SPAN|B|STRONG)$/.test(prev.tagName)) parts.push(textOf(prev));
    }
    return parts.join(' ').slice(0, 240);
  }

  function eligible(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    if (el.closest('[data-sense="off"]')) return false;
    var t = (el.type || 'text').toLowerCase();
    if (t === 'number') return true;
    if (t !== 'text' && t !== 'search' && t !== '') return false;
    var im = (el.getAttribute('inputmode') || '').toLowerCase();
    return im === 'decimal' || im === 'numeric' || !!el.closest('td');
  }

  var SLIPS = { 'ftft-slope': 1, percent: 1, 'feet-vs-inches': 1, 'inches-vs-feet': 1, manning: 1, 'runoff-c': 1 };
  var bubble = null;
  function ensureBubble() {
    if (bubble) return bubble;
    bubble = doc.createElement('div');
    bubble.className = 'ht-sense';
    bubble.setAttribute('role', 'status');
    bubble.setAttribute('aria-live', 'polite');
    bubble.hidden = true;
    doc.body.appendChild(bubble);
    return bubble;
  }

  function place(el) {
    var b = ensureBubble();
    var r = el.getBoundingClientRect();
    var w = Math.min(320, root.innerWidth - 16);
    b.style.maxWidth = w + 'px';
    var left = Math.max(8, Math.min(r.left, root.innerWidth - w - 8));
    b.style.left = (left + root.scrollX) + 'px';
    b.style.top = (r.bottom + root.scrollY + 6) + 'px';
  }

  function run(el, show) {
    if (!eligible(el)) return;
    var f = assess(labelFor(el), el.value);
    /* fields that already show their own range warning only get the unit-slip notes, which say what to type instead */
    if (f && el.closest('.f[data-k]') && !SLIPS[f.rule]) f = null;
    if (!f) {
      el.removeAttribute('data-sense');
      el.removeAttribute('aria-description');
      if (bubble && bubble._for === el) bubble.hidden = true;
      return;
    }
    el.setAttribute('data-sense', f.level);
    el.setAttribute('aria-description', f.msg);
    if (show) {
      var b = ensureBubble();
      b.textContent = f.msg;
      b.className = 'ht-sense ht-sense-' + f.level;
      b._for = el;
      b.hidden = false;
      place(el);
    }
  }

  doc.addEventListener('input', function (e) { run(e.target, true); }, true);
  doc.addEventListener('focusin', function (e) { run(e.target, true); }, true);
  doc.addEventListener('focusout', function (e) {
    if (bubble && bubble._for === e.target) bubble.hidden = true;
  }, true);
  root.addEventListener('scroll', function () {
    if (bubble && !bubble.hidden && bubble._for) place(bubble._for);
  }, { passive: true, capture: true });
})(typeof window !== 'undefined' ? window : this);
