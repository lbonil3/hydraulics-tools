/* Drainage Design Guide: the chalkboard drawings.
   One drawing per topic, plus one per worked example and a few second looks, drawn as SVG on a slate board in both themes and laid down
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
      Rise('M40,200 V140 H455 C500,140 520,176 575,178 H860 V235 H554 L500,150 H400 L368,200 Z', 'y', 6) +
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
      Arrow(370, 256, 530, 256, 'y', 6) + T(450, 282, 'shear = 62.4 × d × S   must be less than what the lining can take', 'k sm', 7) +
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
      Rise('M40,260 V200 H368 L330,260 Z', 'b', 3) + Rise('M570,260 L554,235 H860 V260 Z', 'b', 6) +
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
  FIG.plans = match;
  FIG.report = { h: 300, cap: 'A drainage report answers five questions in order, so someone who never saw the site can follow it.', draw: function () {
    var names = ['Asked', 'Data', 'Assumed', 'Found', 'Decided'], notes = ['scope and criteria', 'survey, rain, models', 'tailwater, land use', 'existing vs proposed', 'sizes and mitigation'], cs = ['k', 'e', 'y', 'b', 'g'], s = '', i, x;
    for (i = 0; i < 5; i++) {
      x = 45 + i * 165;
      s += Box(x, 80, 140, 66, cs[i], i * 2) + T(x + 70, 120, names[i], cs[i], i * 2) + T(x + 70, 174, notes[i], 'm sm', i * 2 + 1);
      if (i < 4) s += Arrow(x + 144, 113, x + 161, 113, 'k', i * 2 + 1);
    }
    return s + T(450, 248, 'Signed and sealed, and written for the engineer who inherits it.', 'k', 10);
  } };
  FIG.qaqc = { h: 300, cap: 'A second engineer checks the work, and every comment is closed with a change you can point to.', draw: function () {
    return Ring(230, 120, 50, 'b', 0) + T(230, 126, 'designer', 'b', 1) +
      Ring(670, 120, 50, 'g', 2) + T(670, 126, 'checker', 'g', 3) +
      Arrow(292, 104, 608, 104, 'k', 4) + T(450, 92, 'calculations, model, sheets', 'k sm', 4) +
      Arrow(608, 138, 292, 138, 'r', 5) + T(450, 162, 'comments', 'r sm', 5) +
      Arrow(230, 200, 670, 200, 'y', 6) + T(450, 224, 'fixes, and where to see each one', 'y sm', 6) +
      L('M690,190 l12,14 l24,-30', 'g thick', 7) +
      T(450, 276, 'Checked by someone who did not do the work, with initials and date.', 'k', 8);
  } };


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

  /* ---------- drawings for the worked examples and second looks at a topic (ids start with x-) ---------- */
  function Disc(x, y, r, c, t) { return '<circle class="f fill ' + c + '" cx="' + x + '" cy="' + y + '" r="' + r + '" data-t="' + t + '"/>'; }
  function Box(x, y, w, h, c, t) { return L('M' + x + ',' + y + ' h' + w + ' v' + h + ' h' + (-w) + ' Z', c, t); }

  FIG['x-rational'] = { h: 320, cap: 'Read the intensity off the curve at the time of concentration, then multiply.', draw: function () {
    var p = '', t;
    for (t = 0; t <= 60; t += 3) p += (t ? ' L' : 'M') + (110 + t * 8.5).toFixed(0) + ',' + (260 - 17.5 * 72 / Math.pow(t + 10, 0.8)).toFixed(0);
    return axes(110, 260, 620, 50, 'duration (min)', 'intensity (in/hr)') +
      L(p, 'b', 3) + T(470, 176, 'i = b / (t + d)^e', 'b sm', 3) +
      Dash('M263,260 V172 H110', 'y', 5) + Dot(263, 172, 6, 'y', 6) + T(263, 282, 'tc = 18 min', 'y sm', 5) + T(102, 177, '5.01', 'y sm', 6, 'end') +
      Fill('M110,62 H195 V260 H110 Z', 'r', 8) + T(152, 304, '10-minute floor', 'r sm', 8) +
      T(760, 110, 'Q = C × i × A', 'k big', 9) + T(760, 150, '0.60 × 5.01 × 12.5', 'm sm', 10) + T(760, 200, '= 37.6 cfs', 'y big', 11);
  } };
  FIG['x-tc'] = { h: 320, cap: 'Time of concentration is the overland time plus the channel time along the longest path.', draw: function () {
    return Dot(60, 80, 5, 'g', 0) + T(60, 62, 'divide', 'm sm', 0, 'start') +
      L('M60,80 L260,130', 'e', 1) + Flow('M70,72 L250,117', 'g', 1) + T(150, 168, 'overland: Kerby', 'g', 1) + T(150, 192, '400 ft at 2%, N = 0.40', 'm sm', 1) +
      Dot(260, 130, 5, 'b', 2) + L('M260,130 C420,170 600,215 820,250', 'b', 2) + T(590, 128, 'channel: Kirpich', 'b', 3) + T(590, 152, '6,000 ft at 0.8%', 'm sm', 3) +
      T(150, 230, '22.2 min', 'g big', 4) + T(730, 190, '40.6 min', 'b big', 5) +
      Dot(820, 250, 6, 'y', 6) + T(830, 280, 'design point', 'y sm', 6, 'end') +
      T(400, 296, 'tc = 22.2 + 40.6 = 62.8 min', 'y big', 7);
  } };
  FIG['x-cn'] = { h: 320, cap: 'The curve number splits the rain into what is lost and what runs off.', draw: function () {
    return L('M80,268 H820', 'e', 0) + Rise('M140,268 V60 H240 V268 Z', 'b', 1) + T(190, 48, 'rain: 8.0 in', 'b', 1) +
      Arrow(262, 164, 356, 164, 'k', 2) + L('M380,268 V60 H480 V268', 'k', 2) +
      Fill('M380,60 H480 V73 H380 Z', 'r', 3) + T(496, 72, '0.5 in lost before any runoff starts', 'r sm', 3, 'start') +
      Fill('M380,73 H480 V122 H380 Z', 'e', 4) + T(496, 104, '1.87 in soaks in during the storm', 'e sm', 4, 'start') +
      Rise('M380,268 V122 H480 V268 Z', 'y', 5) + T(496, 196, '5.63 in runs off', 'y big', 6, 'start') + T(496, 226, 'about 70% of the rain', 'm sm', 7, 'start') +
      T(450, 302, 'Q = (P − 0.2 S)² / (P + 0.8 S),   S = 1000 / CN − 10 = 2.5 in', 'm sm', 8);
  } };
  FIG['x-spread'] = { h: 300, cap: 'Gutter flow is a wedge against the curb. Spread is its width; the limit depends on the road.', draw: function () {
    return L('M100,110 H160 V230', 'k', 0) + L('M160,230 L800,150', 'k', 1) + T(650, 148, 'cross slope 2%', 'm sm', 1) +
      Rise('M160,230 L480,190 H160 Z', 'b', 2) + L('M160,190 H480', 'b', 2) +
      Dim(160, 168, 480, 168, 'y', 4) + T(236, 156, 'spread T = 10.9 ft', 'y', 4) +
      Dim(138, 190, 138, 230, 'g', 5) + T(126, 216, 'd = 0.22 ft', 'g sm', 5, 'end') +
      Dash('M512,96 V182', 'g', 6) + T(512, 84, '12 ft: the outer lane', 'g sm', 6) +
      Dash('M336,96 V150', 'r', 7) + T(336, 60, '6 ft: half the lane', 'r sm', 7) + L('M336,66 V96', 'r thin', 7) +
      T(690, 236, 'major highway: passes', 'g', 8) + T(690, 264, 'freeway main lanes: fails', 'r', 9);
  } };
  FIG['x-ongrade'] = { h: 300, cap: 'Seen from above. On a slope only part of the flow turns into the opening; the rest is bypass.', draw: function () {
    return L('M60,200 H420 M560,200 H840', 'k', 0) + T(70, 224, 'curb', 'm sm', 0, 'start') +
      Fill('M60,200 V140 H420 L560,186 H840 V200 Z', 'b', 2) + Flow('M80,170 H400', 'b', 2) + Arrow(100, 122, 220, 122, 'b', 1) + T(100, 106, 'gutter flow 3.0 cfs', 'b', 1, 'start') +
      L('M420,200 V228 H560 V200', 'y', 3) + T(490, 252, '10-ft curb inlet', 'y', 3) +
      Arrow(445, 176, 462, 218, 'g', 5) + Arrow(500, 184, 514, 218, 'g', 5) + T(490, 282, 'captured 1.56 cfs (52%)', 'g', 6) +
      Arrow(650, 168, 800, 168, 'r', 7) + T(725, 150, 'bypass 1.44 cfs', 'r', 7) +
      Dim(420, 84, 838, 84, 'm', 8) + T(629, 68, 'opening needed to catch it all: 29.9 ft', 'm sm', 8);
  } };
  FIG['x-sag'] = { h: 300, cap: 'At a low point everything must go in. Water ponds until it is deep enough to push the flow over the lip.', draw: function () {
    return L('M60,90 Q450,330 840,90', 'k', 0) +
      Arrow(110, 92, 215, 140, 'b', 1) + Arrow(790, 92, 685, 140, 'b', 1) + T(450, 60, '3 cfs from each side: 6 cfs', 'b', 1) +
      L('M405,214 V248 H495 V214', 'y', 2) + T(450, 272, '10-ft curb inlet', 'y sm', 2) +
      Rise('M255,180 Q450,240 645,180 Z', 'b', 3) + L('M255,180 H645', 'b', 3) +
      Dim(450, 180, 450, 209, 'g', 4) + T(464, 201, 'd', 'g sm', 4, 'start') +
      T(450, 132, 'd = (Q / (3.0 × L))^(2/3) = 0.34 ft', 'k', 5) +
      T(150, 272, 'spread 17 ft: too wide', 'r sm', 6) + T(745, 272, '15-ft inlet: 0.26 ft, 13 ft', 'g sm', 7);
  } };
  FIG['x-pipe'] = { h: 300, cap: 'Manning gives the full-pipe capacity. The design flow must fit inside it.', draw: function () {
    return Ring(180, 150, 90, 'k', 0) + T(180, 272, '24-inch pipe, flowing full', 'm sm', 0) + Disc(180, 150, 87, 'b', 1) + T(180, 156, 'A = 3.14 sq ft', 'k sm', 2) +
      Fill('M360,90 H792 V120 H360 Z', 'g', 3) + T(360, 78, 'full capacity: 17.3 cfs', 'g', 3, 'start') +
      Fill('M360,150 H660 V180 H360 Z', 'b', 4) + T(360, 206, 'design flow: 12 cfs. It fits.', 'b', 4, 'start') +
      Dash('M660,84 V186', 'm', 5) + T(726, 170, 'spare', 'm sm', 5) +
      T(360, 250, 'friction slope at 12 cfs: 0.0024 ft/ft', 'y', 6, 'start') + T(360, 278, '× 300 ft = 0.72 ft of HGL rise', 'y', 7, 'start');
  } };
  FIG['x-ditch'] = { h: 300, cap: 'Depth comes from Manning. Depth and grade give the drag on the bed, which the lining must resist.', draw: function () {
    var s = L('M60,96 H114 L402,240 H498 L786,96 H840', 'e', 0) + T(132, 226, '4 to 1 side slopes', 'm sm', 0) + T(132, 250, 'grade 1%, n = 0.035', 'm sm', 0), i;
    for (i = 0; i < 5; i++) s += L('M' + (150 + i * 30) + ',' + (114 + i * 15) + ' l-3,-12 m3,12 l6,-10 M' + (750 - i * 30) + ',' + (114 + i * 15) + ' l3,-12 m-3,12 l-6,-10', 'g thin', 1);
    return s + Rise('M283,180 L402,240 H498 L617,180 Z', 'b', 2) + L('M283,180 H617', 'b', 2) +
      Dim(450, 180, 450, 240, 'y', 3) + T(464, 218, '1.24 ft', 'y sm', 3, 'start') + T(450, 160, '40 cfs at 3.6 fps', 'b', 4) +
      Arrow(415, 256, 485, 256, 'r', 5) + T(450, 284, 'shear on the bed: 0.77 lb/ft²', 'r', 5) +
      T(745, 226, 'class C grass holds 1.00', 'g sm', 7) + T(745, 252, '0.77 is less: it passes', 'g', 8);
  } };
  FIG['x-culvert-size'] = { h: 300, cap: 'Looking at the embankment from upstream. Head and flow give a first guess at the opening area.', draw: function () {
    return L('M60,250 H840', 'e', 0) + L('M60,50 H840', 'e', 0) + T(830, 40, 'road', 'e sm', 0, 'end') +
      Dash('M60,90 H840', 'b', 1) + T(70, 80, 'allowable headwater: 8 ft above the flow line', 'b sm', 1, 'start') +
      L('M400,250 V150 H500 V250', 'k', 2) + T(450, 232, '5 × 5', 'k sm', 2) +
      Dash('M330,200 H610', 'm', 3) + Dim(340, 90, 340, 200, 'y', 3) + T(326, 150, 'h = 5.5 ft', 'y', 3, 'end') +
      T(730, 140, 'A = Q / (0.5 √(2 g h))', 'k sm', 4) + T(730, 170, '= 31.9 sq ft needed', 'y', 5) + T(730, 208, 'one box: 25. Not enough.', 'r sm', 5) +
      L('M500,150 H600 V250', 'y', 6) + T(550, 232, '5 × 5', 'y sm', 6) + T(730, 234, 'two boxes: 50. V = 6 fps.', 'g sm', 7);
  } };
  FIG['x-outlet'] = { h: 320, cap: 'Outlet velocity on the manual\'s scale. Under 12 fps is not excessive, but bare soil still needs protection.', draw: function () {
    var s = L('M60,120 H330 M60,200 H330', 'k', 0) + L('M330,100 V220', 'k', 0) + T(195, 104, '36-inch pipe, 60 cfs', 'm sm', 0) + L('M330,200 H840', 'e', 1) +
      Flow('M70,160 H320', 'b', 2) + Arrow(340, 158, 470, 166, 'b', 3) + Arrow(340, 180, 460, 188, 'b', 3) + T(350, 130, 'V = Q / A = 8.5 fps', 'y', 4, 'start') +
      L('M380,270 H820 M380,262 v16 M470,262 v16', 'k', 5) + T(380, 298, '0', 'm sm', 5) + T(470, 298, '3 fps minimum', 'm sm', 5) +
      L('M740,258 V282', 'r', 6) + T(740, 304, '12 fps: excessive', 'r sm', 6) + Dot(635, 270, 6, 'y', 7) + T(635, 252, '8.5', 'y', 7) +
      Dash('M520,200 Q600,236 680,200', 'r', 8) + T(730, 190, 'bare soil scours', 'r sm', 8), i;
    for (i = 0; i < 9; i++) s += Dot(346 + i * 19, 207, 5, 'e', 9);
    return s + T(425, 236, 'apron or riprap', 'g sm', 9);
  } };
  FIG['x-detention'] = { h: 330, cap: 'While more flows in than may flow out, the difference waits in the pond. The shaded area is the volume.', draw: function () {
    return axes(100, 270, 640, 50, 'time', 'flow (cfs)') +
      L('M100,270 L260,70 L580,270', 'r', 2) + T(272, 62, 'proposed inflow: 80 cfs', 'r sm', 2, 'start') +
      L('M100,270 L380,145 L640,270', 'g', 3) + Dash('M100,145 H380', 'g', 3) + T(470, 150, 'allowed outflow: 50 cfs', 'g sm', 3) +
      Dim(100, 292, 580, 292, 'm', 4) + T(340, 314, 'inflow lasts 60 min', 'm sm', 4) +
      Fill('M100,270 L260,70 L380,145 Z', 'y', 5) + T(246, 172, 'storage', 'y', 5) +
      T(770, 104, 'Vs = ½ × ti × (Qi − Qo)', 'k sm', 6) + T(770, 136, '½ × 3,600 s × 30 cfs', 'm sm', 7) + T(770, 184, '54,000 cu ft', 'y big', 8) + T(770, 214, '1.24 acre-feet', 'y', 8);
  } };
  FIG['x-clark'] = { h: 350, cap: 'Clark builds the unit hydrograph in two moves: let the runoff arrive, then pass it through storage. R decides how much the storage flattens it.', draw: function () {
    var x0 = 90, y0 = 290, sx = 118, sy = 0.128, dt = 0.125, A = 2, Tc = 1;
    function share(t) { var x = Math.min(1, t / Tc); return x <= 0.5 ? 1.414 * Math.pow(x, 1.5) : 1 - 1.414 * Math.pow(1 - x, 1.5); }
    function curve(R) {
      var CA = R ? dt / (R + 0.5 * dt) : 1, O = 0, Fp = 0, d = 'M' + x0 + ',' + y0, j, F, I;
      for (j = 1; j * dt <= 6; j++) { F = share(j * dt); I = (F - Fp) * A * 645.33 / dt; Fp = F; O = CA * I + (1 - CA) * O; if (R || j * dt <= Tc + dt) d += ' L' + (x0 + j * dt * sx).toFixed(1) + ',' + (y0 - O * sy).toFixed(1); }
      return d;
    }
    return axes(x0, y0, 810, 50, 'time (hours)', 'flow') +
      T(322, 44, '1 inch of runoff, all at once', 'y sm', 1, 'start') + Arrow(300, 26, 300, 58, 'y', 1) +
      Dash(curve(0), 'k', 2) + T(236, 96, 'translation only:', 'k sm', 3, 'start') + T(236, 118, 'all of it has arrived by Tc', 'k sm', 3, 'start') +
      Dash('M' + (x0 + sx) + ',' + y0 + ' V268', 'm', 3) + T(x0 + sx, 314, 'Tc = 1 hr', 'm sm', 3) +
      L('M560,60 V112 H640 V60', 'e', 4) + Fill('M560,84 H640 V112 H560 Z', 'b', 4) + Arrow(600, 38, 600, 76, 'k', 4) + Arrow(640, 104, 684, 104, 'b', 4) + T(700, 80, 'then through', 'e sm', 4, 'start') + T(700, 102, 'storage, R', 'e sm', 4, 'start') +
      L(curve(1.5), 'b thick', 5) + T(330, 196, 'Clark unit hydrograph, R = 1.5 hr', 'b', 6, 'start') + T(330, 220, 'peak 601 cfs, long tail', 'b sm', 6, 'start') +
      L(curve(3), 'g', 7) + T(520, 262, 'R = 3 hr: flatter, peak 351 cfs', 'g sm', 7, 'start') +
      T(450, 338, 'each step: outflow = CA × inflow + CB × last outflow,   CA = Δt / (R + ½ Δt),   CB = 1 − CA', 'm sm', 8);
  } };
  FIG['x-backwater'] = { h: 350, cap: 'Seen from above. The flood speeds up to get through the opening, and the energy for that comes from a rise upstream.', draw: function () {
    var s = L('M60,60 H840 M60,280 H840', 'e', 0) + Fill('M440,60 H480 V116 H440 Z', 'e', 1) + Fill('M440,280 H480 V224 H440 Z', 'e', 1) +
      L('M440,60 V116 H480 V60 M440,280 V224 H480 V280', 'k', 1) + T(520, 86, 'road fill', 'e sm', 1, 'start'), y0 = [90, 130, 170, 210, 250], yo = [130, 150, 170, 190, 210], i;
    for (i = 0; i < 5; i++) s += Flow('M70,' + y0[i] + ' C300,' + y0[i] + ' 380,' + yo[i] + ' 460,' + yo[i] + ' C540,' + yo[i] + ' 620,' + y0[i] + ' 830,' + y0[i], 'b', 2);
    return s + T(200, 310, 'approach: 3 fps', 'b', 3) + T(460, 310, 'opening: 6 fps', 'y', 4) +
      T(200, 334, 'V² / 2g = 0.14 ft', 'm sm', 5) + T(460, 334, 'V² / 2g = 0.56 ft', 'm sm', 5) +
      T(720, 310, 'difference: 0.42 ft', 'r', 6) + T(720, 334, 'expect backwater of that order', 'm sm', 7);
  } };
  FIG['x-riprap'] = { h: 330, cap: 'Seen from above. The apron lets the jet spread out over rock too heavy for it to move.', draw: function () {
    var s = L('M60,140 H260 M60,200 H260', 'k', 0) + L('M260,110 V230', 'k', 0) + T(160, 126, '36-inch pipe', 'm sm', 0) + Flow('M70,170 H250', 'b', 1) +
      L('M260,125 L620,80 V260 L260,215', 'e', 2), i, j;
    for (i = 0; i < 9; i++) for (j = -1; j <= 1; j++) s += Dot(290 + i * 38, 170 + j * (22 + i * 5), 6, 'e', 3);
    return s + T(440, 44, 'D50 = 0.2 D (Q / (√g D^2.5))^(4/3) (D / TW)', 'm sm', 4) +
      T(765, 96, 'needs 10.7-inch stone', 'k', 4) + T(765, 124, 'use class 4: 14 inch', 'g', 4) +
      Dim(260, 290, 620, 290, 'y', 5) + T(440, 314, 'apron length: 6 × D = 18 ft', 'y', 5) +
      Arrow(634, 170, 730, 170, 'b', 6) + T(765, 200, 'slower and spread out', 'b sm', 6) + T(765, 250, 'thickness: 2.2 × 14 = 31 in', 'm sm', 7);
  } };
  FIG['x-design-check'] = { h: 320, cap: 'Two floods for every structure: one to size it, one to show what happens when it is exceeded.', draw: function () {
    return crossing() + Rise('M40,196 H371 L330,260 H40 Z', 'b', 3) + L('M40,196 H371', 'b', 3) + T(50, 186, 'design flood: stays below the road', 'b sm', 4, 'start') +
      Dash('M40,138 H860', 'r', 5) + T(50, 126, 'check flood: 1% AEP', 'r sm', 5, 'start') + Flow('M400,144 H500 L566,248', 'r', 6) +
      T(700, 126, 'over the road: where does it go?', 'r sm', 7) + T(450, 302, 'One sizes the structure. The other shows the consequences.', 'k', 8);
  } };
  FIG['x-control'] = { h: 330, cap: 'The same barrel can be limited by its entrance or by what lies downstream. The higher headwater governs.', draw: function () {
    function half(dx, full) {
      var s = L('M' + (60 + dx) + ',230 H' + (130 + dx) + ' L' + (180 + dx) + ',110 H' + (290 + dx) + ' L' + (340 + dx) + ',230 H' + (420 + dx), 'e', 0) +
        Box(140 + dx, 196, 190, 30, 'k', 1) + Rise('M' + (60 + dx) + ',150 H' + (163 + dx) + ' L' + (130 + dx) + ',230 H' + (60 + dx) + ' Z', 'b', 2);
      if (full) s += Fill('M' + (140 + dx) + ',196 h190 v30 h-190 Z', 'b', 6) + Rise('M' + (319 + dx) + ',180 H' + (420 + dx) + ' V230 H' + (340 + dx) + ' Z', 'b', 6);
      else s += Flow('M' + (150 + dx) + ',218 H' + (325 + dx), 'b', 3) + L('M' + (340 + dx) + ',222 H' + (420 + dx), 'b', 3);
      return s;
    }
    return half(0, false) + T(235, 92, 'inlet control', 'y', 4) + T(235, 262, 'the entrance is the bottleneck', 'm sm', 4) + T(235, 284, 'barrel runs part full', 'm sm', 5) +
      half(420, true) + T(655, 92, 'outlet control', 'y', 7) + T(655, 262, 'barrel friction and tailwater are the bottleneck', 'm sm', 7) + T(655, 284, 'barrel runs full', 'm sm', 8) +
      T(450, 316, 'HY-8 computes both and uses the higher headwater.', 'k', 9);
  } };
  FIG['x-sequence'] = { h: 300, cap: 'The floodplain models are built in a chain. Each step changes one thing, so the last comparison shows only the project.', draw: function () {
    var names = ['Effective', 'Updated', 'Corrected effective', 'Proposed'], notes = ['FEMA\'s model, re-run as is', 'new survey or flows, if needed', 'what is really there today', 'the same, plus the project'], cs = ['m', 'k', 'b', 'y'], s = '', i, x;
    for (i = 0; i < 4; i++) {
      x = 50 + i * 205;
      s += Box(x, 90, 180, 70, cs[i], i * 2) + T(x + 90, 132, names[i], cs[i] + (i === 2 ? ' sm' : ''), i * 2) + T(x + 90, 186, notes[i], 'm sm', i * 2 + 1);
      if (i < 3) s += Arrow(x + 184, 125, x + 201, 125, 'k', i * 2 + 1);
    }
    return s + L('M550,74 V56 H755 V74', 'r', 8) + T(652, 46, 'compare these two', 'r sm', 8) + T(450, 250, 'Rise or no rise is the difference between the last two models.', 'k', 9);
  } };
  FIG['review-comments'] = { h: 330, cap: 'A comment is a question about one number or one assumption. Fix the cause, then say where the fix can be seen.', draw: function () {
    return Box(90, 50, 240, 240, 'k', 0) + L('M115,90 H305 M115,120 H305 M115,150 H220 M115,180 H305 M115,210 H290 M115,240 H270', 'm thin', 1) +
      Ring(256, 146, 26, 'r', 2) + Arrow(284, 140, 384, 112, 'r', 3) + T(396, 112, '"Tailwater is assumed. Justify."', 'r', 3, 'start') +
      T(396, 164, '1   find the cause, not just the sheet', 'k sm', 4, 'start') + T(396, 194, '2   fix it in the model', 'k sm', 5, 'start') +
      T(396, 224, '3   carry it to the report and the sheets', 'k sm', 6, 'start') + T(396, 254, '4   answer with what changed, and where', 'g sm', 7, 'start') +
      L('M290,258 l10,12 l22,-30', 'g thick', 8) + T(450, 316, 'The next review starts from your responses.', 'm sm', 8);
  } };
  FIG.glossary = { h: 340, cap: 'AEP is a chance per year, not a schedule. A 1% AEP flood can come two years running.', draw: function () {
    var p = '', i;
    for (i = 0; i <= 10; i++) p += 'M' + (100 + i * 24) + ',50 V290 M100,' + (50 + i * 24) + ' H340 ';
    return L(p, 'm thin', 0) + T(220, 316, 'a hundred equal chances', 'm sm', 1) + Dot(256, 134, 9, 'y', 2) +
      T(400, 92, '1% AEP', 'y big', 3, 'start') + T(400, 126, 'a 1 in 100 chance, every year', 'k', 4, 'start') + T(400, 160, 'not "once every 100 years"', 'r sm', 5, 'start') +
      T(400, 214, 'over 30 years:', 'm sm', 6, 'start') + T(400, 244, 'about 1 chance in 4 of seeing one', 'b', 7, 'start') + T(400, 282, 'over 50 years: about 2 chances in 5', 'b sm', 8, 'start');
  } };


  /* ---------- more second looks (round 4) ---------- */
  FIG['x-noharm'] = { h: 300, cap: 'The test every project must pass: no harm upstream, beside it, or downstream.', draw: function () {
    return L('M60,170 H390 M510,170 H840', 'b', 0) + Flow('M70,160 H380', 'b', 0) + Flow('M520,160 H830', 'b', 0) +
      Box(390, 120, 120, 100, 'y', 1) + T(450, 176, 'the project', 'y sm', 1) +
      T(190, 104, 'upstream', 'k', 2) + T(190, 130, 'no higher water', 'm sm', 3) +
      T(710, 104, 'downstream', 'k', 4) + T(710, 130, 'no more flow, and no faster', 'm sm', 5) +
      T(450, 62, 'next door', 'k', 6) + T(450, 88, 'no water pushed sideways', 'm sm', 7) +
      T(450, 270, 'Compare existing with proposed until they match again.', 'y', 8);
  } };
  FIG['x-fieldvisit'] = { h: 330, cap: 'What to look for at an existing crossing before you open any software.', draw: function () {
    return crossing() + Dash('M60,190 H300', 'b', 3) + T(60, 178, 'high-water marks and drift lines', 'b sm', 3, 'start') +
      Dot(322, 252, 5, 'e', 4) + Dot(331, 245, 5, 'e', 4) + Dot(314, 247, 4, 'e', 4) + T(220, 292, 'debris or sediment at the inlet', 'e sm', 4) +
      Dash('M572,260 Q620,292 668,260', 'r', 5) + T(690, 312, 'scour hole at the outlet', 'r sm', 5) +
      T(450, 128, 'signs the road has gone under', 'y sm', 6) + T(725, 200, 'what sits downstream?', 'm sm', 7) + T(170, 232, 'channel shape and roughness', 'm sm', 8);
  } };
  FIG['x-aep-ladder'] = { h: 320, cap: 'Floods are named by their chance in any year. The smaller the chance, the bigger the flood.', draw: function () {
    var aep = ['50%', '20%', '10%', '4%', '2%', '1%'], yr = ['2', '5', '10', '25', '50', '100'], hts = [40, 66, 92, 124, 154, 184], s = L('M80,250 H840', 'k', 0), i, x, c;
    for (i = 0; i < 6; i++) {
      x = 110 + i * 125; c = i === 5 ? 'r' : i === 4 ? 'y' : 'b';
      s += Rise('M' + x + ',250 v' + (-hts[i]) + ' h70 v' + hts[i] + ' Z', c, i + 1) + T(x + 35, 250 - hts[i] - 10, aep[i], c === 'b' ? 'k' : c, i + 1) + T(x + 35, 274, yr[i] + '-year', 'm sm', i + 1);
    }
    return s + T(700, 62, 'freeway culverts and bridges', 'y sm', 7, 'end') + T(770, 32, 'check flood', 'r sm', 7) + T(450, 306, 'Bar heights are illustrative.', 'm sm', 8);
  } };
  FIG['x-froude'] = { h: 300, cap: 'Two ways water can carry the same flow. Which one you have decides the direction of the calculation.', draw: function () {
    return L('M60,230 H420 M480,230 H840', 'e', 0) +
      Rise('M60,130 H420 V230 H60 Z', 'b', 1) + Arrow(170, 180, 250, 180, 'b', 2) + T(240, 108, 'subcritical: deep and slow', 'y', 3) + T(240, 258, 'Froude number below 1', 'm sm', 3) +
      Arrow(390, 206, 300, 206, 'g', 4) + T(240, 282, 'controlled from downstream', 'g sm', 4) +
      Rise('M480,200 H840 V230 H480 Z', 'b', 5) + Arrow(540, 184, 730, 184, 'b', 6) + T(660, 108, 'supercritical: shallow and fast', 'y', 7) + T(660, 258, 'Froude number above 1', 'm sm', 7) +
      T(660, 282, 'controlled from upstream', 'r sm', 8);
  } };
  FIG['x-manning'] = { h: 310, cap: 'Manning in one picture: area carries the flow, the wetted perimeter holds it back.', draw: function () {
    return L('M120,90 L260,230 H520 L660,90', 'e', 0) + Rise('M170,140 L260,230 H520 L610,140 Z', 'b', 1) + T(390, 192, 'A: flow area', 'b', 2) +
      L('M170,140 L260,230 H520 L610,140', 'y thick', 3) + T(390, 260, 'P: wetted perimeter', 'y', 3) +
      T(690, 124, 'R = A / P', 'k big', 4, 'start') + T(690, 154, 'hydraulic radius', 'm sm', 4, 'start') + T(690, 204, 'bigger R, less drag', 'g sm', 5, 'start') +
      T(450, 296, 'Q = (1.486 / n) × A × R^(2/3) × S^(1/2)', 'k', 6);
  } };
  FIG['x-idf-family'] = { h: 320, cap: 'Each frequency has its own curve. Rarer storms are more intense at every duration.', draw: function () {
    var bs = [40, 62, 84, 106], cs = ['m', 'b', 'y', 'r'], nm = ['50% AEP', '10% AEP', '2% AEP', '1% AEP'], s = axes(110, 260, 640, 50, 'duration', 'intensity'), i, t, p;
    for (i = 0; i < 4; i++) {
      p = '';
      for (t = 0; t <= 60; t += 3) p += (t ? ' L' : 'M') + (110 + t * 8.8).toFixed(0) + ',' + (260 - 12 * bs[i] / Math.pow(t + 10, 0.8)).toFixed(0);
      s += L(p, cs[i], i + 2) + L('M450,' + (152 - i * 24) + ' h30', cs[i], i + 2) + T(490, 157 - i * 24, nm[i], cs[i] + ' sm', i + 2, 'start');
    }
    return s + T(770, 120, 'rarer storm,', 'k', 6) + T(770, 146, 'higher curve', 'k', 6) + T(770, 200, 'each county has its own set', 'm sm', 7) + T(770, 224, 'from NOAA Atlas 14', 'm sm', 7) +
      T(375, 308, 'Shapes are illustrative.', 'm sm', 8);
  } };
  FIG['x-hyetograph'] = { h: 300, cap: 'A balanced design storm: light rain for most of the day, with the most intense burst in the middle.', draw: function () {
    var hts = [8, 10, 14, 20, 30, 52, 150, 52, 30, 20, 14, 10, 8], s = L('M120,240 H780', 'k', 0) + Dim(140, 258, 764, 258, 'm', 0) + T(452, 284, '24 hours', 'm sm', 0), i;
    for (i = 0; i < 13; i++) s += Rise('M' + (140 + i * 48) + ',240 v' + (-hts[i]) + ' h36 v' + hts[i] + ' Z', i === 6 ? 'y' : 'b', i === 6 ? 3 : 2);
    return s + T(452, 72, 'the most intense burst', 'y sm', 3) + T(250, 160, 'lighter rain before', 'm sm', 4) + T(660, 160, 'and after', 'm sm', 4) + T(452, 36, 'balanced storm', 'k', 5);
  } };
  FIG['x-runoff-c'] = { h: 320, cap: 'The runoff coefficient is the share of the rain that runs off the surface.', draw: function () {
    var s = L('M80,200 H400', 'k thick', 0) + L('M500,200 H820', 'g thick', 0), i;
    for (i = 0; i < 4; i++) s += Arrow(130 + i * 75, 70, 130 + i * 75, 150, 'b', 1) + Arrow(540 + i * 80, 70, 540 + i * 80, 150, 'b', 1);
    s += Arrow(100, 186, 380, 186, 'b thick', 2) + T(240, 240, 'pavement: almost all of it runs off', 'k sm', 3) + T(240, 266, 'C is close to 1', 'y', 3);
    for (i = 0; i < 3; i++) s += Arrow(580 + i * 80, 208, 580 + i * 80, 250, 'e', 4);
    return s + Arrow(520, 186, 610, 186, 'b', 5) + T(660, 280, 'grass: much of it soaks in', 'g sm', 6) + T(660, 306, 'C is small', 'y', 6) + T(450, 40, 'the same rain on two surfaces', 'k', 7);
  } };
  FIG['x-development'] = { h: 320, cap: 'More pavement changes the whole hydrograph: a higher peak, sooner, with more volume.', draw: function () {
    return axes(100, 260, 700, 50, 'time', 'flow') +
      L('M100,260 C260,260 300,170 420,170 C540,170 600,260 700,260', 'g', 2) + T(604, 204, 'before the project', 'g sm', 2, 'start') +
      L('M100,260 C200,260 220,80 300,80 C380,80 440,260 620,260', 'r', 4) + T(336, 68, 'after: higher, sooner, more volume', 'r sm', 4, 'start') +
      T(800, 120, 'more pavement,', 'k sm', 5) + T(800, 144, 'faster runoff', 'k sm', 5) + Arrow(412, 160, 318, 96, 'y', 6) +
      T(800, 196, 'a peak alone', 'y sm', 7) + T(800, 218, 'misses the rest', 'y sm', 7);
  } };
  FIG['x-flanking'] = { h: 300, cap: 'Flanking inlets back up the sag inlet and limit how far a pond can spread if it clogs.', draw: function () {
    return L('M60,80 Q450,300 840,80', 'k', 0) + L('M410,194 V226 H490 V194', 'y', 1) + T(450, 250, 'sag inlet', 'y sm', 1) +
      L('M426,200 l48,20 m0,-20 l-48,20', 'r', 3) + T(450, 274, 'suppose it clogs', 'r sm', 3) +
      Rise('M215,150 Q450,230 685,150 Z', 'b', 4) + L('M215,150 H685', 'b', 4) +
      L('M243,170 V196 H283 V170 M617,170 V196 H657 V170', 'g', 5) + T(263, 222, 'flanking inlet', 'g sm', 5) + T(637, 222, 'flanking inlet', 'g sm', 5) +
      T(450, 44, 'The flanking inlets take over.', 'k', 6) + T(450, 70, 'They catch the flow before it reaches the low point.', 'm sm', 7);
  } };
  FIG['x-manhole-spacing'] = { h: 300, cap: 'The larger the pipe, the farther apart access holes may be.', draw: function () {
    var rows = [['12 to 24 in', 300], ['27 to 36 in', 375], ['39 to 54 in', 450], ['60 in and larger', 900]], s = T(450, 36, 'Maximum access hole spacing', 'k', 0), i, y, w;
    for (i = 0; i < 4; i++) {
      y = 62 + i * 48; w = rows[i][1] * 0.52;
      s += T(285, y + 20, rows[i][0], 'k sm', i + 1, 'end') + Fill('M300,' + y + ' h' + w + ' v28 h' + (-w) + ' Z', 'b', i + 1) + T(312 + w, y + 20, rows[i][1] + ' ft', 'y', i + 1, 'start');
    }
    return s + T(450, 280, 'Crews clean the pipe from these, so the limit follows what they can reach.', 'm sm', 5);
  } };
  FIG['x-surcharge'] = { h: 320, cap: 'When the hydraulic grade line rises above the gutter, the inlet stops taking water and starts giving it back.', draw: function () {
    return L('M60,110 H400 M460,110 H840', 'e', 0) + L('M400,110 V250 H460 V110', 'k', 1) + L('M60,200 H400 M60,240 H400 M460,200 H840 M460,240 H840', 'k', 1) +
      L('M60,150 L400,160 M460,165 L840,180', 'g', 2) + T(70, 140, 'HGL below the gutter: water goes in', 'g sm', 2, 'start') +
      L('M60,66 L400,82 M460,88 L840,104', 'r', 4) + T(640, 72, 'HGL above the gutter', 'r sm', 4) +
      Rise('M406,110 V86 H454 V110 Z', 'b', 5) + Arrow(430, 82, 430, 48, 'b', 5) + T(430, 34, 'water comes out', 'r', 6) +
      T(450, 296, 'Fix it downstream first: bigger pipe, fewer losses, or a lower tailwater.', 'k sm', 7);
  } };
  FIG['x-shear-classes'] = { h: 300, cap: 'Permissible shear for grass linings, from the manual. Put your ditch on the same scale.', draw: function () {
    var cl = ['A', 'B', 'C', 'D', 'E'], v = [3.70, 2.10, 1.00, 0.60, 0.35], s = T(450, 30, 'What grass can take, in lb/ft²', 'k', 0), i, y, w;
    for (i = 0; i < 5; i++) {
      y = 52 + i * 40; w = v[i] * 120;
      s += T(245, y + 19, 'class ' + cl[i], 'k sm', i + 1, 'end') + Fill('M260,' + y + ' h' + w + ' v26 h' + (-w) + ' Z', 'g', i + 1) + T(Math.max(272 + w, 366), y + 19, v[i].toFixed(2), 'g', i + 1, 'start') +
        T(Math.max(330 + w, 424), y + 19, v[i] > 0.77 ? 'holds' : 'fails', (v[i] > 0.77 ? 'g' : 'r') + ' sm', 7, 'start');
    }
    return s + Dash('M352,44 V258', 'r', 6) + T(352, 282, 'the ditch example: 0.77', 'r sm', 6);
  } };
  FIG['x-pond-outlet'] = { h: 320, cap: 'A detention outlet works in stages: a small opening for frequent storms, a riser for big ones, a spillway for the rest.', draw: function () {
    return L('M60,90 L200,250 H840', 'e', 0) + L('M640,250 L690,110 H760 L810,250', 'e', 0) + T(725, 98, 'embankment', 'e sm', 0) +
      L('M560,250 V130 H600 V250', 'k', 1) + Dash('M600,238 H850', 'k', 1) +
      Dot(560, 236, 5, 'g', 2) + T(546, 240, 'small opening: frequent storms', 'g sm', 2, 'end') +
      Rise('M156,200 H560 V250 H200 Z', 'b', 3) + Rise('M95,130 H560 V200 H156 Z', 'b', 4) + T(330, 170, 'big storms rise to the riser and spill in', 'b sm', 5) +
      Dash('M78,110 H690', 'r', 6) + T(330, 100, 'beyond that: over a protected spillway', 'r sm', 6) +
      T(450, 300, 'Each storm you check needs its own way out.', 'k', 8) + Arrow(812, 228, 856, 228, 'b', 7);
  } };
  FIG['x-performance-curve'] = { h: 320, cap: 'A performance curve shows headwater for every flow, including the flood that tops the road.', draw: function () {
    return axes(110, 260, 640, 50, 'flow', 'headwater') + L('M110,250 C260,235 380,190 470,110 C520,96 580,90 640,86', 'b', 2) +
      Dash('M110,110 H640', 'e', 3) + T(200, 100, 'road', 'e sm', 3, 'start') +
      Dash('M110,150 H640', 'y', 4) + T(650, 155, 'allowable headwater', 'y sm', 4, 'start') +
      Dash('M419,260 V150', 'g', 5) + Dot(419, 150, 6, 'g', 5) + T(419, 284, 'the most it can take', 'g sm', 5) +
      Dot(470, 110, 6, 'r', 6) + T(484, 72, 'the road overtops and the curve flattens', 'r sm', 6, 'start') +
      T(770, 220, 'one curve answers', 'k sm', 7) + T(770, 242, 'every "what if"', 'k sm', 7);
  } };
  FIG['x-scour'] = { h: 340, cap: 'Scour has parts that add up: the whole bed lowers, and each pier and abutment digs its own hole.', draw: function () {
    return L('M60,120 H140 L220,230 H680 L760,120 H840', 'e', 0) + L('M80,90 H820', 'k thick', 0) + L('M360,90 V230 M540,90 V230', 'k thick', 1) +
      Fill('M176,170 H724 L680,230 H220 Z', 'b', 2) + T(450, 152, 'faster flow', 'b sm', 2) +
      Dash('M220,230 Q450,266 680,230', 'r', 3) + T(450, 306, 'contraction scour: the whole bed lowers', 'r sm', 3) +
      Dash('M328,238 Q360,292 392,238 M508,238 Q540,292 572,238', 'y', 5) + T(450, 70, 'pier scour: a hole at each pier', 'y sm', 5) +
      Dash('M196,200 Q214,262 262,238 M704,200 Q686,262 638,238', 'g', 6) + T(136, 262, 'abutment scour', 'g sm', 6) + T(450, 332, 'Foundations go below the total.', 'k', 7);
  } };
  FIG['x-lowchord'] = { h: 290, cap: 'Freeboard is the gap between design high water and the underside of the bridge.', draw: function () {
    return Box(120, 70, 660, 34, 'k', 0) + T(450, 58, 'bridge deck and beams', 'm sm', 0) + T(792, 110, 'low chord', 'k sm', 1, 'start') +
      Rise('M60,170 H840 V240 H60 Z', 'b', 2) + L('M60,170 H840', 'b', 2) + T(130, 160, 'design high water', 'b sm', 2, 'start') +
      Dim(450, 104, 450, 170, 'y', 3) + T(464, 142, 'freeboard', 'y', 3, 'start') +
      L('M590,165 h70', 'e thick', 4) + T(672, 158, 'room for drift to pass', 'e sm', 4, 'start') +
      T(450, 272, 'More where the stream carries debris. Ask the district for its number.', 'm sm', 5);
  } };
  FIG['x-xs-nvalues'] = { h: 320, cap: 'A cross section is three channels side by side. HEC-RAS computes each and adds them.', draw: function () {
    return L('M60,90 L180,150 H330 L390,240 H510 L570,150 H740 L840,90', 'e', 0) +
      Dot(330, 150, 6, 'r', 1) + Dot(570, 150, 6, 'r', 1) + T(330, 100, 'bank station', 'r sm', 1) + T(570, 100, 'bank station', 'r sm', 1) +
      Rise('M120,120 H790 L740,150 H570 L510,240 H390 L330,150 H180 Z', 'b', 2) + Dash('M330,108 V150 M570,108 V150', 'k', 3) +
      T(450, 196, 'channel', 'k', 4) + T(450, 220, 'lower n', 'm sm', 4) +
      T(240, 186, 'left overbank', 'k sm', 5) + T(240, 208, 'rougher: higher n', 'm sm', 5) + T(670, 186, 'right overbank', 'k sm', 5) + T(670, 208, 'rougher: higher n', 'm sm', 5) +
      T(450, 296, 'Bank stations and n values move the answer more than almost anything else.', 'k sm', 6);
  } };
  FIG['x-plan-profile'] = { h: 340, cap: 'A storm drain sheet shows the same system twice: from above and from the side.', draw: function () {
    return Box(100, 30, 700, 272, 'k', 0) + L('M100,160 H800', 'm thin', 0) +
      T(116, 54, 'PLAN', 'm sm', 1, 'start') + L('M130,80 H770 M130,124 H770', 'k', 1) + Dot(250, 80, 6, 'y', 2) + Dot(450, 80, 6, 'y', 2) + Dot(650, 80, 6, 'y', 2) +
      L('M250,80 V102 M450,80 V102 M650,80 V102', 'b', 3) + Dash('M250,102 H770', 'b', 3) +
      T(116, 184, 'PROFILE', 'm sm', 4, 'start') + L('M130,200 H770', 'e', 4) + L('M250,240 L770,268 M250,256 L770,284', 'k', 4) +
      L('M250,214 L770,246', 'y', 5) + T(520, 222, 'HGL', 'y sm', 5) + Dash('M250,106 V238 M450,106 V249 M650,106 V260', 'm', 6) +
      T(450, 326, 'Every structure lines up in both views, with the same numbers as the model.', 'm sm', 7);
  } };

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
  STORY.plans = [[1, 'The model is where the numbers are born.'], [3, 'The report explains them.'], [5, 'The plan sheets build them.'], [8, 'The same flows, elevations and sizes must appear in all three. Pick ten and trace them.']];
  STORY.report = [[1, 'Start with what you were asked to do, and the criteria.'], [3, 'Then the data you used: survey, rainfall, earlier models.'], [5, 'Say what you assumed. Reviewers look here first.'], [7, 'Show what you found, existing against proposed.'], [9, 'End with what you decided, and why.'], [10, 'It is signed and sealed, and written for someone who never saw the site.']];
  STORY.qaqc = [[1, 'The designer finishes the calculations.'], [3, 'A second engineer, who did not do the work, checks them.'], [4, 'Everything goes over: calculations, model and sheets.'], [5, 'Comments come back.'], [6, 'Each one gets a fix, and a note saying where to see it.'], [8, 'The checker confirms the fixes and signs with initials and a date.']];


  var MORE_STORY = {
    'x-rational': [[1, 'Rainfall intensity against storm duration.'], [3, 'Short storms are intense. Long storms are gentler. The county\'s coefficients draw this curve.'], [6, 'Enter at the time of concentration and read off the intensity.'], [8, 'Never enter below 10 minutes.'], [11, 'Multiply by the runoff coefficient and the area. That is the peak flow.']],
    'x-tc': [[0, 'Water starts at the divide, the farthest point from the outlet.'], [1, 'First it runs as a thin sheet over the ground. Kerby\'s equation times this part.'], [3, 'Then it collects in a channel. Kirpich\'s equation times that part.'], [5, 'Each equation gives minutes.'], [7, 'Add them. That is the time of concentration at the design point.']],
    'x-cn': [[1, 'Eight inches of rain falls on the watershed.'], [3, 'The first half inch never runs off. It wets leaves and fills puddles.'], [4, 'While it rains, more soaks into the soil. The curve number sets how much.'], [7, 'What is left is runoff: 5.63 inches.'], [8, 'One equation does all of that.']],
    'x-spread': [[1, 'A curb, and a lane sloping toward it.'], [2, 'Gutter flow fills the wedge against the curb.'], [4, 'Spread is how far the water reaches into the lane.'], [5, 'Depth at the curb is spread times cross slope.'], [7, 'The limit depends on the road: the whole outer lane, or half of it.'], [9, 'The same water passes on one road and fails on another.']],
    'x-ongrade': [[0, 'A curb on a slope, seen from above.'], [2, 'Gutter flow arrives along the curb.'], [3, 'A 10-ft opening in the curb.'], [6, 'Water turns into it, but only the part nearest the curb makes the turn in time.'], [7, 'The rest carries on to the next inlet. That is bypass.'], [8, 'Catching all of it would take almost 30 ft of opening.']],
    'x-sag': [[0, 'The low point of a sag curve.'], [1, 'Water arrives from both directions and has nowhere else to go.'], [2, 'One inlet at the bottom must take all of it.'], [4, 'Water ponds until it is deep enough to push the flow over the lip, like a weir.'], [5, 'The weir equation gives that depth.'], [7, 'Depth over cross slope gives spread. A longer inlet lowers both.']],
    'x-pipe': [[2, 'A 24-inch pipe flowing full has a fixed area and hydraulic radius.'], [3, 'Manning turns those and the slope into a capacity.'], [5, 'The design flow is smaller, so the size works.'], [7, 'Run the equation backwards with the real flow and you get the friction slope: how fast the HGL climbs.']],
    'x-ditch': [[1, 'A grass ditch with a 4-ft bottom and 4 to 1 sides.'], [2, 'Manning gives the depth that carries 40 cfs on this grade.'], [4, 'Depth gives area, and area gives velocity.'], [5, 'Deeper, steeper water drags harder on the bed. That drag is shear stress.'], [8, 'Compare it with what the grass can take.']],
    'x-culvert-size': [[0, 'The road embankment, seen from upstream.'], [1, 'The water may rise 8 ft above the culvert flow line and no more.'], [3, 'The push on the opening is the head, measured here to the middle of the barrel.'], [5, 'The orifice equation turns flow and head into an area. One box falls short.'], [7, 'Two boxes give room to spare, and a velocity to check.']],
    'x-outlet': [[2, 'A 36-inch pipe running full at 60 cfs.'], [4, 'Flow over area gives the speed of the water leaving the pipe.'], [7, 'On the manual\'s scale, 8.5 fps is under the 12 fps it calls excessive.'], [8, 'But bare soil gives way at far lower speeds.'], [9, 'So the outlet still gets protection.']],
    'x-clark': [[1, 'Start with one inch of runoff over the whole basin, all at once.'], [3, 'First move: translation. The runoff simply arrives, nearest ground first. It is all there by the time of concentration.'], [4, 'Second move: pass that through a reservoir that stands for all the storage in the basin.'], [6, 'What comes out is lower and later, with a long tail. That is the Clark unit hydrograph.'], [7, 'A larger storage coefficient R flattens it more.'], [8, 'The arithmetic is one line, repeated every time step.']],
    'x-detention': [[1, 'Flow against time at the outfall.'], [2, 'After the project, runoff peaks at 80 cfs.'], [3, 'Downstream can take 50 cfs, the existing peak.'], [5, 'While more comes in than goes out, the difference has to wait somewhere. That area is the storage.'], [8, 'For a first estimate, treat it as a triangle.']],
    'x-backwater': [[0, 'A flood moving down a wide floodplain, seen from above.'], [1, 'The road fill blocks it except at the bridge.'], [2, 'All of the flow squeezes through the opening and spreads out again.'], [4, 'Half the area means twice the speed.'], [5, 'Speed costs energy. The velocity head measures it in feet of water.'], [7, 'The extra energy comes from the water rising upstream. That rise is backwater.']],
    'x-riprap': [[1, 'A pipe outlet, seen from above.'], [2, 'The apron flares so the jet can spread.'], [3, 'It is covered in rock heavy enough that the jet cannot move it.'], [4, 'HEC-14 gives the stone size from flow, pipe size and tailwater. Round up to a standard class.'], [5, 'The class sets the apron length.'], [7, 'It also sets how thick the rock layer must be.']],
    'x-design-check': [[2, 'A road over a culvert.'], [4, 'The design flood sets the size. It must pass with the water below the road.'], [5, 'The check flood is bigger: the 1% AEP.'], [7, 'It may go over the road. You show where it goes and what it touches.'], [8, 'One flood sizes the structure. The other shows the consequences.']],
    'x-control': [[2, 'The same culvert, drawn twice.'], [3, 'Sometimes the entrance cannot take water as fast as the barrel could carry it.'], [5, 'That is inlet control. Only the entrance shape and the headwater matter.'], [6, 'Other times the barrel is full and the water downstream pushes back.'], [8, 'That is outlet control. Length, roughness and tailwater all count.'], [9, 'You cannot tell which by looking, so both are computed and the higher headwater governs.']],
    'x-sequence': [[1, 'Start by re-running FEMA\'s own model and matching its published answers.'], [3, 'Bring in better survey or flows if the old ones are out of date.'], [5, 'Correct it to show what is really on the ground today. This is your baseline.'], [7, 'Copy the baseline and add only the project.'], [9, 'The difference between the last two is the project\'s effect.']],
    'review-comments': [[1, 'A submittal comes back from review.'], [3, 'Each mark is a question about one number or one assumption.'], [4, 'Find what caused it. One cause often explains several comments.'], [6, 'Fix the model first, then everything that copies from it.'], [8, 'Then answer plainly: what changed, and where to see it.']],
    glossary: [[1, 'Picture one year as a hundred equally likely squares.'], [3, 'A 1% AEP flood has one chance in a hundred of being exceeded in any single year.'], [5, 'It does not arrive on a schedule.'], [8, 'Over the life of a road the chances add up quickly.']]
  };
  Object.keys(MORE_STORY).forEach(function (k) { STORY[k] = MORE_STORY[k]; });

  var STORY4 = {
    'x-noharm': [[1, 'A project sits on a stream.'], [3, 'Upstream, it must not raise the water on anyone.'], [5, 'Downstream, it must not send more water, or send it faster.'], [7, 'Beside it, it must not push water onto a neighbor.'], [8, 'The comparison runs until proposed and existing match again.']],
    'x-fieldvisit': [[2, 'An existing crossing. Walk it before you model it.'], [3, 'Drift lines and stains show how high the water has been.'], [5, 'Debris at the inlet and a hole at the outlet show how it really performs.'], [6, 'Ask the maintenance office whether the road has gone under.'], [8, 'Note the channel and what sits downstream. The model will need both.']],
    'x-aep-ladder': [[0, 'Floods are named by their chance of being exceeded in a year.'], [3, 'A 50% flood is the old 2-year flood. A 10% flood is the 10-year.'], [6, 'The rarer the flood, the bigger it is.'], [7, 'The road class picks one of these to design for. The 1% flood is always checked.'], [8, 'The table in Design criteria gives the frequency for each kind of facility.']],
    'x-froude': [[1, 'Deep, slow water.'], [3, 'This is subcritical flow. Most Texas streams run this way.'], [4, 'What happens downstream backs up and sets the level, so you compute from downstream up.'], [6, 'Shallow, fast water.'], [8, 'This is supercritical flow. It cannot feel what is downstream, so control comes from upstream.']],
    'x-manning': [[1, 'Water in a channel.'], [2, 'The area of water is what carries the flow.'], [3, 'The wetted perimeter is where the water rubs on the channel.'], [5, 'Their ratio, the hydraulic radius, says how much water there is for each foot of drag.'], [6, 'Manning ties it together with slope and roughness.']],
    'x-idf-family': [[1, 'Intensity against duration.'], [2, 'A storm with a 50% chance each year follows the lowest curve.'], [5, 'Rarer storms sit higher at every duration.'], [7, 'Atlas 14 gives each county its own family, as three coefficients per frequency.'], [8, 'Pick the curve for your design frequency, then enter at the time of concentration.']],
    'x-hyetograph': [[0, 'A design storm spread over 24 hours.'], [2, 'Rain is not steady. For most of the day it is light.'], [3, 'The most intense burst sits in the middle.'], [5, 'This is the balanced pattern TxDOT prefers for hydrograph work. Bar heights here are illustrative.']],
    'x-runoff-c': [[1, 'The same rain falls on two surfaces.'], [3, 'On pavement nearly all of it runs off. C is close to 1.'], [4, 'On grass much of it soaks in.'], [6, 'Less reaches the gutter, so C is small.'], [7, 'A drainage area with both gets one area-weighted C.']],
    'x-development': [[1, 'Flow against time at an outfall.'], [2, 'Before the project the hydrograph is low and slow.'], [4, 'More pavement makes it peak higher and sooner, with more total volume.'], [6, 'The peak moves up and to the left.'], [7, 'A peak-only method cannot show timing or volume. That is why storage needs a hydrograph.']],
    'x-flanking': [[1, 'One inlet at the bottom of a sag.'], [3, 'Debris collects at low points. Suppose it clogs.'], [4, 'Water ponds and spreads up both grades.'], [5, 'Flanking inlets sit a short way up on each side.'], [7, 'They pick up the flow before it reaches the low point, so the pond stops growing.']],
    'x-manhole-spacing': [[0, 'Crews clean pipes from access holes, so spacing has a limit.'], [2, 'Small pipes: 300 to 375 ft.'], [3, 'Mid-size pipes: 450 ft.'], [4, 'A 60-inch pipe or larger can go 900 ft.'], [5, 'Check the spacing once the layout is set.']],
    'x-surcharge': [[1, 'An inlet on a street, with the pipe below.'], [2, 'When the hydraulic grade line is below the gutter, water drops in.'], [4, 'Raise the tailwater or add losses and the line climbs.'], [6, 'Above the gutter, the inlet becomes a fountain.'], [7, 'The cause is nearly always downstream of where it shows up.']],
    'x-shear-classes': [[0, 'How much drag grass can take before it pulls out.'], [2, 'Tall dense grass, class A, takes the most.'], [5, 'Short thin grass, class E, takes very little.'], [6, 'Put the shear from your ditch on the same scale.'], [7, 'Every class that reaches past the line holds. The rest need a stronger lining.']],
    'x-pond-outlet': [[1, 'A pond with a riser and an outlet pipe under the embankment.'], [2, 'A small low opening lets frequent storms out slowly.'], [3, 'They pond a little and drain down.'], [5, 'Big storms rise to the top of the riser and spill in.'], [6, 'Anything larger must leave over a protected spillway, not over the embankment.'], [8, 'The outlet is designed stage by stage, one storm at a time.']],
    'x-performance-curve': [[1, 'Headwater against flow for one culvert.'], [2, 'More flow needs more headwater, and the curve steepens.'], [4, 'The allowable headwater caps it.'], [5, 'Where the curve meets the cap is the most flow the culvert can take.'], [6, 'When water reaches the road it spills over, and the curve flattens.'], [7, 'Build this curve for existing and proposed and compare them.']],
    'x-scour': [[1, 'A bridge over a stream, with two piers.'], [2, 'In a flood the water speeds up through the opening.'], [3, 'Faster water lowers the whole bed across the opening.'], [5, 'Each pier stirs up its own deeper hole.'], [6, 'So does each abutment.'], [7, 'The depths add. Foundations must reach below the total.']],
    'x-lowchord': [[1, 'The underside of the bridge is the low chord.'], [2, 'Design high water must not touch it.'], [3, 'The gap between them is freeboard.'], [4, 'It gives floating drift room to pass.'], [5, 'The manual gives no single number. Debris-prone streams get more.']],
    'x-xs-nvalues': [[0, 'A cross section: a channel with a floodplain on each side.'], [1, 'Bank stations mark where the channel ends and the overbanks begin.'], [2, 'In a flood the water covers all three parts.'], [4, 'The channel is deep and fairly smooth.'], [5, 'The overbanks are shallow and rough, so they carry less than their width suggests.'], [6, 'Get the bank stations and n values right before anything else.']],
    'x-plan-profile': [[1, 'The top half of the sheet is the plan: the road from above.'], [2, 'Inlets sit on the curb line.'], [3, 'Laterals and the trunk line carry the flow away.'], [4, 'The bottom half is the profile: the same pipe from the side.'], [5, 'The hydraulic grade line is drawn on it.'], [7, 'Stations line up between the two, and every number matches the model.']]
  };
  Object.keys(STORY4).forEach(function (k) { STORY[k] = STORY4[k]; });
  /* second drawings shown lower on a topic page */
  var EXTRA = {
    overview: ['x-noharm'], scoping: ['x-fieldvisit'], criteria: ['x-aep-ladder', 'x-design-check'], basics: ['x-manning', 'x-froude'],
    rainfall: ['x-idf-family', 'x-hyetograph'], rational: ['x-runoff-c'], hydrograph: ['x-development'], inlets: ['x-flanking'],
    'storm-drain': ['x-surcharge', 'x-manhole-spacing'], ditches: ['x-shear-classes'], detention: ['x-pond-outlet'],
    culverts: ['x-control', 'x-performance-curve'], bridges: ['x-lowchord', 'x-scour'], 'hecras-1d': ['x-xs-nvalues'], fema: ['x-sequence'], plans: ['x-plan-profile']
  };

  function svg(id) {
    var f = FIG[id];
    if (!f) return null;
    return { width: W, height: f.h, caption: f.cap, body: f.draw(), story: STORY[id] || null };
  }
  var all = Object.keys(FIG);
  var api = { svg: svg, ids: all.filter(function (k) { return k.indexOf('x-') !== 0; }), all: all, extra: EXTRA };
  root.GuideFigures = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
