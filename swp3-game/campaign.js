/* SW3P Designer - campaign data and pure game rules around the simulation (no DOM, node-testable):
 * which controls each site hands you, the field guide text, the pre-storm plan checks,
 * the "Inspector" cases (find the problems in somebody else's plan) and progress / ranks.
 * Every number in the guide text is documented in rules-sources.md.
 */
(function (root) {
  'use strict';

  // ---- field guide: one entry per control. where = one line, facts = the numbers to remember. ----
  var GUIDE = {
    fence: { flow: 'Sheet flow', where: 'Along the contour at the downhill edge of bare soil.',
      facts: ['Sheet flow only: water spread thin over the ground.', 'Up to 2 acres draining to it.', 'Not across a ditch, not on a slope steeper than 3:1.'],
      rule: 'Click a square: the fence snaps to the side the water leaves by, so it always sits across the flow. Drag to draw a whole run. It fails in a ditch (undercut) or when more than 2 ac drains to it (overtopped).',
      basis: 'TxDOT EC(1)-16 Sediment Control Fence Usage Guidelines: place near the downstream perimeter along a contour for overland (sheet) runoff; not recommended for drainage area larger than 2 acres; size for 100 GPM/ft²; 2-yr storm may be used. TxDOT 2024 Spec Item 506.4.4.8: posts 6–8 ft apart.',
      game: 'Game rule: a working fence traps 85% of passing sediment, a failed one 5%. Undercut in a ditch or on a slope steeper than 3:1.' },
    exit: { flow: 'Truck traffic', where: 'On the access where trucks leave the site.',
      facts: ['A pad of crushed rock that knocks mud off tires.', 'At least 50 ft long; 14 ft wide one-way, 20 ft two-way.', 'Type 1: at least 8 in. of crushed aggregate.'],
      rule: 'Place on the marked SITE ACCESS where trucks leave. Without it, mud is tracked onto the road.',
      basis: 'TxDOT 2024 Spec Item 506.4.4: construction exits at least 14 ft wide one-way / 20 ft two-way; Type 1 at least 8 in. deep crushed aggregate. TxDOT EC(3)-16: Type 1 length not less than 50 ft, graded to drain to a sediment trapping device.',
      game: 'Game rule: a missing exit adds a fixed tracked-mud load.' },
    dam: { flow: 'Ditch flow', where: 'Across a ditch, repeated down its length.',
      facts: ['For concentrated flow in ditches and swales.', '18 in. high (Type 2, wrapped in wire mesh).', 'Spacing = dam height ÷ ditch slope: 100 ft at 1.5%.'],
      rule: 'Place in DITCH squares. The next dam downstream can be no farther than dam height ÷ ditch slope (18 in. at 1.5% → 100 ft = 2 squares). Too far apart and sediment scours between dams. On sheet flow it is wasted money. Never in the creek.',
      basis: 'TxDOT 2024 Spec Item 506.4.4.1: Types 1 & 2 at least 18 in. high, 2 ft top width, slopes 2:1 or flatter. TxDOT EC(2)-16: Type 2 (18 in., wire mesh) for ditches and swale outlets; Type 1 recommended for ≤5 ac; Type 1 not for high velocity (~8 ft/s); Type 3 (36 in.) for stream flow only as shown on plans.',
      game: 'Game rule: spacing = height ÷ slope (downstream dam top level with upstream toe, common check-dam practice); trap 75% ok / 35% too far; blown out above 6% ditch slope; any dam in the creek is a violation in this game.' },
    inlet: { flow: 'Storm inlet', where: 'Wrapped around a storm inlet.',
      facts: ['Erosion control logs ring the inlet.', 'Up to 5 acres draining to it.', 'The last line of defense, not the first.'],
      rule: 'Place on a storm INLET. It holds sediment if 5 ac or less drains to the inlet; bigger areas (or bigger storms) bypass it.',
      basis: 'TxDOT EC(9)-16 Erosion Control Log: logs at drop/curb inlets; log sediment trap drainage area should not exceed 5 acres; trap capacity 1,800 CF/ac.',
      game: 'Game rule: traps 60% when ok, 15% when overtopped. Drainage area is scaled by storm size vs. the 2-yr design storm.' },
    washout: { flow: 'Concrete work', where: 'On sites with a concrete pour, well away from water.',
      facts: ['A lined pit where concrete trucks rinse out.', '50 ft or more from inlets, ditches and water.', 'Only needed when there is concrete work.'],
      rule: 'Needed on sites with concrete work. Keep it at least 50 ft (1 square, diagonals too) away from storm inlets, ditches and the creek.',
      basis: 'No TxDOT number verified for this. EPA Stormwater BMP fact sheet "Concrete Washout" (epa.gov): washout facilities should not be placed within 50 ft of storm drains, open ditches, or waterbodies.',
      game: 'Game rule: a missing or too-close washout adds a fixed washwater load; cost $650 is a game value.' },
    basin: { flow: 'Collected flow', where: 'At a low point where the site’s flow collects.',
      facts: ['Holds runoff long enough for sediment to settle.', '3,600 cubic feet of storage per acre drained.', 'Required when 10 or more acres are disturbed at once.'],
      rule: 'Dig at a LOW POINT where flow collects (at least 0.75 ac). Size: 3,600 cf per acre drained; one basin block holds 10,800 cf (3 ac). Click the same square again to stack up to 3 blocks. Too small and it overtops.',
      basis: 'TxDOT 2024 Spec Item 506.4.4.5.1: sediment basins provide 3,600 cf of storage per acre drained (required where 10 or more acres are disturbed at one time). Cost from TxDOT bid tabs (Item 506 earthwork for erosion & sediment control).',
      game: 'Game rule: one basin block = 10,800 cf; traps 85% when sized OK, 20% when undersized; needs at least 0.75 ac draining to it; in the creek = violation.' },
    seed: { flow: 'Bare soil', where: 'On bare soil that will sit idle.',
      facts: ['Stops erosion at the source instead of catching it later.', 'Start within 14 days after work stops.', 'Takes time: full cover after two storms.'],
      rule: 'Temporary seeding + straw mulch on bare soil. Cheap, but it GROWS IN: mulch only at first, full grass cover after 2 storms. On a slope steeper than 3:1 it washes off unless a blanket covers it.',
      basis: 'TxDOT 2024 Spec Item 506.4.3.2: initiate stabilization of disturbed areas no more than 14 days after work there stops (per TPDES CGP TXR150000). Prices from TxDOT bid tabs (Items 164 / 162).',
      game: 'Game rule: erosion is 80% of bare soil on the first storm, 60% on the second, 40% once grown in (each Rain Check counts as a storm).' },
    dike: { flow: 'Clean run-on', where: 'On clean ground just above the work.',
      facts: ['Turns clean hillside water around the site.', 'Up to 5 acres per dike.', 'At least 18 in. high, outlet onto stable ground.'],
      rule: 'Place on the clean GRASS just above the disturbed area. It catches run-on from upslope and carries it around the site, so less water reaches the controls below. On bare soil it would divert dirty water: wasted.',
      basis: 'TxDOT EC(4)-16 Dikes, usage guidelines: a dike may be used to intercept runoff and divert it around unstabilized areas; drainage area contributing runoff to a dike should not exceed 5 acres; spacing 100 ft (slope over 10%), 200 ft (5–10%), 300 ft (under 5%); outlet intercepted runoff to a stabilized area. Typical section: 18 in. min. height, 2 ft min. top width. Item 506.4.4.5.1: place dikes and swales to prevent runoff spillover or to divert runoff.',
      game: 'Game rule: a working dike square removes everything draining to it from the flow below (assumes a stabilized outlet). Dike spacing is not checked. Cost = Item 506 earthwork $/CY x 13.9 CY per 50 LF.' },
    blanket: { flow: 'Steep bare slope', where: 'On bare slopes steeper than 3:1.',
      facts: ['A mat that holds soil and seed on a steep face.', 'Needed where the slope is steeper than 3:1.', 'Goes down within 24 hours of seeding.'],
      rule: 'Erosion control blanket on bare soil. Needed on slopes steeper than 3:1, where seed and mulch alone wash off. Combine with seed: the blanket holds the seed until grass grows. Blankets are for sheet flow; concentrated flow still gullies through.',
      basis: 'TxDOT Standard Specifications Item 169 Soil Retention Blankets: Class 1 slope protection, Type A/B for slopes 3:1 or flatter (clay/sandy), Type C/D for slopes steeper than 3:1; Class 2 is flexible channel liner. Place within 24 hr after seeding; product from the Erosion Control Approved Products list. Price: Item 169 Cl 1 Ty C bid tabs.',
      game: 'Game rule: blanket = 15% of bare-soil erosion (x seed factor when seeded); seed alone on a slope steeper than 3:1 = washed out (90%); silt fence on a slope steeper than 3:1 is undercut.' },
    psd: { flow: 'Flow over a steep slope', where: 'At the top of a steep slope where flow collects.',
      facts: ['A pipe that carries water down the slope instead of over it.', 'Up to 5 acres; pipe 12 to 30 in. picked by area.', 'Always needs riprap at the outlet.'],
      rule: 'Pipe slope drain: place at the top of a steep slope where flow concentrates. It carries the water down to the toe instead of letting it cut a gully. Needs a riprap apron at the outlet, or the jet scours the toe. Max 5 ac.',
      basis: 'TxDOT EC(7)-16 Temporary Pipe Slope Drains: PSD 12/18/21/24/30 in. for max drainage area 0.5/1.5/2.5/3.5/5.0 ac; drainage area should not exceed 5 ac; a 25-yr storm may be used for the flow rate; inlet pipe slope 3% min.; embankment at least 12 in. above the top of the pipe; hold-downs max 10 ft apart; energy dissipator of concrete or rubble riprap 6 x dia long, 3 x dia wide (Detail A). Item 506.4.4.2.',
      game: 'Game rule: over 5 ac (storm-adjusted) the dike entrance overtops and the slope gullies; gully and scour loads are game values. Pipe cost $1,800 is a game value (no recent TxDOT bid price found).' },
    apron: { flow: 'Pipe outlet', where: 'At the outlet of a pipe slope drain.',
      facts: ['Rock that breaks the jet leaving the pipe.', '6 pipe diameters long, 3 wide.', 'Useless anywhere but a pipe outlet.'],
      rule: 'Riprap energy dissipator at the OUTLET of a pipe slope drain (the first flatter square at the toe). Anywhere else it does nothing.',
      basis: 'TxDOT EC(7)-16 Detail A: concrete or rubble riprap energy dissipator at the pipe outlet, 6 x pipe dia long and 3 x dia wide. Item 506.4.4.2: construct energy dissipaters as shown; riprap per Item 432. Price: Item 432 stone riprap (Ty R, dry, 18 in.) bid tabs.',
      game: 'Game rule: needs a pipe slope drain outlet on this square; in the creek = violation.' },
    curtain: { flow: 'Work in the water', where: 'Floating in the water, around in-water work.',
      facts: ['Slow water only: 5 ft/s or less.', 'Ends tied to the bank so the work is fully enclosed.', 'In place before the work starts.'],
      rule: 'Floating turbidity curtain for work IN the water. Place it on water squares to make a closed line around the muddy in-water work; the bank closes the ends. Only in slow water (5 ft/s or less) where the skirt reaches near the bottom (6 ft deep or less). Deploy it in your first plan, before the work starts.',
      basis: 'TxDOT Special Specification 5129 Floating Turbidity Barrier (08-21, statewide): FTB and installation must handle flow up to 5 ft/s (~3 knots); place the FTB before any work that could affect the area; when next to a shoreline or bank, secure the ends to fully enclose the area; enough ballast to anchor along the bottom; 18–22 oz PVC-coated nylon float section, bright yellow or orange, at least 6 in. freeboard; 5/16 in. chain ballast; lighted buoys every 100 ft when shown on plans; paid per linear foot.',
      game: 'Game rule: max 6 ft water depth (standard 5 ft skirt reaching within about 1 ft of the bottom, per a TxDOT/TTI sediment-control report); a closed ring traps 90% of the in-water work plume and any runoff entering the enclosed water; deployed after a storm = late (40%); cost $1,250 per 50 LF is a game value.' }
  };
  var ORDER = ['fence', 'exit', 'dam', 'inlet', 'washout', 'basin', 'seed', 'dike', 'psd', 'apron', 'blanket', 'curtain'];

  // ---- sites: which controls are in the toolbox, which are new, and the one idea the site teaches ----
  var SITES = {
    1: { tools: ['fence', 'exit'], intro: ['fence', 'exit'], idea: 'Sheet flow', teaches: 'Silt fence along the contour' },
    2: { tools: ['fence', 'dam', 'exit'], intro: ['dam'], idea: 'Ditch flow', teaches: 'Spacing rock filter dams' },
    3: { tools: ['fence', 'inlet', 'basin', 'washout', 'exit'], intro: ['inlet', 'washout', 'basin'], idea: 'Storm margin', teaches: 'Plan for a bigger storm than the forecast' },
    4: { tools: ['fence', 'seed', 'washout', 'exit'], intro: ['seed'], idea: 'Reading the ground', teaches: 'Water leaves a ridge on two sides' },
    5: { tools: ['fence', 'dam', 'seed', 'exit'], intro: [], idea: 'Changing slope', teaches: 'Dam spacing tightens as a ditch steepens' },
    6: { tools: ['fence', 'inlet', 'seed', 'basin', 'exit'], intro: [], idea: 'Inlet limits', teaches: 'When inlet protection is not enough' },
    7: { tools: ['fence', 'basin', 'dam', 'seed', 'exit'], intro: [], idea: 'Basin sizing', teaches: '3,600 cubic feet per acre' },
    8: { tools: ['dike', 'psd', 'apron', 'blanket', 'seed', 'fence', 'exit'], intro: ['dike', 'psd', 'apron', 'blanket'], idea: 'Steep ground', teaches: 'Dikes, pipe slope drains and blankets' },
    9: { tools: ['curtain', 'fence', 'seed', 'exit'], intro: ['curtain'], idea: 'Work in the water', teaches: 'Floating turbidity curtain' }
  };

  // ---- plan checks: the "is anything missing" list shown while planning (forecast storm) ----
  function planChecks(S, L, controls, sim) {
    sim = sim || S.simulate(L, controls, { intensity: L.forecast.intensity });
    var out = [], ev = sim.evals;
    function any(type) { return controls.some(function (c, k) { return c.type === type && ev[k].status === 'ok'; }); }
    if (L.types.indexOf('A') >= 0) out.push({ id: 'exit', label: 'Trucks leave over a construction exit', ok: any('exit') });
    if (L.concrete) out.push({ id: 'washout', label: 'Concrete washout, 50 ft from water', ok: any('washout') });
    if (L.requireBasin) out.push({ id: 'basin', label: 'Sediment basin big enough (10+ ac disturbed)', ok: any('basin') });
    if (L.types.indexOf('W') >= 0) out.push({ id: 'curtain', label: 'In-water work closed in by a curtain', ok: !!(sim.curtainRegion && sim.curtainRegion.trap > 0) });
    out.push({ id: 'budget', label: 'Within budget', ok: sim.cost <= L.budget });
    return out;
  }

  // ---- Inspector cases: a finished plan with mistakes in it. Find them before the storm does. ----
  function row(t, y, x0, x1) { var r = []; for (var x = x0; x <= x1; x++) r.push([t, x, y]); return r; }
  function col(t, x, y0, y1, step) { var r = []; for (var y = y0; y <= y1; y += (step || 1)) r.push([t, x, y]); return r; }
  var CASES = [
    { id: 'ditch', level: 2, title: 'The ditch nobody checked', by: 'a rushed subcontractor',
      story: 'The pad drains to the roadside ditch. The plan has rock dams, some fence, and the trucks are already hauling.',
      plan: [].concat(col('dam', 15, 2, 18, 4), [['fence', 15, 12]], col('fence', 13, 2, 17)) },
    { id: 'swale', level: 3, title: 'It held in the last storm', by: 'the previous inspector',
      story: 'A neat fence row along the toe of the slope, logs on the inlet and a washout. It was fine in a 2-year storm. A 10-year storm is on the way.',
      plan: [].concat(row('fence', 12, 3, 16), [['inlet', 10, 14], ['washout', 11, 15], ['exit', 6, 12], ['dam', 9, 6]]) },
    { id: 'chain', level: 5, title: 'Same spacing all the way down', by: 'a copy-and-paste detail',
      story: 'Rock dams every 100 ft, top to bottom. Read the ditch slope as you go down before you sign off on it.',
      plan: [].concat(col('dam', 13, 1, 19, 2), [['exit', 12, 4]]) },
    { id: 'inlets', level: 6, title: 'Three inlets, three logs', by: 'the standard detail',
      story: 'Every curb inlet got the same logs and the crew called it done. A 10-year storm is coming. Do all three inlets see the same water?',
      plan: [['inlet', 2, 11], ['inlet', 10, 11], ['inlet', 17, 11]] },
    { id: 'basin', level: 7, title: 'One basin should do it', by: 'a tight budget',
      story: 'Fourteen acres are open above the creek. The plan has a sediment basin at the swale and silt fence along the whole bottom edge.',
      plan: [].concat([['basin', 9, 15]], row('fence', 14, 1, 18), [['exit', 18, 1]]) },
    { id: 'fill', level: 8, title: 'The fill slope', by: 'a plan drawn in the office',
      story: 'A new highway fill above a creek, with dikes, a pipe slope drain, seed and fence. It looks complete on paper. Check the steep face and follow the pipe to its end.',
      plan: [].concat(row('dike', 4, 6, 14), [['psd', 10, 9]], row('seed', 9, 6, 14), row('seed', 10, 6, 14), [['fence', 7, 10], ['fence', 13, 10]], col('fence', 9, 5, 8), col('fence', 11, 5, 8), [['exit', 14, 5]]) },
    { id: 'curtain', level: 9, title: 'Curtain across the channel', by: 'the outfall crew',
      story: 'The crew strung the turbidity curtain out in the main channel, to be safe. Read the water before you agree.',
      plan: [].concat(row('curtain', 11, 4, 12), row('fence', 7, 5, 11)) }
  ];
  var MISSING = { '-1': { id: 'exit', label: 'No construction exit' }, '-2': { id: 'washout', label: 'No concrete washout' }, '-3': { id: 'basin', label: 'No sediment basin' }, '-4': { id: 'curtain', label: 'In-water work not enclosed' } };
  var MISSING_LIST = ['exit', 'washout', 'basin', 'curtain'];
  function caseControls(c, W) { return c.plan.map(function (p) { return { type: p[0], tile: p[2] * W + p[1], round: 0 }; }); }
  // What is really wrong with a plan, grouped the way a person would say it: "the dams are too far apart" is one finding.
  function findings(S, L, controls) {
    var r = S.score(L, controls), groups = {}, list = [];
    r.failed.forEach(function (f) {
      if (f.control) {
        var key = f.control.type + ':' + f.status, g = groups[key];
        if (!g) { g = groups[key] = { key: key, type: f.control.type, status: f.status, tiles: [], reason: f.reason }; list.push(g); }
        if (g.tiles.indexOf(f.control.tile) < 0) g.tiles.push(f.control.tile);
      } else {
        var m = MISSING[f.index]; if (!m) return;
        if (controls.some(function (c) { return c.type === m.id; })) return; // it is there and broken: already a finding
        list.push({ key: 'missing:' + m.id, missing: m.id, status: 'missing', tiles: [], reason: f.reason });
      }
    });
    return { list: list, score: r };
  }
  // flagged: { tiles: [tile, ...], missing: [id, ...] }
  function gradeCase(list, controls, flagged) {
    var ft = flagged.tiles || [], fm = flagged.missing || [], found = 0, bad = {};
    list.forEach(function (g) {
      g.tiles.forEach(function (t) { bad[t] = true; });
      g.found = g.missing ? fm.indexOf(g.missing) >= 0 : g.tiles.some(function (t) { return ft.indexOf(t) >= 0; });
      if (g.found) found++;
    });
    var falseAlarms = ft.filter(function (t) { return !bad[t]; }).length + fm.filter(function (m) { return !list.some(function (g) { return g.missing === m; }); }).length;
    var total = list.length, net = Math.max(0, found - falseAlarms);
    var stars = total && found === total && !falseAlarms ? 3 : net >= Math.ceil(total * 2 / 3) ? 2 : net >= 1 ? 1 : 0;
    return { found: found, total: total, falseAlarms: falseAlarms, stars: stars };
  }

  // ---- progress (same localStorage key as the old game, so earned stars carry over) ----
  var SAVE_KEY = 'swp3-game-v1';
  function normalize(p) {
    p = p && typeof p === 'object' ? p : {};
    var out = { stars: {}, best: {}, cases: {}, seen: {}, sol: {}, tutDone: !!p.tutDone };
    ['stars', 'best', 'cases', 'seen', 'sol'].forEach(function (k) { var o = p[k]; if (o && typeof o === 'object') Object.keys(o).forEach(function (q) { out[k][q] = k === 'seen' || k === 'sol' ? !!o[q] : Math.max(0, +o[q] || 0); }); });
    Object.keys(out.stars).forEach(function (q) { out.stars[q] = Math.min(3, out.stars[q] | 0); });
    Object.keys(out.cases).forEach(function (q) { out.cases[q] = Math.min(3, out.cases[q] | 0); });
    return out;
  }
  function totals(p, levelCount) {
    var site = 0, cs = 0, n;
    for (n = 1; n <= levelCount; n++) site += p.stars[n] || 0;
    CASES.forEach(function (c) { cs += p.cases[c.id] || 0; });
    return { site: site, siteMax: levelCount * 3, cases: cs, casesMax: CASES.length * 3, all: site + cs, max: levelCount * 3 + CASES.length * 3 };
  }
  var RANKS = [[0, 'New on the job'], [6, 'Field technician'], [15, 'SW3P inspector'], [27, 'Site designer'], [40, 'Stormwater lead'], [48, 'Keeper of the creek']];
  function rank(stars) {
    var k = 0; for (var i = 0; i < RANKS.length; i++) if (stars >= RANKS[i][0]) k = i;
    return { name: RANKS[k][1], index: k, next: RANKS[k + 1] ? { name: RANKS[k + 1][1], at: RANKS[k + 1][0] } : null };
  }
  function nextSite(p, levelCount) { for (var n = 1; n <= levelCount; n++) if (!(p.stars[n] >= 1)) return n; return 0; }

  var STATUS_WORD = { ok: 'held', overtopped: 'overtopped', undercut: 'undercut', wasted: 'wasted', spacing: 'too far apart', 'blown out': 'blown out', violation: 'violation', undersized: 'too small',
    'too close': 'too close to water', 'washed out': 'washed out', scour: 'outlet scoured', 'too deep': 'water too deep', late: 'placed too late', missing: 'missing' };

  var api = { GUIDE: GUIDE, ORDER: ORDER, SITES: SITES, CASES: CASES, MISSING: MISSING, MISSING_LIST: MISSING_LIST, STATUS_WORD: STATUS_WORD, planChecks: planChecks, caseControls: caseControls, findings: findings, gradeCase: gradeCase,
    SAVE_KEY: SAVE_KEY, normalize: normalize, totals: totals, rank: rank, RANKS: RANKS, nextSite: nextSite, row: row, col: col };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SWP3Campaign = api;
})(this);
