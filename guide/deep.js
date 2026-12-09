/* Drainage Design Guide: the deeper material, attached to topics by id.
     example   a worked example with numbers (guide/test.js recomputes every one)
     clicks    the same job inside the software, screen by screen
     template  an outline or letter the person can copy
   Example inputs are invented for teaching. In particular the rainfall coefficients are
   not any county's: real values come from TxDOT's Atlas 14 coefficient spreadsheet.
   Formulas are standard (Manning, continuity, NRCS runoff, FHWA HEC-22 gutter flow) and
   each example names where its formula comes from. */
(function (root) {
  'use strict';
  var G = root.DRAINAGE_GUIDE || (typeof require === 'function' ? require('./content.js') : null);

  var EXAMPLES = {
    rational: {
      title: 'Peak flow to a small culvert',
      given: [['Drainage area A', '12.5 acres'], ['Runoff coefficient C', '0.60 (area-weighted)'], ['Time of concentration', '18 minutes'], ['Rainfall coefficients (made up)', 'e = 0.80, b = 72, d = 10']],
      steps: [
        ['Check the method fits', '12.5 acres is well under about 200 acres, and there is no pond in the watershed. Rational is fine.'],
        ['Check the 10-minute floor', '18 minutes is above 10, so use 18.'],
        ['Intensity: i = b / (tc + d)^e', 'i = 72 / (18 + 10)^0.80 = 72 / 14.38 = 5.01 in/hr'],
        ['Peak flow: Q = C × i × A', 'Q = 0.60 × 5.01 × 12.5 = 37.6 cfs']
      ],
      answer: 'Q is about 38 cfs for this storm. Repeat with the 1% AEP coefficients for the check flood.',
      from: 'HDM Ch. 4, Sec. 12 (Rational method).',
      nums: { A: 12.5, C: 0.6, tc: 18, e: 0.8, b: 72, d: 10 }, expect: { i: 5.01, Q: 37.6 }
    },
    hydrograph: {
      title: 'How much of the rain becomes runoff',
      given: [['Storm depth P (illustrative)', '8.0 inches in 24 hours'], ['Curve number CN', '80']],
      steps: [
        ['Potential retention: S = 1000 / CN − 10', 'S = 1000 / 80 − 10 = 2.5 inches'],
        ['Initial abstraction: Ia = 0.2 × S', 'Ia = 0.5 inch is lost before any runoff starts.'],
        ['Runoff depth: Q = (P − 0.2S)² / (P + 0.8S)', 'Q = (8.0 − 0.5)² / (8.0 + 2.0) = 56.25 / 10 = 5.63 inches'],
        ['Read it as a share', '5.63 of 8.0 inches runs off: about 70 percent.']
      ],
      answer: 'About 5.6 inches of the 8 inches becomes runoff. The unit hydrograph then spreads that volume over time.',
      from: 'HDM Ch. 4, Sec. 13 (NRCS curve number loss model).',
      nums: { P: 8, CN: 80 }, expect: { S: 2.5, Q: 5.63 }
    },
    inlets: {
      title: 'How far does the water spread?',
      given: [['Gutter flow Q', '3.0 cfs'], ['Cross slope Sx', '0.02 ft/ft (2%)'], ['Longitudinal grade S', '0.01 ft/ft (1%)'], ['Manning n for the gutter', '0.016']],
      steps: [
        ['Gutter equation (FHWA HEC-22), solved for spread', 'T = [ Q × n / (0.56 × Sx^(5/3) × S^(1/2)) ]^(3/8)'],
        ['Put the numbers in', 'T = [ 3.0 × 0.016 / (0.56 × 0.02^1.667 × 0.01^0.5) ]^0.375 = 10.9 ft'],
        ['Depth at the curb: d = T × Sx', 'd = 10.9 × 0.02 = 0.22 ft, about 2.6 inches. Below a 6-inch curb.'],
        ['Compare with the limit', 'On a major highway with 12-ft lanes the limit is the outer lane: 10.9 ft passes. On freeway main lanes the limit is half the outer lane, 6 ft: it fails, so the inlet must be closer.']
      ],
      answer: 'Spread is 10.9 ft and depth 2.6 inches. Whether that passes depends on the road type.',
      from: 'FHWA HEC-22 gutter flow equation, which HDM Ch. 10, Sec. 6 follows; ponding limits from HDM Ch. 10, Sec. 4.',
      nums: { Q: 3, Sx: 0.02, S: 0.01, n: 0.016 }, expect: { T: 10.9, d: 0.22 }
    },
    'storm-drain': {
      title: 'Is a 24-inch pipe enough, and how much head does it use?',
      given: [['Design flow Q', '12 cfs'], ['Pipe', '24-inch concrete, n = 0.012'], ['Pipe slope', '0.005 ft/ft (0.5%)'], ['Length', '300 ft']],
      steps: [
        ['Full-pipe area and hydraulic radius', 'A = π × 2² / 4 = 3.14 sq ft.   R = D / 4 = 0.50 ft.'],
        ['Full capacity by Manning: Q = (1.486 / n) × A × R^(2/3) × S^(1/2)', 'Q = (1.486 / 0.012) × 3.14 × 0.63 × 0.0707 = 17.3 cfs.   17.3 is more than 12, so the size works.'],
        ['Full-pipe velocity: V = Q / A', 'V = 17.3 / 3.14 = 5.5 fps. Inside the 3 to 12 fps range.'],
        ['If the pipe is surcharged: friction slope for 12 cfs', 'Sf = [ Q × n / (1.486 × A × R^(2/3)) ]² = [ 12 × 0.012 / (1.486 × 3.14 × 0.63) ]² = 0.0024 ft/ft'],
        ['Friction loss: hf = Sf × L', 'hf = 0.0024 × 300 = 0.72 ft. The HGL rises 0.72 ft along this run, plus the losses at the structures.']
      ],
      answer: 'The 24-inch pipe carries 17.3 cfs full, so 12 cfs fits. When surcharged the HGL climbs 0.72 ft over the 300 ft.',
      from: 'Manning and friction slope per HDM Ch. 6; pipe roughness 0.012 for concrete per HDM Ch. 6, Sec. 2; velocity range from HDM Ch. 10, Sec. 2.',
      nums: { Q: 12, D: 2, n: 0.012, S: 0.005, L: 300 }, expect: { Qfull: 17.3, V: 5.5, Sf: 0.0024, hf: 0.72 }
    },
    ditches: {
      title: 'Will a grass ditch hold, and will the grass stay?',
      given: [['Design flow Q', '40 cfs'], ['Section', '4-ft bottom, 4:1 side slopes'], ['Grade S', '0.01 ft/ft (1%)'], ['Manning n (grass)', '0.035'], ['Lining', 'grass, retardance class C: permissible shear 1.00 lb/ft²']],
      steps: [
        ['Find normal depth by trial with Manning', 'Try depths until Q = (1.486 / n) × A × R^(2/3) × S^(1/2) gives 40 cfs. It balances at d = 1.24 ft.'],
        ['Check the trial', 'A = (4 + 4 × 1.24) × 1.24 = 11.1 sq ft.   V = 40 / 11.1 = 3.6 fps.'],
        ['Maximum shear on the bed: τ = 62.4 × d × S', 'τ = 62.4 × 1.24 × 0.01 = 0.77 lb/ft²'],
        ['Compare with the lining', '0.77 is less than 1.00, so class C grass is acceptable once established. Class D (0.60) would fail.'],
        ['Check the depth available', 'The ditch needs 1.24 ft of water plus freeboard. Compare with the depth the cross section gives.']
      ],
      answer: 'Flow depth is 1.24 ft at 3.6 fps. Bed shear 0.77 lb/ft² is under the 1.00 that class C grass can take.',
      from: 'HDM Ch. 7, Sec. 3 (shear stress check and permissible shear values); Manning per HDM Ch. 6.',
      nums: { Q: 40, b: 4, z: 4, S: 0.01, n: 0.035 }, expect: { d: 1.24, V: 3.6, tau: 0.77 }
    },
    culverts: {
      title: 'A first guess at culvert size, before HY-8',
      given: [['Design flow Q', '300 cfs'], ['Allowable headwater depth', '8 ft above the inlet flow line'], ['Largest practical rise D', '5 ft (box culvert)']],
      steps: [
        ['Head on the opening (assumed here to the middle of the barrel)', 'h = 8 − 5 / 2 = 5.5 ft'],
        ['Orifice form with a coefficient of 0.5: A = Q / (0.5 × √(2 g h))', 'A = 300 / (0.5 × √(64.4 × 5.5)) = 300 / 9.41 = 31.9 sq ft'],
        ['Turn area into barrels', 'One 5 × 5 box is 25 sq ft: not enough. Two 5 × 5 boxes give 50 sq ft. Try 2 – 5 × 5.'],
        ['Barrel velocity for the trial', 'V = 300 / 50 = 6 fps. Between the 3 fps minimum and the 12 fps where outlet protection becomes a concern.'],
        ['Now run it properly', 'Enter the trial in HY-8 with real tailwater. The first guess only chooses where to start.']
      ],
      answer: 'Start HY-8 with two 5 × 5 boxes. Expect to adjust after tailwater and outlet control are included.',
      from: 'HDM Ch. 8, Sec. 2 describes this orifice-form first estimate with a coefficient of 0.5; open the manual for its exact definition of the head. The half-rise assumption here is ours.',
      nums: { Q: 300, HW: 8, D: 5 }, expect: { h: 5.5, A: 31.9, V: 6 }
    },
    outfalls: {
      title: 'Is the outlet velocity a problem?',
      given: [['Flow Q', '60 cfs'], ['Pipe', '36-inch, flowing full at the outlet']],
      steps: [
        ['Flow area', 'A = π × 3² / 4 = 7.07 sq ft'],
        ['Velocity: V = Q / A', 'V = 60 / 7.07 = 8.5 fps'],
        ['Compare', '8.5 fps is under the 12 fps the manual calls excessive, but it is far above what bare soil takes. An apron or riprap is still needed.'],
        ['If the pipe is not full', 'Partly full pipes on steep grades run faster than Q / A full. Use the depth from HY-8 or a normal-depth calculation.']
      ],
      answer: 'About 8.5 fps: not excessive by the manual\'s rule of thumb, but the bed still needs protection sized for it.',
      from: 'Continuity (HDM Ch. 6); the 12 fps guide from HDM Ch. 8, Sec. 2.',
      nums: { Q: 60, D: 3 }, expect: { A: 7.07, V: 8.5 }
    }
  };

  var CLICKS = {
    culverts: {
      program: 'HY-8 (FHWA)',
      note: 'Screen names are from recent HY-8 versions and may differ slightly in yours.',
      items: [
        ['Start a crossing', 'New project, then add a crossing. One crossing holds the road, the tailwater and one or more culverts.'],
        ['Discharge data', 'Enter minimum, design and maximum flow. Make the maximum at least the 1% AEP flow so the table reaches the check flood and overtopping.'],
        ['Tailwater data', 'Pick the channel type (rectangular, trapezoidal, irregular) and enter bottom width, side slopes, channel slope, Manning n and the channel invert. Or enter a rating curve from HEC-RAS.'],
        ['Roadway data', 'Profile shape (constant elevation or irregular), crest length, crest elevation, surface (paved or gravel) and top width. This is what overtops.'],
        ['Culvert data', 'Shape, material, span and rise or diameter, embedment depth, Manning n, inlet type and inlet edge condition.'],
        ['Site data', 'Inlet and outlet stations and elevations (this sets length and slope), and the number of barrels.'],
        ['Analyze crossing', 'Read the summary table: headwater elevation, inlet control and outlet control depths, flow type, outlet velocity, and how much flow goes over the road.'],
        ['Look at the profile', 'Water surface profile through the barrel for each flow. Check the flow type makes sense.'],
        ['Adjust and re-run', 'Change barrels or size until headwater meets the allowable and velocity is acceptable.'],
        ['Add the existing culvert as a second crossing', 'Same flows and tailwater, so existing and proposed compare line by line.'],
        ['Report', 'Create the report with the crossing summary, culvert summary and input data for the appendix. Save the project file for the submittal.']
      ]
    },
    hydrograph: {
      program: 'HEC-HMS (USACE)',
      note: 'Component names are from HEC-HMS 4.x.',
      items: [
        ['Basin model', 'Add subbasins, reaches, junctions and reservoirs and connect them downstream. Enter each subbasin area.'],
        ['Loss method', 'SCS Curve Number: curve number and percent impervious. Do not count impervious area twice.'],
        ['Transform method', 'SCS Unit Hydrograph: lag time in minutes, and the peak rate factor you chose.'],
        ['Routing', 'A routing method for each reach; storage-discharge or outlet structures for each reservoir.'],
        ['Meteorologic model', 'Frequency Storm for a balanced storm: enter the Atlas 14 depths for each duration, the storm duration and the intensity position.'],
        ['Control specifications', 'Start and end time long enough for the hydrograph to finish, and the time interval.'],
        ['Simulation run', 'Combine one basin model, one meteorologic model and one control specification. Make one run per AEP and per condition.'],
        ['Results', 'Global summary table for peaks and times; hydrograph plots at the points of interest.'],
        ['Check', 'Compare the peak per square mile between subbasins and against another method. Read the message log.'],
        ['Package', 'Send the whole project folder, and list which run is which.']
      ]
    },
    'hecras-1d': {
      program: 'HEC-RAS (USACE), steady flow',
      note: 'Menu names are from HEC-RAS 6.x.',
      items: [
        ['Set the projection and terrain', 'RAS Mapper: set the projection, create a terrain from LiDAR and survey.'],
        ['Geometric Data', 'Draw the river reach, banks and flow paths, then cut cross sections. Or import the effective geometry.'],
        ['Cross section editor', 'Station-elevation points, bank stations, downstream reach lengths, Manning n, contraction and expansion coefficients.'],
        ['Ineffective flow areas and levees', 'Set them in the cross section editor where water ponds but does not convey.'],
        ['Bridge / Culvert editor', 'Deck/Roadway, piers, sloping abutments or culvert barrels. Then Bridge Modeling Approach: pick low-flow and high-flow methods.'],
        ['Steady Flow Data', 'Number of profiles, a flow for each, flow change locations, and Reach Boundary Conditions.'],
        ['Steady Flow Analysis', 'Create a plan from one geometry and one flow file. Choose the flow regime (subcritical for most Texas streams). Compute.'],
        ['Read the checks', 'Summary of Errors, Warnings and Notes; profile plot; cross section plots at the structure; the profile output table.'],
        ['Second geometry for proposed', 'Save Geometry As, edit only what the project changes, and make a second plan with the same flow file.'],
        ['Compare', 'Profile output table with both plans selected, or export both and difference them.'],
        ['Document', 'Short plan and geometry titles that say what they are: Effective, Corrected Effective, Proposed.']
      ]
    },
    'hecras-2d': {
      program: 'HEC-RAS 2D (USACE)',
      note: 'Menu names are from HEC-RAS 6.x.',
      items: [
        ['Terrain', 'RAS Mapper: build the terrain and burn in the surveyed channel. Make a second terrain for the proposed grading.'],
        ['Land cover', 'Add a land cover layer and assign Manning n by class.'],
        ['2D flow area', 'Draw the perimeter, set the cell size, and generate the mesh.'],
        ['Breaklines and refinement regions', 'Along road crowns, embankments, levees and channel banks; enforce them and check the cell faces.'],
        ['Structures', 'SA/2D connections for roads with culverts or bridges inside the mesh.'],
        ['Boundary condition lines', 'Upstream flow hydrograph; downstream normal depth or stage hydrograph.'],
        ['Unsteady Flow Data', 'Attach hydrographs to the boundary lines; set initial conditions.'],
        ['Unsteady Flow Analysis', 'Computation interval, output intervals, equation set. Check the Courant number guidance for your cell size.'],
        ['Results in RAS Mapper', 'Depth, water surface and velocity maps; profile lines for flow through each opening.'],
        ['Difference maps', 'Use the calculated layer tools to subtract existing from proposed water surface.'],
        ['Check the log', 'Volume accounting error and any cells that hit maximum iterations.']
      ]
    },
    swmm: {
      program: 'EPA SWMM 5',
      note: 'Names are from the EPA SWMM 5 interface; commercial versions label them differently.',
      items: [
        ['Project defaults', 'Set flow units (CFS), infiltration method and routing method before drawing anything.'],
        ['Rain gage and time series', 'Create a time series for each design storm and assign it to the rain gage.'],
        ['Subcatchments', 'Area, width, slope, percent impervious, roughness and depression storage, infiltration parameters, and the outlet node.'],
        ['Junctions', 'Invert elevation and maximum depth (rim minus invert). Set ponded area if water should pond and return.'],
        ['Conduits', 'Shape, size, length, roughness, inlet and outlet offsets, entry and exit loss coefficients.'],
        ['Storage units, orifices, weirs, pumps', 'Storage curve for each pond; control structures as separate links.'],
        ['Outfall', 'Free, fixed stage, tidal or time series, with a flap gate if there is one.'],
        ['Simulation options', 'Dynamic Wave routing, start and end times, a short routing time step, reporting step.'],
        ['Run and read the status report', 'Runoff and flow routing continuity errors, node flooding summary, conduit surcharge summary.'],
        ['Look at profiles', 'Profile plot from the top of a branch to the outfall, stepped through time.'],
        ['Scenario copies', 'Save existing and proposed as separate input files with the same storms.']
      ]
    },
    ord: {
      program: 'OpenRoads Designer: Drainage and Utilities',
      note: 'From the TxDOT ORD Drainage and Utilities workflows manual (April 2023). Tool and feature names come from that manual and the TxDOT workspace.',
      items: [
        ['Create the file', 'New file in the project\'s Drainage/Model folder from TxDOT_DesignSeed2d.dgn. Name it for what it holds, for example SH46_Prop_Drainage.'],
        ['Coordinate system first', 'Set the geographic coordinate system before attaching anything.'],
        ['Attach references', 'Survey, planimetrics, terrain, geometry, corridor, bridge. Set the proposed terrain as active.'],
        ['Open the Drainage and Utilities workflow', 'The first drainage tool you use creates the drainage model inside the file.'],
        ['Layout > Place Node: the outfall', 'Use the outfall feature definition. Place the outfall before anything else.'],
        ['Layout > Place Node: inlets', 'Pick the TxDOT inlet feature definition and snap to the curb flow line. Set rotation and vertical offset as the manual shows.'],
        ['Layout > Place Catchment', 'Let it delineate from the proposed terrain or trace the boundary. Pick the inlet as its outflow. Enter runoff coefficient and time of concentration.'],
        ['Layout > Place Gutter', 'Between inlets, so bypass flow goes to the next inlet.'],
        ['Layout > Place Conduit', 'Click the upstream node, then the downstream node. Pick the pipe feature definition (for example RC pipe). Use Place Lateral for laterals.'],
        ['Calculation options', 'Minimum time of concentration 10 minutes. Rational frequency factors off. Runoff coefficient not allowed above 1.0.'],
        ['Storm event', 'Set the rainfall-runoff alternative and the storm event (Global Storm Events) for the county and design return period.'],
        ['Analysis > Scenarios', 'Compute the base analysis scenario with the GVF-Rational (StormCAD) solver and backwater analysis.'],
        ['Analysis or Design', 'Analysis checks the pipes you drew. Design lets the software pick sizes and inverts inside the default design constraints. Save design results to a new physical alternative.'],
        ['Review', 'FlexTables for catchments, nodes and conduits. Check spread, capture, velocity, cover and HGL.'],
        ['Profiles', 'Create a profile run from the top of each branch to the outfall and look at the HGL.'],
        ['Tables for the sheets', 'Export FlexTables to CSV and place them as linked tables.'],
        ['Sheets', 'Make the drainage container file, place plan and profile named boundaries, and create the drawings.']
      ]
    }
  };

  var TEMPLATES = {
    criteria: {
      title: 'Design criteria memo (one page)',
      text: [
        'DRAINAGE DESIGN CRITERIA', 'Project: ____   CSJ: ____   County: ____   Date: ____', '',
        '1. Roadways and functional class', '   Main lanes: ____   Frontage roads: ____   Cross streets: ____', '',
        '2. Design storm (AEP) by facility, from HDM Table 4-2', '   Cross culverts: ____   Bridges: ____   Storm drain inlets and pipe: ____', '   Depressed sections / sags: ____   Roadside ditches: ____', '',
        '3. Check flood: 1% AEP for all facilities. Overflow paths will be shown.', '',
        '4. Rainfall: NOAA Atlas 14 Vol. 11. Series: ____   Location: ____', '',
        '5. Hydrology methods', '   Under about 200 ac, no storage: Rational   Other areas: ____   FEMA streams: effective flows unless justified', '',
        '6. Allowables', '   Ponded width: ____   Culvert headwater: ____   100-year headwater change: ____', '   Pipe velocity: 3 to 12 fps   Minimum pipe: ____   HGL below gutter by: ____   Outlet velocity: ____', '',
        '7. Tailwater assumptions at each outfall: ____', '',
        '8. Software and versions: ____', '',
        '9. Local criteria that apply at connections: ____', '',
        '10. Exceptions requested and approvals: ____', '',
        'Agreed by (district): ____   Date: ____'
      ]
    },
    report: {
      title: 'Drainage report outline',
      text: [
        'DRAINAGE REPORT', 'Project, limits, CSJ, county, date, engineer of record (signed and sealed)', '',
        '1. Summary: what was studied and what was concluded', '2. Project description and scope of drainage work', '3. Design criteria (attach the agreed criteria memo)',
        '4. Data: survey and vertical datum, mapping, soils, land use, earlier studies, FEMA data, gage data, site visit',
        '5. Existing conditions: drainage patterns, structures, past performance and known flooding',
        '6. Hydrology: drainage area maps, parameters, method and why, flows for design and check floods, comparison of methods',
        '7. Hydraulics', '   7.1 Storm drains: inlets, pipes, HGL, check flood', '   7.2 Roadside ditches and channels', '   7.3 Culverts: headwater, velocity, overtopping flood', '   7.4 Bridges: models, backwater, velocity, freeboard', '   7.5 Detention, outfalls, pump stations',
        '8. Impacts and mitigation: existing against proposed at every outfall and crossing',
        '9. Floodplains: zones, model sequence, rise or no rise, FPA coordination',
        '10. Scour (or reference to the scour report)', '11. Permits and environmental items affected by drainage',
        '12. Assumptions, limitations, decisions and approved exceptions', '',
        'Appendices: A maps  B hydrology calculations  C storm drain and ditch calculations  D culvert output',
        'E HEC-RAS output and cross section map  F FEMA data  G correspondence  H electronic files and readme'
      ]
    },
    fema: {
      title: 'FPA notification letter (skeleton)',
      text: [
        'To: Floodplain Administrator, ____', 'Re: ____ (highway), ____ (stream), CSJ ____', '',
        'TxDOT is developing the project named above, which crosses the Special Flood Hazard Area of ____, Zone ____,',
        'shown on FIRM panel ____ dated ____.', '',
        'The enclosed information is provided for the FPA\'s floodplain records:',
        '  - plan sheets for the crossing', '  - hydrologic and hydraulic report', '  - electronic copies of the hydraulic models (effective, corrected effective, proposed)', '',
        'Summary of the analysis: the base flood elevation changes by ____ ft at ____ and returns to existing at ____.', '',
        'Contact: ____',
        '', '(Per the Hydraulic Design Manual, do not ask for concurrence, approval or consent in this letter.)'
      ]
    }
  };

  G.topics.forEach(function (t) {
    if (EXAMPLES[t.id]) t.example = EXAMPLES[t.id];
    if (CLICKS[t.id]) t.clicks = CLICKS[t.id];
    if (TEMPLATES[t.id]) t.template = TEMPLATES[t.id];
  });
  var api = { examples: EXAMPLES, clicks: CLICKS, templates: TEMPLATES };
  root.GuideDeep = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
