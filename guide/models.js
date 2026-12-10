/* Drainage Design Guide: before-you-model checklists and software warnings for HEC-RAS, HY-8 and SWMM.
   Same sourcing rule as content.js: each row is [.., source tag, ref key].
   HDM / PDP / TxDOT / Federal rows link to the page they were read from (ref key in content.js REFS).
   Everything else is Practice with no ref: common practice, not a quote from the program's manual.
   Message wording changes between program versions, so warnings are described, not quoted. */
(function (root) {
  'use strict';
  var P = 'Practice';
  var PROGRAMS = [
    {
      id: 'hecras', name: 'HEC-RAS', topics: ['hecras-1d', 'hecras-2d', 'bridges'],
      blurb: 'River and bridge models, 1D and 2D.',
      gather: [
        ['The effective FEMA model and study, if the stream is mapped', 'Fix errors in the effective model and label it "corrected effective". Not using the FEMA model has to be explained in the report and on the plan sheet.', 'HDM', 'hdm-5-5'],
        ['Survey that matches the model sections', 'Bridge, roadway profile and channel sections on the model datum. Note the datum and any conversion in the report.', P, null],
        ['Cross sections that reach high ground on both ends', 'If the computed water surface is higher than either end of a section the program warns, and the section should be extended.', 'Federal', 'ras-trouble'],
        ['Flows for every profile, the same in existing and proposed', 'Different flows or boundary conditions between plans make the comparison meaningless.', P, null],
        ['A downstream boundary far enough away', 'The study reach has to tie into the full model so water surface and velocity match at both ends.', 'HDM', 'hdm-5-5'],
        ['Bridge and culvert geometry from plans or survey', 'Deck, low chord, piers, abutments, roadway profile. Many bridge problems come from bad deck and roadway data.', 'Federal', 'ras-trouble'],
        ['The program version the district expects', 'Results can shift between versions. Agree on the version and write it in the report.', P, null]
      ],
      settings: [
        ['Flow regime and boundary conditions agree', 'A mixed flow run needs both an upstream and a downstream boundary condition. The program checks this before it computes.', 'Federal', 'ras-trouble'],
        ['Contraction and expansion coefficients at structures', '0.1 and 0.3 for gradual transitions, 0.3 and 0.5 at typical bridge sections.', 'Federal', 'hec-ras'],
        ['Ineffective flow areas at every bridge and culvert', 'Without them the model conveys water through the embankment shadow.', P, null],
        ['2D: cell faces follow roads, levees and high ground', 'Cell faces have to describe the terrain, including barriers to flow. Keep changes in cell size gradual.', 'Federal', 'ras-2d-step'],
        ['2D: time step from the Courant number', 'C = V × time step / cell size. Shallow water equations: C of 1.0 or less (3.0 at most). Diffusion wave: 2.0 or less (5.0 at most). Always test other cell sizes and time steps.', 'Federal', 'ras-2d-step'],
        ['2D: which equation set', 'Diffusion wave is the default, runs faster and is more stable. To see whether the shallow water equations change the answer, copy the plan and change only the equation set.', 'Federal', 'ras-2d-options'],
        ['Unsteady: a base flow the channel can carry', 'Start with a minimum flow of about 1% of the peak and raise it as needed up to 10%. If more than 10% is needed, the problem is probably something else.', 'Federal', 'ras-stability'],
        ['2D position at TxDOT', 'Two-dimensional techniques are highly specialized: contact the Design Division Hydraulics Branch for consultation.', 'HDM', 'hdm-9-4-2d']
      ],
      warnings: [
        ['The run finished, with a list of errors, warnings and notes', 'Errors stop the run. Warnings may or may not need action. Notes only say how the program computed.', 'Read every warning at the bridge and at the sections you report. If the result there is reasonable the warning can stay, with a sentence in the report saying why.', 'Federal', 'ras-trouble'],
        ['Water surface is above the end of a cross section', 'The section does not reach high ground, so the program stands a wall at its end.', 'Extend the section to high ground from the terrain or survey.', 'Federal', 'ras-trouble'],
        ['The program defaulted to critical depth', 'The energy equation could not balance. Usual causes: bad section data, the water surface sitting near a levee top or ineffective area, sections too far apart, or the wrong flow regime.', 'Look at the section plot first. Then check spacing and the regime before touching any coefficient.', 'Federal', 'ras-trouble'],
        ['Several warnings between the same two sections', 'Sections spaced too far apart can set off several warnings at once. Sharp changes in top width point to the same thing.', 'Add cross sections where the channel or floodplain changes, then re-run and compare.', 'Federal', 'ras-trouble'],
        ['The run stops at a bridge', 'Usually a data problem in the deck and roadway, not a program bug.', 'In the bridge editor use the View option that highlights the weir, opening lid and ground, and fix what does not line up.', 'Federal', 'ras-trouble'],
        ['Unsteady: maximum iterations reached again and again', 'The solver hits its iteration limit (20 by default) at the same time step.', 'Note the time step, turn on detailed log output and look at what changes there: a structure, a drop, a dry section.', 'Federal', 'ras-trouble'],
        ['Unsteady: water surface oscillates or the run goes unstable', 'Time step too large, sections too far apart, very low flow, Manning\'s n too low on a steep stream, or a drop in the bed.', 'Shorten the time step first. Then check spacing, add base flow, review n values, and model a significant drop as an inline weir.', 'Federal', 'ras-stability'],
        ['2D: unstable at the very start', 'A large jump in flow or stage at the boundary when the run begins.', 'Use the initial conditions ramp-up options so the boundary comes up gradually.', 'Federal', 'ras-2d-options'],
        ['2D: the answer changes when the time step changes', 'The Courant number is too high where velocity is highest.', 'Plot the Courant number in RAS Mapper, shorten the time step or adjust cells there, and re-run until the answer stops moving.', 'Federal', 'ras-2d-step'],
        ['2D: water passes through a road embankment', 'Cell faces do not follow the crown, so the high ground is missed.', 'Add a breakline along the crown and regenerate the cells around it.', P, null]
      ]
    },
    {
      id: 'hy8', name: 'HY-8', topics: ['culverts', 'outfalls'],
      blurb: 'FHWA\'s culvert program, built on HDS-5.',
      gather: [
        ['Design flow, check flow and a range in between', 'Develop headwater and outlet velocity across the range of flows; at minimum analyze the 1% AEP for existing and proposed.', 'HDM', 'hdm-8-2-proc'],
        ['Tailwater from the downstream channel', 'A surveyed channel section with slope and Manning\'s n, or a rating curve from the river model. Not zero.', P, null],
        ['Roadway profile across the low point', 'Crest elevations, crest length and surface type. This is what the overtopping answer is built on.', P, null],
        ['Culvert site data', 'Inlet and outlet stations and flow lines, length, skew, and the existing culvert if one is being replaced or extended.', P, null],
        ['Allowable headwater and what sits upstream', 'For the design flow, headwater must stay below the roadway so the road remains passable.', 'HDM', 'hdm-8-2'],
        ['The current program version', 'FHWA lists version 8.0.1.2 (built March 5, 2025). It runs on 64-bit Windows only. The user manual opens from the Help button.', 'Federal', 'fhwa-hy8']
      ],
      settings: [
        ['Inlet type and edge match what will be built', 'Headwall, wingwall angle, bevels, mitered or projecting. Inlet control depends on it.', P, null],
        ['Existing culvert entered as its own crossing', 'So existing and proposed can be compared flow by flow. The 100-year headwater change should be limited to 1.0 foot if at all practicable.', 'HDM', 'hdm-8-2'],
        ['Results cross-checked', 'FHWA asks designers to cross-check results with other methods and judge whether they are reasonable.', 'Federal', 'fhwa-hy8'],
        ['Not the ORD culvert calculator', 'As of April 2025 TxDOT reported that ORD Drainage and Utilities gives different culvert results than HY-8 and should not be used for culvert analysis.', 'TxDOT', 'hh-update']
      ],
      warnings: [
        ['Headwater is above the roadway at the design flow', 'The crossing overtops before the design storm is passed.', 'Add barrels or size, improve the inlet, or check the tailwater. The design flow may not go over the road.', 'HDM', 'hdm-8-2'],
        ['Outlet control governs when you expected inlet control', 'Tailwater, barrel length or roughness is holding the water back.', 'Check the tailwater first: a channel entered too small or too flat is the usual cause.', P, null],
        ['Tailwater shows as zero or a flat line', 'No downstream channel was entered. Outlet control and outlet velocity are both wrong then.', 'Enter the surveyed channel section or a rating curve.', P, null],
        ['Outlet velocity is high', 'Over 12 fps is generally considered excessive, subject to judgment on soil conditions.', 'Compare with the channel velocity, then look at a flatter or larger barrel or outlet protection.', 'HDM', 'hdm-8-2-proc'],
        ['Barrel velocity is very low', '3 fps is the recommended minimum to limit sediment deposition.', 'Fewer or smaller barrels, or a low-flow barrel set lower than the others.', 'HDM', 'hdm-8-2'],
        ['No overtopping flow is reported', 'The roadway profile is missing or far too high, so the program never sends water over the road.', 'Enter the surveyed profile. The report needs the magnitude and frequency of the overtopping flood.', 'HDM', 'hdm-3-5-tables'],
        ['Results differ from another program', 'Different inlet coefficients, tailwater or overtopping assumptions.', 'Line up the inputs one by one. For TxDOT culvert analysis, HY-8 is the reference over the ORD calculator.', 'TxDOT', 'hh-update']
      ]
    },
    {
      id: 'swmm', name: 'SWMM', topics: ['swmm', 'storm-drain', 'detention'],
      blurb: 'EPA\'s dynamic storm drain and detention model.',
      gather: [
        ['A reason a dynamic model is needed', 'Any project affecting or affected by detention needs a hydrograph method.', 'HDM', 'hdm-4-7'],
        ['District agreement on the software', 'Contact district hydraulics before using routing software.', 'TxDOT', 'hou-dev'],
        ['Subcatchments with area, imperviousness, slope and width', 'Width is a real overland flow width, measured and noted, not a number tuned until the peak looks right.', P, null],
        ['Rainfall as a time series for each storm', 'Depths and distribution from the same source as the rest of the project.', P, null],
        ['Node inverts, rim elevations and pipe sizes from survey or plans', 'Rim elevation decides when a node floods, so a guessed rim gives a guessed answer.', P, null],
        ['Outfall condition', 'Free, fixed or a time-varying tailwater from the receiving channel model.', P, null]
      ],
      settings: [
        ['Dynamic wave routing where backwater matters', 'Kinematic wave routing cannot see backwater or surcharge, so a flat system needs dynamic wave.', P, null],
        ['The check storm is run, not only the design storm', 'The 100-year evaluation of a storm drain looks at overflow paths and tailwater effects, which is what a dynamic model shows.', 'HDM', 'hdm-4-6'],
        ['A short routing time step', 'The user\'s manual notes that a dynamic wave analysis normally calls for a reduced routing time step.', 'Federal', 'swmm-manual'],
        ['Ponding allowed where water can really stand', 'Otherwise flooded water leaves the model at the node instead of ponding and coming back.', P, null],
        ['Read the status report before the results', 'It lists mass balance continuity errors for runoff and for routing. The manual\'s own tutorial run shows errors under half a percent and calls them negligible.', 'Federal', 'swmm-manual'],
        ['Version and scenario names written down', 'So someone else can open the model and reproduce the run.', P, null]
      ],
      warnings: [
        ['Routing continuity error is more than a few percent', 'Water is being created or lost by the numerics, so the hydrographs cannot be trusted.', 'Shorten the routing time step, look for very short pipes, and re-run.', P, null],
        ['Node flooding in the summary, but no water returns', 'Flooded volume left the model because ponding is off at that node.', 'Turn ponding on with a real ponded area, or route the overflow along the street as its own link.', P, null],
        ['Flow in a pipe oscillates', 'The time step is too long for a short or steep pipe, or a pump or orifice is cycling.', 'Use the time-step-critical element list in the status report to find it. Shorten the time step or lengthen the pipe to a sensible minimum.', P, null],
        ['A message that a node depth was increased or a pipe offset was ignored', 'The program changed your geometry so pipes fit inside their nodes. The model no longer matches the plans at that point.', 'Fix the invert, rim or offset in the input so the message goes away.', P, null],
        ['A message that a minimum elevation drop was used for a pipe', 'The pipe was entered flat or with the inverts reversed.', 'Check both inverts against the plans.', P, null],
        ['Surcharge shown for hours on a system sized by the Rational method', 'The dynamic model sees tailwater and storage the steady method ignored.', 'Check the outfall condition first, then compare the hydraulic grade line with rim elevations for the design and check storms.', P, null]
      ]
    }
  ];
  var api = { programs: PROGRAMS };
  root.GuideModels = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
