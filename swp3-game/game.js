/* SW3P Designer - the game: screens, input, the plan board and the storm.
 * Rules and scoring: sim.js. Campaign data: campaign.js. Geometry: plan.js. Chalk drawing: draw.js.
 */
(function () {
  'use strict';
  var S = window.SWP3, P = window.SWP3Plan, D = window.SWP3Draw, C = window.SWP3Campaign, SOL = window.SWP3Solutions, Snd = window.SWP3Sound;
  var $ = function (id) { return document.getElementById(id); };
  var SB_KEY = 'swp3-game-sandbox-v1';
  var TYPE_NAME = { G: 'Grass, undisturbed', S: 'Bare soil', A: 'Truck access (bare soil)', R: 'Road', D: 'Ditch', C: 'Creek', I: 'Storm inlet', W: 'Work in the water' };
  var DRAG = { fence: 1, seed: 1, blanket: 1, dike: 1, curtain: 1, erase: 1 };
  var COVER = { seed: 1, blanket: 1 };
  var SB_TOOLS = [
    { id: 'raise', label: 'Raise 1 ft' }, { id: 'lower', label: 'Lower 1 ft' }, { id: 'p:S', label: 'Bare soil' }, { id: 'p:G', label: 'Grass' }, { id: 'p:D', label: 'Ditch' },
    { id: 'p:R', label: 'Road' }, { id: 'p:C', label: 'Creek' }, { id: 'p:I', label: 'Inlet' }, { id: 'p:A', label: 'Truck access' }
  ];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(v) { return '$' + Math.round(v).toLocaleString('en-US'); }
  function snd(n) { if (Snd) Snd.play(n); }

  // ---------- progress ----------
  var progress = C.normalize(null);
  try { progress = C.normalize(JSON.parse(localStorage.getItem(C.SAVE_KEY))); } catch (e) { /* private mode */ }
  function save() { try { localStorage.setItem(C.SAVE_KEY, JSON.stringify(progress)); } catch (e) { /* private mode */ } }

  // ---------- state ----------
  var G = { mode: 'home', L: null, n: 0, controls: [], history: [], tool: 'read', phase: 'plan', round: 0, sim: null, dir0: null, res: null,
    view: { s: 30, ox: 0, oy: 0 }, base: null, hover: -1, pin: -1, lens: { flow: true, area: true }, speed: 1, st: null, focus: null, hintK: 0, hintTiles: null,
    sol: null, flags: {}, missing: {}, kase: null, grade: null, readK: 1 };
  var view = $('view'), ctx = view.getContext('2d'), dpr = 1, vw = 0, vh = 0;
  var layer = { cv: document.createElement('canvas'), s: 0, ok: false, timer: 0 };

  // ---------- level setup ----------
  function shownControls() { return G.controls.map(function (c) { return { type: c.type, tile: c.tile, age: G.round - (c.round || 0), round: c.round || 0 }; }); }
  function resim() {
    G.dir0 = S.flowDirections(G.L).dir;
    G.sim = S.simulate(G.L, shownControls(), { intensity: G.readK });
    G.kids = P.children(G.sim.dir);
  }
  function setup(L, mode, n, controls) {
    G.mode = mode; G.L = L; G.n = n; G.controls = controls || []; G.history = []; G.phase = 'plan'; G.round = 0; G.res = null; G.st = null; G.focus = null;
    G.hover = -1; G.pin = -1; G.hintK = 0; G.hintTiles = null; G.sol = null; G.flags = {}; G.missing = {}; G.grade = null; G.speed = 1;
    G.readK = mode === 'case' ? L.actual.intensity : L.forecast.intensity;
    if (Snd) Snd.rain(0);
    resim(); layer.ok = false; G.reveal = performance.now();
    $('home').hidden = true; $('play').hidden = false; document.body.classList.toggle('is-case', mode === 'case');
    resize(); fitView();
    G.hintText = ''; buildToolbox(); selectTool(mode === 'site' ? C.SITES[n].tools[0] : 'read'); renderSide(true); crumb();
    $('stormHud').hidden = true; $('banner').hidden = true;
  }
  function loadSite(n) {
    setup(S.makeLevel(n), 'site', n, []);
    brief();
  }
  function loadCase(id) {
    var c = C.CASES.filter(function (q) { return q.id === id; })[0]; if (!c) return;
    var L = S.makeLevel(c.level); G.kase = c;
    var ctl = C.caseControls(c, L.W);
    G.truth = C.findings(S, L, ctl.map(function (q) { return { type: q.type, tile: q.tile, age: 0, round: 0 }; }));
    setup(L, 'case', c.level, ctl);
    open('<p class="eyebrow">Inspector case</p><h2>' + esc(c.title) + '</h2><p class="lead">' + esc(c.story) + '</p>' +
      '<div class="howto"><div><b>1</b><span>Hover the plan to read slope and drainage area.</span></div><div><b>2</b><span>Click every control you think will fail. Tick anything that is missing.</span></div><div><b>3</b><span>Run the ' + esc(L.actual.label) + ' and see if you were right.</span></div></div>' +
      '<p class="note">There ' + (G.truth.list.length === 1 ? 'is <b>1 problem</b>' : 'are <b>' + G.truth.list.length + ' problems</b>') + ' in this plan, drawn by ' + esc(c.by) + '.</p>' +
      '<div class="btns"><button type="button" class="primary" data-act="close">Start inspecting</button></div>');
  }
  function loadSandbox(fresh) {
    var d = null; if (!fresh) { try { d = JSON.parse(localStorage.getItem(SB_KEY)); } catch (e) { d = null; } }
    var L = S.makeSandbox(d);
    var ctl = (d && Array.isArray(d.controls) ? d.controls : []).filter(function (c) { return c && S.CONTROLS[c.type] && c.tile >= 0 && c.tile < L.W * L.H; }).map(function (c) { return { type: c.type, tile: c.tile | 0, round: 0 }; });
    setup(L, 'sandbox', 0, ctl);
  }
  function saveSandbox() { if (G.mode !== 'sandbox') return; try { localStorage.setItem(SB_KEY, JSON.stringify(S.sandboxData(G.L, G.controls))); } catch (e) { /* private mode */ } }
  function crumb() {
    $('crumb').textContent = G.mode === 'home' ? 'Keep the sediment on site' : G.mode === 'site' ? 'Site ' + G.n + ' · ' + G.L.name : G.mode === 'case' ? 'Inspector · ' + G.kase.title : 'Sandbox';
    $('tabSites').classList.toggle('on', G.mode === 'home');
  }

  // ---------- canvas + view ----------
  function resize() {
    var r = $('board').getBoundingClientRect(); if (!r.width) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); vw = r.width; vh = r.height;
    view.width = Math.round(vw * dpr); view.height = Math.round(vh * dpr);
    if (G.L) { var old = G.base; G.base = P.fit(G.L.W, G.L.H, vw, vh, vw < 700 ? 10 : 30); if (!old) G.view = G.base; else G.view = P.clampView(G.view, G.L.W, G.L.H, vw, vh); }
  }
  function fitView() { if (!G.L) return; G.base = P.fit(G.L.W, G.L.H, vw, vh, vw < 700 ? 10 : 30); G.view = { s: G.base.s, ox: G.base.ox, oy: G.base.oy }; layer.ok = false; scaleBar(); }
  function zoom(f, px, py) { G.view = P.clampView(P.zoomAt(G.view, f, px == null ? vw / 2 : px, py == null ? vh / 2 : py, G.base), G.L.W, G.L.H, vw, vh); clearTimeout(layer.timer); layer.timer = setTimeout(function () { layer.ok = false; }, 160); scaleBar(); }
  function scaleBar() { var el = $('scalebar'); if (el && G.L) { el.style.width = Math.round(G.view.s * 2) + 'px'; } }
  function ensureLayer() {
    if (layer.ok) return;
    D.terrain(layer.cv, G.L, { s: G.view.s, dpr: dpr, dir: G.dir0 }); layer.s = G.view.s; layer.ok = true;
  }
  function tx(i) { return G.view.ox + (i % G.L.W) * G.view.s; }
  function ty(i) { return G.view.oy + ((i / G.L.W) | 0) * G.view.s; }
  function centerOn(i) { var c = P.tileCentre(G.view, i, G.L.W); G.view = P.clampView({ s: G.view.s, ox: G.view.ox + vw / 2 - c.x, oy: G.view.oy + vh / 2 - c.y }, G.L.W, G.L.H, vw, vh); }

  // ---------- toolbox ----------
  function toolList() {
    if (G.mode === 'site') return C.SITES[G.n].tools.filter(function (t) { return t !== 'washout' || G.L.concrete; });
    if (G.mode === 'sandbox') return C.ORDER.slice();
    return [];
  }
  function buildToolbox() {
    var box = $('toolbox'), h = '';
    function btn(id, label, price, key) { return '<button type="button" class="tool" data-tool="' + id + '" title="' + esc(label) + (key ? ' (' + key + ')' : '') + '">' + D.icon(id) + '<span><b>' + esc(label) + '</b>' + (price ? '<small>' + price + '</small>' : '') + '</span>' + (key ? '<kbd>' + key + '</kbd>' : '') + '</button>'; }
    if (G.mode === 'case') {
      var seen = {}; G.controls.forEach(function (c) { seen[c.type] = 1; });
      h = '<h4>On this plan</h4>' + C.ORDER.filter(function (t) { return seen[t]; }).map(function (t) { return '<button type="button" class="tool lg" data-guide="' + t + '" title="Open the field guide">' + D.icon(t) + '<span><b>' + S.CONTROLS[t].short + '</b><small>what is it?</small></span></button>'; }).join('');
    } else {
      h = '<h4>Look</h4>' + btn('read', 'Read the ground', '', 'Q');
      if (G.mode === 'sandbox') h += '<h4>Shape the site</h4>' + SB_TOOLS.map(function (t) { return btn(t.id, t.label, ''); }).join('');
      h += '<h4>Controls</h4>' + toolList().map(function (t, k) { return btn(t, S.CONTROLS[t].short, money(S.CONTROLS[t].cost), k < 9 ? String(k + 1) : ''); }).join('');
      h += '<h4>Fix</h4>' + btn('erase', 'Erase', '', 'E') + '<button type="button" class="tool" data-act="undo" title="Undo (Z)">' + D.icon('erase').replace('<svg', '<svg style="visibility:hidden"') + '<span><b>Undo</b></span><kbd>Z</kbd></button>';
    }
    box.innerHTML = h;
  }
  function selectTool(id) {
    G.tool = id;
    Array.prototype.forEach.call(document.querySelectorAll('#toolbox .tool[data-tool]'), function (b) { b.classList.toggle('on', b.dataset.tool === id); });
    view.style.cursor = id === 'read' ? 'grab' : 'crosshair';
    renderSide();
  }

  // ---------- reading the ground ----------
  function reading(i) {
    var L = G.L, t = L.types[i], after = G.phase !== 'plan' && G.res, K = after ? G.res.result.intensity : G.readK, ac = (after ? G.res.result : G.sim).acc[i] * S.TILE_AC, eff = ac * K, sl = S.slopeOf(L, G.dir0, i);
    var water = t === 'C' || t === 'W', kind = water ? 'Open water' : t === 'I' ? 'Storm inlet' : t === 'D' ? 'Ditch flow' : eff > S.RULES.fenceMaxAc ? 'Collected flow' : 'Sheet flow';
    return { i: i, type: t, ac: ac, eff: eff, slope: sl, kind: kind, water: water, steep: sl > S.RULES.steepSlope + 1e-9 };
  }
  function slopeText(sl) { return (sl * 100).toFixed(sl < 0.1 ? 1 : 0) + '%' + (sl > 0.02 ? ' <small>(' + (1 / sl).toFixed(sl > 0.2 ? 1 : 0) + ' to 1)</small>' : ''); }
  function readerHtml() {
    var i = G.hover >= 0 ? G.hover : G.pin, after = G.phase !== 'plan' && G.res, K = after ? G.res.result.intensity : G.readK, storm = G.mode === 'case' || after ? G.L.actual.label : G.L.forecast.label;
    if (i < 0 || !G.L) return '<div class="card reader"><h3>Reading the ground</h3><p class="dim">Move over the plan. The blue patch is everything that drains to that spot.</p>' + gauge(-1) + '</div>';
    var r = reading(i), lines = [], here = G.controls.filter(function (c) { return c.tile === i; });
    lines.push(['Ground', TYPE_NAME[r.type]]);
    if (!r.water) lines.push(['Slope', slopeText(r.slope) + (r.steep ? ' <span class="pill bad">steeper than 3:1</span>' : '')]);
    lines.push(['Drains here', '<b class="num">' + r.eff.toFixed(2) + ' ac</b>' + (K !== 1 ? ' <small>in a ' + esc(storm.replace(' storm', '')) + ' storm (' + r.ac.toFixed(2) + ' ac on the ground)</small>' : '')]);
    lines.push(['Flow', '<span class="pill ' + (r.kind === 'Sheet flow' ? 'ok' : r.kind === 'Collected flow' ? 'warn' : 'info') + '">' + r.kind + '</span>']);
    if (r.type === 'D') lines.push(['Dam spacing', 'up to <b class="num">' + Math.round(S.RULES.damHeightFt / Math.max(0.001, r.slope)) + ' ft</b> <small>(' + (S.RULES.damHeightFt / Math.max(0.001, r.slope) / 50).toFixed(1) + ' squares)</small>' + (r.slope > S.RULES.damBlowoutSlope ? ' <span class="pill bad">too steep for rock dams</span>' : '')]);
    if (r.water) { var w = S.waterAt(G.L, i); lines.push(['Water', '<b class="num">' + w.d + ' ft</b> deep, current <b class="num">' + w.v + ' ft/s</b>']); }
    if ((G.tool === 'basin' || G.L.requireBasin) && !r.water && r.eff >= S.RULES.basinMinAc) lines.push(['Basin here', '<b class="num">' + Math.round(r.eff * S.RULES.basinCfPerAc).toLocaleString('en-US') + ' cf</b> <small>= ' + Math.ceil(r.eff * S.RULES.basinCfPerAc / S.RULES.basinCapCf) + ' block' + (Math.ceil(r.eff * S.RULES.basinCfPerAc / S.RULES.basinCapCf) > 1 ? 's' : '') + '</small>']);
    if (here.length) lines.push(['Built here', here.map(function (c) { return S.CONTROLS[c.type].name; }).filter(function (v, k, a) { return a.indexOf(v) === k; }).join(', ')]);
    if (G.phase === 'report' && G.res) G.shown.forEach(function (c, k) { if (c.tile === i) { var e = G.res.result.evals[k]; lines.push([S.CONTROLS[c.type].short, '<span class="pill ' + (e.status === 'ok' ? 'ok' : 'bad') + '">' + (C.STATUS_WORD[e.status] || e.status) + '</span> ' + esc(e.reason)]); } });
    return '<div class="card reader"><h3>Reading the ground</h3><dl>' + lines.map(function (l) { return '<dt>' + l[0] + '</dt><dd>' + l[1] + '</dd>'; }).join('') + '</dl>' + gauge(r.water ? -1 : r.eff) + '</div>';
  }
  // The one instrument: drainage area against the limits printed on the TxDOT sheets.
  function gauge(v) {
    var max = 7, pos = v < 0 ? -1 : Math.min(100, v / max * 100), zone = v < 0 ? '' : v <= 2 ? 'ok' : v <= 5 ? 'warn' : 'bad';
    return '<div class="gauge ' + zone + '"><div class="track"><i class="z1"></i><i class="z2"></i><i class="z3"></i>' + (pos >= 0 ? '<b style="left:' + pos.toFixed(1) + '%"></b>' : '') + '</div><div class="ticks"><span style="left:0">0</span><span style="left:' + (2 / max * 100) + '%">2 ac<em>silt fence</em></span><span style="left:' + (5 / max * 100) + '%">5 ac<em>inlet · dike · pipe</em></span></div></div>';
  }

  // ---------- side panel ----------
  function spent() { return G.controls.reduce(function (a, c) { return a + S.CONTROLS[c.type].cost; }, 0); }
  function toolCard() {
    var t = G.tool, g = C.GUIDE[t];
    if (g) { var c = S.CONTROLS[t]; return '<div class="card toolcard"><h3>' + esc(c.name) + ' <small>' + money(c.cost) + ' per square (' + esc(c.qty) + ')</small></h3><div class="twocol">' + D.sketch(t) + '<ul class="facts">' + g.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div><p class="how">' + esc(g.rule) + '</p><button type="button" class="link" data-guide="' + t + '">TxDOT basis and game rules</button></div>'; }
    if (t === 'erase') return '<div class="card"><h3>Erase</h3><p class="how">Click or drag over controls to remove them. You get the full cost back while planning.</p></div>';
    var sb = SB_TOOLS.filter(function (q) { return q.id === t; })[0];
    if (sb) return '<div class="card"><h3>' + esc(sb.label) + '</h3><p class="how">' + (t === 'raise' || t === 'lower' ? 'Click a square to move it 1 ft. Contours and flow arrows redraw as you shape the ground. Dig a low point to collect flow for a basin.' : 'Click or drag to paint. Bare soil erodes; ditches carry concentrated flow; the creek and inlets are where sediment must not go.') + '</p></div>';
    return '';
  }
  function checksHtml() {
    var ch = C.planChecks(S, G.L, shownControls(), G.sim);
    return '<ul class="checks">' + ch.map(function (c) { return '<li class="' + (c.ok ? 'ok' : '') + '"><i></i>' + esc(c.label) + '</li>'; }).join('') + '</ul>';
  }
  function budgetHtml() {
    var sp = spent(), b = G.L.budget, pct = Math.min(100, sp / b * 100);
    return '<div class="budget' + (sp > b ? ' over' : '') + '"><div><span>Budget</span><b class="num">' + money(b - sp) + '</b><small>left of ' + money(b) + '</small></div><div class="bar"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>';
  }
  function renderSide(fresh) { // fresh = a new screen (cards slide in); otherwise a quiet update
    var el = $('side'); if (!G.L || G.mode === 'home') return;
    el.classList.toggle('fresh', !!fresh); if (fresh) el.scrollTop = 0;
    var h = '';
    if (G.sol) h = solHtml();
    else if (G.phase === 'report') h = G.mode === 'case' ? caseReportHtml() : reportHtml();
    else if (G.mode === 'case') {
      var nf = Object.keys(G.flags).length + Object.keys(G.missing).length;
      h = '<div class="card job"><p class="eyebrow">Inspector case · ' + esc(G.L.actual.label) + '</p><h2>' + esc(G.kase.title) + '</h2><p>' + esc(G.kase.story) + '</p>' +
        '<p class="find">Problems to find <b class="num">' + G.truth.list.length + '</b> · flagged <b class="num">' + nf + '</b></p>' +
        '<h4>Is anything missing?</h4><div class="missing">' + C.MISSING_LIST.map(function (m) { return '<label><input type="checkbox" data-miss="' + m + '"' + (G.missing[m] ? ' checked' : '') + '> ' + esc(C.MISSING['-' + (C.MISSING_LIST.indexOf(m) + 1)].label) + '</label>'; }).join('') + '</div>' +
        '<button type="button" class="primary big" data-act="rain">Run the storm</button><p class="dim">Click a control on the plan to flag it red. Click again to clear it.</p></div>' + readerHtml();
    } else {
      var L = G.L;
      h = '<div class="card job"><p class="eyebrow">' + (G.mode === 'sandbox' ? 'Sandbox' : 'Site ' + G.n + ' · ' + esc(C.SITES[G.n].idea)) + '</p><h2>' + esc(L.name) + '</h2><p>' + esc(L.goal) + '</p>' +
        (G.mode === 'sandbox' ? '<div class="seg" role="group" aria-label="Storm">' + S.STORMS.map(function (s) { return '<button type="button" data-storm="' + s.key + '" class="' + (L.stormKey === s.key ? 'on' : '') + '">' + s.key + '</button>'; }).join('') + '</div><label class="tog"><input type="checkbox" id="sbConcrete"' + (L.concrete ? ' checked' : '') + '> Concrete work on site</label>'
          : '<p class="forecast"><span class="pill info">Forecast: ' + esc(L.forecast.label) + '</span>' + (G.round ? ' <span class="pill">Storm ' + (G.round + 1) + '</span>' : '') + '</p>') +
        budgetHtml() + checksHtml() +
        '<button type="button" class="primary big" data-act="rain">Rain check</button>' +
        '<div class="row">' + (G.mode === 'site' ? '<button type="button" data-act="hint">Hint</button><button type="button" data-act="brief">Briefing</button>' : '<button type="button" data-act="sbnew">New flat site</button>') + '<button type="button" data-act="clear">Clear plan</button></div></div>' +
        (G.hintText ? '<div class="card hint"><h3>Hint</h3><p>' + esc(G.hintText) + '</p></div>' : '') + readerHtml() + toolCard();
    }
    el.innerHTML = h;
  }
  var readT = 0;
  function refreshReader() { // cheap partial update while the mouse moves
    if (readT) return; readT = requestAnimationFrame(function () { readT = 0; var r = document.querySelector('#side .reader'); if (r && G.L) r.outerHTML = readerHtml(); });
  }

  // ---------- placing ----------
  function blockReason(tool, i) {
    var t = G.L.types[i], same = G.controls.filter(function (c) { return c.tile === i && c.type === tool; }).length;
    if (tool === 'basin' ? same >= S.RULES.basinMaxStack : same) return tool === 'basin' ? 'At most ' + S.RULES.basinMaxStack + ' basin blocks on one square' : null;
    if (tool === 'fence' && G.dir0[i] < 0) return t === 'C' || t === 'W' ? 'Keep fence out of the water' : 'No water leaves this square to a neighbor, so there is nowhere for a fence';
    if ((tool === 'seed' || tool === 'exit' || tool === 'inlet' || tool === 'dike' || tool === 'blanket' || tool === 'psd') && (t === 'C' || t === 'W')) return 'Not in the water';
    if (spent() + S.CONTROLS[tool].cost > G.L.budget) return 'Over budget: ' + money(G.L.budget - spent()) + ' left';
    return null;
  }
  function snapshot() { return { controls: G.controls.slice(), types: G.mode === 'sandbox' ? G.L.types.slice() : null, heights: G.mode === 'sandbox' ? G.L.heights.slice() : null }; }
  function applyTool(i, first) {
    var tool = G.tool, L = G.L;
    if (tool === 'erase') { for (var k = G.controls.length - 1; k >= 0; k--) if (G.controls[k].tile === i) { G.controls.splice(k, 1); return true; } return false; }
    if (tool === 'raise' || tool === 'lower') { return S.editTile(L, i, tool) ? (terrainChanged(), true) : false; }
    if (tool.indexOf('p:') === 0) { return S.editTile(L, i, 'paint', tool.slice(2)) ? (terrainChanged(), true) : false; }
    if (!S.CONTROLS[tool]) return false;
    var why = blockReason(tool, i), dup = G.controls.some(function (c) { return c.tile === i && c.type === tool; });
    if (why) { if (first || /budget/.test(why)) { toast(why); if (/budget/.test(why)) snd('buzz'); } return false; }
    if (dup && tool !== 'basin') return false;
    G.controls.push({ type: tool, tile: i, round: G.round, born: performance.now() });
    snd({ dike: 'dirt', blanket: 'unroll', psd: 'clank', apron: 'rocks', curtain: 'splash', dam: 'rocks', seed: 'dirt' }[tool] || 'thunk');
    if (tool === 'basin') { var n = G.controls.filter(function (c) { return c.tile === i && c.type === 'basin'; }).length; if (n > 1) toast(n + ' basin blocks here hold ' + (n * S.RULES.basinCapCf).toLocaleString('en-US') + ' cf'); }
    return true;
  }
  function terrainChanged() { layer.ok = false; }
  function changed() { resim(); saveSandbox(); renderSide(); }
  function undo() {
    if (G.phase !== 'plan' || G.mode === 'case') return;
    var h = G.history.pop(); if (!h) { toast('Nothing to undo'); return; }
    G.controls = h.controls; if (h.types) { G.L.types = h.types; G.L.heights = h.heights; terrainChanged(); }
    changed();
  }

  // ---------- input ----------
  var ptr = {}, stroke = null, pan = null, pinch = null, spaceDown = false;
  function local(e) { var r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function tileFrom(e) { var p = local(e); return P.tileAt(G.view, p.x, p.y, G.L.W, G.L.H); }
  view.addEventListener('pointerdown', function (e) {
    if (!G.L) return; view.setPointerCapture(e.pointerId); ptr[e.pointerId] = local(e);
    var ids = Object.keys(ptr);
    if (ids.length === 2) { stroke = null; pan = null; var a = ptr[ids[0]], b = ptr[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return; }
    var i = tileFrom(e), p = local(e);
    if (e.button === 1 || e.button === 2 || spaceDown || G.tool === 'read' || G.phase !== 'plan' || G.sol || G.mode === 'case') { pan = { x: p.x, y: p.y, ox: G.view.ox, oy: G.view.oy, moved: false, tile: i }; view.style.cursor = 'grabbing'; return; }
    if (i < 0) return;
    stroke = { last: i, snap: snapshot(), any: false };
    if (applyTool(i, true)) { stroke.any = true; changed(); }
  });
  view.addEventListener('pointermove', function (e) {
    if (!G.L) return; var p = local(e);
    if (ptr[e.pointerId]) ptr[e.pointerId] = p;
    if (pinch) { var ids = Object.keys(ptr); if (ids.length === 2) { var a = ptr[ids[0]], b = ptr[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; G.view.ox += cx - pinch.cx; G.view.oy += cy - pinch.cy; zoom(d / Math.max(1, pinch.d), cx, cy); pinch = { d: d, cx: cx, cy: cy }; } return; }
    if (pan) { if (Math.hypot(p.x - pan.x, p.y - pan.y) > 4) pan.moved = true; if (pan.moved) G.view = P.clampView({ s: G.view.s, ox: pan.ox + p.x - pan.x, oy: pan.oy + p.y - pan.y }, G.L.W, G.L.H, vw, vh); return; }
    var i = P.tileAt(G.view, p.x, p.y, G.L.W, G.L.H);
    if (i !== G.hover) { G.hover = i; G.hx = p.x; G.hy = p.y; refreshReader(); tip(p); }
    if (stroke && i >= 0 && i !== stroke.last && DRAG[G.tool] || (stroke && i >= 0 && i !== stroke.last && (G.tool.indexOf('p:') === 0))) {
      var any = false; P.strokeTiles(stroke.last, i, G.L.W).slice(1).forEach(function (t) { if (applyTool(t, false)) any = true; });
      stroke.last = i; if (any) { stroke.any = true; changed(); }
    }
  });
  function endPtr(e) {
    delete ptr[e.pointerId]; if (Object.keys(ptr).length < 2) pinch = null;
    if (pan) { var was = pan; pan = null; view.style.cursor = G.tool === 'read' ? 'grab' : 'crosshair'; if (!was.moved && was.tile >= 0) clickTile(was.tile); }
    if (stroke) { if (stroke.any) { G.history.push(stroke.snap); if (G.history.length > 80) G.history.shift(); } stroke = null; }
  }
  view.addEventListener('pointerup', endPtr); view.addEventListener('pointercancel', endPtr);
  view.addEventListener('pointerleave', function () { G.hover = -1; $('tip').hidden = true; refreshReader(); });
  view.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  view.addEventListener('wheel', function (e) { e.preventDefault(); var p = local(e); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
  function clickTile(i) {
    if (G.mode === 'case' && G.phase === 'plan') {
      if (!G.controls.some(function (c) { return c.tile === i; })) { toast('Nothing is built on that square'); return; }
      if (G.flags[i]) delete G.flags[i]; else G.flags[i] = true; snd('click'); renderSide(); return;
    }
    G.pin = G.pin === i ? -1 : i; refreshReader();
  }
  function tip(p) {
    var el = $('tip');
    if (G.hover < 0 || G.phase === 'storm') { el.hidden = true; return; }
    var r = reading(G.hover);
    el.innerHTML = r.water ? 'open water' : '<b>' + r.eff.toFixed(2) + ' ac</b> · ' + (r.slope * 100).toFixed(1) + '% · ' + r.kind.toLowerCase();
    el.hidden = false; el.style.left = Math.min(vw - 190, p.x + 16) + 'px'; el.style.top = Math.max(6, p.y - 34) + 'px';
  }
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey && e.key !== 'z' || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'Escape') { if (!$('overlay').hidden) closeOverlay(); else if (G.sol) endSolution(); else if (G.L) selectTool('read'); return; }
    if (!G.L || G.mode === 'home' || !$('overlay').hidden) return;
    var k = e.key.toLowerCase();
    if (k === ' ') { spaceDown = true; e.preventDefault(); return; }
    if (k === 'z') { undo(); e.preventDefault(); }
    else if (k === 'q') selectTool('read');
    else if (k === 'e' && G.mode !== 'case') selectTool('erase');
    else if (k === 'f') toggleLens('flow');
    else if (k === 'd') toggleLens('area');
    else if (k === 'r') act('rain');
    else if (k === '0') fitView();
    else if (k === '+' || k === '=') zoom(1.25);
    else if (k === '-') zoom(0.8);
    else if (/^[1-9]$/.test(k) && G.phase === 'plan') { var t = toolList()[+k - 1]; if (t) selectTool(t); }
  });
  document.addEventListener('keyup', function (e) { if (e.key === ' ') spaceDown = false; });
  function toggleLens(k) { G.lens[k] = !G.lens[k]; $(k === 'flow' ? 'lensFlow' : 'lensArea').classList.toggle('on', G.lens[k]); }

  // ---------- the storm ----------
  function runStorm() {
    if (G.phase !== 'plan' || G.sol) return;
    G.shown = shownControls(); G.res = S.score(G.L, G.shown);
    if (G.mode === 'case') G.grade = C.gradeCase(G.truth.list, G.controls, { tiles: Object.keys(G.flags).map(Number), missing: Object.keys(G.missing) });
    startStorm();
    var L = G.L;
    if (G.mode === 'site' && L.actual.intensity !== L.forecast.intensity) banner('<b>' + esc(L.actual.label) + '</b><span>bigger than the ' + esc(L.forecast.label) + ' in the forecast</span>');
  }
  function startStorm() {
    var res = G.res.result, L = G.L, n = L.W * L.H, st, i;
    st = G.st = { t: 0, dur: 10, parts: [], deps: [], plumes: [], caught: 0, lost: 0, made: 0, rnd: S.rng(991 + G.round * 7), tileTrap: {}, fenceTrap: {}, bolts: [1.4, 4.6, 7.1], flash: 0, plumeAt: {}, cum: [], tot: 0, dike: {}, done: false };
    G.shown.forEach(function (c, k) { var e = res.evals[k]; if (!e) return; if (c.type === 'dike' && e.status === 'ok') st.dike[c.tile] = true; if (!(e.trap > 0) || c.type === 'curtain') return; var m = c.type === 'fence' ? st.fenceTrap : st.tileTrap; (m[c.tile] = m[c.tile] || []).push(e.trap); });
    for (i = 0; i < n; i++) { st.tot += res.gen[i]; st.cum.push(st.tot); }
    st.N = Math.round(Math.max(200, Math.min(720, st.tot * 3)));
    var mx = 0; st.turb = []; for (i = 0; i < n; i++) { st.turb[i] = res.passed[i] / Math.max(1, res.acc[i]); mx = Math.max(mx, st.turb[i]); }
    var base = G.res.baseline, bmx = 0; for (i = 0; i < n; i++) bmx = Math.max(bmx, base.passed[i] / Math.max(1, base.acc[i]));
    for (i = 0; i < n; i++) st.turb[i] = Math.min(1, st.turb[i] / Math.max(1e-6, bmx));
    G.phase = 'storm'; G.focus = null; G.hintTiles = null; $('tip').hidden = true;
    $('stormHud').hidden = false; $('stormName').textContent = L.actual.label; $('speedBtn').textContent = G.speed + '×';
    if (Snd) Snd.rain(L.actual.intensity);
    document.body.classList.add('storming'); renderSide();
  }
  function spawn(st) {
    var res = G.res.result, u = st.rnd() * st.tot, lo = 0, hi = st.cum.length - 1;
    while (lo < hi) { var m = (lo + hi) >> 1; if (st.cum[m] < u) lo = m + 1; else hi = m; }
    var p = { i: lo, j: -1, u: 0, ox: (st.rnd() - 0.5) * 0.56, oy: (st.rnd() - 0.5) * 0.56, chk: false };
    st.parts.push(p); arrive(st, p, res);
  }
  function wpos(p, W) { var x = (p.i % W) + 0.5 + p.ox, y = ((p.i / W) | 0) + 0.5 + p.oy; if (p.j >= 0) { x += ((p.j % W) - (p.i % W)) * p.u; y += (((p.j / W) | 0) - ((p.i / W) | 0)) * p.u; } return { x: x, y: y }; }
  function settle(st, p, pos) { p.dead = true; st.caught++; st.deps.push({ x: pos.x, y: pos.y }); if (st.deps.length > 1100) st.deps.shift(); }
  function arrive(st, p, res) {
    var W = G.L.W, i = p.i, tr = st.tileTrap[i], k, pos;
    p.j = -1; p.u = 0; pos = wpos(p, W);
    if (tr) for (k = 0; k < tr.length; k++) if (st.rnd() < tr[k]) return settle(st, p, { x: (i % W) + 0.5 + p.ox * 0.7, y: ((i / W) | 0) + 0.5 + p.oy * 0.7 });
    if (res.dir[i] < 0) {
      var reg = res.curtainRegion, sink = res.sink[i];
      if (st.dike[i]) { p.dead = true; return; }
      if (sink === 'pond') return settle(st, p, pos);
      if (reg && reg.inside[i] && reg.trap > 0 && st.rnd() < reg.trap) return settle(st, p, pos);
      p.dead = true; st.lost++; var pm = st.plumeAt[i]; if (pm) { pm.n++; pm.t = st.t; } else st.plumes.push(st.plumeAt[i] = { x: (i % W) + 0.5, y: ((i / W) | 0) + 0.5, t: st.t, kind: sink, n: 1 }); return;
    }
    p.j = res.dir[i]; p.chk = false;
  }
  function stepStorm(dt) {
    var st = G.st, res = G.res.result, W = G.L.W; st.t += dt * G.speed;
    var want = st.N * Math.min(1, st.t / (st.dur * 0.72));
    while (st.made < want) { spawn(st); st.made++; }
    for (var k = st.parts.length - 1; k >= 0; k--) {
      var p = st.parts[k];
      if (!p.dead && p.j >= 0) {
        p.u += dt * G.speed * (1.7 + 0.42 * Math.log(res.acc[p.i]) / Math.LN2);
        if (!p.chk && p.u >= 0.72) { p.chk = true; var ft = st.fenceTrap[p.i]; if (ft) for (var q = 0; q < ft.length && !p.dead; q++) if (st.rnd() < ft[q]) { p.u = 0.72 + st.rnd() * 0.1; settle(st, p, wpos(p, W)); } }
        if (!p.dead && p.u >= 1) { p.i = p.j; arrive(st, p, res); }
      }
      if (p.dead) st.parts.splice(k, 1);
    }
    while (st.bolts.length && st.t > st.bolts[0]) { st.bolts.shift(); st.flash = 1; snd('thunder'); }
    st.flash = Math.max(0, st.flash - dt * 3.2);
    $('stormBar').style.width = Math.min(100, st.t / st.dur * 100) + '%';
    $('stormCaught').textContent = st.caught; $('stormLost').textContent = st.lost;
    if (!st.done && (st.t > st.dur && !st.parts.length || st.t > st.dur + 5)) endStorm();
  }
  function endStorm() {
    if (G.phase !== 'storm') return;
    var st = G.st; st.done = true; G.phase = 'report'; $('stormHud').hidden = true; document.body.classList.remove('storming'); if (Snd) Snd.rain(0);
    var r = G.res, L = G.L;
    if (G.mode === 'site') {
      if (!G.replay) { if (r.stars > (progress.stars[G.n] || 0)) progress.stars[G.n] = r.stars; if (r.score > (progress.best[G.n] || 0)) progress.best[G.n] = r.score; save(); }
      setTimeout(function () { snd(r.stars >= 2 && !r.violations ? 'jingle' : 'buzz'); }, 200);
    } else if (G.mode === 'case') {
      if (!G.replay && G.grade.stars > (progress.cases[G.kase.id] || 0)) { progress.cases[G.kase.id] = G.grade.stars; save(); }
      setTimeout(function () { snd(G.grade.stars >= 2 ? 'jingle' : 'buzz'); }, 200);
    }
    if (!G.replay) G.round++;
    G.replay = false; G.hintText = ''; void L; renderSide(true);
  }
  function skipStorm() { if (G.phase !== 'storm') return; var n = 0; G.st.bolts = []; G.st.buzzed = true; G.speed = 1; while (G.phase === 'storm' && n++ < 3000) stepStorm(0.05); if (G.phase === 'storm') endStorm(); } // play the rest instantly so the plan shows where everything ended up
  function backToPlan() { G.phase = 'plan'; G.res = null; G.st = null; G.focus = null; resim(); renderSide(true); }
  function banner(html) { var b = $('banner'); b.innerHTML = html; b.hidden = false; clearTimeout(banner.t); banner.t = setTimeout(function () { b.hidden = true; }, 3200); }
  function toast(msg) { var el = $('toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 2000); }

  // ---------- reports ----------
  function starsHtml(n) { var h = '<div class="stars" aria-label="' + n + ' of 3 stars">'; for (var k = 1; k <= 3; k++) h += '<svg viewBox="0 0 24 24" class="' + (k <= n ? 'on' : '') + '" style="animation-delay:' + (k * 0.16) + 's"><path d="M12 2.6l2.9 6 6.5.9-4.700 4.600 1.100 6.500L12 17.500l-5.800 3.100 1.100-6.500L2.600 9.500l6.500-.9z"/></svg>'; return h + '</div>'; }
  function whereBar(res) {
    var o = res.out, parts = [['Held on site', o.trapped, 'ok'], ['Creek', o.creek, 'bad'], ['Storm inlet', o.inlet, 'bad2'], ['Off site', o.offsite, 'bad3'], ['Tracked on road', o.tracked, 'bad4'], ['Concrete washwater', o.washout, 'bad5']].filter(function (p) { return p[1] > 0.05; });
    var tot = parts.reduce(function (a, p) { return a + p[1]; }, 0) || 1;
    return '<div class="wbar">' + parts.map(function (p) { return '<i class="' + p[2] + '" style="flex:' + (p[1] / tot).toFixed(4) + '" title="' + p[0] + '"></i>'; }).join('') + '</div><ul class="wherekey">' + parts.map(function (p) { return '<li><i class="' + p[2] + '"></i>' + p[0] + ' <b class="num">' + Math.round(p[1] / tot * 100) + '%</b></li>'; }).join('') + '</ul>';
  }
  function findingHtml(f, k, extra) {
    var name = f.type ? S.CONTROLS[f.type].name : S.CONTROLS[f.missing] ? S.CONTROLS[f.missing].name : 'Missing';
    return '<li class="finding" data-focus="' + k + '">' + (f.type ? D.icon(f.type) : '<span class="bang">!</span>') + '<div><b>' + esc(name) + ' <span class="pill bad">' + esc(C.STATUS_WORD[f.status] || f.status) + '</span>' + (extra || '') + '</b><p>' + esc(f.reason) + '</p></div></li>';
  }
  function reportHtml() {
    var r = G.res, res = r.result, L = G.L, grouped = C.findings(S, L, G.shown).list;
    G.findings = grouped;
    var held = Object.keys(res.evals).filter(function (k) { return res.evals[k].status === 'ok'; }).length, kept = Math.round(r.reduction * 100), surprise = L.actual.intensity !== L.forecast.intensity;
    var verdict = r.stars === 3 ? 'Clean discharge. This plan would pass inspection.' : r.stars === 2 ? 'Close. Fix what failed for the third star.' : r.stars === 1 ? 'Too much sediment got away.' : 'The site washed out.';
    var h = '<div class="card report"><p class="eyebrow">Storm report · ' + esc(L.actual.label) + (surprise ? ' <span class="pill warn">forecast said ' + esc(L.forecast.label.replace(' storm', '')) + '</span>' : '') + '</p>' + starsHtml(r.stars) +
      '<p class="verdict">' + verdict + '</p>' +
      '<div class="kpis"><div><b class="num big">' + kept + '%</b><span>less sediment leaving than with no plan</span></div><div><b class="num">' + r.score + '</b><span>score out of 100</span></div><div><b class="num">' + money(res.cost) + '</b><span>of ' + money(L.budget) + '</span></div></div>' +
      '<h4>Where the sediment went</h4>' + whereBar(res) +
      '<h4>What went wrong</h4>' +
      (grouped.length ? '<ul class="findings">' + grouped.map(function (f, k) { return findingHtml(f, k, f.tiles.length > 1 ? ' <small>×' + f.tiles.length + '</small>' : ''); }).join('') + '</ul><p class="dim">Click a finding to see it on the plan.</p>' : '<p class="allok">Nothing. All ' + held + ' controls held.</p>') +
      (r.stars < 3 ? '<p class="dim">Three stars need a score of 85 or more with nothing failed.</p>' : '') +
      (L.tip ? '<p class="lesson"><b>Take-away.</b> ' + esc(L.tip) + '</p>' : '') +
      '<div class="btns col">' + (G.mode === 'site' && r.stars >= 1 && G.n < S.LEVEL_COUNT ? '<button type="button" class="primary" data-act="next">Next site</button>' : G.mode === 'site' && r.stars >= 1 ? '<button type="button" class="primary" data-act="home">All sites</button>' : '') +
      '<button type="button" class="' + (r.stars < 1 || G.mode !== 'site' ? 'primary' : '') + '" data-act="revise">Fix the plan and run another storm</button>' +
      '<div class="row"><button type="button" data-act="replay">Watch again</button>' + (G.mode === 'site' ? '<button type="button" data-act="restart">Start over</button>' + (r.stars < 3 ? '<button type="button" data-act="solution">Show a solution</button>' : '') : '') + '</div></div></div>' + readerHtml();
    return h;
  }
  function caseReportHtml() {
    var g = G.grade, list = G.truth.list; G.findings = list;
    var verdict = g.stars === 3 ? 'You caught everything, with no false alarms.' : g.found === g.total ? 'You found them all, but flagged things that were fine.' : 'The storm found what you missed.';
    return '<div class="card report"><p class="eyebrow">Inspection result · ' + esc(G.L.actual.label) + '</p>' + starsHtml(g.stars) + '<p class="verdict">' + verdict + '</p>' +
      '<div class="kpis"><div><b class="num big">' + g.found + ' of ' + g.total + '</b><span>problems found</span></div><div><b class="num">' + g.falseAlarms + '</b><span>false alarm' + (g.falseAlarms === 1 ? '' : 's') + '</span></div></div>' +
      '<h4>What was wrong with the plan</h4><ul class="findings">' + list.map(function (f, k) { return findingHtml(f, k, ' <span class="pill ' + (f.found ? 'ok">you caught it' : 'warn">missed') + '</span>'); }).join('') + '</ul>' +
      '<div class="btns col">' + (nextCase() ? '<button type="button" class="primary" data-act="nextcase">Next case</button>' : '<button type="button" class="primary" data-act="home">All sites</button>') +
      '<div class="row"><button type="button" data-act="retrycase">Try again</button><button type="button" data-act="replay">Watch again</button><button type="button" data-act="fixcase">Design this site yourself</button></div></div></div>' + readerHtml();
  }
  function nextCase() { var k = C.CASES.indexOf(G.kase); return C.CASES[k + 1] || null; }

  // ---------- worked solution ----------
  function startSolution() {
    var sol = SOL.SOL[G.n]; if (!sol) return;
    progress.sol[G.n] = true; save();
    if (G.phase !== 'plan') backToPlan();
    G.sol = { k: 0, steps: sol }; renderSide(true);
  }
  function solHtml() {
    var s = G.sol, st = s.steps[s.k], cnt = {};
    st.place.forEach(function (p) { cnt[p[0]] = (cnt[p[0]] || 0) + 1; });
    var what = Object.keys(cnt).map(function (t) { return cnt[t] + ' × ' + S.CONTROLS[t].name.toLowerCase(); }).join(', ') || 'Timing';
    var cost = SOL.controlsFor(G.n, G.L.W).reduce(function (a, c) { return a + S.CONTROLS[c.type].cost; }, 0);
    return '<div class="card sol"><p class="eyebrow">Worked solution · step ' + (s.k + 1) + ' of ' + s.steps.length + '</p><h2>' + esc(what) + '</h2><p class="lead">' + esc(st.why) + '</p><p class="dim">Basis: ' + esc(st.basis) + '</p>' +
      '<div class="dots">' + s.steps.map(function (q, k) { return '<i class="' + (k === s.k ? 'on' : k < s.k ? 'done' : '') + '"></i>'; }).join('') + '</div>' +
      '<div class="row"><button type="button" data-act="solprev"' + (s.k ? '' : ' disabled') + '>Back</button>' + (s.k < s.steps.length - 1 ? '<button type="button" class="primary" data-act="solnext">Next step</button>' : '<button type="button" class="primary" data-act="solbuild">Build this plan</button>') + '</div>' +
      '<p class="dim">The whole plan costs ' + money(cost) + ' of ' + money(G.L.budget) + '. It is one good answer, not the only one.</p><button type="button" class="link" data-act="solend">Back to my own plan</button></div>';
  }
  function endSolution() { G.sol = null; renderSide(true); }
  function buildSolution() {
    G.history.push(snapshot());
    G.controls = SOL.controlsFor(G.n, G.L.W).map(function (c, k) { return { type: c.type, tile: c.tile, round: c.type === 'curtain' ? 0 : G.round, born: performance.now() + k * 12 }; });
    G.sol = null; changed(); toast('Solution built. Run the rain check to see it work.');
  }

  // ---------- overlays ----------
  function open(html, wide) { $('panel').className = 'panel' + (wide ? ' wide' : ''); $('panel').innerHTML = html; $('overlay').hidden = false; $('panel').scrollTop = 0; var b = $('panel').querySelector('.primary'); if (b) b.focus({ preventScroll: true }); }
  function closeOverlay() { $('overlay').hidden = true; }
  function introCard(t) { var g = C.GUIDE[t], c = S.CONTROLS[t]; return '<div class="intro"><div class="skwrap">' + D.sketch(t) + '</div><div><h3>' + D.icon(t) + esc(c.name) + '</h3><p class="where">' + esc(g.where) + '</p><ul class="facts">' + g.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div></div>'; }
  function brief() {
    var L = G.L, m = C.SITES[G.n], first = G.n === 1 && !progress.tutDone;
    open('<p class="eyebrow">Site ' + G.n + ' of ' + S.LEVEL_COUNT + ' · ' + esc(m.idea) + '</p><h2>' + esc(L.name) + '</h2><p class="lead">' + esc(L.goal) + '</p>' +
      (first ? '<div class="howto"><div><b>1</b><span><em>Read the ground.</em> Move over the plan: arrows show where water runs, the blue patch shows how much land drains to a spot.</span></div><div><b>2</b><span><em>Draw your controls.</em> Pick one on the left, then click or drag on the plan.</span></div><div><b>3</b><span><em>Rain check.</em> Watch the storm test your plan, then fix what failed.</span></div></div>' : '') +
      '<div class="facts3"><div><span>Forecast</span><b>' + esc(L.forecast.label) + '</b></div><div><span>Budget</span><b>' + money(L.budget) + '</b></div><div><span>Disturbed</span><b>' + (L.types.filter(function (t) { return t === 'S' || t === 'A'; }).length * S.TILE_AC).toFixed(1) + ' ac</b></div></div>' +
      (m.intro.length ? '<h4>New in your toolbox</h4>' + m.intro.map(introCard).join('') : '') +
      (L.lesson ? '<p class="lesson"><b>What this site teaches.</b> ' + esc(L.lesson) + '</p>' : '') +
      '<div class="btns"><button type="button" class="primary" data-act="startplan">Start planning</button></div>', true);
  }
  function guide(focus) {
    var h = '<p class="eyebrow">Field guide</p><h2>Erosion and sediment controls</h2><p class="lead">Three ideas carry the whole game. <b>Sheet flow</b> is water spread thin over the ground, and cheap controls like silt fence can handle it. <b>Concentrated flow</b> in ditches and swales needs rock, pipe or a basin. And every control has a <b>drainage area limit</b>: read how many acres reach a spot before you build there.</p>';
    h += C.ORDER.map(function (t) { var g = C.GUIDE[t], c = S.CONTROLS[t];
      return '<section class="gentry" id="g-' + t + '"><div class="skwrap">' + D.sketch(t) + '</div><div><h3>' + D.icon(t) + esc(c.name) + ' <small>' + money(c.cost) + ' · ' + esc(c.qty) + '</small></h3><p class="where"><span class="pill info">' + esc(g.flow) + '</span> ' + esc(g.where) + '</p><ul class="facts">' + g.facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
        '<details' + (focus === t ? ' open' : '') + '><summary>TxDOT basis, game rules and cost</summary><p>' + esc(g.rule) + '</p><p><b>Basis.</b> ' + esc(g.basis) + '</p><p><b>In the game.</b> ' + esc(g.game) + '</p><p><b>Cost.</b> ' + esc(c.unitNote) + (/^game/.test(c.unitNote) ? '' : ' (TxDOT bid tabs, statewide low-bid average)') + '.</p></details></div></section>'; }).join('');
    h += '<p class="dim">Game rules are simplified for play. Follow TxDOT and TCEQ requirements for real plans. Every number and its source is listed in <a href="rules-sources.md">rules-sources.md</a>.</p><div class="btns"><button type="button" class="primary" data-act="close">Close</button></div>';
    open(h, true);
    if (focus) { var el = $('g-' + focus); if (el) el.scrollIntoView({ block: 'start' }); }
  }

  // ---------- home ----------
  function showHome() {
    G.mode = 'home'; G.L = null; if (Snd) Snd.rain(0); document.body.classList.remove('storming', 'is-case');
    $('play').hidden = true; $('home').hidden = false; crumb();
    var tot = C.totals(progress, S.LEVEL_COUNT), rk = C.rank(tot.all), nx = C.nextSite(progress, S.LEVEL_COUNT), h = '';
    function stars(n) { var s = ''; for (var k = 1; k <= 3; k++) s += '<i class="' + (k <= n ? 'on' : '') + '">★</i>'; return '<span class="ministars">' + s + '</span>'; }
    h += '<div class="hero"><div><p class="eyebrow">A game about TxDOT storm water pollution prevention</p><h2>Keep the sediment on site.</h2><p class="lead">You are the engineer. Read how water crosses a construction site, draw the controls on the plan, then let the storm judge your work.</p>' +
      '<div class="btns"><button type="button" class="primary big" data-site="' + (nx || 1) + '">' + (tot.site ? (nx ? 'Continue: site ' + nx : 'Replay site 1') : 'Start with site 1') + '</button><button type="button" data-act="guide">Field guide</button></div></div>' +
      '<div class="rank"><span>Your rank</span><b>' + esc(rk.name) + '</b><div class="bar"><i style="width:' + (tot.all / tot.max * 100).toFixed(1) + '%"></i></div><small><b class="num">' + tot.all + '</b> of ' + tot.max + ' stars' + (rk.next ? ' · ' + esc(rk.next.name) + ' at ' + rk.next.at : '') + '</small></div></div>';
    h += '<h3 class="sec">Design <small>nine sites, each one new idea</small></h3><div class="grid">';
    for (var n = 1; n <= S.LEVEL_COUNT; n++) { var L = S.makeLevel(n), m = C.SITES[n];
      h += '<button type="button" class="site' + (n === nx ? ' next' : '') + '" data-site="' + n + '"><canvas data-thumb="' + n + '" width="10" height="10"></canvas><span class="meta"><small>Site ' + n + ' · ' + esc(m.idea) + (progress.sol[n] ? ' · solution seen' : '') + '</small><b>' + esc(L.name) + '</b><em>' + esc(m.teaches) + '</em>' + stars(progress.stars[n] || 0) + (progress.best[n] ? '<small class="best">best ' + progress.best[n] + '</small>' : '') + '</span>' + (n === nx ? '<span class="tag">next up</span>' : '') + '</button>'; }
    h += '</div><h3 class="sec">Inspect <small>somebody else drew the plan. Find the problems before the storm does.</small></h3><div class="grid cases">';
    C.CASES.forEach(function (c, k) { var L = S.makeLevel(c.level);
      h += '<button type="button" class="site" data-case="' + c.id + '"><canvas data-thumb="' + c.level + '" data-case-thumb="' + c.id + '" width="10" height="10"></canvas><span class="meta"><small>Case ' + (k + 1) + ' · ' + esc(L.actual.label) + '</small><b>' + esc(c.title) + '</b><em>Plan by ' + esc(c.by) + '</em>' + stars(progress.cases[c.id] || 0) + '</span></button>'; });
    h += '</div><h3 class="sec">Experiment</h3><div class="grid two"><button type="button" class="site wide" data-act="sandbox"><span class="meta"><b>Sandbox</b><em>Shape your own site, pick a storm from 2-year to 25-year, and try every control.</em></span></button>' +
      '<button type="button" class="site wide" data-act="guide"><span class="meta"><b>Field guide</b><em>All twelve controls: how each is built, where it goes, and the TxDOT sheet behind it.</em></span></button></div>' +
      '<p class="foot">Game rules are simplified for play. Follow TxDOT and TCEQ requirements for real plans. Sources: <a href="rules-sources.md">rules-sources.md</a>. <button type="button" class="link" data-act="reset">Reset my progress</button></p>';
    $('home').innerHTML = h;
    requestAnimationFrame(thumbs);
  }
  function thumbs() {
    Array.prototype.forEach.call(document.querySelectorAll('canvas[data-thumb]'), function (cv) {
      var n = +cv.dataset.thumb, L = S.makeLevel(n), s = 148 / L.W, d = Math.min(2, window.devicePixelRatio || 1), dir = S.flowDirections(L).dir;
      D.terrain(cv, L, { s: s, dpr: d, dir: dir, labels: false });
      var cid = cv.dataset.caseThumb, ctl = cid ? C.caseControls(C.CASES.filter(function (q) { return q.id === cid; })[0], L.W) : (progress.stars[n] ? SOL.controlsFor(n, L.W) : []);
      if (cid) { var c2 = cv.getContext('2d'); c2.setTransform(d, 0, 0, d, 0, 0); drawControls(c2, L, ctl, dir, { s: s, ox: 0, oy: 0 }, D.palette(), 1e9, null, true); }
    });
  }

  // ---------- drawing ----------
  function ctlOpts(L, c, dir, v, pal, now) {
    var W = L.W, o = { pal: pal, edge: P.edgeOf(c.tile, dir[c.tile], W), p: c.born ? Math.max(0.05, Math.min(1, (now - c.born) / 320)) : 1, age: c.age };
    if (c.type === 'psd') { var pp = S.psdPath(L, dir, c.tile); if (pp) { var pts = [c.tile].concat(pp.path.filter(function (q) { return q !== c.tile; })); if (pp.outlet >= 0) pts.push(pp.outlet); o.pipe = pts.map(function (q) { return [v.ox + ((q % W) + 0.5) * v.s, v.oy + (((q / W) | 0) + 0.5) * v.s]; }); } }
    return o;
  }
  function drawControls(c2, L, list, dir, v, pal, now, colorOf, small) {
    var W = L.W, H = L.H, basin = {}, cur = {}, pass, k;
    list.forEach(function (c) { if (c.type === 'basin') basin[c.tile] = (basin[c.tile] || 0) + 1; if (c.type === 'curtain') cur[c.tile] = true; });
    for (pass = 0; pass < 2; pass++) for (k = 0; k < list.length; k++) {
      var c = list[k]; if ((COVER[c.type] ? 0 : 1) !== pass) continue;
      if (c.type === 'basin') { if (basin[c.tile] < 0) continue; }
      var o = ctlOpts(L, c, dir, v, pal, now), x = v.ox + (c.tile % W) * v.s, y = v.oy + ((c.tile / W) | 0) * v.s;
      if (x < -v.s * 8 || y < -v.s * 8 || x > vw + v.s * 8 && !small || y > vh + v.s * 8 && !small) continue;
      if (c.type === 'basin') { o.count = basin[c.tile]; basin[c.tile] = -1; }
      if (c.type === 'curtain') { o.links = [0, 1, 2, 3].map(function (d) { var xx = (c.tile % W) + P.DX[d], yy = ((c.tile / W) | 0) + P.DY[d]; if (xx < 0 || yy < 0 || xx >= W || yy >= H) return 0; var j = yy * W + xx, t = L.types[j]; return cur[j] || (t !== 'C' && t !== 'W') ? 1 : 0; }); }
      if (colorOf) o.color = colorOf(c, k);
      D.control(c2, c.type, x, y, v.s, o);
    }
  }
  var last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (!G.L || G.mode === 'home' || $('play').hidden) return;
    if (G.phase === 'storm') stepStorm(dt);
    var L = G.L, W = L.W, H = L.H, v = G.view, s = v.s, pal = D.palette(), i, k;
    ensureLayer();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, vw, vh);
    var rv = Math.min(1, (now - (G.reveal || 0)) / 750), wiped = rv < 1;
    if (wiped) { ctx.save(); ctx.beginPath(); ctx.rect(v.ox - 4, v.oy - 4, (W * s + 8) * (1 - Math.pow(1 - rv, 3)), H * s + 8); ctx.clip(); } // the sheet draws in from the left
    ctx.imageSmoothingEnabled = true; ctx.drawImage(layer.cv, v.ox, v.oy, W * s, H * s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    var planning = G.phase === 'plan', storm = G.phase === 'storm', report = G.phase === 'report';
    var sim = report || storm ? G.res.result : G.sim, K = report || storm ? G.res.result.intensity : G.readK;

    // the drainage area of the spot under the mouse
    var hi = G.hover >= 0 ? G.hover : G.pin;
    if (G.lens.area && !storm && hi >= 0 && L.types[hi] !== 'C' && L.types[hi] !== 'W') {
      var cat = P.catchment(sim.dir, hi, planning ? G.kids : null), inCat = {};
      ctx.fillStyle = D.rgba(pal.blue, 0.2); cat.forEach(function (q) { inCat[q] = true; ctx.fillRect(tx(q), ty(q), s + 0.5, s + 0.5); });
      ctx.strokeStyle = pal.blue; ctx.lineWidth = 1.6; ctx.beginPath();
      cat.forEach(function (q) { var x = q % W, y = (q / W) | 0, X = tx(q), Y = ty(q);
        if (y === 0 || !inCat[q - W]) { ctx.moveTo(X, Y); ctx.lineTo(X + s, Y); } if (y === H - 1 || !inCat[q + W]) { ctx.moveTo(X, Y + s); ctx.lineTo(X + s, Y + s); }
        if (x === 0 || !inCat[q - 1]) { ctx.moveTo(X, Y); ctx.lineTo(X, Y + s); } if (x === W - 1 || !inCat[q + 1]) { ctx.moveTo(X + s, Y); ctx.lineTo(X + s, Y + s); } });
      ctx.stroke();
      var path = P.flowPath(sim.dir, hi); // and where it goes from here
      if (path.length > 1) { ctx.setLineDash([2, 6]); ctx.lineWidth = 2.4; ctx.beginPath(); path.forEach(function (q, n) { var c = P.tileCentre(v, q, W); if (n) ctx.lineTo(c.x, c.y); else ctx.moveTo(c.x, c.y); }); ctx.stroke(); ctx.setLineDash([]); }
    }
    // flow arrows
    if (G.lens.flow && !storm && s >= 12) {
      var ph = (now / 1400) % 1;
      for (i = 0; i < W * H; i++) { var j = sim.dir[i]; if (j < 0) continue; var t = L.types[i]; if (t === 'R' && sim.acc[i] < 3) continue;
        var e = P.edgeOf(i, j, W), eff = sim.acc[i] * S.TILE_AC * K, col = eff > 5 ? pal.red : eff > 2 ? pal.yellow : pal.blue, big = Math.min(1, Math.sqrt(eff / 3));
        var cx = tx(i) + s / 2, cy = ty(i) + s / 2, len = s * (0.16 + 0.16 * big), dx = P.DX[e], dy = P.DY[e];
        ctx.strokeStyle = D.rgba(col, 0.2 + 0.7 * big); ctx.lineWidth = 0.9 + 1.7 * big;
        D.arrow(ctx, cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len, s * (0.09 + 0.07 * big) + 1);
        if (big > 0.5) { ctx.fillStyle = D.rgba(col, 0.9); D.dot(ctx, cx + dx * s * (ph - 0.5), cy + dy * s * (ph - 0.5), 1.4 + big); }
      }
    }
    // controls
    var evals = (report || storm) && G.res ? G.res.result.evals : null, list = report || storm ? G.shown.map(function (c, n) { return { type: c.type, tile: c.tile, age: c.age }; }) : G.controls.map(function (c) { return { type: c.type, tile: c.tile, age: G.round - (c.round || 0), born: c.born }; });
    var failing = storm && G.st.t > G.st.dur * 0.38;
    drawControls(ctx, L, list, G.dir0, v, pal, now, report ? function (c, n) { return evals[n].status === 'ok' ? pal.green : pal.red; } : failing ? function (c, n) { return evals[n].status === 'ok' ? null : pal.red; } : null);
    if (failing && G.st.t < G.st.dur * 0.38 + 1.6) { var fa = (G.st.t - G.st.dur * 0.38) / 1.6; ctx.strokeStyle = D.rgba(pal.red, 1 - fa); ctx.lineWidth = 2.5;
      G.shown.forEach(function (c, n) { if (evals[n].status !== 'ok' && !COVER[c.type]) D.ring(ctx, tx(c.tile) + s / 2, ty(c.tile) + s / 2, s * (0.4 + fa * 0.9)); });
      if (!G.st.buzzed) { G.st.buzzed = true; if (G.shown.some(function (c, n) { return evals[n].status !== 'ok'; })) snd('buzz'); } }

    // worked solution ghosts
    if (G.sol) G.sol.steps.forEach(function (st, n) { if (n > G.sol.k) return; var cur = n === G.sol.k, pulse = cur ? 0.65 + 0.35 * Math.sin(now / 240) : 0.5;
      ctx.save(); ctx.globalAlpha = pulse; drawControls(ctx, L, st.place.map(function (p) { return { type: p[0], tile: p[2] * W + p[1] }; }), G.dir0, v, pal, now, function () { return cur ? pal.yellow : pal.muted; }); ctx.restore(); });
    // ghost under the mouse
    if (planning && !G.sol && G.hover >= 0 && S.CONTROLS[G.tool] && !stroke) {
      var why = blockReason(G.tool, G.hover), gx = tx(G.hover), gy = ty(G.hover);
      if (!G.controls.some(function (c) { return c.tile === G.hover && c.type === G.tool; }) || G.tool === 'basin') {
        var go = ctlOpts(L, { type: G.tool, tile: G.hover }, G.dir0, v, pal, now); go.ghost = true; if (why) go.color = pal.red; D.control(ctx, G.tool, gx, gy, s, go);
      }
      ctx.strokeStyle = D.rgba(why ? pal.red : pal.yellow, 0.9); ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.strokeRect(gx + 1, gy + 1, s - 2, s - 2); ctx.setLineDash([]);
    } else if (planning && G.hover >= 0 && (G.tool === 'erase' || G.tool.indexOf('p:') === 0 || G.tool === 'raise' || G.tool === 'lower')) {
      ctx.strokeStyle = G.tool === 'erase' ? pal.red : pal.yellow; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.strokeRect(tx(G.hover) + 1, ty(G.hover) + 1, s - 2, s - 2); ctx.setLineDash([]);
    } else if (G.pin >= 0 && !storm) { ctx.strokeStyle = pal.blue; ctx.lineWidth = 2; ctx.strokeRect(tx(G.pin) + 1, ty(G.pin) + 1, s - 2, s - 2); }
    // hint
    if (G.hintTiles && planning) G.hintTiles.forEach(function (q) { var a = 0.5 + 0.5 * Math.sin(now / 220); ctx.strokeStyle = D.rgba(pal.yellow, 0.4 + 0.6 * a); ctx.lineWidth = 2.5; D.ring(ctx, tx(q) + s / 2, ty(q) + s / 2, s * (0.62 + 0.12 * a)); });
    // inspector flags
    if (G.mode === 'case' && planning) Object.keys(G.flags).forEach(function (q) { q = +q; var X = tx(q), Y = ty(q); ctx.strokeStyle = pal.red; ctx.lineWidth = 2.4; D.ring(ctx, X + s / 2, Y + s / 2, s * 0.56); ctx.fillStyle = pal.red; ctx.beginPath(); ctx.moveTo(X + s * 0.78, Y - s * 0.3); ctx.lineTo(X + s * 1.2, Y - s * 0.12); ctx.lineTo(X + s * 0.78, Y + s * 0.06); ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; D.poly(ctx, [X + s * 0.78, Y - s * 0.3, X + s * 0.78, Y + s * 0.3]); });

    if (wiped) ctx.restore();
    if (storm || (report && G.st)) drawStorm(now, pal, storm);
    if (report && evals) { // verdict on every control
      var worst = {};
      G.shown.forEach(function (c, n) { var ok = evals[n].status === 'ok'; if (COVER[c.type] && ok) return; worst[c.tile] = worst[c.tile] === false ? false : ok; });
      Object.keys(worst).forEach(function (q) { q = +q; D.badge(ctx, tx(q), ty(q), s, worst[q], pal, now); });
      if (G.mode === 'case') Object.keys(G.flags).forEach(function (q) { q = +q; ctx.strokeStyle = D.rgba(pal.yellow, 0.9); ctx.lineWidth = 1.6; ctx.setLineDash([3, 4]); D.ring(ctx, tx(q) + s / 2, ty(q) + s / 2, s * 0.62); ctx.setLineDash([]); });
      if (G.focus) G.focus.forEach(function (q) { var a = 0.5 + 0.5 * Math.sin(now / 200); ctx.strokeStyle = D.rgba(pal.yellow, 0.5 + 0.5 * a); ctx.lineWidth = 3; D.ring(ctx, tx(q) + s / 2, ty(q) + s / 2, s * (0.7 + 0.14 * a)); });
    }
  }
  function drawStorm(now, pal, live) {
    var st = G.st, res = G.res.result, L = G.L, W = L.W, v = G.view, s = v.s, i, k, wet = live ? Math.min(1, st.t / 1.6) : 0.28;
    // runoff: every flow path lights up, wider where more water runs, browner where it carries sediment
    ctx.setLineDash([s * 0.2, s * 0.16]); ctx.lineDashOffset = live ? -(st.t * s * 1.6) : 0;
    for (i = 0; i < W * L.H; i++) { var j = res.dir[i]; if (j < 0) continue;
      var big = Math.log(res.acc[i] + 1) / Math.LN2, tb = st.turb[i], a = P.tileCentre(v, i, W), b = P.tileCentre(v, j, W);
      ctx.strokeStyle = D.rgba(tb > 0.5 ? pal.mud : tb > 0.18 ? pal.earth : pal.blue, wet * Math.min(0.9, 0.22 + 0.09 * big)); ctx.lineWidth = (0.8 + 0.62 * big) * Math.max(0.6, s / 34);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
    // what got away
    for (k = 0; k < st.plumes.length; k++) { var pl = st.plumes[k], age = live ? st.t - pl.t : 3, X = v.ox + pl.x * s, Y = v.oy + pl.y * s;
      if (pl.kind === 'creek') { ctx.fillStyle = D.rgba(pal.mud, Math.min(0.42, 0.1 + 0.012 * pl.n)); D.dot(ctx, X, Y, s * Math.min(0.62, 0.26 + 0.012 * pl.n)); }
      else if (age < 1.2) { ctx.strokeStyle = D.rgba(pal.red, 1 - age / 1.2); ctx.lineWidth = 2; D.ring(ctx, X, Y, s * (0.15 + age * 0.5)); } }
    // what the controls caught
    ctx.fillStyle = pal.mud; for (k = 0; k < st.deps.length; k++) D.dot(ctx, v.ox + st.deps[k].x * s, v.oy + st.deps[k].y * s, Math.max(1.6, s * 0.06));
    if (!live) return;
    ctx.fillStyle = pal.orange; for (k = 0; k < st.parts.length; k++) { var p = wpos(st.parts[k], W); D.dot(ctx, v.ox + p.x * s, v.oy + p.y * s, Math.max(1.8, s * 0.07)); }
    // rain and lightning
    var rain = Math.min(1, st.t / 1.2) * Math.max(0, Math.min(1, (st.dur - st.t) / 1.5)), r = S.rng(Math.floor(now / 50) + 3), n = Math.round(110 * rain * res.intensity);
    ctx.fillStyle = D.rgba(pal === D.PAL.dark ? '#0b1118' : '#51606b', 0.2 * rain); ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = D.rgba(pal.ink, 0.5); ctx.lineWidth = 1.1; ctx.beginPath();
    for (k = 0; k < n; k++) { var rx = r() * (vw + 80), ry = r() * vh, rl = 10 + r() * 12; ctx.moveTo(rx, ry); ctx.lineTo(rx - rl * 0.32, ry + rl); }
    ctx.stroke();
    if (st.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + (st.flash * 0.3).toFixed(3) + ')'; ctx.fillRect(0, 0, vw, vh); }
  }

  // ---------- actions ----------
  function act(a, el) {
    if (a === 'close') closeOverlay();
    else if (a === 'startplan') { closeOverlay(); if (G.n === 1 && !progress.tutDone) { progress.tutDone = true; save(); } C.SITES[G.n].intro.forEach(function (t) { progress.seen[t] = true; }); save(); }
    else if (a === 'home') { closeOverlay(); showHome(); }
    else if (a === 'guide') guide();
    else if (a === 'sandbox') loadSandbox(false);
    else if (a === 'sbnew') { loadSandbox(true); saveSandbox(); }
    else if (a === 'brief') brief();
    else if (a === 'undo') undo();
    else if (a === 'clear') { if (!G.controls.length) return; G.history.push(snapshot()); G.controls = []; changed(); toast('Plan cleared. Undo brings it back.'); }
    else if (a === 'rain') { if (G.phase === 'plan' && !G.sol && G.L && G.mode !== 'home') runStorm(); }
    else if (a === 'skip') skipStorm();
    else if (a === 'speed') { G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 4 : 1; $('speedBtn').textContent = G.speed + '×'; }
    else if (a === 'revise') backToPlan();
    else if (a === 'replay') { G.replay = true; startStorm(); }
    else if (a === 'restart') loadSite(G.n);
    else if (a === 'next') loadSite(Math.min(S.LEVEL_COUNT, G.n + 1));
    else if (a === 'solution') startSolution();
    else if (a === 'solnext') { G.sol.k = Math.min(G.sol.steps.length - 1, G.sol.k + 1); renderSide(); }
    else if (a === 'solprev') { G.sol.k = Math.max(0, G.sol.k - 1); renderSide(); }
    else if (a === 'solbuild') buildSolution();
    else if (a === 'solend') endSolution();
    else if (a === 'retrycase') loadCase(G.kase.id);
    else if (a === 'nextcase') { var nc = nextCase(); if (nc) loadCase(nc.id); }
    else if (a === 'fixcase') loadSite(G.kase.level);
    else if (a === 'hint') { var hs = G.L.hints || []; if (G.hintK >= hs.length) { startSolution(); return; } G.hintText = hs[G.hintK] + (G.hintK === hs.length - 1 ? ' (One more click on Hint opens a worked solution.)' : ''); G.hintK++; G.hintTiles = G.L.hintTiles || null; renderSide(); }
    else if (a === 'reset') { open('<h2>Reset your progress?</h2><p class="lead">This clears your stars, best scores and rank on this device. Your sandbox site is kept.</p><div class="btns"><button type="button" data-act="close">Keep my progress</button><button type="button" class="primary danger" data-act="resetyes">Reset</button></div>'); }
    else if (a === 'resetyes') { progress = C.normalize(null); save(); closeOverlay(); showHome(); }
    else if (a === 'fit') fitView();
    else if (a === 'zin') zoom(1.3); else if (a === 'zout') zoom(1 / 1.3);
    else if (a === 'flow') toggleLens('flow'); else if (a === 'area') toggleLens('area');
    void el;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act],[data-site],[data-case],[data-tool],[data-guide],[data-focus],[data-storm]'); if (!t) return;
    if (t.dataset.act) act(t.dataset.act, t);
    else if (t.dataset.site) loadSite(+t.dataset.site);
    else if (t.dataset.case) loadCase(t.dataset.case);
    else if (t.dataset.tool) { if (G.phase === 'plan' && !G.sol) selectTool(t.dataset.tool); }
    else if (t.dataset.guide) guide(t.dataset.guide);
    else if (t.dataset.storm) { var st = S.stormByKey(t.dataset.storm); G.L.stormKey = st.key; G.L.forecast = { label: st.label, intensity: st.intensity }; G.L.actual = { label: st.label, intensity: st.intensity }; G.readK = st.intensity; changed(); }
    else if (t.dataset.focus != null) { var f = G.findings && G.findings[+t.dataset.focus]; if (f) { G.focus = f.tiles && f.tiles.length ? f.tiles : f.missing === 'exit' ? G.L.types.map(function (ty2, i) { return ty2 === 'A' ? i : -1; }).filter(function (i) { return i >= 0; }) : f.missing === 'curtain' ? G.L.types.map(function (ty2, i) { return ty2 === 'W' ? i : -1; }).filter(function (i) { return i >= 0; }) : []; if (G.focus.length && G.view.s > G.base.s * 1.05) centerOn(G.focus[0]); } }
  });
  document.addEventListener('change', function (e) {
    if (e.target.dataset && e.target.dataset.miss) { if (e.target.checked) G.missing[e.target.dataset.miss] = true; else delete G.missing[e.target.dataset.miss]; renderSide(); }
    else if (e.target.id === 'sbConcrete') { G.L.concrete = e.target.checked; changed(); }
  });
  $('overlay').addEventListener('click', function (e) { if (e.target === $('overlay')) closeOverlay(); });
  $('tabSites').addEventListener('click', showHome);
  $('tabGuide').addEventListener('click', function () { guide(); });
  function soundLabel() { var m = Snd && Snd.isMuted(); $('tabSound').textContent = m ? 'Sound off' : 'Sound on'; $('tabSound').setAttribute('aria-pressed', m ? 'false' : 'true'); }
  $('tabSound').addEventListener('click', function () { if (Snd) { Snd.setMuted(!Snd.isMuted()); soundLabel(); if (!Snd.isMuted()) snd('click'); } });
  soundLabel();
  window.addEventListener('resize', function () { resize(); layer.ok = false; scaleBar(); });
  window.addEventListener('ht-theme', function () { layer.ok = false; if (G.mode === 'home') thumbs(); });
  new MutationObserver(function () { layer.ok = false; if (G.mode === 'home') thumbs(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-ht-scheme'] });

  // test / screenshot hooks
  window.__swp3 = { G: G, site: loadSite, kase: loadCase, sandbox: loadSandbox, home: showHome, act: act, close: closeOverlay, tool: selectTool, guide: guide,
    place: function (list) { list.forEach(function (p) { G.controls.push({ type: p[0], tile: p[2] * G.L.W + p[1], round: G.round }); }); changed(); },
    solve: function () { G.controls = SOL.controlsFor(G.n, G.L.W).map(function (c) { return { type: c.type, tile: c.tile, round: 0 }; }); changed(); },
    hover: function (x, y) { G.hover = y * G.L.W + x; renderSide(); }, flag: function (x, y) { G.flags[y * G.L.W + x] = true; renderSide(); }, stormTo: function (t) { var n = 0; while (G.phase === 'storm' && G.st.t < t && n++ < 4000) stepStorm(0.03); } };

  showHome();
  requestAnimationFrame(frame);
})();
