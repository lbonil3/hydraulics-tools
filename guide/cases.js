/* Drainage Design Guide: case studies.
   Three made-up teaching projects followed from scoping to the final report.
   Every number is computed by the same formulas as the worked examples (GuideDeep.calc),
   and each result feeds the next step, so nothing here is typed by hand.
   Inputs are invented for teaching. No TxDOT criteria are stated here: where a project
   needs a limit, it is labeled "assumed for this teaching project" and links to the topic with the sourced rule. */
(function (root) {
  'use strict';
  var Deep = root.GuideDeep || (typeof require === 'function' ? require('./deep.js') : null);
  function f(x, dp) { return Number(x).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }); }
  /* made-up rainfall curve i = b / (tc + d)^e, the same form as the Rational example */
  var IDF10 = { e: 0.8, b: 72, d: 10 }, IDF100 = { e: 0.8, b: 105, d: 10 };
  function rat(A, C, tc, idf) { return { A: A, C: C, tc: tc, e: idf.e, b: idf.b, d: idf.d }; }

  var CASES = [
    {
      id: 'urban-widening',
      title: 'Urban widening with curb, inlets and a storm drain',
      blurb: 'A two-lane road becomes four lanes with curb and gutter. Follow the water from the pavement to the outfall.',
      facts: [
        ['Project', 'Sample Road A, 0.6 mile of widening (made up)'],
        ['Setting', 'Suburban, curb and gutter, 2% cross slope, 1% grade falling to one low point'],
        ['Outfall', 'An existing roadside ditch at the low point'],
        ['Assumed for this teaching project', 'Design storm 10-year for inlets and pipes, 100-year as the check; allowable spread 12 ft. On a real job read both from the criteria tables.']
      ],
      stages: [
        {
          phase: 'start', title: 'Scope the job', topics: ['scoping', 'criteria'],
          text: ['The scope says: widen to four lanes, add curb and gutter, and carry the new pavement runoff to the existing ditch at the low point. That one sentence already tells you the drainage tasks: inlets, a storm drain trunk, an outfall, and a check that the extra pavement does not hurt the ditch downstream.'],
          decide: ['Functional class and design storms are written down before any sizing, with the table they came from.', 'Survey is requested for the gutter line, the low point and 300 ft of the outfall ditch.', 'The district drainage reviewer is asked which software they expect for the storm drain.'],
          sheets: ['Drainage area map (started)']
        },
        {
          phase: 'hydro', title: 'How much water reaches each inlet', topics: ['rational', 'rainfall'],
          text: ['The areas are small pavement strips, so the Rational method fits. The first try sends 0.9 acre to one inlet on each side. Time of concentration on pavement this short is below the minimum, so the minimum is used.'],
          calcs: [
            { id: 'q1', key: 'rational', title: 'First try: 0.9 acre to one inlet', n: rat(0.9, 0.85, 10, IDF10),
              note: function (r) { return 'One inlet would receive ' + f(r.Q, 1) + ' cfs. Hold that number: the spread check next decides whether one inlet per side is enough.'; },
              check: function (r) { return r.Q > 4.5 && r.Q < 5.5; } }
          ],
          decide: ['Runoff coefficient and intensity are recorded with their sources on the drainage area map.'],
          sheets: ['Drainage area map', 'Hydrologic data sheet']
        },
        {
          phase: 'road', title: 'Inlets: spread, capture and the low point', topics: ['inlets'],
          text: ['Spread is checked before inlet capture. If the water is already too wide in the lane before it reaches the inlet, a bigger inlet does not fix it: the inlet has to move upstream.'],
          calcs: [
            { id: 'spread1', key: 'inlets', title: 'Spread with one inlet per side', n: function (c) { return { Q: c.q1.Q, Sx: 0.02, S: 0.01, n: 0.016 }; },
              note: function (r) { return 'Spread is ' + f(r.T, 1) + ' ft, wider than the 12 ft assumed for this project. One inlet per side is not enough.'; },
              check: function (r) { return r.T > 12; } },
            { id: 'q2', key: 'rational', title: 'Second try: split each side into two areas of 0.45 acre', n: rat(0.45, 0.85, 10, IDF10),
              note: function (r) { return 'The upper area sends ' + f(r.Q, 1) + ' cfs to an inlet on grade. The lower area drains straight to the low point.'; },
              check: function (r) { return r.Q > 2 && r.Q < 3; } },
            { id: 'spread2', key: 'inlets', title: 'Spread at the on-grade inlet', n: function (c) { return { Q: c.q2.Q, Sx: 0.02, S: 0.01, n: 0.016 }; },
              note: function (r) { return 'Spread drops to ' + f(r.T, 1) + ' ft, inside the 12 ft. Two inlets per side is the layout: one on grade and one at the low point.'; },
              check: function (r) { return r.T < 12; } },
            { id: 'grade', key: 'ongrade', title: 'What a 10-ft curb inlet on grade catches', n: function (c) { return { Q: c.q2.Q, S: 0.01, Sx: 0.02, n: 0.016, L: 10 }; },
              note: function (r) { return 'The inlet catches ' + f(r.Qi, 2) + ' cfs and ' + f(r.Qb, 2) + ' cfs runs past it. That bypass is not lost: it is added to the next inlet downstream.'; },
              check: function (r) { return r.Qb > 0.5 && r.L !== 0; } },
            { id: 'low', key: 'sag', title: 'The low point: whatever is left arrives here', n: function (c) { return { Q: c.grade.Qb + c.q2.Q, L: 10, L2: 15, Sx: 0.02 }; },
              note: function (r, n) { return f(n.Q, 2) + ' cfs reaches the low-point inlet on each side (the bypass from the inlet above plus its own 0.45 acre). A 10-ft inlet ponds ' + f(r.T, 1) + ' ft wide, just over the limit. A 15-ft inlet ponds ' + f(r.T2, 1) + ' ft wide. Use the 15-ft inlet, and check the 100-year ponding in the software.'; },
              check: function (r) { return r.T > 12 && r.T2 < 12; } }
          ],
          decide: ['On each side: one 10-ft curb inlet on grade and one 15-ft inlet at the low point.', 'Bypass is carried forward in the inlet table, inlet by inlet.'],
          sheets: ['Inlet computation table', 'Drainage plan and profile']
        },
        {
          phase: 'road', title: 'Storm drain trunk and the outfall', topics: ['storm-drain', 'outfalls'],
          text: ['The last pipe run carries all four areas. For this first size the flows are simply added; in the real table each pipe gets its own time of concentration and intensity.'],
          calcs: [
            { id: 'pipe', key: 'storm-drain', title: 'Last pipe run: 24 inch at 0.5%', n: function (c) { return { Q: 4 * c.q2.Q, D: 2, n: 0.012, S: 0.005, L: 300 }; },
              note: function (r, n) { return 'The pipe carries ' + f(n.Q, 1) + ' cfs using ' + f(r.use, 0) + '% of its ' + f(r.Qfull, 1) + ' cfs full capacity, and loses ' + f(r.hf, 2) + ' ft to friction over 300 ft. Capacity is fine. The hydraulic grade line is still run from the outfall upstream to prove no inlet surcharges.'; },
              check: function (r) { return r.use < 90 && r.use > 40; } },
            { id: 'out', key: 'outfalls', title: 'Velocity leaving the pipe', n: function (c) { return { Q: c.pipe.n.Q, D: 2 }; },
              note: function (r) { return 'Full-pipe velocity is ' + f(r.V, 1) + ' fps. Compare it with what the ditch lining can take before choosing protection.'; },
              check: function (r) { return r.V > 2 && r.V < 6; } },
            { id: 'rock', key: 'riprap', title: 'Riprap apron at the outfall', n: function (c) { return { Q: c.pipe.n.Q, D: 2, TW: 0.8 }; },
              note: function (r) { return 'Stone size needed is ' + f(r.D50, 1) + ' in, so the smallest standard class (' + f(r.stone, 0) + ' in) works: an apron ' + f(r.len, 0) + ' ft long and ' + f(r.thick, 0) + ' in thick. Tailwater is low here, so the lowest tailwater the equation allows was used.'; },
              check: function (r) { return r.cls === 1 && r.len === 8; } }
          ],
          decide: ['24-inch trunk at the low point, hydraulic grade line run in the software for the design and check storms.', 'Riprap apron at the outfall, shown on the detail sheet with its dimensions.'],
          sheets: ['Storm drain computation table', 'Drainage plan and profile', 'Outfall detail']
        },
        {
          phase: 'flood', title: 'Does the extra pavement hurt anyone downstream?', topics: ['detention', 'fema', 'swp3'],
          text: ['More pavement means a higher peak into the ditch. This made-up project compares the proposed peak with the existing one and sizes storage for the difference as a first estimate. The outfall ditch is not in a mapped floodplain in this story, and that finding is still written down with the map panel checked.'],
          calcs: [
            { id: 'pond', key: 'detention', title: 'First estimate of storage', n: function (c) { return { Qi: c.pipe.n.Q, Qo: 7, ti: 1200, depth: 2 }; },
              note: function (r, n) { return 'Proposed peak ' + f(n.Qi, 1) + ' cfs against an existing ' + f(n.Qo, 0) + ' cfs (made up) needs about ' + f(r.Vs, 0) + ' cu ft. That fits in an oversized pipe or a widened ditch, so no separate pond is needed. A routed hydrograph confirms it.'; },
              check: function (r) { return r.Vs > 500 && r.Vs < 5000; } }
          ],
          decide: ['Impact check written into the report: existing and proposed peaks at the outfall, side by side.', 'Floodplain map panel checked and the result recorded even though it is "not in a mapped floodplain".', 'Disturbed area measured for the storm water permit.'],
          sheets: ['SWP3 sheets']
        },
        {
          phase: 'deliver', title: 'Sheets and the report', topics: ['plans', 'report', 'qaqc'],
          text: ['Every number above now has a home on a sheet or in the report. The check before submittal is simple: pick any inlet and follow its flow from the area map to the inlet table to the pipe table to the profile. The four must agree.'],
          decide: ['Report tells the story in the same order as this page.', 'A second engineer follows one inlet through all four sheets before submittal.'],
          sheets: ['Drainage report with appendices']
        }
      ],
      set: [
        ['Drainage area map', 'Four areas of 0.45 acre, flow arrows, coefficient and intensity'],
        ['Hydrologic data sheet', 'Method, rainfall source, design and check storms'],
        ['Inlet computation table', 'Flow, spread, capture and bypass for each inlet, with bypass carried downstream'],
        ['Storm drain computation table', 'Each pipe run: flow, size, slope, capacity, velocity'],
        ['Drainage plan and profile', 'Inlets, pipes, flow lines, hydraulic grade line for both storms'],
        ['Outfall detail', 'Riprap apron dimensions and stone class'],
        ['SWP3 sheets', 'Disturbed area, controls and outfall protection during construction']
      ]
    },
    {
      id: 'rural-culvert',
      title: 'Rural two-lane road: replace a cross culvert',
      blurb: 'An old pipe culvert under a farm-to-market road is replaced with a box. Follow the flow from the watershed to the downstream channel.',
      facts: [
        ['Project', 'Sample Road B, culvert replacement at an unnamed draw (made up)'],
        ['Watershed', '120 acres of pasture, 4,000 ft of defined channel'],
        ['Crossing', 'Road is 6 ft above the flow line at the edge of pavement'],
        ['Assumed for this teaching project', 'Design storm 10-year, check storm 100-year, allowable headwater depth 6 ft. On a real job read these from the criteria tables.']
      ],
      stages: [
        {
          phase: 'start', title: 'Scope the job', topics: ['scoping', 'criteria'],
          text: ['The existing pipe is failing and the road is being rehabilitated. The drainage task is one crossing, but it carries the full list: flows, headwater, tailwater, outlet velocity, floodplain status and permits.'],
          decide: ['Survey requested: culvert flow lines, roadway profile across the low point, and channel cross sections up and downstream.', 'Field visit notes high-water marks, debris and what sits upstream that headwater could flood.'],
          sheets: ['Drainage area map (started)']
        },
        {
          phase: 'hydro', title: 'Time of concentration and peak flows', topics: ['hydro-method', 'rational'],
          text: ['At 120 acres the Rational method is still within its usual range, so it is used here. Time of concentration is overland flow plus channel flow.'],
          calcs: [
            { id: 'tc', key: 'tc', title: 'Time of concentration', n: { Lo: 300, N: 0.4, So: 0.02, Lc: 4000, Sc: 0.006 },
              note: function (r) { return 'Overland ' + f(r.tov, 1) + ' min plus channel ' + f(r.tch, 1) + ' min gives ' + f(r.tc, 1) + ' min.'; },
              check: function (r) { return r.tc > 30 && r.tc < 90; } },
            { id: 'q10', key: 'rational', title: 'Design flow (10-year)', n: function (c) { return rat(120, 0.35, c.tc.tc, IDF10); },
              note: function (r) { return 'Design flow is ' + f(r.Q, 0) + ' cfs.'; },
              check: function (r) { return r.Q > 80 && r.Q < 140; } },
            { id: 'q100', key: 'rational', title: 'Check flow (100-year)', n: function (c) { return rat(120, 0.35, c.tc.tc, IDF100); },
              note: function (r, n, c) { return 'Check flow is ' + f(r.Q, 0) + ' cfs, ' + f(r.Q / c.q10.Q, 2) + ' times the design flow. Both go into the culvert run.'; },
              check: function (r, n, c) { return r.Q > c.q10.Q * 1.3; } }
          ],
          decide: ['Both flows and the method are recorded on the hydrologic data sheet.'],
          sheets: ['Drainage area map', 'Hydrologic data sheet']
        },
        {
          phase: 'cross', title: 'Size the culvert', topics: ['culverts'],
          text: ['A first estimate gives HY-8 a sensible starting size. The estimate treats the entrance as an orifice, so it is only a place to start: HY-8 decides.'],
          calcs: [
            { id: 'box4', key: 'culverts', title: 'Try a 4 ft box at the design flow', n: function (c) { return { Q: c.q10.Q, HW: 6, D: 4 }; },
              note: function (r) { return 'The design flow needs about ' + f(r.A, 1) + ' sq ft, so ' + f(r.N, 0) + ' box of 4 ft by 4 ft passes it.'; },
              check: function (r) { return r.N === 1; } },
            { id: 'box4c', key: 'culverts', title: 'Same box at the check flow', n: function (c) { return { Q: c.q100.Q, HW: 6, D: 4 }; },
              note: function (r) { return 'The check flow needs about ' + f(r.A, 1) + ' sq ft at the same headwater, more than one 4 ft box has. Either the headwater rises toward the road or the box grows.'; },
              check: function (r) { return r.A > 16; } },
            { id: 'box5', key: 'culverts', title: 'Try a 5 ft box at the check flow', n: function (c) { return { Q: c.q100.Q, HW: 6, D: 5 }; },
              note: function (r) { return 'A single 5 ft by 5 ft box has 25 sq ft against ' + f(r.A, 1) + ' sq ft needed, with a barrel velocity of ' + f(r.V, 1) + ' fps. That is the size taken into HY-8.'; },
              check: function (r) { return r.N === 1 && r.A < 25; } }
          ],
          decide: ['One 5 ft by 5 ft box goes into HY-8 with both flows, the surveyed roadway profile and the tailwater from the next step.', 'Existing culvert is added as a second crossing so existing and proposed headwater can be compared.'],
          sheets: ['Culvert layout sheet']
        },
        {
          phase: 'cross', title: 'Tailwater and the downstream channel', topics: ['ditches', 'outfalls'],
          text: ['Tailwater is the depth in the channel just downstream. Normal depth in the surveyed channel shape is the usual first answer, and the same calculation gives the velocity and bed shear the channel lining has to survive.'],
          calcs: [
            { id: 'tw', key: 'ditches', title: 'Downstream channel at the design flow', n: function (c) { return { Q: c.q10.Q, b: 6, z: 4, S: 0.005, n: 0.035 }; },
              note: function (r) { return 'Tailwater depth is ' + f(r.d, 2) + ' ft, velocity ' + f(r.V, 1) + ' fps, bed shear ' + f(r.tau, 2) + ' lb per sq ft. Compare the shear with the permissible value for the lining in the ditch rules table.'; },
              check: function (r) { return r.d > 1.5 && r.d < 4; } }
          ],
          decide: ['Tailwater entered in HY-8 as a channel section, not a guess.', 'Outlet velocity from HY-8 is compared with the channel velocity to decide on outlet protection.'],
          sheets: ['Culvert hydraulic data sheet']
        },
        {
          phase: 'flood', title: 'Floodplain and permits', topics: ['fema', 'permits', 'swp3'],
          text: ['In this story the draw is outside any mapped floodplain. That is recorded with the map panel number. The work is in a stream channel, so the permit questions are asked early instead of at the end.'],
          decide: ['Floodplain status documented in the report.', 'Environmental coordinator asked whether the channel work needs a permit, with the length of channel disturbed.', 'Headwater compared with existing for the check flood, and any rise explained.'],
          sheets: ['SWP3 sheets']
        },
        {
          phase: 'deliver', title: 'Sheets and the report', topics: ['plans', 'report', 'qaqc'],
          text: ['The culvert sheets carry the HY-8 answers, not the first estimates above. The report keeps the first estimate only as the reason for the starting size.'],
          decide: ['HY-8 report attached in the appendix, with the project file delivered.', 'A second engineer re-enters the crossing from the plans and confirms the same headwater.'],
          sheets: ['Drainage report with appendices']
        }
      ],
      set: [
        ['Drainage area map', '120-acre watershed, flow path split into overland and channel, coefficient'],
        ['Hydrologic data sheet', 'Time of concentration, design and check flows, method and rainfall source'],
        ['Culvert layout sheet', 'Plan and profile of the 5 ft by 5 ft box, flow lines, length, skew, end treatments'],
        ['Culvert hydraulic data sheet', 'Design and check headwater, tailwater, outlet velocity, existing against proposed'],
        ['SWP3 sheets', 'Controls for work in the channel']
      ]
    },
    {
      id: 'bridge-floodplain',
      title: 'Bridge replacement over a mapped stream',
      blurb: 'A short bridge in a FEMA floodplain is replaced with a longer one. Follow the model and the floodplain coordination.',
      facts: [
        ['Project', 'Sample Road C over Sample Creek (made up)'],
        ['Watershed', '18 square miles, mapped floodplain with a floodway'],
        ['Existing and proposed', 'Existing opening 2,400 sq ft, proposed 3,200 sq ft, natural flow area 4,000 sq ft'],
        ['Assumed for this teaching project', 'Flood flow 12,000 cfs taken from the effective study in this story. On a real job the flows come from the effective model and your own hydrology, compared.']
      ],
      stages: [
        {
          phase: 'start', title: 'Scope the job', topics: ['scoping', 'criteria', 'milestones'],
          text: ['A bridge in a mapped floodplain sets the schedule. The effective model has to be requested, the floodplain administrator has to hear about the project early, and the hydraulic report is a deliverable of its own.'],
          decide: ['Effective model and study requested at the start, not when modeling begins.', 'Survey requested for the bridge, the roadway profile and channel cross sections matching the effective model sections.', 'Floodplain administrator identified and contacted.'],
          sheets: ['Hydraulic data sheet (started)']
        },
        {
          phase: 'hydro', title: 'Flows for a watershed this size', topics: ['hydro-method', 'hydrograph', 'regression'],
          text: ['Eighteen square miles is far beyond the Rational method. The effective study flows are compared with an independent estimate. As a sanity check on the storm, runoff depth is computed from rainfall and curve number.'],
          calcs: [
            { id: 'run', key: 'hydrograph', title: 'How much of the storm runs off', n: { P: 9.5, CN: 78 },
              note: function (r) { return f(r.Q, 2) + ' in of the 9.5 in storm runs off, about ' + f(r.share, 0) + '%. The hydrograph model turns that depth into a peak flow to set beside the effective study.'; },
              check: function (r) { return r.share > 55 && r.share < 85; } },
            { id: 'clark', key: 'clark', title: 'Reading one subbasin of the effective model', n: { A: 6, Tc: 2.5, R: 4, dt: 0.25 },
              note: function (r, n) { return 'The effective HEC-HMS model uses the Clark unit hydrograph. For its ' + f(n.A, 0) + ' sq mi upper subbasin, Tc ' + f(n.Tc, 1) + ' hr and R ' + f(n.R, 1) + ' hr give a unit peak of ' + f(r.Qp, 0) + ' cfs per inch at ' + f(r.tp, 2) + ' hr. R / (Tc + R) is ' + f(r.X, 2) + ', a broad hydrograph that fits this flat, rural basin. The same transform and values are kept for the proposed run.'; },
              check: function (r) { return r.X > 0.55 && r.X < 0.7 && Math.abs(r.inches - 1) < 0.005 && r.tp > 2; } }
          ],
          decide: ['Effective flows and the independent estimate are tabulated side by side, and the difference is explained.'],
          sheets: ['Hydrologic data sheet']
        },
        {
          phase: 'cross', title: 'First look at backwater, then the model', topics: ['bridges', 'hecras-1d'],
          text: ['Before any model run, a one-line energy comparison shows the direction of the answer: how much the opening squeezes the flow. It does not replace HEC-RAS. It tells you what result to expect, so a model that says otherwise gets questioned.'],
          calcs: [
            { id: 'bw', key: 'backwater', title: 'Existing and proposed opening', n: { Q: 12000, An: 4000, Ab: 2400, Ab2: 3200 },
              note: function (r) { return 'Existing bridge: velocity ' + f(r.Vb, 1) + ' fps and about ' + f(r.dh, 2) + ' ft of extra energy to push through. Proposed bridge: about ' + f(r.dh2, 2) + ' ft. The longer bridge should lower the upstream water surface, which is the result to look for in the model.'; },
              check: function (r) { return r.dh2 < r.dh && r.dh2 > 0; } }
          ],
          decide: ['Model runs are built in order: effective as received, effective re-run, existing with survey, then proposed.', 'Bridge modeling approach and ineffective areas are reviewed before any result is reported.', 'Scour is evaluated with the bridge engineer for the proposed foundations.'],
          sheets: ['Bridge hydraulic data sheet']
        },
        {
          phase: 'road', title: 'Getting water off the bridge ends', topics: ['ditches', 'inlets'],
          text: ['Deck and approach runoff is small next to the creek, but it is where erosion complaints come from. The bridge-end ditch is sized like any other ditch.'],
          calcs: [
            { id: 'end', key: 'ditches', title: 'Bridge-end ditch', n: { Q: 15, b: 2, z: 3, S: 0.02, n: 0.035 },
              note: function (r) { return 'Depth ' + f(r.d, 2) + ' ft, velocity ' + f(r.V, 1) + ' fps, bed shear ' + f(r.tau, 2) + ' lb per sq ft. Compare the shear with the permissible value for the lining in the ditch rules table.'; },
              check: function (r) { return r.d < 1.5 && r.V > 2; } }
          ],
          decide: ['Lining chosen from the shear comparison and shown on the plans to the toe of the header bank.'],
          sheets: ['Drainage plan sheets at the bridge ends']
        },
        {
          phase: 'flood', title: 'Floodplain coordination', topics: ['fema', 'permits'],
          text: ['The proposed run is compared with the existing run at every cross section. The comparison table is the heart of the coordination: it shows whether the water surface rises anywhere, and by how much.'],
          decide: ['Water surface comparison table prepared for every section, existing against proposed.', 'Floodplain administrator notified with the table and the model files.', 'If any rise shows up, the options are worked through with the district before design continues.', 'Permit needs for work in the channel are confirmed with the environmental coordinator.'],
          sheets: ['Floodplain exhibit']
        },
        {
          phase: 'deliver', title: 'Sheets and the report', topics: ['plans', 'report', 'qaqc'],
          text: ['The bridge hydraulic report stands on its own: someone who has never seen the project should be able to rebuild the model from it.'],
          decide: ['Report includes the model run list, the comparison table, scour results and the coordination letters.', 'Model files are delivered with a plan-by-plan description.'],
          sheets: ['Bridge hydraulic report']
        }
      ],
      set: [
        ['Hydrologic data sheet', 'Effective and independent flows, method, drainage area'],
        ['Bridge hydraulic data sheet', 'Design and check water surface, velocity, opening area, low chord and freeboard'],
        ['Bridge layout', 'Stations, low chord, channel shape and scour elevations from the bridge engineer'],
        ['Drainage plan sheets at the bridge ends', 'Bridge-end ditches and lining limits'],
        ['Floodplain exhibit', 'Mapped limits, cross sections and the comparison table']
      ]
    }
  ];

  /* Work a case from top to bottom. Each result is stored under the step's id so later steps can use it. */
  function run(cs) {
    var ctx = {}, out = [];
    cs.stages.forEach(function (st, si) {
      (st.calcs || []).forEach(function (k) {
        var n = typeof k.n === 'function' ? k.n(ctx) : k.n, r = Deep.calc[k.key](n), copy = {}, p;
        for (p in r) copy[p] = r[p];
        copy.n = n; ctx[k.id] = copy;
        out.push({ stage: si, id: k.id, key: k.key, title: k.title, n: n, r: r, note: k.note(r, n, ctx), ok: k.check(r, n, ctx) });
      });
    });
    return out;
  }
  var api = { cases: CASES, run: run, fmt: f };
  root.GuideCases = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
