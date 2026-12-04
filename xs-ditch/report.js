/* XS Ditch: lay out the Excel workbook for hydraulic analysis.
   Reach sheets keep Manning's equation as live formulas so n, Q, depth or geometry can be edited in Excel. */
(function (root) {
  'use strict';
  const XL = root.XLSX_LITE || (typeof require !== 'undefined' ? require('./xlsx.js') : null);
  const P = root.XSParse || (typeof require !== 'undefined' ? require('./parse.js') : null);
  const S = XL.S;
  const P_ = P;
  const MD = root.XSModel || (typeof require !== 'undefined' ? require('./model.js') : null);
  const r3 = v => v == null || !Number.isFinite(v) ? null : Math.round(v * 1000) / 1000;
  const r4 = v => v == null || !Number.isFinite(v) ? null : Math.round(v * 1e6) / 1e6;

  const INPUT_ROWS = { n: 6, Q: 7, fb: 8, gam: 9, i: 10, C: 11, a100: 12, flow: 13 };

  function inputsSheet(meta) {
    const rows = [];
    rows[0] = [{ v: 'Ditch hydraulics from ORD cross sections', s: S.title }];
    rows[2] = [{ v: 'Project', s: S.text }, { v: meta.project || '', s: S.input }];
    rows[3] = ['Source report', meta.file || ''];
    rows[4] = ['Exported', meta.date || ''];
    rows[INPUT_ROWS.n - 1] = ['Default Manning n', { v: meta.n, s: S.input }, 'Every reach row starts from this n; overwrite a row’s n to change just that reach.'];
    rows[INPUT_ROWS.Q - 1] = ['Design storm label', { v: meta.storm || '', s: S.input }];
    rows[INPUT_ROWS.fb - 1] = ['Required freeboard (ft)', { v: meta.fb != null ? meta.fb : 0.5, s: S.input }, 'FHWA HEC-15 §2.3.4 (0.5 ft, permanent lining). TxDOT HDM Ch. 7 does not publish a value.'];
    rows[INPUT_ROWS.gam - 1] = ['Unit weight of water γ (lb/ft³)', { v: 62.4, s: S.input }];
    rows[INPUT_ROWS.i - 1] = ['Rainfall intensity i (in/hr)', { v: meta.rat && meta.rat.i != null ? meta.rat.i : null, s: S.input }, 'Rational method Q = C\u00b7i\u00b7A (TxDOT HDM Ch. 4, Q = CIA/Z, Z = 1). Use i for the ditch\u2019s time of concentration (Tc Studio).'];
    rows[INPUT_ROWS.C - 1] = ['Default runoff coefficient C', { v: meta.rat && meta.rat.C != null ? meta.rat.C : null, s: S.input }, 'Reach rows start from this C; type over a row\u2019s C to change only that reach.'];
    rows[INPUT_ROWS.a100 - 1] = ['Default drainage area per 100 ft of ditch (ac)', { v: meta.rat && meta.rat.aPer100 != null ? meta.rat.aPer100 : null, s: S.input }, 'Reach area starts as this \u00d7 length/100; type over a row\u2019s area to change only that reach.'];
    rows[INPUT_ROWS.flow - 1] = ['Design Q from rational method (1 = yes, 0 = typed Q)', { v: meta.flow === 'rational' ? 1 : 0, s: S.input }, 'With 1, Design Q on each reach = rational Q carried down its ditch.'];
    const notes = [
      'How to use',
      '1. Left ditch / Right ditch: one row per reach between two report stations. Yellow cells are inputs.',
      '2. Left/Right ditch design sheets follow the station-by-station ditch template (FROM / TO / ditch section / design computation). Flow depth is the normal depth, solved live by Manning\u2019s equation in hidden helper columns, so no Goal Seek is needed: change n, Q, grade or shape and it updates.',
      '3. Full-depth capacity uses a trapezoid: bottom width B, foreslope Z1 and backslope Z2 (H:V) averaged over the reach ends, and the shallower ditch depth of the two ends.',
      '4. "Qfull, irregular" is the capacity of the actual cut section (the shallower end, constant n) computed by the app for comparison.',
      '5. Grade = (FL from − FL to) / length. Positive flows up-station. Manning uses |grade|. Low points (sags) are flagged: they need an outfall or culvert.',
      '6. Ditches: each side is split at its high and low points into ditches that drain one way to an outfall (a low point shared with the next ditch, or the end of the cut). Rational columns add each reach\u2019s C\u00b7A and carry the sum down the ditch in flow order, so Q grows toward the outfall. With one Q per ditch, type it in column O of the ditch\u2019s header row on the ditches sheet: each reach carries Q \u00d7 (length drained to its end)/(ditch length), so the reach at the low point carries the full Q. A median ditch (between the roadside ditches of a divided highway) gets its own sheets; its Z1 is the left slope and Z2 the right slope.',
      '7. Shear: τd = γ·y·S (HEC-15 Eq. 2.3, maximum shear at the bottom). Compare with the lining’s permissible shear in the Ditch tool.',
      'Stations sheet: what was detected at each station (offsets left negative). Section points sheet: the raw report points.',
      'Engineering aid: check detected geometry against the plans and use your own judgment.'
    ];
    notes.forEach((t, i) => { rows[15 + i] = [{ v: t, s: i ? S.wrap : S.title }]; });
    rows.forEach(r => { if (r && r.length) { } });
    return { name: 'Inputs', rows, cols: [34, 22, 90] };
  }

  const REACH_HEAD = ['Sta from', 'Sta to', 'Sta from (ft)', 'Sta to (ft)', 'Length (ft)', 'FL from (ft)', 'FL to (ft)', 'Grade', 'Flow direction',
    'Bottom width B (ft)', 'Foreslope Z1 (H:V)', 'Backslope Z2 (H:V)', 'Ditch depth Dd (ft)', 'Manning n', 'Design Q (cfs)',
    'Full area A (ft²)', 'Full wetted P (ft)', 'Full R (ft)', 'Qfull, trapezoid (cfs)', 'Vfull (ft/s)', 'Qfull, irregular (cfs)',
    'Flow depth y (ft)', 'A(y) (ft²)', 'P(y) (ft)', 'Q(y) (cfs)', 'Q(y) − Q (Goal Seek to 0)', 'V(y) (ft/s)', 'Shear τd (lb/ft²)', 'Freeboard (ft)', 'Capacity', 'Freeboard check', 'Notes',
    'Ditch', 'Ditch outfall', 'C', 'Area A (ac)', 'C\u00b7A', '\u03a3C\u00b7A to here', '\u03a3A to here (ac)', 'Q rational (cfs)'];
  function reachSheet(name, reaches, meta) {
    const rows = [];
    rows[0] = [{ v: name + ' — reaches between report stations', s: S.title }];
    rows[1] = [{ v: 'Yellow = input. Blue = result. Formulas recalculate when you edit any input.', s: S.text }];
    rows[2] = REACH_HEAD.map(h => ({ v: h, s: S.head }));
    rows[2].height = 45;
    const I = '\'Inputs\'!$B$';
    // rows grouped by run (header row, then reaches by station); rational sums follow flow order
    const runs = reaches.runs && reaches.runs.length ? reaches.runs : [];
    const rowOf = new Map(), runHead = new Map();
    let next = 4;
    const layout = [];
    for (const run of runs) {
      runHead.set(run, next);
      layout.push({ head: run, row: next++ });
      for (const r of run.reaches) { rowOf.set(r, next); layout.push({ r, run, row: next++ }); }
    }
    for (const L of layout) {
      if (L.head) {
        const run = L.head;
        const runTxt = { v: (run.name || ({ L: 'Left', M: 'Median', R: 'Right' }[meta.side] || 'Left') + ' ditch ' + run.id) + ': ' + P.formatStation(run.from) + ' to ' + P.formatStation(run.to) + ', flows ' + (run.dir > 0 ? 'up-station' : 'down-station') +
          ' to ' + run.outfallType + ' at ' + P.formatStation(run.outfall) + (run.joins ? ' (meets ' + (((runs.find(o => o.id === run.joins) || {}).name) || 'ditch ' + run.joins) + ')' : ''), s: S.title };
        rows[L.row - 1] = [runTxt];
        if (meta.flow === 'run') {
          // the ditch's Q is typed in column O of its header row; reaches take their share in flow order
          rows[L.row - 1] = [runTxt, '', '', '', { f: 'SUM(' + run.reaches.map(r => 'E' + rowOf.get(r)).join(',') + ')', s: S.n2 }];
          for (let k = 5; k < 13; k++) rows[L.row - 1].push('');
          rows[L.row - 1][13] = { v: 'Ditch Q (cfs) \u2192', s: S.text };
          rows[L.row - 1][14] = { v: run.Qtotal != null ? run.Qtotal : null, s: S.input };
        }
        continue;
      }
      const r = L.r, run = L.run, n = L.row;
      r._xlRow = n;
      const up = run.ordered[r.runPos - 1]; // reach just upstream in this run
      const rationalCells = [
        run.name || 'Ditch ' + run.id, P.formatStation(run.outfall),
        r.Cin != null ? { v: r.Cin, s: S.input } : { f: 'IF(' + I + INPUT_ROWS.C + '="","",' + I + INPUT_ROWS.C + ')', s: S.input },
        r.Ain != null ? { v: r.Ain, s: S.input } : { f: 'IF(' + I + INPUT_ROWS.a100 + '="","",' + I + INPUT_ROWS.a100 + '*E' + n + '/100)', s: S.input },
        { f: 'IF(OR(AI' + n + '="",AJ' + n + '=""),0,AI' + n + '*AJ' + n + ')', s: S.n3 },
        { f: up ? 'AK' + n + '+AL' + rowOf.get(up) : 'AK' + n, s: S.n3 },
        { f: up ? 'N(AJ' + n + ')+AM' + rowOf.get(up) : 'N(AJ' + n + ')', s: S.n2 },
        { f: 'IF(OR(' + I + INPUT_ROWS.i + '="",AL' + n + '<=0),"",' + I + INPUT_ROWS.i + '*AL' + n + ')', s: S.out }
      ];
      const c = (col) => col + n;
      rows[n - 1] = [
        P.formatStation(r.staFrom), P.formatStation(r.staTo), { v: r3(r.staFrom), s: S.n2 }, { v: r3(r.staTo), s: S.n2 },
        { f: 'D' + n + '-C' + n, s: S.n2 },
        { v: r3(r.flFrom), s: S.input }, { v: r3(r.flTo), s: S.input },
        { f: 'IF(E' + n + '>0,(F' + n + '-G' + n + ')/E' + n + ',"")', s: S.pct },
        { f: 'IF(H' + n + '="","",IF(H' + n + '>0,"up-station",IF(H' + n + '<0,"down-station","flat")))', s: S.text, v: '' },
        { v: r3(r.B), s: S.input }, { v: r3(r.Z1), s: S.input }, { v: r3(r.Z2), s: S.input }, { v: r3(r.Dd), s: S.input },
        r.nOverride != null ? { v: r.nOverride, s: S.input } : { f: I + INPUT_ROWS.n, s: S.input },
        meta.flow === 'run' ? { f: 'IF(N($O$' + runHead.get(run) + ')<=0,"",$O$' + runHead.get(run) + '*(' + run.ordered.slice(0, r.runPos + 1).map(x => 'E' + rowOf.get(x)).join('+') + ')/$E$' + runHead.get(run) + ')', s: S.input } :
        meta.flow === 'rational' ? { f: 'IF(AND(' + I + INPUT_ROWS.flow + '=1,AN' + n + '<>""),AN' + n + ',"")', s: S.input } : { v: r.Q != null ? r.Q : null, s: S.input },
        { f: 'J' + n + '*M' + n + '+0.5*(K' + n + '+L' + n + ')*M' + n + '^2', s: S.n2 },
        { f: 'J' + n + '+M' + n + '*(SQRT(1+K' + n + '^2)+SQRT(1+L' + n + '^2))', s: S.n2 },
        { f: 'IF(Q' + n + '>0,P' + n + '/Q' + n + ',"")', s: S.n3 },
        { f: 'IF(OR(R' + n + '="",H' + n + '=""),"",1.49/N' + n + '*P' + n + '*R' + n + '^(2/3)*SQRT(ABS(H' + n + ')))', s: S.out },
        { f: 'IF(S' + n + '="","",S' + n + '/P' + n + ')', s: S.n2 },
        { v: r.irr ? Math.round(r.irr.Q * 10) / 10 : null, s: S.n1 },
        meta.designSheet ? { f: 'IF(\'' + meta.designSheet + '\'!O' + (reaches.indexOf(r) + 5) + '="","",\'' + meta.designSheet + '\'!O' + (reaches.indexOf(r) + 5) + ')', s: S.out } : { v: r.y != null ? r3(r.y) : null, s: S.input },
        { f: 'IF(V' + n + '="","",J' + n + '*V' + n + '+0.5*(K' + n + '+L' + n + ')*V' + n + '^2)', s: S.n2 },
        { f: 'IF(V' + n + '="","",J' + n + '+V' + n + '*(SQRT(1+K' + n + '^2)+SQRT(1+L' + n + '^2)))', s: S.n2 },
        { f: 'IF(OR(V' + n + '="",H' + n + '=""),"",1.49/N' + n + '*W' + n + '*(W' + n + '/X' + n + ')^(2/3)*SQRT(ABS(H' + n + ')))', s: S.n2 },
        { f: 'IF(OR(Y' + n + '="",O' + n + '=""),"",Y' + n + '-O' + n + ')', s: S.n3 },
        { f: 'IF(OR(O' + n + '="",W' + n + '=""),"",O' + n + '/W' + n + ')', s: S.out },
        { f: 'IF(OR(V' + n + '="",H' + n + '=""),"",' + I + INPUT_ROWS.gam + '*V' + n + '*ABS(H' + n + '))', s: S.out },
        { f: 'IF(V' + n + '="","",M' + n + '-V' + n + ')', s: S.out },
        { f: 'IF(OR(O' + n + '="",S' + n + '=""),"",IF(S' + n + '>=O' + n + ',"OK","OVER"))', s: S.text, v: '' },
        { f: 'IF(AC' + n + '="","",IF(AC' + n + '>=' + I + INPUT_ROWS.fb + ',"OK","LOW"))', s: S.text, v: '' },
        r.note ? { v: r.note, s: S.flag } : ''
      ].concat(rationalCells);
      void c;
    }
    if (!reaches.length) rows[3] = ['No reaches: fewer than two consecutive stations with a ditch on this side.'];
    return { name, rows, cols: [10, 10, 10, 10, 9, 10, 10, 9, 13, 10, 10, 10, 10, 9, 10, 10, 10, 9, 12, 9, 12, 10, 9, 9, 9, 12, 9, 10, 10, 9, 10, 40, 8, 10, 8, 9, 9, 10, 9, 11], freeze: { row: 3, col: 2 } };
  }

  /* Normal depth without Goal Seek: 20 helper cells iterate y <- y * (Q / Q(y))^0.5 on the trapezoid
     (converges for V and wide ditches alike), so the depth stays live when Q, n, grade or shape change. */
  const ND_ITER = 20, ND_COL = 30; // helpers start at column AE (index 30), hidden
  function normalDepthCells(n, ref) {
    const A = y => '(' + ref.B + n + '*' + y + '+(' + ref.Z1 + n + '+' + ref.Z2 + n + ')/2*' + y + '^2)';
    const P = y => '(' + ref.B + n + '+' + y + '*(SQRT(1+' + ref.Z1 + n + '^2)+SQRT(1+' + ref.Z2 + n + '^2)))';
    const cells = [{ f: 'IF(OR(' + ref.Q + n + '="",N(' + ref.Q + n + ')<=0,N(' + ref.S + n + ')<=0,N(' + ref.n + n + ')<=0),"",MAX(0.05,' + ref.D + n + '/2))', s: S.n3 }];
    for (let k = 1; k <= ND_ITER; k++) {
      const y = XL.colName(ND_COL + k - 1) + n;
      cells.push({ f: 'IF(' + y + '="","",' + y + '*(' + ref.Q + n + '/(1.49/' + ref.n + n + '*' + A(y) + '*(' + A(y) + '/' + P(y) + ')^(2/3)*SQRT(' + ref.S + n + ')))^0.5)', s: S.n3 });
    }
    return cells;
  }
  const ND_LAST = () => XL.colName(ND_COL + ND_ITER);

  /* Ditch design sheet in the layout of Luis's template: FROM / TO / ditch section / design computation. */
  function designSheet(name, reaches, detailName, meta, side) {
    const storm = meta.storm || 'DESIGN';
    const rows = [];
    rows[0] = [{ v: name.toUpperCase() + (meta.file ? ' — ' + meta.file : ''), s: S.title }];
    const g = [];
    g[0] = { v: 'FROM', s: S.head }; g[3] = { v: 'TO', s: S.head }; g[6] = { v: '', s: S.head }; g[7] = { v: 'DITCH SECTION', s: S.head };
    for (const k of [1, 2, 4, 5, 8, 9]) g[k] = { v: '', s: S.head };
    g[10] = { v: '', s: S.head }; g[11] = { v: '', s: S.head }; g[12] = { v: '', s: S.head }; g[13] = { v: '', s: S.head };
    g[14] = { v: storm + ' DESIGN COMPUTATION', s: S.head }; for (let k = 15; k <= 19; k++) g[k] = { v: '', s: S.head };
    for (let k = 20; k <= 25; k++) g[k] = { v: '', s: S.head };
    rows[1] = g;
    rows[2] = ['STATION', 'OFFSET', 'F.L. ELEV', 'STATION', 'OFFSET', 'F.L. ELEV', 'LENGTH', 'LEFT S.S.', 'BOTTOM WIDTH', 'RIGHT S.S.', 'GRADE OF DITCH SECTION', 'DITCH DEPTH', 'DITCH TOP WIDTH', "MANNING'S N-VALUE",
      'FLOW DEPTH (NORMAL)', 'CROSS SECTIONAL AREA', 'WETTED PERIMETER', 'HYDRAULIC RADIUS', 'VELOCITY', 'VELOCITY HEAD', 'DESIGN FLOW (' + storm + ')', 'FULL FLOW CAPACITY', 'COMMENTS', 'CAPACITY', 'FREEBOARD', 'RUN / FLOWS TO'].map(h => ({ v: h, s: S.head }));
    rows[2].height = 45;
    rows[3] = ['(FT)', '(FT)', '(FT)', '(FT)', '(FT)', '(FT)', '(FT)', '(X:1)', '(FT)', '(X:1)', '(FT/FT)', '(FT)', '(FT)', '', '(FT)', '(SF)', '(FT)', '(FT)', '(FT/S)', '(FT)', '(CFS)', '(CFS)', '', '', '(FT)', ''].map(h => ({ v: h, s: S.head }));
    const offTxt = o => o == null ? '' : Math.abs(o).toFixed(2) + "' " + (o < 0 ? 'Lt' : 'Rt');
    const ref = { B: 'I', Z1: 'H', Z2: 'J', Q: 'U', S: 'K', n: 'N', D: 'L' };
    reaches.forEach(function (r, i) {
      const n = i + 5;
      // left / right side slopes as seen looking up-station: the smaller offset is on the left
      const leftSS = side === 'L' ? r.Z2 : r.Z1, rightSS = side === 'L' ? r.Z1 : r.Z2;
      const dRow = r._xlRow, D = '\'' + detailName + '\'!';
      const A = '(I' + n + '*L' + n + '+(H' + n + '+J' + n + ')/2*L' + n + '^2)', P = '(I' + n + '+L' + n + '*(SQRT(1+H' + n + '^2)+SQRT(1+J' + n + '^2)))';
      const row = [
        P_.formatStation(r.staFrom), offTxt(r.offFrom), { v: r3(r.flFrom), s: S.input },
        P_.formatStation(r.staTo), offTxt(r.offTo), { v: r3(r.flTo), s: S.input },
        { v: r3(r.length), s: S.n2 },
        { v: r3(leftSS), s: S.input }, { v: r3(r.B), s: S.input }, { v: r3(rightSS), s: S.input },
        { f: 'IF(G' + n + '>0,ABS(C' + n + '-F' + n + ')/G' + n + ',"")', s: S.pct },
        { v: r3(r.Dd), s: S.input },
        { f: 'I' + n + '+(H' + n + '+J' + n + ')*L' + n, s: S.n2 },
        dRow ? { f: D + 'N' + dRow, s: S.n3 } : { v: r.n, s: S.input },
        { f: 'IF(' + ND_LAST() + n + '="","",' + ND_LAST() + n + ')', s: S.out },
        { f: 'IF(O' + n + '="","",I' + n + '*O' + n + '+(H' + n + '+J' + n + ')/2*O' + n + '^2)', s: S.n2 },
        { f: 'IF(O' + n + '="","",I' + n + '+O' + n + '*(SQRT(1+H' + n + '^2)+SQRT(1+J' + n + '^2)))', s: S.n2 },
        { f: 'IF(O' + n + '="","",P' + n + '/Q' + n + ')', s: S.n2 },
        { f: 'IF(O' + n + '="","",U' + n + '/P' + n + ')', s: S.n2 },
        { f: 'IF(O' + n + '="","",S' + n + '^2/(2*32.2))', s: S.n3 },
        dRow ? { f: 'IF(' + D + 'O' + dRow + '="","",' + D + 'O' + dRow + ')', s: S.input } : { v: r.Q, s: S.input },
        { f: 'IF(K' + n + '="","",1.49/N' + n + '*' + A + '*(' + A + '/' + P + ')^(2/3)*SQRT(K' + n + '))', s: S.out },
        r.lining && MD && MD.LININGS[r.lining] && !/^grass|^concrete$/.test(r.lining) ? MD.LININGS[r.lining].short : { f: 'IF(N' + n + '<0.02,"CONC","GRASS")', s: S.text, v: '' },
        { f: 'IF(OR(U' + n + '="",V' + n + '=""),"",IF(V' + n + '>=U' + n + ',"OK","OVER"))', s: S.text, v: '' },
        { f: 'IF(O' + n + '="","",L' + n + '-O' + n + ')', s: S.n2 },
        'Ditch ' + (r.run || '') + (r.runDir ? (r.runDir > 0 ? ' → up-station' : ' → down-station') : '') + (r.note ? '; ' + r.note : '')
      ];
      while (row.length < ND_COL) row.push(null);
      rows[n - 1] = row.concat(normalDepthCells(n, ref));
    });
    if (!reaches.length) rows[4] = ['No reaches on this side.'];
    const cols = [10, 10, 9, 10, 10, 9, 9, 8, 9, 8, 10, 8, 9, 9, 10, 10, 10, 10, 9, 9, 10, 10, 10, 9, 10, 42];
    while (cols.length < ND_COL) cols.push(null);
    for (let k = 0; k <= ND_ITER; k++) cols.push(0);
    return { name, rows, cols, freeze: { row: 4, col: 1 }, merges: ['A2:C2', 'D2:F2', 'H2:J2', 'O2:T2'] };
  }

  function stationsSheet(results) {
    const head = ['Station', 'Station (ft)', 'Side', 'Found by', 'Foreslope top offset', 'Foreslope top elev', 'Foreslope top point', 'Foreslope Z1 (H:V)',
      'Bottom inside offset', 'Bottom outside offset', 'Bottom width B', 'Flowline offset', 'Flowline elev', 'Backslope Z2 (H:V)',
      'Backslope top offset', 'Backslope top elev', 'Backslope top point', 'Depth at foreslope', 'Depth at backslope', 'Ditch depth Dd', 'Top width', 'Controlling side', 'Warnings / reason'];
    const rows = [[{ v: 'Ditch geometry detected at each station (ft; offsets left negative)', s: S.title }], [], head.map(h => ({ v: h, s: S.head }))];
    rows[2].height = 45;
    for (const res of results) {
      for (const side of ['L', 'M', 'R']) {
        const d = res[side];
        const sd = { L: 'Left', M: 'Median', R: 'Right' }[side];
        if (side === 'M' && (!d || d.none)) continue;
        if (!d || d.none) { rows.push([res.label || P.formatStation(res.station), { v: r3(res.station), s: S.n2 }, sd, 'no ditch'].concat(new Array(18).fill(''), [{ v: d ? d.reason : '', s: S.flag }])); continue; }
        rows.push([res.label || P.formatStation(res.station), { v: r3(res.station), s: S.n2 }, sd, d.how,
          { v: r3(d.foreTop.off), s: S.n2 }, { v: r3(d.foreTop.z), s: S.n3 }, d.foreTop.name, { v: r3(d.Zfore), s: S.n2 },
          { v: r3(d.bottomL.off), s: S.n2 }, { v: r3(d.bottomR.off), s: S.n2 }, { v: r3(d.B), s: S.n2 }, { v: r3(d.flOff), s: S.n2 }, { v: r3(d.fl), s: S.n3 }, { v: r3(d.Zback), s: S.n2 },
          { v: r3(d.backTop.off), s: S.n2 }, { v: r3(d.backTop.z), s: S.n3 }, d.backTop.name,
          { v: r3(d.dFore), s: S.n2 }, { v: r3(d.dBack), s: S.n2 }, { v: r3(d.Dd), s: S.out }, { v: r3(d.topWidth), s: S.n2 }, d.controls,
          d.warn.length ? { v: d.warn.join('; '), s: S.flag } : '']);
      }
    }
    return { name: 'Stations', rows, cols: [11, 10, 6, 22, 10, 10, 14, 10, 10, 10, 9, 10, 10, 10, 10, 10, 14, 10, 10, 10, 9, 11, 40], freeze: { row: 3, col: 3 } };
  }

  function pointsSheet(sections) {
    const rows = [[{ v: 'Section points as read from the report', s: S.title }], [], ['Station', 'Station (ft)', 'Offset (ft)', 'Elevation (ft)', 'Point / feature'].map(h => ({ v: h, s: S.head }))];
    for (const s of sections) for (const p of s.points) rows.push([s.label, { v: r3(s.station), s: S.n2 }, { v: r3(p.off), s: S.n2 }, { v: r4(p.z), s: S.n3 }, p.name || '']);
    return { name: 'Section points', rows, cols: [12, 11, 11, 13, 24], freeze: { row: 3 } };
  }

  /* Review sheet: the issues found, worst first, with suggested fixes, then every value changed by hand. */
  function reviewSheet(issues, doc) {
    const SEVN = { bad: 'Problem', warn: 'Check', info: 'Note' }, SIDE = { L: 'Left', M: 'Median', R: 'Right' };
    const rows = [[{ v: 'Review: what needs an engineer\u2019s eye (worst first)', s: S.title }], [{ v: 'From the app\u2019s checks at export time: capacity, freeboard, shear against the lining, supercritical flow, flat grades, low points, and detection consistency between stations.', s: S.text }],
      ['Severity', 'Line', 'Ditch', 'From', 'To', 'Issue', 'Detail', 'Suggested fix'].map(h => ({ v: h, s: S.head }))];
    for (const it of issues || []) rows.push([{ v: SEVN[it.sev], s: it.sev === 'bad' ? S.flag : S.text }, SIDE[it.side] || '', it.ditch != null ? 'Ditch ' + it.ditch : '', P.formatStation(it.station), it.staTo != null ? P.formatStation(it.staTo) : '', it.title, { v: it.detail, s: S.wrap }, { v: (it.fixes || []).filter(x => x.kind !== 'pick').map(x => x.text).join('; '), s: S.wrap }]);
    if (!(issues || []).length) rows.push(['', '', '', '', '', 'Nothing flagged.']);
    rows.push([]);
    rows.push([{ v: 'Changed by hand in the app', s: S.title }]);
    rows.push(['Where', 'Line', 'Change'].map(h => ({ v: h, s: S.head })));
    const d = doc || {}, n0 = rows.length;
    const NM = { fl: 'flowline elev', B: 'bottom width', Zfore: 'Z1', Zback: 'Z2', Dd: 'ditch depth' };
    Object.keys(d.edits || {}).forEach(k => {
      const e = d.edits[k];
      const what = e.exclude ? 'station left out' : [e.pick ? 'ditch edges picked at offsets ' + e.pick.map(v => (+v).toFixed(2)).join(' / ') : ''].concat(Object.keys(NM).filter(x => Number.isFinite(e[x])).map(x => NM[x] + ' = ' + e[x])).filter(Boolean).join('; ');
      rows.push([P.formatStation(parseFloat(k.slice(2))), SIDE[k[0]], what]);
    });
    Object.keys(d.ditchProps || {}).forEach(k => { const e = d.ditchProps[k], pt = k.split(':'); rows.push([P.formatStation(+pt[1]) + ' to ' + P.formatStation(+pt[2]), SIDE[pt[0]] + ' ditch', [e.name ? 'named "' + e.name + '"' : '', e.lining && MD ? 'lining ' + MD.LININGS[e.lining].name : '', e.n != null ? 'n = ' + e.n : ''].filter(Boolean).join('; ')]); });
    Object.keys(d.reachIn || {}).forEach(k => { const e = d.reachIn[k], pt = k.split(':'); rows.push([P.formatStation(+pt[1]), SIDE[pt[0]] + ' reach', [e.C != null ? 'C = ' + e.C : '', e.A != null ? 'area = ' + e.A + ' ac' : ''].filter(Boolean).join('; ')]); });
    if (rows.length === n0) rows.push(['Nothing: all geometry is as read from the report.']);
    return { name: 'Review', rows, cols: [10, 8, 9, 11, 11, 44, 70, 54], freeze: { row: 3 } };
  }

  /** model: {sections, results, reachesL, reachesR, reachesM, issues, edits, meta:{file, project, n, storm, date, fb}} -> Uint8Array (.xlsx) */
  function build(model) {
    const m = Object.assign({ n: 0.035 }, model.meta || {});
    const tag = m.flow === 'run' ? 'Q per ditch' : 'rational';
    const lines = [['L', 'Left', model.reachesL || []], ['M', 'Median', model.reachesM || []], ['R', 'Right', model.reachesR || []]]
      .filter(x => x[0] !== 'M' || x[2].length); // median sheets only when there is a median ditch
    const det = lines.map(x => reachSheet(x[1] + ' ditches (' + tag + ')', x[2], Object.assign({}, m, { designSheet: x[1] + ' ditch design', side: x[0] })));
    const design = lines.map(x => designSheet(x[1] + ' ditch design', x[2], x[1] + ' ditches (' + tag + ')', m, x[0]));
    const extra = model.issues || model.edits ? [reviewSheet(model.issues, model.edits)] : [];
    return XL.workbook([inputsSheet(m)].concat(design, det, [stationsSheet(model.results || []), pointsSheet(model.sections || [])], extra));
  }

  const API = { build, reviewSheet, REACH_HEAD, INPUT_ROWS, ND_ITER };
  if (typeof module !== 'undefined') module.exports = API; else root.XSReport = API;
})(typeof window !== 'undefined' ? window : globalThis);
