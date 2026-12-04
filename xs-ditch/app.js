/* XS Ditch page controller: load, review, edit, export. All engineering lives in model.js / review.js. */
(function () {
  'use strict';
  const P = window.XSParse, M = window.XSModel, Rv = window.XSReview, PJ = window.XSProject, V = window.XSViews, R = window.XSReport, DTM = window.DitchTableModel;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = (v, d) => v == null || !Number.isFinite(v) ? '' : Number(v).toFixed(d);
  const fd = (v, d) => v == null || !Number.isFinite(v) ? '–' : Number(v).toFixed(d);
  const sta = (v, d) => P.formatStation(v, d == null ? 2 : d);
  const SETTINGS_KEY = 'xs-ditch-settings-v2', MODE_KEY = 'xs-ditch-mode';
  const toast = msg => flash(msg);

  const S = {
    proj: null, sections: [], warnings: [], format: '',
    doc: null, model: null, issues: [], issueMap: new Map(),
    sel: 0, side: 'L', pick: null, railFilter: 'all', sevFilter: 'all', tab: 'issues',
    hist: new PJ.History(300), parseMs: null, mode: 'simple', stale: false
  };
  try { if (localStorage.getItem(MODE_KEY) === 'detail') S.mode = 'detail'; } catch (_) { /* private mode */ }
  const blankDoc = settings => ({ settings: M.settingsWith(settings), edits: {}, reachIn: {}, runQ: {}, ditchProps: {} });
  function lastSettings() { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null'); } catch (_) { return null; } }

  // ---------- tiny toast (shell has one for its own use) ----------
  let flashEl = null, flashT = 0;
  function flash(msg) {
    if (!flashEl) { flashEl = document.createElement('div'); flashEl.className = 'ht-toast'; flashEl.setAttribute('role', 'status'); document.body.appendChild(flashEl); }
    flashEl.textContent = msg; flashEl.classList.add('on'); clearTimeout(flashT); flashT = setTimeout(() => flashEl.classList.remove('on'), 2400);
  }

  // ======================================================================
  // loading
  // ======================================================================
  function showLoad(html) { const el = $('loadStatus'); el.hidden = !html; el.innerHTML = html || ''; }
  function readFile(file) {
    if (!file) return;
    const big = file.size > 3e6;
    showLoad('Reading <b>' + esc(file.name) + '</b> (' + (file.size / 1e6).toFixed(1) + ' MB)…<div class="bar"><i></i></div>');
    if (!$('app').hidden) toast('Reading ' + file.name + '…');
    const fr = new FileReader();
    fr.onerror = () => showLoad('<div class="err">Could not read the file.</div>');
    fr.onload = () => {
      const buf = fr.result;
      if (big && window.Worker && /^https?:/.test(location.protocol)) {
        let w;
        try { w = new Worker('worker.js'); } catch (_) { w = null; }
        if (w) {
          w.onmessage = e => { w.terminate(); const m = e.data; if (!m.ok) return showLoad('<div class="err">Could not read this file: ' + esc(m.error) + '</div>'); if (m.project) return openProjectText(m.project, file.name); loadParsed(m.res, file.name, m.ms); };
          w.onerror = () => { w.terminate(); parseHere(buf, file.name); };
          w.postMessage({ buf, name: file.name }, [buf]);
          return;
        }
      }
      setTimeout(() => parseHere(buf, file.name), 30);
    };
    fr.readAsArrayBuffer(file);
  }
  function parseHere(buf, name) {
    const t0 = performance.now();
    let text, res;
    try { text = P.decodeBytes(new Uint8Array(buf)); } catch (e) { return showLoad('<div class="err">Could not read the file: ' + esc(e.message) + '</div>'); }
    if (PJ.isProjectText(text)) return openProjectText(text, name);
    try { res = P.parseReport(text, name); } catch (e) { return showLoad('<div class="err">Could not read this file: ' + esc(e.message) + '</div>'); }
    loadParsed(res, name, performance.now() - t0);
  }
  function loadParsed(res, name, ms) {
    if (!res.sections.length) {
      const d = Rv.diagnose(res, null);
      showLoad('<b>' + esc(name) + '</b> read as ' + esc(res.format) + ', but nothing to work with:' + d.lines.map(l => '<div class="err">' + esc(l.text) + '</div>').join(''));
      if (!$('app').hidden) toast('Nothing to load from ' + name);
      return;
    }
    const base = name.replace(/\.[^.]+$/, '');
    startProject({ id: PJ.newId(), name: base, file: name, format: res.format, warnings: res.warnings, sections: res.sections, doc: blankDoc(lastSettings()) }, ms, true);
  }
  function openProjectText(text, name) {
    let p;
    try { p = PJ.fromFile(text); } catch (e) { return showLoad('<div class="err">' + esc(name) + ': ' + esc(e.message) + '</div>'); }
    p.id = PJ.newId();
    startProject(p, null, false);
    toast('Opened project ' + (p.name || name));
  }
  function startProject(p, ms, fresh) {
    S.proj = { id: p.id, name: p.name || '', file: p.file || '', format: p.format || '' };
    S.sections = p.sections; S.warnings = p.warnings || []; S.format = p.format || ''; S.parseMs = ms;
    S.doc = Object.assign(blankDoc(), p.doc || {}); S.doc.settings = M.settingsWith(S.doc.settings);
    S.sel = 0; S.pick = null; S.side = 'L';
    S.hist.reset(S.doc);
    showLoad('');
    $('start').hidden = true; $('app').hidden = false;
    $('projName').value = S.proj.name; $('fileChip').textContent = S.proj.file; $('fileChip').title = S.proj.file + ' · ' + S.proj.format;
    syncSettingsForm();
    setMode(S.mode, true);
    // long corridors: squeeze stations so the 3D view stays a readable shape
    const span = S.sections[S.sections.length - 1].station - S.sections[0].station;
    const lex = span * 0.25 > 2500 ? Math.max(0.05, Math.round(2500 / span * 20) / 20) : 0.25;
    $('lex').value = lex; $('lexOut').textContent = lex;
    recompute(true);
    showBanner(fresh);
    if (S.issues.some(i => i.sev === 'bad')) { const first = S.issues.find(i => i.sev === 'bad'); goIssue(first, true); }
    save();
    window.scrollTo(0, 0);
  }

  // ======================================================================
  // model
  // ======================================================================
  function recompute(refit) {
    S.model = M.analyse({ sections: S.sections, settings: S.doc.settings, edits: S.doc.edits, reachIn: S.doc.reachIn, runQ: S.doc.runQ, ditchProps: S.doc.ditchProps });
    S.issues = Rv.issues(S.model);
    S.issueMap = Rv.byStation(S.issues, S.sections.map(s => s.station));
    S.refit = !!refit;
    renderAll();
  }
  function commit(label) {
    if (S.hist.push(S.doc, label)) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.doc.settings)); } catch (_) { /* private mode */ } }
    recompute(false);
    save();
  }
  function undo() { const u = S.hist.undo(); if (!u) return; S.doc = u.doc; syncSettingsForm(); recompute(false); save(); toast('Undone' + (u.label ? ': ' + u.label : '')); }
  function redo() { const u = S.hist.redo(); if (!u) return; S.doc = u.doc; syncSettingsForm(); recompute(false); save(); toast('Redone' + (u.label ? ': ' + u.label : '')); }
  const hasSide = side => side !== 'M' || S.model.results.some(r => r.M && !r.M.none) || Object.keys(S.doc.edits).some(k => k[0] === 'M');

  // ======================================================================
  // saving on this device
  // ======================================================================
  let saveT = 0;
  function save() {
    if (!S.proj) return;
    $('saveState').textContent = 'Saving…';
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      const bad = S.issues.filter(i => i.sev === 'bad').length;
      const summary = S.sections.length + ' stations · ' + sta(S.sections[0].station, 0) + ' to ' + sta(S.sections[S.sections.length - 1].station, 0) + (bad ? ' · ' + bad + ' problems' : '');
      PJ.store.save({ id: S.proj.id, name: S.proj.name || S.proj.file, file: S.proj.file, format: S.proj.format, warnings: S.warnings, sections: S.sections, doc: S.doc, summary })
        .then(() => { $('saveState').textContent = 'Saved'; $('saveState').title = 'Saved on this device ' + new Date().toLocaleTimeString(); })
        .catch(() => { $('saveState').textContent = 'Not saved'; $('saveState').title = 'This browser would not store the project. Use Export › Project file to keep it.'; });
    }, 700);
  }
  function showRecent() {
    PJ.store.list().then(function (list) {
      $('recentPanel').hidden = !list.length;
      $('recentList').innerHTML = list.slice(0, 8).map(p => '<li><button type="button" class="open" data-id="' + esc(p.id) + '"><b>' + esc(p.name || p.file) + '</b><span>' + esc(p.summary || '') + ' · ' + esc(new Date(p.savedAt).toLocaleString()) + '</span></button><button type="button" class="del" data-del="' + esc(p.id) + '" aria-label="Remove ' + esc(p.name) + '">Remove</button></li>').join('');
    }).catch(() => { $('recentPanel').hidden = true; });
  }
  $('recentList').addEventListener('click', function (e) {
    const o = e.target.closest('[data-id]'), d = e.target.closest('[data-del]');
    if (o) PJ.store.load(o.dataset.id).then(p => { startProject(p, null, false); }).catch(err => showLoad('<div class="err">' + esc(err.message) + '</div>'));
    if (d) PJ.store.remove(d.dataset.del).then(showRecent);
  });

  // ======================================================================
  // rendering
  // ======================================================================
  function renderAll() {
    if (!S.model) return;
    S.sel = Math.max(0, Math.min(S.sections.length - 1, S.sel));
    const mb = document.querySelector('.sidetabs [data-side="M"]'); mb.hidden = !hasSide('M');
    if (mb.hidden && S.side === 'M') S.side = 'L';
    document.querySelectorAll('.sidetabs button').forEach(b => b.classList.toggle('on', b.dataset.side === S.side));
    $('railMed').style.visibility = hasSide('M') ? '' : 'hidden';
    renderTop(); renderSimple();
    if (S.mode === 'simple') { S.stale = true; } else { S.stale = false; renderRail(); renderSection(); renderProfile(); renderTabs(); render3D(); }
    $('undoBtn').disabled = !S.hist.canUndo(); $('redoBtn').disabled = !S.hist.canRedo();
  }
  function renderTop() {
    const bad = S.issues.filter(i => i.sev === 'bad').length, warn = S.issues.filter(i => i.sev === 'warn').length;
    $('cntBad').textContent = bad + (bad === 1 ? ' problem' : ' problems'); $('cntBad').hidden = !bad;
    $('cntWarn').textContent = warn + ' to check'; $('cntWarn').hidden = !warn;
    $('cntOk').hidden = !!(bad || warn);
    document.title = (S.proj.name || S.proj.file) + ' – XS Ditch';
  }
  function showBanner(fresh) {
    const d = Rv.diagnose({ format: S.format, sections: S.sections, warnings: S.warnings }, S.model, { ms: S.parseMs });
    const notes = d.lines.filter(l => l.level !== 'ok' && l.level !== 'info');
    const bad = S.issues.filter(i => i.sev === 'bad').length, warn = S.issues.filter(i => i.sev === 'warn').length;
    const head = fresh ? '<b>' + esc(d.lines[0].text) + '</b>' : '<b>Project opened.</b> ' + S.sections.length + ' stations.';
    const tail = bad || warn ? ' The review found <b>' + bad + '</b> problem' + (bad === 1 ? '' : 's') + ' and <b>' + warn + '</b> thing' + (warn === 1 ? '' : 's') + ' to check, worst first in Issues.' : ' Every ditch passes capacity, freeboard and shear with these settings.';
    $('banner').innerHTML = '<div class="txt">' + head + tail + (notes.length ? '<ul>' + notes.map(l => '<li>⚠ ' + esc(l.text) + '</li>').join('') + '</ul>' : '') + '</div><button type="button" class="btn small" id="bannerCheck">Import check</button><button type="button" class="icon" id="bannerX" aria-label="Dismiss">✕</button>';
    $('banner').hidden = false;
    $('bannerX').onclick = () => { $('banner').hidden = true; };
    $('bannerCheck').onclick = () => { setTab('check'); $('banner').hidden = true; document.querySelector('.tabs-card').scrollIntoView({ behavior: 'smooth' }); };
  }

  // ---------- station rail ----------
  function stationSev(i) {
    const st = S.sections[i].station;
    let worst = null;
    for (const side of M.SIDES) { const s = S.issueMap.get(M.skey(st, side)); if (s === 'bad' || (s === 'warn' && worst !== 'bad')) worst = s; }
    return worst;
  }
  function renderRail() {
    const showM = hasSide('M');
    const html = S.sections.map(function (sec, i) {
      const res = S.model.results[i];
      const dot = side => {
        if (side === 'M' && !showM) return '<span class="dot off"></span>';
        const d = res[side], sev = S.issueMap.get(M.skey(sec.station, side));
        const cls = !d || d.none ? 'none' : sev || 'ok';
        const ed = S.doc.edits[M.skey(sec.station, side)] ? ' edit' : '';
        return '<span class="dot ' + cls + ed + '" title="' + esc(M.SIDE_NAME[side] + (d && d.none ? ': no ditch (' + d.reason + ')' : sev ? ': ' + (sev === 'bad' ? 'problem' : sev === 'warn' ? 'check' : 'note') : ': OK')) + '"></span>';
      };
      const flagged = stationSev(i);
      return '<div class="rail-row' + (i === S.sel ? ' sel' : '') + (S.railFilter === 'issues' && !flagged ? ' hide' : '') + '" data-i="' + i + '" role="option" aria-selected="' + (i === S.sel) + '"><span>' + sta(sec.station) + '</span>' + dot('L') + dot('M') + dot('R') + '</div>';
    }).join('');
    $('rail').innerHTML = html;
    scrollRail();
  }
  function scrollRail() { const el = $('rail').querySelector('.rail-row.sel'); if (el) { const box = $('rail'); if (el.offsetTop < box.scrollTop || el.offsetTop > box.scrollTop + box.clientHeight - 30) box.scrollTop = el.offsetTop - box.clientHeight / 2; } }

  // ---------- section + inspector ----------
  function renderSection() {
    const sec = S.sections[S.sel], res = S.model.results[S.sel];
    $('secTitle').textContent = sta(sec.station);
    $('sectionSvg').innerHTML = V.section(sec, res, { reaches: S.model.reaches, side: S.side, pick: S.pick });
    $('pickBtn').classList.toggle('on', !!S.pick);
    $('pickBtn').textContent = S.pick ? 'Cancel pick' : 'Pick edges';
    $('pickHint').hidden = !S.pick;
    if (S.pick) $('pickHint').innerHTML = '<b>' + M.SIDE_NAME[S.side] + ' ditch at ' + sta(sec.station) + ':</b> click ' + (S.pick.a == null ? 'one slope top of the ditch' : 'the other slope top') + '. The flowline, bottom and slopes are taken from the points between them. <kbd>Esc</kbd> cancels.';
    renderInspector();
    document.querySelectorAll('#reachTable tr[data-i]').forEach(tr => tr.classList.toggle('sel', +tr.dataset.st === sec.station));
  }
  function renderInspector() {
    const sec = S.sections[S.sel], res = S.model.results[S.sel];
    const sides = M.SIDES.filter(hasSide);
    $('inspector').style.setProperty('--cols', sides.length);
    $('inspector').innerHTML = sides.map(function (side) {
      const d = res[side], key = M.skey(sec.station, side), e = S.doc.edits[key] || {};
      const head = '<h3><span>' + M.SIDE_NAME[side] + ' ditch</span>' + (d && !d.none ? '<span class="how">' + esc(d.edited ? 'edited by you' : d.how) + '</span>' : '') + '</h3>';
      const acts = [];
      if (d && d.none) {
        acts.push('<button type="button" data-act="pick" data-side="' + side + '">Pick edges</button>');
        if (e.exclude) acts.push('<button type="button" data-act="include" data-side="' + side + '">Use this station again</button>');
        else if (e.pick) acts.push('<button type="button" data-act="reset" data-side="' + side + '">Undo my pick</button>');
        return '<div class="insp' + (side === S.side ? ' on' : '') + '" data-side="' + side + '">' + head + '<p class="none">No ditch: ' + esc(d ? d.reason : '') + '</p><div class="acts">' + acts.join('') + '</div></div>';
      }
      const det = d.detected && !d.detected.none ? d.detected : d;
      const fld = (k, label, dp) => '<label for="in-' + side + k + '">' + label + '</label><input id="in-' + side + k + '" type="number" step="any" data-side="' + side + '" data-k="' + k + '" value="' + f(d[k], dp) + '"' + (Number.isFinite(e[k]) ? ' class="edited" title="Your value. Detected: ' + f(det[k], dp) + '"' : ' title="Detected"') + '>';
      const z1 = side === 'M' ? 'Left slope Z1 (H:V)' : 'Foreslope Z1 (H:V)', z2 = side === 'M' ? 'Right slope Z2 (H:V)' : 'Backslope Z2 (H:V)';
      const r = V.reachAt(S.model.reaches[side], sec.station), st = V.reachStatus(r);
      const hyd = r && r.y != null ? '<div class="hyd"><span>Q<b>' + fd(r.Q, 1) + ' cfs</b></span><span>Depth y<b>' + fd(r.y, 2) + ' ft</b></span><span>Freeboard<b>' + fd(r.fb, 2) + ' ft</b></span><span>Velocity<b>' + fd(r.h.V, 2) + ' ft/s</b></span><span>Shear τd<b>' + fd(r.h.tau, 2) + ' / ' + (r.tp != null ? fd(r.tp, 2) : 'rigid') + '</b></span><span>Capacity<b>' + fd(r.Qfull, 1) + ' cfs</b></span></div>'
        : r ? '<div class="hyd"><span>Capacity<b>' + fd(r.Qfull, 1) + ' cfs</b></span><span>Grade<b>' + fd(Math.abs(r.grade) * 100, 2) + '%</b></span><span>Q<b>none yet</b></span></div>' : '';
      acts.push('<button type="button" data-act="pick" data-side="' + side + '">Re-pick edges</button>');
      acts.push('<button type="button" data-act="exclude" data-side="' + side + '">Leave out</button>');
      if (S.doc.edits[key]) acts.push('<button type="button" data-act="reset" data-side="' + side + '">Back to detected</button>');
      return '<div class="insp' + (side === S.side ? ' on' : '') + '" data-side="' + side + '">' + head +
        '<div class="grid">' + fld('fl', 'Flowline elev', 2) + fld('B', 'Bottom width B', 2) + fld('Zfore', z1, 2) + fld('Zback', z2, 2) + fld('Dd', 'Ditch depth Dd', 2) +
        '<label>Offsets</label><span class="small" style="margin:0;text-align:right">FL ' + fd(d.flOff, 1) + ' · tops ' + fd(d.foreTop.off, 1) + ' / ' + fd(d.backTop.off, 1) + '</span></div>' +
        (r ? '<p class="small" style="margin-top:6px">Reach ' + sta(r.staFrom, 0) + ' to ' + sta(r.staTo, 0) + ', ' + esc(r.runName || 'ditch ' + r.run) + ', grade ' + fd(Math.abs(r.grade) * 100, 2) + '% ' + (st ? '<span class="st ' + st + '">' + ({ ok: 'OK', freeboard: 'Low freeboard', over: 'Overflows', erodes: 'Erodes' }[st]) + '</span>' : '') + '</p>' : '') +
        hyd + '<div class="acts">' + acts.join('') + '</div></div>';
    }).join('');
  }
  $('inspector').addEventListener('change', function (e) {
    const inp = e.target.closest('input[data-k]'); if (!inp) return;
    const side = inp.dataset.side, k = inp.dataset.k, key = M.skey(S.sections[S.sel].station, side);
    const v = parseFloat(inp.value), ed = Object.assign({}, S.doc.edits[key]);
    const res = S.model.results[S.sel][side], det = res && res.detected && !res.detected.none ? res.detected : res;
    if (!Number.isFinite(v) || (det && Math.abs(det[k] - v) < 0.005 && !ed.pick)) delete ed[k]; else ed[k] = v;
    if (k !== 'fl' && Number.isFinite(ed[k]) && ed[k] < 0) { toast('Widths, slopes and depths cannot be negative'); renderInspector(); return; }
    setEdit(key, ed);
    commit(M.SIDE_NAME[side] + ' ' + ({ fl: 'flowline', B: 'bottom width', Zfore: 'Z1', Zback: 'Z2', Dd: 'depth' }[k]) + ' at ' + sta(S.sections[S.sel].station));
  });
  $('inspector').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-act]'), box = e.target.closest('.insp');
    if (box && !b && box.dataset.side !== S.side && !e.target.closest('input')) { setSide(box.dataset.side); return; }
    if (!b) return;
    const side = b.dataset.side, key = M.skey(S.sections[S.sel].station, side), where = M.SIDE_NAME[side] + ' at ' + sta(S.sections[S.sel].station);
    if (b.dataset.act === 'pick') { setSide(side); startPick(); return; }
    if (b.dataset.act === 'exclude') { setEdit(key, { exclude: true }); commit('left out ' + where); toast('Left out ' + where + '. Ctrl+Z to undo.'); }
    if (b.dataset.act === 'include' || b.dataset.act === 'reset') { setEdit(key, null); commit('reset ' + where); }
  });
  function setEdit(key, ed) {
    const edits = Object.assign({}, S.doc.edits);
    if (!ed || !Object.keys(ed).length) delete edits[key]; else edits[key] = ed;
    S.doc = Object.assign({}, S.doc, { edits });
  }

  // ---------- picking edges on the section ----------
  function startPick() { S.pick = S.pick ? null : { side: S.side, a: null }; renderSection(); if (S.pick) $('sectionSvg').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  $('pickBtn').addEventListener('click', startPick);
  $('sectionSvg').addEventListener('click', function (e) {
    if (!S.pick) return;
    const c = e.target.closest('circle[data-off]'); if (!c) return;
    const off = parseFloat(c.dataset.off);
    if (S.pick.a == null) { S.pick.a = off; renderSection(); return; }
    if (Math.abs(off - S.pick.a) < 1e-6) return;
    const key = M.skey(S.sections[S.sel].station, S.pick.side), a = S.pick.a;
    S.pick = null;
    setEdit(key, { pick: [a, off] });
    commit('picked ' + M.SIDE_NAME[S.side] + ' edges at ' + sta(S.sections[S.sel].station));
    const d = S.model.results[S.sel][S.side];
    toast(d && !d.none ? 'Ditch set from your edges: FL ' + d.fl.toFixed(2) + ', depth ' + d.Dd.toFixed(2) + ' ft' : 'No ditch between those edges');
  });

  // ---------- profile ----------
  let profMap = null;
  function renderProfile() {
    const box = $('profileSvg'), W = Math.max(600, Math.round(box.clientWidth || 1100));
    $('profTitle').textContent = M.SIDE_NAME[S.side] + ' ditch profile';
    const p = V.profile(S.model, S.side, { W, H: Math.round(Math.max(220, Math.min(320, W * 0.2))), issues: S.issueMap, sections: S.sections });
    profMap = p; box.innerHTML = p.svg + '<div class="pcursor"><span></span></div>';
    placeCursor();
  }
  // the station cursor is an overlay, so moving between stations does not redraw the profile
  function placeCursor() {
    const c = $('profileSvg').querySelector('.pcursor'); if (!c || !profMap) return;
    const st = S.sections[S.sel].station, t = (st - profMap.x0) / Math.max(1e-9, profMap.x1 - profMap.x0);
    c.style.left = ((profMap.padL + t * (profMap.W - profMap.padL - profMap.padR)) / profMap.W * 100) + '%';
    c.firstChild.textContent = sta(st);
  }
  $('profileSvg').addEventListener('click', function (e) {
    if (!profMap) return;
    const rc = $('profileSvg').getBoundingClientRect(), sc = profMap.W / rc.width;
    const x = (e.clientX - rc.left) * sc, t = (x - profMap.padL) / (profMap.W - profMap.padL - profMap.padR);
    selectNearest(profMap.x0 + t * (profMap.x1 - profMap.x0));
  });
  function selectNearest(st) { let best = 0; S.sections.forEach((s, i) => { if (Math.abs(s.station - st) < Math.abs(S.sections[best].station - st)) best = i; }); select(best); }

  // ---------- 3D ----------
  function view3dOpts() { return { vex: +$('vex').value, lex: +$('lex').value, surf: $('showSurf').checked, follow: $('follow').checked, onPick: select }; }
  function render3D() {
    if (!window.XS3D) return;
    window.XS3D.render({ sections: S.sections, results: S.model.results, reaches: S.model.reaches, sel: S.sel }, Object.assign(view3dOpts(), { _refit: S.refit }));
    S.refit = false;
  }

  // ======================================================================
  // selection
  // ======================================================================
  function select(i, keepPick) {
    i = Math.max(0, Math.min(S.sections.length - 1, i));
    if (i === S.sel && !keepPick) return;
    S.sel = i; if (!keepPick) S.pick = null;
    $('rail').querySelectorAll('.rail-row.sel').forEach(el => { el.classList.remove('sel'); el.setAttribute('aria-selected', 'false'); });
    const row = $('rail').querySelector('.rail-row[data-i="' + i + '"]'); if (row) { row.classList.add('sel'); row.setAttribute('aria-selected', 'true'); }
    scrollRail();
    renderSection();
    placeCursor();
    if (window.XS3D) window.XS3D.select(S.sel, view3dOpts());
  }
  function setSide(side) {
    if (!hasSide(side)) return;
    S.side = side; S.pick = null;
    document.querySelectorAll('.sidetabs button').forEach(b => b.classList.toggle('on', b.dataset.side === side));
    renderSection(); renderProfile(); if (S.tab === 'reaches') drawReaches();
  }
  function nextFlag(dir) {
    const n = S.sections.length;
    for (let k = 1; k < n; k++) { const i = (S.sel + dir * k + n) % n; const s = stationSev(i); if (s === 'bad' || s === 'warn') { select(i); return; } }
    toast('No flagged stations');
  }
  function goIssue(it, quiet) {
    if (!it) return;
    if (it.side && hasSide(it.side)) setSide(it.side);
    selectNearest(it.focus != null ? it.focus : it.station);
    if (!quiet) document.querySelector('.sec-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ======================================================================
  // simple view: 1 your ditches, 2 fix what's flagged, 3 export
  // ======================================================================
  const STATUS_TXT = { ok: 'OK', freeboard: 'Low freeboard', over: 'Overflows', erodes: 'Erodes', noq: 'No flow yet' };
  function flowSummary(st) {
    if (st.flow === 'rational') return st.rat.i > 0 && st.rat.aPer100 > 0 ? 'Rational method, i ' + st.rat.i + ' in/hr, C ' + st.rat.C + ', ' + st.rat.aPer100 + ' ac per 100 ft of ditch' : 'Rational method, but the rainfall intensity or drainage area is still blank';
    if (st.flow === 'run') return 'One Q per ditch, typed on each ditch below';
    if (st.flow === 'manual') return 'One Q per side';
    return 'No design flow (capacity only)';
  }
  function renderSimple() {
    const st = S.doc.settings, run = st.flow === 'run';
    const all = [];
    for (const side of M.SIDES) if (hasSide(side)) all.push([side, M.ditchSummary(S.model.reaches[side], side)]);
    const n = all.reduce((a, x) => a + x[1].length, 0);
    const first = S.sections[0].station, last = S.sections[S.sections.length - 1].station;
    $('svIntro').innerHTML = esc(n + (n === 1 ? ' ditch' : ' ditches') + ' found from ' + sta(first, 0) + ' to ' + sta(last, 0) + ', split at the high and low points. Click a name to rename it.') +
      '<br>Design flow: ' + esc(flowSummary(st)) + ', freeboard ' + st.fb + ' ft. <button type="button" class="linkish" data-settings>Change</button>';
    const worstFor = (side, id) => S.issues.find(i => i.side === side && i.ditch === id && (i.sev === 'bad' || i.sev === 'warn') && i.kind !== 'sag');
    let html = '';
    for (const [side, sum] of all) {
      html += '<h3 class="sv-side-h">' + M.SIDE_NAME[side] + (side === 'M' ? '' : ' side') + '</h3>';
      if (!sum.length) { html += '<p class="small">No ditch long enough to analyse on this side.</p>'; continue; }
      for (const d of sum) {
        const dp = S.doc.ditchProps[d.key] || {}, why = worstFor(side, d.id);
        const num = (label, v) => '<div><span>' + label + '</span><b>' + v + '</b></div>';
        html += '<article class="dcard ' + d.status + '">' +
          '<div class="dc-head">' + nameInput(d) + '<span class="st ' + d.status + '">' + STATUS_TXT[d.status] + '</span></div>' +
          '<div class="dc-sub">' + sta(d.from, 0) + ' to ' + sta(d.to, 0) + ' · ' + fd(d.length, 0) + ' ft · drains ' + (d.dir > 0 ? 'up-station →' : '← down-station') + ' to ' + (d.joins ? 'a low point' : 'its outfall') + ' at ' + sta(d.outfall, 0) + '</div>' +
          (why ? '<div class="dc-why ' + why.sev + '">' + esc(why.title) + '</div>' : '') +
          '<div class="dc-nums">' + num('Flow at outfall', d.Qout != null ? fd(d.Qout, 1) + ' cfs' : '–') + num('Deepest water', d.ymax != null ? fd(d.ymax, 2) + ' ft' : '–') + num('Least freeboard', d.fbMin != null ? fd(d.fbMin, 2) + ' ft' : '–') + num('Fastest', d.Vmax != null ? fd(d.Vmax, 1) + ' ft/s' : '–') + '</div>' +
          '<div class="dc-foot">' +
          (run ? '<label>Q <input type="number" step="any" min="0" data-q="' + esc(d.key) + '" value="' + (S.doc.runQ[d.key] != null ? S.doc.runQ[d.key] : '') + '" placeholder="cfs" aria-label="Q for ' + esc(d.name) + '"></label>' : '') +
          '<label>Lining <select data-lin="' + esc(d.key) + '" aria-label="Lining for ' + esc(d.name) + '">' + liningOptions(dp.lining || '', true) + '</select></label>' +
          '<button type="button" class="linkish" data-open="' + esc(side) + '" data-sta="' + (why ? (why.focus != null ? why.focus : why.station) : d.outfall) + '">Show in detail ›</button></div></article>';
      }
    }
    $('svDitches').innerHTML = html;
    // step 2
    const todo = S.issues.filter(i => i.sev === 'bad' || i.sev === 'warn'), notes = S.issues.length - todo.length;
    $('svFixCount').textContent = todo.length || ''; $('svFixCount').classList.toggle('bad', todo.some(i => i.sev === 'bad'));
    $('svFix').innerHTML = (todo.length ? todo.map(function (it) {
      const ix = S.issues.indexOf(it);
      const where = it.staTo != null ? sta(it.station, 0) + ' to ' + sta(it.staTo, 0) : sta(it.station, 0);
      const fx = (it.fixes || []).map((x, k) => x.kind === 'pick' ? '' : '<button type="button" class="btn small" data-ix="' + ix + '" data-fx="' + k + '" title="Applies as your edit; Undo takes it back">' + esc(x.text) + '</button>').join('');
      return '<div class="fixit ' + it.sev + '"><div class="fi-t"><span class="ico">' + (it.sev === 'bad' ? '!' : '?') + '</span><b>' + esc(it.title) + '</b></div><p>' + esc(it.detail) + '</p><div class="fi-a">' + fx + '<button type="button" class="linkish" data-go="' + ix + '">Look at ' + esc(where) + ' ›</button></div></div>';
    }).join('') : '<div class="empty"><b>Nothing to fix.</b>Every ditch carries its flow with freeboard and without eroding its lining.</div>') +
      (notes ? '<p class="small">' + notes + ' note' + (notes === 1 ? '' : 's') + ' (low points, shape details) are in Detailed › Issues.</p>' : '');
  }
  $('simple').addEventListener('change', e => ditchInput(e.target));
  $('simple').addEventListener('click', function (e) {
    const t = e.target;
    const a = t.closest('[data-act]'), o = t.closest('[data-open]'), g = t.closest('[data-go]'), x = t.closest('[data-fx]'), m = t.closest('[data-mode]');
    if (t.closest('[data-settings]')) return openSettings();
    if (a) return ({ xlsx: exportXlsx, pdf: exportPdf, project: exportProject })[a.dataset.act]();
    if (x) return applyFix(S.issues[+x.dataset.ix], S.issues[+x.dataset.ix].fixes[+x.dataset.fx]);
    if (m) return setMode('detail');
    if (o) { setMode('detail'); setSide(o.dataset.open); selectNearest(+o.dataset.sta); document.querySelector('.sec-card').scrollIntoView({ block: 'nearest' }); return; }
    if (g) { setMode('detail'); goIssue(S.issues[+g.dataset.go]); }
  });
  function setMode(mode, quiet) {
    S.mode = mode === 'detail' ? 'detail' : 'simple';
    $('app').classList.toggle('simple', S.mode === 'simple');
    document.querySelectorAll('.modeseg button').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode));
    try { localStorage.setItem(MODE_KEY, S.mode); } catch (_) { /* private mode */ }
    if (quiet || !S.model) return;
    if (S.mode === 'detail' && S.stale) { S.refit = true; renderAll(); }
    else if (S.mode === 'simple') renderSimple();
  }
  document.querySelector('.modeseg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });

  // ======================================================================
  // tabs
  // ======================================================================
  function setTab(t) {
    S.tab = t;
    document.querySelectorAll('.tabbar button').forEach(b => { b.classList.toggle('on', b.dataset.tab === t); b.setAttribute('aria-selected', b.dataset.tab === t); });
    document.querySelectorAll('.tabpane').forEach(p => { p.hidden = p.dataset.pane !== t; });
    renderTabs();
  }
  function renderTabs() {
    const bad = S.issues.filter(i => i.sev === 'bad').length;
    $('tabIssues').textContent = S.issues.filter(i => i.sev !== 'info').length || '';
    $('tabIssues').classList.toggle('bad', bad > 0);
    $('tabDitches').textContent = M.SIDES.reduce((a, s) => a + (S.model.reaches[s].runs || []).length, 0) || '';
    $('tabEdits').textContent = editCount() || '';
    if (S.tab === 'issues') drawIssues();
    if (S.tab === 'ditches') drawDitches();
    if (S.tab === 'reaches') drawReaches();
    if (S.tab === 'edits') drawEdits();
    if (S.tab === 'check') drawCheck();
  }
  document.querySelector('.tabbar').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if (b) setTab(b.dataset.tab); });

  // ---------- issues ----------
  function drawIssues() {
    const list = S.issues.filter(i => S.sevFilter === 'all' || i.sev === S.sevFilter);
    if (!S.issues.length) { $('issueList').innerHTML = '<div class="empty"><b>Nothing to flag.</b>Every ditch carries its design flow with freeboard and without eroding its lining, and detection is consistent from station to station.</div>'; return; }
    if (!list.length) { $('issueList').innerHTML = '<div class="empty">None of this kind.</div>'; return; }
    $('issueList').innerHTML = list.map(function (it) {
      const ix = S.issues.indexOf(it);
      const where = it.staTo != null ? sta(it.station, 0) + ' to ' + sta(it.staTo, 0) : sta(it.station, 0);
      const fx = (it.fixes || []).map((x, k) => x.kind === 'pick' ? '<button type="button" data-ix="' + ix + '" data-fx="' + k + '">' + esc(x.text) + '</button>' : '<button type="button" data-ix="' + ix + '" data-fx="' + k + '" title="Applies as your edit; Ctrl+Z undoes it">Try: ' + esc(x.text) + '</button>').join('');
      return '<div class="issue ' + it.sev + '"><span class="ico">' + (it.sev === 'bad' ? '!' : it.sev === 'warn' ? '?' : 'i') + '</span><span class="t">' + esc(it.title) + '</span><button type="button" class="btn small go" data-go="' + ix + '">' + esc(where) + ' ›</button><span class="d">' + esc(it.detail) + '</span>' + (fx ? '<div class="fx">' + fx + '</div>' : '') + '</div>';
    }).join('');
  }
  document.querySelector('.issue-filter').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-sev]'); if (!b) return;
    S.sevFilter = b.dataset.sev; this.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); drawIssues();
  });
  $('issueList').addEventListener('click', function (e) {
    const g = e.target.closest('[data-go]'), x = e.target.closest('[data-fx]');
    if (g) goIssue(S.issues[+g.dataset.go]);
    if (x) applyFix(S.issues[+x.dataset.ix], S.issues[+x.dataset.ix].fixes[+x.dataset.fx]);
  });
  function applyFix(it, fx) {
    if (!it || !fx) return;
    if (fx.kind === 'pick') { goIssue(it); S.pick = { side: S.side, a: null }; renderSection(); return; }
    const side = it.side;
    if (fx.kind === 'lining') {
      const run = (S.model.reaches[side].runs || []).find(r => r.id === it.ditch); if (!run) return;
      const key = M.rkey(side, run), dp = Object.assign({}, S.doc.ditchProps);
      dp[key] = Object.assign({}, dp[key], { lining: fx.lining });
      S.doc = Object.assign({}, S.doc, { ditchProps: dp });
      commit(run.name + ' lined: ' + M.LININGS[fx.lining].name);
      toast(run.name + ' now ' + M.LININGS[fx.lining].name.toLowerCase() + '. Ctrl+Z to undo.');
      return;
    }
    const field = fx.kind === 'widen' ? 'B' : 'Dd', val = fx.kind === 'widen' ? fx.B : fx.Dd;
    const hi = it.staTo != null ? it.staTo : it.station;
    let n = 0;
    S.model.results.forEach(function (res) {
      if (res.station < it.station - 1e-6 || res.station > hi + 1e-6) return;
      const d = res[side]; if (!d || d.none || d[field] >= val) return;
      const key = M.skey(res.station, side), ed = Object.assign({}, S.doc.edits[key]); ed[field] = val; setEdit(key, ed); n++;
    });
    if (!n) return toast('Nothing to change');
    commit(fx.text + ' (' + n + ' stations)');
    toast(fx.text + ' at ' + n + ' station' + (n === 1 ? '' : 's') + '. Shown in purple; Ctrl+Z to undo.');
  }

  // ---------- ditches ----------
  function nameInput(d) {
    return '<input type="text" class="dname" data-name="' + esc(d.key) + '" value="' + esc(d.customName) + '" placeholder="' + esc(M.ditchName(d.side, d.run)) + '" maxlength="60" aria-label="Name of ' + esc(d.name) + '" title="Type a name; leave blank for ' + esc(M.ditchName(d.side, d.run)) + '">';
  }
  function renameDitch(key, value) {
    const v = M.cleanName(value), dp = Object.assign({}, S.doc.ditchProps), cur = Object.assign({}, dp[key]);
    if ((cur.name || '') === v) return;
    if (v) cur.name = v; else delete cur.name;
    if (Object.keys(cur).length) dp[key] = cur; else delete dp[key];
    S.doc = Object.assign({}, S.doc, { ditchProps: dp });
    commit(v ? 'renamed ditch: ' + v : 'ditch name reset');
    toast(v ? 'Renamed to ' + v + '. It shows in the Excel, the report and the 3D view.' : 'Name reset');
  }
  function liningOptions(sel, withDefault) {
    return (withDefault ? '<option value="">Default (' + esc(M.LININGS[S.doc.settings.lining].name) + ')</option>' : '') + Object.keys(M.LININGS).map(k => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(M.LININGS[k].name + (M.LININGS[k].tp != null ? ' · τp ' + M.LININGS[k].tp.toFixed(2) : ' · rigid')) + '</option>').join('');
  }
  function drawDitches() {
    const st = S.doc.settings, run = st.flow === 'run';
    const STATUS = { ok: 'OK', freeboard: 'Low freeboard', over: 'Overflows', erodes: 'Erodes', noq: 'No Q' };
    let html = '<div class="wrapx"><table class="dtable"><thead><tr><th>Ditch</th><th>Stations</th><th class="n">Length</th><th>Drains to</th><th class="n">' + (run ? 'Q for ditch' : 'Q at outfall') + '</th><th>Lining</th><th class="n">n</th><th class="n">Max depth</th><th class="n">Min freeboard</th><th class="n">Max V</th><th class="n">Max τd</th><th class="n">Grade</th><th>Status</th></tr></thead><tbody>';
    for (const side of M.SIDES) {
      if (!hasSide(side)) continue;
      const sum = M.ditchSummary(S.model.reaches[side], side);
      html += '<tr class="grp"><td colspan="13">' + M.SIDE_NAME[side] + ' · ' + sum.length + (sum.length === 1 ? ' ditch' : ' ditches') + '</td></tr>';
      if (!sum.length) html += '<tr><td colspan="13" class="small">No reaches: fewer than two neighbouring stations with a ditch.</td></tr>';
      for (const d of sum) {
        const dp = S.doc.ditchProps[d.key] || {};
        const q = run ? '<input type="number" step="any" min="0" data-q="' + esc(d.key) + '" value="' + (S.doc.runQ[d.key] != null ? S.doc.runQ[d.key] : '') + '" placeholder="cfs" aria-label="Q for ' + esc(d.name) + '">' : fd(d.Qout, 1);
        html += '<tr data-key="' + esc(d.key) + '" data-side="' + side + '" data-out="' + d.outfall + '"><td>' + nameInput(d) + '</td><td>' + sta(d.from, 0) + ' – ' + sta(d.to, 0) + '</td><td class="n">' + fd(d.length, 0) + ' ft</td><td>' + esc((d.joins ? 'sag at ' : 'outfall ') + sta(d.outfall, 0)) + ' ' + (d.dir > 0 ? '→' : '←') + '</td><td class="n">' + q + '</td>' +
          '<td><select data-lin="' + esc(d.key) + '" aria-label="Lining for ' + esc(d.name) + '">' + liningOptions(dp.lining || '', true) + '</select></td>' +
          '<td class="n"><input type="number" step="0.001" min="0.005" data-n="' + esc(d.key) + '" value="' + (dp.n != null ? dp.n : '') + '" placeholder="' + fd(d.n, 3) + '" aria-label="Manning n for ' + esc(d.name) + '"></td>' +
          '<td class="n">' + fd(d.ymax, 2) + '</td><td class="n">' + fd(d.fbMin, 2) + '</td><td class="n">' + fd(d.Vmax, 1) + '</td><td class="n">' + fd(d.tauMax, 2) + '</td><td class="n">' + fd(d.gradeMin * 100, 2) + '–' + fd(d.gradeMax * 100, 2) + '%</td><td><span class="st ' + d.status + '">' + STATUS[d.status] + '</span></td></tr>';
      }
    }
    $('ditchList').innerHTML = html + '</tbody></table></div><p class="small">Ditches are split at each side\'s high and low points and drain one way. ' + (run ? 'Type each ditch\'s Q: every reach carries Q × (length drained)/(ditch length). ' : '') + 'Lining sets the permissible shear τp (TxDOT HDM Ch. 7 Sec. 3); concrete also sets n 0.013. Leave n blank to use the default. Click a row to open its outfall.</p>';
  }
  $('ditchList').addEventListener('change', e => ditchInput(e.target));
  function ditchInput(t) {
    if (t.dataset.name) return renameDitch(t.dataset.name, t.value);
    const key = t.dataset.q || t.dataset.lin || t.dataset.n; if (!key) return;
    const v = parseFloat(t.value);
    if (t.dataset.q) { const rq = Object.assign({}, S.doc.runQ); if (Number.isFinite(v) && v >= 0) rq[key] = v; else delete rq[key]; S.doc = Object.assign({}, S.doc, { runQ: rq }); commit('Q for ' + key); return; }
    const dp = Object.assign({}, S.doc.ditchProps), cur = Object.assign({}, dp[key]);
    if (t.dataset.lin) { if (t.value) cur.lining = t.value; else delete cur.lining; }
    if (t.dataset.n) { if (Number.isFinite(v) && v > 0) cur.n = v; else delete cur.n; }
    if (Object.keys(cur).length) dp[key] = cur; else delete dp[key];
    S.doc = Object.assign({}, S.doc, { ditchProps: dp });
    commit(t.dataset.lin ? 'lining' : 'n');
  }
  $('ditchList').addEventListener('click', function (e) {
    if (e.target.closest('input,select')) return;
    const tr = e.target.closest('tr[data-key]'); if (!tr) return;
    setSide(tr.dataset.side); selectNearest(+tr.dataset.out);
  });

  // ---------- reaches (template column order) ----------
  function drawReaches() {
    const list = S.model.reaches[S.side] || [], st = S.doc.settings;
    $('reachSideLabel').innerHTML = '<b>' + M.SIDE_NAME[S.side] + ' ditch line.</b> Switch with the Left / Median / Right tabs above the section.';
    const rat = st.flow === 'rational', byRun = st.flow === 'run';
    const storm = (st.storm || 'DESIGN').toUpperCase();
    const groups = [['FROM', 3], ['TO', 3], ['', 1], ['DITCH SECTION', 3], ['', 4], [storm + ' DESIGN COMPUTATION', 6], ['', 3]]
      .concat(rat ? [['RATIONAL', 4]] : [], byRun ? [['DITCH FLOW', 2]] : [], [['CHECKS', 5]]);
    const head = [['STATION', '(FT)'], ['OFFSET', '(FT)'], ['F.L. ELEV', '(FT)'], ['STATION', '(FT)'], ['OFFSET', '(FT)'], ['F.L. ELEV', '(FT)'], ['LENGTH', '(FT)'],
      ['LEFT S.S.', '(X:1)'], ['BOTTOM WIDTH', '(FT)'], ['RIGHT S.S.', '(X:1)'], ['GRADE OF DITCH SECTION', '(FT/FT)'], ['DITCH DEPTH', '(FT)'], ['DITCH TOP WIDTH', '(FT)'], ["MANNING'S N-VALUE", ''],
      ['FLOW DEPTH', '(FT)'], ['CROSS SECTIONAL AREA', '(SF)'], ['WETTED PERIMETER', '(FT)'], ['HYDRAULIC RADIUS', '(FT)'], ['VELOCITY', '(FT/S)'], ['VELOCITY HEAD', '(FT)'],
      ['DESIGN FLOW (' + storm + ')', '(CFS)'], ['FULL FLOW CAPACITY', '(CFS)'], ['COMMENTS', '']]
      .concat(rat ? [['C', ''], ['AREA', '(AC)'], ['ΣA', '(AC)'], ['ΣC·A', '']] : [], byRun ? [['Q ADDED', '(CFS)'], ['LENGTH DRAINED', '(FT)']] : [],
        [['CAPACITY', ''], ['FREEBOARD', '(FT)'], ['SHEAR τd', '(LB/SF)'], ['τp LINING', '(LB/SF)'], ['NOTES', '']]);
    const ncol = head.length;
    const sel = S.sections[S.sel].station;
    const offTxt = o => o == null ? '' : Math.abs(o).toFixed(2) + "' " + (o < 0 ? 'Lt' : 'Rt');
    const td = (v, cls) => '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</td>';
    const rowHtml = function (r) {
      const i = list.indexOf(r), g = Math.abs(r.grade), y = r.y, h = r.h;
      const lss = S.side === 'L' ? r.Z2 : r.Z1, rss = S.side === 'L' ? r.Z1 : r.Z2;
      const capOk = r.cap == null ? null : r.cap === 'OK';
      const inp = (k, v, d, ph) => '<td class="in"><input type="number" step="any" min="0" data-k="' + k + '" value="' + (r[k + 'in'] != null ? r[k + 'in'] : '') + '" placeholder="' + (v != null ? f(v, d) : ph) + '" aria-label="' + k + '"></td>';
      const lin = M.LININGS[r.lining];
      const cells = [
        td(sta(r.staFrom, 0), 'l'), td(offTxt(r.offFrom), 'l'), td(f(r.flFrom, 2)),
        td(sta(r.staTo, 0), 'l'), td(offTxt(r.offTo), 'l'), td(f(r.flTo, 2)),
        td(f(r.length, 2)), td(f(lss, 1)), td(f(r.B, 1)), td(f(rss, 1)),
        td(f(g * 100, 2) + '%', 'grade'), td(f(r.Dd, 2)), td(f(r.B + (r.Z1 + r.Z2) * r.Dd, 1)), td(f(r.n, 3)),
        td(f(y, 2), y != null ? 'depth' : ''), td(f(h && h.A, 2)), td(f(h && h.P, 2)), td(f(h && h.R, 2)), td(f(h && h.V, 2)), td(f(h && h.hv, 4)),
        td(f(r.Q, 1)), td(f(r.Qfull, 1), capOk == null ? '' : capOk ? 'ok' : 'bad'), td(lin ? lin.short : (r.n < 0.02 ? 'CONC' : 'GRASS'), 'l lining')
      ];
      if (rat) cells.push(inp('C', r.C, 2, 'C'), inp('A', r.A, 2, 'ac'), td(f(r.sumA, 2)), td(f(r.sumCA, 2)));
      if (byRun) cells.push(td(f(r.Qshare, 2)), td(f(r.cumL, 1)));
      cells.push(td(capOk == null ? '' : capOk ? 'OK' : 'OVER', capOk == null ? '' : capOk ? 'ok' : 'bad'), td(f(r.fb, 2), r.fbOk == null ? '' : r.fbOk ? 'ok' : 'warnc'),
        td(f(h && h.tau, 2), h ? (r.erodes ? 'bad' : 'ok') : ''), td(r.tp != null ? f(r.tp, 2) : 'rigid'),
        td(esc('flows ' + r.flow + (r.note ? '; ' + r.note : '')), 'note'));
      return '<tr data-i="' + i + '" data-st="' + r.staFrom + '"' + (r.staFrom === sel ? ' class="sel"' : '') + '>' + cells.join('') + '</tr>';
    };
    const parts = [];
    for (const run of list.runs || []) {
      let txt = M.ditchName(S.side, run) + ': ' + sta(run.from) + ' to ' + sta(run.to) + ', flows ' + (run.dir > 0 ? 'up-station' : 'down-station') + ' to ' + run.outfallType + ' at ' + sta(run.outfall);
      if (rat && run.Qout != null) txt += ' · ΣA ' + f(run.sumA, 2) + ' ac, Q at outfall ' + f(run.Qout, 1) + ' cfs';
      if (byRun) txt += ' · ' + f(run.length, 0) + ' ft' + (run.Qtotal != null ? ', Q ' + f(run.Qtotal, 1) + ' cfs' : ', no Q typed yet (Ditches tab)');
      parts.push('<tr class="runhead"><td class="l" colspan="' + ncol + '">' + esc(txt) + '</td></tr>');
      for (const r of run.reaches) parts.push(rowHtml(r));
    }
    $('reachTable').innerHTML = '<thead><tr class="grp">' + groups.map(gp => '<th colspan="' + gp[1] + '">' + esc(gp[0]) + '</th>').join('') + '</tr><tr>' +
      head.map(h => '<th>' + esc(h[0]) + '<span class="unit">' + esc(h[1]) + '</span></th>').join('') + '</tr></thead><tbody>' +
      (parts.join('') || '<tr><td class="l" colspan="' + ncol + '">No reaches on this side: fewer than two consecutive stations with a ditch.</td></tr>') + '</tbody>';
  }
  $('reachTable').addEventListener('change', function (e) {
    const inp = e.target.closest('input[data-k]'); if (!inp) return;
    const r = S.model.reaches[S.side][+inp.closest('tr').dataset.i];
    const k = M.okey(r), v = parseFloat(inp.value), ri = Object.assign({}, S.doc.reachIn), o = Object.assign({}, ri[k]);
    o[inp.dataset.k] = Number.isFinite(v) ? v : null;
    if (o.C == null && o.A == null) delete ri[k]; else ri[k] = o;
    S.doc = Object.assign({}, S.doc, { reachIn: ri });
    commit((inp.dataset.k === 'C' ? 'C' : 'area') + ' at ' + sta(r.staFrom));
  });
  $('reachTable').addEventListener('click', function (e) {
    if (e.target.closest('input')) return;
    const tr = e.target.closest('tr[data-i]'); if (!tr) return;
    selectNearest(+tr.dataset.st);
  });

  // ---------- edits ----------
  function editCount() { return Object.keys(S.doc.edits).length + Object.keys(S.doc.ditchProps).length + Object.keys(S.doc.reachIn).length + Object.keys(S.doc.runQ).length; }
  function drawEdits() {
    const rows = [];
    const NAMES = { fl: 'flowline', B: 'bottom width', Zfore: 'Z1', Zback: 'Z2', Dd: 'depth' };
    Object.keys(S.doc.edits).sort((a, b) => parseFloat(a.slice(2)) - parseFloat(b.slice(2))).forEach(function (k) {
      const e = S.doc.edits[k], side = k[0], st = parseFloat(k.slice(2));
      const what = e.exclude ? 'left out' : (e.pick ? 'edges picked at ' + e.pick.map(v => v.toFixed(1)).join(' / ') + (Object.keys(e).length > 1 ? '; ' : '') : '') + M.EDIT_FIELDS.filter(x => Number.isFinite(e[x])).map(x => NAMES[x] + ' ' + e[x]).join(', ');
      rows.push('<tr><td><button type="button" class="linkish" data-go="' + st + '" data-side="' + side + '">' + sta(st) + '</button></td><td>' + M.SIDE_NAME[side] + '</td><td>' + esc(what) + '</td><td><button type="button" data-rev="e" data-k="' + esc(k) + '">Revert</button></td></tr>');
    });
    Object.keys(S.doc.ditchProps).forEach(function (k) {
      const e = S.doc.ditchProps[k], side = k[0], parts = k.split(':');
      rows.push('<tr><td>' + sta(+parts[1], 0) + '–' + sta(+parts[2], 0) + '</td><td>' + M.SIDE_NAME[side] + ' ditch</td><td>' + esc([e.name ? 'named “' + e.name + '”' : '', e.lining ? M.LININGS[e.lining].name : '', e.n != null ? 'n ' + e.n : ''].filter(Boolean).join(', ')) + '</td><td><button type="button" data-rev="d" data-k="' + esc(k) + '">Revert</button></td></tr>');
    });
    Object.keys(S.doc.runQ).forEach(function (k) {
      const parts = k.split(':');
      rows.push('<tr><td>' + sta(+parts[1], 0) + '–' + sta(+parts[2], 0) + '</td><td>' + M.SIDE_NAME[k[0]] + ' ditch</td><td>Q ' + S.doc.runQ[k] + ' cfs</td><td><button type="button" data-rev="q" data-k="' + esc(k) + '">Remove</button></td></tr>');
    });
    Object.keys(S.doc.reachIn).forEach(function (k) {
      const e = S.doc.reachIn[k], parts = k.split(':');
      rows.push('<tr><td>' + sta(+parts[1]) + '</td><td>' + M.SIDE_NAME[parts[0]] + ' reach</td><td>' + esc([e.C != null ? 'C ' + e.C : '', e.A != null ? 'area ' + e.A + ' ac' : ''].filter(Boolean).join(', ')) + '</td><td><button type="button" data-rev="r" data-k="' + esc(k) + '">Revert</button></td></tr>');
    });
    $('editList').innerHTML = rows.length ? '<div class="wrapx"><table class="etable"><thead><tr><th>Where</th><th>Line</th><th>Your change</th><th></th></tr></thead><tbody>' + rows.join('') + '</tbody></table></div><p class="small">Edits are saved with the project and listed in the Excel and the report, so a checker can see what was changed by hand. <button type="button" class="btn small" id="revertAll">Revert all</button></p>'
      : '<div class="empty">No edits. Everything comes straight from the report. Change a value in the section inspector, pick ditch edges, or try a fix from Issues.</div>';
  }
  $('editList').addEventListener('click', function (e) {
    const g = e.target.closest('[data-go]'), b = e.target.closest('[data-rev]');
    if (e.target.id === 'revertAll') { S.doc = Object.assign({}, S.doc, { edits: {}, ditchProps: {}, runQ: {}, reachIn: {} }); commit('revert all edits'); toast('All edits reverted. Ctrl+Z brings them back.'); return; }
    if (g) { setSide(g.dataset.side); selectNearest(+g.dataset.go); return; }
    if (!b) return;
    const map = { e: 'edits', d: 'ditchProps', q: 'runQ', r: 'reachIn' }[b.dataset.rev], o = Object.assign({}, S.doc[map]);
    delete o[b.dataset.k]; S.doc = Object.assign({}, S.doc); S.doc[map] = o; commit('revert ' + b.dataset.k);
  });

  // ---------- import check ----------
  function drawCheck() {
    const d = Rv.diagnose({ format: S.format, sections: S.sections, warnings: S.warnings }, S.model, { ms: S.parseMs });
    $('checkList').innerHTML = d.lines.map(l => '<li class="' + l.level + '"><span>' + esc(l.text) + '</span></li>').join('');
  }

  // ======================================================================
  // settings drawer
  // ======================================================================
  $('liningSel').innerHTML = liningOptions('grassC', false);
  const getPath = (o, p) => p.split('.').reduce((a, k) => a == null ? a : a[k], o);
  function syncSettingsForm() {
    const st = S.doc ? S.doc.settings : M.settingsWith(lastSettings());
    document.querySelectorAll('[data-set]').forEach(el => { const v = getPath(st, el.dataset.set); el.value = v == null ? '' : v; });
    document.querySelectorAll('#settings [data-flow]').forEach(el => { el.hidden = el.dataset.flow !== st.flow; });
  }
  $('settings').addEventListener('change', function (e) {
    const el = e.target.closest('[data-set]'); if (!el || !S.doc) return;
    const path = el.dataset.set.split('.'), st = JSON.parse(JSON.stringify(S.doc.settings));
    let v = el.value;
    if (el.type === 'number') { v = parseFloat(v); if (!Number.isFinite(v)) v = path[0] === 'rat' || path[0] === 'Q' ? null : M.DEFAULT_SETTINGS[path[0]]; }
    if (path.length === 2) st[path[0]][path[1]] = v; else st[path[0]] = v;
    S.doc = Object.assign({}, S.doc, { settings: st });
    document.querySelectorAll('#settings [data-flow]').forEach(x => { x.hidden = x.dataset.flow !== st.flow; });
    commit('setting ' + el.dataset.set);
  });
  function openSettings() { $('settings').hidden = false; $('settings').querySelector('.drawer-box').focus(); }
  function closeSettings() { $('settings').hidden = true; }
  $('settingsBtn').addEventListener('click', openSettings);
  $('settings').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSettings(); });

  // ======================================================================
  // export
  // ======================================================================
  function download(bytes, name, type) {
    const blob = bytes instanceof Blob ? bytes : new Blob([bytes], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  }
  const baseName = () => (S.proj.name || S.proj.file || 'cross-sections').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]+/g, '_');
  function exportXlsx() {
    const st = S.doc.settings;
    const bytes = R.build({ sections: S.sections, results: S.model.results, reachesL: S.model.reaches.L, reachesR: S.model.reaches.R, reachesM: S.model.reaches.M,
      issues: S.issues, edits: S.doc, meta: { project: S.proj.name, file: S.proj.file, n: st.n, storm: st.storm, date: new Date().toLocaleString(), flow: st.flow, rat: st.rat, fb: st.fb } });
    download(bytes, baseName() + '-ditch-hydraulics.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    toast('Excel saved');
  }
  function exportPdf() {
    const html = window.XSPrint.build({ proj: S.proj, sections: S.sections, model: S.model, issues: S.issues, doc: S.doc, format: S.format, warnings: S.warnings, date: new Date() });
    const w = window.open('', '_blank');
    if (!w) { download(new Blob([html], { type: 'text/html' }), baseName() + '-ditch-report.html'); toast('Pop-ups are blocked: the report was saved as HTML. Open it and print to PDF.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
    setTimeout(() => { try { w.focus(); w.print(); } catch (_) { /* user prints */ } }, 400);
  }
  function exportProject() {
    download(new Blob([PJ.toFile({ name: S.proj.name, file: S.proj.file, format: S.proj.format, warnings: S.warnings, sections: S.sections, doc: S.doc })], { type: 'application/json' }), baseName() + '.xsditch', 'application/json');
    toast('Project file saved');
  }
  function toDitchTable() {
    const list = S.model.reaches[S.side];
    if (!list.length) return toast('No reaches on the ' + M.SIDE_NAME[S.side].toLowerCase() + ' line to send');
    const name = M.SIDE_NAME[S.side];
    let existing = null;
    try { existing = JSON.parse(localStorage.getItem('ditch-table-v1') || 'null'); } catch (_) { /* ignore */ }
    if (existing && existing.rows && existing.rows.length && !DTM.isTableEmpty(existing.rows) &&
      !confirm('Replace the ' + existing.rows.length + ' rows now in Ditch Table with ' + list.length + ' ' + name.toLowerCase() + ' ditch reaches?')) return;
    const rows = list.map(function (r) {
      const row = Object.assign(DTM.emptyRow(), {
        staFrom: P.formatStation(r.staFrom, 0), staTo: P.formatStation(r.staTo, 0), offFrom: '', offTo: '',
        flFrom: +r.flFrom.toFixed(3), flTo: +r.flTo.toFixed(3), length: +r.length.toFixed(2),
        Z1: +r.Z1.toFixed(2), B: +r.B.toFixed(2), Z2: +r.Z2.toFixed(2), Dd: +r.Dd.toFixed(2), n: r.n,
        Q: r.Q > 0 ? r.Q : null, comment: (r.runName || name + ' ditch ' + r.run) + ' from ORD XS' + (r.note ? ' — ' + r.note : '')
      });
      if (r.grade < 0) { row.grade = Math.abs(r.grade); row.gradeOverride = true; }
      let out = DTM.computeRow(row);
      if (out.Q > 0) out = DTM.goalSeekRow(out);
      return out;
    });
    try { localStorage.setItem('ditch-table-v1', JSON.stringify({ stormLabel: S.doc.settings.storm || '5-YR', chainQn: false, rows })); } catch (e) { return toast('Could not save to Ditch Table: ' + e.message); }
    location.href = '../ditch-table/index.html';
  }
  function closeProject() { S.proj = null; S.model = null; $('app').hidden = true; $('start').hidden = false; $('banner').hidden = true; document.title = 'XS Ditch – ORD cross sections to ditch hydraulics'; showRecent(); }
  const menu = $('exportMenu');
  $('exportBtn').addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; $('exportBtn').setAttribute('aria-expanded', !menu.hidden); if (!menu.hidden) menu.querySelector('button').focus(); });
  document.addEventListener('click', e => { if (!e.target.closest('.menu')) menu.hidden = true; });
  menu.addEventListener('click', function (e) {
    const b = e.target.closest('[data-act]'); if (!b) return; menu.hidden = true;
    ({ xlsx: exportXlsx, pdf: exportPdf, project: exportProject, ditchtable: toDitchTable, close: closeProject })[b.dataset.act]();
  });

  // ======================================================================
  // wiring
  // ======================================================================
  $('fileInput').addEventListener('change', e => { readFile(e.target.files[0]); e.target.value = ''; });
  let dragDepth = 0;
  document.addEventListener('dragenter', e => { if (e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') >= 0) { dragDepth++; document.body.classList.add('dragging'); } });
  document.addEventListener('dragover', e => { e.preventDefault(); });
  document.addEventListener('dragleave', () => { dragDepth = Math.max(0, dragDepth - 1); if (!dragDepth) document.body.classList.remove('dragging'); });
  document.addEventListener('drop', e => { e.preventDefault(); dragDepth = 0; document.body.classList.remove('dragging'); const fl = e.dataTransfer && e.dataTransfer.files[0]; if (fl) readFile(fl); });
  $('loadExample').addEventListener('click', function () {
    const st = M.settingsWith(lastSettings());
    if (st.flow === 'rational') { if (st.rat.i == null) st.rat.i = 6; if (st.rat.aPer100 == null) st.rat.aPer100 = 0.5; }
    const t0 = performance.now(), res = P.parseReport(window.XSExample.inroadsXml({ median: true }), 'example-divided-highway.xml');
    startProject({ id: PJ.newId(), name: 'Example divided highway', file: 'example-divided-highway.xml', format: res.format, warnings: res.warnings, sections: res.sections, doc: blankDoc(st) }, performance.now() - t0, true);
  });
  $('projName').addEventListener('change', function () { if (S.proj) { S.proj.name = this.value.trim(); renderTop(); save(); } });
  $('rail').addEventListener('click', e => { const r = e.target.closest('.rail-row'); if (r) select(+r.dataset.i); });
  document.querySelector('.rail-head .seg').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-filter]'); if (!b) return;
    S.railFilter = b.dataset.filter; this.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderRail();
  });
  $('prevSta').addEventListener('click', () => select(S.sel - 1));
  $('nextSta').addEventListener('click', () => select(S.sel + 1));
  document.querySelector('.sidetabs').addEventListener('click', e => { const b = e.target.closest('button[data-side]'); if (b) setSide(b.dataset.side); });
  $('healthBtn').addEventListener('click', () => { if (S.mode === 'simple') return $('svFix').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); setTab('issues'); document.querySelector('.tabs-card').scrollIntoView({ behavior: 'smooth' }); });
  $('undoBtn').addEventListener('click', undo); $('redoBtn').addEventListener('click', redo);
  ['vex', 'lex'].forEach(id => $(id).addEventListener('input', () => { $(id + 'Out').textContent = $(id).value; if (S.model) render3D(); }));
  document.querySelector('.viewbtns').addEventListener('click', function (e) {
    const b = e.target.closest('button[data-view]'); if (!b || !window.XS3D) return;
    this.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); window.XS3D.view(b.dataset.view);
  });
  ['showSurf', 'follow'].forEach(id => $(id).addEventListener('change', () => { if (S.model) render3D(); }));
  window.addEventListener('xs3d-ready', () => { if (!S.model) return; S.refit = true; if (S.mode === 'simple') S.stale = true; else render3D(); });
  window.addEventListener('xs3d-failed', () => { $('view3d').innerHTML = '<p class="placeholder">The 3D view needs WebGL and the page served over http(s). Everything else works without it.</p>'; });
  let rsT = 0;
  window.addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(() => { if (S.model && S.mode !== 'simple') renderProfile(); }, 150); });

  document.addEventListener('keydown', function (e) {
    if (!S.model || $('app').hidden) return;
    const typing = /input|textarea|select/i.test(e.target.tagName);
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z') && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && !e.altKey && (e.key === 'y' || e.key === 'Y') && !typing) { e.preventDefault(); redo(); return; }
    if (mod && (e.key === 's' || e.key === 'S')) { e.preventDefault(); exportProject(); return; }
    if (e.key === 'Escape') { if (!$('settings').hidden) closeSettings(); else if (S.pick) { S.pick = null; renderSection(); } menu.hidden = true; return; }
    if (typing || mod || e.altKey || !$('settings').hidden || S.mode === 'simple') return;
    const k = e.key;
    if (k === 'ArrowLeft' || k === 'k' || k === 'K') { select(S.sel - 1); e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'j' || k === 'J') { select(S.sel + 1); e.preventDefault(); }
    else if (k === 'Home') { select(0); e.preventDefault(); }
    else if (k === 'End') { select(S.sections.length - 1); e.preventDefault(); }
    else if (k === 'n') nextFlag(1);
    else if (k === 'N') nextFlag(-1);
    else if (k === '1') setSide('L'); else if (k === '2') setSide(hasSide('M') ? 'M' : 'R'); else if (k === '3') setSide('R');
    else if (k === 'p' || k === 'P') startPick();
    else if (k === 'x' || k === 'X') { const key = M.skey(S.sections[S.sel].station, S.side); const d = S.model.results[S.sel][S.side]; if (d && !d.none) { setEdit(key, { exclude: true }); commit('left out'); toast('Left out ' + M.SIDE_NAME[S.side] + ' at ' + sta(S.sections[S.sel].station) + '. Ctrl+Z to undo.'); } }
  });

  showRecent();
  syncSettingsForm();
  window.XSApp = { S, select, setSide, applyFix, undo, redo, commit, startProject, setMode, renameDitch };
})();
