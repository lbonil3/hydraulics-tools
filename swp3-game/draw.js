/* SW3P Designer - chalk drawing: the plan sheet (terrain, contours), control symbols, and the
 * field-guide sketches. Looks only; every rule lives in sim.js. Browser only (canvas + SVG strings).
 */
(function (root) {
  'use strict';
  var P = root.SWP3Plan;
  var TAU = Math.PI * 2;

  // One color per idea, same hand as the rest of the suite: blue = water, yellow = your plan, green = held, red = failed.
  var PAL = {
    dark: { board: '#1c1e22', ink: '#ece6d8', muted: '#a8a294', blue: '#58c4dd', yellow: '#f4d345', green: '#83c167', red: '#fc6255', earth: '#c29a6c', orange: '#ff9f5a', road: '#9a9da6', mud: '#b9793a' },
    light: { board: '#f5f4ef', ink: '#24272c', muted: '#666257', blue: '#1c758a', yellow: '#a26b00', green: '#3f7a2a', red: '#c23a2e', earth: '#8b5e34', orange: '#c2621b', road: '#5d6068', mud: '#8a4f1c' }
  };
  function palette() { return PAL[document.documentElement.getAttribute('data-ht-scheme') === 'dark' ? 'dark' : 'light']; }

  function rng(seed) { var s = (seed >>> 0) || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  function rgba(hex, a) { var n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }

  // A hand-drawn line: slightly wavy, never ruler straight. r() keeps the wobble the same every frame.
  function wline(ctx, x0, y0, x1, y1, r, amp) {
    var len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / 14)), nx = -(y1 - y0) / (len || 1), ny = (x1 - x0) / (len || 1);
    amp = amp == null ? 0.7 : amp;
    ctx.moveTo(x0, y0);
    for (var k = 1; k <= n; k++) { var t = k / n, o = k === n ? 0 : (r() - 0.5) * 2 * amp; ctx.lineTo(x0 + (x1 - x0) * t + nx * o, y0 + (y1 - y0) * t + ny * o); }
  }
  function seg(ctx, x0, y0, x1, y1, r, amp) { ctx.beginPath(); wline(ctx, x0, y0, x1, y1, r, amp); ctx.stroke(); }
  function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]); ctx.stroke(); }
  function dot(ctx, x, y, rad) { ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); }
  function ring(ctx, x, y, rad) { ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.stroke(); }
  function rrect(ctx, x, y, w, h, rad) { ctx.beginPath(); ctx.moveTo(x + rad, y); ctx.arcTo(x + w, y, x + w, y + h, rad); ctx.arcTo(x + w, y + h, x, y + h, rad); ctx.arcTo(x, y + h, x, y, rad); ctx.arcTo(x, y, x + w, y, rad); ctx.closePath(); }

  var grain = null;
  function grainPattern(ctx) {
    if (!grain) {
      grain = document.createElement('canvas'); grain.width = grain.height = 160;
      var g = grain.getContext('2d'), r = rng(77), im = g.createImageData(160, 160);
      for (var k = 0; k < 160 * 160; k++) { var v = r(); im.data[4 * k + 3] = v > 0.86 ? 150 : v > 0.7 ? 46 : 0; }
      g.putImageData(im, 0, 0);
    }
    return ctx.createPattern(grain, 'repeat');
  }

  var isRoad = function (t) { return t === 'R' || t === 'I'; }, isWater = function (t) { return t === 'C' || t === 'W'; }, isSoil = function (t) { return t === 'S' || t === 'A'; };

  // ---- the plan sheet: everything that does not move. Drawn once per site / zoom / theme into its own canvas. ----
  // o: { s: px per tile, dpr, dir (flow directions), labels: bool }
  function terrain(cv, L, o) {
    var W = L.W, H = L.H, s = o.s, dpr = o.dpr || 1, pal = palette(), dark = pal === PAL.dark, x, y, i, r = rng(4242 + (L.id || 0) * 31);
    cv.width = Math.round(W * s * dpr); cv.height = Math.round(H * s * dpr);
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W * s, H * s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function T(xx, yy) { return xx < 0 || yy < 0 || xx >= W || yy >= H ? null : L.types[yy * W + xx]; }

    // 1. washes
    var wash = { G: [pal.green, dark ? 0.13 : 0.16], S: [pal.earth, dark ? 0.30 : 0.26], A: [pal.earth, dark ? 0.30 : 0.26], R: [pal.road, dark ? 0.30 : 0.26], I: [pal.road, dark ? 0.30 : 0.26], D: [pal.earth, 0.2], C: [pal.blue, dark ? 0.26 : 0.22], W: [pal.blue, 0.2] };
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var w = wash[L.types[y * W + x]] || wash.G; ctx.fillStyle = rgba(w[0], w[1]); ctx.fillRect(x * s, y * s, s + 0.5, s + 0.5); }

    // 2. relief: soft light from the north-west so slopes read at a glance
    var hs = document.createElement('canvas'); hs.width = W; hs.height = H;
    var hctx = hs.getContext('2d'), im = hctx.createImageData(W, H), lz = 1.2, ln = Math.hypot(1, 1, lz), flat = lz / ln;
    function hh(xx, yy) { xx = Math.max(0, Math.min(W - 1, xx)); yy = Math.max(0, Math.min(H - 1, yy)); return L.heights[yy * W + xx]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var gx = (hh(x + 1, y) - hh(x - 1, y)) / 100, gy = (hh(x, y + 1) - hh(x, y - 1)) / 100, nn = Math.hypot(gx, gy, 1);
      var lum = ((gx + gy) / nn + lz / nn) / ln - flat, a = Math.max(-0.24, Math.min(0.24, lum * 1.5)), q = 4 * (y * W + x), c = a > 0 ? 255 : 0;
      im.data[q] = im.data[q + 1] = im.data[q + 2] = c; im.data[q + 3] = Math.round(Math.abs(a) * (dark ? 255 : 200) * (a > 0 && dark ? 0.6 : 1));
    }
    hctx.putImageData(im, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(hs, 0, 0, W, H, 0, 0, W * s, H * s);

    // 3. textures
    // bare soil: diagonal hatch, the plan-sheet sign for disturbed ground
    ctx.save(); ctx.beginPath();
    for (i = 0; i < W * H; i++) if (isSoil(L.types[i]) || L.types[i] === 'W') ctx.rect((i % W) * s, ((i / W) | 0) * s, s, s);
    ctx.clip(); ctx.strokeStyle = rgba(pal.earth, dark ? 0.42 : 0.5); ctx.lineWidth = 1;
    var gap = Math.max(7, s / 3.4);
    for (var d0 = -H * s; d0 < W * s; d0 += gap) seg(ctx, d0, 0, d0 + H * s, H * s, r, 0.5);
    ctx.restore();
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var ty = L.types[y * W + x], px = x * s, py = y * s, k;
      if (ty === 'G') { // grass tufts
        ctx.strokeStyle = rgba(pal.green, dark ? 0.55 : 0.65); ctx.lineWidth = 1.1;
        for (k = 0; k < 2; k++) { var tx = px + (0.15 + 0.7 * r()) * s, tyy = py + (0.25 + 0.65 * r()) * s, u = s * 0.085; poly(ctx, [tx - u, tyy - u * 1.2, tx, tyy, tx, tyy - u * 1.7]); poly(ctx, [tx, tyy, tx + u, tyy - u * 1.2]); }
      } else if (isWater(ty)) { // ripples
        ctx.strokeStyle = rgba(pal.blue, 0.6); ctx.lineWidth = 1.1;
        for (k = 0; k < 2; k++) { var wx = px + (0.1 + 0.45 * r()) * s, wy = py + (0.25 + 0.25 * k + 0.2 * r()) * s, wl = s * 0.3; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + wl * 0.25, wy - 3, wx + wl * 0.5, wy); ctx.quadraticCurveTo(wx + wl * 0.75, wy + 3, wx + wl, wy); ctx.stroke(); }
      }
    }

    // faint 50 ft grid so squares can be counted
    if (s >= 14) { ctx.strokeStyle = rgba(pal.ink, dark ? 0.07 : 0.08); ctx.lineWidth = 1; ctx.beginPath(); for (x = 1; x < W; x++) { ctx.moveTo(x * s + 0.5, 0); ctx.lineTo(x * s + 0.5, H * s); } for (y = 1; y < H; y++) { ctx.moveTo(0, y * s + 0.5); ctx.lineTo(W * s, y * s + 0.5); } ctx.stroke(); }

    // 4. contours
    var cs = P.contours(L), every = Math.max(1, Math.ceil(cs.length / 6)), labels = [];
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W * s, H * s); ctx.clip();
    cs.forEach(function (c, ci) {
      var strong = ci % every === 0;
      ctx.strokeStyle = rgba(pal.ink, strong ? (dark ? 0.42 : 0.5) : (dark ? 0.2 : 0.26)); ctx.lineWidth = strong ? 1.3 : 0.9;
      c.lines.forEach(function (ln0) {
        var l = P.smooth(P.smooth(ln0)); ctx.beginPath(); ctx.moveTo(l[0] * s, l[1] * s);
        for (var q = 2; q < l.length; q += 2) ctx.lineTo(l[q] * s, l[q + 1] * s);
        ctx.stroke();
        if (strong && l.length >= 12) { // label near a third of the way along, where it is inside the sheet
          var m = (Math.floor(l.length / 2 * (0.3 + 0.4 * r())) | 0) * 2, lx = l[m], ly = l[m + 1];
          if (lx > 0.8 && ly > 0.6 && lx < W - 0.8 && ly < H - 0.6) labels.push([lx * s, ly * s, c.z]);
        }
      });
    });
    ctx.restore();

    // 5. linework: roads, ditch, banks, limits of disturbance
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      ty = L.types[y * W + x]; px = x * s; py = y * s; i = y * W + x;
      var n = T(x, y - 1), e = T(x + 1, y), so = T(x, y + 1), we = T(x - 1, y);
      if (isRoad(ty)) {
        ctx.strokeStyle = rgba(pal.ink, 0.75); ctx.lineWidth = 1.5; ctx.setLineDash([]);
        if (n && !isRoad(n)) seg(ctx, px, py, px + s, py, r); if (so && !isRoad(so)) seg(ctx, px, py + s, px + s, py + s, r);
        if (we && !isRoad(we)) seg(ctx, px, py, px, py + s, r); if (e && !isRoad(e)) seg(ctx, px + s, py, px + s, py + s, r);
        ctx.strokeStyle = rgba(pal.yellow, 0.85); ctx.lineWidth = 1.3; ctx.setLineDash([s * 0.22, s * 0.2]);
        var hrun = isRoad(we) || isRoad(e), vrun = isRoad(n) || isRoad(so);
        if (isRoad(so) && !isRoad(n) && hrun) { ctx.beginPath(); ctx.moveTo(px, py + s); ctx.lineTo(px + s, py + s); ctx.stroke(); }
        else if (isRoad(e) && !isRoad(we) && vrun && !hrun) { ctx.beginPath(); ctx.moveTo(px + s, py); ctx.lineTo(px + s, py + s); ctx.stroke(); }
        else if (isRoad(e) && !isRoad(we) && vrun && !isRoad(T(x - 1, y)) && !(isRoad(so) && !isRoad(n))) { ctx.beginPath(); ctx.moveTo(px + s, py); ctx.lineTo(px + s, py + s); ctx.stroke(); }
        else if (hrun && !isRoad(n) && !isRoad(so)) { ctx.beginPath(); ctx.moveTo(px, py + s / 2); ctx.lineTo(px + s, py + s / 2); ctx.stroke(); }
        else if (vrun && !isRoad(we) && !isRoad(e)) { ctx.beginPath(); ctx.moveTo(px + s / 2, py); ctx.lineTo(px + s / 2, py + s); ctx.stroke(); }
        ctx.setLineDash([]);
      }
      if (ty === 'I') { // storm inlet: a grate
        ctx.strokeStyle = pal.blue; ctx.lineWidth = 1.6; rrect(ctx, px + s * 0.24, py + s * 0.3, s * 0.52, s * 0.4, 2); ctx.stroke();
        ctx.lineWidth = 1.1; for (k = 1; k <= 3; k++) { ctx.beginPath(); ctx.moveTo(px + s * (0.24 + 0.13 * k), py + s * 0.34); ctx.lineTo(px + s * (0.24 + 0.13 * k), py + s * 0.66); ctx.stroke(); }
      }
      if (ty === 'D') { // ditch flow line with a chevron pointing downstream
        var dj = o.dir ? o.dir[i] : -1, ed = P.edgeOf(i, dj, W), ddx = ed < 0 ? 0 : P.DX[ed], ddy = ed < 0 ? 1 : P.DY[ed], cx = px + s / 2, cy = py + s / 2;
        ctx.strokeStyle = rgba(pal.blue, 0.9); ctx.lineWidth = 1.4; ctx.setLineDash([s * 0.22, s * 0.1, 2, s * 0.1]);
        ctx.beginPath(); ctx.moveTo(cx - ddx * s / 2, cy - ddy * s / 2); ctx.lineTo(cx + ddx * s / 2, cy + ddy * s / 2); ctx.stroke(); ctx.setLineDash([]);
        var u2 = s * 0.14; poly(ctx, [cx - ddy * u2 - ddx * u2 * 0.4, cy + ddx * u2 - ddy * u2 * 0.4, cx + ddx * u2 * 0.9, cy + ddy * u2 * 0.9, cx + ddy * u2 - ddx * u2 * 0.4, cy - ddx * u2 - ddy * u2 * 0.4]);
        ctx.strokeStyle = rgba(pal.earth, 0.8); ctx.lineWidth = 1.1; // ditch banks
        if (ddy) { seg(ctx, px + s * 0.12, py, px + s * 0.12, py + s, r); seg(ctx, px + s * 0.88, py, px + s * 0.88, py + s, r); } else { seg(ctx, px, py + s * 0.12, px + s, py + s * 0.12, r); seg(ctx, px, py + s * 0.88, px + s, py + s * 0.88, r); }
      }
      if (ty === 'A') { // where trucks leave
        ctx.strokeStyle = pal.orange; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.strokeRect(px + s * 0.1, py + s * 0.1, s * 0.8, s * 0.8); ctx.setLineDash([]);
        ctx.lineWidth = 1.3; poly(ctx, [px + s * 0.5, py + s * 0.27, px + s * 0.5, py + s * 0.73]); poly(ctx, [px + s * 0.4, py + s * 0.38, px + s * 0.5, py + s * 0.27, px + s * 0.6, py + s * 0.38]); poly(ctx, [px + s * 0.4, py + s * 0.62, px + s * 0.5, py + s * 0.73, px + s * 0.6, py + s * 0.62]);
      }
      if (ty === 'W') { ctx.strokeStyle = pal.red; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]); ctx.strokeRect(px + s * 0.08, py + s * 0.08, s * 0.84, s * 0.84); ctx.setLineDash([]); }
      // boundaries (drawn once, on the north and west sides, plus the sheet edge)
      [[n, px, py, px + s, py], [we, px, py, px, py + s]].forEach(function (b) {
        var o2 = b[0]; if (!o2) return;
        if (isWater(ty) !== isWater(o2)) { ctx.strokeStyle = pal.blue; ctx.lineWidth = 1.8; ctx.setLineDash([]); seg(ctx, b[1], b[2], b[3], b[4], r, 1.1); }
        else if ((isSoil(ty) || ty === 'W') !== (isSoil(o2) || o2 === 'W') && !isWater(ty)) { ctx.strokeStyle = rgba(pal.ink, 0.8); ctx.lineWidth = 1.3; ctx.setLineDash([7, 5]); seg(ctx, b[1], b[2], b[3], b[4], r, 0.6); ctx.setLineDash([]); }
      });
    }
    // labels
    if (o.labels !== false && s >= 22) {
      ctx.font = 'italic ' + Math.max(10, Math.min(13, s * 0.3)) + 'px "Latin Modern Roman","CMU Serif","STIX Two Text",Cambria,Georgia,serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      labels.forEach(function (lb) { var tw = ctx.measureText(lb[2]).width + 6; ctx.clearRect(lb[0] - tw / 2, lb[1] - 6, tw, 12); ctx.fillStyle = rgba(pal.ink, 0.7); ctx.fillText(lb[2], lb[0], lb[1] + 0.5); });
      var names = { S: 'bare soil', C: 'creek', D: 'ditch', R: 'road', W: 'work in water', I: 'inlet', A: 'truck access' }, done = {};
      ctx.textAlign = 'left'; ctx.font = 'italic ' + Math.max(11, Math.min(15, s * 0.36)) + 'px "Latin Modern Roman","CMU Serif","STIX Two Text",Cambria,Georgia,serif';
      for (i = 0; i < W * H; i++) { ty = L.types[i]; if (!names[ty] || done[ty]) continue; x = i % W; y = (i / W) | 0;
        if (ty === 'I' || ty === 'A' || ty === 'W') { if (y < 1) continue; done[ty] = 1; ctx.fillStyle = ty === 'A' ? pal.orange : ty === 'W' ? pal.red : pal.blue; ctx.textAlign = 'center'; ctx.fillText(names[ty], Math.max(40, Math.min(W * s - 40, (x + (ty === 'W' ? 1.5 : 0.5)) * s)), (y + (ty === 'W' ? 1.3 : -0.22)) * s); ctx.textAlign = 'left'; continue; }
        if (ty === 'D' && y < 1 && T(x, y + 1) === 'D') { done[ty] = 1; ctx.save(); ctx.translate((x + 0.5) * s, 6); ctx.rotate(Math.PI / 2); ctx.fillStyle = pal.blue; ctx.fillText(names[ty], 0, -s * 0.62); ctx.restore(); continue; }
        if (T(x + 1, y) !== ty || T(x + 2, y) !== ty) continue;
        done[ty] = 1; ctx.fillStyle = ty === 'S' ? rgba(pal.earth, 1) : ty === 'C' ? pal.blue : rgba(pal.ink, 0.75);
        ctx.fillText(names[ty], x * s + 7, y * s + s * 0.5);
      }
    }
    // 6. chalk grain: knock tiny specks out of everything so it reads as chalk, not vector
    ctx.save(); ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = dark ? 0.3 : 0.22; ctx.fillStyle = grainPattern(ctx); ctx.fillRect(0, 0, W * s, H * s); ctx.restore();
    // sheet frame
    ctx.strokeStyle = rgba(pal.ink, 0.55); ctx.lineWidth = 1.2; ctx.strokeRect(0.6, 0.6, W * s - 1.2, H * s - 1.2);
  }

  // ---- control symbols, drawn every frame on top of the sheet ----
  // o: { pal, edge (0..3 side the water leaves by), p (0..1 draw-in), color (override), age, count, links [N,E,S,W], pipe: [[x,y],...] px, ghost }
  function control(ctx, type, x, y, s, o) {
    var pal = o.pal, col = o.color || pal.yellow, p = o.p == null ? 1 : o.p, r = rng(type.charCodeAt(0) * 131 + Math.round(x * 7 + y * 13)), cx = x + s / 2, cy = y + s / 2, k;
    var ed = o.edge == null || o.edge < 0 ? 2 : o.edge, fx = P.DX[ed], fy = P.DY[ed]; // unit vector downstream
    ctx.save(); ctx.globalAlpha = (o.ghost ? 0.55 : 1) * Math.min(1, p * 1.4); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    ctx.strokeStyle = col; ctx.fillStyle = col;
    if (type === 'fence') { // a line across the flow with posts
      var ex = cx + fx * s * 0.44, ey = cy + fy * s * 0.44, hx = -fy * s / 2 * p, hy = fx * s / 2 * p;
      ctx.lineWidth = Math.max(2, s * 0.07); seg(ctx, ex - hx, ey - hy, ex + hx, ey + hy, r, 0.8);
      ctx.lineWidth = 1.4; for (k = -1; k <= 1; k++) { var qx = ex + (-fy) * k * s * 0.33, qy = ey + fx * k * s * 0.33; if (Math.abs(k) * 0.33 <= p / 2 + 0.01) { poly(ctx, [qx - fx * s * 0.1, qy - fy * s * 0.1, qx + fx * s * 0.04, qy + fy * s * 0.04]); } }
    } else if (type === 'dam') { // rocks across the ditch
      ctx.lineWidth = 1.4; ctx.strokeStyle = col; ctx.fillStyle = rgba(pal.ink, 0.25);
      for (k = 0; k < 7; k++) { var a = (k - 3) / 3 * 0.36, jx = (r() - 0.5) * s * 0.12, rad = s * (0.07 + 0.04 * r()); if (k / 7 > p) break; ctx.beginPath(); ctx.arc(cx - fy * a * s + fx * jx, cy + fx * a * s + fy * jx, rad, 0, TAU); ctx.fill(); ctx.stroke(); }
    } else if (type === 'inlet') { // log ring around the grate
      ctx.lineWidth = Math.max(3, s * 0.11); rrect(ctx, x + s * 0.12, y + s * 0.18, s * 0.76, s * 0.64, s * 0.16); ctx.stroke();
      ctx.strokeStyle = rgba(pal.board, 0.7); ctx.lineWidth = 1; for (k = 0; k < 5; k++) { var lx = x + s * (0.24 + 0.13 * k); poly(ctx, [lx, y + s * 0.14, lx, y + s * 0.22]); poly(ctx, [lx, y + s * 0.78, lx, y + s * 0.86]); }
    } else if (type === 'exit') { // rock pad
      ctx.lineWidth = 1.8; rrect(ctx, x + s * 0.08, y + s * 0.08, s * 0.84, s * 0.84, 3); ctx.stroke();
      ctx.fillStyle = rgba(pal.ink, 0.8); for (k = 0; k < 16 * p; k++) dot(ctx, x + s * (0.16 + 0.68 * r()), y + s * (0.16 + 0.68 * r()), Math.max(1.1, s * 0.035));
    } else if (type === 'seed') { // sprouts; greener as it grows in
      var age = o.age || 0; ctx.fillStyle = rgba(pal.green, 0.08 + 0.09 * Math.min(2, age)); ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
      ctx.strokeStyle = pal.green; ctx.lineWidth = 1.3;
      for (k = 0; k < (5 + 3 * Math.min(2, age)) * p; k++) { var sx = x + s * (0.12 + 0.76 * r()), sy = y + s * (0.3 + 0.6 * r()), u = s * (0.07 + 0.025 * Math.min(2, age)); poly(ctx, [sx - u, sy - u * 1.3, sx, sy, sx + u, sy - u * 1.3]); }
    } else if (type === 'basin') { // pond
      ctx.fillStyle = rgba(pal.blue, 0.32); rrect(ctx, x + s * 0.08, y + s * 0.1, s * 0.84, s * 0.8, s * 0.2); ctx.fill(); ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = rgba(pal.blue, 0.9); ctx.lineWidth = 1.1; rrect(ctx, x + s * 0.22, y + s * 0.24, s * 0.56, s * 0.52, s * 0.14); ctx.stroke();
      var cnt = o.count || 1; ctx.fillStyle = col; for (k = 0; k < cnt; k++) dot(ctx, cx + (k - (cnt - 1) / 2) * s * 0.16, cy, Math.max(2, s * 0.05));
    } else if (type === 'washout') { // lined pit
      ctx.lineWidth = 1.8; ctx.strokeRect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6); ctx.fillStyle = rgba(pal.ink, 0.22); ctx.fillRect(x + s * 0.2, y + s * 0.2, s * 0.6, s * 0.6);
      ctx.fillStyle = col; ctx.font = '600 ' + Math.max(8, s * 0.26) + 'px Barlow,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CW', cx, cy + 1);
    } else if (type === 'dike') { // ridge across the slope, hachures on the downhill side
      var dx0 = -fy * s / 2 * p, dy0 = fx * s / 2 * p; ctx.lineWidth = Math.max(3, s * 0.1); seg(ctx, cx - dx0, cy - dy0, cx + dx0, cy + dy0, r, 0.9);
      ctx.lineWidth = 1.3; for (k = -2; k <= 2; k++) { var hx2 = cx + (-fy) * k * s * 0.2, hy2 = cy + fx * k * s * 0.2; if (Math.abs(k) * 0.2 <= p / 2 + 0.01) poly(ctx, [hx2 + fx * s * 0.08, hy2 + fy * s * 0.08, hx2 + fx * s * 0.2, hy2 + fy * s * 0.2]); }
    } else if (type === 'blanket') { // mesh
      ctx.save(); ctx.beginPath(); ctx.rect(x + s * 0.05, y + s * 0.05, s * 0.9 * p, s * 0.9); ctx.clip(); ctx.lineWidth = 1; ctx.strokeStyle = rgba(col, 0.85);
      for (k = -4; k <= 8; k++) { var g = k * s / 4.5; poly(ctx, [x + g, y, x + g + s, y + s]); poly(ctx, [x + g + s, y, x + g, y + s]); }
      ctx.restore(); ctx.lineWidth = 1.4; ctx.strokeRect(x + s * 0.05, y + s * 0.05, s * 0.9, s * 0.9);
    } else if (type === 'psd') { // pipe down the slope
      var pts = o.pipe && o.pipe.length > 1 ? o.pipe : [[cx, cy], [cx + fx * s * 0.45, cy + fy * s * 0.45]];
      ctx.lineWidth = Math.max(5, s * 0.2); ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); var upto = Math.max(1, Math.ceil((pts.length - 1) * p)); for (k = 1; k <= upto; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
      ctx.lineWidth = Math.max(2, s * 0.09); ctx.strokeStyle = pal.board; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (k = 1; k <= upto; k++) ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.fillStyle = pal.board; ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], s * 0.17, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (type === 'apron') { // riprap
      ctx.lineWidth = 1.3; ctx.fillStyle = rgba(pal.ink, 0.22);
      for (k = 0; k < 9 * p; k++) { ctx.beginPath(); ctx.arc(x + s * (0.2 + 0.6 * r()), y + s * (0.2 + 0.6 * r()), s * (0.07 + 0.05 * r()), 0, TAU); ctx.fill(); ctx.stroke(); }
    } else if (type === 'curtain') { // floats on a line, tied to whatever is next to it
      var lk = o.links || [0, 0, 0, 0], anyL = lk[0] || lk[1] || lk[2] || lk[3]; if (!anyL) lk = [0, 1, 0, 1];
      ctx.lineWidth = 1.6;
      for (k = 0; k < 4; k++) if (lk[k]) { var tx2 = cx + P.DX[k] * s / 2, ty2 = cy + P.DY[k] * s / 2; poly(ctx, [cx, cy, tx2, ty2]); dot(ctx, cx + P.DX[k] * s * 0.28, cy + P.DY[k] * s * 0.28, Math.max(2.2, s * 0.075)); }
      dot(ctx, cx, cy, Math.max(2.6, s * 0.095));
    }
    ctx.restore();
  }
  // green tick / red cross after the storm
  function badge(ctx, x, y, s, ok, pal, t) {
    var rad = Math.max(6, Math.min(10, s * 0.2)), bx = x + s - rad * 0.9, by = y + rad * 0.9, pulse = ok ? 0 : (Math.sin(t / 260) + 1) * 1.6;
    ctx.save(); ctx.lineCap = 'round';
    if (!ok) { ctx.strokeStyle = rgba(pal.red, 0.45); ctx.lineWidth = 2; ring(ctx, bx, by, rad + 2 + pulse); }
    ctx.fillStyle = ok ? pal.green : pal.red; dot(ctx, bx, by, rad);
    ctx.strokeStyle = pal.board; ctx.lineWidth = 2;
    if (ok) poly(ctx, [bx - rad * 0.45, by + rad * 0.05, bx - rad * 0.1, by + rad * 0.4, bx + rad * 0.5, by - rad * 0.35]);
    else { poly(ctx, [bx - rad * 0.38, by - rad * 0.38, bx + rad * 0.38, by + rad * 0.38]); poly(ctx, [bx + rad * 0.38, by - rad * 0.38, bx - rad * 0.38, by + rad * 0.38]); }
    ctx.restore();
  }
  function arrow(ctx, x0, y0, x1, y1, head) {
    var a = Math.atan2(y1 - y0, x1 - x0); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    ctx.moveTo(x1 - head * Math.cos(a - 0.5), y1 - head * Math.sin(a - 0.5)); ctx.lineTo(x1, y1); ctx.lineTo(x1 - head * Math.cos(a + 0.5), y1 - head * Math.sin(a + 0.5)); ctx.stroke();
  }

  // ---- toolbox icons: the plan symbol of each control, small ----
  function svg(vb, body, cls) { return '<svg class="' + (cls || 'sk') + '" viewBox="' + vb + '" aria-hidden="true" focusable="false">' + body + '</svg>'; }
  var ICONS = {
    fence: '<path class="y w3" d="M4 22h24"/><path class="y" d="M8 22v-7M16 22v-7M24 22v-7"/><path class="b" d="M10 6v7m-2.5-2.5L10 13l2.5-2.5M22 6v7m-2.5-2.5L22 13l2.5-2.5"/>',
    exit: '<rect class="y" x="5" y="7" width="22" height="18" rx="2"/><g class="dots"><circle cx="10" cy="12" r="1.3"/><circle cx="16" cy="11" r="1.3"/><circle cx="22" cy="13" r="1.3"/><circle cx="12" cy="17" r="1.3"/><circle cx="19" cy="18" r="1.3"/><circle cx="9" cy="21" r="1.3"/><circle cx="15" cy="22" r="1.3"/><circle cx="23" cy="21" r="1.3"/></g>',
    dam: '<path class="b dash" d="M16 3v26"/><g class="y fillk"><circle cx="7" cy="16" r="3"/><circle cx="13" cy="15" r="3.4"/><circle cx="19.5" cy="17" r="3.2"/><circle cx="26" cy="16" r="2.8"/></g>',
    inlet: '<rect class="y w3" x="5" y="8" width="22" height="16" rx="5"/><rect class="b" x="11" y="12.5" width="10" height="7" rx="1"/><path class="b" d="M14.3 13v6M17.7 13v6"/>',
    washout: '<rect class="y fillk" x="7" y="7" width="18" height="18"/><text class="ty" x="16" y="20" text-anchor="middle" font-size="9.5">CW</text>',
    basin: '<rect class="y fillb" x="4" y="7" width="24" height="18" rx="6"/><rect class="b" x="9" y="11.5" width="14" height="9" rx="4"/>',
    seed: '<g class="g"><path d="M6 13l3 5 3-5M15 9l3 5 3-5M20 19l3 5 3-5M8 22l2.5 4 2.5-4"/></g>',
    dike: '<path class="y w4" d="M4 14h24"/><path class="y" d="M7 17v4M12 17v4M17 17v4M22 17v4M27 17v4"/><path class="b" d="M10 3v6m0 0c0 3 4 3 9 3h6m-3-2.5l3 2.5-3 2.5"/>',
    psd: '<path class="y w5" d="M9 8l14 16"/><path class="k w2" d="M9 8l14 16"/><circle class="y fillbd" cx="9" cy="8" r="4.5"/>',
    apron: '<g class="y fillk"><circle cx="9" cy="12" r="3.2"/><circle cx="17" cy="9" r="3"/><circle cx="23.500" cy="14" r="3.4"/><circle cx="13" cy="19" r="3.4"/><circle cx="21" cy="22" r="3"/><circle cx="8" cy="24" r="2.6"/></g>',
    blanket: '<rect class="y" x="5" y="5" width="22" height="22"/><path class="y thin" d="M5 12l15-7M5 20l22-11M8 27l19-10M17 27l10-5M5 13l14 14M5 6l21 21M13 5l14 14M21 5l6 6M5 21l6 6"/>',
    curtain: '<path class="y" d="M3 16h26"/><g class="yfill"><circle cx="6" cy="16" r="2.8"/><circle cx="13" cy="16" r="2.8"/><circle cx="20" cy="16" r="2.8"/><circle cx="27" cy="16" r="2.8"/></g><path class="b" d="M4 24q3-3 6 0t6 0 6 0 6 0"/>',
    erase: '<path class="k" d="M7 21l10-12 8 6-9 11h-5z"/><path class="k" d="M12 15l8 6M9 27h16"/>',
    read: '<circle class="k" cx="14" cy="14" r="7.5"/><path class="k w3" d="M20 20l7 7"/><path class="b" d="M11 14h6m-2.500-2.500L17 14l-2.500 2.500"/>',
    raise: '<path class="k" d="M4 24c6 0 7-14 12-14s6 14 12 14"/><path class="y" d="M16 22V12m-3 3l3-3 3 3"/>',
    lower: '<path class="k" d="M4 10c6 0 7 14 12 14s6-14 12-14"/><path class="y" d="M16 8v10m-3-3l3 3 3-3"/>',
    'p:S': '<rect class="e fille" x="5" y="5" width="22" height="22"/><path class="e thin" d="M5 13l8-8M5 21l16-16M7 27L27 7M15 27l12-12M23 27l4-4"/>',
    'p:G': '<rect class="g fillg" x="5" y="5" width="22" height="22"/><path class="g" d="M10 14l2 4 2-4M18 12l2 4 2-4M13 22l2 4 2-4"/>',
    'p:D': '<path class="e" d="M9 3v26M23 3v26"/><path class="b dash" d="M16 3v26"/>',
    'p:R': '<rect class="k fillk" x="8" y="3" width="16" height="26"/><path class="y dash" d="M16 4v24"/>',
    'p:C': '<rect class="b fillb" x="4" y="7" width="24" height="18"/><path class="b" d="M7 13q3-3 6 0t6 0 6 0M7 19q3-3 6 0t6 0 6 0"/>',
    'p:I': '<rect class="b" x="6" y="9" width="20" height="14" rx="2"/><path class="b" d="M11 10v12M16 10v12M21 10v12"/>',
    'p:A': '<rect class="o dash" x="5" y="5" width="22" height="22"/><path class="o" d="M16 9v14m-3-11l3-3 3 3m-6 8l3 3 3-3"/>'
  };
  function icon(id) { return svg('0 0 32 32', ICONS[id] || '', 'ic'); }

  // ---- field-guide sketches: how each control is built, as a chalk cross-section ----
  function T(x, y, s, cls, anchor) { return '<text x="' + x + '" y="' + y + '" class="' + (cls || 'tm') + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') + '>' + s + '</text>'; }
  var SKETCH = {
    fence: '<path class="b fillb" d="M72 78h75v9.400z"/><path class="e fille" d="M108 82.500l39-3v8z"/><path class="e w2" d="M8 70L232 98"/><path class="k w3" d="M150 36v76"/><path class="y w2" d="M146 40v57h-12"/>' +
      '<path class="b" d="M16 52l36 5m-8-5l8 5-9 3"/>' + T(16, 44, 'sheet flow', 'tb') + T(140, 34, 'fabric on the uphill side', 'ty', 'end') + T(104, 74, 'pool', 'tb') + T(236, 122, 'post set 18 in. deep', 'tm', 'end') + T(128, 112, 'fabric toe buried', 'tm', 'end'),
    exit: '<path class="k w2" d="M8 92h162"/><rect class="k fillk" x="170" y="85" width="62" height="7"/><g class="y fillk"><ellipse cx="30" cy="86" rx="9" ry="6"/><ellipse cx="49" cy="87" rx="9" ry="5"/><ellipse cx="68" cy="86" rx="9" ry="6"/><ellipse cx="87" cy="87" rx="9" ry="5"/><ellipse cx="106" cy="86" rx="9" ry="6"/><ellipse cx="125" cy="87" rx="9" ry="5"/><ellipse cx="144" cy="86" rx="9" ry="6"/><ellipse cx="161" cy="87" rx="7" ry="5"/></g>' +
      '<circle class="k w2" cx="140" cy="62" r="18"/><circle class="k" cx="140" cy="62" r="6"/><g class="mud"><circle cx="112" cy="70" r="2.500"/><circle cx="104" cy="76" r="2"/><circle cx="118" cy="78" r="2"/><circle cx="98" cy="68" r="1.800"/></g>' +
      '<path class="y" d="M22 108h144m-6-4l6 4-6 4M28 104l-6 4 6 4"/>' + T(94, 124, '50 ft or longer', 'ty', 'middle') + T(176, 66, 'public road') + T(176, 78, 'stays clean') + T(14, 34, '8 in. of crushed rock') + T(14, 46, 'knocks the mud off'),
    dam: '<path class="b fillb" d="M8 37h58l-10 20-48-13z"/><path class="b fillb" d="M90 66h86l-10 20.300z"/><path class="e w2" d="M8 44L232 104"/><path class="y fillk w2" d="M56 57l10-20h10l12 28.500z"/><path class="y fillk w2" d="M166 86.300l10-20.300h10l12 29z"/>' +
      '<path class="y" d="M71 24h110m-6-4l6 4-6 4M77 20l-6 4 6 4"/><path class="k" d="M206 66v28m-3-28h6m-6 28h6"/>' + T(126, 15, 'spacing = dam height ÷ ditch slope', 'ty', 'middle') + T(212, 84, '18 in.') + T(128, 62, 'pool reaches back to the next dam', 'tb', 'middle') + T(60, 118, 'ditch falls this way', 'tm'),
    inlet: '<rect class="k fillk" x="14" y="20" width="212" height="90"/><rect class="b w2" x="92" y="48" width="56" height="34" rx="3"/><path class="b" d="M106 50v30M120 50v30M134 50v30"/><rect class="y w4" x="74" y="34" width="92" height="62" rx="16"/>' +
      '<path class="b" d="M30 65h34m-7-5l7 5-7 5M210 65h-34m7-5l-7 5 7 5M120 122v-18"/>' + T(120, 16, 'erosion control logs all the way round', 'ty', 'middle') + T(24, 104, 'up to 5 acres') + T(170, 104, 'storm inlet', 'tb'),
    washout: '<path class="e w2" d="M8 60h52l10 36h56l10-36h96"/><path class="y w2" d="M56 56l14 40h56l14-40"/><path class="k fillk" d="M72 78h52l-4 16H76z"/><path class="b" d="M196 78q6-6 12 0t12 0 12 0M196 90q6-6 12 0t12 0 12 0"/>' +
      '<path class="y" d="M146 46h46m-6-4l6 4-6 4M152 42l-6 4 6 4"/>' + T(169, 38, '50 ft or more', 'ty', 'middle') + T(98, 116, 'lined pit: washwater stays here', 'tm', 'middle') + T(214, 70, 'water', 'tb', 'middle'),
    basin: '<path class="e w2" d="M8 46l40 8 24 46h78l22-46 16-14 16 14 14 46h14"/><path class="b fillb" d="M56 68h108l-14 30H72z"/><path class="k w2" d="M150 98V52h34v50"/><path class="k" d="M146 52h8"/>' +
      '<path class="b" d="M14 30l30 14m-9-1l9 1-5-8"/>' + T(110, 86, '3,600 cf per acre', 'ty', 'middle') + T(112, 118, 'sediment settles to the bottom', 'tm', 'middle') + T(196, 30, 'berm') + T(118, 44, 'riser outlet'),
    seed: '<path class="e w2" d="M8 92h224"/><path class="e thin" d="M20 92l-6 8M44 92l-6 8M68 92l-6 8M92 92l-6 8M116 92l-6 8M140 92l-6 8M164 92l-6 8M188 92l-6 8M212 92l-6 8"/><path class="k" d="M18 88l12-3M38 87l12 2M62 88l12-3M150 88l12-2M176 87l12 2M204 88l12-3"/>' +
      '<g class="g w2"><path d="M96 92V70m0 8l-8-8m8 12l8-9"/><path d="M120 92V60m0 10l-9-9m9 15l9-10"/><path d="M142 92V74m0 6l-7-7m7 10l7-8"/></g>' + T(34, 76, 'straw mulch now') + T(120, 48, 'grass cover later', 'tg', 'middle') + T(120, 118, 'start within 14 days after work stops', 'ty', 'middle'),
    dike: '<path class="e w2" d="M8 30l92 36q14-22 30 2l102 40"/><path class="y w2" d="M100 66q14-22 30 2"/><path class="b" d="M22 20l56 22m-9-1l9 1-5-8"/><path class="b" d="M90 50q-10 20-34 38m2-9l-2 9 9-2"/>' +
      '<path class="e thin" d="M150 76l-6 8M172 84l-6 8M194 93l-6 8M216 101l-6 8"/>' + T(26, 14, 'clean water from uphill', 'tb') + T(140, 44, 'dike, 18 in. or higher', 'ty') + T(18, 104, 'turned aside, around the work', 'tb') + T(150, 122, 'bare soil stays drier'),
    blanket: '<path class="e w2" d="M8 26h60l110 78h54"/><path class="y w2" d="M70 22l108 77"/><path class="y thin" d="M82 26l-5 8M96 36l-5 8M110 46l-5 8M124 56l-5 8M138 66l-5 8M152 76l-5 8M166 86l-5 8"/><path class="k" d="M88 28v12M132 59v12M170 86v12"/>' +
      '<g class="g"><path d="M104 44l-2-9m2 5l5-6M146 74l-2-9m2 5l5-6"/></g>' + T(124, 34, 'blanket over the seed', 'ty') + T(124, 48, 'stapled down', 'tm') + T(20, 76, 'steeper than 3:1') + T(20, 90, 'seed alone washes off'),
    psd: '<path class="e w2" d="M8 30h78l92 70h54"/><path class="y w5" d="M70 28h18l92 70"/><path class="kb w2" d="M70 28h18l92 70"/><path class="e w2" d="M50 30q8-14 18 0"/><g class="k fillk"><circle cx="186" cy="103" r="6"/><circle cx="198" cy="105" r="5"/><circle cx="210" cy="103" r="6"/></g>' +
      '<path class="b" d="M14 20h34m-7-5l7 5-7 5"/>' + T(14, 12, 'collected flow', 'tb') + T(130, 46, 'pipe carries it down', 'ty') + T(150, 124, 'riprap at the outlet', 'tm') + T(20, 62, 'up to 5 acres'),
    apron: '<path class="y w5" d="M10 44h74"/><path class="kb w2" d="M10 44h74"/><path class="e w2" d="M8 62h224"/><g class="k fillk"><circle cx="98" cy="56" r="8"/><circle cx="116" cy="58" r="7"/><circle cx="132" cy="56" r="8"/><circle cx="150" cy="58" r="7"/><circle cx="166" cy="56" r="8"/><circle cx="182" cy="58" r="6"/><circle cx="107" cy="70" r="6"/><circle cx="141" cy="70" r="6"/><circle cx="174" cy="70" r="6"/></g>' +
      '<path class="b" d="M88 44q14 0 22 6"/><path class="y" d="M90 92h100m-6-4l6 4-6 4M96 88l-6 4 6 4"/>' + T(140, 108, '6 pipe diameters long, 3 wide', 'ty', 'middle') + T(14, 30, 'pipe slope drain') + T(140, 30, 'rock breaks the jet', 'tm'),
    curtain: '<path class="b w2" d="M8 40q8-6 16 0t16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0 16 0"/><path class="e w2" d="M8 112q60-8 112-4t112 6"/><circle class="yfill" cx="128" cy="38" r="9"/><path class="y w2" d="M128 47v50"/><path class="k dash" d="M122 98h12"/><path class="k" d="M128 47l40 62m-6-2l6 2-1-7"/>' +
      '<g class="mud"><circle cx="40" cy="62" r="3"/><circle cx="62" cy="80" r="3"/><circle cx="84" cy="60" r="3"/><circle cx="102" cy="84" r="3"/><circle cx="50" cy="94" r="3"/><circle cx="96" cy="70" r="2.500"/><circle cx="74" cy="98" r="2.500"/></g>' +
      T(64, 28, 'muddy side', 'te', 'middle') + T(190, 28, 'clear water', 'tb', 'middle') + T(122, 60, 'skirt', 'tm', 'end') + T(176, 102, 'anchor') + T(120, 126, 'current 5 ft/s or less, ends tied to the bank', 'ty', 'middle')
  };
  function sketch(id) { return svg('0 0 240 130', SKETCH[id] || '', 'sk'); }

  root.SWP3Draw = { PAL: PAL, palette: palette, rgba: rgba, rng: rng, terrain: terrain, control: control, badge: badge, arrow: arrow, dot: dot, ring: ring, poly: poly, rrect: rrect, icon: icon, sketch: sketch, ICONS: ICONS, SKETCH: SKETCH };
})(this);
