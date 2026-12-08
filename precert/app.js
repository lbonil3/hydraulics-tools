/* TxDOT Precertification helper — UI. Vanilla JS, data in localStorage only (precert.data.v1). */
(function () {
  'use strict';
  var M = window.PCM, UIKEY = 'precert.ui.v1';
  var C = null, IX = {}, st = load(), ui = loadUI();
  var $ = function (s) { return document.querySelector(s); };

  function h(tag, attrs) {
    var el = document.createElement(tag), kids = [].slice.call(arguments, 2);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k]; if (v == null || v === false) return;
      if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else if (k === 'value') el.value = v;
      else if (k === 'checked') el.checked = !!v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    (function add(list) { list.forEach(function (c) { if (c == null || c === false) return; if (Array.isArray(c)) add(c); else el.append(c.nodeType ? c : String(c)); }); })(kids);
    return el;
  }
  function load() { try { var r = localStorage.getItem(M.KEY); if (r) return M.normalize(JSON.parse(r)); } catch (e) { /* fall through */ } return M.newState(); }
  function loadUI() { var u = {}; try { u = JSON.parse(localStorage.getItem(UIKEY) || '{}') || {}; } catch (e) { u = {}; } return Object.assign({ tab: 'profile', theme: 'light', hydroOnly: true, q: '', cat: '', keys: false }, u); }
  function saveUI() { try { localStorage.setItem(UIKEY, JSON.stringify(ui)); } catch (e) { /* private mode */ } }
  var saveT = null;
  function save() { clearTimeout(saveT); var sv = $('#saved'); sv.textContent = 'Saving…'; sv.className = 'saved busy'; saveT = setTimeout(function () { try { localStorage.setItem(M.KEY, JSON.stringify(st)); sv.textContent = '✓ Saved on this device ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); sv.className = 'saved done'; } catch (e) { toast('Could not save on this device (storage full or private mode).'); } }, 150); }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 3200); }
  /* day / night follows the suite theme switch (ui/shell.js); the menu item flips it */
  function scheme() { return document.documentElement.getAttribute('data-ht-scheme') === 'dark' ? 'dark' : 'light'; }
  function applyTheme() { $('#themeBtn').textContent = scheme() === 'dark' ? 'Day mode (light)' : 'Night mode (dark)'; }

  /* ---------- small widgets ---------- */
  function field(label, obj, key, opts) {
    opts = opts || {};
    var id = 'f-' + (opts.id || key) + '-' + (obj.id || 'p');
    var attrs = { id: id, placeholder: opts.ph || '', title: opts.title || null };
    var inp = opts.area ? h('textarea', Object.assign({ rows: opts.rows || 3 }, attrs)) : h('input', Object.assign({ type: opts.type || 'text', inputmode: opts.mode || null, autocomplete: opts.list ? 'on' : 'off', list: opts.list || null }, attrs));
    inp.value = obj[key] || '';
    var markNeed = function () { if (opts.req) inp.classList.toggle('need', !String(inp.value).trim() && profileTouched()); };
    inp.addEventListener('input', function () { obj[key] = inp.value; save(); markNeed(); if (opts.onInput) opts.onInput(inp.value, inp); paintStatus(); });
    markNeed();
    return h('label', { class: 'f' + (opts.wide ? ' wide' : '') }, h('span', {}, label), inp, opts.hint ? h('small', { class: 'muted' }, opts.hint) : null);
  }
  function profileTouched() {
    var P = st.profile;
    return ['first', 'last', 'firm', 'firmSeq'].some(function (k) { return String(P[k] || '').trim(); });
  }
  function bar(pct, label) { return h('span', { class: 'meter', role: 'img', 'aria-label': label || (pct + '%') }, h('i', { class: 'w' + Math.round(pct / 10) * 10 })); }
  function copy(text, what) {
    var done = function () { toast((what || 'Text') + ' copied.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, fb);
    fb();
    function fb() { var ta = h('textarea', { class: 'offscreen', 'aria-hidden': 'true' }); ta.value = text; document.body.append(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed — select the text and copy it.'); } ta.remove(); }
  }
  function download(name, text, type) { var a = h('a', { download: name }), u = URL.createObjectURL(new Blob([text], { type: type })); a.href = u; document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); }
  function catLabel(code) { var c = IX[code]; return code + (c ? ' ' + c.name : ''); }
  function catSelect(id, onPick, onlyTargets) {
    var s = h('select', { id: id, 'aria-label': 'Work category' }, h('option', { value: '' }, onlyTargets ? 'Pick any category…' : 'Choose a work category…'));
    var codes = onlyTargets && st.targets.length ? st.targets : C.categories.map(function (c) { return c.code; });
    if (onlyTargets && st.targets.length) s.append(h('optgroup', { label: 'My categories' }, st.targets.map(function (k) { return h('option', { value: k }, catLabel(k)); })));
    C.groups.forEach(function (g) { var cs = C.categories.filter(function (c) { return c.group === g.group; }); s.append(h('optgroup', { label: 'Group ' + g.group + ' ' + g.name }, cs.map(function (c) { return h('option', { value: c.code }, c.code + ' ' + c.name); }))); });
    void codes;
    s.addEventListener('change', function () { if (s.value) onPick(s.value); });
    var filter = h('input', { type: 'search', class: 'catfilter', placeholder: 'Filter by name or code', 'aria-label': 'Filter work categories', autocomplete: 'off' });
    filter.addEventListener('input', function () {
      var q = filter.value.toLowerCase();
      [].forEach.call(s.options, function (o) { if (!o.value) { o.hidden = false; return; } o.hidden = !!(q && o.textContent.toLowerCase().indexOf(q) < 0); });
      [].forEach.call(s.querySelectorAll('optgroup'), function (g) { g.hidden = ![].some.call(g.querySelectorAll('option'), function (o) { return !o.hidden; }); });
    });
    filter.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); s.focus(); } });
    return h('div', { class: 'catpick' }, h('span', { class: 'muted' }, onlyTargets && st.targets.length ? 'Or add a category that is not on your list (it is added to your list too)' : 'Add a work category to this project'), filter, s);
  }


  /* ---------- v1.1 example mode (fictional data; real data is backed up first) ---------- */
  function backupRaw() { try { return localStorage.getItem(M.PRE_EXAMPLE_KEY); } catch (e) { return null; } }
  function persistNow() { clearTimeout(saveT); try { localStorage.setItem(M.KEY, JSON.stringify(st)); } catch (e) { toast('Could not save on this device.'); } }
  function loadExample() {
    if (M.isExampleState(st)) { toast('The example is already loaded.'); return; }
    if (M.hasRealData(st)) {
      if (!confirm('Load the fictional example? Your current data is saved first as a backup on this device (' + M.PRE_EXAMPLE_KEY + ') and you can restore it with "Restore my data" or "Clear example".')) return;
      try { localStorage.setItem(M.PRE_EXAMPLE_KEY, JSON.stringify(st)); } catch (e) { toast('Could not back up your data — example not loaded.'); return; }
    }
    st = M.exampleState(); persistNow(); ui.tab = ui.tab === 'sources' ? 'profile' : ui.tab; saveUI(); render(); toast('Example loaded — fictional data, replace with your own.');
  }
  function mergeBack(base, extra) {
    var ids = {}; base.projects.forEach(function (p) { ids[p.id] = 1; });
    extra.projects.forEach(function (p) { if (!ids[p.id]) base.projects.push(p); });
    ['degrees', 'certs'].forEach(function (k) { var have = {}; base[k].forEach(function (x) { have[x.id] = 1; }); extra[k].forEach(function (x) { if (!have[x.id]) base[k].push(x); }); });
    extra.targets.forEach(function (c) { if (base.targets.indexOf(c) < 0) base.targets.push(c); });
    return base;
  }
  function clearEx() {
    var raw = backupRaw(), cleared = M.clearExample(st), kept = cleared.projects.length;
    if (!confirm('Remove the example records?' + (raw ? ' Your backed-up data comes back.' : '') + (kept ? ' Records you added yourself stay.' : ''))) return;
    if (raw) { try { st = mergeBack(M.normalize(JSON.parse(raw)), cleared); } catch (e) { st = cleared; } localStorage.removeItem(M.PRE_EXAMPLE_KEY); } else st = cleared;
    persistNow(); render(); toast('Example cleared.');
  }
  function restoreMine() {
    var raw = backupRaw(); if (!raw) return;
    if (!confirm('Restore your data from before the example? The example (and anything typed into it) is replaced.')) return;
    try { st = M.normalize(JSON.parse(raw)); } catch (e) { toast('Backup could not be read.'); return; }
    localStorage.removeItem(M.PRE_EXAMPLE_KEY); persistNow(); render(); toast('Your data is restored.');
  }
  function exampleChrome() {
    var on = M.isExampleState(st), b = $('#exBanner');
    b.hidden = !on; $('#exRestore').hidden = !backupRaw(); document.body.classList.toggle('isex', on);
    var eb = $('#exBtn'); eb.textContent = on ? 'Clear example' : 'Load example'; eb.dataset.mode = on ? 'clear' : 'load';
  }
  function exampleCard() {
    if (M.isExampleState(st) || M.hasRealData(st)) return null;
    return h('section', { class: 'card excard', id: 'exStart' }, h('div', {}, h('h2', {}, 'New here? Start from a filled-in example'), h('p', { class: 'muted' }, 'Loads a fictional engineer, firm, and three drainage projects so you can click through coverage, readiness, and the form. Nothing in it is real experience. Clear it before you enter your own.')),
      h('button', { type: 'button', class: 'btn', id: 'exLoad2', onclick: loadExample }, 'Load example'));
  }
  function useTbpe() {
    var P = st.profile;
    if (String(P.peAgency || '').trim() && P.peAgency !== 'TBPELS' && !confirm('Replace the issuing agency with TBPELS?')) return;
    P.peAgency = 'TBPELS';
    if (!String(P.peState || '').trim()) P.peState = 'TX';
    save(); render(); toast('Issuing agency set to TBPELS. Add your license number yourself.');
  }
  function reqDoneCount() {
    var P = st.profile, n = ['first', 'last', 'firm', 'firmSeq', 'employment'].filter(function (k) { return String(P[k] || '').trim(); }).length + (st.targets.length ? 1 : 0);
    return { done: n, total: 6 };
  }
  function reqRing(it) { var r = PCV.ring(it.done, it.total, it.done + '/' + it.total, null, it.done + ' of ' + it.total + ' required items filled'); r.id = 'reqRing'; return r; }
  function reqItems() {
    var P = st.profile, rows = [['first', 'First name', 'f-first-p'], ['last', 'Last name', 'f-last-p'], ['firm', 'Firm name', 'f-firm-p'], ['firmSeq', 'Firm sequence number', 'f-firmSeq-p'], ['employment', 'Employment status', 'f-employment-p']];
    var list = rows.map(function (r) {
      var ok = !!String(P[r[0]] || '').trim();
      return h('li', { class: ok ? 'ok' : 'gap', 'data-req': r[0], 'data-label': r[1] }, h('button', { type: 'button', class: 'linkish', onclick: function () { var el = document.getElementById(r[2]); if (!el) return; el.scrollIntoView({ block: 'center' }); try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1600); } }, h('b', { class: 'rk' }, (ok ? '✓ ' : '○ ') + r[1])));
    });
    var n = st.targets.length;
    list.push(h('li', { class: n ? 'ok' : 'gap' }, h('button', { type: 'button', class: 'linkish', onclick: function () { goTo('cats', { focus: 'catQ' }); } }, h('b', { class: 'rk' }, (n ? '✓ ' : '○ ') + 'At least one work category' + (n ? ' (' + n + ')' : '')))));
    return list;
  }

  /* ---------- 1. profile ---------- */
  function renderProfile() {
    var P = st.profile, ssnW = h('p', { class: 'warn', id: 'ssnWarn', hidden: !M.looksLikeSSN(P.personnelNo) }, '⚠ This looks like a Social Security number. Use the employee number your firm assigns, never an SSN.');
    return h('div', { class: 'split' },
      h('div', { class: 'splitmain' },
        h('section', { class: 'card' }, h('h2', {}, 'Employee'),
          h('p', { class: 'lead muted' }, 'These match the TxDOT form. A star (*) is required on that form. Nothing you type is sent to TxDOT.'),
          h('div', { class: 'grid' }, field('First name *', P, 'first', { req: true }), field('Middle name', P, 'middle'), field('Last name *', P, 'last', { req: true }), field('Firm name *', P, 'firm', { req: true }),
            field('Firm sequence number *', P, 'firmSeq', { mode: 'numeric', req: true, hint: 'The number TxDOT assigned your firm in CCIS. Not a tax ID.' }),
            field('Branch number', P, 'branch', { hint: 'Only if your firm has more than one office in CCIS.' }),
            field('Field of expertise', P, 'expertise', { ph: 'e.g. engineer', list: 'expertiseList' }),
            field('Employment status *', P, 'employment', { req: true, list: 'empList', hint: 'CCIS records current staff as Employed. You can type another status.' }),
            field('Employee sequence number (if unknown, leave blank)', P, 'employeeSeq', { id: 'empSeq', hint: 'On the employee record in CCIS. Leave blank until you have it.' }),
            field('Employee personnel number (assigned by your firm)', P, 'personnelNo', { id: 'pno', hint: 'Do NOT enter a Social Security number.', onInput: function (v) { ssnW.hidden = !M.looksLikeSSN(v); } }),
            h('label', { class: 'chk full' }, h('input', { type: 'checkbox', id: 'formerTx', checked: P.formerTxdot, onchange: function (e) { P.formerTxdot = e.target.checked; save(); } }), 'Former TxDOT employee')),
          h('p', { class: 'warn soft' }, '⚠ Never enter your SSN anywhere in this tool. TxDOT asks for a personnel number assigned within your firm.'), ssnW),
        h('section', { class: 'card' }, h('h2', {}, 'Licensure'),
          h('div', { class: 'grid' }, field('P.E. license number', P, 'peNumber'), field('State', P, 'peState'), field('Issue date', P, 'peDate', { type: 'date' }), field('Issuing agency', P, 'peAgency', { id: 'peAgency', ph: 'TBPELS for a Texas license' })),
          h('p', { class: 'muted' }, 'In CCIS a license is entered as a certification (type Professional Engineer, code 100000, issuing agency e.g. TBPELS).'),
          h('button', { type: 'button', class: 'btn ghost sm', id: 'useTbpe', onclick: useTbpe }, 'Use TBPELS for the issuing agency')),
        listCard('Degrees', st.degrees, function () { return { id: M.uid(), type: '', field: '', school: '', date: '' }; }, function (d) { return [field('Degree type', d, 'type', { ph: 'B.S., M.S.' }), field('Field', d, 'field', { ph: 'Civil engineering' }), field('School', d, 'school'), field('Date', d, 'date', { type: 'date' })]; }, 'addDegree'),
        listCard('Certifications and training', st.certs, function () { return { id: M.uid(), kind: 'cert', type: '', code: '', number: '', agency: '', issue: '', exp: '', completion: '', category: '', note: '', degreeType: '', trainingType: '', trainingDate: '' }; }, certFields, 'addCert',
          h('p', { class: 'muted' }, 'Training certificates must be uploaded in CCIS for work categories ' + M.TRAINING_UPLOAD.join(', ') + ' — each as a separate PDF named Last.First.category.YYYY-MM-DD.PDF. This tool does not store files; keep the PDFs on your device.'))),
      h('aside', { class: 'card stick side', id: 'profileSide' }, exampleCard(),
        h('h2', {}, 'Required on the form'),
        h('div', { class: 'pc-reqhead' }, reqRing(reqDoneCount()), h('p', { class: 'muted' }, 'The TxDOT form stays incomplete until these are filled. Choose one to jump to the field.')),
        h('ul', { class: 'reqlist', id: 'reqList' }, reqItems())));
  }
  function certFields(c) {
    var fn = h('p', { class: 'muted fname' });
    var upd = function () { fn.textContent = c.kind === 'training' && c.category ? 'PDF name for CCIS: ' + M.certFileName(st, c) + (M.needsTraining(c.category) ? '' : ' (this category does not require a training upload — do not upload unrequired certificates)') : ''; };
    var kind = h('select', { 'aria-label': 'Kind', onchange: function (e) { c.kind = e.target.value; save(); upd(); } }, h('option', { value: 'cert' }, 'Certification'), h('option', { value: 'license' }, 'License'), h('option', { value: 'training' }, 'Required training'));
    kind.value = c.kind;
    var cat = h('select', { 'aria-label': 'Work category', onchange: function (e) { c.category = e.target.value; save(); upd(); } }, h('option', { value: '' }, '—'), M.TRAINING_UPLOAD.map(function (k) { return h('option', { value: k }, '⚑ ' + catLabel(k)); }));
    cat.value = c.category; upd();
    return [h('label', { class: 'f' }, h('span', {}, 'Kind'), kind), field('Type', c, 'type', { ph: 'P.E., CFM, NHI 130055…' }), field('Number', c, 'number'), field('Issuing agency', c, 'agency', { ph: 'TBPELS, ASFPM, NHI' }),
      field('Issue date', c, 'issue', { type: 'date' }), field('Expiration', c, 'exp', { type: 'date' }), field('Completion (training)', c, 'completion', { type: 'date', onInput: upd }), field('Certification training date', c, 'trainingDate', { type: 'date' }), field('Degree type (form)', c, 'degreeType', { ph: 'B.S., M.S. (if applicable)' }), field('Training type (form)', c, 'trainingType', { ph: 'engineering, surveying…' }), h('label', { class: 'f' }, h('span', {}, 'For work category'), cat),
      field('PDF / notes', c, 'note', { ph: 'Where the PDF is kept, course hours…', wide: true }), fn];
  }
  function listCard(title, arr, make, fields, addId, extra) {
    var box = h('div', { class: 'items' });
    var draw = function () { box.replaceChildren.apply(box, arr.map(function (x, i) { return h('div', { class: 'item' }, h('div', { class: 'grid' }, fields(x)), h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { if (confirm('Remove this entry?')) { arr.splice(i, 1); save(); draw(); } } }, 'Remove')); })); if (!arr.length) box.append(h('p', { class: 'muted' }, 'None yet.')); };
    draw();
    return h('section', { class: 'card' }, h('h2', {}, title), extra || null, box, h('button', { type: 'button', class: 'btn', id: addId, onclick: function () { arr.push(make()); save(); draw(); } }, '+ Add'));
  }

  /* ---------- write-up editor for one project entry ---------- */
  function entryEditor(p, e) {
    var c = IX[e.code]; if (!c) return h('p', { class: 'warn' }, 'Unknown category ' + e.code);
    var ta = h('textarea', { rows: 6, class: 'wtext', 'data-entry': e.id, 'aria-label': 'Description of work for ' + e.code, placeholder: 'Describe the work YOU performed on this project for ' + c.name + '. Start with "I designed / I analyzed / I computed …".' });
    ta.value = e.text;
    var stat = h('div', { class: 'wstat' });
    var qbox = h('div', { class: 'qbody' }), qsum = h('summary', {});
    var qual = function () { var q = PCQ.check(ta.value, M.checklist(c), e.covers), L = { green: 'Good detail', amber: 'Needs detail', red: 'Not ready' }[q.light];
      qsum.replaceChildren(h('span', { class: 'light ' + q.light, 'aria-hidden': 'true' }), 'Write-up check: ' + L, h('span', { class: 'tag', 'data-score': q.score }, q.score + '/100'));
      qbox.replaceChildren(q.flags.length ? h('ul', { class: 'qflags' }, q.flags.map(function (f) { return h('li', { class: f.sev }, f.msg); })) : h('p', { class: 'ok' }, '✓ No vague-text flags.'),
        q.methods.length ? h('p', { class: 'muted' }, 'Methods / standards named: ' + q.methods.join(', ')) : null,
        q.hints.length ? h('div', {}, h('b', {}, 'Suggestions'), h('ul', { class: 'qhints' }, q.hints.map(function (x) { return h('li', {}, x); }))) : null,
        h('b', {}, 'Requirements (term match — your tick below overrides it)'), h('ul', { class: 'qreqs' }, q.reqs.map(function (r) { var on = r.ticked || r.auto; return h('li', { class: on ? 'ok' : 'gap', 'data-req': r.id }, (r.ticked ? '✓ ticked: ' : r.auto ? '≈ appears addressed: ' : '✗ not found: ') + r.text, r.matched.length ? h('span', { class: 'muted' }, ' (matched: ' + r.matched.join(', ') + ')') : null); })),
        h('p', { class: 'muted' }, 'A text check only: it can\'t judge your experience and never writes it for you.'));
      if (typeof box !== 'undefined') q.reqs.forEach(function (r) { var m = box.querySelector('[data-auto="' + r.id + '"]'); if (m) { m.textContent = r.auto ? ' ≈ text appears to address this' : r.ticked ? '' : ' · not found in text yet'; m.className = 'auto ' + (r.auto ? 'ok' : 'no'); } }); };
    var qd = h('details', { class: 'panel qual', 'data-qual': e.id }, qsum, qbox);
    var upd = function () { qual(); var n = M.words(ta.value), b = M.blanksLeft(ta.value); stat.replaceChildren(h('span', {}, n + ' words · ' + ta.value.length + ' characters'), h('span', { class: M.firstPerson(ta.value) ? 'ok' : 'bad' }, M.firstPerson(ta.value) ? '✓ first person' : '✗ no "I designed / I computed…" yet'), b ? h('span', { class: 'bad' }, b + ' blank(s) to fill') : ''); };
    ta.addEventListener('input', function () { e.text = ta.value; save(); upd(); }); upd();
    var items = M.checklist(c);
    var box = h('div', { class: 'entry', 'data-code': e.code },
      h('div', { class: 'ehead' }, h('b', {}, catLabel(e.code)), e.isExample ? h('span', { class: 'tag extag' }, 'SAMPLE TEXT') : null, M.needsTraining(e.code) ? h('span', { class: 'tag warnt' }, '⚑ training upload') : null,
        h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn ghost sm tpl', onclick: function () { if (ta.value.trim() && !confirm('Add the fill-in template below your text?')) return; ta.value = (ta.value.trim() ? ta.value.trim() + '\n\n' : '') + M.template(c); e.text = ta.value; save(); upd(); ta.focus(); } }, 'Insert template'),
        h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { copy(e.text, 'Description of work'); } }, 'Copy'),
        h('button', { type: 'button', class: 'btn ghost sm fsbtn', onclick: function () { fs(true); } }, 'Full screen'),
        h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { if (!confirm('Remove ' + e.code + ' from this project?')) return; p.cats.splice(p.cats.indexOf(e), 1); save(); render(); } }, 'Remove')),
      h('div', { class: 'ebody' }, h('div', { class: 'ewrite' }, h('div', { class: 'fsbar' }, h('b', {}, catLabel(e.code)), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn sm', onclick: function () { fs(false); } }, 'Done')), h('p', { class: 'muted wead' }, 'Write what you personally did, in the first person. Tick a requirement on the right when this write-up covers it.'), ta, stat, qd),
      h('fieldset', { class: 'covers' }, h('legend', {}, 'This write-up addresses:'), items.map(function (it) {
        return h('label', { class: 'chk ' + it.kind }, h('input', { type: 'checkbox', 'data-item': it.id, checked: e.covers.indexOf(it.id) >= 0, onchange: function (ev) { M.toggleCover(st, p.id, e.id, it.id, ev.target.checked); save(); qual(); } }), h('span', {}, it.kind === 'scope' ? h('i', {}, 'Scope: ') : h('b', {}, 'Requirement: '), it.text, h('span', { class: 'auto', 'data-auto': it.id }))); }))));
    upd();
    function fs(on) { box.classList.toggle('fs', on); document.body.classList.toggle('fsopen', on); if (on) ta.focus(); }
    return box;
  }

  /* project readiness dot: worst write-up quality light; red when no category */
  function projLight(p) {
    if (!p.cats.length) return { light: 'red', label: 'No work category yet' };
    var L = p.cats.map(function (e) { return IX[e.code] ? PCQ.check(e.text, M.checklist(IX[e.code]), e.covers).light : 'red'; });
    var w = L.indexOf('red') >= 0 ? 'red' : L.indexOf('amber') >= 0 ? 'amber' : 'green';
    return { light: w, label: { red: 'Write-ups not ready', amber: 'Write-ups need detail', green: 'Write-ups look detailed' }[w] };
  }
  /* suggested categories from this project's own text (keyword scoring in suggest.js; hints only) */
  function suggPanel(p) {
    var S = PCS.suggest(p, C);
    var suggKnown = ui.suggOpen && Object.prototype.hasOwnProperty.call(ui.suggOpen, p.id);
    return h('details', { class: 'panel sugg', id: 'sugg-' + p.id, open: (suggKnown ? ui.suggOpen[p.id] : S.length > 0) ? true : null, ontoggle: function (ev) { ui.suggOpen = ui.suggOpen || {}; ui.suggOpen[p.id] = ev.target.open; saveUI(); } },
      h('summary', {}, 'Suggested categories', h('span', { class: 'tag' + (S.length ? ' okt' : '') }, String(S.length))),
      h('p', { class: 'muted' }, PCS.NOTE),
      S.length ? h('ul', { class: 'slist' }, S.map(function (x) {
        return h('li', {}, h('div', {}, h('b', {}, x.code + ' ' + x.name), ' ', h('span', { class: 'muted' }, 'match strength ' + x.score)), h('div', { class: 'why' }, 'Why: ' + x.why.join('; ')),
          h('button', { type: 'button', class: 'btn sm', 'data-sugg': x.code, onclick: function () { M.addEntry(st, p.id, x.code, C); save(); toast(x.code + ' added — confirm it against TxDOT\'s requirements and describe your own work.'); render(); } }, 'Add this category to project'));
      })) : h('p', { class: 'muted' }, 'No suggestions yet — add a project name, description or write-up text (e.g. storm drain, culvert, HEC-RAS, FEMA, widening).'));
  }
  /* one-click add for the categories on your list that this project does not have yet */
  function quickAdd(p) {
    var have = p.cats.map(function (e) { return e.code; }), left = st.targets.filter(function (k) { return IX[k] && have.indexOf(k) < 0; });
    if (!left.length) return null;
    return h('div', { class: 'pc-quick' }, h('span', { class: 'muted' }, 'Did this project include work from your list? Add it:'),
      left.map(function (k) { return h('button', { type: 'button', class: 'btn ghost sm', 'data-quick': k, onclick: function () { M.addEntry(st, p.id, k, C); save(); render(); setTimeout(function () { var t = document.querySelector('details.proj[data-project="' + p.id + '"] .entry[data-code="' + k + '"] .wtext'); if (t) { t.scrollIntoView({ block: 'center' }); t.focus({ preventScroll: true }); } }, 40); } }, '+ ' + k + ' ' + IX[k].name); }));
  }
  /* ---------- 2. projects ---------- */
  function renderProjects() {
    var list = st.projects.map(function (p, i) {
      var dot = projLight(p), open = ui.openProj === p.id || st.projects.length === 1;
      return h('details', { class: 'card proj', 'data-project': p.id, open: open ? true : null, ontoggle: function (ev) { if (ev.target.open) { ui.openProj = p.id; document.querySelectorAll('details.proj[open]').forEach(function (d) { if (d !== ev.target) d.open = false; }); } else if (ui.openProj === p.id) ui.openProj = ''; saveUI(); } },
        h('summary', { class: 'psum' }, h('span', { class: 'light ' + dot.light, title: dot.label, 'aria-label': dot.label }), h('span', { class: 'pt' }, h('b', {}, 'Project ' + (i + 1) + (p.name ? ': ' + p.name : '')), h('span', { class: 'muted pdates' }, p.begin ? M.fmtDate(p.begin) + ' – ' + (p.end ? M.fmtDate(p.end) : 'present') : 'no dates yet'), h('span', { class: 'pcats' }, p.cats.length ? p.cats.map(function (e) { return h('code', {}, e.code); }) : h('span', { class: 'muted' }, 'no categories'))), p.isExample ? h('span', { class: 'tag extag' }, 'EXAMPLE') : null),
        h('div', { class: 'ehead' }, h('span', { class: 'muted' }, dot.label), h('span', { class: 'sp' }),
          h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { copy(M.projectText(st, p, C), 'Project'); } }, 'Copy for CCIS'),
          h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { if (confirm('Delete this project and its write-ups?')) { st.projects.splice(st.projects.indexOf(p), 1); save(); render(); } } }, 'Delete')),
        h('div', { class: 'grid' }, field('Project name', p, 'name', { id: 'pname' }), field('Begin date', p, 'begin', { type: 'date', id: 'pbeg' }), field('End date', p, 'end', { type: 'date', id: 'pend' }), field('Location', p, 'location', { id: 'ploc' }),
          field('Estimated project fees ($)', p, 'fees', { mode: 'decimal', id: 'pfee' }), field('Estimated construction cost ($)', p, 'cost', { mode: 'decimal', id: 'pcost' }), field('General description', p, 'desc', { area: true, wide: true, id: 'pdesc' })),
        suggPanel(p),
        h('h3', {}, 'Work categories on this project'),
        p.cats.length ? p.cats.map(function (e) { return entryEditor(p, e); }) : h('p', { class: 'muted' }, 'No work categories yet.'),
        quickAdd(p),
        catSelect('addCat-' + p.id, function (code) { M.addEntry(st, p.id, code, C); save(); render(); }, true));
    });
    var tl = st.projects.length ? PCV.timeline(st.projects.map(function (p, i) { return { id: p.id, name: p.name || 'Project ' + (i + 1), begin: p.begin, end: p.end, light: projLight(p).light }; }), { width: 1180, label: 'Your projects on a timeline', onPick: function (id) { ui.openProj = id; saveUI(); render(); var d = document.querySelector('details.proj[data-project="' + id + '"]'); if (d) d.scrollIntoView({ block: 'start', behavior: 'smooth' }); } }) : null;
    var tlCard = tl ? h('section', { class: 'card pc-tlcard', id: 'projTimeline' }, h('h2', {}, 'Your projects over time'), tl, h('p', { class: 'pc-tlnote' }, 'Bar color is the write-up check: green looks detailed, yellow needs detail, red is not ready. Click a bar to open that project.')) : null;
    return [tlCard, h('div', { class: 'bar' }, h('p', { class: 'muted' }, 'Add each project you will enter in CCIS, then the work categories and a description of what you did. Overlapping project periods are not counted twice.'),
      h('button', { type: 'button', class: 'btn', id: 'addProject', onclick: function () { ui.openProj = M.addProject(st).id; saveUI(); save(); render(); } }, '+ Add project')), list.length ? list : h('div', { class: 'card' }, h('p', { class: 'empty' }, 'No projects yet. Add the projects that show your experience in the categories you want.'), !M.isExampleState(st) && !M.hasRealData(st) ? h('p', { class: 'muted' }, 'Or load the filled-in example on My profile to see a finished set first.') : null)];
  }

  /* ---------- 3. categories: find, read, add (one click), with your list always in view ---------- */
  function groupName(g) { return String(g.name).split(/\s+-\s+/)[0]; }
  function isMine(code) { return st.targets.indexOf(code) >= 0; }
  function setMine(code, on) {
    var i = st.targets.indexOf(code);
    if (on && i < 0) st.targets.push(code);
    if (!on && i >= 0) {
      var n = M.entries(st, code).length;
      if (n && !confirm('Take ' + code + ' off your list? Its ' + n + ' write-up' + (n === 1 ? '' : 's') + ' on your projects stay; only the readiness check and the form stop listing it.')) return false;
      st.targets.splice(i, 1);
    }
    save(); toast(on ? code + ' added to your categories.' : code + ' taken off your list.'); return true;
  }
  function renderCats() {
    var hydroN = C.categories.filter(function (c) { return M.isHydro(c); }).length;
    var q = h('input', { type: 'search', id: 'catQ', placeholder: 'Search by name, code or word (e.g. hydraulic, culvert, 10.2.1)', value: ui.q, autocomplete: 'off', 'aria-describedby': 'catCount' });
    var seg = h('div', { class: 'pc-seg', role: 'group', 'aria-label': 'Which categories to list' });
    var chips = h('div', { class: 'pc-mine', id: 'mineChips', 'aria-live': 'polite' });
    var tree = h('div', { class: 'ctree', id: 'catTree' });
    var count = h('p', { class: 'muted pc-count', id: 'catCount' });
    var side = h('section', { class: 'card helper stick side', id: 'helper' });
    var drawSeg = function () {
      seg.replaceChildren(
        h('button', { type: 'button', class: ui.hydroOnly ? 'on' : '', 'aria-pressed': ui.hydroOnly ? 'true' : 'false', id: 'hydroOnly', onclick: function () { ui.hydroOnly = true; saveUI(); drawSeg(); drawList(); } }, 'Drainage & hydraulics ', h('span', { class: 'n' }, String(hydroN))),
        h('button', { type: 'button', class: ui.hydroOnly ? '' : 'on', 'aria-pressed': ui.hydroOnly ? 'false' : 'true', id: 'allCats', onclick: function () { ui.hydroOnly = false; saveUI(); drawSeg(); drawList(); } }, 'All categories ', h('span', { class: 'n' }, String(C.categories.length))));
    };
    var drawChips = function () {
      var mine = st.targets.filter(function (k) { return IX[k]; });
      chips.replaceChildren.apply(chips, [].concat(h('span', { class: 'pc-minelab' }, mine.length ? 'Your list (' + mine.length + ')' : 'Your list'),
        mine.length ? mine.map(function (k) { return h('span', { class: 'pc-chip' + (ui.cat === k ? ' sel' : '') }, h('button', { type: 'button', class: 'pc-chipname', title: 'Show what TxDOT requires for ' + k, onclick: function () { pick(k); } }, h('code', {}, k), ' ' + IX[k].name),
          h('button', { type: 'button', class: 'pc-chipx', 'aria-label': 'Take ' + k + ' off your list', title: 'Take off your list', onclick: function () { if (setMine(k, false)) refresh(); } }, '×')); })
          : h('span', { class: 'muted' }, 'Nothing yet. Press Add next to each category you want to apply for.')));
    };
    var row = function (c) {
      var on = isMine(c.code), sel = ui.cat === c.code;
      return h('li', { class: (on ? 'on' : '') + (sel ? ' sel' : '') },
        h('button', { type: 'button', class: 'cbtn', 'data-code': c.code, 'aria-current': sel ? 'true' : null, onclick: function () { pick(c.code); } }, h('code', {}, c.code), ' ' + c.name, M.needsTraining(c.code) ? h('span', { class: 'tag warnt', title: 'A training certificate must be uploaded in CCIS for this category' }, '⚑ training') : null),
        h('button', { type: 'button', class: 'pc-add' + (on ? ' on' : ''), 'data-add': c.code, 'aria-pressed': on ? 'true' : 'false', title: on ? 'On your list. Click to take it off.' : 'Add to your list', 'aria-label': (on ? 'Take ' : 'Add ') + c.code + ' ' + c.name + (on ? ' off your list' : ' to your list'), onclick: function () { if (setMine(c.code, !on)) { if (!on) ui.cat = c.code; saveUI(); refresh(); } } }, on ? '✓ Added' : '+ Add'));
    };
    var drawList = function () {
      var s = ui.q.trim().toLowerCase(), searching = !!s, shown = 0;
      tree.replaceChildren.apply(tree, C.groups.map(function (g) {
        var cs = C.categories.filter(function (c) { return c.group === g.group && (searching || !ui.hydroOnly || M.isHydro(c)) && (!s || (c.code + ' ' + c.name + ' ' + c.description).toLowerCase().indexOf(s) >= 0); });
        if (!cs.length) return null;
        shown += cs.length;
        var mineN = cs.filter(function (c) { return isMine(c.code); }).length;
        return h('details', { class: 'grp', open: !!(searching || ui.hydroOnly || mineN || cs.some(function (c) { return c.code === ui.cat; })) },
          h('summary', {}, h('b', {}, 'Group ' + g.group), ' ' + groupName(g), mineN ? h('span', { class: 'tag okt' }, mineN + ' on your list') : null, h('span', { class: 'cnt' }, String(cs.length))),
          h('ul', {}, cs.map(row)));
      }).filter(Boolean));
      if (!tree.children.length) tree.append(h('p', { class: 'muted pc-none' }, 'No category matches "' + ui.q + '". Try a shorter word, or a code like 10.2.'));
      count.textContent = 'Showing ' + shown + ' of ' + C.categories.length + (searching ? ' (searching every category)' : ui.hydroOnly ? ' (drainage and hydraulics only)' : '') + '.';
    };
    var drawSide = function () { side.replaceChildren.apply(side, [ui.cat && IX[ui.cat] ? helper(IX[ui.cat]) : catHome()].flat(4).filter(Boolean)); };
    var refresh = function () { drawChips(); drawList(); drawSide(); paintStatus(); };
    var pick = function (code) { ui.cat = code; saveUI(); drawChips(); drawList(); drawSide(); if (window.innerWidth < 900) side.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
    q.addEventListener('input', function () { ui.q = q.value; saveUI(); drawList(); });
    drawSeg(); drawChips(); drawList(); drawSide();
    return [h('div', { class: 'two pc-cats' }, h('section', { class: 'card' }, h('h2', {}, 'Choose your work categories'),
        h('ol', { class: 'pc-how' }, h('li', {}, 'Find a category: search, or browse the list.'), h('li', {}, 'Click its name to read what TxDOT requires.'), h('li', {}, 'Press ', h('b', {}, '+ Add'), ' for each one you will apply for.')),
        chips, q, seg, count, tree,
        h('p', { class: 'muted pc-src' }, C.categories.length + ' categories from TxDOT\'s list dated ' + C.docDate + ' (verified ' + C.verified + ').')),
      side)];
  }
  function catHome() {
    var mine = st.targets.filter(function (k) { return IX[k]; });
    return [h('h2', {}, mine.length ? 'Your categories' : 'Pick a category to read about it'),
      h('p', { class: 'muted' }, mine.length ? 'How far each one is. Click one to see TxDOT\'s requirements and your write-ups.' : 'Click any category name on the left to see what it covers and what TxDOT requires before you add it. The list starts with drainage and hydraulics; choose All categories to see the full TxDOT list.'),
      mine.length ? h('ul', { class: 'covl', id: 'myCats' }, mine.map(function (k) {
        var c = IX[k], cv = M.coverage(st, c);
        return h('li', { class: cv.ready ? 'ok' : 'gap' }, h('button', { type: 'button', class: 'linkish', onclick: function () { ui.cat = k; saveUI(); render(); } }, (cv.ready ? '✓ ' : '○ ') + k + ' ' + c.name + '  ' + cv.reqDone + '/' + cv.reqTotal));
      })) : null,
      mine.length ? h('button', { type: 'button', class: 'btn', onclick: function () { goTo('projects'); } }, 'Next: describe your work on projects ›') : null];
  }
  function helper(c) {
    var on = isMine(c.code), cv = M.coverage(st, c), yrs = M.minYears(c);
    var pick = h('select', { id: 'entryProj', 'aria-label': 'Project' }, h('option', { value: '' }, 'Add a write-up on project…'), st.projects.map(function (p, i) { return h('option', { value: p.id }, p.name || 'Project ' + (i + 1)); }), h('option', { value: '__new' }, '+ New project'));
    pick.addEventListener('change', function () { var pid = pick.value; if (!pid) return; if (pid === '__new') pid = M.addProject(st).id; M.addEntry(st, pid, c.code, C); save(); render(); });
    var toggle = function () { if (setMine(c.code, !on)) render(); };
    return [h('div', { class: 'ehead' }, h('button', { type: 'button', class: 'btn ghost sm', id: 'catBack', onclick: function () { ui.cat = ''; saveUI(); render(); } }, '‹ Your categories')),
      h('h2', {}, h('span', { class: 'pc-code' }, c.code), ' ' + c.name),
      h('p', { class: 'muted pc-grp' }, 'Group ' + c.group + ' · ' + groupName(C.groups.filter(function (g) { return g.group === c.group; })[0] || { name: '' })),
      h('div', { class: 'pc-addbar' + (on ? ' on' : '') }, on ? h('span', {}, h('b', {}, '✓ On your list.'), ' Readiness and the TxDOT form include it.') : h('span', {}, 'Applying for this one? Add it to your list.'),
        h('button', { type: 'button', class: 'btn' + (on ? ' ghost sm' : ''), id: 'targetBtn', onclick: toggle }, on ? 'Take off my list' : '+ Add to my categories')),
      h('h3', {}, 'What it covers'), h('p', {}, c.description || 'No description in TxDOT\'s list — confirm on TxDOT\'s page.'),
      h('h3', {}, 'What TxDOT requires'),
      h('ul', { class: 'reqs' }, c.requirements.map(function (r) { return h('li', { class: r.head ? 'head' : '' }, r.text); })),
      yrs ? h('p', {}, 'Minimum experience stated: ' + yrs + ' years · your project dates show ~' + cv.years + ' years (overlaps counted once; estimate).') : null,
      M.needsTraining(c.code) ? h('p', { class: 'warn soft' }, '⚑ Training certificate(s) must be uploaded in CCIS for this category, one PDF each, named Last.First.' + c.code + '.YYYY-MM-DD.PDF.') : null,
      on || cv.entries.length ? [h('h3', {}, 'Coverage'), h('div', { class: 'cov' }, bar(cv.pct), h('b', { id: 'covPct' }, cv.reqDone + ' / ' + cv.reqTotal + ' requirements addressed')),
        h('ul', { class: 'covl' }, cv.rows.map(function (r) { return h('li', { class: r.by.length ? 'ok' : r.item.kind === 'req' ? 'gap' : 'opt' }, (r.by.length ? '✓ ' : r.item.kind === 'req' ? '✗ ' : '○ ') + r.item.text, r.by.length ? h('span', { class: 'muted' }, ' — ' + r.by.map(function (x) { return x.p.name || 'Untitled project'; }).join(', ')) : null); }))] : null,
      h('details', { class: 'panel' }, h('summary', {}, 'How to write it (TxDOT tips)'), h('ul', { class: 'tips' }, M.WRITE_TIPS.map(function (t) { return h('li', {}, t); })),
        h('p', { class: 'muted' }, 'The template only has blanks (____). Describe only work you actually did; the tool never writes experience for you.')),
      h('h3', {}, 'Your write-ups'), cv.entries.length ? cv.entries.map(function (x) { return h('div', {}, h('p', { class: 'pn' }, x.p.name || 'Untitled project'), entryEditor(x.p, x.e)); }) : h('p', { class: 'muted' }, 'None yet. Pick a project below to start one.'), pick];
  }

  /* ---------- 4. readiness tree ---------- */
  function jumpGap(g) {
    if (/P\.E\./.test(g.text)) return goTo('profile', { focus: 'f-peNumber-p' });
    if (/CFM|Training certificate/.test(g.text)) return goTo('profile', { focus: 'addCert' });
    var named = st.projects.filter(function (x) { return x.name && g.text.indexOf(x.name) >= 0; })[0];
    if (named) return goTo('projects', { project: named.id });
    var ent = M.entries(st, g.code)[0];
    if (ent) return goTo('projects', { project: ent.p.id, entry: ent.e.id });
    goTo('projects');
  }
  function renderReady() {
    var R = M.readiness(st, C);
    if (!R.length) return h('div', { class: 'card' }, h('h2', {}, 'Nothing to check yet'), h('p', { class: 'empty' }, 'Choose the work categories you want (Work categories tab, "+ Apply for this category") to see your readiness.'), h('button', { type: 'button', class: 'btn', onclick: function () { goTo('cats', { focus: 'catQ' }); } }, 'Choose work categories'));
    var gaps = [];
    R.forEach(function (r) { r.gaps.forEach(function (g) { gaps.push({ code: r.cat.code, text: g }); }); });
    var nReady = R.filter(function (r) { return r.ready; }).length, rq = R.reduce(function (a, r) { return [a[0] + r.reqDone, a[1] + r.reqTotal]; }, [0, 0]);
    var board = h('div', { class: 'pc-board', id: 'readyBoard' },
      h('div', { class: 'pc-stat ' + (nReady === R.length ? 'g' : 'y') }, h('b', {}, h('span', { 'data-glide': nReady }, String(nReady)), h('small', {}, ' of ' + R.length)), h('span', {}, 'categories ready to submit')),
      h('div', { class: 'pc-stat ' + (rq[0] === rq[1] ? 'g' : 'y') }, h('b', {}, h('span', { 'data-glide': rq[0] }, String(rq[0])), h('small', {}, ' of ' + rq[1])), h('span', {}, 'requirements addressed in a write-up')),
      h('div', { class: 'pc-stat ' + (gaps.length ? 'r' : 'g') }, h('b', {}, h('span', { 'data-glide': gaps.length }, String(gaps.length))), h('span', {}, gaps.length === 1 ? 'thing to fix (list on the right)' : 'things to fix (list on the right)')));
    var viz = function (r) {
      var y = r.yearsCheck, tl = PCV.timeline(y.projects.filter(function (p) { return p.dated; }), { merge: true, width: 620, required: y.required, found: y.found, label: r.cat.code + ' experience: ' + y.found + ' years found' + (y.required ? ', ' + y.required + ' needed' : '') });
      return h('div', { class: 'pc-viz' }, h('div', { class: 'pc-ringbox' }, PCV.ring(r.reqDone, r.reqTotal, r.reqDone + '/' + r.reqTotal, 'done'), 'requirements addressed in a write-up'),
        tl ? h('div', { class: 'pc-tlbox' }, h('p', { class: 'pc-tlhead' }, 'Experience from project dates'), tl) : h('p', { class: 'muted' }, 'Add begin and end dates to the projects in this category to see your years of experience here.'));
    };
    return h('div', { class: 'split' },
      h('div', {}, board, h('p', { class: 'muted' }, 'For each category: the requirements you addressed, your years of experience, then requirement by requirement with the projects that support it. Red items are gaps to close before you submit in CCIS.'),
      h('ul', { class: 'tree', id: 'readyTree' }, R.map(function (r) {
        return h('li', { class: 'tcat ' + (r.ready ? 'ok' : 'gap') }, h('div', { class: 'node' }, h('b', {}, r.cat.code + ' ' + r.cat.name), h('span', { class: 'sp' }), bar(r.pct), h('span', { class: 'tag ' + (r.ready ? 'okt' : 'badt') }, r.ready ? 'Ready' : r.gaps.length + ' gap' + (r.gaps.length === 1 ? '' : 's'))), viz(r),
          h('ul', {}, r.rows.filter(function (x) { return x.item.kind === 'req'; }).map(function (x) {
            return h('li', { class: x.by.length ? 'ok' : 'gap' }, h('div', { class: 'node' }, (x.by.length ? '✓ ' : '✗ ') + x.item.text),
              x.by.length ? h('ul', {}, x.by.map(function (y) { return h('li', { class: 'proj' }, h('div', { class: 'node pnode' }, '▣ ' + (y.p.name || 'Untitled project') + (y.p.begin ? ' (' + y.p.begin.slice(0, 4) + '–' + (y.p.end || 'now').slice(0, 4) + ')' : ''))); })) : null);
          }), yearsNode(r.yearsCheck)),
          r.gaps.length ? h('ul', { class: 'gaps' }, r.gaps.map(function (g) { return h('li', {}, g); })) : null);
      }))),
      h('aside', { class: 'card stick side', id: 'gapSide' },
        h('h2', {}, gaps.length ? gaps.length + (gaps.length === 1 ? ' thing to fix' : ' things to fix') : 'Checks passed'),
        gaps.length ? h('ul', { class: 'gaplist', id: 'gapList' }, gaps.map(function (g) { return h('li', {}, h('button', { type: 'button', class: 'linkish', onclick: function () { jumpGap(g); } }, h('b', {}, g.code), ' ', g.text)); })) : h('p', {}, 'Every selected category passes the checks in this tool. Confirm the wording on TxDOT’s page, then download the form and enter it in CCIS.'),
        h('button', { type: 'button', class: 'btn', onclick: function () { goTo('form'); } }, gaps.length ? 'Review the form' : 'Open the TxDOT form')));
  }

  function yearsNode(y) {
    var cls = y.status === 'pass' ? 'ok' : y.status === 'fail' ? 'gap' : 'unk', ic = y.status === 'pass' ? '✓ ' : y.status === 'fail' ? '✗ ' : '? ';
    return h('li', { class: 'yrs ' + cls, 'data-years': y.status }, h('div', { class: 'node' }, h('span', {}, ic + 'Experience: ' + (y.required ? y.found + ' of ' + y.required + ' years' : y.found + ' years found, minimum not confirmed')), h('span', { class: 'sp' }), y.required ? bar(y.pct, y.pct + '% of required years') : null,
      h('span', { class: 'tag ' + (cls === 'ok' ? 'okt' : cls === 'gap' ? 'badt' : 'warnt') }, y.status === 'pass' ? 'Pass' : y.status === 'fail' ? 'Short' : 'Confirm')),
      h('div', { class: 'muted ymsg' }, y.msg, y.status === 'unknown' && y.parse !== 'ok' ? [' ', h('a', { href: 'https://www.txdot.gov/business/peps/become-precertified.html', target: '_blank', rel: 'noopener noreferrer' }, 'TxDOT page')] : null),
      y.projects.length ? h('ul', {}, y.projects.map(function (p) { return h('li', { class: 'proj' }, h('div', { class: 'node pnode' }, '▣ ' + p.name + ' — ' + (p.dated ? M.fmtDate(p.begin) + ' – ' + (p.end ? M.fmtDate(p.end) : 'present') : 'no begin date'))); })) : h('div', { class: 'muted' }, 'No project includes this category yet.'));
  }
  /* ---------- 5. CCIS steps ---------- */
  function renderCCIS() {
    var P = M.ccisProgress(st);
    return [h('section', { class: 'card' }, h('h2', {}, 'CCIS step by step'), h('div', { class: 'cov' }, bar(P.done / P.total * 100), h('b', { id: 'ccisPct' }, P.done + ' / ' + P.total + ' steps done')),
      h('p', {}, 'Official page: ', h('a', { href: 'https://www.txdot.gov/business/peps/become-precertified.html', target: '_blank', rel: 'noopener noreferrer' }, 'TxDOT — Become precertified'), '. Questions: PEPS CCIS Precert Administrator, peps_ccis_precert@txdot.gov.'),
      h('ol', { class: 'steps' }, M.CCIS_STEPS.map(function (s) { return h('li', { class: st.ccis[s.id] ? 'done' : '' }, h('label', { class: 'chk' }, h('input', { type: 'checkbox', 'data-step': s.id, checked: !!st.ccis[s.id], onchange: function (e) { if (e.target.checked) st.ccis[s.id] = true; else delete st.ccis[s.id]; save(); render(); } }), h('span', {}, h('b', {}, s.title), h('br'), s.text))); })))];
  }

  /* ---------- 6. export: copy / share / download / print (works on phones) ---------- */
  function printableHTML() {
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Precertification worksheet</title><style>body{font:14px/1.5 Arial,Helvetica,sans-serif;max-width:800px;margin:16px auto;padding:0 12px;color:#000}pre{white-space:pre-wrap;font:inherit}h1{font-size:18px}.n{font-size:12px;color:#444}</style></head><body><h1>TxDOT precertification worksheet</h1><p class="n">Personal helper output, not an official TxDOT form. Verify on txdot.gov. Use your browser\'s Share or Print menu to save as PDF.</p><pre>' + esc(M.summaryText(st, C)) + '</pre></body></html>';
  }
  function fillPrint() {
    $('#printOut').classList.remove('form');
    var R = M.readiness(st, C), P = st.profile;
    $('#printOut').replaceChildren(M.isExampleState(st) ? h('p', { class: 'pwm' }, M.EXAMPLE_HEAD) : null, h('h1', {}, 'TxDOT precertification worksheet'), h('p', { class: 'pm' }, [P.first, P.middle, P.last].filter(Boolean).join(' ') + (P.firm ? ' · ' + P.firm : '') + ' · generated ' + M.today() + ' · v1.6 · personal helper, not an official TxDOT form. Copy each project into CCIS. This page is not submitted.'),
      R.length ? h('h2', {}, 'Readiness') : null,
      R.length ? h('table', {}, h('thead', {}, h('tr', {}, ['Category', 'Requirements', 'Projects', 'Status'].map(function (x) { return h('th', {}, x); }))), h('tbody', {}, R.map(function (r) { return h('tr', {}, h('td', {}, r.cat.code + ' ' + r.cat.name), h('td', {}, r.reqDone + ' / ' + r.reqTotal), h('td', {}, String(r.entries.length)), h('td', {}, r.ready ? 'Ready' : r.gaps.length + ' gap(s)')); }))) : null,
      h('h2', {}, 'Text to copy into CCIS'),
      h('pre', {}, M.summaryText(st, C)));
  }
  function renderExport() {
    var txt = M.summaryText(st, C);
    var file = h('input', { type: 'file', id: 'importFile', accept: 'application/json,.json', class: 'offscreen' });
    file.addEventListener('change', function () { var f = file.files[0]; if (!f) return; f.text().then(function (t) { var n; try { n = M.importJSON(t); } catch (e) { toast('Not a valid backup: ' + e.message); return; } if (!confirm('Replace the data on this device with this backup (' + n.projects.length + ' projects)?')) return; st = n; localStorage.setItem(M.KEY, JSON.stringify(st)); toast('Backup restored.'); render(); }); });
    var canShare = !!navigator.share;
    return h('div', { class: 'split preview' },
      h('div', {},
        h('section', { class: 'card' }, h('h2', {}, 'Summary for CCIS'),
          h('p', { class: 'muted' }, 'Copy this into CCIS, or print it. The preview on the right is the same text.'),
          h('div', { class: 'btns' },
            h('button', { type: 'button', class: 'btn', id: 'copyAll', onclick: function () { copy(txt, 'Summary'); } }, 'Copy all text'),
            canShare ? h('button', { type: 'button', class: 'btn', id: 'shareBtn', onclick: function () { navigator.share({ title: 'Precertification worksheet', text: txt }).catch(function () {}); } }, 'Share…') : null,
            h('button', { type: 'button', class: 'btn', id: 'dlTxt', onclick: function () { download('precert-worksheet-' + (M.isExampleState(st) ? 'EXAMPLE-' : '') + M.today() + '.txt', txt, 'text/plain'); toast('Text file downloaded.'); } }, 'Download .txt'),
            h('button', { type: 'button', class: 'btn', id: 'dlHtml', onclick: function () { download('precert-worksheet-' + M.today() + '.html', printableHTML(), 'text/html'); toast('Printable page downloaded — open it and use Share › Print / Save to PDF.'); } }, 'Download printable page'),
            h('button', { type: 'button', class: 'btn', id: 'printBtn', onclick: function () { fillPrint(); if (typeof window.print === 'function') { try { window.print(); } catch (e) { toast('Printing is not available here — use Download printable page.'); } } else toast('Printing is not available here — use Download printable page.'); } }, 'Print / Save PDF')),
          h('p', { class: 'muted phonehint' }, 'On a phone, if Print does nothing (for example in a home-screen app), use Share or Download printable page and print from there.')),
        h('section', { class: 'card' }, h('h2', {}, 'Backup'), h('p', { class: 'muted' }, 'Your data lives only in this browser (' + M.KEY + '). Export a backup before you clear the browser.'),
          h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn', id: 'exportJson', onclick: function () { download('precert-backup-' + (M.isExampleState(st) ? 'EXAMPLE-' : '') + M.today() + '.json', M.exportJSON(st), 'application/json'); toast('Backup downloaded.'); } }, 'Export JSON backup'),
            h('button', { type: 'button', class: 'btn ghost', id: 'importBtn', onclick: function () { file.click(); } }, 'Import backup…'), file))),
      h('section', { class: 'card' }, h('h2', {}, 'Preview'), h('pre', { class: 'preview', id: 'summaryPre' }, txt)));
  }


  /* ---------- 6a. the official TxDOT Precertification Application Form, filled ---------- */
  var TPL = null;
  function getTemplate() { return TPL ? Promise.resolve(TPL) : fetch('form-template.docx').then(function (r) { if (!r.ok) throw new Error('template ' + r.status); return r.arrayBuffer(); }).then(function (b) { TPL = new Uint8Array(b); return TPL; }); }
  function formName(ext) { var P = st.profile; return 'Precertification-Application-Form-' + (M.isExampleState(st) ? 'EXAMPLE-' : '') + ([P.last, P.first].filter(Boolean).join('-').replace(/[^\w-]+/g, '') || 'blank') + '-' + M.today() + '.' + ext; }
  function dlDocx() {
    var F = M.formData(st, C);
    getTemplate().then(function (t) { var out = PCDOCX.buildDocx(t, F); var a = h('a', { download: formName('docx') }), u = URL.createObjectURL(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })); a.href = u; document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); toast('Filled form (.docx) downloaded.'); })
      .catch(function (e) { toast('Could not build the .docx (' + e.message + '). Use Print / Save PDF or Download printable page.'); });
  }
  /* form mirror: the form's sections and labels verbatim; blanks shown as "not entered" */
  var JUMP = { 'Firm name*': { tab: 'profile', focus: 'f-firm-p' }, 'Firm sequence number*': { tab: 'profile', focus: 'f-firmSeq-p' }, 'First name*': { tab: 'profile', focus: 'f-first-p' }, 'Last name*': { tab: 'profile', focus: 'f-last-p' }, 'Employment status*': { tab: 'profile', focus: 'f-employment-p' } };
  function jumpFor(label) { return JUMP[label] || (/Work Group|Work Category/.test(label) ? { tab: 'cats', focus: 'catQ' } : null); }
  function formNodes(F, live) {
    var v = function (x, req) { var t = String(x == null ? '' : x).trim(); return t ? h('span', { class: 'fv' }, t) : h('span', { class: 'fv ne' + (req ? ' req' : '') }, req ? 'not entered — required' : 'not entered'); };
    var row = function (label, x, req) { var miss = req && !String(x || '').trim(), j = miss && live ? jumpFor(label) : null;
      return h('div', { class: 'fr' + (miss ? ' miss' : '') + (j ? ' jump' : ''), role: j ? 'button' : null, tabindex: j ? '0' : null, title: j ? 'Go to where this is entered' : null, 'data-jump': j ? j.focus || j.tab : null, onclick: j ? function () { goTo(j.tab, j); } : null, onkeydown: j ? function (ev) { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); goTo(j.tab, j); } } : null }, h('span', { class: 'fl' }, label), v(x, req), j ? h('span', { class: 'jl' }, 'Fix ›') : null); };
    var blk = function (x) { var t = String(x || '').trim(); return t ? h('div', { class: 'fd' }, t) : h('div', { class: 'fd ne' }, 'not entered'); };
    return [F.example ? h('p', { class: 'pwm fwm' }, F.example) : null,
      h('h1', { class: 'ft' }, 'Precertification Application Form'), h('p', { class: 'pm' }, 'TxDOT form dated 09/18/2026, filled by a personal helper — not an official TxDOT system. Enter this information into CCIS; nothing is submitted by this tool.'),
      h('p', { class: 'pm' }, 'Note: Fields marked with an asterisk* are mandatory fields'),
      h('h2', { class: 'fh' }, 'Firm Identification'), row('Firm name*', F.firm.name, 1), row('Firm sequence number*', F.firm.seq, 1),
      h('h2', { class: 'fh' }, 'Employee Details'), row('First name*', F.emp.first, 1), row('Middle name (if applicable)', F.emp.middle), row('Last name*', F.emp.last, 1),
      row('Personnel number (Employee # assigned by firm)', F.emp.personnelNo), row('Branch number (Employee’s base branch)', F.emp.branch), row('Employee Expertise (Ex. engineer, surveyor, technician, etc.)', F.emp.expertise),
      row('Former TxDOT employee?', F.emp.formerTxdot ? 'Yes' : 'No'), row('Employment status*', F.emp.employment, 1), row('Employee sequence number (if unknown, leave blank)', F.emp.seq),
      h('h2', { class: 'fh' }, 'Precertifications in this Application'),
      h('table', { class: 'ftab' }, h('thead', {}, h('tr', {}, h('th', {}, 'Work Group*'), h('th', {}, 'Work Category*'))), h('tbody', {}, F.precerts.length ? F.precerts.map(function (g) { return h('tr', {}, h('td', {}, String(g.group)), h('td', {}, g.cats.join(', '))); }) : h('tr', { class: 'miss' + (live ? ' jump' : ''), 'data-jump': live ? 'catQ' : null, onclick: live ? function () { goTo('cats', { focus: 'catQ' }); } : null }, h('td', { colspan: '2' }, v('', 1), live ? h('span', { class: 'jl' }, ' Choose categories ›') : null)))),
      h('h2', { class: 'fh' }, 'Employee Certifications'), F.certs.length ? null : h('p', { class: 'muted' }, 'None entered.'),
      F.certs.map(function (c, i) { return h('div', { class: 'fblk' }, h('h3', {}, 'Certification ' + (i + 1)), row('Work category (If applicable)', c.category), row('Degree type (ex. B.S., M.S.)', c.degreeType), row('Training type (ex. engineering, surveying, architecture)', c.trainingType),
        row('Certification training date (format: MM/DD/YYYY)', c.trainingDate), row('Personnel/laboratory certification type (ex. P.E., CFM, RPLS, Hot Mix-Level IB)', c.certType), row('Issue date (format: MM/DD/YY)', c.issue), row('Expiration date (format: MM/DD/YY)', c.exp),
        row('Completion date (for training) (format: MM/DD/YY)', c.completion), row('Employee certification number (ex. license/registration number)', c.number), row('Issuing agency name (ex. TBPELS, TBAE, Florida PE board, National Highway Institute)', c.agency)); }),
      h('h2', { class: 'fh' }, 'Employee Projects'), F.projects.length ? null : h('p', { class: 'muted' }, 'None entered.'),
      F.projects.map(function (p, i) { return h('div', { class: 'fblk' }, h('h3', {}, 'Project ' + (i + 1)), row('Project name', p.name), row('Project begin date', p.begin), row('End date', p.end), row('Project location', p.location), row('Estimated project fees', p.fees), row('Estimated construction cost', p.cost),
        h('div', { class: 'fl' }, 'Project general description**'), blk(p.desc),
        p.cats.map(function (c) { return h('div', { class: 'fcat' }, h('div', { class: 'fr' }, h('span', { class: 'fl' }, 'Work group'), h('span', { class: 'fv' }, String(c.group)), h('span', { class: 'fl' }, 'Work category'), h('span', { class: 'fv' }, c.code + (c.name ? ' ' + c.name : ''))), h('div', { class: 'fl' }, "Work category description** (describe applicant's work as it pertains to the category)"), blk(c.text)); })); }),
      h('p', { class: 'pm' }, '**This field does not enforce character limitations')];
  }
  function fillFormPrint() { $('#printOut').replaceChildren.apply($('#printOut'), formNodes(M.formData(st, C)).flat(3).filter(Boolean)); $('#printOut').classList.add('form'); }
  function formHTML() {
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
    var box = h('div'); box.replaceChildren.apply(box, formNodes(M.formData(st, C)).flat(3).filter(Boolean));
    return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc((M.isExampleState(st) ? 'EXAMPLE — ' : '') + 'Precertification Application Form') + '</title><style>body{font:11pt/1.45 Arial,Helvetica,sans-serif;max-width:800px;margin:16px auto;padding:0 12px;color:#000}h1{font-size:18pt;margin:0}h2{font-size:13pt;color:#1f4e79;margin:14pt 0 4pt}h3{font-size:11.5pt;margin:10pt 0 2pt}.pm{font-size:9pt;color:#333}.pwm{font-weight:700;color:#b00;border:1.5pt solid #b00;padding:4pt;text-align:center}.fr{display:flex;flex-wrap:wrap;gap:4pt 8pt;border-bottom:.5pt solid #999;padding:2pt 0}.fl{color:#222}.fv{font-weight:700}.ne{font-weight:400;color:#777;font-style:italic}.fd{white-space:pre-wrap;border:.5pt solid #999;padding:4pt;margin:2pt 0 6pt}table{border-collapse:collapse;width:100%}td,th{border:.5pt solid #777;padding:3pt;text-align:left}.fblk{break-inside:avoid-page}</style></head><body>' + box.innerHTML + '</body></html>';
  }
  function renderForm() {
    var F = M.formData(st, C), ck = M.formCheck(st, C), txt = M.formText(st, C), canShare = !!navigator.share;
    var doPrint = function () { fillFormPrint(); if (typeof window.print === 'function') { try { window.print(); } catch (e) { toast('Printing is not available here — use Download printable form.'); } } else toast('Printing is not available here — use Download printable form.'); };
    return h('div', { class: 'split preview' },
      h('section', { class: 'card stick side' }, h('h2', {}, 'TxDOT Precertification Application Form'),
        h('p', { class: 'muted' }, 'Filled from what you entered (official form dated 09/18/2026). Prepare your CCIS entry from the preview — nothing is submitted anywhere.'),
        h('div', { class: 'fcheck ' + (ck.ok ? 'ok' : 'bad'), id: 'formCheck' }, h('b', {}, ck.ok ? '✓ All mandatory (*) fields are filled.' : '✗ Missing mandatory (*) fields:'), ck.missing.length ? h('ul', { id: 'formMissing' }, ck.missing.map(function (m) { var j = jumpFor(m); return h('li', {}, j ? h('button', { type: 'button', class: 'linkbtn', 'data-jump': j.focus, onclick: function () { goTo(j.tab, j); } }, m + ' — fix ›') : m); })) : null,
          ck.warnings.length ? h('div', {}, h('b', {}, 'Check before exporting:'), h('ul', { id: 'formWarn' }, ck.warnings.map(function (m) { return h('li', {}, m); }))) : null),
        h('div', { class: 'btns' },
          h('button', { type: 'button', class: 'btn', id: 'dlDocx', onclick: function () { if (!ck.ok && !confirm('Some mandatory (*) fields are missing (' + ck.missing.length + '). Download anyway?')) return; dlDocx(); } }, 'Download filled form (.docx)'),
          h('button', { type: 'button', class: 'btn', id: 'printForm', onclick: doPrint }, 'Print / Save PDF'),
          canShare ? h('button', { type: 'button', class: 'btn', id: 'shareForm', onclick: function () { navigator.share({ title: 'Precertification Application Form', text: txt }).catch(function () {}); } }, 'Share…') : null,
          h('button', { type: 'button', class: 'btn', id: 'dlFormHtml', onclick: function () { download(formName('html'), formHTML(), 'text/html'); toast('Printable form downloaded — open it and use Share › Print / Save to PDF.'); } }, 'Download printable form'),
          h('button', { type: 'button', class: 'btn', id: 'copyForm', onclick: function () { copy(txt, 'Form text'); } }, 'Copy as text')),
        refBar(),
        h('p', { class: 'muted phonehint' }, 'On a phone, if Print does nothing (for example in a home-screen app), use Share or Download printable form and print from there. The .docx opens in Word, Google Docs or Pages. A red row in the preview jumps to the field.')),
      h('section', { class: 'card formview', id: 'formView' }, formNodes(F, true)));
  }

  function refBar() {
    var A = M.refAge();
    return h('div', { class: 'refline' + (A.stale ? ' stale' : ''), id: 'refLine' }, h('span', {}, M.refLine() + '.'), h('span', { class: 'age', id: 'refAge' }, A.days <= 0 ? ' Verified today.' : ' Verified ' + A.days + ' day' + (A.days === 1 ? '' : 's') + ' ago' + (A.stale ? ' — older than ' + M.REF.staleDays + ' days, check TxDOT for newer versions.' : '.')),
      h('a', { class: 'btn ghost sm', id: 'checkUpdates', href: M.REF.page, target: '_blank', rel: 'noopener noreferrer' }, 'Check for updates ↗'),
      h('span', { class: 'muted' }, ' (opens TxDOT\'s page; this tool makes no outside requests)'));
  }
  /* ---------- 7. sources ---------- */
  function renderSources() {
    var S = [['TxDOT — Become precertified (eligibility, CCIS access, annual renewal Jan 1 – Mar 31)', 'https://www.txdot.gov/business/peps/become-precertified.html'],
      ['Precertification Work Categories (dated ' + C.docDate + '; source of the category list and requirements)', C.source],
      ['Precertification handout (process, 60-day review)', 'https://www.txdot.gov/content/dam/docs/division/ppd/precert/precert-handout.docx'],
      ['Precertification Application Form (dated 09/18/2026; a byte-identical copy is bundled as form-template.docx and filled in your browser by the TxDOT form tab)', 'https://www.txdot.gov/content/dam/docs/division/ppd/precert/precertification-application-form.docx'],
      ['Personal certification type codes', 'https://www.txdot.gov/content/dam/docs/division/ppd/precert/precert-personal-certification-list.docx'],
      ['Training certificate submittal requirements (separate PDFs, file naming)', 'https://www.txdot.gov/content/dam/docs/division/ppd/precert/precert-training-cert-submittal.docx'],
      ['Training requirement FAQs for work categories 3.7.1 and 4.7.1', 'https://www.txdot.gov/content/dam/docs/division/ppd/precert/precert-training-requirement-faqs-work-categories.docx'],
      ['PEPS fireside chat, Feb 2, 2024 — new CCIS in Salesforce (steps, description-of-work tips)', 'https://www.txdot.gov/content/dam/docs/division/ppd/fireside-chats/2024/2024-02-02-presentation.pdf'],
      ['CCIS help guide (legacy CCIS, before the 2024 Salesforce system)', 'https://www.dot.state.tx.us/des/ccis/userguide.pdf'],
      ['43 TAC Chapter 9, Subchapter C, Rule 9.33 (precertification rule; text via Cornell LII)', 'https://www.law.cornell.edu/regulations/texas/43-Tex-Admin-Code-SS-9-33']];
    return h('section', { class: 'card' }, h('h2', {}, 'Sources'), refBar(), h('p', {}, C.note), h('ul', { class: 'src' }, S.map(function (s) { return h('li', {}, h('a', { href: s[1], target: '_blank', rel: 'noopener noreferrer' }, s[0])); })),
      h('h2', {}, 'Disclaimer'), h('p', {}, 'This is an informational helper, not an official TxDOT system, and not affiliated with TxDOT. Requirements can change; verify everything against TxDOT\'s current pages before you submit in CCIS. The tool handles no sign-in or credentials. Your data stays in this browser\'s local storage; nothing is sent anywhere.'),
      h('p', { class: 'muted' }, 'If a requirement is unclear or missing here, confirm on TxDOT\'s page. Contact: peps_ccis_precert@txdot.gov · 512-960-5271.'),
      h('p', { class: 'muted' }, 'Helper version 1.6. New look (day and night, drawn charts for readiness and project dates); the checks and the saved data are the same as v1.5.'));
  }

  /* "Next step" guide line + jump to where it is fixed */
  function goTo(tab, opts) {
    opts = opts || {}; ui.tab = tab; if (opts.project) ui.openProj = opts.project; saveUI(); render();
    setTimeout(function () { var el = opts.focus ? document.getElementById(opts.focus) : opts.entry ? document.querySelector('.wtext[data-entry="' + opts.entry + '"]') : null; if (!el) { window.scrollTo(0, 0); return; } el.scrollIntoView({ block: 'center' }); try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1600); }, 30);
  }
  function nextBar() {
    if (M.isExampleState(st) && ui.tab === 'profile') return null;
    var n = PCG.nextStep(st, C, M, PCQ);
    return h('div', { class: 'nextstep' + (n.done ? ' done' : ''), id: 'nextStep', role: 'status' }, h('b', {}, n.done ? '✓ ' : 'Next step: '), h('span', { id: 'nextText' }, n.text),
      n.tab !== ui.tab || n.entry || n.focus ? h('button', { type: 'button', class: 'btn sm', id: 'nextGo', onclick: function () { goTo(n.tab, n); } }, 'Go') : null);
  }
  var TOUR = [['Quick tour 1 of 4 — My profile', 'Enter your name, firm and P.E. license. Everything stays on this device; never enter an SSN.'],
    ['Quick tour 2 of 4 — Projects', 'Add each project with dates, then the work categories you did on it and a first-person description of YOUR work. Suggestions and the write-up check help; they never write experience for you.'],
    ['Quick tour 3 of 4 — Readiness', 'Shows each category\'s requirements, the years found in your project dates (overlaps counted once) and what is still missing. The Next step line at the top always points to the most useful fix.'],
    ['Quick tour 4 of 4 — TxDOT form', 'Fills the official Precertification Application Form (.docx, print/PDF, text). Tap a red field to jump to where it is entered. Nothing is submitted anywhere.']];
  function tourCard() {
    if (ui.tour === 'done') return null;
    var i = Math.min(Number(ui.tour) || 0, TOUR.length - 1), last = i === TOUR.length - 1;
    return h('section', { class: 'card tour', id: 'tour', role: 'dialog', 'aria-label': 'Quick tour' }, h('div', { class: 'ehead' }, h('b', {}, TOUR[i][0]), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn ghost sm', id: 'tourSkip', 'aria-label': 'Dismiss the tour', onclick: function () { ui.tour = 'done'; saveUI(); render(); } }, 'Dismiss ✕')),
      h('p', {}, TOUR[i][1]), h('div', { class: 'btns' }, i ? h('button', { type: 'button', class: 'btn ghost sm', onclick: function () { ui.tour = i - 1; saveUI(); render(); } }, '‹ Back') : null,
        h('button', { type: 'button', class: 'btn sm', id: 'tourNext', onclick: function () { ui.tour = last ? 'done' : i + 1; saveUI(); render(); } }, last ? 'Got it' : 'Next ›')));
  }
  /* ---------- shell ---------- */
  var ORDER = [['profile', 'My profile'], ['cats', 'Work categories'], ['projects', 'Projects'], ['ready', 'Readiness'], ['form', 'TxDOT form'], ['export', 'Export'], ['ccis', 'CCIS steps'], ['sources', 'Sources']];
  var R = { profile: renderProfile, projects: renderProjects, cats: renderCats, ready: renderReady, ccis: renderCCIS, form: renderForm, export: renderExport, sources: renderSources };
  function tabMarks() {
    if (!C) return {};
    var P = st.profile, prof = ['first', 'last', 'firm', 'firmSeq', 'employment'].every(function (k) { return String(P[k] || '').trim(); });
    var proj = st.projects.some(function (p) { return p.cats.some(function (e) { return String(e.text || '').trim(); }); });
    var ready = st.targets.length ? M.readiness(st, C) : [], readyDone = ready.length && ready.every(function (r) { return r.ready; });
    var cc = M.ccisProgress(st);
    return { profile: prof ? 'done' : (profileTouched() ? 'mid' : ''), cats: st.targets.length ? 'done' : '', projects: proj ? 'done' : (st.projects.length ? 'mid' : ''), ready: readyDone ? 'done' : (ready.length ? 'mid' : ''), form: M.formCheck(st, C).ok ? 'done' : '', ccis: cc.total && cc.done === cc.total ? 'done' : (cc.done ? 'mid' : '') };
  }
  function paintStatus() {
    var marks = tabMarks();
    document.querySelectorAll('.tabs .tdot').forEach(function (d) { var m = marks[d.parentNode.dataset.tab] || ''; d.className = 'tdot' + (m ? ' ' + m : ''); d.parentNode.setAttribute('data-mark', m); var lab = { done: ' (done)', mid: ' (started)' }[m] || ''; d.parentNode.setAttribute('aria-description', lab ? lab.slice(2, -1) : 'not started'); });
    var ring = document.getElementById('reqRing');
    if (ring) { var it = reqDoneCount(); ring.replaceWith(reqRing(it)); }
    document.querySelectorAll('#reqList [data-req]').forEach(function (li) {
      var ok = !!String(st.profile[li.dataset.req] || '').trim();
      li.className = ok ? 'ok' : 'gap';
      var b = li.querySelector('.rk'); if (b) b.textContent = (ok ? '✓ ' : '○ ') + li.dataset.label;
    });
  }
  function keysCard() {
    if (!ui.keys) return null;
    return h('section', { class: 'card keys', id: 'keysHelp' }, h('div', { class: 'ehead' }, h('h2', {}, 'Keyboard'), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn ghost sm', id: 'keysClose', onclick: function () { ui.keys = false; saveUI(); render(); } }, 'Close')),
      h('ul', { class: 'keylist' }, ORDER.map(function (t, i) { return h('li', {}, h('kbd', {}, 'Alt+' + (i + 1)), ' ' + t[1]); }).concat([
        h('li', {}, h('kbd', {}, '←'), h('kbd', {}, '→'), ' move between sections while the section bar is focused'),
        h('li', {}, h('kbd', {}, 'Esc'), ' close this list, the menu, or the full-screen editor'),
        h('li', {}, h('kbd', {}, '?'), ' show or hide this list')])));
  }
  var lastTab = null, enterT = null;
  function render() {
    if (!R[ui.tab]) ui.tab = 'profile';
    document.querySelectorAll('.tabs [data-tab]').forEach(function (b) {
      var on = b.dataset.tab === ui.tab, n = ORDER.findIndex(function (t) { return t[0] === b.dataset.tab; });
      b.setAttribute('aria-selected', on ? 'true' : 'false'); b.classList.toggle('on', on); b.tabIndex = on ? 0 : -1;
      if (n >= 0) b.title = 'Alt+' + (n + 1);
    });
    $('#moreBtn').classList.toggle('on', !document.querySelector('.tabs [data-tab="' + ui.tab + '"]').classList.contains('pri'));
    var main = $('#main'), y = window.scrollY, entering = lastTab !== ui.tab; lastTab = ui.tab;
    main.replaceChildren.apply(main, [keysCard(), tourCard(), nextBar(), R[ui.tab]()].flat(4).filter(Boolean)); main.dataset.tab = ui.tab;
    if (entering) { main.classList.remove('pc-enter'); void main.offsetWidth; main.classList.add('pc-enter'); clearTimeout(enterT); enterT = setTimeout(function () { main.classList.remove('pc-enter'); }, 3600); PCV.glide(main); }
    window.scrollTo(0, y); if (ui.tab === 'form') fillFormPrint(); else fillPrint(); exampleChrome(); paintStatus();
  }
  document.querySelectorAll('.tabs [data-tab]').forEach(function (b) { b.addEventListener('click', function () { ui.tab = b.dataset.tab; saveUI(); more(false); render(); window.scrollTo(0, 0); }); });
  function more(open) { var n = $('.tabs'); if (open == null) open = !n.classList.contains('moreopen'); n.classList.toggle('moreopen', open); $('#moreBtn').setAttribute('aria-expanded', open ? 'true' : 'false'); }
  $('#moreBtn').addEventListener('click', function () { more(); });
  $('#themeBtn').addEventListener('click', function () { if (window.HTSetTheme) window.HTSetTheme(scheme() === 'dark' ? 'light' : 'dark'); applyTheme(); });
  window.addEventListener('ht-theme', applyTheme);
  function menu(open) { var m = $('#menu'), b = $('#menuBtn'); if (open == null) open = m.hidden; m.hidden = !open; b.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) { var f = m.querySelector('.mi'); if (f) f.focus(); } }
  $('#tourBtn').addEventListener('click', function () { ui.tour = 0; saveUI(); render(); window.scrollTo(0, 0); });
  $('#keysBtn').addEventListener('click', function () { ui.keys = true; saveUI(); render(); window.scrollTo(0, 0); });
  $('#menuBtn').addEventListener('click', function (e) { e.stopPropagation(); menu(); });
  $('#menu').addEventListener('click', function () { setTimeout(function () { menu(false); }, 0); });
  document.addEventListener('click', function (e) { if (!$('#menu').hidden && !e.target.closest('#menu')) menu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (!$('#menu').hidden) { menu(false); $('#menuBtn').focus(); return; }
      var done = document.querySelector('.entry.fs .fsbar .btn');
      if (done) { done.click(); return; }
      if (ui.keys) { ui.keys = false; saveUI(); render(); }
      return;
    }
    var typing = e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    if (typing) return;
    if (e.key === '?') { e.preventDefault(); ui.keys = !ui.keys; saveUI(); render(); return; }
    if (e.altKey && /^[1-8]$/.test(e.key)) {
      var t = ORDER[Number(e.key) - 1]; if (!t) return;
      e.preventDefault(); ui.tab = t[0]; saveUI(); more(false); render(); window.scrollTo(0, 0);
      var btn = document.querySelector('.tabs [data-tab="' + t[0] + '"]'); if (btn) btn.focus();
    }
  });
  $('.tabs').addEventListener('keydown', function (e) {
    if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].indexOf(e.key) < 0) return;
    if (!e.target.closest || !e.target.closest('[data-tab]')) return;
    var tabs = [].slice.call(document.querySelectorAll('.tabs [role="tab"]')), i = tabs.findIndex(function (b) { return b.dataset.tab === ui.tab; });
    if (i < 0) i = 0;
    if (e.key === 'Home') i = 0; else if (e.key === 'End') i = tabs.length - 1; else if (e.key === 'ArrowRight') i = (i + 1) % tabs.length; else i = (i - 1 + tabs.length) % tabs.length;
    e.preventDefault(); ui.tab = tabs[i].dataset.tab; saveUI(); more(false); render(); tabs[i].focus();
  });
  window.addEventListener('beforeprint', function () { if (ui.tab === 'form') fillFormPrint(); else fillPrint(); });
  $('#exBtn').addEventListener('click', function () { if (M.isExampleState(st)) clearEx(); else loadExample(); });
  $('#exClear').addEventListener('click', clearEx); $('#exRestore').addEventListener('click', restoreMine);
  applyTheme();
  fetch('categories.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) { C = d; IX = M.catIndex(C); render(); }).catch(function (e) { $('#main').replaceChildren(h('p', { class: 'warn' }, 'Could not load the work categories (' + e.message + '). Reload the page.')); });
})();
