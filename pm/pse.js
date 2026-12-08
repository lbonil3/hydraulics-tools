/* Project Tracker v3.30 — Drainage PS&E tasks by submittal stage (pure logic, no DOM, no storage).
   Data lives in the project JSON as st.pse = { v, pkgs: { [subId]: { items: [...], hidden: [catalogKey...] } } }.
   Each package (sub-project) gets its own copy of the checklist, built from CATALOG the first time it is opened.

   Every catalog item carries `src` (key into SOURCES) and `basis`:
     'S' = the task AND the stage it sits at come from the cited TxDOT page.
     'I' = stage read from the Deliverable Table of the TxDOT PS&E QC Milestone Checklist (July 2024). The text of that PDF
           lost its column positions, so the first stage is inferred from how many milestones are marked. Confirm in the PDF.
     'P' = the task comes from the cited page, the stage it sits at is assumed (editable).
     'A' = assumed, not from a source.
   Houston District specifics (Atlas 14 / EBDLKUP-2019, HOU standards) are tagged with the HOU sources. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PMPse = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const VERSION = 1;
  const SOURCES = {
    PSE62: { label: 'PS&E Preparation Manual 6.2 Engineering Reviews (Table 6-1 milestones)', url: 'https://www.txdot.gov/manuals/des/pse/chapter-6--ps-e-submission--review-and-processing/section-2--engineering-reviews.html' },
    PSE623: { label: 'PS&E Preparation Manual 6.2.3 Engineering Review Checklist', url: 'https://www.txdot.gov/manuals/des/pse/chapter-6--ps-e-submission--review-and-processing/section-2--engineering-reviews/engineering-review-checklist.html' },
    QCMC: { label: 'TxDOT PS&E QC Milestone Checklist, v1.0 July 2024 (deliverable table + drainage QC rows)', url: 'https://www.txdot.gov/content/dam/docs/design/design-tools-and-training/pse-pre-submittal/pse-qc-checklist-final-portfolio.pdf' },
    PSE311: { label: 'PS&E Preparation Manual 3.1.1 General Plan Sheets (E&Q, Quantity Summary)', url: 'https://www.txdot.gov/manuals/des/pse/chapter-3--plan-set-development/section-1--standard-traditional-plan-sheets/general-plan-sheets.html' },
    PSE315: { label: 'PS&E Preparation Manual 3.1.5 Drainage Plan Sheets', url: 'https://www.txdot.gov/manuals/des/pse/chapter-3--plan-set-development/section-1--standard-traditional-plan-sheets/-drainage-plan-sheets---for-culverts--storm-sewer-.html' },
    PDP77: { label: 'Project Development Process Manual 7.7 Drainage Design', url: 'https://www.txdot.gov/manuals/des/pdp/chapter-7--final-design/7-7-drainage-design.html' },
    HDM34: { label: 'Hydraulic Design Manual Ch. 3 Sec. 4 Design Activities by Project Phase', url: 'https://www.txdot.gov/manuals/des/hyd/chapter-3--processes-and-procedures-in-txdot-hydro/section-4--design-activities-by-project-phase.html' },
    HDM35: { label: 'Hydraulic Design Manual Ch. 3 Sec. 5 Documentation Reference Tables (3-1 to 3-10)', url: 'https://www.txdot.gov/manuals/des/hyd/chapter-3--processes-and-procedures-in-txdot-hydro/section-5--documentation-and-deliverables/documentation-reference-tables.html' },
    PRESUB: { label: 'TxDOT 100% PS&E pre-submittal preparation (estimate, speclist, SWP3, seals)', url: 'https://www.txdot.gov/business/resources/design-tools-training/electronic-plan-set-guidance/pse-pre-submittal-preparation.html' },
    HOUHYD: { label: 'TxDOT Houston District drainage criteria page (EBDLKUP-2019 Atlas 14 IDF coefficients, July 2025 guidelines)', url: 'https://www.txdot.gov/inside-txdot/district/houston/guidelines-and-criteria.html' },
    HOUSTD: { label: 'TxDOT Houston District (HOU) standard sheets, e.g. HIL-C-25 (HOU)', url: 'https://ftp.dot.state.tx.us/pub/txdot-info/hou/specinfo/2024/pdf/HIL-C-25%20(HOU).pdf' },
  };
  /* PS&E Preparation Manual Table 6-1. Districts may drop or combine milestones. `ms` matches a milestone name in the tracker. */
  const STAGES = [
    { key: 'initial', name: 'Initial (30%)', short: '30%', desc: 'Preliminary engineering submittal', ms: /\b30\s*%|initial/i },
    { key: 'detailed', name: 'Detailed (60%)', short: '60%', desc: 'Detailed design submittal', ms: /\b60\s*%|detailed/i },
    { key: 'final', name: 'Final (90/95%)', short: '90%', desc: 'Final design submittal', ms: /\b9[05]\s*%|final design/i },
    { key: 'sealed', name: 'Sealed (100%)', short: '100%', desc: 'Signed and sealed submittal to District', ms: /\b100\s*%|sealed|final ps&e/i },
    { key: 'rtl', name: 'Ready to Let', short: 'RTL', desc: 'Letting submittal to DES', ms: /ready to let|\brtl\b|letting/i },
  ];
  const STAGE_KEYS = STAGES.map((s) => s.key);
  const STATUSES = ['Not started', 'In progress', 'In review', 'Done', 'N/A'];
  const BASIS = {
    S: 'Task and stage from the cited TxDOT source',
    I: 'Stage inferred from the QC Milestone Checklist deliverable table (confirm in the PDF)',
    P: 'Task from the cited source; the stage is assumed',
    A: 'Assumed, no source',
  };
  /* [key, stage, group, title, src, basis, note, tracker section keys whose sheets this task covers] */
  const CATALOG = [
    // ---------- Initial (30%) ----------
    ['i-criteria', 'initial', 'Criteria & data', 'Design frequency for each drainage element matches the roadway functional classification', 'QCMC', 'P', 'QC checklist: “Verify design storm is consistent with roadway classification.” Hydraulic Design Manual Ch. 4 has the frequency table.'],
    ['i-atlas14', 'initial', 'Criteria & data', 'Rainfall: NOAA Atlas 14 IDF from the Houston District EBDLKUP-2019 spreadsheet (pick the IDF zone)', 'HOUHYD', 'P', 'Houston District posts the EBDLKUP-2019 workbook, user manual and IDF-zone KML. The QC checklist also asks for a plan note saying Atlas 14 rainfall was used.'],
    ['i-survey', 'initial', 'Criteria & data', 'Field survey, vertical datum and historical drainage data collected', 'HDM35', 'S', 'HDM Table 3-1: preliminary review and PS&E review.'],
    ['i-fema', 'initial', 'Criteria & data', 'FEMA FIS / FIRM data, soils, land use; coordinate with the floodplain administrator if NFIP applies', 'HDM35', 'S', 'HDM Table 3-1; PDP 7.7.1–7.7.2 say coordinate early.'],
    ['i-dam', 'initial', 'Hydrology', 'Drainage area maps: bold boundaries, outfalls, flow paths, upstream flow direction, stream names, scale, north arrow', 'QCMC', 'I', 'Deliverable “Drainage Area Sheets” is marked at every milestone. Content from the QC checklist drainage-area-map rows and HDM Table 3-2.', ['dr-odam', 'dr-dam']],
    ['i-runoff', 'initial', 'Hydrology', 'Hydrologic method, watershed parameters (area, C, Tc, slope) and runoff computations', 'HDM35', 'S', 'HDM Table 3-2. QC checklist asks for a hydrologic method table on the sheets.', ['dr-hds-runoff']],
    ['i-peakq', 'initial', 'Hydrology', 'Peak discharges for the design and check (100-yr) floods', 'HDM35', 'S', 'HDM Table 3-2.'],
    ['i-xdrain', 'initial', 'Culverts', 'Cross-drainage locations and preliminary culvert sizes; allowable headwater and outlet velocity criteria', 'HDM34', 'S', 'HDM 3-4: “determine locations and sizes of cross-drainage structures early.” Criteria from HDM Table 3-4.', ['dr-hds-x']],
    ['i-sdlayout', 'initial', 'Storm drain', 'Storm drain schematic: trunklines, laterals, inlets, outfall, flow arrows, preliminary hydraulics', 'HDM35', 'S', 'HDM Table 3-7 (preliminary review).'],
    ['i-sdexist', 'initial', 'Storm drain', 'Evaluate the existing storm drain system (if any)', 'HDM35', 'S', 'HDM Table 3-7.'],
    ['i-ditch', 'initial', 'Channels & ditches', 'Ditch / channel sections, n-values, water surface and velocities (design and check)', 'HDM35', 'S', 'HDM Table 3-3.'],
    ['i-outfall', 'initial', 'Coordination', 'Outfalls identified; tie-in owner contacted (HCFCD, City of Houston, county) where the system drains to theirs', 'PDP77', 'P', 'PDP 7.7.9.1: coordinate with the local agency when tying into its system. Stage assumed.'],
    ['i-pblr', 'initial', 'Bridge-class', 'Preliminary Bridge Layout (PBLR) with hydraulics and scour to Bridge Division (bridges / bridge-class culverts)', 'PSE62', 'S', 'PS&E Manual 6.2.2.3: with Initial (30%) or between 30% and 60%. Mark N/A if none.'],
    ['i-pump', 'initial', 'Pump stations', 'Pump station hydrology and hydraulics (stage-storage, pump capacity, TDH) if a pump station is needed', 'HDM35', 'S', 'HDM Table 3-6. Mark N/A if none.'],
    ['i-util', 'initial', 'Coordination', 'Utility conflicts with drainage identified; drainage easement / ROW needs listed', 'PDP77', 'P', 'PDP 7.7.2, 7.7.7.'],
    ['i-bmp', 'initial', 'SWP3', 'Temporary and permanent stormwater BMPs identified with the District environmental coordinator', 'HDM34', 'P', 'HDM 3-4 (environmental phase).'],
    ['i-qc', 'initial', 'Review', 'Drainage part of the PS&E QC Milestone Checklist filled in for the 30% submittal', 'PSE623', 'S', 'PS&E Manual 6.2.3: complete it for each milestone review and keep it in ProjectWise.'],
    // ---------- Detailed (60%) ----------
    ['d-refine', 'detailed', 'Hydrology', 'H&H refined for the final alignment and profile', 'PDP77', 'P', 'PDP 7.7.1–7.7.2.'],
    ['d-notes', 'detailed', 'Plan notes', 'Drainage notes: hydrologic method, Atlas 14 rainfall, software + version, FPA coordination date, FEMA zone / map no. / effective date, datum, tailwater', 'QCMC', 'P', 'QC checklist “Notes” rows for drainage sheets.', ['dr-odam', 'dr-dam']],
    ['d-ss', 'detailed', 'Storm drain', 'Storm sewer computations sheet (pipe sizes, HGL, velocities)', 'QCMC', 'I', 'Deliverable “H&H Computation Sheets for Culverts and Storm Drain” (all milestones). HDM Table 3-7.', ['dr-hds-ss']],
    ['d-inlet', 'detailed', 'Storm drain', 'Inlet sizing and spacing (spread / ponding) and lateral sizing', 'HDM34', 'P', 'HDM 3-4 PS&E development: final storm drain details.', ['dr-hds-inlet']],
    ['d-sdpp', 'detailed', 'Storm drain', 'Storm drain plan & profile sheets with hydraulic grade line', 'QCMC', 'I', 'Deliverable “Storm Drain Plan and Profile Sheets” is marked at 4 milestones. HDM Table 3-7 puts plan/profile with HGL at PS&E review.', ['dr-pp', 'dr-trunk', 'dr-lat']],
    ['d-culv', 'detailed', 'Culverts', 'Cross culvert layouts (plan + profile/section)', 'QCMC', 'I', 'Deliverable “Cross Culvert Layouts” is marked at 4 milestones. PS&E Manual 3.1.5.3.'],
    ['d-culvchk', 'detailed', 'Culverts', 'Culvert layouts show: HW and TW for design and 100-yr, flow-line elevations and slope, FLOW arrow, end treatment / wingwall, overall length', 'QCMC', 'P', 'QC checklist culvert plan/profile rows. Bridge-class culverts: begin/end stations from inside face of outer walls.'],
    ['d-hds', 'detailed', 'Bridge-class', 'Hydraulic Data Sheets (bridges / bridge-class culverts): design and 100-yr Q, WSE and velocity match the model', 'QCMC', 'P', 'QC checklist: check model convergence up/downstream, opening ≥ existing, bridge rail in the model. PDP 7.7.9.3.', ['dr-hds-x']],
    ['d-ditchpp', 'detailed', 'Channels & ditches', 'Special ditch plan & profile (or on roadway P&P sheets)', 'PDP77', 'P', 'PDP 7.7.9.1.'],
    ['d-det', 'detailed', 'Details', 'Detention / junction box layouts and details (if used)', 'PDP77', 'P', 'PDP 7.7.9.1.', ['dr-det', 'dr-jb']],
    ['d-swp3', 'detailed', 'SWP3', 'SWP3 summary sheet; drainage patterns and discharge points match the drainage design', 'QCMC', 'I', 'Deliverable “SWP3 Summary Sheet” is marked at 4 milestones. HDM Tables 3-9 and 3-10.', ['sw-sum', 'sw-layout']],
    ['d-study', 'detailed', 'Report', 'Drainage study / report draft', 'QCMC', 'I', 'Supporting deliverable “Drainage Study” is marked at 4 milestones.'],
    ['d-qty', 'detailed', 'Quantities', 'Draft drainage quantities and bid items', 'PSE311', 'P', 'PS&E Manual 3.1.1.7 (Drainage Quantity Summary).'],
    ['d-review', 'detailed', 'Review', 'District 60% review comments on drainage answered', 'PSE62', 'S', 'PS&E Manual 6.2.1: full review at least at Detailed (60%) and Final (90/95%).'],
    ['d-qc', 'detailed', 'Review', 'Drainage part of the QC Milestone Checklist filled in for 60%', 'PSE623', 'S', 'PS&E Manual 6.2.3.'],
    // ---------- Final (90/95%) ----------
    ['f-report', 'final', 'Report', 'Final drainage report (signed and sealed) and H&H calcs to the District, then DES-HYD approval BEFORE the 90% submittal', 'PDP77', 'S', 'PDP 7.7.3. Put the scour envelope in the report, not on the plans (QC checklist).'],
    ['f-misc', 'final', 'Details', 'Miscellaneous drainage details (inlet mods, bedding, collars, flumes, bridge deck drains)', 'QCMC', 'I', 'Deliverable “Miscellaneous Drainage Details” is marked at 3 milestones. PS&E Manual 3.1.5.5.', ['dr-bd-welded', 'dr-bd-det', 'dr-bd-sum']],
    ['f-std', 'final', 'Standards', 'Drainage standards picked, Houston District (HOU) sheets where they exist (HIL, MH-A/B, HCFCD …); modified ones marked (MOD)', 'HOUSTD', 'I', 'Deliverable “Drainage Standards” is marked at 3 milestones. PS&E Manual 3.1.5.6 and 3.1.1.2 for the index and (MOD).', ['dr-std']],
    ['f-swstd', 'final', 'SWP3', 'SWP3 standards (EC sheets) picked', 'QCMC', 'I', 'Deliverable “SWP3 Standards” is marked at 3 milestones.', ['sw-std']],
    ['f-riprap', 'final', 'Culverts', 'Riprap type, limits and thickness shown; headwater labeled upstream of bridges for design and 100-yr', 'QCMC', 'P', 'QC checklist bridge/culvert plan rows.'],
    ['f-qtytbl', 'final', 'Quantities', 'Culvert quantity tables (trench excavation, riprap …) match the details, split by phase, bid codes in ascending order', 'QCMC', 'P', 'QC checklist quantity rows: units and descriptions match TxDOT bid items.'],
    ['f-qty', 'final', 'Quantities', 'Drainage Quantity Summary complete and checked item by item; bid codes and measurement methods right', 'PSE623', 'P', 'PS&E Manual 6.2.3 and 3.1.1.7.'],
    ['f-spec', 'final', 'Specs', 'Speclist and special provisions cover the drainage items', 'PRESUB', 'P', 'Pre-submittal guidance: check before the 100% submittal.'],
    ['f-phase', 'final', 'Coordination', 'Utility conflicts resolved; interim drainage for each construction phase', 'PDP77', 'P', 'PDP 7.7.9.1.'],
    ['f-review', 'final', 'Review', 'District 90% review comments on drainage answered', 'PSE62', 'S', 'PS&E Manual 6.2.1.'],
    ['f-qc', 'final', 'Review', 'Drainage part of the QC Milestone Checklist filled in for 90%', 'PSE623', 'S', 'PS&E Manual 6.2.3.'],
    // ---------- Sealed (100%) ----------
    ['s-seal', 'sealed', 'Plan sheets', 'Drainage sheets signed, sealed and dated; standards approval note', 'PSE311', 'P', 'PS&E Manual 3.1.1.2. Quantity Summary sheets are not sealed.'],
    ['s-eq', 'sealed', 'Quantities', 'E&Q sheet matches the Quantity Summary and the TxDOTCONNECT estimate', 'PSE311', 'S', 'PS&E Manual 3.1.1.6.'],
    ['s-est', 'sealed', 'Quantities', 'Engineer’s estimate sealed in TxDOTCONNECT', 'PSE623', 'S', 'PS&E Manual 6.2.3: unsealed estimates block the proposal.'],
    ['s-spec', 'sealed', 'Specs', 'Speclist and General Notes final for drainage', 'PRESUB', 'S', 'Pre-submittal guidance.'],
    ['s-calc', 'sealed', 'Records', 'Design calculation documentation and drainage report filed in the project record', 'QCMC', 'A', 'Supporting deliverable “Design Calculation Documentation” is marked at one milestone only; which one could not be read. PDP 7.7.3 for the file of record.'],
    ['s-qc', 'sealed', 'Review', 'Final engineering review recorded on the QC Milestone Checklist', 'PSE623', 'S', 'PS&E Manual 6.2.3.'],
    // ---------- Ready to Let ----------
    ['r-match', 'rtl', 'Letting', 'Drainage bid items and quantities match between plan set and TxDOTCONNECT', 'PRESUB', 'S', 'Pre-submittal guidance (engineer’s estimate).'],
    ['r-review', 'rtl', 'Letting', 'Final engineering review done before the RTL submittal to DES', 'PSE62', 'S', 'PS&E Manual 6.2.'],
  ];
  const CAT = new Map(CATALOG.map((c) => [c[0], c]));

  let seq = 0;
  function uid() { seq = (seq + 1) % 1e6; return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + seq.toString(36); }
  function fromCatalog(c) {
    return { id: uid(), key: c[0], stage: c[1], group: c[2], title: c[3], status: 'Not started', owner: '', due: '', notes: '' };
  }
  function clean(v, n) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n || 300); }
  function isDate(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')); }

  /* make st.pse safe to use; drops packages that no longer exist */
  function ensure(st) {
    const p = st.pse && typeof st.pse === 'object' && !Array.isArray(st.pse) ? st.pse : {};
    p.v = VERSION;
    p.pkgs = p.pkgs && typeof p.pkgs === 'object' && !Array.isArray(p.pkgs) ? p.pkgs : {};
    const ids = new Set((st.subs || []).map((s) => s.id));
    for (const k of Object.keys(p.pkgs)) {
      const g = p.pkgs[k];
      if (!ids.has(k) || !g || typeof g !== 'object') { delete p.pkgs[k]; continue; }
      g.hidden = Array.isArray(g.hidden) ? g.hidden.filter((x) => CAT.has(x)) : [];
      g.items = (Array.isArray(g.items) ? g.items : []).filter((it) => it && typeof it === 'object');
      for (const it of g.items) { /* fix in place so callers holding a task keep a live reference */
        if (typeof it.id !== 'string' || !it.id) it.id = uid();
        if (typeof it.key !== 'string' || !CAT.has(it.key)) it.key = '';
        if (!STAGE_KEYS.includes(it.stage)) it.stage = 'initial';
        it.group = clean(it.group, 60) || 'Custom';
        it.title = clean(it.title) || 'Task';
        if (!STATUSES.includes(it.status)) it.status = 'Not started';
        it.owner = clean(it.owner, 80);
        if (!isDate(it.due)) it.due = '';
        it.notes = String(it.notes == null ? '' : it.notes).slice(0, 4000);
      }
    }
    st.pse = p;
    return p;
  }
  function hasPkg(st, subId) { return !!(st.pse && st.pse.pkgs && st.pse.pkgs[subId]); }
  /* package checklist; built from CATALOG the first time (create !== false) */
  function pkg(st, subId, create) {
    const p = ensure(st);
    if (!p.pkgs[subId] && create !== false) {
      if (!(st.subs || []).some((s) => s.id === subId)) throw new Error('Unknown package');
      p.pkgs[subId] = { items: CATALOG.map(fromCatalog), hidden: [] };
    }
    return p.pkgs[subId] || null;
  }
  function findItem(st, subId, id) { const g = pkg(st, subId, false); const it = g && g.items.find((x) => x.id === id); if (!it) throw new Error('Task not found'); return it; }
  function itemsOf(st, subId, stage) { const g = pkg(st, subId, false); return g ? g.items.filter((it) => !stage || it.stage === stage) : []; }
  function addItem(st, subId, f) {
    f = f || {};
    const title = clean(f.title);
    if (!title) throw new Error('Type a task name.');
    const stage = STAGE_KEYS.includes(f.stage) ? f.stage : 'initial';
    const it = { id: uid(), key: '', stage, group: clean(f.group, 60) || 'Custom', title, status: 'Not started', owner: '', due: '', notes: '' };
    pkg(st, subId).items.push(it);
    return it;
  }
  function updateItem(st, subId, id, f) {
    const it = findItem(st, subId, id);
    if ('title' in f) { const t = clean(f.title); if (!t) throw new Error('A task needs a name.'); it.title = t; }
    if ('status' in f) { if (!STATUSES.includes(f.status)) throw new Error('Unknown status'); it.status = f.status; }
    if ('owner' in f) it.owner = clean(f.owner, 80);
    if ('due' in f) { if (f.due && !isDate(f.due)) throw new Error('Due date must be YYYY-MM-DD'); it.due = f.due || ''; }
    if ('notes' in f) it.notes = String(f.notes == null ? '' : f.notes).slice(0, 4000);
    if ('stage' in f) { if (!STAGE_KEYS.includes(f.stage)) throw new Error('Unknown stage'); it.stage = f.stage; }
    if ('group' in f) it.group = clean(f.group, 60) || 'Custom';
    return it;
  }
  function removeItem(st, subId, id) {
    const g = pkg(st, subId, false); if (!g) return;
    const it = g.items.find((x) => x.id === id); if (!it) return;
    g.items = g.items.filter((x) => x !== it);
    if (it.key && !g.hidden.includes(it.key)) g.hidden.push(it.key);
  }
  /* catalog tasks not in the package (removed by hand, or added to the catalog later) */
  function missing(st, subId) {
    const g = pkg(st, subId, false); if (!g) return CATALOG.slice();
    const have = new Set(g.items.map((x) => x.key).filter(Boolean));
    return CATALOG.filter((c) => !have.has(c[0]));
  }
  function restoreMissing(st, subId) {
    const g = pkg(st, subId), add = missing(st, subId);
    for (const c of add) {
      const it = fromCatalog(c), stageIdx = STAGE_KEYS.indexOf(c[1]);
      /* put it after the last task of its stage so stages stay together */
      let at = -1; g.items.forEach((x, i) => { if (STAGE_KEYS.indexOf(x.stage) <= stageIdx) at = i; });
      g.items.splice(at + 1, 0, it);
    }
    g.hidden = [];
    return add.length;
  }
  /* copy one package's task list (custom tasks, groups, owners, due dates) to another; status and notes start fresh */
  function copyPackage(st, fromId, toId) {
    if (fromId === toId) throw new Error('Pick a different package.');
    const a = pkg(st, fromId, false); if (!a) throw new Error('That package has no PS&E tasks yet.');
    const p = ensure(st);
    p.pkgs[toId] = { items: a.items.map((it) => Object.assign({}, it, { id: uid(), status: 'Not started', notes: '' })), hidden: a.hidden.slice() };
    return p.pkgs[toId];
  }
  function catalogInfo(it) {
    const c = it && it.key ? CAT.get(it.key) : null;
    if (!c) return { src: null, basis: 'A', note: 'Added by you.', secs: [] };
    return { src: SOURCES[c[4]] ? Object.assign({ key: c[4] }, SOURCES[c[4]]) : null, basis: c[5], note: c[6] || '', secs: c[7] || [] };
  }
  function isOverdue(it, today) { return !!it.due && it.status !== 'Done' && it.status !== 'N/A' && it.due < today; }
  function stats(items, today) {
    let total = 0, done = 0, review = 0, prog = 0, na = 0, overdue = 0;
    for (const it of items) {
      if (it.status === 'N/A') { na++; continue; }
      total++;
      if (it.status === 'Done') done++; else if (it.status === 'In review') review++; else if (it.status === 'In progress') prog++;
      if (today && isOverdue(it, today)) overdue++;
    }
    return { total, done, review, prog, na, overdue, open: total - done, pct: total ? Math.round(done / total * 100) : 0 };
  }
  /* tracker milestone that matches each stage (first by name), for the stage date */
  function stageDates(st) {
    const out = {};
    for (const s of STAGES) {
      const m = (st.milestones || []).find((x) => s.ms.test(String(x.name || '')));
      out[s.key] = m ? { id: m.id, name: m.name, date: m.date || '' } : null;
    }
    return out;
  }
  /* the stage the package is working toward: first stage with open tasks */
  function currentStage(st, subId) {
    const items = itemsOf(st, subId);
    for (const s of STAGES) if (stats(items.filter((x) => x.stage === s.key)).open > 0) return s.key;
    return STAGES[STAGES.length - 1].key;
  }
  /* sheets in the tracker that a task covers, from the package's sections with those keys */
  function sheetsFor(st, subId, it) {
    const secs = catalogInfo(it).secs;
    const sub = (st.subs || []).find((s) => s.id === subId);
    if (!sub || !secs.length) return null;
    const sheets = (sub.segments || []).filter((g) => secs.includes(g.key)).flatMap((g) => g.sheets || []);
    const done = sheets.filter((x) => x.status === 'Done').length;
    return { n: sheets.length, done, pct: sheets.length ? Math.round(done / sheets.length * 100) : 0 };
  }
  function summary(st, subs, today) {
    return subs.map((sub) => {
      const items = itemsOf(st, sub.id);
      return { sub, started: hasPkg(st, sub.id), all: stats(items, today), stages: STAGES.map((s) => ({ stage: s, stats: stats(items.filter((x) => x.stage === s.key), today) })) };
    });
  }
  function csvCell(v) { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function toCSV(st, subId) {
    const rows = [['Stage', 'Group', 'Task', 'Status', 'Owner', 'Due', 'Notes', 'Basis', 'Source']];
    for (const s of STAGES) for (const it of itemsOf(st, subId, s.key)) { const c = catalogInfo(it); rows.push([s.name, it.group, it.title, it.status, it.owner, it.due, it.notes, c.basis, c.src ? c.src.url : '']); }
    return rows.map((r) => r.map(csvCell).join(',')).join('\n');
  }
  return { VERSION, SOURCES, STAGES, STAGE_KEYS, STATUSES, BASIS, CATALOG, ensure, hasPkg, pkg, itemsOf, addItem, updateItem, removeItem, missing, restoreMissing, copyPackage, catalogInfo, isOverdue, stats, stageDates, currentStage, sheetsFor, summary, toCSV };
});
