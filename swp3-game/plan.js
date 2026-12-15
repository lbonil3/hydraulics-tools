/* SW3P Designer - pure plan-sheet geometry (no DOM, node-testable).
 * The game draws the site as a plan sheet: contour lines, flow arrows and drainage areas.
 * World units are tiles: tile (x, y) covers [x, x+1] x [y, y+1]; its height sits at the centre. North is up.
 */
(function (root) {
  'use strict';
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0]; // N E S W (same order as sim.js)

  // ---- contours ----
  // Contour interval that gives a readable sheet: at most `target` lines across the relief.
  function niceInterval(range, target) {
    var c = [0.5, 1, 2, 5, 10, 20, 50], t = target || 14;
    for (var k = 0; k < c.length; k++) if (range / c[k] <= t) return c[k];
    return 100;
  }
  // Heights at tile centres, padded one node all round by straight-line extrapolation so lines reach the sheet edge.
  // Node (gx, gy), gx in 0..W+1, sits at world (gx - 0.5, gy - 0.5).
  function field(L) {
    var W = L.W, H = L.H, GW = W + 2, GH = H + 2, f = new Array(GW * GH), x, y;
    function h(xx, yy) { return L.heights[yy * W + xx]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) f[(y + 1) * GW + x + 1] = h(x, y);
    for (y = 0; y < H; y++) {
      f[(y + 1) * GW] = W > 1 ? 2 * h(0, y) - h(1, y) : h(0, y);
      f[(y + 1) * GW + W + 1] = W > 1 ? 2 * h(W - 1, y) - h(W - 2, y) : h(W - 1, y);
    }
    for (x = 0; x < GW; x++) {
      f[x] = H > 1 ? 2 * f[GW + x] - f[2 * GW + x] : f[GW + x];
      f[(H + 1) * GW + x] = H > 1 ? 2 * f[H * GW + x] - f[(H - 1) * GW + x] : f[H * GW + x];
    }
    return { f: f, GW: GW, GH: GH };
  }
  // Marching squares. Returns [{ z, index, lines: [[x0, y0, x1, y1, ...], ...] }], world (tile) coordinates.
  function contours(L, interval) {
    var F = field(L), f = F.f, GW = F.GW, GH = F.GH, lo = Infinity, hi = -Infinity, k;
    for (k = 0; k < L.heights.length; k++) { lo = Math.min(lo, L.heights[k]); hi = Math.max(hi, L.heights[k]); }
    interval = interval || niceInterval(hi - lo);
    var out = [], z0 = Math.ceil(lo / interval) * interval, guard = 0;
    for (var z = z0; z <= hi + 1e-9 && guard++ < 400; z += interval) {
      var zz = z + 1e-5, segs = []; // nudge: a node exactly on the level counts as below it
      for (var gy = 0; gy < GH - 1; gy++) for (var gx = 0; gx < GW - 1; gx++) {
        var a = f[gy * GW + gx], b = f[gy * GW + gx + 1], c = f[(gy + 1) * GW + gx + 1], d = f[(gy + 1) * GW + gx];
        var idx = (a > zz ? 8 : 0) | (b > zz ? 4 : 0) | (c > zz ? 2 : 0) | (d > zz ? 1 : 0);
        if (idx === 0 || idx === 15) continue;
        var x0 = gx - 0.5, y0 = gy - 0.5;
        var T = [x0 + (zz - a) / (b - a), y0], R = [x0 + 1, y0 + (zz - b) / (c - b)], B = [x0 + (zz - d) / (c - d), y0 + 1], Lf = [x0, y0 + (zz - a) / (d - a)];
        var mid = (a + b + c + d) / 4 > zz;
        switch (idx) {
          case 1: case 14: segs.push([Lf, B]); break;
          case 2: case 13: segs.push([B, R]); break;
          case 3: case 12: segs.push([Lf, R]); break;
          case 4: case 11: segs.push([T, R]); break;
          case 6: case 9: segs.push([T, B]); break;
          case 7: case 8: segs.push([Lf, T]); break;
          case 5: if (mid) { segs.push([Lf, T]); segs.push([B, R]); } else { segs.push([Lf, B]); segs.push([T, R]); } break;
          case 10: if (mid) { segs.push([Lf, B]); segs.push([T, R]); } else { segs.push([Lf, T]); segs.push([B, R]); } break;
        }
      }
      if (segs.length) out.push({ z: Math.round(z * 100) / 100, index: Math.abs(Math.round(z / interval) % 5) === 0, lines: chain(segs) });
    }
    return out;
  }
  // Join loose segments end to end into polylines.
  function chain(segs) {
    function key(p) { return Math.round(p[0] * 2000) + ':' + Math.round(p[1] * 2000); }
    var ends = {}, used = new Array(segs.length), lines = [], i;
    segs.forEach(function (s, k) { [0, 1].forEach(function (e) { var q = key(s[e]); (ends[q] = ends[q] || []).push(k); }); });
    function grow(line, tail) {
      for (var g = 0; g < segs.length + 2; g++) {
        var p = tail ? [line[line.length - 2], line[line.length - 1]] : [line[0], line[1]], list = ends[key(p)] || [], nx = -1;
        for (var j = 0; j < list.length; j++) if (!used[list[j]]) { nx = list[j]; break; }
        if (nx < 0) return;
        used[nx] = true;
        var s = segs[nx], other = key(s[0]) === key(p) ? s[1] : s[0];
        if (tail) line.push(other[0], other[1]); else line.unshift(other[0], other[1]);
      }
    }
    for (i = 0; i < segs.length; i++) {
      if (used[i]) continue; used[i] = true;
      var line = [segs[i][0][0], segs[i][0][1], segs[i][1][0], segs[i][1][1]];
      grow(line, true); grow(line, false); lines.push(line);
    }
    return lines;
  }
  // One pass of corner cutting: turns the marching-squares zigzag into a drawn curve. Ends stay put.
  function smooth(line) {
    var n = line.length / 2; if (n < 3) return line.slice();
    var out = [line[0], line[1]];
    for (var k = 0; k < n - 1; k++) {
      var ax = line[2 * k], ay = line[2 * k + 1], bx = line[2 * k + 2], by = line[2 * k + 3];
      out.push(ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25, ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75);
    }
    out.push(line[line.length - 2], line[line.length - 1]);
    return out;
  }

  // ---- drainage ----
  function children(dir) {
    var ch = []; for (var i = 0; i < dir.length; i++) ch.push([]);
    for (i = 0; i < dir.length; i++) if (dir[i] >= 0) ch[dir[i]].push(i);
    return ch;
  }
  // Every tile whose runoff passes through tile i (itself included): the drainage area a control there must handle.
  function catchment(dir, i, ch) {
    ch = ch || children(dir);
    var out = [], q = [i], seen = {}; seen[i] = true;
    while (q.length) { var j = q.pop(); out.push(j); for (var k = 0; k < ch[j].length; k++) { var u = ch[j][k]; if (!seen[u]) { seen[u] = true; q.push(u); } } }
    return out;
  }
  // Tiles runoff visits from i down to where it stops.
  function flowPath(dir, i) {
    var out = [i], guard = 0;
    while (dir[i] >= 0 && guard++ < dir.length) { i = dir[i]; out.push(i); }
    return out;
  }
  // Which side of tile i touches tile j: 0 N, 1 E, 2 S, 3 W, or -1.
  function edgeOf(i, j, W) {
    if (j < 0) return -1;
    var dx = (j % W) - (i % W), dy = ((j / W) | 0) - ((i / W) | 0);
    for (var d = 0; d < 4; d++) if (DX[d] === dx && DY[d] === dy) return d;
    return -1;
  }
  // Tiles on the straight line between two tiles (drag strokes never skip a tile).
  function strokeTiles(a, b, W) {
    var x0 = a % W, y0 = (a / W) | 0, x1 = b % W, y1 = (b / W) | 0;
    var dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx - dy, out = [];
    for (var g = 0; g < 4000; g++) {
      out.push(y0 * W + x0);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x0 += sx; } else if (e2 < dx) { err += dx; y0 += sy; }
    }
    return out;
  }

  // ---- view: world (tiles) <-> screen (CSS px) ----
  function fit(W, H, vw, vh, pad) {
    pad = pad == null ? 28 : pad;
    var s = Math.max(4, Math.min((vw - 2 * pad) / W, (vh - 2 * pad) / H));
    return { s: s, ox: (vw - W * s) / 2, oy: (vh - H * s) / 2 };
  }
  function tileAt(v, px, py, W, H) {
    var x = Math.floor((px - v.ox) / v.s), y = Math.floor((py - v.oy) / v.s);
    return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
  }
  function tileCentre(v, i, W) { return { x: v.ox + ((i % W) + 0.5) * v.s, y: v.oy + (((i / W) | 0) + 0.5) * v.s }; }
  // Zoom about a screen point, keeping that point still. base = the fitted view (zoom limits are relative to it).
  function zoomAt(v, factor, px, py, base) {
    var s = Math.max(base.s * 0.8, Math.min(base.s * 5, v.s * factor)), k = s / v.s;
    return { s: s, ox: px - (px - v.ox) * k, oy: py - (py - v.oy) * k };
  }
  // Keep at least a strip of the sheet on screen.
  function clampView(v, W, H, vw, vh) {
    var keep = 80;
    return { s: v.s, ox: Math.max(keep - W * v.s, Math.min(vw - keep, v.ox)), oy: Math.max(keep - H * v.s, Math.min(vh - keep, v.oy)) };
  }

  var api = { DX: DX, DY: DY, niceInterval: niceInterval, field: field, contours: contours, chain: chain, smooth: smooth, children: children, catchment: catchment, flowPath: flowPath,
    edgeOf: edgeOf, strokeTiles: strokeTiles, fit: fit, tileAt: tileAt, tileCentre: tileCentre, zoomAt: zoomAt, clampView: clampView };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SWP3Plan = api;
})(this);
