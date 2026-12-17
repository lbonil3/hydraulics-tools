/* Hydraulics Tools: shared shell for every page.
   Load it in <head> (not deferred) so the saved theme applies before paint.
   - Theme: auto / light / dark, shared by every tool (localStorage ht-theme).
   - Tool bar: theme switch and a tool switcher added to the page header.
   - Tool switcher: Ctrl+K or Cmd+K on tool pages, type to filter, Enter to open.
   - Shortcuts: ? lists them; G then H goes home; T switches theme.
   - Offline: registers the app service worker and shows when you are offline.
   Pages that run their own theme (html[data-own-theme]) keep it. */
(function () {
  'use strict';
  var doc = document, html = doc.documentElement;
  var KEY = 'ht-theme';
  var script = doc.currentScript;
  var ROOT = script ? script.src.replace(/ui\/shell\.js(\?.*)?$/, '') : '../';

  var TOOLS = [
    { group: 'Design', name: 'Drainage Design Guide', href: 'guide/', desc: 'TxDOT drainage design, step by step', keys: 'guide manual hdm checklist hec-ras swmm openroads ord hy-8 fema clomr report plan sheets permits' },
    { group: 'Design', name: 'Essence of Hydraulics', href: 'essence/', desc: 'Narrated chalkboard lessons for every topic', keys: 'essence university course lesson video tutorial learn narrated hydrology hydraulics culvert bridge scour floodway' },
    { group: 'Design', name: 'Tc Studio', href: 'rational/', desc: 'Rational peak flow and time of concentration', keys: 'tc rational peak flow hydrology idf' },
    { group: 'Design', name: 'Drainage Studio', href: 'drainage/', desc: 'Gutter spread, inlets and spacing', keys: 'inlet gutter spread hec-22 curb grate sag' },
    { group: 'Design', name: 'Pipe Size', href: 'pipe/', desc: 'Storm drain pipe size from flow', keys: 'pipe size storm drain sewer network manning rcp diameter capacity full flow' },
    { group: 'Design', name: 'Ditch', href: 'ditch-table/', desc: 'Ditch stations and lining', keys: 'ditch channel hec-15 lining manning station' },
    { group: 'Design', name: 'XS Ditch', href: 'xs-ditch/', desc: 'ORD cross sections to ditch Excel', keys: 'ord openroads cross section corridor 3d excel median' },
    { group: 'Design', name: 'Culvert Studio', href: 'culvert/', desc: 'Barrel and headwater', keys: 'culvert hds-5 headwater barrel box pipe' },
    { group: 'Design', name: 'Culvert Claude', href: 'culvert-claude/', desc: 'HY-8-style crossing analysis, explained', keys: 'culvert hy-8 crossing overtopping headwater explain' },
    { group: 'Estimating', name: 'Bid Cost', href: 'bid-cost/', desc: 'Houston unit prices', keys: 'bid cost unit price houston item' },
    { group: 'Estimating', name: 'Bid Estimator', href: 'bid-estimator/', desc: 'Unit price from quantity, with reasons', keys: 'estimate unit price quantity regression' },
    { group: 'Estimating', name: 'Project Tracker', href: 'pm/', desc: 'Private PSE tracker', keys: 'pm project tracker pse sheets status' },
    { group: 'Pursuits & compliance', name: 'SWP3 Builder', href: 'swp3-builder/', desc: 'Summary sheet and erosion control guide', keys: 'swp3 stormwater erosion sediment summary' },
    { group: 'Pursuits & compliance', name: 'TxDOT Precertification', href: 'precert/', desc: 'Work categories, write-ups, CCIS checklist', keys: 'precert precertification ccis category' },
    { group: 'Pursuits & compliance', name: 'SWP3 Designer (Game)', href: 'swp3-game/', desc: 'Keep sediment on site', keys: 'game swp3 sediment isometric' },
    { group: 'Pursuits & compliance', name: 'Storm Designer (Game)', href: 'flow-game/', desc: 'Design storm drainage that works', keys: 'game storm drainage isometric' }
  ];
  window.HTTools = TOOLS;

  /* ---------- theme ---------- */
  var ownTheme = html.hasAttribute('data-own-theme');
  function saved() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function resolved(mode) {
    if (mode === 'light' || mode === 'dark') return mode;
    return window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  function applyTheme(mode) {
    if (ownTheme) return;
    if (mode === 'light' || mode === 'dark') html.setAttribute('data-theme', mode);
    else html.removeAttribute('data-theme');
    html.setAttribute('data-ht-scheme', resolved(mode));
    var metas = doc.querySelectorAll('meta[name="theme-color"]');
    var color = resolved(mode) === 'dark' ? '#060f16' : '#0f2a3d';
    for (var i = 0; i < metas.length; i++) { metas[i].removeAttribute('media'); metas[i].setAttribute('content', color); }
    var btn = doc.querySelector('.ht-theme');
    if (btn) {
      var label = { auto: 'Theme: match device', light: 'Theme: light', dark: 'Theme: dark' }[mode];
      btn.setAttribute('aria-label', label + '. Switch theme');
      btn.title = label + ' (T)';
      btn.setAttribute('data-mode', mode);
    }
    try { window.dispatchEvent(new CustomEvent('ht-theme', { detail: { mode: mode, scheme: resolved(mode) } })); } catch (e) {}
  }
  function cycleTheme() {
    var order = ['auto', 'light', 'dark'];
    var next = order[(order.indexOf(saved()) + 1) % 3];
    try { if (next === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, next); } catch (e) {}
    applyTheme(next);
    toast({ auto: 'Theme follows your device', light: 'Light theme', dark: 'Dark theme' }[next]);
  }
  applyTheme(saved());
  /* lets a tool's own menu set the shared theme ('auto', 'light' or 'dark') */
  window.HTSetTheme = function (mode) {
    if (ownTheme) return;
    try { if (mode === 'auto') localStorage.removeItem(KEY); else localStorage.setItem(KEY, mode); } catch (e) {}
    applyTheme(mode);
  };
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    var onChange = function () { if (saved() === 'auto') applyTheme('auto'); };
    if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
  }
  window.addEventListener('storage', function (e) { if (e.key === KEY) applyTheme(saved()); });

  /* ---------- helpers ---------- */
  var ICON = {
    theme: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    tools: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
  };
  function el(tag, cls, htmlText) { var e = doc.createElement(tag); if (cls) e.className = cls; if (htmlText != null) e.innerHTML = htmlText; return e; }
  var isHome = !!doc.querySelector('meta[name="ht-home"]');
  var here = location.pathname.replace(/index\.html$/, '');

  var toastEl = null, toastTimer = 0;
  function toast(msg) {
    if (!doc.body) return;
    if (!toastEl) { toastEl = el('div', 'ht-toast'); toastEl.setAttribute('role', 'status'); doc.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 1800);
  }
  window.HTToast = toast;

  /* ---------- tool switcher ---------- */
  var pal = null, palInput, palList, palItems = [], palSel = 0, lastFocus = null;
  function score(t, q) {
    if (!q) return 1;
    var hay = (t.name + ' ' + t.desc + ' ' + t.keys + ' ' + t.group).toLowerCase();
    var words = q.toLowerCase().split(/\s+/).filter(Boolean);
    var s = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var at = hay.indexOf(w);
      if (at < 0) return 0;
      s += t.name.toLowerCase().indexOf(w) === 0 ? 6 : (t.name.toLowerCase().indexOf(w) >= 0 ? 4 : 1);
    }
    return s;
  }
  function renderPal() {
    var q = palInput.value.trim();
    palItems = TOOLS.map(function (t) { return { t: t, s: score(t, q) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return q ? b.s - a.s : 0; })
      .map(function (x) { return x.t; });
    if (palSel >= palItems.length) palSel = 0;
    palList.innerHTML = '';
    if (!palItems.length) {
      palList.appendChild(el('li', 'ht-pal-empty', 'No tool matches that. Try a method, like <b>HEC-15</b> or <b>headwater</b>.'));
      return;
    }
    palItems.forEach(function (t, i) {
      var li = el('li');
      li.id = 'ht-pal-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', i === palSel ? 'true' : 'false');
      var current = here.slice(-t.href.length) === t.href;
      li.innerHTML = '<span class="ht-pal-name"></span><span class="ht-pal-desc"></span>' + (current ? '<span class="ht-pal-here">Open now</span>' : '');
      li.querySelector('.ht-pal-name').textContent = t.name;
      li.querySelector('.ht-pal-desc').textContent = t.desc;
      li.addEventListener('mousemove', function () { if (palSel !== i) { palSel = i; mark(); } });
      li.addEventListener('click', function () { go(t); });
      palList.appendChild(li);
    });
    mark();
  }
  function mark() {
    var lis = palList.querySelectorAll('li[role="option"]');
    for (var i = 0; i < lis.length; i++) lis[i].setAttribute('aria-selected', i === palSel ? 'true' : 'false');
    if (lis[palSel]) { palInput.setAttribute('aria-activedescendant', lis[palSel].id); lis[palSel].scrollIntoView({ block: 'nearest' }); }
  }
  function go(t) { location.href = ROOT + t.href; }
  function buildPal() {
    pal = el('div', 'ht-pal');
    pal.hidden = true;
    pal.innerHTML =
      '<div class="ht-pal-scrim" data-close></div>' +
      '<div class="ht-pal-box" role="dialog" aria-modal="true" aria-label="Open a tool">' +
      '<input class="ht-pal-input" type="text" role="combobox" aria-expanded="true" aria-controls="ht-pal-list" autocomplete="off" spellcheck="false" placeholder="Open a tool: name, method or standard">' +
      '<ul class="ht-pal-list" id="ht-pal-list" role="listbox"></ul>' +
      '<p class="ht-pal-foot"><kbd>↑</kbd><kbd>↓</kbd> choose <kbd>Enter</kbd> open <kbd>Esc</kbd> close <a href="' + ROOT + '">All tools</a></p>' +
      '</div>';
    doc.body.appendChild(pal);
    palInput = pal.querySelector('.ht-pal-input');
    palList = pal.querySelector('.ht-pal-list');
    palInput.addEventListener('input', function () { palSel = 0; renderPal(); });
    palInput.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { palSel = Math.min(palItems.length - 1, palSel + 1); mark(); e.preventDefault(); }
      else if (e.key === 'ArrowUp') { palSel = Math.max(0, palSel - 1); mark(); e.preventDefault(); }
      else if (e.key === 'Enter') { if (palItems[palSel]) go(palItems[palSel]); e.preventDefault(); }
      else if (e.key === 'Escape') { closePal(); e.preventDefault(); }
      else if (e.key === 'Tab') { e.preventDefault(); }
    });
    pal.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) closePal(); });
  }
  function openPal() {
    if (isHome) return;
    if (!pal) buildPal();
    lastFocus = doc.activeElement;
    palInput.value = '';
    palSel = 0;
    renderPal();
    pal.hidden = false;
    html.classList.add('ht-pal-open');
    palInput.focus();
  }
  function closePal() {
    if (!pal || pal.hidden) return;
    pal.hidden = true;
    html.classList.remove('ht-pal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- shortcuts sheet ---------- */
  var keysEl = null;
  function toggleKeys() {
    if (!keysEl) {
      keysEl = el('div', 'ht-pal ht-keys');
      keysEl.innerHTML =
        '<div class="ht-pal-scrim" data-close></div>' +
        '<div class="ht-pal-box" role="dialog" aria-modal="true" aria-labelledby="ht-keys-h" tabindex="-1">' +
        '<h2 id="ht-keys-h">Keyboard shortcuts</h2><dl>' +
        (isHome ? '' : '<dt><kbd>Ctrl</kbd> <kbd>K</kbd></dt><dd>Open another tool</dd>') +
        '<dt><kbd>G</kbd> then <kbd>H</kbd></dt><dd>Go to all tools</dd>' +
        '<dt><kbd>T</kbd></dt><dd>Switch theme: device, light, dark</dd>' +
        '<dt><kbd>?</kbd></dt><dd>Show this list</dd>' +
        '<dt><kbd>Esc</kbd></dt><dd>Close</dd></dl></div>';
      keysEl.hidden = true;
      doc.body.appendChild(keysEl);
      keysEl.addEventListener('click', function (e) { if (e.target.hasAttribute('data-close')) toggleKeys(); });
    }
    keysEl.hidden = !keysEl.hidden;
    if (!keysEl.hidden) keysEl.querySelector('.ht-pal-box').focus();
  }

  function typing(t) {
    if (!t) return false;
    var tag = t.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
  }
  var gPending = 0;
  doc.addEventListener('keydown', function (e) {
    if (html.hasAttribute('data-no-keys')) return;
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K') && !isHome) {
      e.preventDefault();
      if (pal && !pal.hidden) closePal(); else openPal();
      return;
    }
    if (e.key === 'Escape') {
      if (keysEl && !keysEl.hidden) { toggleKeys(); return; }
      closePal();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    if (e.key === '?') { toggleKeys(); e.preventDefault(); return; }
    if (e.key === 'g' || e.key === 'G') { gPending = Date.now(); return; }
    if ((e.key === 'h' || e.key === 'H') && Date.now() - gPending < 1200) { location.href = ROOT; return; }
    if ((e.key === 't' || e.key === 'T') && !ownTheme) { cycleTheme(); }
  });

  /* ---------- tool bar ---------- */
  function mountBar() {
    if (isHome) {
      var hb = doc.querySelector('[data-ht-theme-slot]');
      if (hb && !ownTheme) {
        var b0 = el('button', 'ht-btn ht-theme', ICON.theme);
        b0.type = 'button';
        b0.addEventListener('click', cycleTheme);
        hb.appendChild(b0);
      }
      applyTheme(saved());
      return;
    }
    var home = doc.querySelector('header .homebtn, header a.home, header a.hbtn[href="../"]');
    var header = home ? home.closest('header') : null;
    if (!header) return;
    if (html.hasAttribute('data-ht-bare')) return;
    header.classList.add(home.classList.contains('homebtn') ? 'ht-bar' : 'ht-bar-lite');
    if (home.classList.contains('homebtn')) home.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Tools</span>';
    var box = el('div', 'ht-actions');
    var tb = el('button', 'ht-btn ht-switch', ICON.tools + '<span>Open tool</span><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl') + ' K</kbd>');
    tb.type = 'button';
    tb.setAttribute('aria-label', 'Open another tool');
    tb.addEventListener('click', openPal);
    box.appendChild(tb);
    if (!ownTheme) {
      var th = el('button', 'ht-btn ht-theme', ICON.theme);
      th.type = 'button';
      th.addEventListener('click', cycleTheme);
      box.appendChild(th);
    }
    var off = el('span', 'ht-offline', 'Offline');
    off.title = 'You are offline. This tool keeps working from the saved copy.';
    box.appendChild(off);
    header.appendChild(box);
    applyTheme(saved());
  }

  function onlineState() { html.classList.toggle('ht-is-offline', navigator.onLine === false); }
  window.addEventListener('online', function () { onlineState(); toast('Back online'); });
  window.addEventListener('offline', function () { onlineState(); toast('Offline. Tools keep working from the saved copy.'); });

  function ready() {
    mountBar();
    onlineState();
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register(ROOT + 'sw.js', { scope: ROOT }).catch(function () {});
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', ready); else ready();
})();
