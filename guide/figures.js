/* Drainage Design Guide: the chalkboard drawings.
   One drawing per topic, drawn as SVG on a slate board in both themes and laid down
   stroke by stroke (guide/style.css animates classes d, f, rise and flow in the order
   given by data-t). Drawings are illustrations: no value in them is computed from
   anything, and none of them carries a design number that is not in content.js.

   Colors, as in the rest of the suite:
     b blue   = water        y yellow = the thing to look at
     g green  = passes       r red    = fails or danger
     e earth  = ground       k chalk  = structure     m muted = notes */
(function (root) {
  'use strict';
  var W = 900;

  /* ---------- small drawing kit ---------- */
  function L(d, c, t) { return '<path class="d ' + c + '" pathLength="1" d="' + d + '" data-t="' + t + '"/>'; }
  function Dash(d, c, t) { return '<path class="f dash ' + c + '" d="' + d + '" data-t="' + t + '"/>'; }
  function Fill(d, c, t) { return '<path class="f fill ' + c + '" d="' + d + '" data-t="' + t + '"/>'; }
  function Rise(d, c, t) { return '<path class="rise fill ' + c + '" d="' + d + '" data-t="' + t + '"/>'; }
  function Flow(d, c, t) { return '<path class="flow ' + c + '" d="' + d + '" data-t="' + t + '"/>'; }
  function Dot(x, y, r, c, t) { return '<circle class="f fill solid ' + c + '" cx="' + x + '" cy="' + y + '" r="' + r + '" data-t="' + t + '"/>'; }
  function Ring(x, y, r, c, t) { return '<circle class="d ' + c + '" pathLength="1" cx="' + x + '" cy="' + y + '" r="' + r + '" data-t="' + t + '"/>'; }
  function T(x, y, s, c, t, a) { return '<text class="f ' + c + '" x="' + x + '" y="' + y + '" text-anchor="' + (a || 'middle') + '" data-t="' + t + '">' + s + '</text>'; }
  function Arrow(x1, y1, x2, y2, c, t) {
    var a = Math.atan2(y2 - y1, x2 - x1), h = 9;
    var p = function (da) { return (x2 - h * Math.cos(a + da)).toFixed(1) + ',' + (y2 - h * Math.sin(a + da)).toFixed(1); };
    return L('M' + x1 + ',' + y1 + ' L' + x2 + ',' + y2 + ' M' + p(0.45) + ' L' + x2 + ',' + y2 + ' L' + p(-0.45), c, t);
  }
  /* a dimension line with a tick at each end */
  function Dim(x1, y1, x2, y2, c, t) {
    var v = x1 === x2;
    return L('M' + x1 + ',' + y1 + ' L' + x2 + ',' + y2 + (v ? ' M' + (x1 - 6) + ',' + y1 + ' h12 M' + (x2 - 6) + ',' + y2 + ' h12' : ' M' + x1 + ',' + (y1 - 6) + ' v12 M' + x2 + ',' + (y2 - 6) + ' v12'), c, t);
  }
  function axes(x0, y0, x1, y1, xl, yl) {
    return L('M' + x0 + ',' + y1 + ' V' + y0 + ' H' + x1, 'k', 0) + T(x1, y0 + 26, xl, 'm sm', 1, 'end') + T(x0 + 8, y1 + 4, yl, 'm sm', 1, 'start');
  }

  /* the culvert-under-a-road section is used twice */
  function crossing() {
    return L('M40,260 H330 M570,260 H860', 'e', 0) + L('M330,260 L400,150 H500 L570,260', 'e', 1) + L('M338,222 H562 V258 H338 Z', 'k', 2);
  }

  var FIG = {};

  FIG.overview = { h: 250, cap: 'Every drainage job asks the same five questions, in this order.', draw: function () {
    var q = [['Q', 'How much water?', 'b'], ['⌀', 'How big must it be?', 'k'], ['1%', 'What if the storm is bigger?', 'y'], ['Δ', 'Who is affected?', 'r'], ['✓', 'Write it down', 'g']], s = '';
    q.forEach(function (n, i) {
      var x = 100 + i * 175;
      s += Ring(x, 100, 42, n[2], i * 2) + T(x, 112, n[0], n[2] + ' big', i * 2 + 1) + T(x, 180, n[1], 'k sm', i * 2 + 1);
      if (i < 4) s += Arrow(x + 50, 100, x + 125, 100, 'm', i * 2 + 1);
    });
    return s;
  } };

  FIG.criteria = { h: 310, cap: 'The design storm must pass with the road open. The 1% check flood is allowed to go over: you show where it goes.', draw: function () {
    return crossing() +
      Rise('M40,260 V200 H368 L330,260 Z', 'b', 3) + Rise('M570,260 L554,235 H860 V260 Z', 'b', 3) +
      T(170, 232, 'design storm', 'b', 4) + T(170, 252, 'road stays open', 'b sm', 4) +
      Rise('M40,200 V140 H860 V235 H554 L500,150 H400 L368,200 Z', 'y', 6) +
      T(190, 128, '1% AEP check flood', 'y', 7) + T(450, 196, 'roadway', 'm sm', 2) +
      Arrow(420, 120, 480, 120, 'y', 8) + T(660, 128, 'where does it go, and who does it reach?', 'y sm', 8);
  } };

  FIG['hydro-method'] = { h: 300, cap: 'Drainage area and storage decide the method. The scale is logarithmic.', draw: function () {
    var x = function (ac) { return 80 + Math.log(ac) / Math.LN10 * 155; }, s = L('M80,250 H840', 'k', 0), ticks = [[1, '1 ac'], [10, '10 ac'], [200, '200 ac'], [640, '1 sq mi'], [6400, '10 sq mi'], [64000, '100 sq mi']];
    ticks.forEach(function (k) { s += L('M' + x(k[0]).toFixed(0) + ',244 v12', 'k', 0) + T(x(k[0]).toFixed(0), 276, k[1], 'm sm', 1); });
    s += L('M80,90 H' + x(200).toFixed(0), 'b thick', 2) + T(84, 76, 'Rational: up to about 200 acres, no storage', 'b sm', 3, 'start');
    s += L('M80,145 H840', 'g thick', 4) + T(84, 131, 'Hydrograph: any size, and whenever ponds or storage matter', 'g sm', 5, 'start');
    s += Dash('M' + x(640).toFixed(0) + ',200 H' + x(6400).toFixed(0), 'y thick', 6) + L('M' + x(6400).toFixed(0) + ',200 H840', 'y thick', 6);
    s += T(836, 186, 'Regression: natural basins, reliable above about 10 sq mi', 'y sm', 7, 'end');
    s += L('M' + (x(640) - 8).toFixed(0) + ',192 l16,16 m0,-16 l-16,16', 'r', 8) + T(x(640).toFixed(0), 228, 'not below 1 sq mi', 'r sm', 8);
    return s;
  } };

  FIG.rainfall = { h: 320, cap: 'Shorter storms rain harder. Rarer storms sit higher on the chart. Shapes are illustrative.', draw: function () {
    var s = axes(90, 280, 840, 40, 'duration, t꜀ (minutes)', 'intensity (in/hr)');
    var px = function (t) { return 90 + t * 6.1; }, py = function (i) { return 280 - i * 17; };
    [[50, 'b', '10% AEP'], [72, 'g', '2% AEP'], [90, 'y', '1% AEP']].forEach(function (c, k) {
      var d = '';
      for (var t = 6; t <= 120; t += 2) d += (d ? ' L' : 'M') + px(t).toFixed(1) + ',' + py(c[0] / Math.pow(t + 9, 0.78)).toFixed(1);
      s += L(d, c[1], 2 + k * 2) + L('M500,' + (214 - k * 22) + ' h34', c[1], 3 + k * 2) + T(544, 219 - k * 22, c[2], c[1] + ' sm', 3 + k * 2, 'start');
    });
    s += Dash('M' + px(10) + ',280 V60', 'r', 8) + T(px(10) + 8, 268, '10-minute minimum', 'r sm', 8, 'start');
    s += T(560, 110, '<tspan class="y">I</tspan> = <tspan class="b">b</tspan> / (<tspan class="g">t꜀</tspan> + <tspan class="b">d</tspan>)<tspan class="b" dy="-10" font-size="18">e</tspan>', 'k big', 9);
    s += T(560, 140, 'e, b, d by county, from NOAA Atlas 14', 'm sm', 9);
    return s;
  } };

  FIG.rational = { h: 320, cap: 'Follow the water from the farthest point to the outlet. The travel time sets the rain intensity.', draw: function () {
    return L('M100,70 C200,25 400,35 480,90 C560,140 570,220 520,270 C420,300 230,290 150,235 C70,185 60,110 100,70 Z', 'e', 0) +
      T(380, 110, 'A', 'e big', 1) + Dot(130, 85, 5, 'k', 2) + T(140, 70, 'farthest point', 'm sm', 2, 'start') +
      L('M130,85 L175,108', 'g thick', 3) + T(186, 98, 'sheet flow', 'g sm', 3, 'start') +
      L('M175,108 L300,170', 'y thick', 4) + T(250, 132, 'shallow flow', 'y sm', 4, 'start') +
      L('M300,170 C360,180 400,230 515,265', 'b thick', 5) + Flow('M300,170 C360,180 400,230 515,265', 'k', 6) + T(398, 196, 'channel', 'b sm', 5, 'start') +
      Dot(515, 265, 6, 'y', 6) + T(528, 290, 'design point', 'm sm', 6, 'start') +
      T(730, 120, '<tspan class="y">Q</tspan> = <tspan class="e">C</tspan> · <tspan class="b">i</tspan> · <tspan class="e">A</tspan>', 'k huge', 7) +
      T(730, 165, 't꜀ = <tspan class="g">sheet</tspan> + <tspan class="y">shallow</tspan> + <tspan class="b">channel</tspan>', 'k sm', 8) +
      T(730, 192, 'shorter t꜀ → harder rain → more Q', 'm sm', 9);
  } };

  FIG.hydrograph = { h: 320, cap: 'A hydrograph shows flow over time. Development usually makes the peak higher and earlier.', draw: function () {
    var s = axes(90, 290, 840, 40, 'time', 'flow'), i, h = [10, 22, 40, 64, 34, 20, 12, 6];
    for (i = 0; i < h.length; i++) s += Rise('M' + (110 + i * 18) + ',' + (50 + h[i]) + ' v-' + h[i] + ' h14 v' + h[i] + ' Z', 'b', 1);
    s += T(266, 68, 'rain', 'b sm', 1, 'start');
    s += L('M90,285 C260,285 330,150 430,150 C540,150 600,285 840,285', 'b', 3) + Dot(430, 150, 5, 'b', 4) + T(520, 160, 'existing', 'b', 4, 'start');
    s += L('M90,285 C220,285 280,95 360,95 C460,95 520,285 840,285', 'y', 5) + Dot(360, 95, 5, 'y', 6) + T(376, 84, 'proposed: higher and sooner', 'y', 6, 'start');
    s += Dim(660, 95, 660, 150, 'r', 7) + T(674, 128, 'the increase to deal with', 'r sm', 7, 'start');
    return s;
  } };

  FIG.regression = { h: 310, cap: 'Regression equations are a line through many gaged watersheds. Small or developed basins sit far from it.', draw: function () {
    var s = axes(90, 280, 840, 40, 'drainage area (log scale)', 'peak flow (log scale)');
    var pts = [[150, 262, 0], [190, 215, 1], [235, 246, 0], [270, 196, 1], [330, 206, 0], [372, 178, 0], [420, 188, 0], [468, 150, 0], [520, 158, 0], [566, 132, 0], [610, 142, 0], [662, 112, 0], [712, 118, 0], [760, 92, 0], [806, 96, 0], [212, 176, 1]];
    pts.forEach(function (p, i) { s += Dot(p[0], p[1], 5, p[2] ? 'r' : 'b', 2 + (i % 4)); });
    s += L('M130,250 L820,84', 'y', 6) + T(640, 80, 'the regression line', 'y', 7, 'end');
    s += Dash('M300,60 V280', 'm', 7) + T(96, 304, 'small basins: compare with a second method', 'r sm', 8, 'start') + T(312, 56, 'reliable above about 10 sq mi', 'g sm', 8, 'start');
    return s;
  } };

  FIG.inlets = { h: 320, cap: 'Water spreads from the curb into the lane until an inlet takes it. Inlets are spaced to keep the spread within the limit.', draw: function () {
    var s = '', i;
    for (i = 0; i < 9; i++) s += Flow('M' + (190 + i * 70) + ',34 l-10,34', 'b', 0);
    s += L('M90,113 L640,190 V150 H700 L860,146', 'k', 0) + T(300, 172, 'pavement cross slope', 'm sm', 1) +
      L('M610,196 V292 H700 V156', 'k', 2) + Ring(655, 262, 18, 'k', 2) + T(655, 316, 'inlet', 'm sm', 2) +
      Rise('M497,170 H640 V190 Z', 'b', 3) +
      Dim(497, 130, 640, 130, 'y', 5) + T(568, 118, 'spread T', 'y', 5) +
      Dim(672, 170, 672, 190, 'g', 6) + T(704, 186, 'depth: below the curb top', 'g sm', 6, 'start') +
      Dash('M497,138 V170', 'y', 5) + Arrow(600, 180, 640, 215, 'b', 7) +
      T(100, 250, 'allowed spread depends on the road:', 'k sm', 8, 'start') +
      T(100, 274, 'freeway main lanes: half the outer lane', 'y sm', 8, 'start') +
      T(100, 296, 'major highways: the outer lane', 'y sm', 9, 'start');
    return s;
  } };

  FIG['storm-drain'] = { h: 320, cap: 'The hydraulic grade line starts at the outfall water level and climbs upstream. It must stay below the gutter.', draw: function () {
    var s = L('M60,90 H770 L800,250 H860', 'e', 0);
    [[140, 172, 20], [360, 197, 26], [580, 224, 32]].forEach(function (n, i) {
      s += L('M' + (n[0] - 15) + ',90 V' + n[1] + ' H' + (n[0] + 15) + ' V90', 'k', 1 + i);
    });
    s += L('M155,150 L345,170 M155,170 L345,190', 'k', 4) + L('M375,170 L565,191 M375,196 L565,217', 'k', 4) + L('M595,191 L792,214 M595,223 L800,246', 'k', 4);
    s += Flow('M155,160 L345,180 M375,183 L565,204 M595,207 L796,230', 'b', 5);
    s += Rise('M796,228 H860 V250 H800 Z', 'b', 5) + T(830, 274, 'tailwater', 'b sm', 6);
    s += L('M796,228 L595,180 V172 L375,146 V138 L155,114 V108', 'y', 7) + T(470, 124, 'HGL', 'y', 8) +
      Dim(118, 90, 118, 108, 'g', 9) + T(112, 134, 'room below', 'g sm', 9, 'end') + T(112, 152, 'the gutter', 'g sm', 9, 'end') +
      T(140, 76, 'inlet', 'm sm', 1) + T(360, 76, 'inlet', 'm sm', 2) + T(580, 76, 'manhole', 'm sm', 3) +
      T(480, 290, 'pipes: at least 18 in., flowing 3 to 12 fps', 'k sm', 10);
    return s;
  } };

  FIG.ditches = { h: 300, cap: 'A ditch must hold the flow with room to spare, and its lining must resist the pull of the water on the bed.', draw: function () {
    var s = L('M60,100 H200 L350,240 H550 L700,100 H840', 'e', 0), i;
    for (i = 0; i < 5; i++) s += L('M' + (222 + i * 26) + ',' + (112 + i * 24.3) + ' l-2,-12 m2,12 l8,-10', 'g', 1) + L('M' + (678 - i * 26) + ',' + (112 + i * 24.3) + ' l2,-12 m-2,12 l-8,-10', 'g', 1);
    s += Rise('M286,180 H614 L550,240 H350 Z', 'b', 2) +
      Dim(450, 180, 450, 240, 'k', 4) + T(464, 216, 'depth d', 'k sm', 4, 'start') +
      Dash('M614,180 H760', 'm', 5) + Dim(750, 100, 750, 180, 'g', 5) + T(764, 146, 'freeboard', 'g sm', 5, 'start') +
      Arrow(370, 256, 530, 256, 'y', 6) + T(450, 282, '<tspan class="y">τ</tspan> = γ · d · S   must be less than what the lining can take', 'k sm', 7) +
      T(130, 86, 'road side', 'm sm', 0) + T(770, 86, 'right-of-way side', 'm sm', 0);
    return s;
  } };

  FIG.outfalls = { h: 300, cap: 'Fast water leaving a pipe digs a hole unless the bed is protected and the downstream water level is known.', draw: function () {
    var s = L('M60,150 H360 M60,210 H360', 'k', 0) + L('M360,126 V244', 'k thick', 0) + L('M360,240 H860', 'e', 1), i;
    for (i = 0; i < 9; i++) s += Ring(376 + i * 22, 232 - (i % 2) * 3, 9, 'e', 2);
    s += Rise('M430,196 H860 V240 H430 Z', 'b', 3) + L('M430,196 q20,-6 40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t40,0 t30,0', 'b', 3) +
      Flow('M70,180 H360 C400,182 420,200 470,214 M360,196 C395,200 410,214 450,224', 'b', 4) +
      Arrow(250, 180, 340, 180, 'y', 5) + T(210, 134, 'outlet velocity', 'y', 5) + T(210, 112, 'over 12 fps is excessive', 'r sm', 6) +
      T(470, 272, 'apron or riprap sized for the velocity', 'e sm', 6) + T(760, 184, 'tailwater', 'b sm', 4) +
      T(360, 108, 'headwall', 'm sm', 0);
    return s;
  } };

  FIG.detention = { h: 320, cap: 'A pond stores the difference between what comes in and what is let out, so the peak leaving is no more than before.', draw: function () {
    return axes(90, 290, 840, 40, 'time', 'flow') +
      Fill('M150,283 C215,270 255,80 330,80 C395,80 425,140 447,176 C380,172 300,230 150,283 Z', 'g', 5) +
      L('M90,285 C200,285 250,80 330,80 C430,80 480,285 840,285', 'y', 2) + T(346, 68, 'flow into the pond', 'y', 3, 'start') +
      L('M90,285 C260,285 330,175 450,175 C580,175 680,285 840,285', 'b', 4) + T(600, 196, 'flow out of the pond', 'b', 4, 'start') +
      T(318, 150, 'stored', 'g', 6) +
      Dash('M90,175 H840', 'm', 7) + T(836, 166, 'allowed release: the existing peak', 'm sm', 7, 'end');
  } };

  FIG.pump = { h: 320, cap: 'A depressed roadway is a bathtub. It gets a bigger design storm, flanking inlets and, only if gravity cannot work, a pump.', draw: function () {
    return L('M60,90 C250,90 330,230 450,230 C570,230 650,90 840,90', 'e', 0) +
      L('M300,62 H600 V78 H300 Z M318,78 V98 M582,78 V98', 'k', 1) + T(450, 52, 'bridge over', 'm sm', 1) +
      Rise('M392,205 C415,225 430,230 450,230 C470,230 485,225 508,205 Z', 'b', 2) +
      T(450, 190, 'nowhere for water to go', 'r sm', 3) +
      L('M450,230 v-10 M410,221 v-10 M490,221 v-10', 'g thick', 4) + T(560, 246, 'sag inlet + flankers', 'g sm', 4, 'start') +
      L('M450,232 V262 M425,262 H475 V304 H425 Z', 'k', 5) + T(412, 290, 'wet well', 'm sm', 5, 'end') +
      L('M475,282 H700 V96', 'k', 6) + Flow('M475,282 H700 V96', 'b', 7) + Arrow(700, 96, 760, 96, 'b', 7) + T(770, 76, 'outfall', 'b sm', 7) +
      T(140, 150, '2% AEP (50-year)', 'y', 8) + T(140, 172, 'on main lanes', 'y sm', 8);
  } };

  FIG.culverts = { h: 310, cap: 'Headwater builds until it can push the flow through the barrel. Tailwater pushes back from downstream.', draw: function () {
    return crossing() +
      Rise('M40,260 V200 H368 L330,260 Z', 'b', 3) + Rise('M570,260 L554,235 H860 V260 Z', 'b', 3) +
      Flow('M60,240 H338 M338,240 H562 M562,250 H840', 'k', 4) +
      Dim(250, 200, 250, 258, 'y', 5) + T(238, 234, 'HW', 'y', 5, 'end') + T(160, 188, 'headwater', 'y sm', 5) +
      Dim(680, 235, 680, 258, 'g', 6) + T(694, 226, 'TW', 'g', 6, 'start') + T(790, 226, 'tailwater', 'g sm', 6) +
      Dash('M40,150 H400', 'r', 7) + T(60, 140, 'allowable headwater: below the road', 'r sm', 7, 'start') +
      T(450, 214, 'barrel', 'k sm', 2) + Arrow(580, 290, 660, 290, 'b', 8) + T(672, 295, 'outlet velocity', 'b sm', 8, 'start') +
      T(450, 132, 'roadway', 'm sm', 1);
  } };

  FIG.bridges = { h: 320, cap: 'The design flood must pass under the low chord with freeboard to spare, and the foundations must survive scour.', draw: function () {
    return L('M40,110 H200 L300,250 H600 L700,110 H860', 'e', 0) +
      L('M180,78 H720 V96 H180 Z', 'k', 1) + L('M350,96 V250 M550,96 V250', 'k thick', 2) + Dash('M350,250 V300 M550,250 V300', 'k', 2) +
      Rise('M229,150 H671 L600,250 H300 Z', 'b', 3) + Flow('M250,170 H650 M290,215 H610', 'k', 4) +
      T(282, 140, 'design high water', 'b sm', 4) +
      Dim(450, 96, 450, 150, 'y', 5) + T(464, 130, 'freeboard', 'y', 5, 'start') + T(700, 66, 'low chord', 'k sm', 1, 'start') + L('M690,70 L660,94', 'm', 1) +
      L('M322,250 Q350,290 378,250 M522,250 Q550,290 578,250', 'r', 6) + T(450, 296, 'scour', 'r', 7) +
      T(110, 96, 'approach fill', 'm sm', 0) + T(790, 96, 'approach fill', 'm sm', 0);
  } };

  FIG['hecras-1d'] = { h: 340, cap: 'Looking down on the stream. Four cross sections bracket the bridge: where flow is still wide, at each face, and where it has spread out again.', draw: function () {
    var s = Dash('M40,50 H860 M40,310 H860', 'm', 0) + L('M40,150 C200,140 300,160 430,150 C560,140 700,160 860,150 M40,210 C200,200 300,220 430,210 C560,200 700,220 860,210', 'b', 0) +
      Fill('M430,50 H470 V140 H430 Z M430,220 H470 V310 H430 Z', 'e', 1) + L('M430,50 H470 V140 H430 Z M430,220 H470 V310 H430 Z', 'e', 1) + T(450, 40, 'road fill', 'e sm', 1);
    s += Flow('M60,80 C260,80 360,150 430,165 S640,90 840,85 M60,180 H840 M60,280 C260,280 360,210 430,195 S640,270 840,275', 'b', 2);
    s += Fill('M330,50 L430,50 V140 Z M330,310 L430,310 V220 Z M470,50 H640 L470,140 Z M470,310 H640 L470,220 Z', 'r', 4) + T(366, 76, 'ineffective', 'r sm', 5, 'end') + T(366, 94, 'flow', 'r sm', 5, 'end');
    [[200, '4'], [415, '3'], [485, '2'], [700, '1']].forEach(function (x, i) { s += L('M' + x[0] + ',56 V304', 'y', 6 + i) + T(x[0], 330, x[1], 'y', 6 + i); });
    s += T(315, 330, 'contraction', 'k sm', 10) + T(590, 330, 'expansion', 'k sm', 10) + Arrow(60, 24, 140, 24, 'b', 0) + T(150, 29, 'flow', 'b sm', 0, 'start');
    return s;
  } };

  FIG['hecras-2d'] = { h: 340, cap: 'A 2D model works out flow direction cell by cell. Breaklines keep cell faces on the road crown so water cannot leak through the fill.', draw: function () {
    var s = '', x, y, d = '';
    for (x = 60; x <= 840; x += 60) d += 'M' + x + ',30 V310 ';
    for (y = 30; y <= 310; y += 56) d += 'M60,' + y + ' H840 ';
    s += L(d, 'm thin', 0);
    d = '';
    for (x = 390; x <= 510; x += 20) d += 'M' + x + ',30 V310 ';
    for (y = 58; y <= 310; y += 56) d += 'M360,' + y + ' H540 ';
    s += L(d, 'm thin', 1);
    var open = [114, 226], seg = [[30, 86], [142, 198], [254, 310]];
    seg.forEach(function (g) { s += Fill('M440,' + g[0] + ' H460 V' + g[1] + ' H440 Z', 'e', 2) + L('M440,' + g[0] + ' H460 V' + g[1] + ' H440 Z', 'e', 2); });
    s += L('M450,30 V86 M450,142 V198 M450,254 V310', 'y thick', 3) + T(450, 330, 'breakline on the road crown', 'y sm', 3);
    for (x = 90; x <= 810; x += 60) for (y = 58; y <= 282; y += 56) {
      if (x > 400 && x < 500) continue;
      var up = x < 450, yo = Math.abs(y - open[0]) < Math.abs(y - open[1]) ? open[0] : open[1];
      var dx = up ? 440 - x : x - 460, dy = up ? yo - y : y - yo, n = Math.sqrt(dx * dx + dy * dy) || 1, near = n < 150;
      var len = near ? 30 : 20, ux = dx / n * len, uy = dy / n * len;
      s += Arrow(+(x - ux / 2).toFixed(1), +(y - uy / 2).toFixed(1), +(x + ux / 2).toFixed(1), +(y + uy / 2).toFixed(1), near ? 'y' : 'b', 4 + Math.round(Math.abs(x - 450) / 130));
    }
    s += Flow('M400,114 H500 M400,226 H500', 'y', 5) + T(64, 22, 'flow →', 'b sm', 0, 'start') + T(836, 22, 'two openings share one flood', 'k sm', 6, 'end');
    return s;
  } };

  FIG.swmm = { h: 320, cap: 'SWMM routes flow through a network over time, so it can show a pipe backing up and a manhole spilling to the street.', draw: function () {
    var s = Dash('M50,40 H190 V130 H50 Z M50,210 H190 V300 H50 Z', 'g', 0) + T(120, 30, 'subcatchment', 'g sm', 0) + T(120, 316, 'subcatchment', 'g sm', 0) +
      Dash('M120,130 L300,165 M120,210 L300,178', 'g', 1) +
      L('M320,170 H520 M520,170 H700 M700,170 H810', 'k thick', 2) + Flow('M320,170 H810', 'b', 3) +
      Ring(320, 170, 13, 'r', 2) + Ring(520, 170, 13, 'k', 2) + Ring(700, 170, 13, 'k', 2) +
      L('M810,154 L838,170 L810,186 Z', 'b', 2) + T(824, 214, 'outfall', 'b sm', 2) + T(824, 232, '+ tailwater', 'b sm', 2) +
      L('M490,50 H550 V100 H490 Z M520,100 V157', 'k', 4) + Rise('M492,72 H548 V98 H492 Z', 'b', 4) + T(562, 80, 'storage (pond)', 'k sm', 4, 'start') +
      Arrow(320, 152, 320, 96, 'r', 6) + Arrow(306, 150, 280, 110, 'r', 6) + Arrow(334, 150, 360, 110, 'r', 6) +
      T(320, 82, 'surcharge: spills to the street', 'r sm', 7) +
      T(420, 196, 'conduit', 'm sm', 2) + T(610, 196, 'junction', 'm sm', 2) +
      Flow('M330,236 C420,262 520,262 690,236', 'r', 8) + T(510, 286, 'street flow rejoins downstream', 'r sm', 8);
    return s;
  } };

  FIG.fema = { h: 320, cap: 'Valley cross section. The floodway is the part that must stay open: work there needs a no-rise study.', draw: function () {
    return L('M40,80 L180,100 L300,190 L400,200 L430,250 H490 L520,200 L620,190 L740,100 L860,80', 'e', 0) +
      Rise('M247,150 H673 L620,190 L520,200 L490,250 H430 L400,200 L300,190 Z', 'b', 2) + T(460, 174, 'BFE: the 1% flood level', 'b sm', 3) +
      Dash('M360,60 V270 M560,60 V270', 'y', 4) + Dim(360, 70, 560, 70, 'y', 5) + T(460, 58, 'floodway', 'y', 5) +
      T(300, 122, 'fringe', 'm sm', 5) + T(620, 122, 'fringe', 'm sm', 5) +
      Dash('M240,140 H680', 'r', 6) + T(706, 124, 'rise?', 'r', 7, 'start') +
      T(450, 298, 'compare proposed with corrected effective, then notify the floodplain administrator', 'k sm', 8);
  } };

  FIG.ord = { h: 320, cap: 'Plan view in OpenRoads: catchments drain to inlets, inlets to pipes, pipes to the outfall. Place the outfall first.', draw: function () {
    var s = L('M60,120 H800 M60,210 H800', 'k', 0) + Dash('M60,165 H800', 'm', 0), i, x;
    for (i = 0; i < 3; i++) {
      x = 220 + i * 220;
      s += Dash('M' + (x - 190) + ',126 H' + (x - 16) + ' V159 H' + (x - 190) + ' Z', i % 2 ? 'g' : 'b', 1 + i) + Dash('M' + (x - 190) + ',171 H' + (x - 16) + ' V204 H' + (x - 190) + ' Z', i % 2 ? 'b' : 'g', 1 + i);
      s += L('M' + (x - 10) + ',104 h20 v16 h-20 Z M' + (x - 10) + ',210 h20 v16 h-20 Z', 'y', 4 + i);
      s += L('M' + x + ',104 V86 M' + x + ',226 V250', 'k', 7) + T(x, 76, 'I-' + (i * 2 + 1), 'y sm', 4 + i);
    }
    s += L('M220,250 H820 V296', 'b thick', 8) + Flow('M220,250 H820 V296', 'k', 9) + L('M220,86 V250 M440,86 V250 M660,86 V250', 'k thin', 7) +
      L('M806,296 h28 l-14,16 Z', 'b', 8) + T(790, 310, 'outfall', 'b sm', 8, 'end') +
      T(120, 148, 'catchment', 'm sm', 1) + T(520, 274, 'trunk line', 'b sm', 8) + T(812, 170, 'roadway', 'm sm', 0, 'start');
    return s;
  } };

  var match = { h: 290, cap: 'Most review comments come from the model, the report and the plan sheets disagreeing. Trace the same numbers through all three.', draw: function () {
    return Ring(450, 70, 46, 'b', 0) + T(450, 76, 'model', 'b', 1) +
      Ring(250, 220, 46, 'y', 2) + T(250, 226, 'report', 'y', 3) +
      Ring(650, 220, 46, 'g', 4) + T(650, 226, 'sheets', 'g', 5) +
      L('M412,100 L288,190 M488,100 L612,190 M300,220 H600', 'k', 6) +
      T(318, 138, '=', 'k big', 7) + T(582, 138, '=', 'k big', 7) + T(450, 250, '=', 'k big', 7) +
      T(450, 160, 'same flows', 'm sm', 8) + T(450, 180, 'same elevations', 'm sm', 8) + T(450, 200, 'same sizes', 'm sm', 8);
  } };
  FIG.plans = match; FIG.report = match; FIG.qaqc = match;


  FIG.scoping = { h: 300, cap: 'Collect every layer before calculating, and put them all on one vertical datum.', draw: function () {
    var s = '', rows = [[250, 'survey: sections, structures, floors', 'k'], [200, 'LiDAR and aerials', 'e'], [150, 'soils and land use', 'g'], [100, 'FEMA map and effective model', 'b']];
    rows.forEach(function (r, i) {
      s += L('M180,' + r[0] + ' H520 L600,' + (r[0] - 40) + ' H260 Z', r[2], i * 2) + T(620, r[0] - 14, r[1], r[2] + ' sm', i * 2 + 1, 'start');
    });
    s += Dash('M390,36 V270', 'y', 8) + T(390, 290, 'one vertical datum through all of them', 'y sm', 9) +
      T(96, 150, 'old plans', 'm sm', 10) + T(96, 170, 'flood history', 'm sm', 10) + T(96, 190, 'site visit', 'm sm', 10) + Arrow(140, 170, 190, 170, 'm', 10);
    return s;
  } };

  FIG.basics = { h: 332, cap: 'In a full pipe the water level is the hydraulic grade line. The energy line sits one velocity head above it, and both drop with friction.', draw: function () {
    return L('M120,90 V270 H180 V90 M720,120 V300 H780 V120', 'k', 0) + L('M180,200 L720,230 M180,240 L720,270', 'k', 1) + Flow('M190,220 L710,250', 'b', 2) +
      Arrow(380, 300, 520, 307, 'b', 2) + T(450, 290, 'flow', 'b sm', 2) +
      L('M750,190 L150,140', 'y', 4) + T(330, 190, 'hydraulic grade line', 'y', 5) +
      Dash('M750,165 L150,115', 'r', 6) + T(330, 98, 'energy grade line', 'r', 7) +
      Dim(560, 149, 560, 174, 'g', 8) + T(574, 152, 'V² / 2g', 'g sm', 8, 'start') +
      Dim(840, 115, 840, 165, 'r', 9) + Dash('M150,115 H840', 'm', 9) + T(830, 100, 'friction loss = S<tspan dy="5" font-size="11">f</tspan><tspan dy="-5"> × L</tspan>', 'r sm', 9, 'end') +
      Arrow(700, 60, 560, 60, 'k', 10) + T(708, 65, 'compute from downstream up', 'k sm', 10, 'start') +
      T(150, 292, 'upstream', 'm sm', 0) + T(750, 322, 'downstream', 'm sm', 0);
  } };

  FIG.milestones = { h: 300, cap: 'What drainage must hand over at each stage. The early items set the road profile and the right-of-way.', draw: function () {
    var st = [['Planning', 'cost and red flags', 'm'], ['Schematic', 'culvert and bridge sizes', 'y'], ['Environmental', 'floodplain impacts', 'b'], ['Right-of-way', 'easements, outfalls', 'e'], ['Detailed design', 'inlets, HGL, report', 'g'], ['Letting', 'FPA notified', 'r']], s = L('M70,170 H830', 'k', 0);
    st.forEach(function (m, i) {
      var x = 100 + i * 140, up = i % 2 === 0;
      s += Dot(x, 170, 7, m[2], 1 + i * 2) + L('M' + x + ',' + (up ? 160 : 180) + ' V' + (up ? 110 : 230), m[2], 1 + i * 2) +
        T(x, up ? 196 : 152, m[0], 'k sm', 1 + i * 2) + T(x, up ? 96 : 254, m[1], m[2] + ' sm', 2 + i * 2);
    });
    return s + Arrow(790, 170, 840, 170, 'k', 0);
  } };

  FIG.permits = { h: 320, cap: 'Looking down on a crossing. The area of fill inside the ordinary high water mark is the number the permit depends on.', draw: function () {
    return L('M40,140 C200,130 300,150 440,140 C580,130 720,150 860,140 M40,200 C200,190 300,210 440,200 C580,190 720,210 860,200', 'b', 0) + Flow('M60,170 H840', 'b', 1) +
      T(120, 124, 'ordinary high water mark', 'b sm', 1, 'start') +
      L('M380,40 V300 M520,40 V300', 'e', 2) + T(450, 32, 'road', 'e sm', 2) +
      L('M370,146 H530 V194 H370 Z', 'k', 3) + T(450, 176, 'culvert', 'k sm', 3) +
      Fill('M380,140 H520 V200 H380 Z', 'r', 5) + Fill('M530,146 H590 V194 H530 Z', 'y', 6) + L('M530,146 H590 V194 H530', 'y', 6) + T(600, 230, 'riprap counts too', 'y sm', 7, 'start') +
      T(366, 252, 'fill below the mark', 'r', 5, 'end') + T(366, 276, 'USACE Section 404 + TCEQ 401', 'r sm', 8, 'end') +
      Arrow(590, 110, 650, 110, 'y', 9) + T(662, 115, 'longer = more impact', 'y sm', 9, 'start');
  } };

  FIG.swp3 = { h: 300, cap: 'During construction, bare soil moves with the first rain. Controls go in before the soil is disturbed and stay until it is stabilized.', draw: function () {
    var s = L('M60,90 L640,220 H720 L750,256 H860', 'e', 0) + Rise('M742,246 H860 V256 H750 Z', 'b', 1) + T(806, 236, 'receiving water', 'b sm', 1), i;
    for (i = 0; i < 9; i++) s += L('M' + (110 + i * 52) + ',' + (98 + i * 11.7).toFixed(0) + ' l14,-10 m6,14 l14,-10', 'e thin', 2);
    s += T(300, 110, 'disturbed soil', 'e', 2);
    s += Flow('M130,112 L610,220', 'e', 3) + Arrow(520, 170, 590, 186, 'e', 3) + T(360, 222, 'runoff carries sediment', 'e sm', 3);
    s += L('M640,220 V176 M632,220 V176', 'y thick', 5) + T(640, 164, 'perimeter control', 'y', 5) + T(640, 144, 'goes in first', 'y sm', 5);
    for (i = 0; i < 6; i++) s += Dot(604 + (i % 3) * 11, 214 - Math.floor(i / 3) * 9, 3.5, 'e', 6);
    s += Flow('M650,224 H716 L744,250', 'b', 7) + T(690, 280, 'cleaner water leaves', 'b sm', 7) +
      L('M120,86 l-4,-12 m4,12 l8,-10 M170,97 l-4,-12 m4,12 l8,-10 M220,108 l-4,-12 m4,12 l8,-10', 'g', 8) + T(150, 60, 'stabilize as each area is finished', 'g sm', 8, 'start');
    return s;
  } };

  /* The explanation that goes with each drawing: [show the drawing up to this step, what to say]. */
  var STORY = {
    overview: [[1, 'Start with the question that drives everything else: how much water arrives. That is hydrology.'], [3, 'Then size the structure so that amount passes the way the criteria require.'], [5, 'Now ask what happens in a bigger storm. For TxDOT that is the 1% (100-year) check flood.'], [7, 'Compare before and after. If someone upstream or downstream is worse off, the design is not finished.'], [9, 'Last, write down what you assumed and decided, in the report and on the sheets.']],
    scoping: [[1, 'Survey is the layer you can trust most, and the one that costs the most. Ask for what the models need.'], [3, 'LiDAR and aerials fill in the floodplain between survey shots.'], [5, 'Soils and land use feed the runoff coefficient and the curve number.'], [7, 'The FEMA map and effective model tell you what the community already regulates.'], [9, 'These come from different years and agencies. They must sit on one vertical datum or every comparison is off.'], [10, 'Old plans, flood history and a site visit tell you what the numbers cannot.']],
    criteria: [[2, 'A road, its embankment, and a culvert through it.'], [4, 'In the design storm the water must stay below the road. The road stays open.'], [7, 'In the 1% check flood, water may go over. That is allowed.'], [8, 'What you owe the reviewer is the path: where the overflow goes and who it reaches.']],
    basics: [[2, 'Water moves through a pipe between two structures.'], [5, 'When the pipe is full, the level water would rise to in each structure is the hydraulic grade line.'], [7, 'Add the velocity head and you get the energy grade line.'], [8, 'The gap between the two lines is V² / 2g. Faster water, bigger gap.'], [9, 'Both lines drop along the pipe by the friction loss: friction slope times length.'], [10, 'Calm flow is controlled from downstream, so the calculation starts at the outfall and works upstream.']],
    milestones: [[2, 'At planning, drainage owes a cost and a warning if something big is coming.'], [4, 'At schematic, culvert and bridge sizes are needed because they set the road profile.'], [6, 'The environmental document needs the floodplain impacts.'], [8, 'Right-of-way needs easements and outfalls identified in time to buy them.'], [10, 'Detailed design is where inlets, the HGL and the report get finished.'], [12, 'Before letting, the floodplain administrator must have been notified.']],
    'hydro-method': [[1, 'Line the watersheds up by size, from an acre to a hundred square miles.'], [3, 'The Rational method covers the small end: up to about 200 acres, and only where nothing stores water.'], [5, 'A hydrograph method works at any size and is required once ponds or storage matter.'], [7, 'Regression equations are for natural streams. They are reliable above about 10 square miles and need a second method below that.'], [8, 'Below one square mile, do not use regression at all.']],
    rainfall: [[1, 'Plot how hard it rains against how long it rains.'], [3, 'Short bursts are intense. Long storms average out lower.'], [7, 'Rarer storms sit higher: the 1% curve is above the 10% curve at every duration.'], [8, 'TxDOT does not use durations shorter than 10 minutes.'], [9, 'The curve has a formula. TxDOT publishes e, b and d for each county from NOAA Atlas 14.']],
    rational: [[2, 'Take a small watershed and find the point farthest, in time, from the outlet.'], [3, 'Water starts as a thin sheet. Keep this piece to about 100 feet.'], [4, 'It gathers into shallow concentrated flow.'], [6, 'Then it runs in a channel, gutter or pipe to the design point.'], [7, 'Peak flow is runoff coefficient times intensity times area.'], [9, 'The three travel times add up to the time of concentration, which picks the intensity.']],
    hydrograph: [[1, 'Rain falls over time, heaviest in the middle of the storm.'], [4, 'The watershed answers with a hydrograph: flow rises, peaks and falls.'], [6, 'Pave part of the watershed and the same rain runs off faster. The peak is higher and comes sooner.'], [7, 'The difference between the two peaks is what the design has to deal with.']],
    regression: [[1, 'Plot peak flow against drainage area for many gaged streams.'], [5, 'The points fall along a band.'], [7, 'The regression equation is the line through them. With area, rainfall and slope you can read a flow.'], [8, 'Small basins scatter far from the line, so the manual asks for a second method there.']],
    inlets: [[1, 'Rain lands on a road that slopes to the curb.'], [2, 'An inlet sits at the curb with a pipe below it.'], [3, 'Before the inlet, water rides in the gutter as a thin wedge.'], [5, 'The width of that wedge is the spread, T. It is what the driver sees.'], [6, 'The depth at the curb must stay below the curb top.'], [9, 'The allowed spread depends on the road. Inlets are spaced so it is never exceeded.']],
    'storm-drain': [[0, 'A street, and a channel at the far end where the system lets out.'], [3, 'Inlets and manholes drop from the street to the pipes.'], [5, 'Pipes carry the water to the outfall. They get bigger and deeper as flow is added.'], [6, 'The water level in the channel is the starting point.'], [8, 'From there the hydraulic grade line climbs upstream: friction along each pipe, a step at each structure.'], [10, 'At every inlet the line must stay below the gutter. If it does not, water comes out instead of going in.']],
    ditches: [[1, 'A roadside ditch with grass on the slopes.'], [2, 'The design flow fills it to some depth.'], [4, 'That depth comes from Manning\'s equation.'], [5, 'Leave freeboard between the water and the top.'], [7, 'Moving water drags on the bed. That pull, the shear stress, must be less than the lining can take.']],
    outfalls: [[1, 'A pipe ends at a headwall above a channel bed.'], [3, 'Riprap or an apron protects the bed, and the channel has its own water level.'], [4, 'The jet leaves the pipe and drops into the tailwater.'], [6, 'Compare the outlet velocity with what the bed can take. Over 12 fps is called excessive.']],
    detention: [[3, 'Flow enters the pond as a tall hydrograph.'], [4, 'The outlet lets it out slowly, so the outflow hydrograph is lower and later.'], [6, 'While inflow is above outflow, the difference is being stored. This area is the pond volume.'], [7, 'The target is the existing peak: what leaves must be no more than what left before.']],
    pump: [[1, 'A road dips under a bridge.'], [3, 'Water collects at the bottom and has no way out by gravity.'], [4, 'So the sag gets an inlet plus flanking inlets in case one clogs.'], [5, 'If no gravity outfall exists, the water drops to a wet well.'], [7, 'Pumps lift it to an outfall. This is the last choice, not the first.'], [8, 'Because failure means a flooded underpass, the design storm is larger here.']],
    culverts: [[2, 'A culvert barrel through a road embankment.'], [3, 'Water ponds upstream until it has enough head to push the flow through.'], [5, 'That depth is the headwater, HW.'], [6, 'Downstream, the channel sets the tailwater, TW. A high tailwater pushes back and raises the headwater.'], [7, 'The headwater has a ceiling: it must stay below the road in the design storm.'], [8, 'The water leaving is fast. Check the outlet velocity against what the channel can take.']],
    bridges: [[0, 'A stream valley with fill on each bank.'], [2, 'The bridge deck and its bents.'], [4, 'The design flood passes through the opening.'], [5, 'The gap between the design water surface and the low chord is the freeboard.'], [7, 'The faster flow in the opening digs at the bed around the bents. Foundations must go deeper than the scour.']],
    'hecras-1d': [[0, 'Looking down: a stream, with the floodplain limits dashed.'], [1, 'A road fill crosses the floodplain, leaving an opening at the bridge.'], [2, 'Flood flow has to squeeze through the opening and spread out again.'], [5, 'The corners behind the fill hold water that is not moving downstream: ineffective flow.'], [9, 'Four cross sections capture this: fully spread out downstream, one at each bridge face, and one upstream before the squeeze.'], [10, 'The distances between them are the expansion and contraction reaches.']],
    'hecras-2d': [[1, 'A 2D model covers the floodplain with a mesh, finer near the road.'], [2, 'The road fill blocks flow except at two openings.'], [3, 'A breakline forces cell faces onto the road crown so water cannot leak through the fill.'], [7, 'The model solves the direction and speed in every cell. Flow turns toward the openings, speeds up through them and spreads out again.']],
    swmm: [[1, 'Rain falls on subcatchments, which drain to a node.'], [3, 'Nodes are joined by conduits down to an outfall with its own water level.'], [4, 'A pond is a storage node on the side.'], [7, 'When a pipe cannot take the flow, the upstream node surcharges and water comes out at the street.'], [8, 'A good model lets that water run down the street and come back in further along.']],
    fema: [[0, 'A valley cross section.'], [3, 'The base flood fills it to the base flood elevation, the BFE.'], [5, 'The floodway is the center strip that must stay open. The fringes on each side may be filled under local rules.'], [7, 'Your model answers one question: does the project raise this line, and where?'], [8, 'Then the floodplain administrator is told, with the models attached.']],
    permits: [[1, 'A stream, drawn by its ordinary high water marks.'], [3, 'A road and culvert cross it.'], [5, 'Everything placed between the marks is fill in waters of the U.S.'], [7, 'Riprap at the ends counts too.'], [9, 'Add it up in acres. That number decides which permit applies and how long it takes.']],
    swp3: [[1, 'A construction slope draining to a stream.'], [2, 'Clearing leaves bare soil.'], [3, 'The first rain carries that soil downhill.'], [6, 'A perimeter control at the bottom stops the sediment. It goes in before clearing starts.'], [7, 'Cleaner water passes on to the stream.'], [8, 'As each area is finished it is stabilized, and the source of sediment is gone.']],
    ord: [[0, 'A curbed roadway in plan view.'], [3, 'Catchments: the patches of pavement that drain to each inlet.'], [6, 'Inlets on the curb line, each a node in the model.'], [7, 'Laterals take each inlet to the trunk line.'], [9, 'The trunk carries everything to the outfall, which is the first thing you place.']]
  };
  STORY.plans = STORY.report = STORY.qaqc = [[1, 'The model is where the numbers are born.'], [3, 'The report explains them.'], [5, 'The plan sheets build them.'], [8, 'The same flows, elevations and sizes must appear in all three. Pick ten and trace them.']];

  function svg(id) {
    var f = FIG[id];
    if (!f) return null;
    return { width: W, height: f.h, caption: f.cap, body: f.draw(), story: STORY[id] || null };
  }
  var api = { svg: svg, ids: Object.keys(FIG) };
  root.GuideFigures = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
