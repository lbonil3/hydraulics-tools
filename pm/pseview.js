/* Project Tracker v3.30 — "PS&E" view: drainage PS&E tasks by submittal stage, one checklist per package.
   Pure DOM rendering; all data changes go through ctx.commit so undo/redo and saving work as everywhere else.
   View prefs (package, stage, hide done) are kept in localStorage pm.ui.pse so app.js's own prefs are untouched. */
(function (root) {
  'use strict';
  const P = root.PMPse;
  const UIKEY = 'pm.ui.pse';
  const vu = Object.assign({ sub: '', stage: '', hideDone: false }, (() => { try { return JSON.parse(localStorage.getItem(UIKEY)) || {}; } catch (e) { return {}; } })());
  function saveVU() { try { localStorage.setItem(UIKEY, JSON.stringify(vu)); } catch (e) { /* ignore */ } }

  function render(wrap, ctx) {
    const { h, M, commit, toast, download } = ctx;
    const st = ctx.st(), today = M.todayISO();
    const subs = M.orderedSubs(st);
    if (!subs.length) { wrap.replaceChildren(h('p', { class: 'muted' }, 'Add a package first.')); return; }
    if (!subs.some((s) => s.id === vu.sub)) vu.sub = subs[0].id;
    const sub = subs.find((s) => s.id === vu.sub);
    const started = P.hasPkg(st, sub.id);
    if (!P.STAGE_KEYS.includes(vu.stage)) vu.stage = started ? P.currentStage(st, sub.id) : 'initial';
    saveVU();
    const go = (subId, stage) => { if (subId) vu.sub = subId; if (stage) vu.stage = stage; saveVU(); render(wrap, ctx); };
    const dates = P.stageDates(st);

    /* ---- header ---- */
    const pkgSel = h('select', { id: 'psePkg', 'aria-label': 'Package', onchange: (e) => { vu.sub = e.target.value; vu.stage = ''; go(); } },
      subs.map((s) => h('option', { value: s.id, selected: s.id === sub.id }, M.subLabel(s))));
    const head = h('div', { class: 'vhead' }, h('h2', {}, 'Drainage PS&E'), pkgSel,
      h('label', { class: 'pse-chk' }, h('input', { type: 'checkbox', id: 'pseHide', checked: vu.hideDone, onchange: (e) => { vu.hideDone = e.target.checked; go(); } }), ' Hide done and N/A'),
      h('span', { class: 'grow' }),
      started ? h('button', { type: 'button', class: 'btn sec sm', id: 'pseCsv', onclick: () => download('drainage-pse-' + M.subTag(sub).replace(/[^\w-]+/g, '-') + '-' + today + '.csv', P.toCSV(st, sub.id), 'text/csv') }, '⤓ CSV') : null);

    /* ---- all packages at a glance ---- */
    const sum = P.summary(st, subs, today);
    const overview = subs.length > 1 ? h('table', { class: 'pse-sum', 'aria-label': 'Drainage PS&E progress by package and stage' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Package'), P.STAGES.map((s) => h('th', {}, s.short)), h('th', {}, 'All'))),
      h('tbody', {}, sum.map((r) => h('tr', { class: r.sub.id === sub.id ? 'on' : '' },
        h('th', {}, h('button', { type: 'button', class: 'link', onclick: () => { vu.stage = ''; go(r.sub.id); } }, M.subLabel(r.sub))),
        r.stages.map((x) => h('td', {}, r.started ? h('button', { type: 'button', class: 'pse-cell', title: x.stage.name + ': ' + x.stats.done + ' of ' + x.stats.total + ' done' + (x.stats.overdue ? ', ' + x.stats.overdue + ' overdue' : ''), onclick: () => go(r.sub.id, x.stage.key) },
          bar(h, x.stats.pct), h('span', { class: 'mono' }, x.stats.pct + '%'), x.stats.overdue ? h('span', { class: 'bad' }, ' !') : null) : h('span', { class: 'muted' }, '—'))),
        h('td', { class: 'mono' }, r.started ? r.all.pct + '%' : 'not started'))))) : null;

    if (!started) {
      wrap.replaceChildren(head, overview || '', h('div', { class: 'pse-start' },
        h('h3', {}, 'No PS&E checklist for ' + M.subLabel(sub) + ' yet'),
        h('p', {}, 'Starts with ' + P.CATALOG.length + ' drainage tasks across the five TxDOT submittal stages (30%, 60%, 90/95%, Sealed 100%, Ready to Let), each with its TxDOT source. You can edit, add, or mark any task N/A.'),
        h('div', { class: 'pse-row' },
          h('button', { type: 'button', class: 'btn', id: 'pseStart', onclick: () => commit(() => { P.pkg(st, sub.id); M.log && M.log(st, M.subTag(sub) + ': drainage PS&E checklist started'); }) }, 'Start checklist'),
          (() => { const others = subs.filter((s) => s.id !== sub.id && P.hasPkg(st, s.id)); if (!others.length) return null;
            const sel = h('select', { 'aria-label': 'Copy from package' }, others.map((s) => h('option', { value: s.id }, M.subLabel(s))));
            return h('span', { class: 'pse-row' }, 'or copy the task list of', sel, h('button', { type: 'button', class: 'btn sec', onclick: () => commit(() => P.copyPackage(st, sel.value, sub.id)) }, 'Copy')); })()),
        sourcesBlock(h)));
      return;
    }

    /* ---- stage strip ---- */
    const items = P.itemsOf(st, sub.id);
    const strip = h('div', { class: 'pse-stages', role: 'tablist', 'aria-label': 'Submittal stage' }, P.STAGES.map((s) => {
      const x = P.stats(items.filter((it) => it.stage === s.key), today), d = dates[s.key];
      return h('button', { type: 'button', role: 'tab', class: 'pse-stage' + (x.total && x.open === 0 ? ' done' : ''), 'aria-selected': String(vu.stage === s.key), 'data-stage': s.key, onclick: () => go(null, s.key) },
        h('b', {}, s.name), h('small', { class: 'muted' }, d && d.date ? 'Due ' + d.date : d ? d.name + ' · no date' : 'no milestone'),
        bar(h, x.pct), h('small', {}, x.done + ' / ' + x.total + ' done' + (x.review ? ' · ' + x.review + ' in review' : '')), x.overdue ? h('small', { class: 'bad' }, x.overdue + ' overdue') : null);
    }));
    const stg = P.STAGES.find((s) => s.key === vu.stage);
    const d = dates[stg.key];

    /* ---- task table ---- */
    const owners = ctx.owners();
    const dl = h('datalist', { id: 'pseOwners' }, owners.map((o) => h('option', { value: o })));
    const all = items.filter((it) => it.stage === stg.key);
    const shown = vu.hideDone ? all.filter((it) => it.status !== 'Done' && it.status !== 'N/A') : all;
    const groups = [...new Set(shown.map((it) => it.group))];
    const upd = (it, f, opts) => commit(() => P.updateItem(st, sub.id, it.id, f), opts);
    const rows = [];
    for (const g of groups) {
      rows.push(h('tr', { class: 'pse-grp' }, h('th', { colspan: 6 }, g)));
      for (const it of shown.filter((x) => x.group === g)) {
        const c = P.catalogInfo(it), sh = P.sheetsFor(st, sub.id, it), od = P.isOverdue(it, today);
        const notes = h('textarea', { rows: 2, 'aria-label': 'Notes for ' + it.title, placeholder: 'Notes, comment responses, who to call…', onchange: (e) => upd(it, { notes: e.target.value }, { render: false }) }, it.notes);
        rows.push(h('tr', { class: 'pse-item st-' + it.status.toLowerCase().replace(/[^a-z]+/g, '-') + (od ? ' od' : ''), 'data-id': it.id },
          h('td', {}, h('select', { class: 'pse-status', 'aria-label': 'Status of ' + it.title, onchange: (e) => upd(it, { status: e.target.value }) }, P.STATUSES.map((s) => h('option', { value: s, selected: s === it.status }, s)))),
          h('td', { class: 'pse-task' },
            h('div', {}, it.title),
            h('div', { class: 'pse-meta' },
              h('span', { class: 'pse-basis b-' + c.basis, title: P.BASIS[c.basis] }, c.basis),
              c.src ? h('a', { href: c.src.url, target: '_blank', rel: 'noopener noreferrer', title: c.src.label }, c.src.key) : h('span', { class: 'muted' }, 'custom'),
              c.note ? h('span', { class: 'muted' }, c.note) : null),
            h('details', { class: 'pse-notes', open: !!it.notes || null }, h('summary', {}, it.notes ? 'Notes' : 'Add notes'), notes)),
          h('td', { class: 'mono' }, sh ? h('span', { class: 'pse-sheets', title: 'Sheets in this package’s matching tracker sections' }, sh.n ? sh.done + '/' + sh.n + ' sheets done' : 'no sheets yet') : ''),
          h('td', {}, h('input', { class: 'pse-owner', list: 'pseOwners', value: it.owner, placeholder: 'Owner', 'aria-label': 'Owner of ' + it.title, onchange: (e) => upd(it, { owner: e.target.value }) })),
          h('td', {}, h('input', { type: 'date', class: 'pse-due' + (od ? ' bad' : ''), value: it.due, 'aria-label': 'Due date of ' + it.title, onchange: (e) => upd(it, { due: e.target.value }) })),
          h('td', {}, h('button', { type: 'button', class: 'ibtn', title: 'Remove this task', 'aria-label': 'Remove ' + it.title, onclick: () => { commit(() => P.removeItem(st, sub.id, it.id)); toast('Task removed. Undo with Ctrl/Cmd+Z.'); } }, '×'))));
      }
    }
    const table = h('table', { class: 'pse-tbl' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Status'), h('th', {}, 'Task'), h('th', {}, 'Tracker sheets'), h('th', {}, 'Owner'), h('th', {}, 'Due'), h('th', {}, h('span', { class: 'sr' }, 'Remove')))),
      h('tbody', {}, rows.length ? rows : h('tr', {}, h('td', { colspan: 6, class: 'muted' }, all.length ? 'Everything at this stage is done or N/A.' : 'No tasks at this stage.'))));

    /* ---- add task / restore ---- */
    const tIn = h('input', { id: 'pseNewTitle', placeholder: 'New task at ' + stg.short, 'aria-label': 'New task name', class: 'grow' });
    const gIn = h('input', { id: 'pseNewGroup', placeholder: 'Group (optional)', 'aria-label': 'Group', list: 'pseGroups' });
    const gl = h('datalist', { id: 'pseGroups' }, [...new Set(items.map((x) => x.group))].map((g) => h('option', { value: g })));
    const add = () => { const r = commit(() => P.addItem(st, sub.id, { title: tIn.value, group: gIn.value, stage: stg.key })); if (r) setTimeout(() => { const n = wrap.querySelector('#pseNewTitle'); if (n) n.focus(); }, 0); };
    tIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    const miss = P.missing(st, sub.id).length;
    const addRow = h('div', { class: 'pse-row pse-add' }, tIn, gIn, gl, h('button', { type: 'button', class: 'btn sec', id: 'pseAdd', onclick: add }, 'Add task'),
      miss ? h('button', { type: 'button', class: 'btn sec', id: 'pseRestore', title: 'Put back the standard TxDOT tasks that are not in this checklist', onclick: () => { const n = commit(() => P.restoreMissing(st, sub.id)); if (n) toast(n + ' standard task' + (n === 1 ? '' : 's') + ' put back.'); } }, 'Restore ' + miss + ' standard task' + (miss === 1 ? '' : 's')) : null);

    const stageHead = h('div', { class: 'pse-stagehead' }, h('h3', {}, stg.name + ' — ' + stg.desc),
      h('span', { class: 'muted' }, d ? (d.date ? 'Milestone “' + d.name + '” on ' + d.date : 'Milestone “' + d.name + '” has no date yet (Plan → Milestones)') : 'No tracker milestone matches this stage (Plan → Milestones)'));

    wrap.replaceChildren(head, overview || '', strip, stageHead, table, dl, addRow, sourcesBlock(h));
  }

  function bar(h, pct) { const i = h('i'); i.style.width = Math.max(0, Math.min(100, pct)) + '%'; return h('span', { class: 'pse-bar', 'aria-hidden': 'true' }, i); }

  function sourcesBlock(h) {
    return h('details', { class: 'pse-src' }, h('summary', {}, 'Where these tasks come from'),
      h('p', { class: 'muted' }, 'Stages are the TxDOT PS&E milestones in PS&E Preparation Manual Table 6-1. Houston District can combine or skip milestones on a project, and it uses the PS&E QC Milestone Checklist (or its own approved version) at each review. The Houston District items are its Atlas 14 rainfall tool (EBDLKUP-2019) and its HOU standard sheets. Its July 2025 drainage guidelines are for permits on TxDOT right-of-way, not for TxDOT PS&E, so they are not used as stage rules here.'),
      h('ul', {}, Object.keys(P.BASIS).map((k) => h('li', {}, h('span', { class: 'pse-basis b-' + k }, k), ' ', P.BASIS[k]))),
      h('ul', {}, Object.entries(P.SOURCES).map(([k, s]) => h('li', {}, h('b', {}, k), ' ', h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.label)))));
  }

  root.PMPseView = { render };
})(typeof self !== 'undefined' ? self : this);
