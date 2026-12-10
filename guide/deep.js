/* Drainage Design Guide: the deeper material, attached to topics by id.
     example   a worked example with numbers (guide/test.js recomputes every one)
     clicks    the same job inside the software, screen by screen
     template  an outline or letter the person can copy
     library   common review comments and their fixes (one topic)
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
        ['Compare with the limit', 'This road has the curb at the edge of a 12-ft lane, with no shoulder. On a major highway the limit is the outer lane: 10.9 ft passes. On freeway main lanes the limit is half the outer lane, 6 ft: it fails, so the inlet must be closer.'],
        ['If there is a shoulder', 'Water covers the shoulder before it reaches the lane. With a 10-ft shoulder, 10.9 ft of spread puts only 0.9 ft in the lane, which passes even the freeway limit.']
      ],
      answer: 'Spread is 10.9 ft and depth 2.6 inches. Whether that passes depends on the road type and on how much shoulder there is.',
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
        ['Trial head on the opening, measured to the middle of the barrel', 'h = 8 − 5 / 2 = 5.5 ft'],
        ['Orifice form with a coefficient of 0.5: A = Q / (0.5 × √(2 g h))', 'A = 300 / (0.5 × √(64.4 × 5.5)) = 300 / 9.41 = 31.9 sq ft'],
        ['Turn area into barrels', 'One 5 × 5 box is 25 sq ft: not enough. Two 5 × 5 boxes give 50 sq ft. Try 2 – 5 × 5.'],
        ['Barrel velocity for the trial', 'V = 300 / 50 = 6 fps. Between the 3 fps minimum and the 12 fps where outlet protection becomes a concern.'],
        ['Now run it properly', 'Enter the trial in HY-8 with real tailwater. The first guess only chooses where to start.']
      ],
      answer: 'Start HY-8 with two 5 × 5 boxes. Expect to adjust after tailwater and outlet control are included.',
      from: 'HDM Ch. 8, Sec. 2 (Design Guidelines and Procedure for Culverts): Equation 8-1 gives the trial head from the allowable headwater and the largest rise, and Equation 8-2 is the orifice form with a coefficient of 0.5, for initial estimates only. The equations are pictures on the manual page, so check the half-rise form used here against Equation 8-1 before relying on it.',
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

  /* More examples. Each names its topic, so a topic can carry several. */
  var MORE = {
    tc: {
      topic: 'rational', fig: 'x-tc',
      title: 'Time of concentration by Kerby-Kirpich',
      given: [['Overland flow', '400 ft across pasture at 2% (0.02 ft/ft)'], ['Kerby retardance N', '0.40 (pasture, average grass, HDM Table 4-5)'], ['Main channel', '6,000 ft at 0.8% (0.008 ft/ft)']],
      steps: [
        ['Check the method fits', 'Overland length 400 ft is under the 1,200 ft limit. Channel slope 0.008 is inside 0.002 to 0.02.'],
        ['Overland time, Kerby: t = 0.828 × (L × N)^0.467 × S^−0.235', 't = 0.828 × (400 × 0.40)^0.467 × 0.02^−0.235 = 0.828 × 10.70 × 2.51 = 22.2 min'],
        ['Channel time, Kirpich: t = 0.0078 × L^0.770 × S^−0.385', 't = 0.0078 × 6000^0.770 × 0.008^−0.385 = 0.0078 × 811 × 6.42 = 40.6 min'],
        ['Add them', 'tc = 22.2 + 40.6 = 62.8 min'],
        ['Sanity check', '6,000 ft in 40.6 minutes is about 2.5 fps in the channel. That is believable for a natural stream.']
      ],
      answer: 'Time of concentration is about 63 minutes: 22.2 overland plus 40.6 in the channel.',
      from: 'HDM Ch. 4, Sec. 11 (Kerby-Kirpich method, Equations 4-14 and 4-15, Table 4-5). Do not interpolate N.',
      nums: { Lo: 400, N: 0.4, So: 0.02, Lc: 6000, Sc: 0.008 }, expect: { tov: 22.2, tch: 40.6, tc: 62.8 }
    },
    ongrade: {
      topic: 'inlets', fig: 'x-ongrade',
      title: 'A curb inlet on grade: how much does it catch?',
      given: [['Gutter flow Q', '3.0 cfs'], ['Longitudinal grade S', '0.01 ft/ft (1%)'], ['Cross slope Sx', '0.02 ft/ft, no gutter depression'], ['Manning n', '0.016'], ['Inlet', '10-ft curb opening']],
      steps: [
        ['Length that would catch everything: LT = 0.6 × Q^0.42 × S^0.3 × (1 / (n × Sx))^0.6', 'LT = 0.6 × 3.0^0.42 × 0.01^0.3 × (1 / (0.016 × 0.02))^0.6 = 0.6 × 1.586 × 0.251 × 125 = 29.9 ft'],
        ['Efficiency of a shorter inlet: E = 1 − (1 − L / LT)^1.8', 'E = 1 − (1 − 10 / 29.9)^1.8 = 1 − 0.48 = 0.52'],
        ['Captured flow', 'Qi = 0.52 × 3.0 = 1.56 cfs'],
        ['Bypass', 'Qb = 3.0 − 1.56 = 1.44 cfs carries on to the next inlet. Add it to that inlet\'s own runoff.'],
        ['Check the bypass', 'The manual says bypass usually should not exceed about 0.5 cfs. 1.44 is well over, so this inlet is too short or too far from the last one. A 20-ft opening catches 2.59 cfs and passes 0.41 cfs.'],
        ['Read the result', 'A third of the full length catches half the flow. The first feet of opening do the most work, which is why inlets on grade are rarely sized for 100%.']
      ],
      answer: 'The 10-ft inlet catches 1.56 cfs (52%) and passes 1.44 cfs, more than the 0.5 cfs the manual wants. Lengthen it to about 20 ft or move it upstream.',
      from: 'FHWA HEC-22 curb-opening equations, which HDM Ch. 10, Sec. 6 follows; the 0.5 cfs bypass guide is from HDM Ch. 10, Sec. 6. A depressed gutter catches more: use Drainage Studio for that case.',
      nums: { Q: 3, S: 0.01, Sx: 0.02, n: 0.016, L: 10 }, expect: { LT: 29.9, E: 0.52, Qi: 1.56, Qb: 1.44 }
    },
    sag: {
      topic: 'inlets', fig: 'x-sag',
      title: 'A curb inlet in a sag: how deep does water pond?',
      given: [['Flow reaching the low point', '3.0 cfs from each side: 6.0 cfs'], ['Inlet', '10-ft curb opening, no depression'], ['Cross slope Sx', '0.02 ft/ft']],
      steps: [
        ['In a sag there is no bypass', 'Everything that arrives must go in. The question is how deep the water gets first.'],
        ['Weir flow over the lip: Q = 3.0 × L × d^1.5, so d = (Q / (3.0 × L))^(2/3)', 'd = (6.0 / (3.0 × 10))^(2/3) = 0.20^(2/3) = 0.34 ft, about 4.1 inches'],
        ['Spread: T = d / Sx', 'T = 0.34 / 0.02 = 17.1 ft. That is more than a 12-ft lane.'],
        ['Try a 15-ft opening', 'd = (6.0 / (3.0 × 15))^(2/3) = 0.26 ft, about 3.1 inches.   T = 0.26 / 0.02 = 13.0 ft'],
        ['Then allow for clogging and add flanking inlets', 'The manual applies a safety factor to sag inlets and calls for flanking inlets where ponding matters. Check the depth is still below the top of the opening, or the weir equation no longer applies.']
      ],
      answer: 'A 10-ft inlet ponds 0.34 ft deep and spreads 17 ft. A 15-ft inlet brings that to 0.26 ft and 13 ft.',
      from: 'FHWA HEC-22 curb-opening weir equation (coefficient 3.0, undepressed). HDM Ch. 10, Sec. 5 and 6 give TxDOT\'s clogging and flanking-inlet rules. Drainage Studio handles depressed inlets and the orifice range.',
      nums: { Q: 6, L: 10, L2: 15, Sx: 0.02 }, expect: { d: 0.34, T: 17.1, d2: 0.26, T2: 13.0 }
    },
    detention: {
      topic: 'detention', fig: 'x-detention',
      title: 'A first estimate of detention volume',
      given: [['Proposed peak inflow Qi', '80 cfs'], ['Allowed peak outflow Qo', '50 cfs (the existing peak)'], ['Duration of inflow ti', '60 minutes (3,600 seconds)']],
      steps: [
        ['Picture two triangles', 'Inflow rises to 80 cfs and falls. Outflow rises to 50 cfs. The area between them is water that has to wait.'],
        ['Triangle estimate: Vs = 0.5 × ti × (Qi − Qo)', 'Vs = 0.5 × 3,600 × (80 − 50) = 54,000 cubic feet'],
        ['In acre-feet', '54,000 / 43,560 = 1.24 acre-feet'],
        ['Turn it into a footprint', 'At an average depth of 4 ft the pond needs 54,000 / 4 = 13,500 sq ft, about 0.31 acre, before side slopes, freeboard and access.'],
        ['Now route it properly', 'This only tells you whether a pond fits on the site. Route the real hydrographs through the pond and outlet in HEC-HMS or SWMM for every storm you must check.']
      ],
      answer: 'About 54,000 cubic feet (1.24 acre-feet), or roughly a third of an acre at 4 ft deep. Use it for siting, then route.',
      from: 'FHWA HEC-22 preliminary storage estimate (triangular hydrograph method). HDM Ch. 4, Sec. 7 requires the hydrograph method for the actual design.',
      nums: { Qi: 80, Qo: 50, ti: 3600, depth: 4 }, expect: { Vs: 54000, af: 1.24, area: 13500 }
    },
    clark: {
      topic: 'hydrograph', fig: 'x-clark',
      title: 'Building a Clark unit hydrograph by hand',
      given: [['Drainage area A', '2.0 sq mi'], ['Time of concentration Tc', '1.0 hour'], ['Storage coefficient R', '1.5 hours'], ['Time step', '15 minutes (0.25 hour)'], ['Runoff', '1 inch, all at once (that is what "unit" means)']],
      steps: [
        ['Translation: how much area has arrived after the first step', 'Default time-area curve: share = 1.414 × (t / Tc)^1.5 = 1.414 × 0.25^1.5 = 0.177 of the basin.'],
        ['Turn that share into a flow', 'One inch on one square mile in one hour is 645.33 cfs. So 0.177 × 2.0 × 645.33 / 0.25 = 912 cfs arrives in the first 15 minutes.'],
        ['Attenuation: the reservoir coefficients', 'CA = step / (R + half a step) = 0.25 / (1.5 + 0.125) = 0.154.   CB = 1 − CA = 0.846.'],
        ['Route the first step', 'Outflow = CA × inflow + CB × last outflow = 0.154 × 912 + 0.846 × 0 = 140 cfs at the end of the step, an average of 70 cfs over it.'],
        ['Repeat for every step', 'Each step adds the newly arrived area and keeps 0.846 of what was already leaving. The averages peak at 601 cfs, 1 hour after the start.'],
        ['Check the volume and the ratio', 'The area under the finished curve is 1.00 inch over the basin. R / (Tc + R) = 1.5 / 2.5 = 0.6.']
      ],
      answer: 'A unit hydrograph that peaks at about 601 cfs per inch of runoff after 1 hour, with a long tail. Double R to 3 hours and the peak drops to about 351 cfs.',
      from: 'Clark unit hydrograph as described in the HEC-HMS Technical Reference Manual: default time-area curve, then linear reservoir routing. HEC-HMS does this arithmetic for you.',
      nums: { A: 2, Tc: 1, R: 1.5, dt: 0.25 }, expect: { share: 0.177, I1: 912, CA: 0.154, Qp: 601, X: 0.6 }
    },
    backwater: {
      topic: 'bridges', fig: 'x-backwater',
      title: 'A quick feel for bridge backwater, before HEC-RAS',
      given: [['Flood flow Q', '12,000 cfs'], ['Flow area of the natural floodplain section', '4,000 sq ft'], ['Flow area under the trial bridge', '2,000 sq ft']],
      steps: [
        ['Natural velocity: V = Q / A', 'V = 12,000 / 4,000 = 3.0 fps'],
        ['Velocity through the opening', 'V = 12,000 / 2,000 = 6.0 fps. Twice the natural speed.'],
        ['Velocity heads: V² / 2g', 'Natural: 3.0² / 64.4 = 0.14 ft.   Opening: 6.0² / 64.4 = 0.56 ft.'],
        ['Energy the stream must find to speed up', '0.56 − 0.14 = 0.42 ft, before any losses. Expect backwater of that order.'],
        ['Try a longer bridge: 3,000 sq ft', 'V = 4.0 fps, velocity head 0.25 ft, difference 0.11 ft. A modest increase in opening removes most of the rise.']
      ],
      answer: 'The short bridge doubles the velocity and needs about 0.4 ft of extra energy. Opening it to 3,000 sq ft cuts that to about 0.1 ft.',
      from: 'Continuity and the energy equation (HDM Ch. 6). This is a sanity check, not a backwater method: HEC-RAS computes the real rise with losses. The velocity guidance is in HDM Ch. 9, Sec. 3.',
      nums: { Q: 12000, An: 4000, Ab: 2000, Ab2: 3000 }, expect: { Vn: 3.0, Vb: 6.0, hn: 0.14, hb: 0.56, dh: 0.42, dh2: 0.11 }
    },
    riprap: {
      topic: 'outfalls', fig: 'x-riprap',
      title: 'Sizing a riprap apron at a pipe outlet',
      given: [['Flow Q', '60 cfs'], ['Pipe diameter D', '3.0 ft (36-inch)'], ['Tailwater depth TW', '1.2 ft']],
      steps: [
        ['Check the tailwater range', 'The equation is meant for tailwater between 0.4 × D and 1.0 × D: here 1.2 to 3.0 ft. 1.2 ft is at the low end, so use it as given. If tailwater is unknown, use 0.4 × D.'],
        ['Stone size: D50 = 0.2 × D × (Q / (√g × D^2.5))^(4/3) × (D / TW)', 'Q / (√g × D^2.5) = 60 / (5.67 × 15.59) = 0.678.   0.678^(4/3) = 0.596.'],
        ['Put it together', 'D50 = 0.2 × 3.0 × 0.596 × (3.0 / 1.2) = 0.89 ft, about 10.7 inches'],
        ['Round up to a standard class', 'HEC-14 Table 10.1: class 3 is 10 inches (too small), class 4 is 14 inches. Use class 4.'],
        ['Apron length for class 4: 6 × D', '6 × 3.0 = 18 ft'],
        ['Apron thickness for class 4: 2.2 × D50', '2.2 × 14 = 31 inches. Then match the result to the nearest TxDOT riprap item with the district.']
      ],
      answer: 'About 10.7 inches needed, so a 14-inch (class 4) stone apron 18 ft long and about 31 inches thick.',
      from: 'FHWA HEC-14, Sec. 10.2 (Equation 10.4 and Table 10.1). HDM Ch. 8, Sec. 2 lists riprap aprons among the protection options.',
      nums: { Q: 60, D: 3, TW: 1.2 }, expect: { D50: 10.7, len: 18, thick: 31 }
    }
  };
  var FIGS = { rational: 'x-rational', hydrograph: 'x-cn', inlets: 'x-spread', 'storm-drain': 'x-pipe', ditches: 'x-ditch', culverts: 'x-culvert-size', outfalls: 'x-outlet' };
  Object.keys(EXAMPLES).forEach(function (id) { EXAMPLES[id].topic = id; EXAMPLES[id].fig = FIGS[id]; });
  Object.keys(MORE).forEach(function (k) { EXAMPLES[k] = MORE[k]; });

  /* ---------- live versions of the examples: the same formulas, with the inputs free to move ----------
     CALC[key](n) returns every number the example shows. guide/test.js checks these against the
     printed answers and against its own independent copy of each formula. */
  var G0 = 32.2;
  function pipeA(D) { return Math.PI * D * D / 4; }
  var CALC = {
    rational: function (n) { var i = n.b / Math.pow(Math.max(n.tc, 10) + n.d, n.e); return { i: i, Q: n.C * i * n.A }; },
    hydrograph: function (n) { var S = 1000 / n.CN - 10, Q = n.P > 0.2 * S ? Math.pow(n.P - 0.2 * S, 2) / (n.P + 0.8 * S) : 0; return { S: S, Q: Q, share: 100 * Q / n.P }; },
    inlets: function (n) { var T = Math.pow(n.Q * n.n / (0.56 * Math.pow(n.Sx, 5 / 3) * Math.sqrt(n.S)), 3 / 8); return { T: T, d: T * n.Sx, din: T * n.Sx * 12 }; },
    'storm-drain': function (n) {
      var A = pipeA(n.D), K = 1.486 / n.n * A * Math.pow(n.D / 4, 2 / 3), Qfull = K * Math.sqrt(n.S), Sf = Math.pow(n.Q / K, 2);
      return { Qfull: Qfull, V: Qfull / A, Sf: Sf, hf: Sf * n.L, use: 100 * n.Q / Qfull };
    },
    ditches: function (n) {
      function q(d) { var A = (n.b + n.z * d) * d, P = n.b + 2 * d * Math.sqrt(1 + n.z * n.z); return 1.486 / n.n * A * Math.pow(A / P, 2 / 3) * Math.sqrt(n.S); }
      var lo = 0, hi = 30, k, m;
      for (k = 0; k < 60; k++) { m = (lo + hi) / 2; if (q(m) < n.Q) lo = m; else hi = m; }
      var d = (lo + hi) / 2;
      return { d: d, V: n.Q / ((n.b + n.z * d) * d), tau: 62.4 * d * n.S };
    },
    culverts: function (n) {
      var h = n.HW - n.D / 2, A = h > 0 ? n.Q / (0.5 * Math.sqrt(2 * G0 * h)) : NaN, N = Math.ceil(A / (n.D * n.D));
      return { h: h, A: A, N: N, V: n.Q / (N * n.D * n.D) };
    },
    outfalls: function (n) { var A = pipeA(n.D); return { A: A, V: n.Q / A }; },
    tc: function (n) { var a = 0.828 * Math.pow(n.Lo * n.N, 0.467) * Math.pow(n.So, -0.235), c = 0.0078 * Math.pow(n.Lc, 0.77) * Math.pow(n.Sc, -0.385); return { tov: a, tch: c, tc: a + c }; },
    ongrade: function (n) {
      var LT = 0.6 * Math.pow(n.Q, 0.42) * Math.pow(n.S, 0.3) * Math.pow(1 / (n.n * n.Sx), 0.6), E = n.L >= LT ? 1 : 1 - Math.pow(1 - n.L / LT, 1.8);
      return { LT: LT, E: E, pct: 100 * E, Qi: E * n.Q, Qb: n.Q - E * n.Q };
    },
    sag: function (n) { var d = Math.pow(n.Q / (3 * n.L), 2 / 3), d2 = Math.pow(n.Q / (3 * n.L2), 2 / 3); return { d: d, din: d * 12, T: d / n.Sx, d2: d2, T2: d2 / n.Sx }; },
    detention: function (n) { var Vs = Math.max(0, 0.5 * n.ti * (n.Qi - n.Qo)); return { Vs: Vs, af: Vs / 43560, area: Vs / n.depth, acres: Vs / n.depth / 43560 }; },
    /* Clark unit hydrograph (HEC-HMS Technical Reference Manual): default time-area curve, then a linear reservoir.
       Returns the period-average ordinates in cfs per inch of runoff. A in sq mi, Tc, R and dt in hours. */
    clark: function (n) {
      function share(t) { var x = Math.min(1, t / n.Tc); return x <= 0.5 ? 1.414 * Math.pow(x, 1.5) : 1 - 1.414 * Math.pow(1 - x, 1.5); }
      var CA = n.dt / (n.R + 0.5 * n.dt), CB = 1 - CA, O = 0, prev = 0, Fp = 0, Qp = 0, tp = 0, vol = 0, ord = [], j, F, I, avg, I1 = 0;
      for (j = 1; j <= 4000; j++) {
        F = share(j * n.dt); I = (F - Fp) * n.A * 645.33 / n.dt; Fp = F; if (j === 1) I1 = I;
        O = CA * I + CB * prev; avg = (O + prev) / 2; prev = O; ord.push(avg); vol += avg * n.dt;
        if (avg > Qp) { Qp = avg; tp = j * n.dt; }
        if (j * n.dt > n.Tc && O < 0.0005 * Qp) break;
      }
      return { share: share(n.dt), I1: I1, CA: CA, CB: CB, Qp: Qp, tp: tp, X: n.R / (n.Tc + n.R), inches: vol / (n.A * 645.33), ord: ord };
    },
    backwater: function (n) {
      function hv(A) { return Math.pow(n.Q / A, 2) / (2 * G0); }
      return { Vn: n.Q / n.An, Vb: n.Q / n.Ab, hn: hv(n.An), hb: hv(n.Ab), dh: Math.max(0, hv(n.Ab) - hv(n.An)), dh2: hv(n.Ab2) - hv(n.An), ratio: n.An / n.Ab };
    },
    riprap: function (n) {
      /* HEC-14 Sec. 10.2: tailwater is limited to 0.4D to 1.0D in this equation */
      var TWu = Math.min(n.D, Math.max(0.4 * n.D, n.TW));
      var D50 = 0.2 * n.D * Math.pow(n.Q / (Math.sqrt(G0) * Math.pow(n.D, 2.5)), 4 / 3) * (n.D / TWu) * 12;
      var table = [[5, 4, 3.5], [6, 4, 3.3], [10, 5, 2.4], [14, 6, 2.2], [20, 7, 2.0], [22, 8, 2.0]], c = -1, i;
      for (i = 0; i < table.length; i++) if (table[i][0] >= D50) { c = i; break; }
      return { D50: D50, TWu: TWu, cls: c + 1, stone: c < 0 ? NaN : table[c][0], len: c < 0 ? NaN : table[c][1] * n.D, thick: c < 0 ? NaN : Math.round(table[c][2] * table[c][0]) };
    }
  };
  /* inputs: [key, label, unit, min, max, step]   outs: [key, label, unit, decimals]   main: the output the chart follows */
  var LIVE = {
    rational: { inputs: [['A', 'Drainage area', 'acres', 1, 200, 0.5], ['C', 'Runoff coefficient', '', 0.2, 0.95, 0.01], ['tc', 'Time of concentration', 'min', 5, 60, 1]],
      outs: [['i', 'Intensity', 'in/hr', 2], ['Q', 'Peak flow', 'cfs', 1]], main: 'Q',
      verdict: function (n) { return n.tc < 10 ? [false, 'Below 10 minutes the manual says to use 10, so the answer stops changing.'] : n.A > 200 ? [false, 'Past about 200 acres the Rational method no longer applies.'] : null; } },
    hydrograph: { inputs: [['P', 'Storm depth', 'in', 1, 15, 0.1], ['CN', 'Curve number', '', 40, 98, 1]],
      outs: [['S', 'Potential retention', 'in', 2], ['Q', 'Runoff depth', 'in', 2], ['share', 'Share of the rain', '%', 0]], main: 'Q' },
    inlets: { inputs: [['Q', 'Gutter flow', 'cfs', 0.5, 10, 0.1], ['Sx', 'Cross slope', 'ft/ft', 0.01, 0.06, 0.005], ['S', 'Longitudinal grade', 'ft/ft', 0.003, 0.06, 0.001]],
      outs: [['T', 'Spread', 'ft', 1], ['din', 'Depth at curb', 'in', 1]], main: 'T',
      verdict: function (n, r) { return r.T <= 6 ? [true, 'With the curb at the lane edge: fits inside half of a 12-ft lane, the freeway main lane limit.'] : r.T <= 12 ? [true, 'With the curb at the lane edge: fits inside a 12-ft outer lane (major highway), too wide for freeway main lanes. A shoulder adds its width to what is allowed.'] : [false, 'Wider than a 12-ft lane measured from the curb. Move the inlet closer, unless a shoulder takes up the difference.']; } },
    'storm-drain': { inputs: [['Q', 'Design flow', 'cfs', 1, 120, 1], ['D', 'Pipe diameter', 'ft', 1.5, 6, 0.5], ['S', 'Pipe slope', 'ft/ft', 0.001, 0.03, 0.001], ['L', 'Length', 'ft', 50, 600, 10]],
      outs: [['Qfull', 'Full capacity', 'cfs', 1], ['V', 'Full-pipe velocity', 'fps', 1], ['use', 'Capacity used', '%', 0], ['hf', 'Friction loss', 'ft', 2]], main: 'Qfull',
      verdict: function (n, r) { return n.Q > r.Qfull ? [false, 'The flow is more than the pipe carries full. Upsize or steepen it.'] : r.V < 3 ? [false, 'It fits, but full-pipe velocity is under the 3 fps minimum.'] : r.V > 12 ? [false, 'It fits, but full-pipe velocity is over about 12 fps.'] : [true, 'The flow fits and velocity is inside 3 to 12 fps.']; } },
    ditches: { inputs: [['Q', 'Design flow', 'cfs', 5, 200, 1], ['b', 'Bottom width', 'ft', 0, 12, 0.5], ['z', 'Side slope (z to 1)', '', 2, 6, 0.5], ['S', 'Grade', 'ft/ft', 0.002, 0.05, 0.001]],
      outs: [['d', 'Flow depth', 'ft', 2], ['V', 'Velocity', 'fps', 1], ['tau', 'Bed shear', 'lb/ft²', 2]], main: 'tau',
      verdict: function (n, r) {
        var cl = [['A', 3.7], ['B', 2.1], ['C', 1.0], ['D', 0.6], ['E', 0.35]].filter(function (c) { return c[1] > r.tau; });
        return cl.length ? [true, 'Grass of retardance class ' + cl[cl.length - 1][0] + ' or better holds (permissible ' + cl[cl.length - 1][1].toFixed(2) + ' lb/ft²).'] : [false, 'More than class A grass can take (3.70 lb/ft²). Use a stronger lining.'];
      } },
    culverts: { inputs: [['Q', 'Design flow', 'cfs', 50, 1500, 10], ['HW', 'Allowable headwater depth', 'ft', 4, 16, 0.5], ['D', 'Box rise and span', 'ft', 3, 10, 1]],
      outs: [['h', 'Head on the opening', 'ft', 1], ['A', 'Area needed', 'sq ft', 1], ['N', 'Square boxes to try', '', 0], ['V', 'Barrel velocity', 'fps', 1]], main: 'A',
      verdict: function (n, r) { return !(r.h > 0) ? [false, 'The rise is too tall for this headwater. Use a lower box.'] : r.V > 12 ? [false, 'Barrel velocity is over 12 fps. Expect outlet protection.'] : r.V < 3 ? [false, 'Barrel velocity is under 3 fps. Sediment may settle.'] : [true, 'A place to start HY-8. Velocity is between 3 and 12 fps.']; } },
    outfalls: { inputs: [['Q', 'Flow', 'cfs', 5, 400, 5], ['D', 'Pipe diameter', 'ft', 1.5, 8, 0.5]],
      outs: [['A', 'Flow area', 'sq ft', 2], ['V', 'Outlet velocity', 'fps', 1]], main: 'V',
      verdict: function (n, r) { return r.V > 12 ? [false, 'Over 12 fps, which the manual calls excessive. Plan on a dissipator.'] : r.V < 3 ? [false, 'Under the 3 fps minimum. Sediment may settle in the pipe.'] : [true, 'Under 12 fps, but bare soil still needs protection sized for this velocity.']; } },
    tc: { inputs: [['Lo', 'Overland length', 'ft', 50, 1200, 10], ['N', 'Kerby retardance N', '', 0, 0, 0, [0.02, 0.1, 0.2, 0.4, 0.6, 0.8]], ['So', 'Overland slope', 'ft/ft', 0.002, 0.1, 0.001], ['Lc', 'Channel length', 'ft', 5280, 40000, 100], ['Sc', 'Channel slope', 'ft/ft', 0.002, 0.02, 0.0005]],
      outs: [['tov', 'Overland time', 'min', 1], ['tch', 'Channel time', 'min', 1], ['tc', 'Time of concentration', 'min', 1]], main: 'tc' },
    ongrade: { inputs: [['Q', 'Gutter flow', 'cfs', 0.5, 10, 0.1], ['L', 'Inlet length', 'ft', 5, 40, 1], ['S', 'Longitudinal grade', 'ft/ft', 0.003, 0.06, 0.001], ['Sx', 'Cross slope', 'ft/ft', 0.01, 0.06, 0.005]],
      outs: [['LT', 'Length to catch it all', 'ft', 1], ['pct', 'Efficiency', '%', 0], ['Qi', 'Captured', 'cfs', 2], ['Qb', 'Bypass', 'cfs', 2]], main: 'Qi',
      verdict: function (n, r) { return r.E >= 1 ? [true, 'The inlet is long enough to catch all of the flow.'] : r.Qb <= 0.5 ? [true, 'Bypass is within the 0.5 cfs the manual gives as the usual limit.'] : [false, 'Bypass is over the 0.5 cfs the manual gives as the usual limit. Lengthen the inlet or reduce the flow reaching it.']; } },
    sag: { inputs: [['Q', 'Flow reaching the low point', 'cfs', 1, 20, 0.5], ['L', 'Inlet length', 'ft', 5, 30, 1], ['Sx', 'Cross slope', 'ft/ft', 0.01, 0.06, 0.005]],
      outs: [['din', 'Ponded depth', 'in', 1], ['T', 'Spread', 'ft', 1]], main: 'T',
      verdict: function (n, r) { return r.d > 0.5 ? [false, 'Deeper than a typical 6-inch curb. The weir equation no longer describes it: use Drainage Studio.'] : r.T > 12 ? [false, 'Wider than a 12-ft lane. Lengthen the inlet or reduce the flow.'] : [true, 'Inside a 12-ft lane, before any clogging allowance.']; } },
    detention: { inputs: [['Qi', 'Proposed peak inflow', 'cfs', 10, 500, 5], ['Qo', 'Allowed peak outflow', 'cfs', 5, 400, 5], ['ti', 'Duration of inflow', 's', 600, 14400, 300], ['depth', 'Average pond depth', 'ft', 1, 10, 0.5]],
      outs: [['Vs', 'Storage', 'cu ft', 0], ['af', 'Storage', 'acre-ft', 2], ['acres', 'Pond footprint', 'acres', 2]], main: 'af',
      verdict: function (n) { return n.Qo >= n.Qi ? [true, 'Outflow already matches inflow, so no storage is needed.'] : null; } },
    clark: { inputs: [['A', 'Drainage area', 'sq mi', 0.5, 10, 0.5], ['Tc', 'Time of concentration', 'hr', 0.5, 6, 0.25], ['R', 'Storage coefficient', 'hr', 0.25, 8, 0.25]],
      outs: [['Qp', 'Unit hydrograph peak', 'cfs/in', 0], ['tp', 'Time of the peak', 'hr', 2], ['X', 'R / (Tc + R)', '', 2]], main: 'Qp',
      verdict: function (n, r) { return r.X <= 0.3 ? [true, 'A low ratio: a sharp, fast hydrograph, the kind a paved basin gives.'] : r.X >= 0.75 ? [true, 'A high ratio: a broad, slow hydrograph, the kind flat ground with a lot of storage gives.'] : null; } },
    backwater: { inputs: [['Q', 'Flood flow', 'cfs', 1000, 50000, 500], ['An', 'Natural flow area', 'sq ft', 500, 20000, 100], ['Ab', 'Area under the bridge', 'sq ft', 300, 20000, 100]],
      outs: [['Vn', 'Natural velocity', 'fps', 1], ['Vb', 'Velocity in the opening', 'fps', 1], ['dh', 'Extra energy needed', 'ft', 2]], main: 'dh',
      verdict: function (n, r) { return r.Vn > 15 || r.Vb > 25 ? [false, 'These velocities are not believable for a flood. The flow areas are too small for this flow: check the inputs.'] : r.ratio <= 1.1 ? [true, 'The opening is about as large as the natural section. Velocity is close to natural.'] : r.ratio >= 1.8 ? [false, 'The opening nearly doubles the natural velocity or worse. Try a longer bridge.'] : null; } },
    riprap: { inputs: [['Q', 'Flow', 'cfs', 5, 300, 5], ['D', 'Pipe diameter', 'ft', 1.5, 8, 0.5], ['TW', 'Tailwater depth', 'ft', 0.5, 8, 0.1]],
      outs: [['D50', 'Stone size needed', 'in', 1], ['stone', 'Standard class stone', 'in', 0], ['len', 'Apron length', 'ft', 0], ['thick', 'Apron thickness', 'in', 0]], main: 'D50',
      verdict: function (n, r) { var lim = r.TWu !== n.TW ? ' Tailwater counted as ' + r.TWu.toFixed(1) + ' ft: the equation only takes 0.4 to 1.0 times the diameter.' : ''; return r.cls ? [true, 'HEC-14 class ' + r.cls + ' apron.' + lim] : [false, 'Larger than the biggest class in HEC-14 Table 10.1 (22 inches). An apron is the wrong tool: look at a basin or other dissipator.']; } }
  };
  Object.keys(LIVE).forEach(function (k) { EXAMPLES[k].live = LIVE[k]; EXAMPLES[k].key = k; });
  /* Sweep one input across its range and report the main output: the curve the page draws. */
  function sweep(key, n, inKey, steps) {
    var lv = LIVE[key], spec = lv.inputs.filter(function (x) { return x[0] === inKey; })[0], pts = [], i, v, m, r;
    var xs = spec[6] || null;
    steps = xs ? xs.length - 1 : (steps || 40);
    for (i = 0; i <= steps; i++) {
      v = xs ? xs[i] : spec[3] + (spec[4] - spec[3]) * i / steps;
      m = {}; Object.keys(n).forEach(function (k) { m[k] = n[k]; }); m[inKey] = v;
      r = CALC[key](m)[lv.main];
      if (isFinite(r)) pts.push([v, r]);
    }
    return pts;
  }

  /* Review comments people actually get, by deliverable, and what fixes them.
     These are collected from practice and are not quotes from TxDOT. Each group points to the
     topic that holds the sourced rule. */
  var LIBRARY = [
    { group: 'Drainage area maps and hydrology', topic: 'rational', items: [
      ['Drainage area boundaries do not match the contours or the proposed grading.', 'Redraw from the proposed surface, including crowns, superelevation and driveways. Show flow arrows and the time-of-concentration path.'],
      ['Existing and proposed drainage areas do not add up to the same total.', 'Total both. If they differ, you have diverted area: show where it went and what it does to the receiving outfall.'],
      ['Runoff coefficient (or curve number) is not supported.', 'Add a table of land use, soil group and area for each drainage area with the weighted value. State whether it reflects ultimate development.'],
      ['Time of concentration is below the minimum, or the same 10 minutes is used everywhere.', 'Compute it for each area. Use the minimum only where the computed value is lower, and say so.'],
      ['Rainfall source is not stated or is out of date.', 'State Atlas 14 and the county or zone the coefficients came from. Use the same source in the report, the model and the sheets.'],
      ['Rational method used beyond its range.', 'Switch to a hydrograph method for the larger areas and anywhere storage matters. Explain the choice in the report.'],
      ['Only one hydrologic method was used at a stream crossing.', 'Compare with a second method (regression, gage data or the effective study) and discuss which you adopted and why.'],
      ['Offsite area draining to the right-of-way is missing.', 'Extend the drainage area map to the divide. Offsite flow counts even when the project did not create it.']
    ] },
    { group: 'Inlets and pavement drainage', topic: 'inlets', items: [
      ['Ponded width exceeds the allowable.', 'Add or move inlets. Show allowable and computed spread side by side at every inlet, not just the worst.'],
      ['Bypass flow is not carried to the next inlet.', 'Add each inlet\'s bypass to the next inlet downstream and show it in the table.'],
      ['No inlet upstream of the superelevation transition, intersection or bridge end.', 'Add an inlet that captures all of the flow before the cross slope reverses or the flow crosses lanes.'],
      ['Sag inlet has no clogging allowance or flanking inlets.', 'Apply the manual\'s safety factor and add flanking inlets where ponding would be a hazard.'],
      ['Sag ponding in the check flood is not shown.', 'Report depth and width at every sag for the 1% AEP and where the water goes when the inlet is overwhelmed.'],
      ['Inlet type or length on the sheets differs from the computations.', 'Regenerate the table from the final model. Check station, offset and type for every inlet.'],
      ['Cross slope or longitudinal grade used does not match the roadway design.', 'Pull grades from the current profile and the superelevation diagram. Use half the tangent grade approaching a sag.']
    ] },
    { group: 'Storm drain pipes and hydraulic grade line', topic: 'storm-drain', items: [
      ['Starting tailwater is not justified.', 'State where it came from: the receiving stream\'s level for the same storm, or the outlet condition the manual allows. Show it on the profile.'],
      ['HGL is above the gutter (or above the allowable) at a structure.', 'Upsize downstream first, reduce losses at junctions, or lower the system. Then rerun: fixing one run moves the rest.'],
      ['Junction and manhole losses are missing.', 'Turn losses on in the software, or add them by hand, and list them in the HGL table.'],
      ['Pipe velocity is below the minimum or above the maximum.', 'Adjust slope or size. Where the limit cannot be met, say why and what you did about deposition or outlet erosion.'],
      ['Pipe size decreases downstream.', 'Do not reduce size in the direction of flow, even where the slope steepens.'],
      ['Insufficient cover or a utility conflict.', 'Show cover at the shallowest point of each run. Draw crossing utilities on the profile with clearances.'],
      ['Check flood (1% AEP) HGL is not provided.', 'Run it. Report where water leaves the system and the path it takes.']
    ] },
    { group: 'Ditches and outfalls', topic: 'ditches', items: [
      ['No lining or shear stress check.', 'Compute shear for the design flow and compare with the permissible value for the lining. Show both in the ditch table.'],
      ['Ditch capacity or freeboard is not shown.', 'Give depth of flow against available depth at the controlling sections, not only the typical one.'],
      ['Ditch has a flat spot or reverse grade.', 'Check the ditch profile station by station against the cross sections. Add a special ditch grade where needed.'],
      ['Outfall discharges outside the right-of-way with no easement.', 'Show the right-of-way and easement lines at every outfall. Request the easement early or move the outfall.'],
      ['Outlet velocity is erosive and no protection is shown.', 'Compute velocity at the outlet, pick protection sized for it, and show limits and thickness on the sheet.'],
      ['Flow is concentrated or diverted onto adjacent property.', 'Return water to where it went before, at a rate the receiving channel can take. Show existing and proposed flow at each outfall.']
    ] },
    { group: 'Culverts', topic: 'culverts', items: [
      ['Tailwater is assumed, or set to zero.', 'Use normal depth in the downstream channel or a rating from the stream model, and state which.'],
      ['Allowable headwater is not stated.', 'State the limit and what sets it: road elevation, upstream property, or the 1% AEP change.'],
      ['Existing and proposed are not compared for the 1% AEP.', 'Add a table of headwater and outlet velocity, existing against proposed, for the design and check floods.'],
      ['Overtopping flood and location are not identified.', 'Extend the performance curve until the road overtops. Report the frequency and where on the profile it happens.'],
      ['Culvert length, skew or flow line does not match the layout.', 'Take them from the culvert layout sheet after the cross sections are final, including any extension.'],
      ['Outlet velocity is high with no protection.', 'Add an apron, riprap or a dissipator sized for the velocity, and show it.'],
      ['Structure is bridge-class and has no hydraulic data sheet.', 'Check the total span. If it is bridge-class, give it the full analysis and its own data sheet.'],
      ['Results come from the roadway software\'s culvert calculator.', 'Rerun in HY-8 or a culvert program the district accepts and replace the results.']
    ] },
    { group: 'Bridges and HEC-RAS models', topic: 'hecras-1d', items: [
      ['Downstream boundary condition is not justified or is too close.', 'Move the boundary far enough downstream that a change in it does not move the answer at the bridge. Show the test.'],
      ['Cross sections are too far apart or do not reach high ground.', 'Add sections at changes in slope, width and roughness, and extend them above the highest profile.'],
      ['Manning n values are not supported.', 'Add photos and a table of n by reach and overbank. Explain any calibration.'],
      ['Ineffective flow areas at the bridge are missing or wrong.', 'Set them at the sections on each side of the bridge and check they switch off at the right elevation.'],
      ['Contraction and expansion coefficients were left at defaults through the bridge.', 'Raise them at the bridge sections and say what you used.'],
      ['Warnings and errors in the model are not addressed.', 'List the summary of errors, warnings and notes and explain or clear each kind.'],
      ['Existing and proposed models use different geometry away from the bridge.', 'Build proposed by copying existing and changing only the project. Any other difference hides the effect.'],
      ['Low chord, freeboard or velocity is not reported.', 'Give design high water, low chord, freeboard and through-bridge velocity for existing and proposed.'],
      ['Scour analysis is missing or uses the software routine.', 'Use the TxDOT scour spreadsheet or the FHWA toolbox, with the hydraulics taken from the sections you chose.']
    ] },
    { group: 'Floodplain and FEMA', topic: 'fema', items: [
      ['Effective model was not obtained or not duplicated.', 'Get it from the FPA or FEMA, rerun it, and show your results match the published profile before changing anything.'],
      ['Datum of the model differs from the survey.', 'Convert to one datum, state the conversion, and note it on the sheets.'],
      ['Rise in the base flood elevation is not addressed.', 'Show where it occurs, how large it is, and whether it stays inside the right-of-way. Redesign or escalate.'],
      ['No record of FPA notification.', 'Send the notification with the models and put a copy in the report appendix.'],
      ['Floodway encroachment without a no-rise analysis.', 'Run the no-rise study, or change the design so there is none.'],
      ['Required floodplain notes are missing from the plans.', 'Add the flood zone, panel number and date, and base flood elevations to the hydraulic data sheet.']
    ] },
    { group: 'Plan sheets', topic: 'plans', items: [
      ['Hydraulic data on the sheets does not match the report.', 'Trace ten numbers from model to report to sheet. Regenerate the tables from the final run.'],
      ['Flow arrows, drainage area labels or structure numbers are missing.', 'Label every area, inlet, manhole and pipe, with the same identifiers used in the computations.'],
      ['Culvert or storm drain profile lacks design and check flood water surfaces.', 'Plot both on the profile with their frequencies.'],
      ['Datum, benchmark or north arrow is missing.', 'Add them to every plan sheet, with the vertical datum stated.'],
      ['Quantities do not match the layout.', 'Recount pipe by size and class, inlets by type, and riprap by area after the last design change.'],
      ['Sheet is not sealed, or sealed by someone who did not supervise the work.', 'Seal each drainage sheet as the PS&E rules require.']
    ] },
    { group: 'The drainage report', topic: 'report', items: [
      ['Design criteria are not stated.', 'Open with a table: design and check frequency for each facility type, allowable ponding, headwater and velocity, with the source.'],
      ['Report describes methods but not results.', 'Add summary tables of existing against proposed at every outfall and crossing, with a sentence on each difference.'],
      ['Conclusions are not supported by the appendix.', 'Every number in the text should be findable in an appendix page. Reference the page.'],
      ['Assumptions are not listed.', 'List them where they are used: tailwater, land use, clogging, roughness.'],
      ['Model files were not submitted, or do not run.', 'Send the complete project folder. Open it on another computer first.'],
      ['Previous review comments are not addressed.', 'Attach the comment-response table and point to the page where each change was made.']
    ] },
    { group: 'OpenRoads drainage files', topic: 'ord', items: [
      ['Wrong seed file or workspace.', 'Recreate the drainage file from the TxDOT seed in the TxDOT workspace and reference the design files.'],
      ['Catchments are not linked to an inlet, or overlap.', 'Check every catchment has an outflow node and that areas total the drainage area map.'],
      ['Calculation options are not TxDOT\'s.', 'Set the minimum time of concentration and the other options to the values in the TxDOT workflow.'],
      ['Design run was left active and changed pipe sizes after review.', 'Save design results to a new physical alternative, then analyze. Submit the analysis scenario.'],
      ['Tables on the sheets are pasted, not linked.', 'Export from FlexTables and place linked tables so they update with the model.']
    ] }
  ];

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
        ['Transform method', 'SCS Unit Hydrograph: lag time in minutes, and the peak rate factor you chose. Or Clark Unit Hydrograph: time of concentration and storage coefficient, both in hours.'],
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

  if (G) G.topics.forEach(function (t) {   /* the Essence app loads deep.js for its formulas without the guide content */
    var list = Object.keys(EXAMPLES).filter(function (k) { return EXAMPLES[k].topic === t.id; }).map(function (k) { return EXAMPLES[k]; });
    if (list.length) { t.examples = list; t.example = list[0]; }
    if (CLICKS[t.id]) t.clicks = CLICKS[t.id];
    if (TEMPLATES[t.id]) t.template = TEMPLATES[t.id];
    if (t.id === 'review-comments') t.library = LIBRARY;
  });
  var api = { examples: EXAMPLES, clicks: CLICKS, templates: TEMPLATES, library: LIBRARY, calc: CALC, live: LIVE, sweep: sweep };
  root.GuideDeep = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
