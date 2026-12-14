/**
 * Example graphics for bid codes (inline SVG, no external assets).
 *
 * Every graphic uses the same picture language:
 *   blue, solid    = what this bid price pays for
 *   amber, dashed  = work that is paid under another item
 *   grey           = existing or shown only for reference
 * The left side is the picture. The right side shows how the bid unit is measured.
 * Sizes (12 IN, 4 FT X 3 FT, 4:1 ...) are read from the bid description when present.
 */
(function (root) {
  const FONT = 'font-family="system-ui,-apple-system,Segoe UI,sans-serif"';
  const C = {
    bg: '#f6f8fb', ink: '#1d2733', muted: '#5b6877',
    thisFill: '#c5d8ee', thisLine: '#1f4e79',
    otherFill: '#fff4dc', otherLine: '#c47b12', otherInk: '#8a5a00',
    refFill: '#e1e5ea', refLine: '#7b8794',
    soil: '#efe6d3', soilLine: '#8b7a5c', pave: '#9aa3ad', water: '#a9d3f2', white: '#ffffff'
  };
  const UNIT_WORD = { LF: 'linear foot', EA: 'each', CY: 'cubic yard', SY: 'square yard', SF: 'square foot', HR: 'hour', TON: 'ton', LS: 'lump sum', AC: 'acre', MG: '1,000 gallons', TGL: '1,000 gallons', STA: 'station (100 ft)', GAL: 'gallon', MO: 'month', DAY: 'day', CYC: 'cycle', MI: 'mile', DOL: 'dollars', LB: 'pound', MBF: 'thousand board feet', CF: 'cubic foot', LMI: 'lane mile', '$/D': 'dollars per day' };
  let used = null;

  function xml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ---------- drawing helpers ---------- */
  function st(mode, extra) {
    if (used) used[mode] = true;
    if (mode === 'this') return 'fill="' + C.thisFill + '" stroke="' + C.thisLine + '" stroke-width="2" ' + (extra || '');
    if (mode === 'other') return 'fill="' + C.otherFill + '" stroke="' + C.otherLine + '" stroke-width="2" stroke-dasharray="6 4" ' + (extra || '');
    if (mode === 'gone') { if (used) { used.this = true; delete used.gone; } return 'fill="' + C.thisFill + '" fill-opacity="0.55" stroke="' + C.thisLine + '" stroke-width="2" stroke-dasharray="3 3" ' + (extra || ''); }
    return 'fill="' + C.refFill + '" stroke="' + C.refLine + '" stroke-width="1.5" ' + (extra || '');
  }
  function ink(mode) { return mode === 'other' ? C.otherInk : mode === 'ref' ? C.muted : C.thisLine; }
  function t(x, y, s, mode, opt) {
    opt = opt || {};
    return '<text x="' + x + '" y="' + y + '" ' + FONT + ' font-size="' + (opt.size || 10.5) + '"' +
      (opt.bold ? ' font-weight="700"' : '') + (opt.anchor ? ' text-anchor="' + opt.anchor + '"' : '') +
      ' fill="' + (opt.fill || ink(mode || 'this')) + '">' + xml(s) + '</text>';
  }
  /** Several lines of text; first line bold. */
  function wrap(lines, max) {
    const out = [];
    lines.forEach(function (s) {
      let cur = '';
      String(s).split(' ').forEach(function (w) {
        if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
      });
      if (cur) out.push(cur);
    });
    return out;
  }
  function note(x, y, lines, mode, anchor) {
    const room = anchor === 'middle' ? 2 * Math.min(x - 12, 370 - x) : anchor === 'end' ? x - 12 : 372 - x;
    lines = [lines[0]].concat(wrap(lines.slice(1), Math.max(10, Math.floor(room / 5.3))));
    return lines.map(function (s, i) { return t(x, y + i * 12.5, s, mode, { bold: i === 0, anchor: anchor }); }).join('');
  }
  function lead(x1, y1, x2, y2, mode) {
    return '<line data-m="lead" x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + ink(mode) + '" stroke-width="1"/>' +
      '<circle data-m="lead" cx="' + x2 + '" cy="' + y2 + '" r="2" fill="' + ink(mode) + '"/>';
  }
  function rect(x, y, w, h, mode, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' + st(mode, extra) + '/>'; }
  function path(d, mode, extra) { return '<path d="' + d + '" ' + st(mode, extra) + '/>'; }
  function circle(cx, cy, r, mode, extra) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" ' + st(mode, extra) + '/>'; }
  function line(d, color, w, dash) { return '<path d="' + d + '" fill="none" stroke="' + (color || C.thisLine) + '" stroke-width="' + (w || 1.5) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; }
  function arrow(x1, y1, x2, y2, color) {
    const a = Math.atan2(y2 - y1, x2 - x1), s = 6;
    const p = function (da) { return (x2 - s * Math.cos(a + da)).toFixed(1) + ',' + (y2 - s * Math.sin(a + da)).toFixed(1); };
    return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + (color || C.thisLine) + '" stroke-width="1.8"/>' +
      '<polygon points="' + x2 + ',' + y2 + ' ' + p(0.45) + ' ' + p(-0.45) + '" fill="' + (color || C.thisLine) + '"/>';
  }
  /** Horizontal dimension line with end ticks and a centered label above. */
  function hdim(x1, x2, y, label, color) {
    color = color || C.ink;
    return '<path class="bc-dim" d="M' + x1 + ' ' + (y - 4) + ' v8 M' + x1 + ' ' + y + ' H' + x2 + ' M' + x2 + ' ' + (y - 4) + ' v8" fill="none" stroke="' + color + '" stroke-width="1.2"/>' +
      (label ? t((x1 + x2) / 2, y - 4, label, null, { anchor: 'middle', fill: color, bold: true, size: 10 }) : '');
  }
  function vdim(x, y1, y2, label, color, side) {
    color = color || C.ink;
    return '<path class="bc-dim" d="M' + (x - 4) + ' ' + y1 + ' h8 M' + x + ' ' + y1 + ' V' + y2 + ' M' + (x - 4) + ' ' + y2 + ' h8" fill="none" stroke="' + color + '" stroke-width="1.2"/>' +
      (label ? t(side === 'left' ? x - 6 : x + 6, (y1 + y2) / 2 + 3.5, label, null, { anchor: side === 'left' ? 'end' : 'start', fill: color, bold: true, size: 10 }) : '');
  }
  /** Soil block with a ground surface line. Main picture spans x 12..370. */
  function soil(gy, x1, x2, by) {
    x1 = x1 == null ? 12 : x1; x2 = x2 == null ? 370 : x2; by = by == null ? 230 : by;
    return '<rect x="' + x1 + '" y="' + gy + '" width="' + (x2 - x1) + '" height="' + (by - gy) + '" fill="' + C.soil + '"/>' +
      line('M' + x1 + ' ' + gy + ' H' + x2, C.soilLine, 2);
  }
  function soilPoly(d) { return '<path d="' + d + '" fill="' + C.soil + '" stroke="' + C.soilLine + '" stroke-width="2" stroke-linejoin="round"/>'; }
  function pavement(x1, x2, y, th) { return '<rect x="' + x1 + '" y="' + y + '" width="' + (x2 - x1) + '" height="' + (th || 9) + '" fill="' + C.pave + '"/>'; }
  function stones(list, mode) { return list.map(function (p) { return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + (p[2] || 7) + '" ry="' + (p[3] || 5.5) + '" ' + st(mode, 'stroke-width="1.3"') + '/>'; }).join(''); }
  function cross(x, y, w, h) { return line('M' + x + ' ' + y + ' L' + (x + w) + ' ' + (y + h) + ' M' + (x + w) + ' ' + y + ' L' + x + ' ' + (y + h), '#b3261e', 2.5); }

  /* ---------- sizes from the bid description ---------- */
  function sizeOf(desc) {
    const d = String(desc || '').toUpperCase();
    const out = { box: null, dia: null, diaIn: null, thick: null, thickIn: null, slope: null, ratio: null, hw: null, span: null, open: null, cls: null, des: null, text: d };
    let m = d.match(/(\d+(?:\.\d+)?)\s*(?:FT|')\s*X\s*(\d+(?:\.\d+)?)\s*(?:FT|')/);
    if (m) out.box = { w: Number(m[1]), h: Number(m[2]), label: m[1] + ' ft x ' + m[2] + ' ft' };
    m = d.match(/HW\s*=\s*(\d+)\s*FT/);
    if (m) out.hw = m[1] + ' ft';
    m = d.match(/\bS\s*=\s*(\d+)\s*FT/);
    if (m) out.span = m[1] + ' ft';
    m = d.match(/(\d+)\s*:\s*1/);
    if (m) { out.slope = m[1] + ':1'; out.ratio = Number(m[1]); }
    m = d.match(/DIA\s*=?\s*(\d+)\s*(?:IN|")/) || d.match(/(\d+)\s*(?:IN\b|")/);
    if (m) { out.dia = m[1] + ' in'; out.diaIn = Number(m[1]); out.thick = m[1] + ' in'; out.thickIn = Number(m[1]); }
    m = d.match(/\((\d+)\s*FT\)/);
    if (m) out.open = Number(m[1]);
    m = d.match(/\bCL\s*(III|IV|V|II|I|[A-E])\b/);
    if (m) out.cls = 'Class ' + m[1];
    m = d.match(/\bDES\s*=?\s*(\d+)/);
    if (m) out.des = 'design ' + m[1];
    return out;
  }
  function has(sz, word) { return sz.text.indexOf(word) !== -1; }

  /* ---------- reusable structures ---------- */
  function pipeEnd(cx, cy, r, mode, kind) {
    let s = circle(cx, cy, r, mode);
    const inner = Math.max(r - (kind === 'thermo' ? 3 : 6), 3);
    if (kind === 'cmp') {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r - 3) + '" fill="none" stroke="' + ink(mode) + '" stroke-width="3" stroke-dasharray="3 3"/>';
    } else {
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="' + inner + '" fill="' + (mode === 'other' ? C.otherFill : C.white) + '" stroke="' + ink(mode) + '" stroke-width="1"' + (mode === 'other' ? ' stroke-dasharray="3 3"' : '') + '/>';
    }
    return s;
  }
  function boxEnd(cx, by, w, h, mode) {
    const x = cx - w / 2, y = by - h, wall = 5;
    return rect(x, y, w, h, mode) +
      '<rect x="' + (x + wall) + '" y="' + (y + wall) + '" width="' + (w - 2 * wall) + '" height="' + (h - 2 * wall) + '" fill="' + (mode === 'other' ? C.otherFill : C.white) + '" stroke="' + ink(mode) + '" stroke-width="1"' + (mode === 'other' ? ' stroke-dasharray="3 3"' : '') + '/>';
  }
  function boxDims(sz, maxW, maxH) {
    if (!sz.box) return { w: maxW, h: Math.round(maxH * 0.8) };
    const k = Math.min(maxW / sz.box.w, maxH / sz.box.h);
    return { w: Math.max(Math.round(sz.box.w * k), 34), h: Math.max(Math.round(sz.box.h * k), 26) };
  }
  /** Open-cut trench with sloped sides, from ground gy down to by. */
  function trenchShape(cx, gy, by, topW, botW, mode) {
    return path('M' + (cx - topW / 2) + ' ' + gy + ' L' + (cx - botW / 2) + ' ' + by + ' H' + (cx + botW / 2) + ' L' + (cx + topW / 2) + ' ' + gy + ' Z', mode);
  }
  function manholeShape(cx, gy, by, mode) {
    // base, eccentric cone, ring and cover at the surface
    return path('M' + (cx - 30) + ' ' + by + ' V' + (gy + 52) + ' L' + (cx - 13) + ' ' + (gy + 16) + ' V' + (gy + 4) + ' H' + (cx + 13) + ' V' + (gy + 16) + ' L' + (cx + 30) + ' ' + (gy + 52) + ' V' + by + ' Z', mode) +
      '<rect x="' + (cx - 17) + '" y="' + (gy - 3) + '" width="34" height="7" rx="2" fill="' + ink(mode) + '"' + (mode === 'gone' ? ' fill-opacity="0.5"' : '') + '/>';
  }
  function inletShape(x, gy, by, mode) {
    // curb inlet in section: box under the curb with a throat opening at the gutter
    return path('M' + x + ' ' + (gy + 12) + ' H' + (x + 78) + ' V' + by + ' H' + x + ' Z', mode) +
      '<rect x="' + (x + 8) + '" y="' + (gy + 20) + '" width="62" height="' + (by - gy - 28) + '" fill="' + C.white + '" stroke="' + ink(mode) + '" stroke-width="1"/>' +
      path('M' + (x + 14) + ' ' + (gy - 9) + ' H' + (x + 82) + ' V' + (gy + 12) + ' H' + (x + 14) + ' V' + (gy + 3) + ' Z', mode) +
      '<rect x="' + (x + 40) + '" y="' + (gy - 11) + '" width="26" height="5" rx="1.5" fill="' + ink(mode) + '"/>';
  }
  function headwallFront(cx, by, mode, r) {
    r = r || 24;
    return path('M' + (cx - 78) + ' ' + by + ' V' + (by - 84) + ' H' + (cx + 78) + ' V' + by + ' Z', mode) +
      rect(cx - 90, by, 180, 10, mode);
  }
  function truck(x, y) {
    return '<g>' + '<rect x="' + x + '" y="' + (y - 20) + '" width="44" height="18" ' + st('ref') + '/>' +
      '<path d="M' + (x + 44) + ' ' + (y - 14) + ' h14 l8 8 v4 h-22 Z" ' + st('ref') + '/>' +
      '<circle cx="' + (x + 12) + '" cy="' + y + '" r="5.5" fill="' + C.refLine + '"/><circle cx="' + (x + 54) + '" cy="' + y + '" r="5.5" fill="' + C.refLine + '"/></g>';
  }

  /* ---------- "how it is measured" panel (x 384..528) ---------- */
  const MX = 384, MW = 144, MCX = MX + MW / 2;
  function measure(unit, lines, art) {
    const u = String(unit || '').toUpperCase();
    let pic = art;
    if (!pic) {
      if (u === 'LF') pic = rect(MX + 16, 96, MW - 32, 16, 'this') + hdim(MX + 16, MX + MW - 16, 132, '') + t(MCX, 149, 'length in feet', null, { anchor: 'middle', bold: true, fill: C.ink });
      else if (u === 'EA') pic = '<circle cx="' + MCX + '" cy="110" r="24" ' + st('this') + '/>' + t(MCX, 119, '1', 'this', { anchor: 'middle', bold: true, size: 26 }) + t(MCX, 151, 'count each one', null, { anchor: 'middle', bold: true, fill: C.ink });
      else if (u === 'CY') pic = path('M' + (MX + 26) + ' 126 l22 -22 h66 v18 l-22 22 h-66 Z', 'this') + line('M' + (MX + 26) + ' 126 h66 l22 -22 M' + (MX + 92) + ' 126 v18') + t(MCX, 160, 'length x width x depth', null, { anchor: 'middle', bold: true, fill: C.ink, size: 10 });
      else if (u === 'SY' || u === 'SF' || u === 'AC') pic = path('M' + (MX + 22) + ' 140 l26 -40 h76 l-26 40 Z', 'this') + t(MCX - 2, 124, 'area', 'this', { anchor: 'middle', bold: true }) + t(MCX, 157, 'length x width', null, { anchor: 'middle', bold: true, fill: C.ink });
      else if (u === 'HR') pic = '<circle cx="' + MCX + '" cy="112" r="26" ' + st('this') + '/>' + line('M' + MCX + ' 112 V94 M' + MCX + ' 112 l13 8', C.thisLine, 2.5) + t(MCX, 156, 'hours worked', null, { anchor: 'middle', bold: true, fill: C.ink });
      else if (u === 'TON') pic = line('M' + (MX + 18) + ' 132 H' + (MX + MW - 18), C.ink, 3) + rect(MX + 34, 100, 50, 22, 'this') + path('M' + (MX + 84) + ' 108 h14 l8 8 v6 h-22 Z', 'this') + '<circle cx="' + (MX + 46) + '" cy="126" r="5" fill="' + C.thisLine + '"/><circle cx="' + (MX + 94) + '" cy="126" r="5" fill="' + C.thisLine + '"/>' + t(MCX, 150, 'weighed on truck scales', null, { anchor: 'middle', bold: true, fill: C.ink, size: 10 });
      else if (u === 'GAL' || u === 'MG' || u === 'TGL') pic = path('M' + MCX + ' 88 q22 30 0 44 q-22 -14 0 -44 Z', 'this') + t(MCX, 151, 'volume of liquid', null, { anchor: 'middle', bold: true, fill: C.ink });
      else if (u === 'STA') pic = line('M' + (MX + 16) + ' 112 H' + (MX + MW - 16) + ' M' + (MX + 16) + ' 104 v16 M' + MCX + ' 104 v16 M' + (MX + MW - 16) + ' 104 v16', C.thisLine, 2.5) + t(MX + 44, 98, '100 ft', 'this', { anchor: 'middle', size: 9.5 }) + t(MX + 100, 98, '100 ft', 'this', { anchor: 'middle', size: 9.5 }) + t(MCX, 146, 'length along the road', null, { anchor: 'middle', bold: true, fill: C.ink, size: 10 });
      else pic = t(MCX, 118, u || '—', 'this', { anchor: 'middle', bold: true, size: 22 });
    }
    const word = UNIT_WORD[u] ? u + ' = ' + UNIT_WORD[u] : (u || '—');
    return '<rect x="' + MX + '" y="40" width="' + MW + '" height="190" rx="8" fill="' + C.white + '" stroke="#d5dce5"/>' +
      t(MX + 10, 57, 'HOW IT IS MEASURED', null, { bold: true, size: 9.5, fill: C.muted }) +
      t(MX + 10, 74, word, 'this', { bold: true, size: 12.5 }) +
      '<g class="bc-measure">' + pic + '</g>' +
      wrap(lines || [], 27).map(function (s, i) { return t(MX + 10, 180 + i * 12.5, s, null, { fill: C.ink, size: 9.8 }); }).join('');
  }

  function frame(unit, title, heading, body, m) {
    const flags = used || {};
    let lx = 14, legend = '';
    function key(mode, label) {
      legend += '<rect x="' + lx + '" y="244" width="16" height="11" rx="2" ' + st(mode) + '/>' + t(lx + 21, 253.5, label, null, { fill: C.ink, size: 10 });
      lx += 21 + label.length * 5.3 + 14;
    }
    const saved = used; used = null;
    key('this', 'Paid by this price');
    if (flags.other) key('other', 'Paid under another item');
    if (flags.ref) key('ref', 'Existing / for reference');
    used = saved;
    // Four layers, so the drawing can be built up in order: heading, picture, measuring box, key.
    return '<svg viewBox="0 0 540 266" role="img">' +
      '<title>' + xml(title) + '</title>' +
      '<rect data-m="bg" width="540" height="266" fill="' + C.bg + '"/>' +
      '<g class="bc-head">' + t(14, 24, heading, null, { bold: true, size: 13, fill: C.thisLine }) +
      '<rect x="' + (526 - 62) + '" y="9" width="62" height="21" rx="10.5" fill="' + C.thisLine + '"/>' +
      t(495, 24, 'Unit: ' + (unit || '—'), null, { anchor: 'middle', bold: true, size: 11, fill: C.white }) + '</g>' +
      '<g class="bc-body">' + body + '</g>' +
      '<g class="bc-mbox">' + m + '</g>' +
      '<g class="bc-legend">' + line('M12 238 H528', '#d5dce5', 1) + legend + '</g>' +
      '</svg>';
  }

  /* ---------- the graphics ---------- */
  const G = 92; // ground line for buried work

  function openCutPipe(kind, name, title) {
    return function (unit, sz) {
      const cx = 132, by = 204;
      const arch = has(sz, 'ARCH') || /\bCMP\s*AR\b/.test(sz.text);
      const ellip = has(sz, 'ELLIP');
      const extend = has(sz, 'EXTEND');
      let shape, label, labelY, edge;
      if (kind === 'box') {
        const b = boxDims(sz, 96, 66);
        shape = boxEnd(cx, by, b.w, b.h, 'this'); label = sz.box ? sz.box.label : 'box'; labelY = by - b.h / 2 + 4; edge = b.w / 2;
      } else if (arch) {
        const w = 40, h = 46;
        shape = path('M' + (cx - w) + ' ' + (by - 12) + ' Q' + (cx - w) + ' ' + by + ' ' + (cx - w + 14) + ' ' + by + ' H' + (cx + w - 14) + ' Q' + (cx + w) + ' ' + by + ' ' + (cx + w) + ' ' + (by - 12) +
          ' A' + w + ' ' + (h - 12) + ' 0 0 0 ' + (cx - w) + ' ' + (by - 12) + ' Z', 'this', 'stroke-width="5"' + (kind === 'cmp' ? ' stroke-dasharray="4 2"' : '') + ' fill="' + C.white + '"');
        label = 'arch'; labelY = by - 18; edge = w;
      } else if (ellip) {
        shape = '<ellipse cx="' + cx + '" cy="' + (by - 28) + '" rx="42" ry="28" ' + st('this', 'stroke-width="5" fill="' + C.white + '"') + '/>';
        label = 'elliptical'; labelY = by - 24; edge = 42;
      } else {
        const r = pipeRadius(sz, 17, 38);
        shape = pipeEnd(cx, by - r, r, 'this', kind); label = sz.dia || 'pipe'; labelY = r < 24 ? by - 2 * r - 7 : by - r + 4; edge = r;
      }
      const material = kind === 'cmp' ? (has(sz, 'ALUM') ? 'aluminum corrugated pipe' : 'galvanized steel pipe')
        : kind === 'thermo' ? (has(sz, 'HDPE') ? 'HDPE plastic pipe' : has(sz, '(PP)') ? 'polypropylene pipe' : 'plastic pipe')
        : kind === 'box' ? 'concrete box culvert' : 'reinforced concrete pipe';
      const lines = words(['THIS PRICE', material, arch ? 'arch shape' + (sz.des ? ', ' + sz.des : '') : ellip ? 'elliptical' + (sz.des ? ', ' + sz.des : '') : '',
        sz.cls ? sz.cls + ' strength' : '', extend ? 'added to an existing box' : 'placed and joined']);
      const side = extend
        ? soil(96, MX + 8, MX + MW - 8, 150) + rect(MX + 14, 112, 50, 18, 'ref') + rect(MX + 64, 112, MW - 78, 18, 'this') + hdim(MX + 64, MX + MW - 14, 142, '') + t(MX + 39, 108, 'existing', 'ref', { anchor: 'middle', size: 9 }) + t(MX + 64 + (MW - 78) / 2, 108, 'extension', 'this', { anchor: 'middle', size: 9 }) + t(MCX, 163, 'new length only', null, { anchor: 'middle', bold: true, fill: C.ink })
        : soil(96, MX + 8, MX + MW - 8, 150) + rect(MX + 20, 112, MW - 40, 18, 'this') + hdim(MX + 20, MX + MW - 20, 142, '') + t(MCX, 163, 'length in feet', null, { anchor: 'middle', bold: true, fill: C.ink });
      return frame(unit, title, 'Section across the trench',
        soil(G) + t(16, G - 6, 'ground', 'ref', { size: 9.5 }) +
        trenchShape(cx, G, 214, 168, 124, 'other') +
        t(cx, 108, 'Trench, bedding, backfill', 'other', { anchor: 'middle' }) + t(cx, 121, 'Item 400', 'other', { anchor: 'middle', bold: true }) +
        shape + t(cx, labelY, label, 'this', { anchor: 'middle', bold: true, size: 11 }) +
        lead(238, 150, cx + edge - 3, by - Math.min(edge, 30), 'this') +
        note(242, 146, lines, 'this'),
        measure(unit, ['Along the flow line, from', 'end to end of the ' + (kind === 'box' ? 'box.' : 'pipe.'), 'End treatments not counted.'], side));
    };
  }

  function structEx(kind) {
    return function (unit, sz) {
      const cx = 140;
      let inner, lim, heading = 'Section across the excavation';
      if (kind === 'pipe') { inner = pipeEnd(cx, 178, 28, 'other', 'rcp') + t(cx, 182, 'pipe', 'other', { anchor: 'middle', bold: true }); lim = 44; }
      else if (kind === 'box') { inner = boxEnd(cx, 208, 76, 54, 'other') + t(cx, 185, 'box', 'other', { anchor: 'middle', bold: true }); lim = 54; }
      else if (kind === 'bridge') { inner = rect(cx - 40, 186, 80, 22, 'other') + rect(cx - 12, 60, 24, 126, 'other') + t(cx, 201, 'footing', 'other', { anchor: 'middle', bold: true }); lim = 56; }
      else { inner = rect(cx - 34, 160, 68, 48, 'other') + t(cx, 188, 'structure', 'other', { anchor: 'middle', bold: true }); lim = 52; }
      const paid = kind === 'pipe' || kind === 'box';
      return frame(unit, 'Structural excavation. The dig and its ordinary backfill are this price. The structure is another item.', heading,
        soil(G) + t(16, G - 6, 'ground', 'ref', { size: 9.5 }) +
        rect(cx - lim, G, lim * 2, 210 - G + 2, 'this') + inner +
        (paid ? hdim(cx + (kind === 'pipe' ? 28 : 38), cx + lim, 150, '1 ft') : '') +
        lead(222, 118, cx + lim - 8, 122, 'this') +
        note(226, 114, ['THIS PRICE', 'digging the hole', 'and filling it back'], 'this') +
        (paid ? note(226, 176, ['Pay limit', '1 ft outside the', kind === 'pipe' ? 'pipe (2 ft if large)' : 'walls'], 'ref') : ''),
        measure(unit, ['Volume of soil dug out,', 'inside the pay limits', 'shown on the plans.']));
    };
  }

  function specialBackfill(what) {
    return function (unit, sz) {
      const cx = 132;
      const around = has(sz, 'INLET') || has(sz, 'MH') ? 'inlet or manhole' : 'pipe';
      const label = what === 'cement' ? 'cement-stabilized backfill' : has(sz, 'SAND') ? 'sand backfill' : has(sz, 'ROCK') ? 'rock backfill' : 'special backfill';
      const inner = around === 'pipe'
        ? pipeEnd(cx, 184, 22, 'other', 'rcp') + t(cx, 188, 'pipe', 'other', { anchor: 'middle', bold: true, size: 10 })
        : rect(cx - 24, G + 6, 48, 116, 'other') + t(cx, 190, 'inlet', 'other', { anchor: 'middle', bold: true, size: 10 });
      return frame(unit, 'Special backfill placed around the ' + around + '. The digging and the structure are other items.', 'Section across the excavation',
        soil(G) + t(16, G - 6, 'ground', 'ref', { size: 9.5 }) +
        rect(cx - 70, G, 140, 58, 'other') +
        (around === 'pipe' ? t(cx, 116, 'digging and ordinary', 'other', { anchor: 'middle' }) + t(cx, 129, 'backfill: other bids', 'other', { anchor: 'middle' }) : '') +
        rect(cx - 70, 150, 140, 64, 'this') + inner +
        lead(238, 170, cx + 60, 176, 'this') +
        note(242, 166, ['THIS PRICE', label, 'material in place'], 'this') +
        (around === 'pipe' ? '' : note(242, 110, ['Other bids', 'digging, the structure'], 'other')),
        measure(unit, ['Volume of the special', 'backfill, as shown on', 'the plans.']));
    };
  }

  function riprap(kind) {
    return function (unit, sz) {
      const inches = sz.thickIn || (kind === 'bed' ? 6 : 12);
      const th = Math.max(8, Math.min(26, 5 + inches * 0.9));
      const nx = 0.570, ny = -0.821; // unit normal to the slope, pointing up and out
      const p1 = [96, 96], p2 = [240, 196];
      const off = function (p, k) { return (p[0] + nx * k).toFixed(1) + ' ' + (p[1] + ny * k).toFixed(1); };
      const band = function (a, b) { return 'M' + off(p1, a) + ' L' + off(p2, a) + ' L' + off(p2, b) + ' L' + off(p1, b) + ' Z'; };
      const bank = soilPoly('M12 230 V96 H96 L240 196 H370 V230 Z');
      const water = '<path d="M196 166 H370 V196 H240 Z" fill="' + C.water + '" opacity="0.7"/>' + t(362, 186, 'water', 'ref', { anchor: 'end', size: 9.5 });
      const thick = sz.thick ? sz.thick + ' thick' : 'thickness on the plans';
      let layer, text, title;
      if (kind === 'stone') {
        const grout = has(sz, 'GROUT');
        const big = has(sz, 'PROTECTION');
        const pts = [], step = big ? 22 : 15;
        for (let d = step / 2; d < 172; d += step) pts.push([p1[0] + 0.821 * d + nx * th / 2, p1[1] + 0.570 * d + ny * th / 2, big ? 10 : 7, Math.min(th / 2, big ? 9 : 6)]);
        layer = (grout ? path(band(0, th), 'this') : '') + stones(pts, 'this');
        text = words(['THIS PRICE', has(sz, 'PROTECTION') ? 'large protection stone' : has(sz, 'TY R') ? 'Type R stone' : has(sz, 'TY F') ? 'Type F stone' : has(sz, 'COMMON') ? 'common stone' : 'stone riprap',
          grout ? 'grouted in place' : has(sz, 'DRY') ? 'dry (no grout)' : '', thick]);
        title = 'Stone riprap protecting a slope.';
      } else if (kind === 'bed') {
        layer = path(band(0, th), 'this') + path(band(th, th + 16), 'other') + t(214, 112, 'riprap on top:', 'other') + t(214, 125, 'its own bid', 'other');
        text = ['THIS PRICE', 'bedding layer', sz.thick ? sz.thick + ' thick' : 'under the stone'];
        title = 'Bedding layer under stone riprap. The stone on top is its own bid.';
      } else {
        layer = path(band(0, th), 'this') + rect(238, 190, 12, 24, 'this') + t(244, 226, 'toe wall', 'this', { size: 9.5, anchor: 'middle' });
        text = words(['THIS PRICE', kind === 'cem' || has(sz, 'CEM STAB') ? 'cement-stabilized riprap' : 'concrete riprap', sz.cls ? sz.cls + ' concrete' : '', thick]);
        title = 'Concrete riprap on a slope, with a toe wall at the bottom.';
      }
      return frame(unit, title, 'Section through the slope',
        bank + water + layer +
        lead(250, 84, 150 + nx * th / 2, 133 + ny * th / 2, 'this') + note(254, 60, text, 'this') +
        t(40, 150, 'bank', 'ref', { anchor: 'middle' }),
        measure(unit, ['Area covered on the', 'slope x the thickness', 'shown on the plans.']));
    };
  }

  const REMOVE = {
    pipe: function () { return rect(52, 150, 170, 30, 'gone', 'rx="4"') + cross(52, 150, 170, 30); },
    box: function () { return rect(52, 140, 170, 44, 'gone') + cross(52, 140, 170, 44); },
    drive: function () { return pavement(70, 204, G - 8, 8) + t(137, G - 13, 'driveway', 'ref', { anchor: 'middle', size: 9.5 }) + rect(52, 124, 170, 28, 'gone', 'rx="4"') + cross(52, 124, 170, 28); },
    inlet: function () { return rect(100, G - 12, 74, 112, 'gone') + cross(100, G - 12, 74, 112); },
    manhole: function () { return manholeShape(137, G, 204, 'gone') + cross(104, G, 66, 110); },
    junction: function () { return rect(92, 128, 90, 70, 'gone') + cross(92, 128, 90, 70); },
    headwall: function () { return headwallFront(137, 196, 'gone') + circle(137, 164, 22, 'ref') + cross(59, 112, 156, 84); },
    wingwall: function () { return path('M110 120 L60 196 H78 L124 128 Z', 'gone') + path('M164 120 L214 196 H196 L150 128 Z', 'gone') + rect(110, 62, 54, 60, 'ref') + cross(58, 120, 158, 76); },
    set: function () { return path('M60 196 L200 116 L214 124 L88 196 Z', 'gone') + cross(60, 116, 154, 80); },
    riprap: function () { return stones([[70, 188], [88, 180], [106, 186], [124, 178], [142, 186], [160, 180], [178, 187], [196, 180], [214, 188]], 'gone') + cross(60, 170, 164, 26); },
    gabion: function () { return rect(70, 160, 60, 36, 'gone') + rect(130, 160, 60, 36, 'gone') + rect(100, 124, 60, 36, 'gone') + cross(70, 124, 120, 72); },
    flume: function () { return path('M56 130 L96 190 H178 L218 130 H204 L170 178 H104 L70 130 Z', 'gone') + cross(56, 130, 162, 60); }
  };

  /** Pipe radius on screen, scaled from the diameter in the bid description. */
  function pipeRadius(sz, min, max) {
    const d = sz.diaIn || 36;
    return Math.round(min + (max - min) * Math.min(Math.max((d - 12) / (96 - 12), 0), 1));
  }
  /** True when this bid code is the "remove" version of a temporary item. */
  function removing(sz) { return has(sz, 'REMOVE'); }
  function removedMark(x, y, w, h) { return cross(x, y, w, h); }
  function words(list) { return list.filter(function (s) { return !!s; }); }

  /** Curb inlet seen from the street: opening in the curb, box below, optional side extensions. */
  function curbInlet(unit, sz) {
    const cx = 150;
    const type = has(sz, 'PCU') ? 'PCU' : has(sz, 'PCO') ? 'PCO' : '';
    const ft = sz.open || 0;
    const w = ft ? Math.max(40, Math.min(110, 34 + ft * 8)) : 64;
    const left = has(sz, '(LEFT)') || has(sz, '(BOTH)');
    const right = has(sz, '(RIGHT)') || has(sz, '(BOTH)');
    const ext = left && right ? 'extensions on both sides' : left ? 'extension on the left' : right ? 'extension on the right' : has(sz, '(NONE)') ? 'no extensions' : '';
    const slot = function (x, ww) { return '<rect x="' + x + '" y="' + (G - 12) + '" width="' + ww + '" height="8" fill="' + C.ink + '"/>'; };
    const extBox = function (x) { return rect(x, G - 14, 46, 44, 'this') + slot(x + 5, 36) + t(x + 23, G + 22, 'ext.', 'this', { anchor: 'middle', size: 9 }); };
    return frame(unit, 'Curb inlet, complete: the opening in the curb, the box below it, and the lid. The outlet pipe is another item.', 'Curb inlet seen from the street',
      soil(G) + rect(12, G - 14, 358, 14, 'ref') + t(18, G - 20, 'curb', 'ref', { size: 9.5 }) +
      rect(184, 160, 186, 26, 'other') + t(300, 177, 'outlet pipe: other item', 'other', { anchor: 'middle' }) +
      (left ? extBox(cx - w / 2 - 46) : '') + (right ? extBox(cx + w / 2) : '') +
      rect(cx - w / 2, G - 14, w, 124, 'this') + '<rect x="' + (cx - w / 2 + 7) + '" y="' + (G + 4) + '" width="' + (w - 14) + '" height="98" fill="' + C.white + '" stroke="' + C.thisLine + '"/>' +
      slot(cx - w / 2 + 5, w - 10) +
      '<rect x="' + (cx - 12) + '" y="' + (G - 19) + '" width="24" height="5" rx="2" fill="' + C.thisLine + '"/>' +
      arrow(cx - 8, G - 44, cx - 8, G - 14, '#3b82c4') + t(cx + 2, G - 34, 'water in', 'ref', { size: 9.5 }) +
      (ft ? hdim(cx - w / 2 + 5, cx + w / 2 - 5, 216, ft + ' ft opening', C.ink) : '') +
      note(246, 112, words(['THIS PRICE', 'whole inlet' + (type ? ', type ' + type : ''), type === 'PCU' ? 'box under the roadway' : type === 'PCO' ? 'box outside the roadway' : '', ext]), 'this'),
      measure(unit, ['Each complete inlet,', 'with lid, digging and', 'backfill.']));
  }
  /** Drop (area) inlet in section: box in the ground with a grate or a solid lid on top. */
  function dropInlet(unit, sz) {
    const cx = 140;
    const grate = /\((S?FG)\)/.test(sz.text) || has(sz, 'GRATE');
    const m = sz.text.match(/\((P[A-Z]{2,4}(?:-[A-Z]+)?|TY\s*[A-Z0-9]+|CO)\)/);
    const type = m ? m[1].replace(/^TY\s*/, '') : '';
    const top = grate
      ? rect(cx - 40, G - 5, 80, 11, 'this') + line('M' + (cx - 26) + ' ' + (G - 5) + ' v11 M' + (cx - 13) + ' ' + (G - 5) + ' v11 M' + cx + ' ' + (G - 5) + ' v11 M' + (cx + 13) + ' ' + (G - 5) + ' v11 M' + (cx + 26) + ' ' + (G - 5) + ' v11', C.thisLine, 2.5) +
        arrow(cx - 18, G - 38, cx - 18, G - 8, '#3b82c4') + arrow(cx + 18, G - 38, cx + 18, G - 8, '#3b82c4') + t(cx, G - 42, 'water in through the grate', 'ref', { anchor: 'middle', size: 9.5 })
      : rect(cx - 40, G - 6, 80, 12, 'this') + '<rect x="' + (cx - 14) + '" y="' + (G - 10) + '" width="28" height="5" rx="2" fill="' + C.thisLine + '"/>' + t(cx, G - 16, 'lid', 'this', { anchor: 'middle', size: 9.5 });
    return frame(unit, 'Inlet, complete: the underground box and its ' + (grate ? 'grate' : 'lid') + '. The outlet pipe is another item.', 'Section through the inlet',
      soil(G) +
      rect(176, 162, 194, 26, 'other') + t(300, 179, 'outlet pipe: other item', 'other', { anchor: 'middle' }) +
      rect(cx - 40, G + 6, 80, 108, 'this') + '<rect x="' + (cx - 32) + '" y="' + (G + 6) + '" width="64" height="100" fill="' + C.white + '" stroke="' + C.thisLine + '"/>' + top +
      '<rect x="' + (cx - 31) + '" y="' + (G + 76) + '" width="62" height="29" fill="' + C.water + '" fill-opacity="0.8"/>' +
      arrow(cx - 6, G + 84, cx + 70, G + 84, '#3b82c4') +
      (sz.box ? t(cx, 150, sz.box.label, 'this', { anchor: 'middle', bold: true, size: 10 }) : '') +
      lead(242, 118, cx + 38, 128, 'this') +
      note(246, 114, words(['THIS PRICE', 'whole inlet' + (type ? ', type ' + type : ''), grate ? 'with frame and grate' : 'with its lid']), 'this'),
      measure(unit, ['Each complete inlet,', 'with digging and', 'backfill.']));
  }
  /** Top view of a culvert end: headwall or wingwalls, drawn from the wing type and skew in the code. */
  function culvertEnd(kind) {
    return function (unit, sz) {
      const cx = 150, wy = 128;
      const wings = /\bFW\b/.test(sz.text) ? 'FW' : /\bPW\b/.test(sz.text) ? 'PW' : /\bSW\b/.test(sz.text) ? 'SW' : '';
      const m = sz.text.match(/\b(?:FW|PW|SW)\s*-\s*(?:A\s*-\s*)?(\d+|S)\b/);
      const skewed = !!m && m[1] === 'S';
      const deg = m && kind === 'head' && /^\d+$/.test(m[1]) && Number(m[1]) <= 60 ? Number(m[1]) : skewed ? 30 : 0;
      const bw = kind === 'wing' ? 76 : Math.round(pipeRadius(sz, 12, 26) * 2);
      const half = Math.max(bw / 2 + 18, kind === 'wing' ? 54 : 44);
      const barrel = '<g transform="rotate(' + (-deg) + ' ' + cx + ' ' + wy + ')">' + rect(cx - bw / 2, wy - 84, bw, 84, 'other', kind === 'wing' ? '' : 'rx="3"') + '</g>';
      let wingArt = '';
      if (wings === 'FW') wingArt = path('M' + (cx - half) + ' ' + wy + ' l-44 74 l9 5 l44 -74 Z', 'this') + path('M' + (cx + half) + ' ' + wy + ' l44 74 l-9 5 l-44 -74 Z', 'this');
      else if (wings === 'PW') wingArt = rect(cx - half, wy, 10, 78, 'this') + rect(cx + half - 10, wy, 10, 78, 'this');
      else if (wings === 'SW') wingArt = rect(cx - half - 54, wy - 5, 54, 10, 'this') + rect(cx + half, wy - 5, 54, 10, 'this');
      const wingWord = wings === 'FW' ? 'flared wings' : wings === 'PW' ? 'parallel wings' : wings === 'SW' ? 'straight wings' : '';
      const skewWord = skewed ? 'for a skewed culvert' : (m && kind === 'head' && /^\d+$/.test(m[1])) ? (deg ? deg + ' degree skew' : 'no skew (square)') : '';
      const title = kind === 'head' ? 'Headwall: the concrete wall at the end of a pipe. One headwall is one pipe end.' : 'Wingwalls: the walls at the end of a culvert that hold back the embankment.';
      const front = kind === 'wing'
        ? path('M' + (MX + 22) + ' 150 V104 H' + (MX + MW - 22) + ' V150 Z', 'this') + vdim(MX + MW - 12, 104, 150, '', C.ink) + t(MCX, 131, sz.hw ? 'height ' + sz.hw : 'wall height', 'this', { anchor: 'middle', bold: true, size: 10 }) + t(MCX, 164, 'price depends on height', null, { anchor: 'middle', fill: C.ink, size: 9.5 })
        : null;
      return frame(unit, title, 'Top view at the ' + (kind === 'head' ? 'pipe' : 'culvert') + ' end',
        '<rect x="12" y="40" width="358" height="190" fill="' + C.soil + '"/>' +
        '<path d="M' + (cx - half + 6) + ' ' + wy + ' L' + (cx - half - (wings === 'PW' ? -6 : 34)) + ' 230 H' + (cx + half + (wings === 'PW' ? -6 : 34)) + ' L' + (cx + half - 6) + ' ' + wy + ' Z" fill="' + C.water + '" opacity="0.55"/>' +
        t(20, 56, 'road embankment', 'ref', { size: 9.5 }) + t(cx, 222, 'channel', 'ref', { anchor: 'middle', size: 9.5 }) + arrow(cx, 182, cx, 208, C.refLine) +
        barrel + (kind === 'wing' ? t(cx, 84, 'culvert', 'other', { anchor: 'middle', bold: true }) : t(cx - bw / 2 - 8, 92, (sz.dia ? sz.dia + ' ' : '') + 'pipe', 'other', { anchor: 'end', bold: true })) +
        rect(cx - half, wy - 6, half * 2, 12, 'this') + wingArt +
        (kind === 'wing' ? t(cx, 168, 'apron: Item 432', 'other', { anchor: 'middle', size: 9.5 }) : '') +
        lead(256, 100, cx + half - 4, wy - 2, 'this') +
        note(260, 76, words(['THIS PRICE', kind === 'head' ? 'concrete headwall' : 'the wingwalls', wingWord, skewWord, kind === 'wing' && sz.hw ? 'wall height ' + sz.hw : '', 'with digging, backfill']), 'this'),
        measure(unit, kind === 'head' ? ['Each end of the pipe', 'that gets a headwall.', 'Two ends = 2 EA.'] : ['Each end of the culvert', '(both wings together).'], front));
    };
  }
  /** Simple side views of the machines paid by the hour. */
  function machine(sz) {
    const wheel = function (x, r) { return '<circle cx="' + x + '" cy="' + (190 - r) + '" r="' + r + '" fill="' + C.thisLine + '"/><circle cx="' + x + '" cy="' + (190 - r) + '" r="' + (r / 2.4).toFixed(1) + '" fill="' + C.white + '"/>'; };
    const cab = function (x, y) { return rect(x, y, 40, 34, 'this') + '<rect x="' + (x + 7) + '" y="' + (y + 6) + '" width="26" height="15" fill="' + C.white + '" stroke="' + C.thisLine + '"/>'; };
    if (has(sz, 'BACKHOE')) {
      return { name: 'backhoe', art: rect(96, 148, 96, 24, 'this') + cab(120, 116) + wheel(112, 13) + wheel(178, 17) +
        line('M192 152 L228 104 L262 138', C.thisLine, 6) + path('M256 136 l14 6 l-6 20 l-14 -8 Z', 'this') + path('M96 160 h-22 v24 h8 v-14 h14 Z', 'this') };
    }
    if (has(sz, 'LOADER')) {
      return { name: 'front end loader', art: rect(104, 146, 104, 26, 'this') + cab(150, 114) + wheel(124, 17) + wheel(192, 17) +
        line('M112 150 L78 168', C.thisLine, 6) + path('M50 150 h30 v30 h-22 Z', 'this') };
    }
    if (has(sz, 'BLAD') || has(sz, 'GRADER')) {
      return { name: 'motor grader', art: line('M70 150 H250', C.thisLine, 8) + cab(196, 112) + rect(196, 146, 60, 24, 'this') + wheel(78, 12) + wheel(212, 13) + wheel(244, 13) +
        path('M124 156 h46 l-6 26 h-34 Z', 'this') + t(147, 204, 'blade', 'this', { anchor: 'middle', size: 9.5 }) };
    }
    return { name: has(sz, 'DOZER') ? 'bulldozer' : 'equipment', art: rect(96, 148, 104, 26, 'this') + cab(136, 116) + rect(90, 172, 116, 18, 'this', 'rx="9"') + wheel(104, 6) + wheel(148, 6) + wheel(192, 6) +
      path('M66 138 Q56 164 68 190 H76 Q66 164 74 138 Z', 'this') + line('M74 164 H96', C.thisLine, 5) };
  }

  /* ---------- SW3P: vegetation and soil cover ---------- */
  const GREEN = '#4f8a3d';
  function grass(x1, x2, y, h) {
    let d = '';
    for (let x = x1; x < x2; x += 7) d += 'M' + x + ' ' + y + ' l-2 ' + (-(h || 9)) + ' M' + x + ' ' + y + ' l2.5 ' + (-(h || 9) + 2) + ' ';
    return line(d, GREEN, 1.4);
  }
  function seedWords(sz) {
    const perm = has(sz, 'PERM'), temp = has(sz, 'TEMP');
    return words([
      perm ? 'permanent grass mix' : temp ? 'temporary cover crop' : '',
      has(sz, 'RURAL') ? 'rural mix' : has(sz, 'URBAN') ? 'urban mix' : '',
      has(sz, 'SAND') ? 'for sandy soil' : has(sz, 'CLAY') ? 'for clay soil' : '',
      has(sz, 'WARM') && has(sz, 'COOL') ? 'warm or cool season' : has(sz, 'WARM') ? 'warm season' : has(sz, 'COOL') ? 'cool season' : ''
    ]);
  }
  function layerSection(unit, sz, opt) {
    const inches = sz.thickIn || 4;
    const th = Math.max(8, Math.min(34, 4 + inches * 2.4));
    const veh = has(sz, 'VEH');
    const u = String(unit).toUpperCase();
    return frame(unit, opt.title, 'Section through the ground',
      soil(170) + rect(12, 170 - th, 358, th, 'this') + grass(20, 232, 170 - th, 8) +
      t(120, 170 - th / 2 + 4, opt.layer, 'this', { anchor: 'middle', bold: true }) + t(120, 200, 'existing ground', 'ref', { anchor: 'middle' }) +
      (sz.thick && !veh ? vdim(196, 170 - th, 170, sz.thick, C.ink, 'left') : '') +
      '<rect x="240" y="58" width="130" height="64" rx="4" fill="' + C.bg + '"/>' + lead(252, 124, 244, 170 - th / 2, 'this') + note(246, 72, words(['THIS PRICE', opt.what, sz.thick && !veh ? sz.thick + ' deep' : veh ? 'measured in the truck' : '']), 'this'),
      measure(unit, u === 'CY' ? (veh ? ['Volume measured in the', 'delivery truck.'] : ['Volume placed.']) : u === 'STA' ? ['Length along the road', 'in 100 ft stations.'] : ['Surface area covered,', 'at the depth in the', 'bid description.']));
  }

  const DRAW = {
    rcp: openCutPipe('rcp', 'concrete pipe', 'Reinforced concrete pipe in a trench. The pipe is this price. The trench, bedding and backfill are Item 400.'),
    cmp: openCutPipe('cmp', 'corrugated metal pipe', 'Corrugated metal pipe in a trench. The pipe is this price. The trench, bedding and backfill are Item 400.'),
    thermo: openCutPipe('thermo', 'plastic pipe', 'Thermoplastic pipe in a trench. The pipe is this price. The trench, bedding and backfill are Item 400.'),
    box: openCutPipe('box', 'box culvert', 'Concrete box culvert in a trench. The box is this price. The trench, bedding and backfill are Item 400.'),

    'drain-pipe': function (unit, sz) {
      const cx = 132;
      const mat = has(sz, 'PVC') ? 'PVC pipe' : has(sz, 'GALV') ? 'galvanized pipe' : 'pipe';
      const m = sz.text.match(/\((SCH\s*\d+|SDR\s*-?\s*\d+)\)/);
      return frame(unit, 'Small drain pipe. Unlike storm pipe, its trench and backfill are included in this price.', 'Section across the trench',
        soil(G) + t(16, G - 6, 'ground', 'ref', { size: 9.5 }) +
        trenchShape(cx, G, 196, 84, 60, 'this') + circle(cx, 174, sz.diaIn ? Math.max(8, Math.min(18, 6 + sz.diaIn)) : 14, 'this', 'fill="' + C.white + '" stroke-width="4"') +
        t(cx, 144, (sz.dia ? sz.dia + ' ' : '') + 'pipe', 'this', { anchor: 'middle', bold: true }) +
        lead(242, 128, cx + 34, 132, 'this') +
        note(246, 124, words(['THIS PRICE', mat + (m ? ' (' + m[1].replace(/\s+/g, ' ') + ')' : '') + ' and fittings', 'plus its trench and backfill']), 'this'),
        measure(unit, ['Along the centerline of', 'the installed pipe.']));
    },

    'struct-ex-pipe': structEx('pipe'),
    'struct-ex-box': structEx('box'),
    'struct-ex-bridge': structEx('bridge'),
    'struct-ex': structEx('generic'),
    'cement-bkfl': specialBackfill('cement'),
    'backfill-other': specialBackfill('other'),

    'cut-pav': function (unit, sz) {
      const kind = has(sz, 'CONC') ? 'concrete' : has(sz, 'ASPH') ? 'asphalt' : has(sz, 'FLEX') ? 'flexible base' : 'pavement';
      return frame(unit, 'Cutting and restoring pavement over a trench. The pavement patch is this price. The digging below is another item.', 'Section across the road',
        soil(G + 16) + pavement(12, 370, G, 16) + t(16, G - 6, 'existing road', 'ref', { size: 9.5 }) +
        rect(86, G - 1, 128, 18, 'this') + line('M86 ' + (G - 10) + ' V' + (G + 22) + ' M214 ' + (G - 10) + ' V' + (G + 22), C.thisLine, 1.5, '2 2') +
        t(150, G - 14, 'saw cut each side', 'this', { anchor: 'middle', size: 9.5 }) +
        rect(92, G + 18, 116, 108, 'other') + pipeEnd(150, 194, 20, 'other', 'rcp') +
        t(150, 130, 'digging and pipe:', 'other', { anchor: 'middle' }) + t(150, 143, 'other items', 'other', { anchor: 'middle', bold: true }) +
        lead(246, 132, 206, G + 9, 'this') + note(250, 136, ['THIS PRICE', 'cut the ' + kind + ',', 'then patch it back'], 'this'),
        measure(unit, ['Surface area of the', 'pavement cut and', 'restored.']));
    },

    'trench-protect': function (unit) {
      const cx = 140;
      return frame(unit, 'Trench excavation protection: a shield or shoring that keeps a deep trench from caving in. Paid by the foot of trench.', 'Section across a deep trench',
        soil(70) + t(16, 64, 'ground', 'ref', { size: 9.5 }) +
        rect(cx - 44, 70, 88, 144, 'other', 'fill="' + C.white + '"') +
        rect(cx - 44, 64, 9, 138, 'this') + rect(cx + 35, 64, 9, 138, 'this') +
        line('M' + (cx - 35) + ' 92 H' + (cx + 35) + ' M' + (cx - 35) + ' 140 H' + (cx + 35), C.thisLine, 4) +
        pipeEnd(cx, 190, 18, 'other', 'rcp') + t(cx, 120, 'braces', 'this', { anchor: 'middle', size: 9.5 }) +
        vdim(72, 70, 214, 'over 5 ft', C.ink, 'left') +
        lead(242, 100, cx + 42, 104, 'this') + note(246, 96, ['THIS PRICE', 'the trench shield or', 'shoring only'], 'this') +
        lead(242, 180, cx + 18, 190, 'other') + note(246, 176, ['Other items', 'the pipe, the digging'], 'other'),
        measure(unit, ['Along the trench,', 'only where it is deeper', 'than 5 ft.'],
          soil(96, MX + 8, MX + MW - 8, 150) + rect(MX + 20, 100, MW - 40, 40, 'this') + hdim(MX + 20, MX + MW - 20, 160, '') + t(MCX, 124, 'trench (side view)', 'this', { anchor: 'middle', size: 9.5 })));
    },

    shoring: function (unit, sz) {
      const coffer = has(sz, 'COFFERDAM');
      const tie = has(sz, 'TIE BACK') || has(sz, 'ANCHORED');
      const nail = has(sz, 'SOIL NAIL');
      const rail = has(sz, 'RAILR');
      let extra = '';
      if (tie) extra = line('M150 100 L70 132 M150 144 L70 176', C.thisLine, 2.5) + rect(60, 126, 12, 12, 'this') + rect(60, 170, 12, 12, 'this') + t(64, 118, 'anchors', 'this', { anchor: 'middle', size: 9.5 });
      if (nail) extra = line('M150 96 L84 112 M150 124 L84 140 M150 152 L84 168 M150 180 L84 196', C.thisLine, 2.5) + t(64, 106, 'soil nails', 'this', { anchor: 'middle', size: 9.5 });
      const kindWord = coffer ? 'cofferdam (keeps water out)' : nail ? 'soil nail wall' : tie ? 'wall with tie-back anchors' : 'the shoring wall';
      return frame(unit, 'Temporary special shoring: a wall that holds the ground or water back next to an excavation. Paid by the square foot of wall face.', 'Section through the shoring wall',
        (coffer
          ? soilPoly('M12 230 V180 H150 V230 Z') + '<rect x="12" y="92" width="138" height="88" fill="' + C.water + '" opacity="0.75"/>' + t(80, 140, 'water held back', 'ref', { anchor: 'middle' })
          : soilPoly('M12 230 V74 H150 V230 Z') + t(80, 220, 'ground being held back', 'ref', { anchor: 'middle', size: 9.5 })) +
        (rail && !coffer ? rect(40, 66, 70, 8, 'ref') + t(75, 60, 'railroad track', 'ref', { anchor: 'middle', size: 9.5 }) : '') +
        soilPoly('M150 230 V196 H370 V230 Z') +
        rect(148, 62, 11, 160, 'this') + extra +
        t(230, 188, 'excavation', 'ref', { anchor: 'middle' }) +
        vdim(176, coffer ? 92 : 74, 196, 'height', C.ink) +
        lead(252, 96, 160, 100, 'this') + note(256, 92, ['THIS PRICE', kindWord, 'put in and taken out'], 'this'),
        measure(unit, ['Face of the wall:', 'its length x the height', 'it holds back.'],
          rect(MX + 30, 92, MW - 60, 50, 'this') + hdim(MX + 30, MX + MW - 30, 156, 'length') + t(MX + 24, 120, 'H', 'this', { anchor: 'end', bold: true })));
    },

    'riprap-stone': riprap('stone'),
    'riprap-conc': riprap('conc'),
    'riprap-bed': riprap('bed'),

    'riprap-mow': function (unit, sz) {
      return frame(unit, 'Concrete mow strip: a thin concrete strip under a guardrail or fence so grass does not need trimming there.', 'Section across the mow strip',
        soil(150) +
        line('M40 150 q4 -12 8 0 q4 -10 8 0 q4 -12 8 0 M236 150 q4 -12 8 0 q4 -10 8 0 q4 -12 8 0', '#5f8f4e', 1.5) +
        rect(86, 148, 130, 13, 'this') +
        rect(146, 84, 9, 76, 'ref') + rect(132, 92, 9, 26, 'ref', 'rx="3"') + t(118, 82, 'guardrail post', 'ref', { anchor: 'end', size: 9.5 }) +
        hdim(86, 216, 180, 'strip width', C.ink) + t(34, 142, 'grass', 'ref', { size: 9.5 }) +
        lead(238, 112, 204, 152, 'this') + note(226, 96, ['THIS PRICE', 'concrete strip', sz.thick ? sz.thick + ' thick' : ''], 'this'),
        measure(unit, ['Area of the strip x', 'the thickness shown', 'on the plans.']));
    },

    'riprap-flume': function (unit) {
      return frame(unit, 'Concrete riprap flume: a concrete chute that carries water down a slope.', 'Section across the flume',
        soil(120) +
        path('M56 120 H86 L112 176 H190 L216 120 H246 V132 H224 L198 190 H104 L78 132 H56 Z', 'this') +
        '<path d="M96 142 H206 L190 176 H112 Z" fill="' + C.water + '" opacity="0.8"/>' + t(151, 163, 'water', 'ref', { anchor: 'middle', size: 9.5 }) +
        lead(240, 164, 204, 178, 'this') + note(228, 160, ['THIS PRICE', 'concrete and', 'steel'], 'this'),
        measure(unit, ['Area of concrete x', 'the thickness shown', 'on the plans.']));
    },

    gabion: function (unit, sz) {
      const grid = function (x, y) { return rect(x, y, 62, 36, 'this') + line('M' + (x + 20) + ' ' + y + ' v36 M' + (x + 41) + ' ' + y + ' v36 M' + x + ' ' + (y + 18) + ' h62', C.thisLine, 0.8) + stones([[x + 10, y + 9, 5, 4], [x + 31, y + 10, 5, 4], [x + 52, y + 9, 5, 4], [x + 11, y + 27, 5, 4], [x + 31, y + 27, 5, 4], [x + 51, y + 27, 5, 4]], 'this'); };
      return frame(unit, 'Gabions: wire baskets filled with stone, stacked to hold a bank.', 'Section through a gabion wall',
        soilPoly('M12 230 V88 H96 V124 H128 V160 H160 V196 H370 V230 Z') +
        grid(160, 160) + grid(128, 124) + grid(96, 88) + grid(98, 160) +
        t(48, 110, 'bank', 'ref', { anchor: 'middle' }) +
        lead(252, 110, 188, 132, 'this') + note(256, 90, words(['THIS PRICE', (has(sz, 'PVC') ? 'PVC-coated' : has(sz, 'GALV') ? 'galvanized' : '') + ' wire baskets', sz.box ? 'each ' + sz.box.label : '', 'filled with stone']), 'this'),
        measure(unit, ['Volume of the filled', 'baskets in place.']));
    },

    'gabion-mat': function (unit, sz) {
      return frame(unit, 'Gabion mattress: a thin, wide wire basket of stone laid on a slope or channel bottom.', 'Section through the slope',
        soilPoly('M12 230 V96 H96 L240 196 H370 V230 Z') +
        path('M96 96 L240 196 H262 L262 180 L108 80 Z', 'this') +
        line('M132 97 l-10 14 M158 114 l-10 14 M184 131 l-10 14 M210 148 l-10 14 M236 165 l-10 14', C.thisLine, 0.9) +
        stones([[118, 97, 5, 4], [144, 114, 5, 4], [170, 131, 5, 4], [196, 148, 5, 4], [222, 165, 5, 4], [248, 184, 5, 4]], 'this') +
        '<rect x="14" y="140" width="96" height="46" rx="4" fill="' + C.soil + '"/>' + note(18, 153, ['THIS PRICE', 'wire mattress', sz.thick ? 'with stone, ' + sz.thick : 'filled with stone'], 'this') +
        lead(100, 150, 150, 124, 'this'),
        measure(unit, String(unit).toUpperCase() === 'CY' ? ['Volume of the filled', 'mattress in place.'] : ['Surface area covered', 'by the mattress.']));
    },

    inlet: function (unit, sz) {
      const curb = has(sz, 'PCO') || has(sz, 'PCU') || has(sz, 'CURB') || /\(CO\)/.test(sz.text);
      return curb ? curbInlet(unit, sz) : dropInlet(unit, sz);
    },

    manhole: function (unit, sz) {
      const riser = has(sz, 'RISER ONLY');
      const round = has(sz, 'PRM');
      const m = sz.text.match(/\((TY\s*[A-Z]+|PRM)\)/);
      const type = m ? m[1].replace(/^TY\s*/, '') : '';
      const size = round && sz.dia ? sz.dia + ' round' : sz.box ? sz.box.label + ' base' : '';
      return frame(unit, 'Manhole, complete: base, walls, cone, ring and cover. The pipes are other items.', 'Section through a manhole',
        soil(G) + pavement(12, 370, G - 2, 8) +
        rect(12, 170, 100, 24, 'other') + rect(168, 170, 202, 24, 'other') + t(60, 186, 'pipe in', 'other', { anchor: 'middle' }) + t(310, 186, 'pipe out: other item', 'other', { anchor: 'middle' }) +
        (riser
          ? rect(110, 144, 60, 62, 'ref') + path('M127 ' + (G + 4) + ' H153 V144 H127 Z', 'this') + '<rect x="123" y="' + (G - 3) + '" width="34" height="7" rx="2" fill="' + C.thisLine + '"/>' + t(140, 180, 'base', 'ref', { anchor: 'middle' })
          : manholeShape(140, G, 206, 'this')) +
        t(140, G - 10, 'ring and cover', 'this', { anchor: 'middle', size: 9.5 }) +
        (size && !riser ? t(140, 164, round ? sz.dia : sz.box.label, 'this', { anchor: 'middle', bold: true, size: 10 }) : '') +
        lead(242, 122, riser ? 153 : 160, riser ? 124 : 138, 'this') +
        note(246, 110, words(['THIS PRICE', riser ? 'the riser section only' : 'whole manhole' + (type ? ', type ' + type : ''), riser ? '' : size, 'with digging, backfill']), 'this'),
        measure(unit, ['Each complete manhole.', 'Depth does not change', 'the count.']));
    },

    junction: function (unit, sz) {
      const b = boxDims(sz, 100, 80);
      const cx = 140, by = 206, x = cx - b.w / 2, y = by - b.h;
      const cip = has(sz, 'CIP');
      return frame(unit, 'Junction box, complete: a buried concrete box where pipes meet. The pipes are other items.', 'Section through a junction box',
        soil(G) +
        rect(12, by - 44, x - 12 + 6, 26, 'other') + rect(x + b.w - 6, by - 50, 370 - (x + b.w - 6), 34, 'other') + t(50, by - 27, 'pipe', 'other', { anchor: 'middle' }) + t(310, by - 29, 'pipes: other items', 'other', { anchor: 'middle' }) +
        rect(x, y, b.w, b.h, 'this') + '<rect x="' + (x + 7) + '" y="' + (y + 7) + '" width="' + (b.w - 14) + '" height="' + (b.h - 14) + '" fill="' + C.white + '" stroke="' + C.thisLine + '"/>' +
        t(cx, y + b.h / 2 + 4, sz.box ? sz.box.label : 'box', 'this', { anchor: 'middle', bold: true, size: 10 }) +
        lead(242, 122, x + b.w - 6, y + 4, 'this') +
        note(246, 112, words(['THIS PRICE', 'whole junction box', has(sz, 'PJB') ? 'precast (type PJB)' : cip ? 'cast in place' : '', 'with digging, backfill']), 'this'),
        measure(unit, ['Each complete junction', 'box.']));
    },

    headwall: culvertEnd('head'),

    wingwall: culvertEnd('wing'),

    set: function (unit, sz) {
      const ratio = sz.ratio || 4;
      const run = 96 + ratio * 24, x0 = 64, yTop = 104, yBot = 200;
      const xAt = function (y) { return x0 + (y - yTop) * run / (yBot - yTop); };
      const ty2 = /TY\s*II\b/.test(sz.text);
      const isBox = !!sz.span;
      const h = isBox ? Math.max(24, Math.min(54, 16 + parseInt(sz.hw || '4', 10) * 4)) : Math.round(pipeRadius(sz, 9, 22) * 2);
      const yT = yBot - 4 - h, yB = yBot - 4, xT = xAt(yT), xB = xAt(yB);
      const parallel = /\(P\)/.test(sz.text), crossD = /\(C\)/.test(sz.text);
      const mat = has(sz, 'RCP') ? 'concrete pipe' : has(sz, 'CMP') ? 'metal pipe' : has(sz, '(TP)') ? 'plastic pipe' : isBox ? 'box culvert' : 'pipe';
      const barrel = rect(12, yT, xT - 30 - 12, h, 'other') + t((xT - 18) / 2, yT + h / 2 + 4, isBox ? 'box: other item' : 'pipe: other item', 'other', { anchor: 'middle', size: 9.5 });
      let end, lines;
      if (ty2) {
        // mitered pipe end with a concrete collar on the slope
        end = path('M' + (xT - 46).toFixed(1) + ' ' + (yAtX(xT - 46) - 6).toFixed(1) + ' L' + (xB + 20).toFixed(1) + ' ' + (yAtX(xB + 20) - 6).toFixed(1) + ' L' + (xB + 20).toFixed(1) + ' ' + yAtX(xB + 20).toFixed(1) + ' L' + (xT - 46).toFixed(1) + ' ' + yAtX(xT - 46).toFixed(1) + ' Z', 'this') +
          path('M' + (xT - 30).toFixed(1) + ' ' + yT + ' H' + xT.toFixed(1) + ' L' + xB.toFixed(1) + ' ' + yB + ' H' + (xT - 30).toFixed(1) + ' Z', 'this');
        lines = words(['THIS PRICE', 'Type II: pipe end cut to the slope, with a concrete collar', sz.dia ? 'for ' + sz.dia + ' ' + mat : sz.des ? 'for ' + mat + ', ' + sz.des : '']);
      } else {
        // concrete end section with side walls sloped to match
        end = path('M' + (xT - 30).toFixed(1) + ' ' + (yT - 8) + ' H' + (xT - 6).toFixed(1) + ' L' + (xB + 16).toFixed(1) + ' ' + (yB - 2) + ' V' + (yB + 8) + ' H' + (xT - 30).toFixed(1) + ' Z', 'this') +
          line('M' + (xT + 14).toFixed(1) + ' ' + (yAtX(xT + 14) + 6).toFixed(1) + ' L' + (xB - 4).toFixed(1) + ' ' + (yAtX(xB - 4) + 6).toFixed(1), C.thisLine, 3.5, '16 6');
        lines = words(['THIS PRICE', 'Type I: concrete end section sloped to match the bank',
          isBox ? 'for a box ' + sz.span + ' wide, ' + (sz.hw || '') + ' high' : sz.dia ? 'for ' + sz.dia + ' pipe' : '']);
      }
      function yAtX(x) { return yTop + (x - x0) * (yBot - yTop) / run; }
      return frame(unit, 'Safety end treatment: the sloped end on a culvert so a car that leaves the road can drive over it safely.', 'Side view at the culvert end',
        soilPoly('M12 230 V' + yTop + ' H' + x0 + ' L' + (x0 + run) + ' ' + yBot + ' H370 V230 Z') + pavement(12, x0 - 8, yTop - 8, 8) +
        t(16, yTop - 14, parallel ? 'driveway or side road' : 'road', 'ref', { size: 9.5 }) +
        barrel + end +
        t(x0 + run * 0.34, yAtX(x0 + run * 0.34) - 16, 'slope ' + (sz.slope || 'to match'), 'ref', { size: 9.5, bold: true }) +
        '<rect x="232" y="44" width="138" height="72" rx="4" fill="' + C.bg + '"/>' + note(238, 58, lines, 'this') +
        t(366, 226, parallel ? 'parallel drainage (P)' : crossD ? 'cross drainage (C)' : '', 'ref', { anchor: 'end', size: 9.5 }),
        measure(unit, ['Each barrel at each end.', 'A 2-barrel culvert with', 'both ends treated = 4.']));
    },

    runners: function (unit) {
      const cx = 132, cy = 150;
      return frame(unit, 'Pipe runners: steel bars across the opening of a safety end treatment so a wheel cannot drop in.', 'Front view of the pipe opening',
        soilPoly('M12 230 V96 H370 V230 Z') +
        rect(cx - 62, cy - 50, 124, 100, 'other') + t(cx, cy - 36, 'safety end (SET)', 'other', { anchor: 'middle', size: 9.5 }) +
        '<circle cx="' + cx + '" cy="' + (cy + 6) + '" r="32" fill="' + C.white + '" stroke="' + C.otherLine + '" stroke-width="2" stroke-dasharray="6 4"/>' +
        line('M' + (cx - 44) + ' ' + (cy - 8) + ' H' + (cx + 44) + ' M' + (cx - 46) + ' ' + (cy + 6) + ' H' + (cx + 46) + ' M' + (cx - 44) + ' ' + (cy + 20) + ' H' + (cx + 44), C.thisLine, 5) +
        lead(232, 138, cx + 44, cy + 6, 'this') + note(226, 122, ['THIS PRICE', 'the steel bars', 'and hardware'], 'this'),
        measure(unit, ['Each runner or each', 'assembly, as the bid', 'description says.']));
    },

    grate: function (unit, sz) {
      const cover = has(sz, 'RING') || has(sz, 'COVER');
      const hatch = has(sz, 'HATCH');
      const bridge = has(sz, 'BRIDGE');
      const name = cover ? 'ring and cover' : hatch ? 'access hatch' : has(sz, 'FRAME') ? 'grate and frame' : 'grate';
      const bars = cover || hatch ? '' : line('M108 ' + (G - 4) + ' v16 M124 ' + (G - 4) + ' v16 M140 ' + (G - 4) + ' v16 M156 ' + (G - 4) + ' v16 M172 ' + (G - 4) + ' v16', C.thisLine, 2.5);
      return frame(unit, name.charAt(0).toUpperCase() + name.slice(1) + ' bought on its own. On a complete inlet or manhole it is already included in that item.', 'Section at the top of the structure',
        soil(G) + pavement(12, 370, G - 2, 9) + (bridge ? t(18, G - 8, 'bridge deck', 'ref', { size: 9.5 }) : '') +
        rect(92, G + 12, 96, 104, 'other') + '<rect x="100" y="' + (G + 12) + '" width="80" height="96" fill="' + C.white + '" stroke="none"/>' +
        t(140, 160, bridge ? 'bridge drain' : 'inlet or manhole', 'other', { anchor: 'middle' }) + t(140, 173, bridge ? 'below' : 'Item 465', 'other', { anchor: 'middle', bold: !bridge }) +
        rect(92, G - 4, 96, 16, 'this') + bars +
        lead(242, 52, 184, G - 2, 'this') + note(246, 46, words(['THIS PRICE', 'the ' + name + ' only', sz.dia ? sz.dia + ' diameter' : sz.box ? sz.box.label : '', 'installed']), 'this'),
        measure(unit, ['Each one bought on its', 'own, not as part of a', 'complete inlet.']));
    },

    relay: function (unit, sz) {
      return frame(unit, 'Remove and re-lay pipe: dig up an existing pipe and install it again in a new place.', 'Section: old and new location',
        soil(G) +
        circle(64, 172, 22, 'ref', 'stroke-dasharray="3 3" fill="' + C.white + '"') + t(64, 136, 'old location', 'ref', { anchor: 'middle', size: 9.5 }) + t(64, 176, 'empty', 'ref', { anchor: 'middle', size: 9.5 }) +
        arrow(92, 172, 128, 172) + t(110, 164, 'move', 'this', { anchor: 'middle', size: 9.5 }) +
        trenchShape(184, G, 206, 104, 76, 'other') + t(184, 110, 'new trench: Item 400', 'other', { anchor: 'middle', size: 9.5 }) +
        pipeEnd(184, 174, 24, 'this', 'rcp') + (sz.dia ? t(184, 178, sz.dia, 'this', { anchor: 'middle', bold: true, size: 10 }) : '') +
        '<rect x="232" y="128" width="76" height="56" rx="4" fill="' + C.soil + '"/>' + note(236, 142, ['THIS PRICE', 'take out, haul,', 're-lay the', 'same pipe'], 'this'),
        measure(unit, ['Along the flow line of', 'the pipe as re-laid.']));
    },

    'trench-drain': function (unit) {
      return frame(unit, 'Trench drain: a long grated channel set into the pavement. Its excavation is included.', 'Section across the drain',
        soil(G + 12) + pavement(12, 370, G, 12) + t(16, G - 6, 'pavement', 'ref', { size: 9.5 }) +
        path('M100 ' + G + ' H180 V178 H100 Z', 'this') +
        '<rect x="118" y="' + (G + 7) + '" width="44" height="58" fill="' + C.white + '" stroke="' + C.thisLine + '"/>' +
        '<rect x="114" y="' + (G - 1) + '" width="52" height="7" fill="' + C.thisLine + '"/>' + line('M122 ' + (G - 1) + ' v7 M131 ' + (G - 1) + ' v7 M140 ' + (G - 1) + ' v7 M149 ' + (G - 1) + ' v7 M158 ' + (G - 1) + ' v7', C.white, 2) +
        '<rect x="119" y="146" width="42" height="18" fill="' + C.water + '"/>' +
        t(140, G - 8, 'grate', 'this', { anchor: 'middle', size: 9.5 }) +
        lead(222, 140, 176, 150, 'this') + note(216, 124, ['THIS PRICE', 'channel, grate,', 'concrete, digging'], 'this'),
        measure(unit, ['Along the pavement', 'surface, end to end of', 'the drain.']));
    },

    'slot-drain': function (unit, sz) {
      return frame(unit, 'Slotted drain: a pipe with a narrow slot at the pavement surface that lets water in along its length.', 'Section across the drain',
        soil(G + 12) + pavement(12, 370, G, 12) + t(16, G - 6, 'pavement', 'ref', { size: 9.5 }) +
        path('M134 ' + G + ' H146 V136 H134 Z', 'this') + '<rect x="137.5" y="' + G + '" width="5" height="40" fill="' + C.white + '"/>' +
        pipeEnd(140, 160, 26, 'this', 'cmp') + (sz.dia ? t(140, 164, sz.dia, 'this', { anchor: 'middle', bold: true, size: 10 }) : '') +
        t(140, G - 8, 'slot', 'this', { anchor: 'middle', size: 9.5 }) +
        lead(222, 140, 166, 152, 'this') + note(216, 124, ['THIS PRICE', 'slotted pipe and', 'its digging'], 'this'),
        measure(unit, ['Along the pavement', 'surface, end to end of', 'the drain.']));
    },

    'jack-pipe': jacked('pipe'),
    'jack-box': jacked('box'),

    adjust: function (unit, sz) {
      const cap = has(sz, 'CAP');
      const what = has(sz, 'INLET') ? 'inlet' : has(sz, 'VALVE') ? 'valve box' : has(sz, 'METER') ? 'meter box' : has(sz, 'BOX') ? 'utility box' : 'manhole';
      return frame(unit, 'Adjusting an existing manhole or inlet: raise or lower its top to match a new surface, or cap it.', 'Section through the existing ' + what,
        soil(G) + pavement(12, 370, G - 14, 9) + t(304, G - 18, 'new surface', 'ref', { anchor: 'end', size: 9.5 }) +
        line('M12 ' + (G + 6) + ' H370', C.refLine, 1.2, '5 4') + t(304, G + 18, 'old surface', 'ref', { anchor: 'end', size: 9.5 }) +
        path('M110 206 V140 L127 ' + (G + 10) + ' H153 L170 140 V206 Z', 'ref') + t(140, 178, 'existing', 'ref', { anchor: 'middle' }) + t(140, 191, what, 'ref', { anchor: 'middle' }) +
        rect(124, G - 12, 32, G + 10 - (G - 12), 'this') + (cap ? '' : '<rect x="120" y="' + (G - 17) + '" width="40" height="6" rx="2" fill="' + C.thisLine + '"/>') +
        (cap ? '' : arrow(96, G + 8, 96, G - 14)) +
        lead(214, 130, 156, G, 'this') + note(208, 126, ['THIS PRICE', cap ? 'cap the top' : 'new top section', 'to the new level'], 'this'),
        measure(unit, ['Each manhole or inlet', 'adjusted or capped.']));
    },

    clean: function (unit) {
      return frame(unit, 'Cleaning an existing culvert: removing the dirt and debris that has filled the barrel.', 'Side view through the culvert',
        soilPoly('M12 230 V196 H50 L96 100 H224 L270 196 H370 V230 Z') + pavement(96, 224, 94, 8) + t(160, 88, 'road', 'ref', { anchor: 'middle', size: 9.5 }) +
        rect(40, 160, 240, 36, 'ref', 'fill="' + C.white + '"') +
        path('M44 194 Q90 168 140 182 T276 180 V194 Z', 'this') +
        t(160, 174, 'existing culvert', 'ref', { anchor: 'middle', size: 9.5 }) +
        arrow(262, 188, 300, 176) +
        '<rect x="204" y="108" width="104" height="44" rx="4" fill="' + C.bg + '" opacity="0.92"/>' + lead(226, 150, 204, 186, 'this') + note(210, 122, ['THIS PRICE', 'remove the silt', 'and haul it off'], 'this'),
        measure(unit, String(unit).toUpperCase() === 'CY' ? ['Volume of material', 'cleaned out, measured', 'where it sits.'] : ['Each culvert cleaned,', 'no matter how many', 'barrels it has.']));
    },

    remove: function (unit, sz) {
      let k = 'pipe', what = 'pipe';
      const map = [['DRIVEWAY', 'drive', 'driveway culvert'], ['DRWY', 'drive', 'driveway culvert'], ['BOX CULV', 'box', 'box culvert'], ['JUNCTION', 'junction', 'junction box'],
        ['INLET', 'inlet', 'inlet'], ['MANHOLE', 'manhole', 'manhole'], ['HEADWALL', 'headwall', 'headwall'], ['WINGWALL', 'wingwall', 'wingwall'],
        ['(SET)', 'set', 'safety end'], ['RIPRAP', 'riprap', 'rock riprap'], ['GABION', 'gabion', 'gabions'], ['FLUME', 'flume', 'drainage flume'], ['PIPE', 'pipe', 'pipe']];
      for (let i = 0; i < map.length; i++) if (has(sz, map[i][0])) { k = map[i][1]; what = map[i][2]; break; }
      const surface = k === 'riprap' || k === 'gabion' || k === 'set' || k === 'wingwall' || k === 'headwall' || k === 'flume';
      const u = String(unit).toUpperCase();
      return frame(unit, 'Removing an existing ' + what + ': take it out, haul it away, and fill the hole.', 'Existing ' + what + ' to be removed',
        (surface ? soil(196) : soil(G)) + REMOVE[k]() +
        truck(270, surface ? 190 : G - 6) + arrow(surface ? 226 : 200, surface ? 150 : 124, surface ? 266 : 262, surface ? 172 : G - 22, '#b3261e') +
        note(surface ? 16 : 246, surface ? 60 : 150, ['THIS PRICE', 'take out the ' + what + ',', 'haul it away,', 'fill the hole'], 'this'),
        measure(unit, u === 'LF' ? ['Length removed,', 'in feet.'] : u === 'CY' ? ['Volume removed.'] : ['Each ' + what + ' removed.', 'A new one is a', 'separate item.']));
    },

    'silt-fence': function (unit, sz) {
      const inlet = has(sz, 'INLET');
      const rem = removing(sz);
      if (inlet) {
        return frame(unit, 'Sediment control fence used as inlet protection: fabric fence around a storm inlet so mud does not wash in.', 'Silt fence around an inlet',
          soil(180) +
          rect(150, 180, 80, 44, 'ref') + rect(144, 174, 92, 8, 'ref') + t(190, 206, 'inlet', 'ref', { anchor: 'middle' }) +
          path('M120 116 V180 H126 V116 Z', 'this') + path('M254 116 V180 H260 V116 Z', 'this') + rect(124, 120, 132, 54, 'this', 'fill-opacity="0.45"') +
          '<path d="M60 180 Q98 152 120 164 V180 Z" fill="#c9b48a" stroke="' + C.soilLine + '"/>' +
          arrow(30, 150, 76, 160, '#3b82c4') + t(30, 142, 'muddy runoff', 'ref', { size: 9.5 }) + t(190, 150, 'fabric fence', 'this', { anchor: 'middle', bold: true }) +
          lead(280, 104, 258, 124, 'this') + note(272, 72, ['THIS PRICE', 'fence around', 'the inlet'], 'this'),
          measure(unit, ['Length of fence around', 'the inlet, in feet.']));
      }
      return frame(unit, 'Temporary sediment control fence (silt fence): fabric on posts that lets water through and holds mud back.', 'Side view of the silt fence',
        soil(180) +
        path('M150 110 V180 L150 196 H134 V180 Z', 'this', 'fill-opacity="0.5"') +
        line('M150 110 V180', C.thisLine, 3) + rect(152, 96, 7, 110, 'this') +
        '<path d="M60 180 Q118 150 148 160 V180 Z" fill="#c9b48a" stroke="' + C.soilLine + '"/>' + t(100, 198, 'mud stays here', 'ref', { anchor: 'middle', size: 9.5 }) +
        arrow(40, 150, 86, 158, '#3b82c4') + t(40, 142, 'muddy runoff', 'ref', { size: 9.5 }) +
        arrow(170, 164, 206, 168, '#3b82c4') + t(176, 158, 'clear water', 'ref', { size: 9.5 }) +
        t(128, 214, 'fabric buried', 'this', { anchor: 'end', size: 9.5 }) + t(166, 92, 'post', 'this', { size: 9.5 }) +
        (rem ? removedMark(128, 92, 40, 112) : '') +
        lead(252, 110, 160, 118, 'this') + note(256, 106, rem ? ['THIS PRICE', 'taking the fence out'] : ['THIS PRICE', 'fabric, posts, and', 'trenching it in'], 'this'),
        measure(unit, ['Length of fence,', 'in feet.']));
    },

    'rock-dam': function (unit, sz) {
      const rem = removing(sz);
      const m = sz.text.match(/TY\s*(\d)/);
      const ty = m ? Number(m[1]) : 0;
      const tall = ty === 3, mesh = ty === 2 || ty === 3, sack = ty === 4;
      const top = tall ? 112 : 136, cx = 156;
      const pts = [];
      for (let y = 183, row = 0; y > top + 4; y -= 12, row++) {
        const halfW = 54 - (183 - y) * (54 - 18) / (183 - top);
        for (let x = cx - halfW + 6 + (row % 2) * 6; x < cx + halfW - 2; x += 15) pts.push([x, y]);
      }
      const outline = 'M' + (cx - 60) + ' 190 L' + (cx - 22) + ' ' + top + ' H' + (cx + 22) + ' L' + (cx + 60) + ' 190 Z';
      const typeWord = ty === 1 ? 'Type 1: loose rock, no wire' : ty === 2 ? 'Type 2: wrapped in wire mesh' : ty === 3 ? 'Type 3: taller, in wire mesh' : ty === 4 ? 'Type 4: rock in wire sacks' : '';
      return frame(unit, 'Rock filter dam: a low pile of rock across a ditch that slows the water and traps sediment.', 'Side view along the ditch',
        soil(190) +
        '<path d="M12 190 V' + (top + 18) + ' H' + (cx - 30) + ' L' + (cx - 60) + ' 190 Z" fill="' + C.water + '" opacity="0.75"/>' + t(52, 178, 'water ponds', 'ref', { anchor: 'middle', size: 9.5 }) +
        (sack ? '' : path(outline, 'this', 'fill-opacity="0.35"' + (mesh ? ' stroke-width="3"' : ' stroke="none"'))) +
        (sack ? rect(cx - 56, 170, 54, 20, 'this', 'rx="9"') + rect(cx + 2, 170, 54, 20, 'this', 'rx="9"') + rect(cx - 27, 150, 54, 20, 'this', 'rx="9"') : stones(pts, 'this')) +
        (mesh ? t(cx, top - 6, 'wire mesh wrap', 'this', { anchor: 'middle', size: 9.5 }) : '') +
        arrow(20, top - 8, 70, top - 8, '#3b82c4') + t(20, top - 16, 'flow', 'ref', { size: 9.5 }) + arrow(cx + 70, 180, cx + 104, 180, '#3b82c4') +
        (rem ? removedMark(cx - 60, top, 120, 190 - top) : '') +
        lead(252, 92, cx + 26, top + 22, 'this') + note(256, 72, words(['THIS PRICE', rem ? 'taking the dam out' : 'building the rock dam', rem ? '' : typeWord]), 'this'),
        measure(unit, String(unit).toUpperCase() === 'CY' ? ['Volume of rock', 'in the dam.'] : ['Along the top of the', 'dam, from bank to', 'bank.']));
    },

    'ec-log': function (unit, sz) {
      const rem = removing(sz);
      const r = sz.diaIn ? Math.max(11, Math.min(26, 6 + sz.diaIn)) : 18;
      const cy = 146 - r;
      return frame(unit, 'Erosion control log: a mesh tube of straw or wood fiber staked on a slope to slow runoff.', 'Section across the log',
        soilPoly('M12 230 V112 L370 200 V230 Z') +
        circle(150, cy, r, 'this') + line('M' + (150 - r * 0.6) + ' ' + (cy - r * 0.6) + ' l' + (r * 1.2) + ' ' + (r * 1.2) + ' M' + (150 - r * 0.85) + ' ' + cy + ' l' + (r * 0.85) + ' ' + (r * 0.85) + ' M150 ' + (cy - r * 0.85) + ' l' + (r * 0.85) + ' ' + (r * 0.85), C.thisLine, 0.8) +
        rect(147, cy - r - 12, 6, r * 2 + 50, 'this') + t(150, cy - r - 16, 'stake', 'this', { anchor: 'middle', size: 9.5 }) +
        '<path d="M92 132 Q116 120 ' + (150 - r) + ' ' + (cy + 4) + ' L' + (150 - r) + ' 146 Z" fill="#c9b48a" stroke="' + C.soilLine + '"/>' +
        arrow(34, 100, 86, 116, '#3b82c4') + t(34, 92, 'runoff', 'ref', { size: 9.5 }) +
        (sz.dia && !rem ? vdim(150 + r + 12, cy - r, cy + r, sz.dia, C.ink) : '') +
        (rem ? removedMark(150 - r - 6, cy - r - 6, r * 2 + 12, r * 2 + 12) : '') +
        lead(252, 96, 150 + r * 0.7, cy - r * 0.7, 'this') + note(256, 76, words(['THIS PRICE', rem ? 'taking the logs out' : (sz.dia ? sz.dia + ' ' : '') + 'log, staked down', rem ? '' : 'and kept in repair']), 'this'),
        measure(unit, ['Along the top of the', 'log, in feet.']));
    },

    sandbag: function (unit, sz) {
      const bag = function (x, y) { return rect(x, y, 44, 17, 'this', 'rx="7"'); };
      return frame(unit, 'Sandbags for erosion control, stacked into a small berm.', 'Side view of a sandbag berm',
        soil(190) +
        bag(64, 172) + bag(110, 172) + bag(156, 172) + bag(87, 154) + bag(133, 154) + bag(110, 136) +
        arrow(20, 160, 56, 166, '#3b82c4') + t(20, 152, 'runoff', 'ref', { size: 9.5 }) +
        lead(232, 124, 160, 146, 'this') + note(226, 104, ['THIS PRICE', 'the sandbags,', 'placed'], 'this'),
        measure(unit, String(unit).toUpperCase() === 'LF' ? ['Along the top of the', 'sandbag berm, in feet.'] : ['Each sandbag.']));
    },

    'paved-flume': function (unit, sz) {
      const rem = removing(sz);
      return frame(unit, 'Temporary paved flume: a paved chute that carries runoff down a slope without washing it out.', 'Side view down the slope',
        soilPoly('M12 230 V96 H80 L230 190 H370 V230 Z') +
        path('M62 96 H82 L230 189 H270 V199 H226 L78 106 H62 Z', 'this') +
        stones([[248, 184, 6, 5], [262, 185, 6, 5], [276, 190, 6, 5]], 'this') + t(262, 214, 'outlet pad', 'this', { anchor: 'middle', size: 9.5 }) +
        arrow(100, 100, 150, 131, '#3b82c4') + t(20, 88, 'top of slope', 'ref', { size: 9.5 }) +
        (rem ? removedMark(62, 96, 210, 104) : '') +
        lead(252, 112, 190, 158, 'this') + note(256, 84, rem ? ['THIS PRICE', 'taking the flume out'] : ['THIS PRICE', 'paved chute and', 'outlet pad'], 'this'),
        measure(unit, ['Surface area of the', 'flume, including the', 'outlet pad.']));
    },

    'con-exit': function (unit, sz) {
      const rem = removing(sz);
      const m = sz.text.match(/TY\s*(\d)/);
      const ty = m ? Number(m[1]) : 0;
      const timber = ty === 2;
      let pad = '';
      if (timber) { for (let x = 60; x < 250; x += 19) pad += rect(x, 178, 17, 12, 'this'); }
      else { const pts = []; for (let x = 68; x < 252; x += 14) pts.push([x, 185]); pad = rect(60, 179, 196, 13, 'this', 'fill-opacity="0.4" stroke="none"') + stones(pts, 'this'); }
      const typeWord = ty === 1 ? 'Type 1: rock pad' : ty === 2 ? 'Type 2: timber mat' : ty === 3 ? 'Type 3: short-term pad' : ty === 4 ? 'Type 4: as shown on plans' : 'rock or timber pad';
      return frame(unit, 'Construction exit: a pad where trucks leave the site, so mud is not tracked onto the road.', 'Side view at the site entrance',
        soil(190) + pavement(256, 370, 182, 9) + t(314, 176, 'public road', 'ref', { anchor: 'middle', size: 9.5 }) + t(22, 184, 'site', 'ref', { size: 9.5 }) +
        pad + truck(110, 172) + arrow(186, 160, 236, 160, C.refLine) + t(150, 138, 'mud knocked off the tires', 'ref', { anchor: 'middle', size: 9.5 }) +
        (rem ? removedMark(60, 172, 196, 22) : '') +
        lead(252, 92, 232, 180, 'this') + note(256, 72, words(['THIS PRICE', rem ? 'taking the exit pad out' : 'building the exit pad', rem ? '' : typeWord]), 'this'),
        measure(unit, ['Surface area of the', 'exit pad.']));
    },

    'perim-fence': function (unit) {
      let mesh = '';
      for (let x = 44; x < 236; x += 14) mesh += 'M' + x + ' 104 l14 82 M' + (x + 14) + ' 104 l-14 82 ';
      return frame(unit, 'Construction perimeter fence around the work area.', 'Front view of the fence',
        soil(190) +
        '<rect x="44" y="104" width="196" height="82" fill="' + C.thisFill + '" fill-opacity="0.35"/>' + line(mesh, C.thisLine, 0.7) +
        rect(40, 96, 7, 108, 'this') + rect(138, 96, 7, 108, 'this') + rect(236, 96, 7, 108, 'this') +
        hdim(44, 240, 218, 'fence length', C.ink) +
        lead(252, 100, 242, 130, 'this') + note(256, 96, ['THIS PRICE', 'the fence, installed'], 'this'),
        measure(unit, ['Length of fence,', 'in feet.']));
    },

    'ec-earth': function (unit, sz) {
      const emb = has(sz, 'EMBANK');
      return frame(unit, 'Earthwork for erosion and sediment control: digging a basin or building a small berm.', emb ? 'Section: building a berm' : 'Section: digging a basin',
        soil(160) +
        (emb
          ? path('M70 160 L110 112 H170 L210 160 Z', 'this') + t(140, 142, 'berm (fill)', 'this', { anchor: 'middle', bold: true })
          : path('M60 160 L92 204 H188 L220 160 Z', 'this') + t(140, 186, 'basin (dug out)', 'this', { anchor: 'middle', bold: true })) +
        lead(240, 122, emb ? 176 : 196, emb ? 128 : 172, 'this') + note(244, 112, ['THIS PRICE', emb ? 'placing the soil' : 'digging the soil'], 'this'),
        measure(unit, has(sz, 'VEH') ? ['Volume measured in', 'the truck.'] : ['Volume measured in', 'place.']));
    },

    'ec-hours': function (unit, sz) {
      const mc = machine(sz);
      return frame(unit, 'Equipment time for erosion and sediment control work, paid by the hour.', mc.name.charAt(0).toUpperCase() + mc.name.slice(1) + ' working on erosion control',
        soil(190) + mc.art +
        note(280, 96, ['THIS PRICE', mc.name + ' and', 'its operator'], 'this'),
        measure(unit, ['Hours the machine is', 'working on erosion', 'control.']));
    },

    topsoil: function (unit, sz) {
      return layerSection(unit, sz, { title: 'Furnishing and placing topsoil: a layer of good soil spread so grass can grow.', layer: 'topsoil', what: 'topsoil, hauled in and spread' });
    },
    compost: function (unit, sz) {
      const kind = has(sz, 'MANUF') ? 'compost mixed into topsoil' : has(sz, 'EROSION') ? 'erosion control compost (a coarse blanket of compost)' : 'general use compost';
      return layerSection(unit, sz, { title: 'Compost placed on the ground to help grass grow and hold the soil.', layer: 'compost', what: kind });
    },
    sod: function (unit, sz) {
      const spot = has(sz, 'SPOT'), roll = has(sz, 'ROLL'), mulch = has(sz, 'MULCH SOD');
      let art = '';
      if (spot) { for (let x = 30; x < 230; x += 48) art += rect(x, 160, 22, 10, 'this') + grass(x + 2, x + 22, 160, 9); }
      else if (mulch) { art = rect(20, 163, 214, 7, 'this', 'fill-opacity="0.5"') + grass(24, 232, 163, 6) + line('M30 166 l8 -3 M52 167 l9 -2 M80 166 l8 -3 M110 167 l9 -2 M140 166 l8 -3 M170 167 l9 -2 M200 166 l8 -3', C.thisLine, 1); }
      else {
        for (let x = 20; x < (roll ? 170 : 232); x += 36) art += rect(x, 160, 34, 10, 'this') + grass(x + 2, x + 34, 160, 9);
        if (roll) art += circle(196, 146, 18, 'this') + circle(196, 146, 10, 'this') + circle(196, 146, 3, 'this') + t(196, 120, 'roll', 'this', { anchor: 'middle', size: 9.5 });
      }
      const what = spot ? 'spot sodding: sod plugs spaced apart' : roll ? 'roll sodding: sod laid from big rolls' : mulch ? 'mulch sodding: shredded sod spread out' : 'block sodding: sod squares laid edge to edge';
      return frame(unit, 'Sodding for erosion control: live grass placed on bare soil.', 'Section through the ground',
        soil(170) + art + t(120, 200, 'prepared soil', 'ref', { anchor: 'middle' }) +
        '<rect x="240" y="58" width="130" height="64" rx="4" fill="' + C.bg + '"/>' + lead(252, 126, 226, 162, 'this') + note(246, 72, ['THIS PRICE', what], 'this'),
        measure(unit, ['Surface area sodded.']));
    },
    'straw-mulch': function (unit) {
      return frame(unit, 'Straw or hay mulch spread over bare or seeded soil to protect it until grass grows.', 'Section through the ground',
        soil(170) + rect(12, 162, 358, 8, 'this', 'fill-opacity="0.4" stroke="none"') +
        line('M20 168 l14 -6 M40 164 l14 5 M62 168 l14 -6 M84 164 l14 5 M106 168 l14 -6 M128 164 l14 5 M150 168 l14 -6 M172 164 l14 5 M194 168 l14 -6 M216 164 l14 5 M238 168 l14 -6 M260 164 l14 5 M282 168 l14 -6 M304 164 l14 5 M326 168 l14 -6 M348 164 l14 5', C.thisLine, 1.6) +
        t(120, 200, 'soil', 'ref', { anchor: 'middle' }) +
        lead(252, 110, 230, 165, 'this') + note(246, 90, ['THIS PRICE', 'straw or hay mulch, spread and held in place'], 'this'),
        measure(unit, ['Surface area mulched.']));
    },
    seed: function (unit, sz) {
      const drill = has(sz, 'DRILL');
      const hydro = has(sz, 'HYDRO') || has(sz, 'CELL FBR') || has(sz, 'BOND FBR') || has(sz, 'FBR');
      const straw = has(sz, 'STRAW');
      const wild = has(sz, 'WILDFLOWER');
      let art = '', method;
      const seeds = function (y, step) { let s = ''; for (let x = 24; x < 232; x += step) s += '<ellipse cx="' + x + '" cy="' + y + '" rx="2.6" ry="1.8" fill="' + C.thisLine + '"/>'; return s; };
      if (drill) {
        method = 'drill seeding: a machine plants the seed in rows';
        art = line('M24 170 v10 M56 170 v10 M88 170 v10 M120 170 v10 M152 170 v10 M184 170 v10 M216 170 v10', C.thisLine, 1.5) +
          seeds(182, 32) + rect(96, 120, 70, 26, 'this') + line('M108 146 v22 M131 146 v22 M154 146 v22', C.thisLine, 2.5) + t(131, 114, 'seed drill', 'this', { anchor: 'middle', size: 9.5 });
      } else if (hydro) {
        method = (has(sz, 'BOND') ? 'bonded fiber matrix' : has(sz, 'CELL') ? 'cellulose fiber mulch' : 'hydro mulch') + ' seeding: seed and mulch sprayed on together';
        art = rect(12, 164, 222, 6, 'this') + seeds(167, 13) + path('M40 108 h34 v14 h-34 Z', 'this') + line('M74 115 Q130 104 176 160 M74 115 Q120 118 140 160 M74 115 Q150 96 214 160', C.thisLine, 1.2, '3 3') + t(57, 102, 'sprayer', 'this', { anchor: 'middle', size: 9.5 });
      } else if (straw) {
        method = 'seed covered with straw or hay mulch';
        art = seeds(168, 14) + line('M20 166 l14 -6 M44 162 l14 5 M68 166 l14 -6 M92 162 l14 5 M116 166 l14 -6 M140 162 l14 5 M164 166 l14 -6 M188 162 l14 5 M212 166 l14 -6', C.thisLine, 1.6);
      } else {
        method = wild ? 'wildflower seed spread over the area' : 'broadcast seeding: seed scattered over the surface';
        art = seeds(168, 14) + path('M100 110 h40 l-8 18 h-24 Z', 'this') + line('M120 128 Q90 140 60 162 M120 128 Q120 146 120 162 M120 128 Q150 140 182 162', C.thisLine, 1.2, '2 4') + t(120, 104, 'spreader', 'this', { anchor: 'middle', size: 9.5 });
      }
      return frame(unit, 'Seeding for erosion control: grass seed placed on bare soil so it grows cover.', 'Section through the ground',
        soil(170) + art + t(120, 204, 'prepared soil', 'ref', { anchor: 'middle' }) +
        '<rect x="240" y="50" width="130" height="100" rx="4" fill="' + C.bg + '"/>' + note(246, 64, ['THIS PRICE', method].concat(seedWords(sz)), 'this'),
        measure(unit, String(unit).toUpperCase() === 'AC' ? ['Area seeded, in acres.', '1 acre = 4,840 SY.'] : ['Surface area seeded.']));
    },
    blanket: function (unit, sz) {
      const chan = has(sz, 'CHAN') || /CL\s*2/.test(sz.text);
      const spray = has(sz, 'SPRY');
      const m = sz.text.match(/(\d+)\s*PSF/);
      const legacy = sz.text.match(/\(CL\s*(\d)\)\s*\(TY\s*([A-Z])\)/);
      const info = words([
        legacy ? 'Class ' + legacy[1] + ', Type ' + legacy[2] : '',
        has(sz, 'STEEP') ? 'for steep slopes' : has(sz, 'SL_MOD') ? 'for moderate slopes' : '',
        has(sz, 'CLAY') ? 'clay soil' : has(sz, 'SAND') ? 'sandy soil' : '',
        has(sz, 'LONG') ? 'long-term' : has(sz, 'SHORT') ? 'short-term' : has(sz, 'CHAN_TEMP') ? 'temporary' : has(sz, 'CHAN_PERM') ? 'permanent' : '',
        has(sz, 'ROLL') ? 'rolled blanket' : spray ? 'spray-on type' : '', has(sz, 'WLDLFE') ? 'wildlife-friendly netting' : '',
        m ? 'rated for ' + m[1] + ' psf of flow force' : ''
      ]);
      let art;
      if (chan) {
        art = soilPoly('M12 230 V110 H52 L104 180 H180 L232 110 H370 V230 Z') +
          line('M44 108 H54 L104 176 H180 L230 108 H240', C.thisLine, 6) + line('M44 108 H54 L104 176 H180 L230 108 H240', C.thisFill, 3, '5 3') +
          '<path d="M82 150 H202 L180 176 H104 Z" fill="' + C.water + '" opacity="0.7"/>' + t(142, 168, 'water', 'ref', { anchor: 'middle', size: 9.5 }) +
          lead(252, 150, 222, 122, 'this');
      } else {
        art = soilPoly('M12 230 V100 H70 L262 204 H370 V230 Z') +
          line('M58 97 H70 L262 201 H276', C.thisLine, 6) + line('M58 97 H70 L262 201 H276', C.thisFill, 3, spray ? '1 3' : '5 3') +
          (spray ? '' : line('M100 110 v12 M140 132 v12 M180 153 v12 M220 175 v12', C.thisLine, 2) + t(150, 122, 'staples', 'this', { size: 9.5 })) +
          lead(252, 150, 204, 168, 'this');
      }
      return frame(unit, 'Soil retention blanket: a mat laid over seeded soil to hold it in place until grass grows.', chan ? 'Section across the ditch' : 'Section through the slope',
        art + '<rect x="240" y="44" width="130" height="' + (22 + (info.length + 2) * 12.5) + '" rx="4" fill="' + C.bg + '"/>' +
        note(246, 58, ['THIS PRICE', chan ? 'blanket lining the ditch' : 'blanket covering the slope'].concat(info), 'this'),
        measure(unit, ['Surface area covered.']));
    },
    fertilizer: function (unit) {
      let dots = '';
      for (let x = 26; x < 232; x += 11) dots += '<circle cx="' + x + '" cy="' + (166 + (x % 3)) + '" r="1.8" fill="' + C.thisLine + '"/>';
      return frame(unit, 'Fertilizer spread over the area to help the grass grow.', 'Section through the ground',
        soil(170) + grass(20, 232, 170, 8) + dots +
        path('M96 112 h48 l-10 20 h-28 Z', 'this') + line('M120 132 Q84 146 50 164 M120 132 Q120 150 120 164 M120 132 Q156 146 192 164', C.thisLine, 1.2, '2 4') + t(120, 106, 'spreader', 'this', { anchor: 'middle', size: 9.5 }) +
        note(246, 90, ['THIS PRICE', 'fertilizer, delivered and spread'], 'this'),
        measure(unit, String(unit).toUpperCase() === 'TON' ? ['Weight of fertilizer', 'applied, in tons.'] : ['Area fertilized, in', 'acres.']));
    },
    watering: function (unit) {
      return frame(unit, 'Vegetative watering: water hauled and sprayed on new grass, sod or plants to get them established.', 'Water truck on the new grass',
        soil(190) + grass(20, 360, 190, 8) +
        rect(70, 138, 96, 36, 'this', 'rx="16"') + path('M166 146 h22 l12 12 v16 h-34 Z', 'ref') + t(118, 160, 'water', 'this', { anchor: 'middle', bold: true }) +
        '<circle cx="92" cy="180" r="9" fill="' + C.refLine + '"/><circle cx="144" cy="180" r="9" fill="' + C.refLine + '"/><circle cx="186" cy="180" r="9" fill="' + C.refLine + '"/>' +
        line('M70 168 Q50 172 30 186 M70 168 Q54 164 26 176 M70 168 Q56 176 40 188', '#3b82c4', 1.5, '3 3') +
        note(246, 90, ['THIS PRICE', 'water, hauled and applied'], 'this'),
        measure(unit, ['Amount of water', 'applied, per 1,000', 'gallons.'],
          path('M' + MCX + ' 90 C' + (MCX + 22) + ' 118 ' + (MCX + 20) + ' 140 ' + MCX + ' 142 C' + (MCX - 20) + ' 140 ' + (MCX - 22) + ' 118 ' + MCX + ' 90 Z', 'this') + t(MCX, 160, 'gallons of water', null, { anchor: 'middle', bold: true, fill: C.ink })));
    },

    unknown: function (unit) {
      return frame(unit, 'No diagram', 'No diagram for this code', t(160, 140, 'No diagram for this code', 'ref', { anchor: 'middle', size: 13 }), measure(unit, []));
    }
  };

  function jacked(kind) {
    return function (unit, sz) {
      const size = kind === 'box' ? (sz.box ? sz.box.label : '') : (sz.dia || '');
      const casing = has(sz, 'CASING');
      const what = kind === 'box' ? 'box culvert' : casing ? 'steel casing' : 'concrete pipe';
      const h = kind === 'box' ? 40 : Math.round(pipeRadius(sz, 9, 20) * 2);
      return frame(unit, 'Jacked, bored or tunneled ' + kind + ': pushed under the road without cutting an open trench. Its excavation is included.', 'Side view under the road',
        soilPoly('M12 230 V124 H44 L78 84 H304 L338 124 H370 V230 Z') + pavement(78, 304, 78, 8) + t(191, 72, 'road stays open to traffic', 'ref', { anchor: 'middle', size: 9.5 }) +
        path('M12 124 H48 V214 H12 Z', 'ref', 'fill="' + C.white + '"') + t(30, 146, 'pit', 'ref', { anchor: 'middle', size: 9.5 }) +
        rect(48, 204 - h, 296, h, 'this', kind === 'box' ? '' : 'rx="4"') +
        t(196, 204 - h / 2 + 4, words([size, what]).join(' '), 'this', { anchor: 'middle', bold: true }) +
        arrow(16, 204 - h / 2, 44, 204 - h / 2) +
        t(191, 120, 'no open trench', 'ref', { anchor: 'middle' }) +
        note(191, 142, words(['THIS PRICE: the ' + what + (sz.cls ? ' (' + sz.cls + ')' : '') + ',', 'boring or tunneling, grout, hauling off soil']), 'this', 'middle'),
        measure(unit, ['Along the flow line,', 'end to end of the', 'jacked ' + kind + '.']));
    };
  }

  /* ---------- earthwork, base and pavement (items 100 to 361) ---------- */
  /** Depth or range in the description: (8"), (2"-6"), (0" TO 2"), (4 TO 6"), (10.5"). */
  function depthOf(sz) {
    const d = sz.text;
    let m = d.match(/(\d+(?:\.\d+)?)\s*(?:"|IN)?\s*(?:-|TO)\s*(\d+(?:\.\d+)?)\s*(?:"|IN\b)/);
    if (m) return { label: m[1] + ' to ' + m[2] + ' in', inches: Number(m[2]) };
    m = d.match(/(\d+(?:\.\d+)?)\s*(?:"|IN\b)/);
    if (m) return { label: m[1] + ' in', inches: Number(m[1]) };
    return null;
  }
  function paren(sz, re) { const m = sz.text.match(re); return m ? m[1].replace(/\s+/g, ' ').trim() : ''; }
  function gradeWords(sz) {
    const ty = paren(sz, /\bTY[\s-]*([A-Z]{1,2}\d?)\b/), gr = paren(sz, /\bGR[\s-]*(\d(?:\s*-\s*\d)?[A-Z]?)\b/);
    return words([ty ? 'Type ' + ty : '', gr ? 'Grade ' + gr : '']).join(', ');
  }
  function compWords(sz) {
    return words([
      has(sz, 'DENS CONT') || /\(DC\)/.test(sz.text) ? 'compacted to a tested density' : has(sz, 'ORD COMP') || /\(OC\)/.test(sz.text) ? 'ordinary compaction' : '',
      has(sz, 'FINAL') || has(sz, 'FNAL POS') || has(sz, 'FN POS') || has(sz, 'CMP IN PL') ? 'measured in its final place' : has(sz, 'ORIG') || has(sz, 'ORG POS') ? 'measured where it was dug' : has(sz, 'VEH') || has(sz, 'RDWY DEL') ? 'measured in the truck' : ''
    ]);
  }
  const RX1 = 30, RX2 = 352; // road section spans
  function rebar(x1, x2, y) { let s = ''; for (let x = x1 + 14; x < x2 - 6; x += 26) s += '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="' + C.thisLine + '"/>'; return s; }
  function sprayFan(x, y, w, h) { let d = ''; for (let i = 0; i <= 6; i++) d += 'M' + x + ' ' + y + ' L' + (x - w / 2 + (w * i) / 6).toFixed(1) + ' ' + (y + h) + ' '; return line(d, C.thisLine, 1.2, '3 2'); }

  /**
   * Road cross section with one layer paid by this price.
   * o.layer: surface | base | subgrade | film (a thin coat on top) | grid (a sheet between layers)
   */
  function roadSection(unit, sz, o) {
    const dep = o.noDepth ? null : depthOf(sz);
    const inches = dep ? dep.inches : (o.layer === 'surface' ? 3 : 8);
    const surfH = o.layer === 'surface' ? Math.max(12, Math.min(34, 6 + inches * 2.2)) : 14;
    const baseH = o.layer === 'base' ? Math.max(18, Math.min(46, 8 + inches * 2.6)) : 30;
    const subH = o.layer === 'subgrade' ? Math.max(18, Math.min(40, 8 + inches * 2.4)) : 0;
    const top = 112, yb = top + surfH, ys = yb + baseH;
    const m = function (l) { return o.layer === l ? 'this' : 'ref'; };
    if (dep && o.label) o.label += ', ' + dep.label + ' thick';
    let s = soil(ys, 12, 370) + t(191, 222, 'natural ground', 'ref', { anchor: 'middle', size: 9.5 });
    if (subH) s += rect(RX1 - 10, ys, RX2 - RX1 + 20, subH, 'this') + t(191, ys + subH / 2 + 4, o.label, 'this', { anchor: 'middle', bold: true });
    s += rect(RX1, yb, RX2 - RX1, baseH, m('base')) + t(191, yb + baseH / 2 + 4, o.layer === 'base' ? o.label : (o.baseLabel || 'base'), m('base'), { anchor: 'middle', bold: o.layer === 'base' });
    if (!o.noSurface) {
      s += rect(RX1 + 8, top, RX2 - RX1 - 16, surfH, m('surface')) + (surfH >= 12 ? t(191, top + surfH / 2 + 4, o.layer === 'surface' ? o.label : (o.surfLabel || 'surface'), m('surface'), { anchor: 'middle', bold: o.layer === 'surface' }) : '');
      if (o.steel && o.layer === 'surface') s += rebar(RX1 + 8, RX2 - 8, top + surfH / 2 + (surfH > 20 ? 7 : 0));
    }
    const ly = o.noSurface ? yb : top;
    let target = ly + 6;
    if (o.layer === 'film') {
      s += rect(RX1 + 8, ly - 5, RX2 - RX1 - 16, 5, 'this');
      if (o.stones) for (let x = RX1 + 14; x < RX2 - 12; x += 9) s += '<circle cx="' + x + '" cy="' + (ly - 7) + '" r="3" ' + st('this', 'stroke-width="1"') + '/>';
      target = ly - 3;
    } else if (o.layer === 'grid') {
      const gy = o.gridUnder === 'surface' ? top + surfH : ys;
      s += line('M' + (RX1 + 2) + ' ' + gy + ' H' + (RX2 - 2), C.thisLine, 3.5, '7 3'); used.this = true;
      target = gy;
    } else target = o.layer === 'surface' ? top + surfH / 2 : o.layer === 'base' ? yb + baseH / 2 : ys + subH / 2;
    if (dep && o.layer !== 'film' && o.layer !== 'grid') {
      const y1 = o.layer === 'surface' ? top : o.layer === 'base' ? yb : ys, y2 = o.layer === 'surface' ? yb : o.layer === 'base' ? ys : ys + subH;
      s += vdim(RX1 - 12 - (o.layer === 'subgrade' ? 10 : 0), y1, y2, '', C.ink);
    }
    s += lead(146, 70, o.layer === 'subgrade' ? 40 : 60, target, 'this') + note(150, 52, words(['THIS PRICE'].concat(o.what)), 'this');
    return frame(unit, o.title, o.heading || 'Section across the road', s, measure(unit, o.measure));
  }

  /** A truck spraying or spreading a material that is paid by the gallon or ton. */
  function spreadTruck(unit, sz, o) {
    const dry = o.dry;
    let s = soil(190) + rect(RX1, 176, RX2 - RX1, 14, 'ref') + t(300, 187, o.onto || 'road', 'ref', { anchor: 'middle', size: 9.5 }) +
      '<g>' + rect(84, 128, 92, 34, 'ref', 'rx="' + (dry ? 3 : 15) + '"') + path('M176 138 h22 l12 12 v12 h-34 Z', 'ref') +
      '<circle cx="104" cy="168" r="8" fill="' + C.refLine + '"/><circle cx="160" cy="168" r="8" fill="' + C.refLine + '"/><circle cx="198" cy="168" r="8" fill="' + C.refLine + '"/></g>' +
      t(130, 149, dry ? 'spreader' : 'distributor', 'ref', { anchor: 'middle', size: 9.5 });
    s += dry ? rect(RX1 + 6, 171, 62, 5, 'this') + line('M78 160 l-8 10 M82 160 l-2 10', C.thisLine, 1.2, '2 2')
             : line('M70 160 h16', C.thisLine, 3) + sprayFan(72, 161, 30, 14) + rect(RX1 + 6, 173, 56, 3, 'this');
    s += lead(120, 100, 60, 172, 'this') + note(124, 60, words(['THIS PRICE'].concat(o.what)), 'this');
    return frame(unit, o.title, o.heading || 'Side view of the work', s, measure(unit, o.measure));
  }

  function removeConc(unit, sz) {
    const G2 = 150; let shape, name, how = ['Area of concrete removed.'];
    const gone = function (d) { return path(d, 'gone'); };
    if (has(sz, 'CURB AND GUTTER') || has(sz, 'CURB & GUTTER') || has(sz, 'C&G') || has(sz, 'CURB OR CURB')) { name = 'curb and gutter'; shape = gone('M110 150 h70 v-8 h-34 q-6 -14 -12 -16 h-24 Z') + cross(112, 122, 68, 30); }
    else if (has(sz, 'CURB')) { name = 'curb'; shape = gone('M126 150 v-24 h20 q6 4 8 24 Z') + cross(124, 122, 32, 30); }
    else if (has(sz, 'CTB') || has(sz, 'BARRIER') || has(sz, 'RAIL')) { name = has(sz, 'RAIL') ? 'concrete rail' : 'concrete traffic barrier'; shape = gone('M118 150 l8 -14 l8 -40 h12 l8 40 l8 14 Z') + cross(116, 94, 54, 58); }
    else if (has(sz, 'FOUND') || has(sz, 'FNDN') || has(sz, 'FOOTING')) { name = 'foundation'; shape = gone('M112 142 h56 v62 h-56 Z') + cross(112, 142, 56, 62); how = ['Volume or count of', 'foundations removed.']; }
    else if (has(sz, 'RIPRAP')) { name = 'concrete riprap'; shape = ''; }
    else if (has(sz, 'WALL') || has(sz, 'RET ') || has(sz, 'ABUT') || has(sz, 'MSE') || has(sz, 'PANEL')) { name = has(sz, 'ABUT') ? 'bridge abutment' : has(sz, 'MSE') ? 'wall panels' : 'concrete wall'; shape = gone('M130 150 v-70 h14 v70 h18 v10 h-50 v-10 Z') + cross(112, 80, 50, 80); }
    else if (has(sz, 'STEP') || has(sz, 'STAIR')) { name = 'concrete steps'; shape = gone('M100 150 v-12 h22 v-12 h22 v-12 h22 v36 Z') + cross(100, 114, 66, 36); }
    else {
      name = has(sz, 'SIDEWALK') ? 'sidewalk' : has(sz, 'DRIVEWAY') || has(sz, 'DRWY') ? 'driveway' : has(sz, 'MEDIAN') ? 'median' : has(sz, 'ISLAND') ? 'island' : has(sz, 'SLAB') ? 'slab' : has(sz, 'FLUME') ? 'flume' : has(sz, 'MOW') ? 'mow strip' : has(sz, 'GUTTER') ? 'gutter' : has(sz, 'RAMP') ? 'ramp' : has(sz, 'APPR') ? 'approach slab' : has(sz, 'PAV') || has(sz, 'PVMT') ? 'pavement' : 'concrete';
      const th = name === 'pavement' ? 18 : 10, w = name === 'sidewalk' ? 96 : 150;
      shape = (name === 'median' || name === 'island' ? gone('M70 150 q6 -16 18 -16 h106 q12 0 18 16 Z') + cross(72, 134, 138, 16) : gone('M66 ' + (G2 - th + 8) + ' h' + w + ' v' + th + ' h-' + w + ' Z') + cross(66, G2 - th + 8, w, th));
    }
    let s;
    if (name === 'concrete riprap') s = soilPoly('M12 230 V110 H70 L190 190 H370 V230 Z') + path('M66 104 L190 184 H230 V192 H186 L62 112 Z', 'gone') + cross(96, 122, 70, 50);
    else s = soil(G2) + shape;
    const dep = depthOf(sz);
    s += truck(262, 148) + t(296, 122, 'hauled away', 'ref', { anchor: 'middle', size: 9.5 }) +
      note(150, 52, words(['THIS PRICE', 'breaking out the ' + name + (dep ? ' (' + dep.label + ' thick)' : '') + ',', 'loading it and hauling it off']), 'this');
    const u = String(unit).toUpperCase();
    return frame(unit, 'Removing existing concrete: ' + name + '. The red X marks what is taken out.', 'Removing ' + (/^concrete/.test(name) ? name : 'concrete ' + name), s,
      measure(unit, u === 'LF' ? ['Length of ' + name, 'removed.'] : u === 'CY' ? ['Volume of concrete', 'removed.'] : u === 'EA' ? ['Each one removed.'] : how));
  }

  function removeLayers(unit, sz, o) {
    const dep = depthOf(sz), inches = dep ? dep.inches : 6, h = Math.max(14, Math.min(60, 6 + inches * 3));
    const top = 112;
    const s = soil(top + 64, 12, 370) + rect(RX1, top, RX2 - RX1, 64, 'ref') + t(300, top + 50, 'left in place', 'ref', { anchor: 'middle', size: 9.5 }) +
      path('M' + (RX1 + 40) + ' ' + top + ' h180 v' + Math.min(h, 62) + ' h-180 Z', 'gone') + cross(RX1 + 40, top, 180, Math.min(h, 62)) +
      (dep ? vdim(RX1 + 28, top, top + Math.min(h, 62), '', C.ink) + t(14, top - 8, dep.label + ' deep', null, { fill: C.ink, bold: true, size: 10 }) : '') +
      note(150, 52, words(['THIS PRICE'].concat(o.what, dep ? ['to ' + dep.label + ' deep'] : [])), 'this');
    return frame(unit, o.title, o.heading, s, measure(unit, o.measure));
  }

  function milling(unit, sz) {
    const dep = depthOf(sz), inches = dep ? dep.inches : 2, h = Math.max(6, Math.min(30, inches * 3.2));
    const conc = /CONC PAV|CONC PVMT/.test(sz.text) && !has(sz, 'ASPH'), tex = has(sz, 'TEXT');
    const top = 158;
    let teeth = ''; for (let a = 0; a < 12; a++) { const r = (a * Math.PI) / 6; teeth += 'M' + (176 + 21 * Math.cos(r)).toFixed(1) + ' ' + (top + h - 20 + 21 * Math.sin(r)).toFixed(1) + ' l' + (5 * Math.cos(r)).toFixed(1) + ' ' + (5 * Math.sin(r)).toFixed(1) + ' '; }
    const s = soil(top + 48, 12, 370) + rect(RX1, top, RX2 - RX1, 48, 'ref') + t(292, top + 40, (conc ? 'concrete' : 'asphalt') + ' pavement stays', 'ref', { anchor: 'middle', size: 9.5 }) +
      path('M176 ' + top + ' H' + (RX2 - 8) + ' v' + h + ' H176 Z', 'gone') + t(264, top + h / 2 + 4, h >= 11 ? 'to be milled off' : '', 'this', { anchor: 'middle', size: 9.5 }) +
      (tex ? line('M' + RX1 + ' ' + (top + h + 1) + ' H170', C.thisLine, 2, '2 3') : '') + rect(RX1, top, 146, h, 'ref', 'fill="' + C.bg + '" stroke="none"') +
      circle(176, top + h - 20, 20, 'this') + line(teeth, C.thisLine, 2) + rect(120, top - 54, 112, 26, 'ref', 'rx="4"') + t(176, top - 37, 'milling machine', 'ref', { anchor: 'middle', size: 9.5 }) +
      arrow(244, top - 41, 276, top - 41, C.refLine) +
      (dep ? vdim(RX2 + 6, top, top + h, '', C.ink) + t(RX2 + 16, top - 6, dep.label, null, { fill: C.ink, bold: true, size: 10, anchor: 'end' }) : '') +
      note(16, 52, words(['THIS PRICE', 'grinding off the top' + (dep ? ' ' + dep.label : '') + ' of the ' + (conc ? 'concrete' : 'asphalt') + ',', tex ? 'leaving a textured surface,' : '', 'loading and hauling the millings']), 'this');
    return frame(unit, 'Planing (milling): a machine grinds off the top of the pavement to the depth in the description.', 'Planing the pavement surface', s, measure(unit, ['Surface area planed,', 'at the depth in the', 'bid description.']));
  }

  function pavRepair(unit, sz, o) {
    const dep = depthOf(sz), half = has(sz, 'HALF'), conc = o.conc;
    const top = 118, slab = conc ? 40 : 22, base = conc ? 20 : 40;
    const inches = dep ? dep.inches : 8;
    const h = conc ? (half ? slab / 2 : slab) : Math.max(12, Math.min(slab + base + 18, 6 + inches * 3.2));
    let s = soil(top + slab + base, 12, 370) + rect(RX1, top + slab, RX2 - RX1, base, 'ref') + rect(RX1, top, RX2 - RX1, slab, 'ref') +
      t(300, top + slab / 2 + 4, conc ? 'existing concrete' : 'existing asphalt', 'ref', { anchor: 'middle', size: 9.5 }) + t(300, top + slab + base / 2 + 4, 'base', 'ref', { anchor: 'middle', size: 9.5 }) +
      rect(84, top, 132, h, 'this') + t(150, top + Math.min(h, 60) / 2 + 4, 'new patch', 'this', { anchor: 'middle', bold: true }) +
      line('M84 ' + (top - 10) + ' V' + (top + h + 4) + ' M216 ' + (top - 10) + ' V' + (top + h + 4), C.thisLine, 1.5, '2 2') + t(150, top - 12, 'saw cut around the bad spot', 'this', { anchor: 'middle', size: 9.5 });
    if (conc && !half) s += rebar(84, 216, top + h - 10);
    if (dep) s += vdim(70, top, top + h, '', C.ink) + t(14, top - 8, dep.label + (conc ? ' slab' : ' deep'), null, { fill: C.ink, bold: true, size: 10 });
    s += note(236, 52, words(['THIS PRICE'].concat(o.what)), 'this');
    return frame(unit, o.title, 'Section through the repair', s, measure(unit, String(unit).toUpperCase() === 'CY' ? ['Volume of the repair.'] : ['Surface area of the', 'repair.']));
  }

  function treeShape(x, gy, k, mode) {
    return rect(x - 3 * k, gy - 36 * k, 6 * k, 36 * k, mode) + circle(x, gy - 50 * k, 22 * k, mode);
  }

  Object.assign(DRAW, {
    'flex-base': function (unit, sz) {
      return roadSection(unit, sz, { layer: 'base', noSurface: has(sz, 'RDWY DEL'), label: 'flexible base', surfLabel: 'surface (other item)',
        title: 'Flexible base: crushed stone or gravel placed and compacted under the pavement surface.',
        what: words(['crushed stone base' + (gradeWords(sz) ? ' (' + gradeWords(sz) + ')' : '') + ',', 'hauled, spread and compacted']).concat(compWords(sz).slice(1)),
        measure: String(unit).toUpperCase() === 'TON' ? ['Weight of base', 'delivered.'] : String(unit).toUpperCase() === 'CY' ? ['Volume of base, measured', 'as the description says.'] : ['Surface area, at the', 'depth in the description.'] });
    },
    'rework-base': function (unit, sz) {
      return roadSection(unit, sz, { layer: 'base', label: 'existing base, reworked', title: 'Reworking base: the existing base is loosened, reshaped and compacted again in place.',
        what: words(['loosening the existing base,', 'reshaping and recompacting it', compWords(sz)[0] || '']), measure: ['Area, volume or stations', 'of base reworked.'] });
    },
    'treated-layer': function (unit, sz) {
      const agent = has(sz, 'LIME') ? 'lime' : has(sz, 'FOAM') ? 'foamed asphalt' : has(sz, 'EMUL') ? 'asphalt emulsion' : 'cement';
      const sub = has(sz, 'SUBGR'), newb = has(sz, 'NEW BASE'), mixExist = has(sz, 'EXIST') || has(sz, 'EXST');
      return roadSection(unit, sz, { layer: sub ? 'subgrade' : 'base', label: (sub ? 'subgrade' : newb && mixExist ? 'old material and new base' : newb ? 'new base' : 'existing material') + ' mixed with ' + agent,
        title: 'Road-mixed ' + agent + ' treatment: the ' + agent + ' is mixed into the ' + (sub ? 'subgrade soil' : 'base') + ' in place to make it stronger.',
        what: ['mixing the ' + agent + ' into the ' + (sub ? 'soil' : 'material') + ',', 'shaping, compacting and curing'],
        measure: ['Surface area treated, at', 'the depth in the', 'description. The ' + agent, 'itself is a separate line.'] });
    },
    'plant-mix-base': function (unit, sz) {
      const asph = has(sz, 'ASPH');
      return roadSection(unit, sz, { layer: 'base', label: asph ? 'asphalt treated base' : 'cement treated base', title: (asph ? 'Asphalt' : 'Cement') + ' treated base mixed at a plant, hauled in, spread and compacted.',
        what: words([(asph ? 'asphalt' : 'cement') + ' treated base' + (gradeWords(sz) ? ' (' + gradeWords(sz) + ')' : '') + ',', paren(sz, /\b(PG\s*\d\d(?:-\d\d)?)\b/) ? 'binder ' + paren(sz, /\b(PG\s*\d\d(?:-\d\d)?)\b/) + ',' : '', 'mixed at a plant, placed and compacted']).concat(compWords(sz).slice(1)),
        measure: String(unit).toUpperCase() === 'TON' ? ['Weight of the mix', 'placed.'] : ['Area or volume of', 'treated base placed.'] });
    },
    hma: function (unit, sz) {
      const kind = has(sz, 'PFC') ? 'permeable friction course' : has(sz, 'SMA') || has(sz, 'STONE-MTRX') ? 'stone-matrix asphalt' : has(sz, 'TOM') ? 'thin overlay mix' : /^SP |SUPERPAVE|SP MIXES/.test(sz.text) ? 'Superpave mix' : has(sz, 'LRA') ? 'limestone rock asphalt' : has(sz, 'HMCL') ? 'cold-laid asphalt mix' : has(sz, 'TBPFC') || has(sz, 'TBFC') ? 'thin bonded friction course' : has(sz, 'MICRO') ? 'microsurfacing' : 'hot-mix asphalt';
      const ty = paren(sz, /\b(?:TY|SP|SMA|PFC|TOM|TBPFC)[\s-]+([A-F])\b/), pg = paren(sz, /\b(H?PG\s*\d\d-\d\d|HPG)\b/), sac = paren(sz, /\bSAC[\s-]*([AB])\b/);
      return roadSection(unit, sz, { layer: 'surface', noDepth: true, label: kind, title: kind.charAt(0).toUpperCase() + kind.slice(1) + ': asphalt pavement mixed at a plant, hauled hot, spread by a paver and rolled.',
        what: words([kind + (ty ? ', Type ' + ty : '') + ',', pg ? 'binder ' + pg + ',' : '', sac ? 'surface aggregate class ' + sac + ',' : '', has(sz, 'LEVEL-UP') ? 'used to level up low spots,' : '', 'placed and compacted']),
        measure: ['Weight of mix placed,', 'from truck scale', 'tickets.'] });
    },
    'conc-pav': function (unit, sz) {
      const crcp = has(sz, 'CRCP') || has(sz, 'CONT REINF'), jr = has(sz, 'JOINTED') || has(sz, 'JRCP') || has(sz, 'CPCD');
      return roadSection(unit, sz, { layer: 'surface', steel: true, label: 'concrete pavement', title: 'Concrete pavement slab' + (crcp ? ' with continuous steel reinforcing (CRCP)' : '') + ', placed on a prepared base.',
        what: words([(crcp ? 'continuously reinforced' : jr ? 'jointed' : '') + ' concrete slab,', 'steel, joints, curing and finishing', has(sz, 'HES') || has(sz, 'HIGH EARLY') ? 'high early strength mix' : '']),
        measure: ['Surface area of slab', 'placed, at the thickness', 'in the description.'] });
    },
    'mono-curb': function (unit, sz) {
      const s = soil(170) + rect(RX1, 150, RX2 - RX1, 20, 'ref') + t(230, 164, 'concrete pavement (separate line)', 'ref', { anchor: 'middle', size: 9.5 }) +
        path('M' + RX1 + ' 150 v-22 h16 q8 6 10 22 Z', 'this') + lead(120, 100, RX1 + 12, 138, 'this') +
        note(124, 60, words(['THIS PRICE', 'curb cast on the edge of the', 'concrete pavement' + (paren(sz, /\((TYPE\s*[IVX]+)\)/) ? ' (' + paren(sz, /\((TYPE\s*[IVX]+)\)/).toLowerCase().replace('type', 'Type').toUpperCase().replace('TYPE', 'Type') + ')' : '')]), 'this');
      return frame(unit, 'Curb built as part of concrete pavement, paid by the foot.', 'Section at the pavement edge', s, measure(unit, ['Length of curb along', 'its face.']));
    },
    'seal-aggr': function (unit, sz) {
      return roadSection(unit, sz, { layer: 'film', stones: true, noDepth: true, title: 'Seal coat aggregate: small stone spread over freshly sprayed asphalt and rolled in.',
        what: words(['the stone' + (gradeWords(sz) ? ' (' + gradeWords(sz) + ')' : '') + ',', 'spread over the sprayed asphalt', 'and rolled']), measure: ['Volume or weight of', 'aggregate, as the unit', 'on this row says.'] });
    },
    'asph-spray': function (unit, sz) {
      const grade = paren(sz, /\(((?:MC|RC|AE|SS|CSS|CRS|MS|AC|PG|HFRS|EC|PCE)[^)]*)\)/);
      const job = has(sz, 'PRIME') ? 'prime coat' : has(sz, 'FOG') ? 'fog seal' : has(sz, 'TACK') ? 'tack coat' : has(sz, 'EROSN') ? 'erosion control spray' : has(sz, 'MEMBRANE') ? 'bonding membrane' : has(sz, 'RECYCLING') ? 'recycling agent' : has(sz, 'BINDER') ? 'asphalt binder' : has(sz, 'EMULS') ? 'emulsified asphalt' : 'seal coat asphalt';
      const why = { 'prime coat': 'soaks into the base so the next layer sticks', 'fog seal': 'light spray that seals an old surface', 'tack coat': 'glue between pavement layers', 'erosion control spray': 'holds soil in place', 'seal coat asphalt': 'holds the seal coat stone' }[job] || '';
      return spreadTruck(unit, sz, { title: job.charAt(0).toUpperCase() + job.slice(1) + ': liquid asphalt sprayed from a distributor truck, paid by the gallon.', onto: has(sz, 'PRIME') ? 'base' : 'road',
        what: words([job + (grade ? ' (' + grade + ')' : '') + ',', why, has(sz, 'BLOTTER') ? 'with blotter sand' : '']), measure: String(unit).toUpperCase() === 'TON' ? ['Weight of asphalt', 'material applied.'] : ['Gallons of asphalt', 'material applied.'] });
    },
    additive: function (unit, sz) {
      const lime = has(sz, 'LIME'), slurry = has(sz, 'SLURRY') || has(sz, 'SLRY'), emul = has(sz, 'EMULSION');
      const name = lime ? 'lime' : emul ? 'asphalt emulsion' : 'cement';
      return spreadTruck(unit, sz, { dry: !(slurry || emul), title: 'The ' + name + ' itself, paid by weight or volume. Mixing it into the road is a separate line.', onto: 'soil or base to be treated',
        what: words(['the ' + name + (slurry ? ' slurry' : '') + ' material,', 'delivered and spread', 'mixing is a separate line']), measure: emul ? ['Gallons or tons of', 'emulsion used.'] : ['Dry weight of ' + name, 'used.'] });
    },
    'remove-conc': removeConc,
    'remove-base': function (unit, sz) {
      return removeLayers(unit, sz, { title: 'Removing existing base and asphalt pavement to the depth in the description.', heading: 'Removing base and asphalt',
        what: ['breaking out the asphalt and base,', 'loading and hauling it off'], measure: String(unit).toUpperCase() === 'CY' ? ['Volume removed.'] : ['Surface area removed,', 'at the depth in the', 'description.'] });
    },
    'salvage-rap': function (unit, sz) {
      return removeLayers(unit, sz, { title: 'Salvaging asphalt pavement: the old asphalt is removed, hauled and stockpiled so it can be reused.', heading: 'Salvaging old asphalt pavement',
        what: ['removing the old asphalt,', 'hauling it to a stockpile for reuse'], measure: ['Surface area salvaged,', 'at the depth in the', 'description.'] });
    },
    planing: milling,
    'flex-repair': function (unit, sz) {
      return pavRepair(unit, sz, { conc: false, title: 'Flexible pavement repair: a failed spot is cut out to the depth shown and rebuilt.', what: ['cutting out the failed asphalt and base,', 'new material placed and compacted'] });
    },
    'conc-repair': function (unit, sz) {
      const half = has(sz, 'HALF');
      return pavRepair(unit, sz, { conc: true, title: (half ? 'Half-depth' : 'Full-depth') + ' repair of concrete pavement: the damaged concrete is sawed out and replaced.',
        what: words(['sawing and removing the bad concrete,', half ? 'new concrete to half the slab depth' : 'new steel and concrete the full slab depth']) });
    },
    geogrid: function (unit, sz) {
      const fab = has(sz, 'FABRIC') || has(sz, 'UNDERSEAL');
      return roadSection(unit, sz, { layer: 'grid', gridUnder: fab ? 'surface' : 'base', noDepth: true, title: fab ? 'Fabric underseal: a fabric sheet laid under a new asphalt layer to slow cracks coming through.' : 'Geogrid: a plastic grid laid under the base to strengthen it.',
        what: fab ? words(['the fabric, laid on sprayed asphalt', 'under the new surface', depthOf(sz) ? depthOf(sz).label + ' wide strip over joints' : '']) : ['the geogrid sheet' + (paren(sz, /\((TYPE\s*\d)\)/) ? ' (' + paren(sz, /\((TYPE\s*\d)\)/).toLowerCase() + ')' : '') + ',', 'rolled out and overlapped'],
        measure: String(unit).toUpperCase() === 'LF' ? ['Length of joint', 'covered.'] : ['Surface area covered.', 'Overlaps are not', 'counted twice.'] });
    },
    'surface-treat': function (unit, sz) {
      const hir = has(sz, 'HIR'), uhp = has(sz, 'WATER CUT');
      return roadSection(unit, sz, { layer: 'film', noDepth: true, title: hir ? 'Hot in-place recycling: the top of the old asphalt is heated, remixed and relaid on the spot.' : uhp ? 'Ultra-high-pressure water cutting: water jets remove excess asphalt to restore surface texture.' : 'Surface treatment of the existing pavement.',
        what: hir ? words(['heating and remixing the top' + (depthOf(sz) ? ' ' + depthOf(sz).label : '') + ',', 'relaying and compacting it']) : uhp ? ['water blasting the surface', 'to restore its texture'] : ['treating the road surface'], measure: ['Surface area treated.'] });
    },
    excavation: function (unit, sz) {
      const chan = has(sz, 'CHANNEL') && !has(sz, 'ROADWAY'), both = has(sz, 'CHANNEL') && has(sz, 'ROADWAY');
      const s = chan
        ? soilPoly('M12 230 V110 H100 L150 180 H232 L282 110 H370 V230 Z') + path('M100 110 L150 180 H232 L282 110 Z', 'gone') + line('M12 110 H370', C.refLine, 1.2, '5 4') + t(191, 150, 'soil dug out', 'this', { anchor: 'middle', bold: true }) + t(191, 200, 'new channel bottom', 'ref', { anchor: 'middle', size: 9.5 })
        : soilPoly('M12 230 V96 Q120 70 200 110 T370 150 V230 Z') + path('M40 90 Q120 70 200 110 Q250 136 300 142 L300 160 H70 Z', 'gone') + line('M70 160 H300', C.thisLine, 2) + t(170, 134, 'soil dug out', 'this', { anchor: 'middle', bold: true }) + t(186, 176, 'finished grade for the road', 'ref', { anchor: 'middle', size: 9.5 }) + t(60, 76, 'original ground', 'ref', { size: 9.5 });
      return frame(unit, 'Excavation: digging soil out to reach the planned grade for the ' + (chan ? 'channel' : both ? 'road and channel' : 'road') + '.', chan ? 'Section across the channel' : 'Section along the cut', s +
        note(226, 52, words(['THIS PRICE', 'digging, loading and hauling', has(sz, 'SPECIAL') ? 'special excavation named in the plans' : chan ? 'channel soil' : both ? 'road and channel soil' : 'roadway soil']), 'this'),
        measure(unit, ['Volume of soil in its', 'original position,', 'before digging.']));
    },
    embankment: function (unit, sz) {
      const ty = paren(sz, /\(TY\s*([A-D]\d?)\)/);
      let lifts = ''; for (let y = 196; y > 118; y -= 16) lifts += 'M' + (62 + (210 - y) * 0.9).toFixed(0) + ' ' + y + ' H' + (320 - (210 - y) * 0.9).toFixed(0) + ' ';
      const s = soil(210) + path('M52 210 L140 112 H242 L330 210 Z', 'this') + line(lifts, C.thisLine, 1, '4 3') + t(191, 159, 'fill placed in layers', 'this', { anchor: 'middle', bold: true }) + t(191, 224, 'original ground', 'ref', { anchor: 'middle', size: 9.5 }) + t(191, 106, 'future road', 'ref', { anchor: 'middle', size: 9.5 }) +
        note(16, 52, words(['THIS PRICE', 'soil fill' + (ty ? ' (Type ' + ty + ')' : '') + ', hauled, spread in layers'].concat(compWords(sz))), 'this');
      return frame(unit, 'Embankment: soil fill placed in layers and compacted to build the road up.', 'Section across the fill', s,
        measure(unit, has(sz, 'VEH') ? ['Volume measured in', 'the truck.'] : has(sz, 'ORIG') ? ['Volume measured where', 'the soil was dug.'] : ['Volume of fill in its', 'final position.']));
    },
    'prep-row': function (unit, sz) {
      const tree = has(sz, 'TREE'), prune = has(sz, 'PRUNE') || has(sz, 'TRIM');
      const dm = sz.text.match(/\(\s*(>?\s*\d+)\s*"?\s*(?:-\s*(\d+)\s*")?\s*DIA/);
      const dia = dm ? (dm[2] ? dm[1] + ' to ' + dm[2] + ' in' : dm[1].replace('>', 'over ') + ' in') : '';
      const k = dm ? Math.max(0.8, Math.min(1.7, 0.7 + Number((dm[2] || dm[1]).replace(/\D/g, '')) / 55)) : 1;
      let s = soil(190);
      if (has(sz, 'PROTECT')) {
        const rem = has(sz, 'REMOVE');
        s += treeShape(130, 190, 1.2, 'ref') + line('M76 190 V150 M184 190 V150 M76 158 H184 M76 172 H184', C.thisLine, 2.5, rem ? '4 3' : '') + t(130, 208, 'fence around the tree', 'this', { anchor: 'middle', size: 9.5 }) +
          note(226, 52, ['THIS PRICE', rem ? 'taking down the protective fence' : 'a fence around a tree that stays,', rem ? 'when the work is done' : 'so equipment keeps off its roots'], 'this');
        used.this = true;
        return frame(unit, 'Tree protection: a temporary fence that keeps equipment away from a tree that is to be saved.', 'Protecting a tree that stays', s, measure(unit, String(unit).toUpperCase() === 'EA' ? ['Each tree protected.'] : ['Area protected.']));
      }
      if (tree) {
        s += treeShape(120, 190, k, prune ? 'ref' : 'gone') + (prune ? path('M96 126 l-22 -10 M146 122 l22 -12', 'this') + t(120, 104, 'limbs cut back', 'this', { anchor: 'middle', size: 9.5 }) : cross(120 - 26 * k, 190 - 72 * k, 52 * k, 72 * k)) +
          (dia ? hdim(120 - 14, 120 + 14, 206, '') + t(120, 222, 'trunk ' + dia + ' across', null, { anchor: 'middle', fill: C.ink, bold: true, size: 10 }) : '');
      } else {
        s += treeShape(70, 190, 0.8, 'gone') + treeShape(122, 190, 1.05, 'gone') + path('M168 190 q8 -18 20 0 Z', 'gone') + rect(206, 176, 26, 14, 'gone') + cross(46, 128, 190, 62) +
          line('M24 196 H250', C.thisLine, 2) + t(137, 212, 'strip cleared for the new road', 'this', { anchor: 'middle', size: 9.5 });
      }
      s += note(226, 52, words(['THIS PRICE', tree ? (prune ? 'pruning and trimming the tree' : 'cutting the tree, removing the stump,') : has(sz, 'HAND') ? 'clearing by hand:' : 'clearing the right of way:', tree ? (prune ? '' : 'hauling it off') : 'trees, brush, stumps, fences, debris', tree ? '' : 'removed and hauled off']), 'this');
      return frame(unit, tree ? 'Preparing right of way: ' + (prune ? 'pruning a tree.' : 'removing one tree of the trunk size in the description.') : 'Preparing right of way: clearing everything in the way before construction starts.', tree ? (prune ? 'Pruning a tree' : 'One tree') : 'Clearing the right of way', s,
        measure(unit, String(unit).toUpperCase() === 'EA' ? ['Each tree of this', 'trunk size.'] : String(unit).toUpperCase() === 'STA' ? ['Length along the road', 'in 100 ft stations.'] : String(unit).toUpperCase() === 'AC' ? ['Area cleared, in acres.'] : ['As the unit on this', 'row says.']));
    },
    'edge-backfill': function (unit, sz) {
      const ty = paren(sz, /\(TY\s*([A-C](?:\s*OR\s*[A-C])?)\)/);
      const s = soilPoly('M12 230 V170 H150 L330 196 H370 V230 Z') + rect(12, 140, 150, 30, 'ref') + t(84, 159, 'new pavement', 'ref', { anchor: 'middle', size: 9.5 }) +
        path('M162 140 L300 190 L162 172 Z', 'this') + t(206, 172, 'backfill', 'this', { anchor: 'middle', bold: true, size: 10 }) +
        note(190, 60, words(['THIS PRICE', 'soil' + (ty ? ' (Type ' + ty + ')' : '') + ' placed against the', 'pavement edge and compacted', has(sz, 'VEH') ? 'measured in the truck' : '']), 'this') + lead(230, 104, 232, 164, 'this');
      return frame(unit, 'Backfilling pavement edges: soil placed against the new pavement edge so there is no drop-off.', 'Section at the pavement edge', s,
        measure(unit, String(unit).toUpperCase() === 'CY' ? ['Volume of backfill.'] : ['Length along each', 'pavement edge.']));
    },
    'equip-work': function (unit, sz) {
      const roll = has(sz, 'PROOF') || has(sz, 'ROLL'), water = has(sz, 'SPRINKL');
      let name, art;
      if (roll) { name = 'heavy roller'; art = rect(110, 132, 90, 30, 'this') + '<circle cx="124" cy="172" r="18" ' + st('this') + '/><circle cx="186" cy="172" r="18" ' + st('this') + '/>' + t(155, 151, '25+ tons', 'this', { anchor: 'middle', size: 9.5 }); }
      else if (water) { name = 'water truck'; art = rect(96, 132, 96, 34, 'this', 'rx="15"') + path('M192 142 h22 l12 12 v12 h-34 Z', 'this') + '<circle cx="116" cy="178" r="9" fill="' + C.thisLine + '"/><circle cx="174" cy="178" r="9" fill="' + C.thisLine + '"/><circle cx="212" cy="178" r="9" fill="' + C.thisLine + '"/>' + sprayFan(90, 164, 36, 24); }
      else { const mc = machine(/EXCAVATOR/.test(sz.text) ? Object.assign({}, sz, { text: sz.text + ' BACKHOE' }) : sz); name = /EXCAVATOR/.test(sz.text) ? 'hydraulic excavator' : mc.name; art = mc.art; }
      const job = roll ? 'rolling the subgrade to find soft spots' : water ? 'water sprayed for dust control or compaction' : has(sz, 'SUBGR') ? 'widening the subgrade' : 'earthwork the plans call for';
      const u = String(unit).toUpperCase();
      return frame(unit, name.charAt(0).toUpperCase() + name.slice(1) + ' work: ' + job + '.', name.charAt(0).toUpperCase() + name.slice(1) + ' at work', soil(190) + art +
        note(238, 60, words(['THIS PRICE', 'the ' + name + ', its operator', 'and fuel', job]), 'this'),
        measure(unit, u === 'HR' ? ['Hours the machine is', 'actually working.'] : u === 'STA' ? ['Length along the road', 'in 100 ft stations.'] : u === 'MG' || u === 'TGL' ? ['Thousands of gallons', 'of water applied.'] : ['As the unit on this', 'row says.']));
    },
    'subgrade-widen': function (unit, sz) {
      const s = soilPoly('M12 230 V180 H250 L330 214 H370 V230 Z') + rect(12, 150, 170, 30, 'ref') + t(96, 169, 'existing road', 'ref', { anchor: 'middle', size: 9.5 }) +
        path('M182 150 H250 L300 180 H182 Z', 'this') + t(232, 170, 'widened', 'this', { anchor: 'middle', bold: true, size: 10 }) + hdim(182, 250, 138, 'added width') +
        note(16, 52, words(['THIS PRICE', 'soil placed and shaped to widen', 'the roadbed', compWords(sz)[0] || '']), 'this');
      return frame(unit, 'Subgrade widening: building the roadbed out wider so more pavement can be added.', 'Section at the road edge', s, measure(unit, String(unit).toUpperCase() === 'STA' ? ['Length along the road', 'in 100 ft stations.'] : ['Surface area widened.']));
    },
    obliterate: function (unit) {
      const s = soil(180) + path('M40 168 H290 v12 H40 Z', 'gone') + cross(40, 160, 250, 24) + grass(300, 366, 180, 8) + grass(14, 36, 180, 8) +
        note(120, 60, ['THIS PRICE', 'breaking up the old road,', 'reshaping the ground to match', 'the land around it'], 'this');
      return frame(unit, 'Obliterating an abandoned road: the old roadway is broken up and the ground reshaped.', 'Old roadway being removed', s, measure(unit, String(unit).toUpperCase() === 'STA' ? ['Length of old road', 'in 100 ft stations.'] : ['Surface area of old', 'road removed.']));
    },
    well: function (unit) {
      const s = soil(110) + rect(170, 110, 26, 110, 'ref', 'fill="' + C.white + '"') + rect(170, 110, 26, 110, 'this', 'fill-opacity="0.75"') + rect(160, 100, 46, 12, 'this') +
        t(183, 92, 'sealed at the top', 'this', { anchor: 'middle', size: 9.5 }) + lead(250, 150, 196, 160, 'this') + note(254, 136, ['THIS PRICE', 'plugging the old well', 'with cement or clay', 'and sealing it'], 'this');
      return frame(unit, 'Disposal of wells: an abandoned water well is plugged and sealed so it cannot contaminate groundwater.', 'Section through the old well', s, measure(unit, ['Each well plugged.']));
    },
    planting: function (unit, sz) {
      const gal = sz.text.match(/(\d+)\s*-?\s*GAL/), tree = has(sz, 'TREE') || (gal && Number(gal[1]) >= 15);
      const u = String(unit).toUpperCase();
      let s = soil(180), what, title, head = 'Landscape planting';
      if (has(sz, 'EDG')) { s += rect(150, 166, 16, 22, 'this') + grass(20, 146, 180, 8) + rect(170, 172, 150, 8, 'ref') + t(245, 166, 'planting bed', 'ref', { anchor: 'middle', size: 9.5 }); what = ['the edging strip between lawn', 'and planting bed', sz.thick ? sz.thick + ' wide' : '']; title = 'Landscape edging: a border that separates a planting bed from the grass.'; }
      else if (has(sz, 'BED PREP')) { s += rect(60, 180, 240, 26, 'this') + t(180, 197, 'loosened and improved soil', 'this', { anchor: 'middle', bold: true, size: 10 }); what = ['loosening the soil and mixing in', 'compost so plants can root']; title = 'Plant bed preparation: getting the soil ready before planting.'; }
      else if (has(sz, 'SOIL MIX') || has(sz, 'SOIL AMEND')) { s += rect(60, 180, 240, 26, 'this') + t(180, 197, has(sz, 'AMEND') ? 'soil with amendment mixed in' : 'planting soil mix', 'this', { anchor: 'middle', bold: true, size: 10 }); what = [has(sz, 'AMEND') ? 'soil amendment mixed into the bed' : 'planting soil mix placed in the bed']; title = 'Soil for planting beds.'; }
      else if (has(sz, 'GRND COVER') || has(sz, 'AGGR')) { s += rect(60, 170, 240, 10, 'this') + stones([[90, 166], [120, 165], [150, 166], [180, 165], [210, 166], [240, 165], [270, 166]], 'this') + t(180, 198, 'loose stone ground cover', 'this', { anchor: 'middle', bold: true, size: 10 }); what = ['loose stone spread as ground cover']; title = 'Loose aggregate ground cover in landscape areas.'; }
      else if (has(sz, 'PALM')) { const ht = paren(sz, /MIN\s*(\d+)\s*'/); s += rect(146, 96, 8, 84, 'this') + line('M150 96 q-30 -22 -44 4 M150 96 q30 -22 44 4 M150 96 q-18 -30 -40 -22 M150 96 q18 -30 40 -22 M150 96 v-26', C.thisLine, 3) + (ht ? vdim(120, 96, 180, ht + ' ft trunk', C.ink, 'left') : ''); what = ['one palm' + (ht ? ' with at least ' + ht + ' ft of trunk,' : ','), 'planted, braced and watered in']; title = 'Plant material: one palm of the trunk height in the description, planted.'; head = 'One palm'; }
      else if (has(sz, 'MULCH')) { s += rect(60, 170, 240, 10, 'this') + treeShape(180, 170, 0.7, 'ref') + t(180, 198, 'mulch layer', 'this', { anchor: 'middle', bold: true, size: 10 }); what = ['mulch spread over the planting bed']; title = 'Mulch spread over planting beds to hold moisture.'; }
      else if (gal || has(sz, 'PLANT') || has(sz, 'TREE')) {
        const k = gal ? Math.max(0.55, Math.min(1.7, 0.5 + Number(gal[1]) / 28)) : 1;
        s += path('M' + (150 - 16 * k) + ' 180 h' + (32 * k) + ' l-' + (4 * k) + ' ' + (22 * k) + ' h-' + (24 * k) + ' Z', 'ref') +
          (tree ? treeShape(150, 180, k, 'this') : circle(150, 180 - 16 * k, 17 * k, 'this') + line('M150 180 V' + (180 - 10 * k), C.thisLine, 2)) +
          t(150, 222, gal ? gal[1] + ' gallon container size' : 'plant', null, { anchor: 'middle', fill: C.ink, bold: true, size: 10 });
        what = ['one ' + (tree ? 'tree' : 'plant') + (gal ? ' grown in a ' + gal[1] + ' gallon pot,' : ','), 'planted, staked and watered in']; title = 'Plant material: one ' + (tree ? 'tree' : 'plant') + ' of the container size in the description, planted.'; head = tree ? 'One tree' : 'One plant';
      } else { s += treeShape(110, 180, 0.9, 'this') + circle(190, 166, 14, 'this') + circle(232, 170, 10, 'this'); what = ['landscape work named in', 'the description']; title = 'Landscape planting work.'; }
      return frame(unit, title, head, s + note(232, 60, words(['THIS PRICE'].concat(what)), 'this'), measure(unit, u === 'EA' ? ['Each plant.'] : u === 'LF' ? ['Length installed.'] : u === 'CY' ? ['Volume placed.'] : ['Surface area covered.']));
    },
    'landscape-care': function (unit, sz) {
      const irr = has(sz, 'IRR');
      const s = soil(180) + treeShape(96, 180, 0.9, 'ref') + circle(170, 166, 14, 'ref') + circle(210, 170, 10, 'ref') +
        (irr ? line('M40 200 H300', C.thisLine, 3) + line('M140 200 V176 M250 200 V176', C.thisLine, 3) + sprayFan(140, 176, 40, -16) + sprayFan(250, 176, 40, -16) : path('M262 150 h30 v22 h-30 Z M292 156 l18 -8', 'this') + sprayFan(312, 148, 26, 26)) +
        note(16, 52, words(['THIS PRICE', has(sz, 'REPLACE') ? 'replacing a plant that died' : irr ? 'running and repairing the' : 'watering, weeding, pruning and', has(sz, 'REPLACE') ? '' : irr ? 'irrigation system' : 'replacing plants that die', has(sz, 'REPLACE') ? '' : 'for one ' + ({ MO: 'month', CYC: 'maintenance cycle', EA: 'visit' }[String(unit).toUpperCase()] || 'period')]), 'this');
      return frame(unit, irr ? 'Irrigation operation and maintenance during the establishment period.' : 'Landscape establishment: caring for new plants until they can live on their own.', 'Care after planting', s,
        measure(unit, String(unit).toUpperCase() === 'MO' ? ['Each month of care.'] : String(unit).toUpperCase() === 'CYC' ? ['Each full maintenance', 'cycle.'] : ['As the unit on this', 'row says.']));
    },
    irrigation: function (unit, sz) {
      const s = soil(170) + line('M30 204 H330', C.thisLine, 4) + line('M90 204 V168 M200 204 V168 M310 204 V168', C.thisLine, 4) + sprayFan(90, 168, 60, -22) + sprayFan(200, 168, 60, -22) + sprayFan(310, 168, 60, -22) +
        rect(20, 186, 22, 30, 'this') + t(31, 228, 'valve', 'this', { anchor: 'middle', size: 9.5 }) + grass(50, 80, 170, 7) + grass(120, 180, 170, 7) + grass(226, 290, 170, 7) +
        note(120, 56, words(['THIS PRICE', 'pipe, valves, sprinkler heads,', 'controller and wiring, installed', paren(sz, /\((TY\s*[IVX]+|LOC\s*[A-Z])\)/) || '']), 'this');
      return frame(unit, 'Irrigation system: buried pipe, valves and sprinkler heads that water the landscape.', 'Section through the irrigation system', s, measure(unit, String(unit).toUpperCase() === 'LS' ? ['One price for the whole', 'system shown on the', 'plans.'] : ['Each system or part', 'named in the', 'description.']));
    },
    amenity: function (unit, sz) {
      let art, name;
      if (has(sz, 'BENCH')) { name = 'bench'; art = rect(110, 150, 90, 8, 'this') + rect(110, 124, 90, 8, 'this') + line('M120 158 V188 M190 158 V188 M116 132 V150 M194 132 V150', C.thisLine, 4); }
      else if (has(sz, 'BIN') || has(sz, 'TRASH')) { name = 'trash or recycling bin'; art = path('M128 130 h56 l-6 58 h-44 Z', 'this') + rect(122, 120, 68, 10, 'this'); }
      else if (has(sz, 'SIGN')) { name = has(sz, 'ADA') ? 'accessible parking sign' : 'sign'; art = line('M156 188 V110', C.thisLine, 4) + rect(126, 84, 60, 44, 'this'); }
      else if (has(sz, 'WHEEL STOP')) { name = 'wheel stop'; art = path('M100 188 l8 -16 h96 l8 16 Z', 'this'); }
      else if (has(sz, 'GATE')) { name = 'gate'; art = line('M100 188 V120 M220 188 V120', C.thisLine, 5) + rect(104, 130, 112, 44, 'this', 'fill-opacity="0.3"') + line('M104 130 L216 174', C.thisLine, 2); }
      else if (has(sz, 'BOULDER')) { name = 'boulder'; art = path('M104 188 q-6 -40 30 -52 q50 -14 70 20 q14 22 2 32 Z', 'this'); }
      else if (has(sz, 'TABLE')) { name = 'picnic table'; art = rect(104, 136, 104, 8, 'this') + rect(92, 160, 128, 6, 'this') + line('M120 144 L104 188 M192 144 L208 188', C.thisLine, 4); }
      else if (has(sz, 'BIKE') || has(sz, 'RACK')) { name = 'bike rack'; art = line('M110 188 V140 q0 -22 22 -22 t22 22 V188 M176 188 V140 q0 -22 22 -22 t22 22 V188', C.thisLine, 4); used.this = true; }
      else { name = 'roadside amenity'; art = rect(120, 130, 72, 58, 'this'); }
      return frame(unit, 'Roadside amenity: ' + name + (has(sz, 'REMOV') ? ', removed and reset' : ', furnished and installed') + '.', name.charAt(0).toUpperCase() + name.slice(1), soil(188) + art +
        note(236, 70, words(['THIS PRICE', 'one ' + name + ',', has(sz, 'REMOV') ? 'removed and reset' : 'furnished and installed']), 'this'), measure(unit, ['Each one installed.']));
    },
    'aggr-haul': function (unit, sz) {
      const s = soil(190) + path('M40 190 l40 -46 q10 -8 20 0 l44 46 Z', 'this') + t(92, 180, 'stockpile', 'this', { anchor: 'middle', size: 9.5 }) + truck(210, 188) + arrow(160, 160, 200, 160, C.refLine) +
        note(150, 56, words(['THIS PRICE', has(sz, 'MATL') ? 'the aggregate' + (gradeWords(sz) ? ' (' + gradeWords(sz) + ')' : '') + ' and hauling it' : 'loading, hauling and delivering', has(sz, 'MATL') ? '' : 'the aggregate']), 'this');
      return frame(unit, 'Aggregate for surface treatments: the stone, or hauling it to the job.', 'Aggregate stockpile and haul', s, measure(unit, String(unit).toUpperCase() === 'CY' ? ['Volume of aggregate.'] : ['As the unit on this', 'row says.']));
    }
  });

  /* ---------- roadside work and traffic control (items 500 to 585) ---------- */
  function feetOf(sz) { const m = sz.text.match(/(\d+)\s*(?:'|FT\b)(?!\s*X)/); return m ? Number(m[1]) : null; }
  function actionOf(sz) {
    const d = sz.text;
    if (/\bREM\/REPL|REMOVE AND (INSTALL|RELAY|REPLACE)|REM & REPL|REPLACE/.test(d)) return 'replace';
    if (/\bREMOV|\(REM\)|\bRM\b|\bREMOVE\b/.test(d)) return 'remove';
    if (/\bMOVE\b|RELOC|RESET/.test(d)) return 'move';
    if (/STKPL|STOCKPILE/.test(d)) return 'stockpile';
    if (/REPAIR|RETRO/.test(d)) return 'repair';
    if (/ADJUST/.test(d)) return 'adjust';
    return 'install';
  }
  const ACTION_WORDS = { install: 'furnished and installed', remove: 'removed and hauled off', move: 'picked up and reset at a new spot', stockpile: 'removed and hauled to a stockpile', repair: 'repaired in place', adjust: 'adjusted to fit', replace: 'old one removed, new one installed' };
  function am(sz) { return actionOf(sz) === 'remove' || actionOf(sz) === 'stockpile' ? 'gone' : 'this'; }
  function gone(sz, x, y, w, h) { return am(sz) === 'gone' ? cross(x, y, w, h) : ''; }
  function unitLines(unit, per) {
    const u = String(unit).toUpperCase();
    return u === 'LF' ? ['Length ' + (per || 'installed') + ',', 'in feet.'] : u === 'EA' ? ['Each one.'] : u === 'SY' || u === 'SF' ? ['Surface area.'] : u === 'CY' ? ['Volume.'] : u === 'MO' ? ['Each month it is', 'in use.'] : u === 'DAY' ? ['Each day it is in use.'] : u === 'HR' ? ['Hours in use.'] : u === 'LS' ? ['One price for all of it.'] : ['As the unit on this', 'row says.'];
  }
  function barrierShape(cx, gy, kind, mode, k) {
    k = k || 1;
    if (kind === 'low') return path('M' + (cx - 16 * k) + ' ' + gy + ' v' + (-22 * k) + ' h' + (32 * k) + ' v' + (22 * k) + ' Z', mode);
    if (kind === 'f') return path('M' + (cx - 20 * k) + ' ' + gy + ' v' + (-6 * k) + ' l' + (10 * k) + ' ' + (-12 * k) + ' l' + (4 * k) + ' ' + (-40 * k) + ' h' + (12 * k) + ' l' + (4 * k) + ' ' + (40 * k) + ' l' + (10 * k) + ' ' + (12 * k) + ' v' + (6 * k) + ' Z', mode);
    return path('M' + (cx - 20 * k) + ' ' + gy + ' l' + (13 * k) + ' ' + (-58 * k) + ' h' + (14 * k) + ' l' + (13 * k) + ' ' + (58 * k) + ' Z', mode);
  }
  function cone(x, gy) { return path('M' + (x - 9) + ' ' + gy + ' h18 l-6 -4 l-2 -22 h-2 l-2 22 Z', 'this'); }
  function wBeam(x1, x2, y, mode) { return rect(x1, y, x2 - x1, 12, mode) + line('M' + x1 + ' ' + (y + 6) + ' H' + x2, ink(mode === 'gone' ? 'this' : mode), 1); }
  function posts(x1, x2, n, y1, y2, mode, w) { let s = ''; for (let i = 0; i < n; i++) { const x = x1 + ((x2 - x1) * i) / (n - 1); s += rect(x - (w || 3), y1, 2 * (w || 3), y2 - y1, mode); } return s; }

  Object.assign(DRAW, {
    mobilization: function (unit, sz) {
      const s = soil(190) + truck(40, 188) + rect(120, 150, 70, 24, 'this') + '<circle cx="134" cy="182" r="7" fill="' + C.thisLine + '"/><circle cx="176" cy="182" r="7" fill="' + C.thisLine + '"/>' + path('M190 164 h22 l10 10 v8 h-32 Z', 'this') + '<circle cx="208" cy="182" r="7" fill="' + C.thisLine + '"/>' +
        rect(250, 150, 90, 40, 'this') + rect(262, 160, 18, 14, 'ref', 'fill="' + C.white + '"') + rect(300, 162, 16, 28, 'ref', 'fill="' + C.white + '"') + t(295, 144, 'field office', 'this', { anchor: 'middle', size: 9.5 }) + t(155, 144, 'equipment hauled in', 'this', { anchor: 'middle', size: 9.5 }) +
        note(16, 52, words(['THIS PRICE', 'getting people, equipment and', 'offices to the job, and off again', has(sz, 'CALLOUT') ? 'for one callout' : has(sz, 'EMERGENCY') ? 'on an emergency callout' : '']), 'this');
      return frame(unit, 'Mobilization: the cost of moving crews, equipment and offices to the job and setting up.', 'Setting up on the job', s, measure(unit, String(unit).toUpperCase() === 'EA' ? ['Each callout or', 'mobilization.'] : ['One lump sum for', 'the whole job.']));
    },
    'traffic-control': function (unit, sz) {
      let art, name, what, title;
      if (has(sz, 'MESSAGE')) { name = 'portable message sign'; art = rect(96, 78, 120, 60, 'this') + t(156, 104, 'ROAD WORK', 'this', { anchor: 'middle', bold: true }) + t(156, 120, 'AHEAD', 'this', { anchor: 'middle', bold: true }) + line('M156 138 V172', C.thisLine, 5) + rect(110, 170, 92, 10, 'this') + '<circle cx="130" cy="184" r="6" fill="' + C.thisLine + '"/><circle cx="182" cy="184" r="6" fill="' + C.thisLine + '"/>'; what = ['a trailer-mounted electronic sign,', 'set up, programmed and kept running']; title = 'Portable changeable message sign: an electronic sign on a trailer that warns drivers.'; }
      else if (has(sz, 'TMA')) { name = 'truck-mounted attenuator'; const mob = has(sz, 'MOBILE'); art = rect(150, 136, 74, 34, 'ref') + path('M224 146 h18 l10 10 v14 h-28 Z', 'ref') + '<circle cx="168" cy="178" r="9" fill="' + C.refLine + '"/><circle cx="236" cy="178" r="9" fill="' + C.refLine + '"/>' + rect(84, 140, 66, 28, 'this') + line('M100 140 V168 M116 140 V168 M132 140 V168', C.thisLine, 1.2) + t(117, 132, 'crash cushion', 'this', { anchor: 'middle', size: 9.5 }) + (mob ? arrow(262, 150, 296, 150, C.refLine) : ''); what = ['a truck with a crash cushion on the back', 'that shields the work crew,', mob ? 'following a moving operation' : 'parked at a fixed work area', has(sz, 'SNOW') ? 'during snow and ice work' : '']; title = 'Truck-mounted attenuator: a shadow truck with a crash cushion that protects workers from traffic.'; }
      else if (has(sz, 'DETOUR')) { name = 'detour'; art = rect(24, 150, 130, 14, 'ref') + t(89, 144, 'road closed for work', 'ref', { anchor: 'middle', size: 9.5 }) + cross(60, 146, 50, 22) + rect(170, 152, 160, 12, 'this') + t(250, 146, 'temporary detour pavement', 'this', { anchor: 'middle', size: 9.5 }); what = ['building the temporary road,', 'its base and surface' + (paren(sz, /\((TY\s*\d|EBSS)\)/) ? ' (' + paren(sz, /\((TY\s*\d|EBSS)\)/).replace('TY', 'Type').replace(/Type(\d)/, 'Type $1') + ')' : ''), 'and removing it afterward']; title = 'Constructing detours: a temporary road that carries traffic around the work.'; }
      else if (has(sz, 'ONE-WAY')) { const sig = has(sz, 'SIG'), pilot = has(sz, 'PILOT'); name = 'one-way traffic control'; art = rect(24, 176, 310, 14, 'ref') + (sig ? line('M150 176 V96', C.thisLine, 4) + rect(138, 70, 24, 54, 'this') + '<circle cx="150" cy="82" r="6" fill="#b3261e"/><circle cx="150" cy="97" r="6" fill="' + C.white + '"/><circle cx="150" cy="112" r="6" fill="' + C.white + '"/>' : pilot ? rect(110, 148, 70, 20, 'this') + path('M124 148 l8 -14 h30 l8 14 Z', 'this') + '<circle cx="126" cy="172" r="7" fill="' + C.thisLine + '"/><circle cx="166" cy="172" r="7" fill="' + C.thisLine + '"/>' + t(145, 126, 'PILOT CAR', 'this', { anchor: 'middle', bold: true, size: 9.5 }) : circle(150, 96, 9, 'this') + line('M150 105 V150 M150 150 l-10 26 M150 150 l10 26 M150 118 l22 -10', C.thisLine, 4) + path('M172 108 v-34 h2 v34 Z M166 62 h14 l6 8 l-6 8 h-14 l-6 -8 Z', 'this')); what = [sig ? 'portable traffic signals that let' : pilot ? 'a pilot car that leads' : 'flaggers who let', 'one direction through at a time']; title = 'One-way traffic control: traffic takes turns using a single open lane.'; }
      else { name = 'traffic control'; art = line('M70 190 l10 -44 M110 190 l-10 -44', C.thisLine, 4) + rect(60, 128, 60, 12, 'this') + rect(60, 148, 60, 12, 'this') + path('M176 74 l34 34 l-34 34 l-34 -34 Z', 'this') + line('M176 142 V190', C.thisLine, 4) + t(176, 112, 'WORK', 'this', { anchor: 'middle', bold: true, size: 9 }) + cone(246, 190) + cone(276, 190) + cone(306, 190); what = ['all the signs, barricades, cones and', 'flaggers that guide traffic past the work,', 'set up, moved and kept in good order']; title = 'Barricades, signs and traffic handling: everything that guides traffic safely through the work zone.'; }
      return frame(unit, title, name.charAt(0).toUpperCase() + name.slice(1), soil(190) + art + note(has(sz, 'TMA') || name === 'traffic control' && false ? 16 : 236, 52, words(['THIS PRICE'].concat(what)), 'this'), measure(unit, unitLines(unit)));
    },
    barrier: function (unit, sz) {
      const perm = has(sz, 'PERM'), act = actionOf(sz), mode = am(sz);
      const kind = has(sz, 'LOW PROF') || has(sz, 'LPCB') ? 'low' : has(sz, 'F-SHAPE') || has(sz, 'SAFETY SH') ? 'f' : 'ss';
      const kname = { low: 'low-profile', f: 'F-shape', ss: 'single-slope' }[kind];
      const hm = sz.text.match(/\((\d{2})\s*"?\s*\)/), ty = paren(sz, /\(TY\s*(\d+)\)/);
      let s = soil(190) + rect(12, 180, 358, 10, 'ref') + barrierShape(110, 180, kind, mode, 1.2) + gone(sz, 84, 106, 52, 76) +
        (hm && kind !== 'low' ? vdim(150, 180 - 58 * 1.2, 180, hm[1] + ' in tall', C.ink) : '') + (has(sz, 'PINNING') ? '' : t(110, 206, 'end view', 'ref', { anchor: 'middle', size: 9.5 }));
      if (has(sz, 'PINNING')) s += line('M100 176 V200 M120 176 V200', C.thisLine, 3) + t(110, 222, 'steel pins into the pavement', 'this', { anchor: 'middle', size: 9.5 });
      if (act === 'move') s += arrow(150, 150, 196, 150);
      const src = has(sz, 'DES SOURCE') ? 'barrier hauled from a State stockpile and set' : has(sz, 'PINNING') ? 'pinning the barrier to the pavement' : perm ? 'cast or set in place, with its steel' : ACTION_WORDS[act];
      s += note(214, 56, words(['THIS PRICE', (perm ? 'permanent ' : 'portable ') + 'concrete traffic barrier,', kname + (ty ? ', Type ' + ty : '') + ',', src, has(sz, 'STL') ? 'steel barrier allowed instead' : '']), 'this');
      return frame(unit, (perm ? 'Permanent' : 'Portable') + ' concrete traffic barrier (' + kname + '): ' + src + '.', (perm ? 'Permanent' : 'Portable') + ' concrete traffic barrier', s, measure(unit, unitLines(unit, act === 'remove' ? 'removed' : act === 'move' ? 'moved' : 'in place')));
    },
    curb: function (unit, sz) {
      const cg = /CURB\s*(&|AND)\s*GUT|C&G/.test(sz.text), gut = !cg && has(sz, 'GUTTER') && !has(sz, 'CURB'), mount = has(sz, 'MOUNT'), ribbon = has(sz, 'RIBBON'), dowel = has(sz, 'DOWEL');
      const ty = paren(sz, /\(TY\s*([A-Z0-9]+)\)/);
      const name = ribbon ? 'ribbon curb' : gut ? 'concrete gutter' : cg ? 'curb and gutter' : 'concrete curb';
      let shape;
      if (ribbon) shape = rect(120, 150, 26, 22, 'this');
      else if (cg) shape = path('M96 172 v-12 h54 ' + (mount ? 'l22 -12 h12' : 'q6 -2 8 -18 h18') + ' v' + (mount ? 24 : 30) + ' Z', 'this');
      else if (gut) shape = path('M96 172 v-12 h70 v12 Z', 'this');
      else shape = path('M130 ' + (dowel ? 160 : 172) + ' v' + (dowel ? -18 : -30) + ' h18 q6 4 8 ' + (dowel ? 18 : 30) + ' Z', 'this') + (dowel ? line('M138 156 V172 M148 156 V172', C.thisLine, 2.5) : '');
      const s = soil(172) + rect(12, 160, cg || gut ? 84 : 118, 12, 'ref') + t(54, 154, 'pavement', 'ref', { anchor: 'middle', size: 9.5 }) + shape + grass(200, 366, 172 - (cg ? 6 : 0), 8) +
        note(214, 56, words(['THIS PRICE', name + (ty ? ', Type ' + ty : '') + ',', mount ? 'mountable (sloped) face' : '', dowel ? 'doweled onto existing pavement' : '', has(sz, 'SLOTTED') ? 'with drain slots' : '', 'formed, poured and finished']), 'this');
      return frame(unit, name.charAt(0).toUpperCase() + name.slice(1) + ' along the edge of the road, paid by the foot.', 'Section through the ' + name.replace('concrete ', ''), s, measure(unit, ['Length along the face', 'of the curb.']));
    },
    flatwork: function (unit, sz) {
      const dep = depthOf(sz), th = dep ? Math.max(8, Math.min(26, 2 + dep.inches * 2)) : 12;
      const d = sz.text;
      let name, top = 'this', extra = '', what;
      if (/PAVER/.test(d)) { name = 'landscape pavers'; what = [/RELAY/.test(d) ? 'lifting and relaying the pavers' : /REPLACE/.test(d) ? 'replacement pavers set in place' : 'pavers on a sand bed, with edging']; for (let x = 60; x < 300; x += 20) extra += line('M' + x + ' ' + (170 - th) + ' v' + th, C.thisLine, 1); }
      else if (/COLORED/.test(d)) { name = 'colored textured concrete'; what = ['colored concrete with a stamped', 'or textured finish']; for (let x = 60; x < 300; x += 30) extra += line('M' + x + ' ' + (170 - th) + ' v4', C.thisLine, 1); }
      else if (/SIDEWALK/.test(d)) { name = 'concrete sidewalk'; what = ['concrete walk, formed, poured,', 'finished and jointed', /RETAINING/.test(d) ? 'with a small retaining wall edge' : '']; }
      else if (/MEDIAN|ISLAND/.test(d)) { name = /ISLAND/.test(d) ? 'concrete directional island' : 'concrete median'; what = ['raised concrete ' + (/ISLAND/.test(d) ? 'island that steers traffic' : 'median between lanes'), /NOSE/.test(d) ? 'the rounded nose at its end' : '']; }
      else { const surf = /\(CONC\)/.test(d) ? 'concrete' : /ACP/.test(d) ? 'asphalt' : /SURF TREAT/.test(d) ? 'surface treatment' : /BASE/.test(d) ? 'base only' : 'pavement'; name = /INTERSECTION|INTRSCT/.test(d) && !/DRIVEWAY|DRVWAY/.test(d) ? 'intersection' : /TURNOUT/.test(d) && !/DRIVEWAY|DRVWAY/.test(d) ? 'turnout' : 'driveway'; what = [name + ' paved with ' + surf + ',', 'including its base and grading', /HES/.test(d) ? 'high early strength concrete' : '']; }
      const raised = /MEDIAN|ISLAND/.test(d);
      const s = soil(170) + (raised ? rect(12, 164, 358, 6, 'ref') + path('M70 164 q6 -' + (th + 2) + ' 18 -' + (th + 2) + ' h180 q12 0 18 ' + (th + 2) + ' Z', 'this') : rect(50, 170 - th, 260, th, 'this') + extra) +
        (dep && !raised ? vdim(38, 170 - th, 170, '', C.ink) + t(14, 170 - th - 8, dep.label + ' thick', null, { fill: C.ink, bold: true, size: 10 }) : '') +
        lead(190, 96, 180, 170 - th / 2, 'this') + note(150, 52, words(['THIS PRICE'].concat(what)), 'this');
      return frame(unit, name.charAt(0).toUpperCase() + name.slice(1) + ', paid by its surface area.', 'Section through the ' + name, s, measure(unit, unitLines(unit)));
    },
    'curb-ramp': function (unit, sz) {
      const ty = paren(sz, /\(TY\s*(\d+)\)/);
      const s = soil(180) + rect(12, 168, 110, 12, 'ref') + t(60, 162, 'street', 'ref', { anchor: 'middle', size: 9.5 }) + path('M122 180 v-12 l120 -22 h100 v34 Z', 'this') +
        rect(132, 164, 44, 4, 'this') + t(150, 142, 'bumpy warning strip', 'this', { anchor: 'middle', size: 9 }) + t(292, 140, 'sidewalk', 'this', { anchor: 'middle', size: 9.5 }) + t(200, 196, 'ramp slopes down to the street', 'ref', { anchor: 'middle', size: 9.5 }) +
        note(150, 52, words(['THIS PRICE', 'one wheelchair ramp' + (ty ? ' (Type ' + ty + ')' : '') + ',', 'its landing and warning surface', has(sz, 'MOD') ? 'modified design' : '']), 'this');
      return frame(unit, 'Curb ramp: the sloped piece of sidewalk that lets wheelchairs cross the curb.', 'Section through a curb ramp', s, measure(unit, ['Each ramp.']));
    },
    rumble: function (unit, sz) {
      const fill = has(sz, 'FILL'), conc = has(sz, 'CONC');
      let g = ''; for (let x = 70; x < 300; x += 22) g += path('M' + x + ' 150 q6 9 12 0 Z', fill ? 'this' : 'gone');
      const s = soil(176) + rect(30, 150, 322, 26, 'ref') + g + t(191, 170, (conc ? 'concrete' : 'asphalt') + ' shoulder', 'ref', { anchor: 'middle', size: 9.5 }) +
        note(150, 56, words(['THIS PRICE', fill ? 'filling old rumble strip grooves' : 'grooves cut into the ' + (has(sz, 'SHLD') || has(sz, 'SHOULDER') ? 'shoulder' : has(sz, 'CNTR') || has(sz, 'CENTER') ? 'centerline' : 'pavement'), fill ? 'so the surface is smooth again' : 'that buzz when a tire drifts onto them']), 'this');
      return frame(unit, fill ? 'Filling milled rumble strips so the surface is smooth again.' : 'Rumble strips: grooves that warn a driver who drifts out of the lane.', 'Section along the rumble strip', s, measure(unit, ['Length of road with', 'rumble strips.']));
    },
    'guard-fence': function (unit, sz) {
      const act = actionOf(sz), mode = am(sz), d = sz.text;
      const post = /TIM|WOOD|WD POST/.test(d) ? 'timber posts' : /STEEL|STL POST/.test(d) ? 'steel posts' : '';
      let art, name, what;
      if (/CABLE/.test(d)) {
        const term = /TERM/.test(d); name = term ? 'cable barrier end anchor' : 'cable barrier';
        art = posts(60, 300, term ? 4 : 6, 132, 190, mode, 2.5) + [142, 152, 162, 172].map(function (y) { return line(term ? 'M60 190 L140 ' + y + ' H300' : 'M40 ' + y + ' H320', C.thisLine, 1.8, mode === 'gone' ? '4 3' : ''); }).join('') + (term ? rect(44, 184, 30, 14, mode) : '');
        what = [term ? 'the anchor where the cables tie into the ground' : 'steel cables on light posts that catch a car', paren(sz, /\((TL-\d)\)/) ? 'crash test level ' + paren(sz, /\((TL-\d)\)/) : '', ACTION_WORDS[act]];
      } else if (/END TR|TERMINAL|ANCHOR|GET\b/.test(d)) {
        const down = /DOWNSTREAM|DAT/.test(d); name = down ? 'downstream anchor terminal' : /TERMINAL ANCHOR/.test(d) ? 'terminal anchor section' : 'guardrail end treatment';
        art = posts(120, 320, 5, 150, 190, 'ref') + wBeam(120, 340, 146, 'ref') + (name === 'guardrail end treatment' ? wBeam(70, 124, 146, mode) + rect(54, 138, 18, 28, mode) + posts(84, 110, 2, 150, 190, mode) : path('M60 190 L124 146 v12 L76 190 Z', mode) + rect(52, 186, 30, 10, mode)) + gone(sz, 50, 134, 80, 60);
        what = [name === 'guardrail end treatment' ? 'the crash-tested end piece that absorbs a head-on hit' : 'the anchored end where the rail ties to the ground', post, ACTION_WORDS[act]];
      } else if (/TRANS/.test(d)) {
        name = 'guard fence transition'; art = rect(250, 120, 90, 70, 'ref') + t(295, 112, 'bridge rail', 'ref', { anchor: 'middle', size: 9.5 }) + posts(70, 240, 7, 150, 190, mode) + rect(60, 142, 190, 18, mode) + line('M60 151 H250', C.thisLine, 1) + gone(sz, 60, 136, 190, 56);
        what = ['the stiffer rail section that connects', 'guard fence to a bridge rail or barrier', /THRIE/.test(d) ? 'thrie-beam (three ridges)' : '', ACTION_WORDS[act]];
      } else if (/SHORT RADIUS/.test(d)) {
        name = 'short radius guard fence'; art = line('M60 190 V150 M110 190 V150', C.thisLine, 6) + path('M50 146 h120 q60 0 60 44 h-12 q0 -32 -48 -32 h-120 Z', mode) + t(150, 206, 'curved around a corner', 'this', { anchor: 'middle', size: 9.5 });
        what = ['guard fence bent around a tight corner,', 'such as a driveway next to a bridge', ACTION_WORDS[act]];
      } else {
        name = 'metal beam guard fence'; art = posts(50, 330, 6, 150, 190, mode) + wBeam(40, 340, 146, mode) + (mode === 'gone' ? '' : hdim(50, 106, 126, 'post spacing')) + gone(sz, 60, 136, 260, 56);
        what = ['W-shaped steel rail' + (post ? ' on ' + post : ' on posts'), ACTION_WORDS[act]];
      }
      return frame(unit, name.charAt(0).toUpperCase() + name.slice(1) + ': ' + ACTION_WORDS[act] + '.', name.charAt(0).toUpperCase() + name.slice(1), soil(190) + art + note(150, 52, words(['THIS PRICE'].concat(what)), 'this'), measure(unit, unitLines(unit, act === 'remove' ? 'removed' : 'of rail')));
    },
    'crash-cushion': function (unit, sz) {
      const act = actionOf(sz), mode = am(sz);
      let cells = ''; for (let i = 0; i < 6; i++) cells += rect(70 + i * 26, 150, 24, 34, mode, 'rx="3"');
      const s = soil(190) + cells + rect(228, 136, 110, 54, 'ref') + t(283, 206, 'barrier or bridge end', 'ref', { anchor: 'middle', size: 9.5 }) + arrow(24, 166, 62, 166, C.refLine) + t(42, 156, 'traffic', 'ref', { anchor: 'middle', size: 9.5 }) + gone(sz, 70, 146, 156, 42) +
        note(150, 52, words(['THIS PRICE', 'one crash cushion that crumples to', 'stop a car before a hard object', paren(sz, /\((TL\s*-?\d)\)/) ? 'crash test level ' + paren(sz, /\((TL\s*-?\d)\)/) : '', /\(N\)/.test(sz.text) ? 'narrow' : /\(W\)/.test(sz.text) ? 'wide' : '', has(sz, 'DES SOURCE') ? 'hauled from a State stockpile and set' : ACTION_WORDS[act]]), 'this');
      return frame(unit, 'Crash cushion attenuator: a crushable unit in front of a barrier end or other hard object.', 'Crash cushion', s, measure(unit, ['Each crash cushion.']));
    },
    fence: function (unit, sz) {
      const act = actionOf(sz), mode = am(sz), d = sz.text, chain = /CHAIN|CL FENCE/.test(d), gate = /GATE/.test(d), ft = feetOf(sz);
      const gm = d.match(/(\d+)\s*(?:'|FT)\s*X\s*(\d+)\s*(?:'|FT)/);
      let art, name, what;
      const mesh = function (x1, x2, y1, y2) { let m = ''; for (let x = x1; x < x2; x += 12) m += 'M' + x + ' ' + y2 + ' L' + Math.min(x + (y2 - y1), x2) + ' ' + (y2 - Math.min(y2 - y1, x2 - x)) + ' M' + x + ' ' + y1 + ' L' + Math.min(x + (y2 - y1), x2) + ' ' + (y1 + Math.min(y2 - y1, x2 - x)) + ' '; return line(m, C.thisLine, 0.8); };
      if (/T-POST/.test(d)) { name = 'fence post'; art = rect(146, 110, 8, 92, 'this') + line('M60 126 H240 M60 146 H240 M60 166 H240', C.refLine, 1.2); what = ['pulling a bad metal T-post', 'and driving a new one']; }
      else if (gate) { const dbl = /DBL|DOUBLE/.test(d); name = (chain ? 'chain link ' : '') + 'gate'; art = line('M70 190 V112 M250 190 V112', C.thisLine, 6) + rect(76, 120, dbl ? 82 : 168, 62, mode, 'fill-opacity="0.25"') + (dbl ? rect(162, 120, 82, 62, mode, 'fill-opacity="0.25"') : '') + (chain ? mesh(76, 244, 120, 182) : line('M76 120 L244 182', C.thisLine, 1.5)) + (gm ? hdim(76, 244, 106, gm[2] + ' ft wide') + vdim(264, 120, 182, gm[1] + ' ft', C.ink) : '') + gone(sz, 76, 116, 168, 70); what = [(dbl ? 'double ' : '') + name + (gm ? ', ' + gm[1] + ' ft tall by ' + gm[2] + ' ft wide' : ft ? ', ' + ft + ' ft tall' : '') + ',', 'posts, hinges and latch', ACTION_WORDS[act]]; }
      else if (chain) { name = 'chain link fence'; const h = ft ? Math.max(40, Math.min(96, ft * 11)) : 66; art = posts(50, 310, 5, 190 - h, 196, mode) + line('M50 ' + (190 - h) + ' H310', C.thisLine, 3) + mesh(50, 310, 190 - h + 2, 188) + (ft ? vdim(326, 190 - h, 190, ft + ' ft tall', C.ink) : '') + gone(sz, 50, 190 - h, 260, h); what = ['woven steel mesh on steel posts' + (ft ? ', ' + ft + ' ft tall' : '') + ',', /BARB/.test(d) ? 'with barbed wire on top' : '', ACTION_WORDS[act]]; }
      else { name = 'wire fence'; const ty = paren(sz, /\(TY\s*([A-Z])\)/); art = posts(50, 310, 5, 122, 196, mode, 2.5) + [132, 146, 160, 174].map(function (y) { return line('M40 ' + y + ' H320', C.thisLine, 1.3, mode === 'gone' ? '4 3' : ''); }).join('') + gone(sz, 50, 122, 260, 68) + (/WATER GAP/.test(d) ? path('M130 190 q50 26 100 0 Z', 'ref') + t(180, 214, 'creek crossing', 'ref', { anchor: 'middle', size: 9.5 }) : ''); what = ['wire strands on posts along the right of way' + (ty ? ' (Type ' + ty + ')' : '') + ',', /WATER GAP/.test(d) ? 'the swinging section across a creek' : '', ACTION_WORDS[act]]; }
      return frame(unit, name.charAt(0).toUpperCase() + name.slice(1) + ': ' + (/T-POST/.test(d) ? 'one post replaced.' : ACTION_WORDS[act] + '.'), name.charAt(0).toUpperCase() + name.slice(1), soil(190) + art + note(16, 52, words(['THIS PRICE'].concat(what)), 'this'), measure(unit, unitLines(unit, act === 'remove' ? 'removed' : 'of fence')));
    },
    underdrain: function (unit, sz) {
      const dep = depthOf(sz), ty = paren(sz, /\(TY\s*(\d+)\)/), r = dep ? Math.max(7, Math.min(14, 3 + dep.inches)) : 9;
      const s = soil(G) + rect(12, G - 12, 120, 12, 'ref') + t(70, G - 18, 'pavement', 'ref', { anchor: 'middle', size: 9.5 }) + trenchShape(170, G, 190, 64, 50, 'this') +
        stones([[156, 120], [172, 112], [186, 124], [160, 140], [182, 144], [170, 158], [152, 160], [188, 164]], 'this') + circle(170, 176, r, 'this', 'fill="' + C.white + '" stroke-dasharray="3 2"') +
        t(170, 208, (dep ? dep.label + ' ' : '') + 'pipe with holes', 'this', { anchor: 'middle', bold: true, size: 10 }) + lead(240, 122, 196, 134, 'this') +
        note(244, 112, words(['THIS PRICE', 'a slotted pipe in a gravel-filled trench', 'that drains water from under the road' + (ty ? ' (Type ' + ty + ')' : ''), 'trench, filter stone and fabric included']), 'this');
      return frame(unit, 'Pipe underdrain: a perforated pipe in a gravel trench that carries groundwater away from the pavement.', 'Section across the underdrain', s, measure(unit, ['Length of underdrain', 'pipe.']));
    },
    mailbox: function (unit, sz) {
      const d = sz.text, n = /INSTALL-M/.test(d) ? 3 : /INSTALL-D/.test(d) ? 2 : 1, reloc = /RELOC/.test(d);
      let boxes = ''; for (let i = 0; i < n; i++) boxes += path('M' + (120 + i * 46) + ' 132 v-14 q0 -12 18 -12 h18 v26 Z', 'this');
      const post = /TWG|TWW/.test(d) ? 'thin-wall steel post' : /WC/.test(d) ? 'winged channel post' : /RR/.test(d) ? 'recycled rubber post' : 'post';
      const s = soil(190) + boxes + rect(112, 132, n * 46 + 4, 6, 'this') + line('M' + (114 + (n * 46) / 2) + ' 138 V190', C.thisLine, 5) + rect(12, 184, 80, 6, 'ref') + t(52, 178, 'road edge', 'ref', { anchor: 'middle', size: 9.5 }) +
        note(232, 60, words(['THIS PRICE', reloc ? 'moving the existing mailbox' : (n === 1 ? 'single' : n === 2 ? 'double' : 'multiple') + ' mailbox on a crash-safe', reloc ? 'to its new spot' : post + (paren(sz, /TY\s*(\d)/) ? ', Type ' + paren(sz, /TY\s*(\d)/) : '')]), 'this');
      return frame(unit, 'Mailbox assembly: a mailbox on a post that breaks away safely if a car hits it.', n === 1 ? 'One mailbox' : n === 2 ? 'Double mailbox' : 'Multiple mailboxes', s, measure(unit, ['Each assembly.']));
    },
    'row-marker': function (unit) {
      const s = soil(190) + rect(140, 150, 22, 60, 'this') + t(151, 144, 'ROW', 'this', { anchor: 'middle', bold: true, size: 9.5 }) + line('M30 190 H130', C.refLine, 1.2, '6 4') + t(80, 182, 'right of way line', 'ref', { anchor: 'middle', size: 9.5 }) +
        note(200, 70, ['THIS PRICE', 'a concrete marker set at the edge', 'of the State right of way'], 'this');
      return frame(unit, 'Right of way marker: a small concrete post that marks the edge of State property.', 'Right of way marker', s, measure(unit, ['Each marker.']));
    },
    'pay-adjust': function (unit) {
      const s = soil(180) + rect(30, 160, 322, 20, 'ref') + line('M30 150 q40 -5 80 0 t80 0 t80 0 t82 0', C.thisLine, 2) + t(191, 140, 'measured smoothness of the new surface', 'this', { anchor: 'middle', size: 9.5 }) +
        note(150, 60, ['THIS LINE', 'a bonus or deduction in dollars,', 'based on how smooth the new pavement rides'], 'this'); used.this = true;
      return frame(unit, 'Ride quality pay adjustment: money added or taken off depending on how smooth the finished pavement is.', 'Ride quality adjustment', s, measure(unit, ['Dollars, set by the', 'smoothness test.']));
    }
  });

  /* ---------- signs and pavement markings (items 636 to 678) ---------- */
  const MARK = { W: '#fffffe', Y: '#f2c230', K: '#22282f', B: '#2f6fd0', R: '#c0392b' };
  function markColor(sz) {
    const d = sz.text;
    if (/\(Y\)|\bTY Y\b|YEL/.test(d)) return { key: 'Y', name: 'yellow' };
    if (/\(BLK\)|\(BLACK\)|SHADOW/.test(d)) return { key: 'K', name: 'black' };
    if (/BL&WH|BLUE/.test(d)) return { key: 'B', name: 'blue and white' };
    if (/\(R\)|R&W/.test(d)) return { key: 'R', name: 'red' };
    return { key: 'W', name: 'white' };
  }
  function markSymbol(sz) {
    const d = sz.text;
    const list = [[/RR XING/, 'railroad crossing symbol', 'rr'], [/YLD TRI/, 'yield triangles', 'yield'], [/U-?TU?RN|\bU-?L\b|UTRN|U\/LT/, 'U-turn arrow', 'arrow'], [/DBL ARR?O?W?|DBL ARW/, 'double arrow', 'arrow2'], [/TPL ARR/, 'triple arrow', 'arrow2'], [/LN R(E)?D(U)?CT/, 'lane reduction arrow', 'arrow'], [/LNDP/, 'lane drop marking', 'arrow'], [/BIKE/, 'bike lane symbol', 'bike'], [/ARR?O?WS?\)|ARW\)|ARRO?W/, 'arrow', 'arrow'], [/WORDS?\)|LEGEND/, 'word', 'word'], [/NUMBER/, 'number', 'num'], [/SHI?E?I?LD/, 'route shield', 'shield'], [/ACC PRK/, 'accessible parking symbol', 'acc'], [/EVAC/, 'evacuation route symbol', 'sym'], [/SYMBO?L/, 'symbol', 'sym'], [/MED NOSE/, 'median nose', 'area'], [/EXIT GORE|ENTR GORE/, 'gore area', 'area'], [/ISLAND/, 'island', 'area'], [/FIRE LANE/, 'fire lane marking', 'word'], [/\(CURB\)/, 'painted curb', 'area']];
    for (let i = 0; i < list.length; i++) if (list[i][0].test(d)) return { name: list[i][1], kind: list[i][2] };
    return null;
  }
  function markDraw(kind, cx, cy, fill, k) {
    k = k || 1; const o = 'fill="' + fill + '" stroke="' + C.thisLine + '" stroke-width="1.5"';
    const arrowP = function (x) { return '<path d="M' + (x - 5 * k) + ' ' + (cy + 30 * k) + ' v' + (-34 * k) + ' h' + (-9 * k) + ' l' + (14 * k) + ' ' + (-24 * k) + ' l' + (14 * k) + ' ' + (24 * k) + ' h' + (-9 * k) + ' v' + (34 * k) + ' Z" ' + o + '/>'; };
    if (kind === 'arrow') return arrowP(cx);
    if (kind === 'arrow2') return arrowP(cx - 20 * k) + arrowP(cx + 20 * k);
    if (kind === 'yield') { let s = ''; for (let i = -2; i <= 2; i++) s += '<path d="M' + (cx + i * 22 * k - 8 * k) + ' ' + (cy - 12 * k) + ' h' + (16 * k) + ' l' + (-8 * k) + ' ' + (22 * k) + ' Z" ' + o + '/>'; return s; }
    if (kind === 'rr') return '<circle cx="' + cx + '" cy="' + cy + '" r="' + 26 * k + '" fill="none" stroke="' + fill + '" stroke-width="5"/><path d="M' + (cx - 18 * k) + ' ' + (cy - 18 * k) + ' L' + (cx + 18 * k) + ' ' + (cy + 18 * k) + ' M' + (cx + 18 * k) + ' ' + (cy - 18 * k) + ' L' + (cx - 18 * k) + ' ' + (cy + 18 * k) + '" stroke="' + fill + '" stroke-width="5"/>' + t(cx - 15 * k, cy + 4, 'R', null, { anchor: 'middle', bold: true, fill: fill, size: 12 }) + t(cx + 15 * k, cy + 4, 'R', null, { anchor: 'middle', bold: true, fill: fill, size: 12 });
    if (kind === 'word' || kind === 'num') return t(cx, cy + 10, kind === 'num' ? '45' : 'ONLY', null, { anchor: 'middle', bold: true, fill: fill, size: 30 });
    if (kind === 'bike') return '<circle cx="' + (cx - 14) + '" cy="' + (cy + 8) + '" r="10" fill="none" stroke="' + fill + '" stroke-width="3"/><circle cx="' + (cx + 14) + '" cy="' + (cy + 8) + '" r="10" fill="none" stroke="' + fill + '" stroke-width="3"/><path d="M' + (cx - 14) + ' ' + (cy + 8) + ' l10 -16 h12 l6 16 M' + (cx - 4) + ' ' + (cy - 8) + ' l8 16" fill="none" stroke="' + fill + '" stroke-width="3"/>';
    if (kind === 'shield') return '<path d="M' + (cx - 20) + ' ' + (cy - 22) + ' h40 v22 q0 18 -20 26 q-20 -8 -20 -26 Z" ' + o + '/>' + t(cx, cy + 6, '10', null, { anchor: 'middle', bold: true, fill: C.thisLine, size: 14 });
    if (kind === 'acc') return '<rect x="' + (cx - 22) + '" y="' + (cy - 22) + '" width="44" height="44" rx="4" fill="' + MARK.B + '" stroke="' + C.thisLine + '"/><circle cx="' + (cx - 2) + '" cy="' + (cy - 12) + '" r="4" fill="#fff"/><path d="M' + (cx - 2) + ' ' + (cy - 6) + ' v12 h10 l5 10 M' + (cx - 6) + ' ' + cy + ' a11 11 0 1 0 14 12" fill="none" stroke="#fff" stroke-width="3"/>';
    if (kind === 'area') { let s = '<path d="M' + (cx - 50) + ' ' + (cy - 22) + ' L' + (cx + 50) + ' ' + cy + ' L' + (cx - 50) + ' ' + (cy + 22) + ' Z" fill="none" stroke="' + fill + '" stroke-width="4"/>'; for (let i = 0; i < 4; i++) s += '<path d="M' + (cx - 40 + i * 20) + ' ' + (cy - 18 + i * 4.4) + ' l-6 ' + (30 - i * 7) + '" stroke="' + fill + '" stroke-width="4"/>'; return s; }
    return '<rect x="' + (cx - 20) + '" y="' + (cy - 20) + '" width="40" height="40" rx="6" ' + o + '/>';
  }
  /** Plan view of a lane with the marking, drawn in its real color. */
  function markingPlan(unit, sz, o) {
    const col = markColor(sz), fill = MARK[col.key], sym = markSymbol(sz), d = sz.text;
    const wm = d.match(/(\d+)\s*"/), wIn = wm ? Number(wm[1]) : (sym ? null : 4), w = wIn ? Math.max(4, Math.min(22, wIn * 0.95)) : 5;
    const pat = /\(BRK|BKN/.test(d) ? 'broken' : /\(DOT/.test(d) ? 'dotted' : 'solid';
    let s = '<rect x="12" y="98" width="358" height="124" fill="#6f7780"/>' + t(22, 214, 'top view of the pavement', null, { fill: MARK.W, size: 9.5 }); used.ref = true;
    const ol = 'fill="' + fill + '" stroke="' + C.thisLine + '" stroke-width="1.2"';
    if (o.rpm) { for (let x = 50; x < 350; x += 60) s += '<rect x="' + x + '" y="' + (160 - 5) + '" width="12" height="10" rx="2" ' + ol + '/>'; }
    else if (sym) s += markDraw(sym.kind, 191, 160, fill, 1);
    else if (pat === 'solid') s += '<rect x="24" y="' + (160 - w / 2) + '" width="334" height="' + w + '" ' + ol + '/>';
    else { const seg = pat === 'broken' ? 56 : 16, gap = pat === 'broken' ? 60 : 30; for (let x = 28; x + seg < 360; x += seg + gap) s += '<rect x="' + x + '" y="' + (160 - w / 2) + '" width="' + seg + '" height="' + w + '" ' + ol + '/>'; }
    if (/W\/MRKR/.test(d)) for (let x = 60; x < 350; x += 80) s += '<rect x="' + x + '" y="' + (160 + w / 2 + 6) + '" width="10" height="8" rx="2" ' + ol + '/>';
    if (o.gone) s += cross(110, 122, 162, 76);
    if (o.prep) s += line('M30 136 H352 M30 184 H352', MARK.W, 1.2, '3 4') + t(191, 128, 'surface cleaned where the marking will go', null, { anchor: 'middle', fill: MARK.W, size: 9.5 });
    if (wIn && !sym && !o.rpm) s += vdim(362, 160 - w / 2, 160 + w / 2, '', MARK.W) + t(354, 148 - w / 2, wIn + ' in wide', null, { anchor: 'end', fill: MARK.W, bold: true, size: 10 });
    used.this = true;
    const what = o.what(col, sym ? sym.name : (wIn ? wIn + ' in ' : '') + pat + ' line', sym);
    s += note(16, 46, words(['THIS PRICE'].concat(what)), 'this');
    const u = String(unit).toUpperCase();
    return frame(unit, o.title, o.heading, s, measure(unit, u === 'LF' ? (pat === 'broken' && !sym ? ['Length of line. Gaps in', 'a broken line are', 'usually not counted.'] : ['Length of line.']) : u === 'EA' ? ['Each ' + (sym ? sym.name.replace(/s$/, '') : 'one') + '.'] : u === 'SF' ? ['Area of marking.'] : unitLines(unit)));
  }
  function signFace(x, y, w, h, mode, label) { return rect(x, y, w, h, mode, 'rx="5"') + (label ? t(x + w / 2, y + h / 2 + 4, label, mode, { anchor: 'middle', bold: true, size: 10 }) : ''); }

  Object.assign(DRAW, {
    marking: function (unit, sz) {
      const d = sz.text, wz = /WK ZN/.test(d), prefab = /PREFAB|PRE PM/.test(d), sealer = /SEALER|SLER/.test(d), prof = /PROF/.test(d);
      const mat = sealer ? 'pavement sealer applied before the marking' : wz ? (/NON-REMOV/.test(d) ? 'work zone marking, paint that stays' : /TRAF BTN|TAB/.test(d) ? 'work zone buttons or tabs' : 'work zone marking, removable tape') : prefab ? 'prefabricated marking tape' + (paren(sz, /TY\s*([A-C])\b/) ? ', Type ' + paren(sz, /TY\s*([A-C])\b/) : '') : /MULTIPOLYMER/.test(d) ? 'multipolymer marking (long-life, sprayed)' : /EPOXY/.test(d) ? 'epoxy marking' : /MMA|METHYL/.test(d) ? 'methyl methacrylate marking' : /TY II\b/.test(d) ? 'paint marking (Type II)' : prof ? 'raised-profile thermoplastic' : 'thermoplastic marking (Type I)';
      const mil = paren(sz, /\((\d{2,3})\s*MIL\)/);
      return markingPlan(unit, sz, { title: (wz ? 'Work zone pavement marking' : 'Pavement marking') + ': the stripe or symbol in the description, in its color and width.', heading: wz ? 'Work zone pavement marking' : 'Pavement marking',
        what: function (col, shape) { return [col.name + ' ' + shape + ',', mat, mil ? Number(mil) + ' mil thick' : '', /CNTST|CONTRAST/.test(d) ? 'with a black contrast border' : '']; } });
    },
    'marking-elim': function (unit, sz) {
      return markingPlan(unit, sz, { gone: true, title: 'Eliminating existing pavement markings: the old stripe or symbol is ground or blasted off.', heading: 'Removing an old marking',
        what: function (col, shape) { return ['removing the old ' + shape.replace(/^solid line$/, 'line'), 'by grinding or blasting, and cleaning up']; } });
    },
    'marking-prep': function (unit, sz) {
      return markingPlan(unit, sz, { prep: true, title: 'Pavement surface preparation: cleaning the pavement so the new marking sticks.', heading: 'Cleaning the surface for a marking',
        what: function (col, shape) { return ['cleaning the pavement for a ' + shape + (/BLAS/.test(sz.text) ? ' by blast cleaning' : ''), 'the marking itself is a separate line']; } });
    },
    rpm: function (unit, sz) {
      const d = sz.text, btn = /BUTTON/.test(d), plow = /PLOW/.test(d), rec = /RECESS/.test(d), ty = paren(sz, /TY\s*([IVW]+(?:-[A-Z])*(?:-R)?)/);
      const s = soil(180) + rect(30, 160, 322, 20, 'ref') + t(300, 174, 'pavement', 'ref', { anchor: 'middle', size: 9.5 }) +
        (rec ? rect(150, 160, 60, 8, 'ref', 'fill="' + C.bg + '"') : '') + (plow ? path('M130 160 l14 -8 h72 l14 8 Z', 'this') : '') +
        (btn ? path('M160 ' + 160 + ' q20 -18 40 0 Z', 'this') : path('M158 ' + (rec ? 168 : 160) + ' l8 -12 h28 l8 12 Z', 'this')) + lead(180, 110, 180, rec ? 160 : 150, 'this') +
        note(120, 60, words(['THIS PRICE', btn ? 'a round traffic button glued to the road' : (plow ? 'snowplow-proof ' : rec ? 'recessed ' : '') + 'reflective pavement marker' + (ty ? ' (Type ' + ty + ')' : '') + ',', btn ? '' : 'glued to the road to mark the lane at night', /CALLOUT/.test(d) ? 'installed on a callout' : '']), 'this');
      return frame(unit, btn ? 'Traffic button: a small raised button that marks lane lines.' : 'Raised pavement marker: a small reflector glued to the road that shows the lane lines at night.', 'Side view, much enlarged', s, measure(unit, ['Each marker.']));
    },
    'sign-panel': function (unit, sz) {
      const ty = paren(sz, /\(TY\s*([A-Z])\)/), rep = /REPLACE/.test(sz.text);
      const s = soil(196) + line('M70 196 V120 M150 196 V120', C.refLine, 5) + signFace(30, 70, 160, 70, 'this', 'SIGN FACE') +
        note(214, 60, words(['THIS PRICE', (rep ? 'new sign face in place of the old one,' : 'the aluminum sign face') + (ty ? ' (Type ' + ty + ')' : ''), 'with its reflective sheeting and hardware']), 'this') + t(110, 214, 'posts are a separate item', 'ref', { anchor: 'middle', size: 9.5 });
      return frame(unit, 'Aluminum signs: the sign face itself, measured by its area.', 'Sign face', s, measure(unit, String(unit).toUpperCase() === 'SF' ? ['Area of the sign', 'face.'] : ['Each sign.']));
    },
    'small-sign': function (unit, sz) {
      const d = sz.text, act = /^RE?MOV|REMOVE/.test(d) ? 'remove' : /RELOC/.test(d) ? 'move' : /REPLACE/.test(d) ? 'replace' : 'install', mode = act === 'remove' ? 'gone' : 'this';
      const two = /\(2\)/.test(d), rail = /RAIL|BRIDGE MNT|BRDG/.test(d), only = /SIGN ONLY/.test(d), nosign = /EXCLUD SIGN/.test(d);
      const post = /10BWG/.test(d) ? 'thin-wall steel tube post' : /S80/.test(d) ? 'Schedule 80 steel pipe post' : /TWT/.test(d) ? 'thin-wall tubing post' : 'post';
      const base = /\)SA|\)SB/.test(d) ? 'slip base that breaks away when hit' : /\)WP|\)WS|WAP/.test(d) ? 'wedge anchor' : /\)UA|\)UB/.test(d) ? 'universal anchor' : '';
      const xs = two ? [84, 144] : [114];
      const s = soil(196) + (rail ? rect(24, 176, 180, 20, 'ref') + t(114, 190, 'bridge rail', 'ref', { anchor: 'middle', size: 9.5 }) : '') +
        xs.map(function (x) { return rect(x - 3, 110, 6, rail ? 66 : 96, only ? 'ref' : mode) + (rail || only ? '' : rect(x - 9, 190, 18, 12, mode)); }).join('') +
        signFace(two ? 60 : 74, 66, two ? 108 : 80, 56, nosign ? 'ref' : mode, 'SIGN') + (act === 'remove' ? cross(64, 66, 100, 130) : '') + (act === 'move' ? arrow(160, 150, 200, 150) : '') +
        note(214, 56, words(['THIS PRICE', only ? 'the sign only, mounted on existing posts' : 'small roadside sign: ' + (two ? 'two ' + post + 's' : 'one ' + post) + ',', only ? '' : rail ? 'mounted on a bridge rail' : base, nosign ? 'sign face not included' : only ? '' : 'foundation, post and mounting the sign', ACTION_WORDS[act === 'move' ? 'move' : act]]), 'this');
      return frame(unit, 'Small roadside sign assembly: the post, its breakaway base and the mounting for one sign location.', 'Small roadside sign', s, measure(unit, ['Each sign assembly.']));
    },
    'large-sign': function (unit, sz) {
      const d = sz.text, act = /REMOVE AND RESET|RELOCATE/.test(d) ? 'move' : /REMOVE/.test(d) ? 'remove' : /REPLACE/.test(d) ? 'replace' : 'install', mode = act === 'remove' ? 'gone' : 'this', found = /FOUNDATION ONLY/.test(d);
      const s = soil(196) + rect(60, 110, 10, 86, found ? 'ref' : mode) + rect(160, 110, 10, 86, found ? 'ref' : mode) + signFace(26, 60, 180, 64, found ? 'ref' : (/SIGN ONLY/.test(d) ? mode : 'ref'), 'LARGE GUIDE SIGN') + rect(52, 196, 26, 22, found ? mode : 'ref') + rect(152, 196, 26, 22, found ? mode : 'ref') +
        (act === 'remove' ? cross(found ? 46 : 26, found ? 192 : 60, found ? 140 : 180, found ? 30 : 140) : '') +
        note(218, 60, words(['THIS PRICE', found ? 'removing the concrete foundations only' + (depthOf(sz) ? ' (' + depthOf(sz).label + ' across)' : '') : /STRUCT STEEL/.test(d) ? 'the steel posts, paid by their weight' : 'large sign assembly on steel posts,', found ? '' : ACTION_WORDS[act]]), 'this');
      return frame(unit, 'Large roadside sign supports: the heavy steel posts and foundations that hold a big guide sign.', 'Large roadside sign', s, measure(unit, String(unit).toUpperCase() === 'LB' ? ['Weight of structural', 'steel in the posts.'] : ['Each assembly.']));
    },
    'overhead-sign': function (unit, sz) {
      const d = sz.text, m = d.match(/(\d+)\s*FT\s*(CANT|BRDG|BAL TEE)/), rem = /REMOVE/.test(d), mode = rem ? 'gone' : 'this';
      const kind = m ? m[2] : /CANT/.test(d) ? 'CANT' : /BRDG|BRIDGE/.test(d) ? 'BRDG' : 'BRDG', span = m ? Number(m[1]) : null, only = /SPAN ONLY/.test(d), signOnly = /SIGN ONLY/.test(d);
      const x2 = kind === 'CANT' ? 230 : 320, pm = only || signOnly ? 'ref' : mode;
      let s = soil(200) + rect(12, 192, 358, 8, 'ref') + rect(60, 70, 10, 130, pm) + (kind === 'BRDG' ? rect(310, 70, 10, 130, pm) : '') + (kind === 'BAL TEE' ? rect(20, 74, 40, 8, signOnly ? 'ref' : mode) : '') +
        rect(60, 74, x2 - 60, 8, signOnly ? 'ref' : mode) + rect(60, 96, x2 - 60, 8, signOnly ? 'ref' : mode) + signFace(kind === 'CANT' ? 120 : 140, 66, 100, 46, signOnly ? mode : 'ref', 'SIGN') +
        truck(kind === 'CANT' ? 110 : 236, 190) + (span ? hdim(60, x2, 60, span + ' ft ' + (kind === 'CANT' ? 'arm' : 'span')) : '') + (rem ? cross(60, 62, x2 - 60, 60) : '');
      s += note(kind === 'CANT' ? 244 : 84, kind === 'CANT' ? 100 : 130, words(['THIS PRICE', signOnly ? 'taking down the sign only' : (kind === 'CANT' ? 'cantilever' : kind === 'BAL TEE' ? 'balanced tee' : 'sign bridge') + ' over the road,', only ? 'the horizontal span only' : signOnly ? '' : 'columns, truss and foundations', /CIRC TUBE/.test(d) ? 'round tube design' : '', rem ? 'removed' : 'furnished and erected']), 'this');
      return frame(unit, 'Overhead sign support: the steel structure that holds signs above the traffic lanes.', 'Overhead sign support', s, measure(unit, ['Each structure.']));
    },
    'sign-walkway': function (unit, sz) {
      const rem = /REMOVE/.test(sz.text), mode = rem ? 'gone' : 'this', w = depthOf(sz), rail = /WITH HNDRL/.test(sz.text);
      const s = rect(60, 80, 260, 60, 'ref') + t(190, 114, 'overhead sign', 'ref', { anchor: 'middle', size: 9.5 }) + rect(60, 150, 260, 8, mode) + (rail ? line('M60 150 V126 M320 150 V126 M60 126 H320 M125 150 V126 M190 150 V126 M255 150 V126', C.thisLine, 2) : '') + (rem ? cross(60, 120, 260, 44) : '') +
        note(16, 190, words(['THIS PRICE', 'a walkway on the sign structure for maintenance crews' + (w ? ', ' + w.label + ' wide' : '') + ',', rail ? 'with a handrail' : /NO HNDRL/.test(sz.text) ? 'without a handrail' : '', rem ? 'removed' : '']), 'this');
      return frame(unit, 'Sign walkway: a metal walkway on an overhead sign so crews can service it.', 'Front view of the sign', s, measure(unit, unitLines(unit, 'of walkway')));
    },
    delineator: function (unit, sz) {
      const d = sz.text, om = /\bOM\b/.test(d), yel = /D-SY|D-DY|YFLX|\)Y\b/.test(d), dbl = /D-D[WY]/.test(d), flex = /FLX/.test(d), ctb = /CTB/.test(d), rem = /REMOVE/.test(d), surf = /SRF/.test(d), gf = /GF/.test(d), rep = /REPLC/.test(d);
      const col = yel ? MARK.Y : MARK.W, omTy = paren(sz, /\((OM-[0-9A-Z]+)\)/);
      let s = soil(196), base = 196;
      if (ctb) { s += barrierShape(170, 196, 'ss', 'ref', 1); base = 138; } else if (gf) { s += rect(120, 150, 100, 12, 'ref') + rect(166, 150, 8, 46, 'ref'); base = 150; } else if (surf) { s += rect(60, 186, 220, 10, 'ref'); base = 186; }
      const top = ctb ? 104 : 96;
      s += (ctb ? '' : rect(167, top, 6, base - top, 'this')) + (om ? '<rect x="152" y="' + (top - 34) + '" width="36" height="' + (/OM-3/.test(d) ? 60 : 36) + '" fill="' + MARK.Y + '" stroke="' + C.thisLine + '" stroke-width="2"/>' + (/OM-3/.test(d) ? line('M152 ' + (top - 20) + ' l36 -14 M152 ' + (top - 4) + ' l36 -14 M152 ' + (top + 12) + ' l36 -14', '#22282f', 4) : '') : '<rect x="160" y="' + (ctb ? 118 : top + 4) + '" width="20" height="' + (dbl ? 26 : 14) + '" rx="2" fill="' + col + '" stroke="' + C.thisLine + '" stroke-width="2"/>');
      used.this = true;
      s += note(214, 56, words(['THIS PRICE', (rem ? 'removing ' : rep ? 'replacing ' : '') + 'one ' + (rem ? 'delineator or object marker' : om ? 'object marker' + (omTy ? ' (' + omTy + ')' : '') : (dbl ? 'double ' : '') + (yel ? 'yellow' : 'white') + ' delineator') + ',', flex ? 'on a flexible post that bends if hit' : /TWT/.test(d) ? 'on a thin-wall steel post' : '', rem ? 'taken out and hauled off' : ctb ? 'mounted on a concrete barrier' : gf ? 'mounted on guard fence' : surf ? 'fastened to the pavement surface' : 'driven into the ground', /\(BI\)/.test(d) ? 'reflective on both sides' : '']), 'this');
      return frame(unit, om ? 'Object marker: a reflective panel that warns drivers of something close to the road.' : 'Delineator: a small reflector on a post that outlines the edge of the road at night.', om ? 'Object marker' : 'Delineator', s, measure(unit, ['Each assembly.']));
    },
    'survey-van': function (unit) {
      const s = soil(190) + rect(12, 180, 358, 10, 'ref') + rect(110, 140, 110, 32, 'this', 'rx="6"') + '<circle cx="134" cy="178" r="8" fill="' + C.thisLine + '"/><circle cx="198" cy="178" r="8" fill="' + C.thisLine + '"/>' + sprayFan(104, 166, 30, 14) + line('M40 184 H100', MARK.W, 3) + arrow(232, 156, 270, 156, C.refLine) +
        note(120, 60, ['THIS PRICE', 'a van that drives the road and measures', 'how brightly the stripes reflect at night'], 'this');
      return frame(unit, 'Mobile retroreflectivity data collection: measuring how well pavement markings reflect headlights.', 'Measuring the markings', s, measure(unit, ['Miles of marking', 'measured.']));
    }
  });

  /* ---------- bridges and structures (items 400 to 499) ---------- */
  function noteW(x, y, lines, max, mode) {
    const l = [lines[0]].concat(wrap(lines.slice(1), max));
    l[l.length - 1] = l[l.length - 1].replace(/,$/, '');
    return l.map(function (s, i) { return t(x, y + i * 12.5, s, mode || 'this', { bold: i === 0 }); }).join('');
  }
  function concWords(sz) {
    const d = sz.text, c = d.match(/\bCL(?:ASS)?\s+([A-Z]{1,2})\s+CONC/);
    return words([c ? 'Class ' + c[1] + ' concrete' : 'concrete', /HPC/.test(d) ? 'high-performance mix' : '', /MASS/.test(d) ? 'placed as mass concrete (heat controlled)' : '', /SRC/.test(d) ? 'sulfate-resistant mix' : '']).join(', ');
  }
  const BRIDGE_AT = {
    abut: [56, 156, 18, 192, 40, 182, 'abutment'], column: [196, 181, 214, 186, 211, 183, 'column'], cap: [209, 152, 224, 174, 222, 165, 'cap'], bent: [196, 181, 214, 186, 211, 183, 'bent'],
    footing: [208, 205, 224, 220, 221, 215, 'footing'], shaft: [200, 222, 214, 226, 211, 223, 'foundation'], beam: [110, 143, 84, 178, 100, 168, 'beams'], deck: [262, 131, 240, 178, 258, 168, 'deck'],
    rail: [262, 124, 240, 178, 258, 168, 'rail'], bearing: [198, 146, 224, 174, 222, 165, 'bearings'], joint: [191, 129, 224, 174, 222, 165, 'joints'], approach: [30, 131, 18, 192, 30, 182, 'approach slab']
  };
  function bridgeElev(hl, mode, label) {
    const m = function (p) { return hl === p || hl === 'all' || (hl === 'bent' && /column|cap|footing/.test(p)) ? mode : 'ref'; };
    let s = soilPoly('M12 135 H46 V165 H62 L108 200 H274 L320 165 H336 V135 H370 V230 H12 Z');
    s += rect(182, 208, 6, 20, m('shaft')) + rect(194, 208, 6, 20, m('shaft')) + rect(174, 200, 34, 8, m('footing')) + rect(186, 156, 10, 44, m('column')) + rect(173, 146, 36, 10, m('cap'));
    s += path('M46 135 H54 V146 H66 V165 H46 Z', m('abut')) + path('M336 135 H328 V146 H316 V165 H336 Z', m('abut'));
    s += rect(54, 135, 137, 11, m('beam')) + rect(191, 135, 137, 11, m('beam'));
    s += rect(14, 128, 32, 7, m('approach')) + rect(336, 128, 32, 7, m('approach')) + rect(46, 128, 290, 7, m('deck')) + rect(46, 121, 290, 7, m('rail'));
    if (hl === 'bearing') [58, 179, 195, 316].forEach(function (x) { s += '<rect x="' + x + '" y="143.5" width="8" height="5" fill="' + C.thisLine + '"/>'; });
    if (hl === 'joint') s += line('M46 125 V138 M191 125 V138 M336 125 V138', C.thisLine, 3.5);
    const a = BRIDGE_AT[hl];
    if (a) { used.this = true; s += lead(a[4], a[5], a[0], a[1], 'this') + t(a[2], a[3], label || a[6], 'this', { bold: true }); }
    return s;
  }
  function beamInset(kind) {
    const x = 318, y = 50;
    let s = '';
    if (kind === 'i') s = path('M' + x + ' ' + y + ' h34 v6 h-12 v30 h14 v8 h-38 v-8 h14 v-30 h-12 Z', 'this');
    else if (kind === 'u') s = path('M' + (x - 4) + ' ' + y + ' h10 l6 34 h10 l6 -34 h10 l-8 44 h-26 Z', 'this');
    else if (kind === 'box') s = rect(x - 4, y + 6, 42, 34, 'this') + '<rect x="' + (x + 4) + '" y="' + (y + 14) + '" width="26" height="18" fill="' + C.bg + '" stroke="' + C.thisLine + '" stroke-width="1.5"/>';
    else if (kind === 'slab') s = rect(x - 8, y + 20, 50, 14, 'this');
    else if (kind === 'steel') s = path('M' + x + ' ' + y + ' h34 v4 h-15 v36 h15 v4 h-34 v-4 h15 v-36 h-15 Z', 'this');
    return s ? s + t(x + 17, y + 58, 'end view', 'ref', { anchor: 'middle', size: 9 }) : '';
  }
  function bridgeInfo(sz) {
    const d = sz.text, dep = depthOf(sz), rem = /^REMOV/.test(d);
    let m;
    if (rem) {
      const len = d.match(/BRIDGE\s*(\d+)\s*-\s*(\d+)\s*FT/);
      const part = /ABUT/.test(d) ? 'abut' : /BENT/.test(d) ? 'bent' : /APPROACH/.test(d) ? 'approach' : /SLAB/.test(d) ? 'deck' : /BEAM/.test(d) ? 'beam' : /DRILL SHAFT|PILING/.test(d) ? 'shaft' : /\(RAIL\)/.test(d) ? 'rail' : 'all';
      const nm = { abut: 'an abutment', bent: 'a bent (columns and cap)', approach: 'an approach slab', deck: 'the bridge slab', beam: 'a damaged beam', shaft: /PILING/.test(d) ? 'piling' : 'a drilled shaft', rail: 'bridge rail', all: 'the whole bridge' }[part];
      return { part: part, mode: 'gone', head: 'Removing ' + (part === 'all' ? 'a bridge' : 'part of a bridge'), lines: ['removing ' + nm + (len ? ', bridge ' + (len[1] === '0' ? 'up to ' + len[2] : len[1] + ' to ' + len[2]) + ' ft long' : /1000 FT OR GREATER/.test(d) ? ', bridge 1,000 ft or longer' : '') + ',', 'taken down and hauled off'] };
    }
    if (/CONC \(|CONC\(|CONCRETE \(/.test(d) && /^CL/.test(d)) {
      const part = /ABUT/.test(d) ? 'abut' : /ENCASEMENT/.test(d) ? (/PILE/.test(d) ? 'shaft' : 'column') : /COLUMN/.test(d) ? 'column' : /CRASH/.test(d) ? 'column' : /CAP/.test(d) ? 'cap' : /BENT/.test(d) ? 'bent' : /FOOTING/.test(d) ? 'footing' : /APPR/.test(d) ? 'approach' : /BEAM/.test(d) ? 'beam' : /PEDESTAL/.test(d) ? 'bearing' : 'all';
      const nm = /ABUT/.test(d) ? 'an abutment, the support at each end of the bridge' : /PILE ENCASEMENT/.test(d) ? 'a concrete jacket around piling' : /COLUMN ENCASEMENT/.test(d) ? 'a concrete jacket around a column' : /COLUMN/.test(d) ? 'the columns' : /CRASH/.test(d) ? 'a crash wall between the columns' :
        /CAP/.test(d) ? (/STRDL/.test(d) ? 'a straddle cap that spans over a road below' : /INVT/.test(d) ? 'an inverted-tee cap' : 'the cap, the cross beam on top of the columns') + (/PT CAP/.test(d) ? ', post-tensioned' : '') : /BENT/.test(d) ? 'a bent (columns and cap)' : /FOOTING/.test(d) ? 'a footing' : /APPR/.test(d) ? 'the approach slab' : /BEAM/.test(d) ? 'a cast-in-place beam' : /PEDESTAL/.test(d) ? 'a bearing pedestal' : 'this part';
      return { part: part, head: 'Concrete for a bridge support', lines: [concWords(sz) + ' for ' + nm + ',', /EXTEND/.test(d) ? 'widening or extending the existing one' : '', 'concrete, forms and finishing in place'] };
    }
    if (/^PRESTR CONC|PRECAST.*BEAM|PAN GIRDER/.test(d) && !/PIL/.test(d)) {
      m = d.match(/\((\d)?(SB|XB|B|U|TX|DB|DSB)\s*-?\s*(\d+)\)/);
      const fam = /U\s*-?\s*BEAM/.test(d) ? 'u' : /BOX|X-BEAM|X - BEAM/.test(d) ? 'box' : /SLAB BEAM/.test(d) ? 'slab' : 'i';
      const nm = { u: 'U-beam', box: /X\s*-\s*BEAM/.test(d) ? 'X-beam (box shape)' : 'box beam', slab: 'slab beam', i: 'I-girder' }[fam];
      return { part: 'beam', inset: fam, head: 'Bridge beams', lines: ['prestressed concrete ' + nm + (m ? ', ' + (m[1] ? m[1] + ' ft wide, ' : '') + m[3] + ' in deep' : '') + ',', 'made in a plant, hauled and set in place'] };
    }
    if (/REINF CONC SLAB|SLAB SPAN|BRIDGE SIDEWALK|BRIDGE MEDIAN|PAN GIRDER|SHEAR KEY|BRIDGE CURB|TRENCH PANEL/.test(d)) return { part: 'deck', head: 'Bridge deck', lines: [(/SHEAR KEY/.test(d) ? 'shear key: concrete cast between beams to lock them together' : /CURB/.test(d) ? 'curb on the bridge' : /TRENCH PANEL/.test(d) ? 'precast trench panel' : /SIDEWALK/.test(d) ? 'sidewalk on the bridge' : /MEDIAN/.test(d) ? 'raised median on the bridge' : /SLAB SPAN/.test(d) ? 'slab span (thick slab, no beams)' : /PAN GIRDER/.test(d) ? 'pan girder span' : 'the reinforced concrete deck slab') + (/HPC/.test(d) ? ', high-performance mix' : '') + ',', /BOX BEAM/.test(d) ? 'on box beams' : /SLAB BEAM/.test(d) ? 'on slab beams' : /LIGHTWEIGHT/.test(d) ? 'lightweight concrete' : /PRECAST/.test(d) ? 'precast pieces' : '', /EXTEND/.test(d) ? 'widening or extending the existing one' : '', 'concrete, steel and finishing'] };
    if (/APPROACH SLAB/.test(d)) return { part: 'approach', head: 'Approach slab', lines: ['the concrete slab that eases the ride on to the bridge' + (/HPC/.test(d) ? ', high-performance mix' : '') + ',', /EXTEND/.test(d) ? 'widening or extending the existing one' : '', 'concrete and steel in place'] };
    if (/^PT FOR/.test(d)) return { part: 'cap', head: 'Post-tensioning', lines: ['steel tendons pulled tight inside the cap and grouted'] };
    if (/BEARING/.test(d)) { m = d.match(/\(([A-Z]+\s*-?\s*\d+)\)/); return { part: 'bearing', head: 'Bridge bearings', lines: [(/REPLAC/.test(d) ? 'replacing ' : '') + (/HLMR/.test(d) ? 'high-load bearing (pot or disc type)' : /SLIDING/.test(d) ? 'sliding rubber bearing' : 'rubber (elastomeric) bearing pad') + (m ? ', ' + m[1].replace(/\s/g, '') : /PLAIN/.test(d) ? ', plain' : '') + ',', 'the pad each beam end sits on'] }; }
    if (/SHOES/.test(d)) return { part: 'bearing', head: 'Bridge bearings', lines: ['adjusting the steel shoes the beams sit on'] };
    if (/ANCHOR BOLTS/.test(d)) return { part: 'bearing', head: 'Anchor bolts', lines: ['anchor bolts set in the concrete', 'to hold steel parts down'] };
    if (/JOINT|JNT|\bJTS\b/.test(d)) {
      const w = /(\d) IN\)/.exec(d);
      return { part: 'joint', head: 'Bridge joints', lines: [(/CLEAN/.test(d) ? 'cleaning out and resealing existing joints' : /RESIZING/.test(d) ? 'recutting and sealing joints' : /REPAIR/.test(d) ? 'repairing a joint' : /REPLACEMENT/.test(d) ? 'replacing a joint' : /ARMOR/.test(d) ? 'armor joint (steel edges)' + (/SEAL/.test(d) ? ', sealed' : '') : /SEJ|SEALED EXP/.test(d) ? 'sealed expansion joint' + (w ? ', ' + w[1] + ' in movement' : '') : /HEADER/.test(d) ? 'header-type expansion joint' : /SEALANT/.test(d) ? 'joint sealant' : 'deck joint') + (/CL\s*(\d)/.test(d) ? ', Class ' + /CL\s*(\d)/.exec(d)[1] + ' sealant' : '') + ',', 'the gaps that let the deck expand and shrink'] };
    }
    if (/OVERLAY|OVRLY/.test(d)) return { part: 'deck', head: 'Bridge deck overlay', lines: [(/LATEX/.test(d) ? 'latex-modified concrete' : /POLYESTER/.test(d) ? 'polyester polymer concrete' : /MULTI-LAYER/.test(d) ? 'multi-layer polymer' : /STL FBR/.test(d) ? 'steel-fiber concrete' : 'concrete') + ' overlay' + (dep ? ', ' + dep.label + ' thick' : '') + ',', 'a new wearing layer on top of the deck'] };
    if (/MILLING|HYDRO|GRINDING|SHOT BLAST/.test(d)) return { part: 'deck', head: 'Bridge deck surfacing', lines: [(/HYDRO/.test(d) ? 'hydro-demolition (high-pressure water)' : /DIAMOND/.test(d) ? 'diamond grinding' : /SHOT/.test(d) ? 'shot blasting' : /MICRO/.test(d) ? 'micromilling' : 'milling') + ' the top of the deck' + (dep ? ', ' + dep.label + ' deep' : '') + ',', 'removing the worn surface'] };
    if (/WATERPROOFING \(/.test(d)) return { part: 'deck', head: 'Waterproofing', lines: ['waterproofing membrane' + (paren(sz, /\(TY\s*([A-Z0-9 -]+)\)/) ? ', Type ' + paren(sz, /\(TY\s*([A-Z0-9 -]+)\)/) : '') + ',', 'laid on the concrete before it is covered'] };
    if (/RAIL/.test(d) && !/STR STEEL/.test(d) && !/PAINT/.test(d)) {
      const ty = paren(sz, /\(TY\s*([A-Z0-9-]+)/), fam = /^C/.test(ty) ? 'combination rail (traffic and pedestrian)' : /^PR/.test(ty) ? 'pedestrian rail' : /SSTR/.test(ty) ? 'single-slope traffic rail' : 'traffic rail';
      return { part: 'rail', head: /RETROFIT/.test(d) ? 'Retrofit bridge rail' : /REPAIR/.test(d) ? 'Rail repair' : 'Bridge rail', lines: [(/RETROFIT/.test(d) ? 'new rail added to an existing bridge, ' : /REPAIR/.test(d) ? 'repairing damaged rail, ' : '') + (ty ? 'Type ' + ty + ', ' : '') + (/SAFETY MAINT/.test(d) ? 'safety rail on top of a retaining wall' : fam) + ',', /DRAIN SLOTS/.test(d) ? 'with drain slots' : '', 'the barrier along the edge of the deck'] };
    }
    if (/^REP STL|STL STRUCTURE REPAIR|ANCHOR BOLT REPL/.test(d)) return { part: /ANCHOR|BRNG/.test(d) ? 'bearing' : 'beam', head: 'Steel repair', lines: ['repairing steel on a bridge' + (paren(sz, /\(([^)]+)\)/) ? ': ' + paren(sz, /\(([^)]+)\)/).toLowerCase() : '') + ',', 'cutting out, straightening, welding or bolting as needed'] };
    if (/CONCRETE POST|CONC POST/.test(d)) return { part: 'rail', head: 'Rail repair', lines: [(/REPLACEMENT/.test(d) ? 'replacing' : 'repairing') + ' a concrete rail post'] };
    if (/STR STEEL|STL BRIDGE MEMBER|NON-BRIDGE/.test(d)) return { part: /RAILS\/POSTS/.test(d) ? 'rail' : 'beam', inset: /RAILS\/POSTS|MISC|PEDESTAL|SHEAR/.test(d) ? '' : 'steel', head: 'Structural steel', lines: ['structural steel' + (paren(sz, /\(([^)]+)\)/) ? ' for: ' + paren(sz, /\(([^)]+)\)/).toLowerCase() : '') + ',', 'made in a shop, delivered and erected'] };
    if (/PAINT EXIST|PNT EXT/.test(d)) return { part: /RAIL/.test(d) ? 'rail' : /PIL/.test(d) ? 'shaft' : 'beam', head: 'Cleaning and painting steel', lines: [(/SPOT/.test(d) ? 'spot ' : '') + 'cleaning and repainting existing ' + (/RAIL/.test(d) ? 'rail' : /PIL/.test(d) ? 'piling' : 'steel') + ',', /SYSTEM\s*([IV]+(?:-[AB])?)/.test(d) ? 'paint System ' + /SYSTEM\s*([IV]+(?:-[AB])?)/.exec(d)[1] : /SPL PROT/.test(d) ? 'special protection system' : '', 'blast clean, contain the old paint, repaint'] };
    if (/LEAD-CONTAINING/.test(d)) return { part: 'beam', head: 'Lead paint removal', lines: ['removing old lead-based paint from the steel,', 'with containment and safe disposal'] };
    if (/PAINTING/.test(d)) return { part: 'beam', head: 'Painting steel', lines: ['cleaning and painting the steel in the zones shown on the plans' + (/REF STR #?\s*(\d+)/.test(d) ? ', structure ' + /REF STR #?\s*(\d+)/.exec(d)[1] + ' on the plans' : '')] };
    if (/FINISH|PENETRATING/.test(d)) return { part: 'all', head: 'Concrete surface finish', lines: [d.split('(')[0].trim().toLowerCase() + ',', 'applied to the concrete surfaces shown on the plans'] };
    if (/CONC STR REP|PNEUMATICALLY|CRACK|CFRP|CARBON FIBER|BEAM REP/.test(d)) {
      const part = /DECK/.test(d) ? 'deck' : /BACKWALL|WINGWALL/.test(d) ? 'abut' : /PEDESTAL/.test(d) ? 'bearing' : /BEAM|PAN GIRDER/.test(d) ? 'beam' : 'all';
      return { part: part, head: 'Concrete repair', lines: [(/PNEUMATICALLY/.test(d) ? 'sprayed concrete (shotcrete)' : /CRACK|CRCK/.test(d) ? 'sealing or injecting cracks' : /CARBON FIBER|CFRP/.test(d) ? 'carbon fiber wrap' : 'repairing damaged concrete') + (/FULL D/.test(d) ? ', full depth of the deck' : /PART DEPTH|PRT DPT/.test(d) ? ', part of the deck depth' : /VERT/.test(d) ? ', on vertical and overhead faces' : /EPOXY/.test(d) ? ', with epoxy' : '') + (/RAPID/.test(d) ? ', fast-setting' : '') + ',', /REMOV AND REPL|REMOVE AND REPL/.test(d) ? 'old part broken out and recast' : 'break out the bad concrete, patch and finish'] };
    }
    if (/RAISING|SUPPORT EXIST/.test(d)) return { part: 'beam', up: true, head: 'Raising a structure', lines: [/SUPPORT/.test(d) ? 'holding up the existing bridge while work is done' : 'jacking the existing bridge up to a new height'] };
    if (/TIMBER/.test(d)) return { part: 'all', head: 'Timber', lines: ['treated timber for a structure,', 'measured in thousand board feet'] };
    return { part: 'all', head: 'Bridge work', lines: ['the bridge work named in the description'] };
  }
  const REMOVE_NAMES = [[/BUILDING/, 'building'], [/BUS STOP/, 'bus stop shelter'], [/CATTLE GUARD/, 'cattle guard'], [/DOLPHIN/, 'dolphin and fender system'], [/IRRIGAT.*GATE|WELL & GATE/, 'irrigation well and gate'], [/MASON/, 'masonry'], [/PICNIC/, 'picnic area'], [/PUMP STA.*WALLS/, 'pump station walls and roof'], [/PUMP STA/, 'pump station equipment'], [/RAIL FOUNDATION/, 'rail foundation'], [/RAILROAD CROSSING/, 'railroad crossing'], [/RET WALL/, 'retaining wall'], [/TIMBER TIES/, 'railroad ties'], [/RR TRACK/, 'railroad track'], [/SMALL FENCE/, 'small fence'], [/WOOD STR/, 'wood structure'], [/BARRIER GATE/, 'barrier gate'], [/BOLLARD/, 'bollard'], [/ABND UTIL/, 'abandoned utility pipe'], [/SMALL/, 'small structure']];

  Object.assign(DRAW, {
    'bridge-part': function (unit, sz) {
      const b = bridgeInfo(sz), mode = b.mode || 'this';
      let s = bridgeElev(b.part, mode) + (b.inset ? beamInset(b.inset) : '');
      if (b.up) s += arrow(110, 122, 110, 104) + arrow(262, 122, 262, 104);
      if (mode === 'gone' && b.part === 'all') s += cross(46, 119, 290, 90);
      s += noteW(14, 54, ['THIS PRICE'].concat(words(b.lines)), b.inset ? 54 : 64);
      return frame(unit, b.head + ': ' + words(b.lines).join(' ') + '.', b.head, s, measure(unit, unitLines(unit, mode === 'gone' ? 'removed' : 'in place')));
    },
    'conc-pour': function (unit, sz) {
      const d = sz.text, raw = (paren(sz, /CONC(?:RETE)?\s*\(([^)]+)\)/) || d.replace(/^CL(?:ASS)? [A-Z]+ CONC(?:RETE)?/, '')).trim();
      const NAMES = { MISC: 'miscellaneous small structures', CULV: 'a culvert', FLUME: 'a flume', HEADWALL: 'a headwall', WINGWALLS: 'wingwalls', 'JUNCTION BOX': 'a junction box', 'CURB OUTLET': 'a curb outlet', 'DITCH INTERCEPTOR STRUCTURE': 'a ditch interceptor structure', 'CHANNEL LINING': 'channel lining', COLLAR: 'a pipe collar', PLUG: 'a pipe plug', STEPS: 'steps', 'SIGN FOOTING': 'a sign footing', 'SIGN COLUMN': 'a sign column', 'RETAINING WALL': 'a retaining wall', 'SEAL SLAB': 'a seal slab under a footing', SEAL: 'a seal under a footing', MEDIAN: 'a median', COPING: 'wall coping', PANEL: 'a wall panel', PILASTER: 'a pilaster', 'RAIL FOUNDATION': 'a rail foundation', 'VEH DEFL WALL': 'a vehicle deflection wall', TUNNEL: 'tunnel lining', ADIT: 'an adit (side tunnel)', 'ADIT/TUNNEL CONNECTION': 'the adit to tunnel connection', SHAFT: 'a shaft lining', SLAB: 'a slab', 'RAC-R': 'a rail anchor curb' };
      const nm = NAMES[raw] || (/UTILITY PROTECTION/.test(d) ? 'a pad that protects a buried utility' : raw ? raw.toLowerCase() : 'small structures');
      let s = soil(196) + rect(40, 126, 150, 70, 'this') + line('M52 138 H178 M52 184 H178 M52 138 V184 M94 138 V184 M136 138 V184 M178 138 V184', C.thisLine, 1, '3 3') +
        t(115, 165, wrap([nm.replace(/^(a|an|the) /, '')], 22)[0], 'this', { anchor: 'middle', bold: true, size: 10 }) +
        rect(250, 132, 78, 38, 'ref', 'rx="10"') + rect(328, 144, 26, 26, 'ref') + '<circle cx="270" cy="184" r="10" fill="' + C.refLine + '"/><circle cx="336" cy="184" r="10" fill="' + C.refLine + '"/>' + line('M252 156 L188 122', C.refLine, 5) +
        t(196, 216, 'forms and reinforcing steel shown dashed', 'ref', { anchor: 'middle', size: 9.5 });
      s += noteW(14, 54, ['THIS PRICE', concWords(sz) + ' for ' + nm + ',', /EXTEND/.test(d) ? 'extending the existing one' : '', /NON-REINF/.test(d) ? 'no reinforcing steel' : '', 'concrete placed, formed and finished' + (unit === 'CY' ? ', paid by its volume' : '')], 64);
      return frame(unit, 'Structural concrete: ' + concWords(sz) + ' for ' + nm + '.', 'Structural concrete', s, measure(unit, unit === 'CY' ? ['Volume of concrete', 'from plan dimensions.'] : unitLines(unit, 'in place')));
    },
    'drill-shaft': function (unit, sz) {
      const d = sz.text, dia = sz.diaIn, w = Math.max(14, Math.min(72, 8 + (dia || 36) * 0.55)), cx = 110, core = /CORE HOLE/.test(d), plain = /NON\s*-\s*REINF/.test(d), rock = /ROCK/.test(d);
      const on = /SIGN/.test(d) ? 'an overhead or large sign' : /ILL POLE/.test(d) ? 'a roadway light pole' : /TRF SIG/.test(d) ? 'a traffic signal pole' : /HI(GH)? MA?ST/.test(d) ? 'a high-mast light pole' : 'a bridge or wall';
      let s = soil(104, 12, 206) + (rock ? '<rect x="12" y="178" width="194" height="52" fill="#b9bfc7"/>' + t(24, 222, 'rock', 'ref', { size: 9.5 }) : '');
      if (core) s += rect(cx - 4, 104, 8, 110, 'this') + rect(cx - 30, 104, 60, 118, 'ref', 'fill-opacity="0.4"');
      else {
        s += rect(cx - w / 2, 104, w, 118, 'this') + (plain ? '' : line('M' + (cx - w / 2 + 4) + ' 110 V216 M' + (cx + w / 2 - 4) + ' 110 V216' + (w > 30 ? ' M' + cx + ' 110 V216' : ''), C.thisLine, 1.2, '4 3'));
        s += rect(cx - 4, 62, 8, 42, 'ref') + hdim(cx - w / 2, cx + w / 2, 98, '') + (dia ? t(cx - w / 2 - 6, 101, dia + ' in', null, { fill: C.ink, bold: true, size: 10, anchor: 'end' }) : '');
      }
      if (!core) s += vdim(cx + w / 2 + 14, 110, 222, w > 60 ? 'length' : 'paid length', C.ink);
      s += noteW(214, 56, ['THIS PRICE', core ? 'a core hole drilled down through a finished shaft to check the concrete' : 'drilled shaft' + (dia ? ', ' + dia + ' in diameter' : '') + ',', core ? '' : 'the foundation for ' + on, core ? '' : plain ? 'concrete only, no reinforcing cage' : 'drilling the hole, steel cage and concrete', rock ? 'drilled into rock' : ''], 28);
      return frame(unit, 'Drilled shaft foundation: a round hole drilled in the ground and filled with reinforced concrete.', 'Drilled shaft', s, measure(unit, core ? ['Each core hole.'] : ['Length of shaft, in', 'feet, top to bottom.']));
    },
    piling: function (unit, sz) {
      const d = sz.text, sheet = /SHEET|\(NZ|\(AZ|\(PZ/.test(d), hp = /H\s*-?\s*PILING/.test(d), pipe = /PIPE PILING/.test(d), sec = paren(sz, /\(([^)]+)\)/).replace(/\s*-\s*/g, '-');
      const sq = d.match(/(\d+)\s*IN SQ/), pd = d.match(/\((\d+)\s*X\s*([\d /]+)\)/);
      let s = soil(120, 12, 206);
      if (sheet) { s += rect(40, 86, 150, 124, 'this'); for (let x = 55; x < 190; x += 15) s += line('M' + x + ' 86 V210', C.thisLine, 1); s += line('M40 70 l15 8 l15 -8 l15 8 l15 -8 l15 8 l15 -8 l15 8 l15 -8 l15 8 l15 -8', C.thisLine, 2) + t(115, 62, 'top view: interlocking sheets', 'ref', { anchor: 'middle', size: 9 }); }
      else { const w = pipe ? 34 : sq ? 8 + Number(sq[1]) : 14; s += rect(110 - w / 2, 70, w, 150, 'this') + (hp ? line('M104 70 V220 M116 70 V220', C.thisLine, 1) : '') + rect(110 - 22, 46, 44, 24, 'ref') + t(110, 62, 'hammer', 'ref', { anchor: 'middle', size: 9 }) + arrow(150, 76, 150, 104, C.refLine); }
      s += noteW(214, 56, ['THIS PRICE', sheet ? 'steel sheet piling' + (sec ? ', section ' + sec : '') + ',' : hp ? 'steel H-pile' + (sec ? ', ' + sec.replace('HP ', 'HP').replace(/ X /, 'x') + ' (depth in inches x pounds per foot)' : '') + ',' : pipe ? 'steel pipe pile' + (pd ? ', ' + pd[1] + ' in across with a ' + pd[2].trim() + ' in wall' : '') + ',' : 'prestressed concrete pile' + (sq ? ', ' + sq[1] + ' in square' : '') + ',', sheet ? 'driven side by side to make a wall' : 'driven into the ground to carry a structure', 'furnished and driven'], 28);
      return frame(unit, 'Piling: long steel or concrete members driven into the ground.', sheet ? 'Sheet piling' : 'Piling', s, measure(unit, unit === 'SF' ? ['Area of the sheet pile', 'wall.'] : ['Length of pile, in', 'feet.']));
    },
    'nail-anchor': function (unit, sz) {
      const d = sz.text, rock = /ROCK/.test(d), test = /TEST/.test(d);
      let s = soilPoly('M160 76 H370 V230 H12 V200 H160 Z') + rect(154, 76, 6, 124, 'ref');
      [100, 135, 170].forEach(function (y) { s += line('M157 ' + y + ' L320 ' + (y + 32), C.thisLine, 3.5) + '<rect x="148" y="' + (y - 5) + '" width="8" height="10" fill="' + C.thisLine + '"/>'; });
      used.this = true;
      s += noteW(14, 56, ['THIS PRICE', test ? 'pull tests on trial nails to prove they hold' : (rock ? 'rock' : 'soil') + ' nails: steel bars grouted into holes drilled in the ' + (rock ? 'rock' : 'soil') + ' behind a cut face', /HOLLOW/.test(d) ? 'hollow bars grouted as they are drilled' : ''], 24) + t(150, 216, 'wall facing', 'ref', { anchor: 'end', size: 9.5 });
      return frame(unit, (rock ? 'Rock' : 'Soil') + ' nail anchors: steel bars grouted into the ground to hold a cut slope.', (rock ? 'Rock' : 'Soil') + ' nail anchors', s, measure(unit, unit === 'EA' ? ['Each test.'] : ['Length of nail, in', 'feet.']));
    },
    'ret-wall': function (unit, sz) {
      const d = sz.text;
      if (/SOUND/.test(d)) {
        let w = soil(200); [60, 130, 200, 270, 340].forEach(function (x) { w += rect(x - 4, 96, 8, 112, 'this'); }); [64, 134, 204, 274].forEach(function (x) { w += rect(x, 104, 62, 96, 'this'); });
        return frame(unit, 'Sound wall: a tall concrete wall that blocks traffic noise.', 'Sound wall', w + noteW(14, 54, ['THIS PRICE', 'concrete sound wall: posts, panels and foundations, measured by the face of the wall'], 64), measure(unit, ['Area of the wall', 'face.']));
      }
      const kind = /MSE/.test(d) ? 'mse' : /NAIL/.test(d) ? 'nail' : /DRILL SHAFT|\(DS\)|SOLDIER/.test(d) ? 'shaft' : /STONE|BLOCK/.test(d) ? 'block' : /TEMP/.test(d) ? 'temp' : /COPING/.test(d) ? 'coping' : 'cip';
      let s = soilPoly('M176 84 H370 V230 H12 V196 H176 Z');
      if (kind === 'mse') { s += rect(168, 84, 8, 112, 'this') + line('M168 112 h8 M168 140 h8 M168 168 h8', C.thisLine, 1.2); [98, 126, 154, 182].forEach(function (y) { s += line('M176 ' + y + ' H300', C.thisLine, 2, '7 3'); }); s += t(240, 216, 'straps buried in the fill', 'this', { anchor: 'middle', size: 9.5 }); }
      else if (kind === 'nail') { s += rect(168, 84, 8, 112, 'this'); [104, 138, 172].forEach(function (y) { s += line('M176 ' + y + ' L310 ' + (y + 26), C.refLine, 3); }); }
      else if (kind === 'shaft') s += rect(178, 84, 18, 142, /SOLDIER/.test(d) ? 'ref' : 'ref') + rect(168, 84, 10, 112, 'this');
      else if (kind === 'block') { for (let i = 0; i < 5; i++) s += rect(162 - 0 + i * 2, 174 - i * 22.4 + 0, 20, 22, 'this'); }
      else if (kind === 'temp') s += rect(170, 84, 6, 112, 'this', 'stroke-dasharray="5 3"') + line('M176 110 H280 M176 140 H280 M176 170 H280', C.thisLine, 1.5, '4 4');
      else if (kind === 'coping') s += rect(168, 92, 8, 104, 'ref') + rect(164, 80, 16, 12, 'this');
      else s += path('M166 84 h10 v112 h50 v12 h-90 v-12 h30 Z', 'this');
      const nm = { mse: 'MSE wall: concrete panels held by straps buried in compacted fill', nail: (/ROCK/.test(d) ? 'rock' : 'soil') + ' nail wall: the concrete facing over the nails', shaft: (/SOLDIER/.test(d) ? 'soldier pile' : 'drilled shaft') + ' wall: the concrete facing in front of the ' + (/SOLDIER/.test(d) ? 'piles' : 'shafts'), block: /STONE/.test(d) ? 'stone wall' : 'concrete block wall', temp: 'temporary wall, taken out or buried when the work is done', coping: 'coping: the cap along the top of the wall', cip: 'cast-in-place concrete wall on a spread footing' }[kind];
      const fin = /ASHLAR/.test(d) ? 'ashlar stone pattern finish' : /BRICK/.test(d) ? 'brick pattern finish' : /HORIZONTAL/.test(d) ? 'horizontal pattern' : /VERT SCH/.test(d) ? 'vertical pattern' : /SPECIAL/.test(d) ? 'special design shown on the plans' : '';
      s += noteW(14, 56, ['THIS PRICE', nm + (fin ? ',' : ''), fin, /EXISTING/.test(d) ? 'added to an existing wall' : ''], 26) + t(260, 78, 'held-back ground', 'ref', { anchor: 'middle', size: 9.5 });
      return frame(unit, 'Retaining wall: ' + nm + '.', 'Retaining wall', s, measure(unit, unit === 'SF' ? ['Area of the wall', 'face.'] : unitLines(unit, 'in place')));
    },
    'deep-excav': function (unit, sz) {
      const d = sz.text, rock = /^ROCK/.test(d), tun = /TUNNEL|ADIT|TEE/.test(d), nm = /SHAFT/.test(d) ? 'a vertical shaft' : /LAUNCH/.test(d) ? 'a launch pit for the tunneling machine' : /ADIT/.test(d) ? 'an adit (short side tunnel)' : /TEE/.test(d) ? 'a tee where tunnels meet' : 'a tunnel';
      const s = soil(92) + (rock ? '<rect x="12" y="140" width="358" height="90" fill="#b9bfc7"/>' + t(24, 222, 'rock', 'ref', { size: 9.5 }) : '') + rect(70, 92, 56, 126, tun ? 'ref' : 'this') + rect(126, 174, 220, 44, tun ? 'this' : 'ref') +
        noteW(14, 54, ['THIS PRICE', 'digging ' + nm + (rock ? ' through rock' : '') + ', and hauling away what comes out'], 64);
      return frame(unit, 'Deep excavation for a shaft or tunnel.', 'Shaft and tunnel excavation', s, measure(unit, unit === 'CY' ? ['Volume dug, from', 'plan dimensions.'] : ['Each site.']));
    },
    'flowable-fill': function (unit, sz) {
      const emb = /EMBANK/.test(sz.text);
      const s = soil(92, 12, 206) + path('M70 92 L82 204 H178 L190 92 Z', 'this') + circle(130, 178, 18, 'ref') + line('M150 66 L150 92', C.refLine, 5) + rect(120, 44, 70, 24, 'ref', 'rx="9"') +
        noteW(214, 56, ['THIS PRICE', emb ? 'flowable fill used in place of embankment soil' : 'flowable backfill: a runny, weak concrete that fills around a pipe or structure without compacting', /SPECIAL/.test(sz.text) ? 'special mix shown on the plans' : ''], 28);
      return frame(unit, 'Flowable backfill: a self-leveling cement mix used in place of compacted soil.', 'Flowable backfill', s, measure(unit, ['Volume placed.']));
    },
    'load-test': function (unit, sz) {
      const pile = /PILE/.test(sz.text);
      const s = soil(120, 12, 206) + rect(100, 96, 24, 124, 'ref') + rect(94, 56, 36, 26, 'this') + arrow(112, 82, 112, 96) + '<rect x="126" y="102" width="8" height="8" fill="' + C.thisLine + '"/>' + line('M134 106 H170', C.thisLine, 1.2) + rect(170, 96, 28, 18, 'this') +
        noteW(214, 56, ['THIS PRICE', 'a dynamic load test on a ' + (pile ? 'pile' : 'drilled shaft') + ':', 'a heavy weight is dropped on top while sensors record how much load it can carry'], 28);
      return frame(unit, 'Foundation load test.', 'Foundation load test', s, measure(unit, ['Each test.']));
    },
    'remove-struct': function (unit, sz) {
      const d = sz.text;
      if (/BRIDGE|\(BENT\)|ABUTMENT|APPROACH SLAB|DAMAGED BEAM|DRILL SHAFT|\(RAIL\)|\(PILING\)/.test(d)) return DRAW['bridge-part'](unit, sz);
      const f = REMOVE_NAMES.filter(function (p) { return p[0].test(d); })[0], nm = f ? f[1] : 'structure';
      const long = unit === 'LF';
      const s = soil(190) + (long ? rect(50, 150, 240, 40, 'gone') + cross(50, 150, 240, 40) : rect(100, 110, 120, 80, 'gone') + cross(100, 110, 120, 80)) + t(long ? 170 : 160, 208, nm, 'this', { anchor: 'middle', bold: true }) + truck(290, 188) +
        noteW(14, 54, ['THIS PRICE', 'removing the ' + nm + (/8"OR LESS/.test(d) ? ' (PVC, 8 in or smaller)' : '') + ',', 'taken apart, hauled off and the site cleaned up'], 64);
      return frame(unit, 'Removing a structure: ' + nm + '.', 'Removing a structure', s, measure(unit, unitLines(unit, 'removed')));
    }
  });

  /* ---------- signals, lighting and electrical (items 610 to 690) ---------- */
  const LENS = { GRN: '#2e9e4f', YEL: '#f2c230', RED: '#c0392b' };
  const VERB = { install: 'installing', remove: 'removing', replace: 'replacing', move: 'relocating', repair: 'repairing', adjust: 'adjusting', stockpile: 'removing and saving' };
  function elecThing(d) {
    let s = d.replace(/^(INSTALL OF|INSTALL|INSTL|INST|INS OF|INS|REMOVAL OF|REMOVE\/REINSTL|REMOVE|REMOV|REPLACE OF|REPLACE|REPLC|REPL|RELOCATE OF|RELOCATE|RELOCT|REPAIR|MAINTAIN|SALVAGE|RETRO)\s+/, '');
    [[/RDSD FLSH BEA(CON)?|RDSD FLASH BEACON|RDSD FLSH BCN/g, 'roadside flashing beacon'], [/\bASSM\b|\bASM\b|\bAM\b/g, 'assembly'], [/\bFND\b/g, 'foundation'], [/\bPED\b/g, 'pedestrian'], [/VEH SIG SEC|VH SG SEC/g, 'vehicle signal section'], [/TRAF SIG|TRF SIG/g, 'traffic signal'], [/\bPL\b/g, 'pole'], [/GRND MNT/g, 'ground mounted'], [/POLE MNT/g, 'pole mounted'], [/\bMNT\b/g, 'mount'], [/W\/O/g, 'without'], [/W\//g, 'with '], [/DRIL SHFT/g, 'drilled shaft'], [/\bILLUM\b|\bILLM\b/g, 'illumination'], [/\bRDWY\b/g, 'roadway'], [/\bELEC SERV\b/g, 'electrical service'], [/\bSERV SUPT\b/g, 'service support'], [/\bUNDGR\b/g, 'underground'], [/\bOVHD\b/g, 'overhead'], [/\bEXCLD\b/g, 'not including the'], [/\bTRANS\b/g, 'transformer'], [/\bENCLSE\b/g, 'enclosure'], [/WEATHPROOF/g, 'weatherproof'], [/\bSYS\b/g, 'system'], [/\bDET\b/g, 'detection'], [/\bVID\b/g, 'video'], [/\bARW\b/g, 'arrow'], [/\bGRN\b/g, 'green'], [/\bYEL\b/g, 'yellow'], [/\bFIXTRE\b/g, 'fixture'], [/\bPREV(ENT)?\b/g, 'preventive'], [/\bSCHED(ULE)?\b/g, 'scheduled'], [/\bMAINT\b/g, 'maintenance'], [/\bHI MA?ST\b/g, 'high mast'], [/\bSGN\b|\bSIG\b/g, 'signal'], [/\bCBL\b/g, 'cable']].forEach(function (p) { s = s.replace(p[0], p[1]); });
    return s.toLowerCase().replace(/\b(led|hps|bbu|pvc|vivds)\b/g, function (m) { return m.toUpperCase(); }).replace(/\s+/g, ' ').replace(/\( /g, '(').trim();
  }
  function elecVerb(sz) {
    const d = sz.text;
    return /^MAINTAIN|PREV/.test(d) ? 'maintaining' : /^SALVAGE/.test(d) ? 'removing and saving' : /^REMOVE\/REINSTL/.test(d) ? 'taking down and putting back' : /^RELOC/.test(d) ? 'relocating' : /^(REMOV)/.test(d) ? 'removing' : /^(REPL)/.test(d) ? 'replacing' : /^REPAIR|^RE-STRAP/.test(d) ? 'repairing' : /^RETRO/.test(d) ? 'retrofitting' : 'installing';
  }
  function head3(x, y, mode) { return rect(x, y, 12, 30, mode, 'rx="2"') + [5, 15, 25].map(function (dy, i) { return '<circle cx="' + (x + 6) + '" cy="' + (y + dy) + '" r="3" fill="' + (mode === 'ref' ? C.refLine : [LENS.RED, LENS.YEL, LENS.GRN][i]) + '"/>'; }).join(''); }
  const ELEC_AT = {
    pole: [70, 150, 'signal pole'], arm: [120, 108, 'mast arm'], head: [146, 126, 'signal head'], lum: [109, 94, 'light fixture'], button: [300, 172, 'push button'], sign: [173, 124, 'sign'], cabinet: [250, 164, 'cabinet'],
    service: [336, 150, 'power service'], box: [216, 196, 'ground box'], conduit: [150, 208, 'conduit'], cable: [150, 208, 'cable'], fnd: [70, 208, 'foundation'], detector: [226, 102, 'detector'], pedpole: [296, 160, 'pedestrian pole'], loop: [150, 190, 'wire loop in the pavement'], walk: [150, 188, 'curb, ramp or sidewalk']
  };
  function elecScene(hl, mode, label) {
    const m = function (p) { return hl === p || hl === 'all' ? mode : 'ref'; };
    let s = soil(190) + rect(60, 190, 20, 32, m('fnd')) + line('M80 208 H205 M227 208 H256 V190 M270 208 H330 V190', hl === 'conduit' || hl === 'cable' ? C.thisLine : C.refLine, hl === 'conduit' || hl === 'cable' ? 3 : 2, '6 3');
    s += rect(205, 190, 22, 12, m('box')) + rect(66, 100, 8, 90, m('pole')) + rect(74, 106, 152, 5, m('arm')) + line('M70 100 V94 H104', hl === 'lum' || hl === 'all' ? C.thisLine : C.refLine, 2.5) + rect(100, 92, 18, 5, m('lum'));
    s += head3(140, 111, m('head')) + head3(196, 111, m('head')) + rect(160, 113, 26, 12, m('sign')) + rect(222, 97, 9, 9, m('detector'));
    s += rect(250, 150, 26, 40, m('cabinet')) + rect(294, 142, 5, 48, m('pedpole')) + rect(288, 130, 16, 13, m('pedpole')) + rect(299, 168, 5, 8, m('button')) + rect(327, 112, 6, 78, m('service')) + rect(333, 140, 12, 18, m('service'));
    if (hl === 'loop') s += line('M110 190 H190', C.thisLine, 5);
    if (hl === 'walk') s += rect(96, 185, 110, 5, mode);
    const a = ELEC_AT[hl];
    if (a) { used.this = true; const ly = a[1] > 185 ? 226 : a[1] < 130 ? a[1] + 62 : 226, lx = Math.min(a[0] + 22, 250); s += lead(lx, ly - 10, a[0], a[1], 'this') + t(lx - 6, ly, label || a[2], 'this', { bold: true }); }
    return s;
  }
  function elecPart(d) {
    return /HIGH MAST|HI MA?ST|WINCH|RAISE AND LOWER|AVIATION/.test(d) ? 'highmast' : /FND|FOUNDATION|DRIL SHFT|SCREW-IN/.test(d) ? 'fnd' : /GROUND BOX/.test(d) ? 'box' : /CONDUIT|ROAD BORE|DUCT/.test(d) ? 'conduit' :
      /CABLE|CONDUCTOR|WIRE ROPE|MESSENGER|SPAN|GUY|LANYARD|STRAP|SPLICE|GROUND ROD|CORD|CBL/.test(d) ? 'cable' : /CABINET|BBU|CONTROLLER|ENCLSE/.test(d) ? 'cabinet' : /PUSH BUTTON/.test(d) ? 'button' :
      /SERV|BREAKER|CONTACTOR|METER|SAFETY SWITCH|FUSE|DISCONNECT|PHOTOCELL|TIME CLOCK|TRANS \(|CONTROL CIRCUIT|HAND-OFF|TWIST LOCK/.test(d) ? 'service' : /SIG SEC|SG SEC|SIGNAL HEAD|LAMP UNIT|VISOR|BACKPLATE/.test(d) ? 'head' :
      /LUMINAIRE MAST ARMS|LUMINAIRE ARMS/.test(d) ? 'lum' : /LUMINAIRE POLE|TRANSFORMER BASE|HAND HOLE|ACCESS HOLE|HARDWARE/.test(d) ? 'pole' : /LUMINAIRE|LAMP|LENS|BALLAST|ILLUM|WALL PACK|FIXTURE|SHIELD|STARTING AID/.test(d) ? 'lum' :
      /DETECT|VIVDS|RADAR|ANTENNA/.test(d) ? 'detector' : /SIGNS/.test(d) ? 'sign' : /MAST ARM|DAMPING/.test(d) ? 'arm' : /PED POLE|PED PL|PEDESTRIAN POLE|PUSH BUTTON POLE|PUSH BUTTON POST/.test(d) ? 'pedpole' : /POLE/.test(d) ? 'pole' : /CURBS|SIDEWALKS|RAMPS/.test(d) ? 'walk' : 'all';
  }
  function highMast(unit, sz, what, lines) {
    const d = sz.text, h = d.match(/\((\d+)\s*FT\)/), pm = what === 'pole' || what === 'all' ? 'this' : 'ref', rm = what === 'ring' || what === 'all' ? 'this' : 'ref';
    let s = soil(200, 12, 206) + path('M106 200 L109 66 H115 L118 200 Z', pm) + rect(92, 60, 40, 6, rm) + [86, 100, 114, 128].map(function (x) { return rect(x, 66, 10, 6, rm); }).join('') + truck(140, 198) + (h ? vdim(70, 62, 200, h[1] + ' ft', C.ink, 'left') : '');
    s += noteW(214, 56, ['THIS PRICE'].concat(lines), 28);
    return frame(unit, 'High mast lighting: a very tall pole with a ring of lights, used at interchanges.', 'High mast lighting', s, measure(unit, unitLines(unit)));
  }

  Object.assign(DRAW, {
    'elec-work': function (unit, sz) {
      const d = sz.text, part = elecPart(d), verb = elecVerb(sz), thing = elecThing(d), mode = verb === 'removing' || verb === 'removing and saving' ? 'gone' : 'this';
      if (part === 'highmast') return highMast(unit, sz, /POLE/.test(d) ? 'pole' : 'ring', [verb + ': ' + thing, 'work on a high mast light']);
      const s = elecScene(part, mode) + noteW(14, 50, ['THIS PRICE', verb + ': ' + thing, /BORING|ROAD BORE/.test(d) ? 'drilled under the road without a trench' : /TRENCHING/.test(d) ? 'laid in a trench' : /JACKING/.test(d) ? 'pushed under the road' : '', 'maintenance work on a signal or lighting system'], 64);
      return frame(unit, 'Signal and lighting maintenance: ' + verb + ' ' + thing + '.', 'Signal and lighting work', s, measure(unit, unitLines(unit, mode === 'gone' ? 'removed' : 'installed')));
    },
    'signal-system': function (unit, sz) {
      const d = sz.text, rem = /^REMOV/.test(d), temp = /TEMP/.test(d);
      const part = /PUSH BUTTON POLE|PUSH BUTTON POST|PED POLE|PED PL/.test(d) ? 'pedpole' : /PUSH BUTTON/.test(d) ? 'button' : /LP DETECT/.test(d) ? 'loop' : /DETECTOR CONTROLLER|DETECTOR UNIT/.test(d) ? 'cabinet' : /DETECTOR CBL/.test(d) ? 'cable' : 'all';
      const lines = part === 'all' ? [(rem ? 'removing the traffic signals at one intersection' : temp ? 'temporary traffic signals used during construction' : /UPGRADE/.test(d) ? 'upgrading an existing traffic signal' : /FLASH BEACON|\(FLA\)/.test(d) ? 'a flashing beacon installation' : 'a complete traffic signal at one intersection') + (/DIAMOND/.test(d) ? ' (diamond interchange)' : '') + ',', /ISOLATED|\(ISO\)/.test(d) ? 'working on its own, not tied to other signals' : /SYSTEM/.test(d) ? 'tied in to work with neighboring signals' : '', /DPT SUP/.test(d) ? 'the State supplies the controller and cabinet' : rem ? '' : 'controller, cabinet, wiring and setup']
        : part === 'pedpole' ? [elecVerb(sz) + ' a ' + (/PUSH BUTTON/.test(d) ? 'push button post' : 'pedestrian signal pole') + (/ORN/.test(d) ? ', ornamental style' : '') + (feetOf(sz) ? ', ' + feetOf(sz) + ' ft tall' : '') + ',', 'pole, base and hardware']
        : part === 'button' ? ['pedestrian push button' + (/APS/.test(d) ? ' with sound and vibration for blind users (APS)' : ', standard')] : part === 'loop' ? ['vehicle detector loop: wire laid in a slot sawed into the pavement' + (/14 AWG/.test(d) ? ', 14 gauge wire' : '')] : [elecVerb(sz) + ' ' + elecThing(d)];
      const s = elecScene(part, rem ? 'gone' : 'this') + noteW(14, 50, ['THIS PRICE'].concat(words(lines)), 64);
      return frame(unit, 'Traffic signal work: ' + words(lines).join(' ') + '.', part === 'all' ? 'Traffic signal' : 'Traffic signal parts', s, measure(unit, unit === 'LF' ? ['Length of saw cut or', 'cable, in feet.'] : unitLines(unit)));
    },
    'light-pole': function (unit, sz) {
      const d = sz.text, m = d.match(/(\d{2})\s*([TSB])\s*-\s*(\d+)(?:\s*-\s*(\d+))?/), w = d.match(/(\d+)\s*W/), verb = elecVerb(sz), mode = verb === 'removing' ? 'gone' : 'this';
      const base = m ? m[2] : /SHOE/.test(d) ? 'S' : /TRANS-BASE/.test(d) ? 'T' : /BRIDGE|CTB|BARRIER/.test(d) ? 'B' : '', up = /U\/P|UNDERPASS/.test(d), lumOnly = /LUMINAIRE/.test(d), twin = m && m[4];
      const ty = paren(sz, /\(TY\s*([A-Z]{2})\)/) || paren(sz, /\(TY([A-Z]{2})\)/), gy = base === 'B' ? 150 : 196, pmode = lumOnly ? 'ref' : mode;
      let s = soil(196, 12, 206);
      if (up) s += rect(40, 90, 140, 12, 'ref') + rect(96, 102, 28, 8, mode) + t(110, 84, 'under a bridge', 'ref', { anchor: 'middle', size: 9.5 });
      else {
        if (base === 'B') s += barrierShape(110, 196, 'ss', 'ref', 0.8);
        s += rect(107, 66, 6, gy - 66, pmode) + (base === 'T' ? rect(101, 180, 18, 16, pmode) : base === 'S' ? rect(100, 192, 20, 4, pmode) : '') + line('M110 66 Q112 56 150 56', ink(pmode), 2.5) + rect(146, 54, 22, 6, mode) + (twin ? line('M110 66 Q108 56 70 56', ink(pmode), 2.5) + rect(52, 54, 22, 6, mode) : '');
        if (m) s += vdim(84, 58, 196, m[1] + ' ft', C.ink, 'left') + t(160, 48, m[3] + ' ft arm', null, { anchor: 'middle', fill: C.ink, bold: true, size: 10 });
      }
      s += noteW(214, 56, ['THIS PRICE', (verb === 'installing' ? '' : verb + ' ') + (up ? 'an underpass light' : lumOnly ? 'the light fixture only' : 'a roadway light pole') + (m ? ', light ' + m[1] + ' ft above the road' : '') + ',', ty ? 'Type ' + ty + (/^S/.test(ty) ? ' (steel pole)' : ty === 'AL' ? ' (aluminum pole)' : '') : '', base === 'T' ? 'breakaway transformer base' : base === 'S' ? 'shoe base bolted to its foundation' : base === 'B' ? 'mounted on a barrier or bridge' : '', twin ? 'two arms, ' + m[3] + ' and ' + m[4] + ' ft' : '', w ? w[1] + ' watt equivalent LED fixture' : '', /TEMP/.test(d) ? 'temporary lighting during construction' : ''], 28);
      return frame(unit, 'Roadway illumination assembly: a street light pole with its arm and fixture.', 'Roadway light', s, measure(unit, unitLines(unit)));
    },
    'high-mast': function (unit, sz) {
      const d = sz.text, pole = /POLE/.test(d), h = d.match(/\((\d+)\s*FT\)/), mph = d.match(/(\d+)\s*MPH/), fx = d.match(/(\d+)\s*FI/);
      return highMast(unit, sz, pole ? 'pole' : 'ring', pole ? ['high mast light pole' + (h ? ', ' + h[1] + ' ft tall' : '') + ',', mph ? 'designed for ' + mph[1] + ' mph wind' : '', 'pole and lowering gear, set on its foundation'] : [(/^REPL/.test(d) ? 'replacing ' : '') + 'the ring of LED lights at the top' + (fx ? ', ' + fx[1] + ' fixtures' : '') + ',', /ASYM/.test(d) ? 'asymmetric light pattern' : /SYM/.test(d) ? 'symmetric light pattern' : '', paren(sz, /\(TY\s*([A-Z])\)/) ? 'Type ' + paren(sz, /\(TY\s*([A-Z])\)/) : '', /SHLD/.test(d) ? 'with shields' : '']);
    },
    conduit: function (unit, sz) {
      const d = sz.text, sizeM = d.match(/\((\d+(?:\s+\d\/\d)?|\d\/\d)\s*"\)/), bore = /BORE/.test(d), conc = /CONC ENCSE/.test(d), stl = /STL ENCSE/.test(d), multi = /MULTI-DUCT/.test(d), marker = /MARKER/.test(d);
      const mat = /PVC/.test(d) ? 'PVC plastic' + (/SCH 80|PVC-80/.test(d) ? ', Schedule 80 (heavy wall)' : /SCH 40|PVC-40/.test(d) ? ', Schedule 40 (standard wall)' : '') : /\(RM\)|RMC/.test(d) ? 'rigid metal' : /HDPE/.test(d) ? 'HDPE plastic (flexible)' : '';
      const r = multi ? 16 : Math.max(5, Math.min(15, (sz.diaIn || 2) * 2.6)), cy = 176;
      let s = soil(96, 12, 206);
      if (marker) s += rect(105, 60, 8, 60, 'this') + rect(101, 60, 16, 18, 'this') + line('M40 170 H190', C.refLine, 2, '6 3');
      else {
        s += (bore ? rect(12, 86, 194, 10, 'ref') + t(110, 80, 'road stays open, no trench', 'ref', { anchor: 'middle', size: 9.5 }) + arrow(40, cy, 80, cy) : path('M90 96 L96 196 H124 L130 96 Z', 'ref', 'fill-opacity="0.5"'));
        s += (conc ? rect(110 - r - 10, cy - r - 10, 2 * r + 20, 2 * r + 20, 'this') : '') + (stl ? circle(110, cy, r + 8, 'this') : '') + '<circle cx="110" cy="' + cy + '" r="' + r + '" fill="' + C.bg + '" stroke="' + C.thisLine + '" stroke-width="3"/>' + (multi ? [[-6, -6], [6, -6], [-6, 6], [6, 6]].map(function (p) { return '<circle cx="' + (110 + p[0]) + '" cy="' + (cy + p[1]) + '" r="4.5" fill="none" stroke="' + C.thisLine + '" stroke-width="1.5"/>'; }).join('') : '');
        used.this = true;
        if (sizeM) s += t(110 + r + (stl || conc ? 16 : 8), cy + 4, sizeM[1] + ' in', null, { fill: C.ink, bold: true, size: 10 });
      }
      s += noteW(214, 56, ['THIS PRICE', marker ? 'a marker post showing where buried fiber optic cable runs' : (multi ? 'ITS multi-duct: one outer pipe holding several inner ducts for fiber' : 'electrical conduit: the pipe that wires are pulled through') + (sizeM ? ', ' + sizeM[1] + ' in' : '') + ',', marker ? '' : mat, bore ? 'bored under the road' + (/ROCK/.test(d) ? ', through rock' : '') : marker ? '' : 'laid in a trench and backfilled', conc ? 'encased in concrete' : stl ? 'inside a steel casing' : ''], 28);
      return frame(unit, 'Conduit: pipe that protects electrical and communication cables.', multi ? 'ITS multi-duct conduit' : marker ? 'Cable marker' : 'Conduit', s, measure(unit, unit === 'EA' ? ['Each marker.'] : ['Length of conduit, in', 'feet.']));
    },
    wire: function (unit, sz) {
      const d = sz.text, fiber = /FIBER|FO CBL|\bSMF\b/.test(d), fn = (d.match(/\((\d+)\s*(?:FIBER|SMF|F\b)/) || [])[1], n = Number((d.match(/\((\d+)\s*CONDR\)/) || [])[1] || fn || 1), awg = d.match(/\((\d+)\s*AWG\)/), no = d.match(/\((?:NO\.\s*)?([\d/]+(?:\s*KCMIL)?)\)/), bare = /BARE/.test(d), strand = /STRAND/.test(d), rem = /^REMOVE/.test(d), sig = /TRF SIG/.test(d), tray = /TRAY/.test(d);
      const R = 44, cx = 110, cy = 140, k = Math.min(n, 21), rr = k === 1 ? 20 : Math.max(4, Math.min(13, 60 / Math.sqrt(k) / 1.7));
      let s = (bare || strand ? '' : '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#3a4250" stroke="' + C.thisLine + '" stroke-width="2"/>');
      for (let i = 0; i < k; i++) { const a = i * 2.4, rad = k === 1 ? 0 : (R - rr - 5) * Math.sqrt((i + 0.5) / k); s += '<circle cx="' + (cx + rad * Math.cos(a)).toFixed(1) + '" cy="' + (cy + rad * Math.sin(a)).toFixed(1) + '" r="' + (strand ? 22 : rr) + '" fill="' + (strand ? '#aab2bd' : '#c9832e') + '" stroke="' + C.thisLine + '" stroke-width="1.5"/>'; }
      used.this = true;
      s += t(cx, 206, 'end view, much enlarged', 'ref', { anchor: 'middle', size: 9.5 }) + (rem ? cross(cx - R, cy - R, 2 * R, 2 * R) : '');
      s += noteW(214, 56, ['THIS PRICE', (rem ? 'removing ' : '') + (strand ? 'galvanized steel strand that holds up overhead cables' + (sz.text.match(/\(([\d/]+)"\)/) ? ', ' + sz.text.match(/\(([\d/]+)"\)/)[1] + ' in' : '') : sig ? 'traffic signal cable' + (paren(sz, /\(TY\s*([A-Z])\)/) ? ', Type ' + paren(sz, /\(TY\s*([A-Z])\)/) : '') : tray ? 'tray cable' : fiber ? 'fiber optic cable' + (fn ? ', ' + fn + ' glass fibers' : '') + (/SNGLE|SINGLE|SMF/.test(d) ? ', single-mode' : '') + (/INS ONLY|INSTALL ONLY/.test(d) ? ', installing cable the State supplies' : '') : 'electrical wire' + (no ? ', size No. ' + no[1].replace(/KCMIL/, 'kcmil').replace(/^(\d+) kcmil/, '$1 kcmil') : '')) + ',', n > 1 && !fiber ? n + ' wires inside one jacket' : '', awg ? awg[1] + ' gauge (smaller number is thicker wire)' : '', bare ? 'bare copper, used for grounding' : /INSULATED/.test(d) ? 'insulated' : '', rem ? '' : strand ? 'strung between poles' : 'pulled into conduit or hung, and connected'], 28);
      return frame(unit, 'Electrical conductors and cable.', strand ? 'Steel strand' : 'Wire and cable', s, measure(unit, ['Length of wire or', 'cable, in feet.']));
    },
    'ground-box': function (unit, sz) {
      const d = sz.text, dm = d.match(/\((\d{2})(\d{2})(\d{2})\)/), apron = /APRN|APRON/.test(d), verb = elecVerb(sz), mode = verb === 'removing' ? 'gone' : 'this', its = /ITS/.test(d), ty = paren(sz, /\bTY\s*([A-Z0-9]+)\b/);
      let s = soil(120, 12, 206) + (apron ? rect(44, 114, 132, 10, mode) : '') + path('M70 120 V196 H78 V128 H142 V196 H150 V120 Z', mode) + rect(68, 112, 84, 8, mode) + stones([[84, 200, 6], [98, 202, 6], [112, 200, 6], [126, 202, 6], [138, 200, 6]], 'ref') + line('M12 170 H70 M150 170 H206', C.refLine, 4) + (mode === 'gone' ? cross(60, 110, 100, 92) : '');
      s += t(110, 104, 'lid flush with the ground', 'ref', { anchor: 'middle', size: 9.5 });
      s += noteW(214, 56, ['THIS PRICE', (verb === 'installing' ? '' : verb + ' ') + (its ? 'an ITS ground box' : 'a ground box') + ': a buried box where cables are pulled and spliced,', ty && !/BATTERY/.test(d) ? 'Type ' + ty : /BATTERY/.test(d) ? 'battery type' : '', /PCAST/.test(d) ? 'precast concrete' : /POLY/.test(d) ? 'polymer concrete' : '', dm ? 'about ' + Number(dm[1]) + ' x ' + Number(dm[2]) + ' x ' + Number(dm[3]) + ' in' : '', apron ? 'with a concrete apron around it' : '', /SECURE LID/.test(d) ? 'with a locking lid' : ''], 28);
      return frame(unit, 'Ground box: a buried pull box for electrical and communication cables.', 'Ground box', s, measure(unit, ['Each box.']));
    },
    'timber-pole': function (unit, sz) {
      const d = sz.text, h = d.match(/(\d+)\s*FT/), cl = d.match(/CL\s*(\d)/);
      const s = soil(196, 12, 206) + path('M105 222 L107 60 H113 L115 222 Z', 'this') + (h ? vdim(84, 60, 222, h[1] + ' ft pole', C.ink, 'left') : '') + line('M113 70 H190', C.refLine, 1.5) +
        noteW(214, 56, ['THIS PRICE', 'treated timber pole' + (h ? ', ' + h[1] + ' ft long' : '') + (cl ? ', Class ' + cl[1] : '') + ',', 'set in the ground to carry overhead wires or signals'], 28);
      return frame(unit, 'Treated timber pole.', 'Timber pole', s, measure(unit, ['Each pole.']));
    },
    'elec-service': function (unit, sz) {
      const d = sz.text, rem = /^REMOVE/.test(d), mode = rem ? 'gone' : 'this', m = d.match(/TY\s*([A-Z])\s*(\d+\/\d+)\s*(\d{3})\s*\((NS|SS)\)\s*(SS|AL|GS)\s*\(([A-Z])\)\s*(PS|SP|TP|GC|SF|EX|TS|OT)\s*\(([UO])\)/);
      const sup = m ? m[7] : 'SP', oh = m && m[8] === 'O', ped = sup === 'PS';
      let s = soil(196, 12, 206);
      if (ped) s += rect(84, 190, 52, 6, 'ref') + rect(90, 120, 40, 70, mode) + circle(110, 140, 8, mode);
      else s += rect(107, 70, 6, 126, sup === 'EX' ? 'ref' : mode) + rect(113, 120, 30, 40, mode) + circle(100, 132, 8, mode) + (oh ? line('M110 72 Q60 84 14 70', C.refLine, 1.5) : '');
      if (!oh) s += line('M110 196 V214 H14', C.refLine, 3, '6 3');
      if (rem) s += cross(80, 70, 70, 126);
      const SUP = { PS: 'on a pedestal', SP: 'on a steel pole', TP: 'on a timber pole', GC: 'on a granite concrete pole', SF: 'on a steel frame', EX: 'on an existing pole', TS: 'on a traffic signal pole', OT: 'on another support' };
      s += noteW(214, 56, ['THIS PRICE', rem ? 'removing an electrical service' : /^RELOC/.test(d) ? 'moving an electrical service to a new spot' : 'electrical service: where utility power comes in, with the meter and breakers,', m ? 'Type ' + m[1] + ', ' + m[2] + ' volts' + (m[3] !== '000' ? ', ' + Number(m[3]) + ' amp' : '') : '', m ? (m[4] === 'SS' ? 'with a safety switch' : 'no safety switch') : '', m ? { SS: 'stainless steel', AL: 'aluminum', GS: 'galvanized steel' }[m[5]] + ' enclosure' : '', m ? SUP[sup] : '', m ? (oh ? 'power fed from overhead' : 'power fed from underground') : ''], 28);
      return frame(unit, 'Electrical service: the meter and breaker point that powers signals or lighting.', 'Electrical service', s, measure(unit, ['Each service.']));
    },
    'signal-head': function (unit, sz) {
      const d = sz.text, plate = /BACK\s*PLATE|BRDR/.test(d), ped = /^PED SIG/.test(d), col = /GRN/.test(d) ? 'GRN' : /YEL/.test(d) ? 'YEL' : /RED/.test(d) ? 'RED' : '', arw = /ARW/.test(d), nsec = Number((d.match(/\((\d)\s*SECT?\)/) || [])[1] || 3), dia = d.match(/\((\d+)"\)/);
      let s = '';
      if (plate) { const h = nsec * 30 + 24; s += '<rect x="74" y="' + (140 - h / 2) + '" width="72" height="' + h + '" rx="4" fill="#22282f" stroke="' + (/REFL|REF BRDR/.test(d) ? MARK.Y : C.thisLine) + '" stroke-width="' + (/REFL|REF BRDR/.test(d) ? 5 : 2) + '"/>' + rect(96, 140 - nsec * 15, 28, nsec * 30, 'ref'); for (let i = 0; i < nsec; i++) s += circle(110, 140 - nsec * 15 + 15 + i * 30, 10, 'ref'); used.this = true; }
      else if (ped) s += rect(78, 100, 64, 64, 'this', 'rx="4"') + '<rect x="84" y="106" width="52" height="52" fill="#22282f"/>' + t(110, 141, /COUNTDOWN/.test(d) ? '12' : 'WALK', null, { anchor: 'middle', bold: true, size: /COUNTDOWN/.test(d) ? 26 : 14, fill: '#f08a24' });
      else s += rect(78, 100, 64, 72, 'this', 'rx="5"') + '<circle cx="110" cy="136" r="24" fill="' + (LENS[col] || '#8a929c') + '" stroke="' + C.thisLine + '" stroke-width="2"/>' + (arw ? '<path d="M122 136 H102 M108 128 L98 136 L108 144" fill="none" stroke="#22282f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' : '') + path('M78 104 Q110 84 142 104', 'this');
      const CN = { GRN: 'green', YEL: 'yellow', RED: 'red' };
      s += noteW(214, 56, ['THIS PRICE', plate ? (/RETROFIT/.test(d) ? 'reflective border sheeting added to a backplate' : 'backplate: the dark panel behind a signal head that makes it easier to see') + ',' : ped ? 'pedestrian signal section,' : 'one section of a vehicle signal head,', plate ? 'for a ' + nsec + '-section head' : ped ? (/COUNTDOWN/.test(d) ? 'with countdown timer' : /2 INDICATIONS/.test(d) ? 'hand and walking person' : 'LED') : (dia ? dia[1] + ' in ' : '') + (col ? CN[col] + ' ' : '') + (/U-TURN/.test(d) ? 'U-turn arrow' : arw ? 'arrow' : 'ball') + ', LED', plate && /REFL|REF BRDR/.test(d) ? 'with a reflective yellow border' : '', /VENT/.test(d) ? 'vented to let wind through' : '', /ALUM/.test(d) ? 'aluminum' : '', /LENS ONLY/.test(d) ? 'the LED lens unit only, not the housing' : ''], 28);
      return frame(unit, 'Signal head parts: sections, pedestrian signals and backplates.', plate ? 'Signal backplate' : ped ? 'Pedestrian signal' : 'Signal section', s, measure(unit, ['Each one.']));
    },
    beacon: function (unit, sz) {
      const d = sz.text, verb = elecVerb(sz), mode = verb === 'removing' ? 'gone' : 'this', solar = /SOLAR/.test(d);
      const s = soil(196, 12, 206) + rect(107, 70, 6, 126, mode) + path('M110 100 l26 26 l-26 26 l-26 -26 Z', mode) + '<circle cx="110" cy="80" r="10" fill="' + MARK.Y + '" stroke="' + C.thisLine + '" stroke-width="2"/>' + (solar ? path('M118 52 l34 -10 l4 12 l-34 10 Z', mode) : '') + (mode === 'gone' ? cross(80, 50, 70, 146) : '') +
        noteW(214, 56, ['THIS PRICE', (verb === 'installing' ? '' : verb + ' ') + 'a roadside flashing beacon: a warning sign with a flashing yellow light,', solar ? 'solar powered, no power line needed' : 'wired to an electrical service', verb === 'installing' ? 'post, beacon, controls and foundation' : ''], 28);
      return frame(unit, 'Roadside flashing beacon assembly.', 'Roadside flashing beacon', s, measure(unit, ['Each assembly.']));
    },
    'signal-pole': function (unit, sz) {
      const d = sz.text, arms = d.match(/\((\d+)(?:\s*-\s*(\d+))?\s*'\)/), lumArm = /LUM ARM/.test(d), strain = /STR\b|STRAIN/.test(d) && !arms, lum = /LUM/.test(d), ilsn = /ILSN/.test(d), verb = elecVerb(sz), mode = verb === 'removing' ? 'gone' : 'this';
      const a1 = arms && !lumArm ? Number(arms[1]) : 0, a2 = arms && arms[2] ? Number(arms[2]) : 0, px = a2 ? 150 : 70, len = function (f) { return 50 + f * 2.2; };
      let s = soil(196) + rect(px - 4, 120, 8, 76, mode) + rect(px - 10, 196, 20, 26, 'ref');
      if (a1) s += rect(px + 4, 126, len(a1), 5, mode) + head3(px + len(a1) - 16, 131, 'ref') + head3(px + len(a1) / 2, 131, 'ref') + hdim(px + 4, px + 4 + len(a1), 116, a1 + ' ft arm') + (ilsn ? rect(px + 14, 133, 40, 12, mode) + t(px + 34, 142, 'street name', 'this', { anchor: 'middle', size: 7.5 }) : '');
      if (a2) s += rect(px - 4 - len(a2) * 0.7, 126, len(a2) * 0.7, 5, mode) + head3(px - len(a2) * 0.7, 131, 'ref') + t(px - 8, 144, a2 + ' ft arm', null, { anchor: 'end', fill: C.ink, bold: true, size: 10 });
      if (strain) s += line('M' + (px + 4) + ' 128 Q200 144 330 128', C.refLine, 1.5) + head3(170, 138, 'ref') + head3(240, 138, 'ref') + rect(326, 120, 8, 76, 'ref');
      if (lum) s += line('M' + px + ' 120 V104 H' + (px - 36), C.thisLine, 2.5) + rect(px - 48, 102, 18, 5, mode);
      s += noteW(14, 54, ['THIS PRICE', (verb === 'installing' ? '' : verb + ' ') + (lumArm ? 'a light arm on a signal pole' + (arms ? ', ' + arms[1] + ' ft' : '') : 'a steel traffic signal pole' + (strain ? ' for signals hung on a span wire' + (paren(sz, /\(TY\s*([A-Z])\)/) ? ', Type ' + paren(sz, /\(TY\s*([A-Z])\)/) : '') : a2 ? ' with two mast arms, ' + a1 + ' and ' + a2 + ' ft' : a1 ? ' with one mast arm, ' + a1 + ' ft' : '')) + ',', words([lum && !lumArm ? 'with a street light on top' : '', ilsn ? 'with a lighted street name sign' : '']).join(' and '), 'signal heads and the foundation are separate items'], 64);
      return frame(unit, 'Traffic signal pole assembly: the pole and mast arms that hold the signal heads.', 'Traffic signal pole', s, measure(unit, ['Each pole assembly.']));
    }
  });

  /* ---------- maintenance (items 700 to 800) ---------- */
  function maintThing(d) {
    let s = d;
    [[/\bREPR\b|\bREP\b/g, 'repair'], [/\bREPLC\b|\bREPL\b/g, 'replace'], [/\bREM\b|\bREMV\b|\bRMV\b/g, 'remove'], [/\bSTL\b/g, 'steel'], [/\bMBR\b|\bMEMB\b/g, 'member'], [/\bCNC\b|\bCONC\b/g, 'concrete'], [/\bCRCK\b/g, 'crack'], [/\bBARR\b/g, 'barrier'], [/\bTERM\b\.?/g, 'terminal'], [/\bSEC\b/g, 'section'], [/\bFND\b/g, 'foundation'], [/\bGDRAIL\b/g, 'guardrail'], [/\bSYS\b/g, 'system'], [/\bANCH\b/g, 'anchor'], [/W\//g, 'with '], [/\bGET\b/g, 'guardrail end treatment'], [/\bSGT\b/g, 'single guardrail terminal'], [/\bTRF\b/g, 'traffic'], [/\bPERM\b/g, 'permanent'], [/\bBRNG\b/g, 'bearing'], [/\bPED\b/g, 'pedestrian']].forEach(function (p) { s = s.replace(p[0], p[1]); });
    return s.toLowerCase().replace(/\s*\/\s*/g, ' / ').replace(/\(\s*/g, '(').replace(/\s+/g, ' ').replace(/\b(tl-\d|cfrp|sej|crcp|jcp)\b/g, function (m) { return m.toUpperCase(); }).trim();
  }
  function areaWords(d) {
    const m = d.match(/(TRACT|AREA|SITE)\s*\(?\s*(\d+)\s*\)?/) || d.match(/\((TRACT|AREA|SITE)\s*(\d+)\)/);
    const loc = /CENTER MEDIAN|CNTR MEDIAN/.test(d) ? 'center medians and main lanes' : /OUTSIDE MAIN/.test(d) ? 'outside of the main lanes' : /FRONTAGE/.test(d) ? 'frontage roads' : /RAMP|RMP/.test(d) ? 'entrance and exit ramps' : /DIRECT CONN/.test(d) ? 'direct connectors' : /SPOT/.test(d) ? 'spot pickups when called' : '';
    return words([loc ? 'on the ' + loc.replace(/^spot.*/, '') : '', /SPOT/.test(d) ? 'spot pickups when called out' : '', m ? 'work ' + m[1].toLowerCase() + ' ' + m[2] + ' on the plans' : '']).map(function (s) { return s.replace(/^on the $/, ''); }).filter(Boolean);
  }
  function cycleLines(unit) {
    const u = String(unit).toUpperCase();
    return u === 'CYC' ? ['One cycle is one full', 'pass over the area.'] : u === 'AC' ? ['Acres covered.'] : u === 'MI' || u === 'LMI' ? ['Miles covered.'] : u === 'MO' ? ['Each month of', 'service.'] : unitLines(unit);
  }
  function roadside(hl) {
    return soilPoly('M12 176 H200 L290 206 H370 V230 H12 Z') + rect(12, 168, 188, 8, 'ref') + line('M200 176 L290 206 H370', hl === 'grass' ? C.thisLine : GREEN, hl === 'grass' ? 5 : 4) + t(100, 196, 'road', 'ref', { anchor: 'middle', size: 9.5 });
  }

  Object.assign(DRAW, {
    'pave-maint': function (unit, sz) {
      const d = sz.text, dep = depthOf(sz), pot = /POTHOLE|EDGE REPAIR|EMERGENCY/.test(d), spall = /SPALL|POLYMER PATCH|BULKING/.test(d), conc = /CRCP|JCP|JTS|EXPANSION|SPALL/.test(d);
      let s = soil(176) + rect(12, 150, 358, 26, 'ref') + t(24, 166, conc ? 'concrete pavement' : 'asphalt pavement', 'ref', { size: 9.5 });
      if (pot) s += path(/SAW/.test(d) ? 'M150 150 V172 H220 V150 Z' : 'M146 150 Q160 174 186 172 Q214 174 226 150 Z', 'this') + (/EDGE/.test(d) ? '' : '');
      else if (spall) s += path('M178 150 V176 M178 150 l-16 0 l8 12 l8 0 l8 -12 Z', 'this');
      else s += line('M186 150 l-4 8 l6 6 l-5 12', C.ink, 1.5) + path('M180 147 h12 l-3 8 h-6 Z', 'this');
      used.this = true;
      const lines = pot ? [/EMERGENCY/.test(d) ? 'calling the crew out for an urgent repair' : /EDGE/.test(d) ? 'repairing a broken pavement edge' : 'pothole repair' + (/SAW/.test(d) ? ', edges saw-cut square first' : ', standard: clean out, fill and compact') + (dep ? ', ' + dep.label + ' deep' : '')]
        : spall ? [/BULKING/.test(d) ? 'aggregate mixed into the patch material to fill deep spots' : /FIBER/.test(d) ? 'fiber reinforced polymer patch material for concrete pavement' : 'repairing a spall (a chipped-out spot) in concrete pavement,', /HYDRAULIC/.test(d) ? 'with fast-setting cement' : /FLEXIBLE/.test(d) ? 'with flexible polymer' : /SEMIRIGID/.test(d) ? 'with semi-rigid polymer' : '']
          : [(/ROUT/.test(d) ? 'routing out and sealing' : 'cleaning and sealing') + ' ' + (/LNGT|LONGT/.test(d) ? 'lengthwise ' : /TRANS/.test(d) ? 'crosswise ' : '') + (/EXPANSION/.test(d) ? 'expansion joints' : /JTS|JT /.test(d) && !/CRCK/.test(d) ? 'joints' : /JT/.test(d) ? 'joints and cracks' : 'cracks') + ',', /RUBBER - ASPHALT|RUBBER-ASPHALT/.test(d) ? 'with rubber-asphalt sealant' : /HOT/.test(d) ? 'with hot-poured rubber sealant' : '', /CRCP/.test(d) ? 'continuously reinforced concrete pavement' : /JCP/.test(d) ? 'jointed concrete pavement' : ''];
      s += noteW(14, 54, ['THIS PRICE'].concat(words(lines)), 64);
      return frame(unit, 'Pavement maintenance: ' + words(lines).join(' ') + '.', pot ? 'Pothole repair' : spall ? 'Spall repair' : 'Crack and joint sealing', s, measure(unit, cycleLines(unit)));
    },
    'roadside-maint': function (unit, sz) {
      const d = sz.text, kind = /GRAFFITI/.test(d) ? 'graffiti' : /JANITORIAL|PICNIC/.test(d) && !/MOW|PRUN/.test(d) ? 'picnic' : /MOW|GROUNDS/.test(d) ? 'mow' : /HERBICIDE|BROADCAST|WICK|PAVEMENT EDGES/.test(d) ? 'spray' : /LITTER/.test(d) ? 'litter' : /DEBRIS/.test(d) ? 'debris' : /SWEEP|CLEAN/.test(d) ? 'sweep' : 'landscape';
      let s, name, lines;
      if (kind === 'graffiti') { s = soil(200) + rect(40, 100, 280, 100, 'ref') + line('M70 150 q20 -30 40 0 t40 0 t40 0', C.ink, 3) + rect(210, 116, 90, 68, 'this'); name = 'Graffiti'; lines = [/ANTI/.test(d) ? 'anti-graffiti coating that lets paint wash off' + (/TY (I+)/.test(d) ? ', Type ' + /TY (I+)/.exec(d)[1] : '') : 'removing graffiti' + (/WATER BLAST/.test(d) ? ' by water blasting' : /ABRASIVE|BLAST/.test(d) ? ' by blast cleaning' : /PAINTING/.test(d) ? ' by painting over it' : /CHEMICAL/.test(d) ? ' with chemical cleaner' : '')]; }
      else if (kind === 'picnic') { s = soil(196) + rect(120, 164, 90, 6, 'this') + rect(110, 180, 110, 5, 'this') + line('M135 170 L125 196 M195 170 L205 196', C.thisLine, 3) + rect(260, 166, 22, 30, 'this') + treeShape(60, 196, 0.9, 'ref'); name = 'Picnic area upkeep'; lines = ['cleaning the picnic area: trash, tables and restrooms'].concat(areaWords(d)); }
      else {
        s = roadside(kind === 'mow' || kind === 'landscape' ? 'grass' : '');
        if (kind === 'mow') s += rect(300, 186, 36, 14, 'this', 'rx="3"') + '<circle cx="308" cy="204" r="6" fill="' + C.thisLine + '"/><circle cx="330" cy="204" r="6" fill="' + C.thisLine + '"/>';
        if (kind === 'spray') s += truck(120, 166) + sprayFan(208, 160, 40, 26);
        if (kind === 'litter') s += [[236, 182], [262, 192], [310, 200], [338, 200]].map(function (p) { return circle(p[0], p[1], 7, 'this'); }).join('');
        if (kind === 'debris') s += [[40, 164], [70, 165], [96, 163]].map(function (p) { return rect(p[0], p[1], 12, 5, 'this'); }).join('') + truck(130, 166);
        if (kind === 'sweep') s += rect(60, 142, 70, 22, 'this', 'rx="4"') + circle(72, 164, 7, 'this') + '<circle cx="118" cy="166" r="6" fill="' + C.thisLine + '"/>' + arrow(140, 154, 176, 154);
        if (kind === 'landscape') s += treeShape(250, 190, 0.5, 'this') + treeShape(320, 204, 0.4, 'this');
        name = { mow: 'Mowing', spray: 'Herbicide treatment', litter: 'Litter removal', debris: 'Debris removal', sweep: 'Cleaning and sweeping', landscape: 'Landscape maintenance' }[kind];
        const what = kind === 'mow' ? (/STRIP/.test(d) ? 'strip mowing: one mower width along the pavement edge' : /SPOT/.test(d) ? 'spot mowing where called for' : /PRUN|LEAF/.test(d) ? 'pruning and leaf pickup' : /TRIM/.test(d) ? 'mowing, trimming and edging' : 'full-width mowing of the right of way')
          : kind === 'spray' ? (/WICK/.test(d) ? 'wiping herbicide on to weeds' : /PAVEMENT EDGES/.test(d) ? 'spraying weeds along pavement edges and around structures' : 'spraying herbicide over the area') : kind === 'litter' ? 'picking up litter and hauling it off' : kind === 'debris' ? 'picking up debris from the road and hauling it off' : kind === 'sweep' ? 'sweeping the pavement and cleaning up' : maintThing(d);
        lines = [what].concat(areaWords(d));
      }
      s += noteW(14, 54, ['THIS PRICE'].concat(words(lines)), 64);
      return frame(unit, name + ': ' + words(lines).join(', ') + '.', name, s, measure(unit, cycleLines(unit)));
    },
    'tree-work': function (unit, sz) {
      const d = sz.text, m = d.match(/(\d+)"\s*-\s*(\d+)"/), stump = /STUMP/.test(d), trim = /TRIM|BRUSH/.test(d);
      const s = soil(196) + (stump ? rect(140, 180, 40, 16, 'gone') + cross(134, 174, 52, 26) : treeShape(160, 196, 1.2, trim ? 'ref' : 'gone') + (trim ? line('M196 110 l30 -12 M200 130 l32 0', C.thisLine, 3) : cross(110, 80, 100, 116))) + truck(260, 194) +
        noteW(14, 54, ['THIS PRICE', stump ? 'grinding out or removing a stump' + (/12/.test(d) ? ' more than 12 in across' : '') : trim ? 'trimming trees and clearing brush' + (/CHANNEL/.test(d) ? ' along channels' : '') : 'cutting down and hauling off one tree' + (m ? ', trunk ' + m[1] + ' to ' + m[2] + ' in across' : '')], 64);
      return frame(unit, 'Tree and brush removal.', stump ? 'Stump removal' : trim ? 'Tree trimming' : 'Tree removal', s, measure(unit, cycleLines(unit)));
    },
    'drain-clean': function (unit, sz) {
      const d = sz.text, ditch = /DITCH/.test(d), box = /BOX CULV/.test(d), inlet = /INLET|BASKET|DOWNSPOUT|SLOTTED/.test(d), sep = /SEPTIC/.test(d), pump = /PUMP/.test(d);
      const pm = d.match(/\((?:<\s*)?(\d+)"?\s*-?\s*(\d+)?"?\s*DIA\)/), bm = d.match(/\((?:<\s*)?(\d+)\s*-?\s*<?\s*(\d+)?\s*SF\)/), small = /</.test(d) && !/-/.test(d.split('(').pop());
      let s;
      if (ditch) s = soilPoly('M12 120 H90 L160 196 H220 L290 120 H370 V230 H12 Z') + path('M146 180 L160 196 H220 L234 180 Z', 'this') + line('M96 120 L164 192 H216 L284 120', C.refLine, 1.5, '5 4') + t(190, 174, 'silt removed', 'this', { anchor: 'middle', size: 9.5 });
      else s = soil(110) + (box ? rect(120, 140, 100, 60, 'ref') + rect(124, 180, 92, 16, 'this') : inlet ? rect(140, 110, 60, 90, 'ref') + rect(144, 176, 52, 20, 'this') : circle(170, 164, 36, 'ref') + path('M140 184 Q170 204 200 184 Q170 196 140 184 Z', 'this') + path('M139 182 A36 36 0 0 0 201 182 Z', 'this')) + truck(270, 108);
      used.this = true;
      const lines = [ditch ? 'cleaning out a ditch and reshaping it to drain' + (/IN PLACE/.test(d) ? ', measured in place' : /VEHICLE/.test(d) ? ', measured in the truck' : '') : sep ? 'pumping out and maintaining septic tanks' : pump ? 'cleaning a pump station' : 'cleaning out ' + (box ? 'a box culvert storm sewer' + (bm ? (small ? ', opening under ' + bm[1] : ', opening ' + bm[1] + ' to under ' + (bm[2] || '')) + ' sq ft' : '') : inlet ? (/SLOTTED/.test(d) ? 'a slotted drain' : /DOWNSPOUT/.test(d) ? 'a downspout' : /BASKET/.test(d) ? 'an inlet basket and its pipe' : 'a drain inlet') : 'a storm sewer pipe' + (pm ? (pm[2] ? ', ' + pm[1] + ' to ' + pm[2] : ', under ' + pm[1]) + ' in across' : '')) + ',', ditch || sep || pump ? '' : 'silt and trash removed and hauled off'];
      s += noteW(14, 54, ['THIS PRICE'].concat(words(lines)), 64);
      return frame(unit, 'Drainage cleaning: ' + words(lines).join(' ') + '.', ditch ? 'Ditch cleaning' : 'Drainage cleaning', s, measure(unit, cycleLines(unit)));
    },
    'rail-repair': function (unit, sz) {
      const d = sz.text, cable = /CABLE|TL-|NU-CABLE|GIBRALTAR|BRIFEN|TRINITY|VALTIR/.test(d) && !/SGT/.test(d), att = /SMTC|QUAD|REACT|TAU|TRACC|DELTA|MATT|ATTENUATOR|SCI|CAT|BEAT|NARROW|WIDE|ABSORB|HEART|TRITON|\(N\)|\(W\)/.test(d) && !cable, ctb = /TRF BARR/.test(d), post = /POST/.test(d);
      const verb = /^REMOVE|\(REMOVAL\)|REMV CONC/.test(d) ? 'removing' : /REPLACE|REPL|REPLC/.test(d) ? 'replacing' : /NEW/.test(d) ? 'installing' : 'repairing', mode = verb === 'removing' ? 'gone' : 'this';
      let s = soil(190) + rect(12, 180, 358, 10, 'ref'), name;
      if (att && !ctb) { s += barrierShape(300, 180, 'ss', 'ref', 1) + [0, 1, 2, 3, 4].map(function (i) { return rect(110 + i * 34, 146, 30, 34, i < 2 || mode === 'gone' || /^REPLACE/.test(d) ? mode : 'ref', 'rx="3"'); }).join('') + arrow(40, 164, 96, 164, C.refLine); name = 'Crash cushion repair'; }
      else if (ctb) { s += barrierShape(150, 180, /F SHAPE/.test(d) ? 'f' : 'ss', 'ref', 1.2) + path('M140 150 l18 -6 l6 16 l-20 8 Z', 'this') + t(150, 206, 'end view', 'ref', { anchor: 'middle', size: 9.5 }); name = 'Concrete barrier repair'; }
      else if (cable) { s += posts(60, 300, 6, 132, 190, post ? mode : 'ref', 2.5) + [142, 152, 162, 172].map(function (y) { return line('M40 ' + y + ' H320', post ? C.refLine : C.thisLine, 1.8); }).join(''); used.this = true; name = /FENCE/.test(d) ? 'Post and cable fence' : 'Cable barrier repair'; }
      else { s += posts(60, 300, 5, 150, 190, post || /BLOCKOUT/.test(d) ? 'ref' : 'ref') + wBeam(40, 320, 146, 'ref') + (post || /BLOCKOUT|FND/.test(d) ? rect(176, 150, 8, 40, mode) : wBeam(120, 240, 146, mode)); name = /T\d|PED RAIL|STEEL RAIL|STL PIPE/.test(d) ? 'Metal rail repair' : 'Guard fence repair'; }
      const tl = paren(sz, /\((TL-\d)\)/);
      const inner = (paren(sz, /\(([^)]+)\)/) || '').replace(/^TY\s*/, 'Type ').replace(/\s*-\s*/g, '-'), tail = d.replace(/^[^)]*\)/, '').replace(/[()]/g, ' ').trim().toLowerCase();
      const what = att && !ctb ? (/OBJECT MARKER/.test(d) ? 'the object marker on a crash cushion' : 'a crash cushion (attenuator)' + (inner ? ', model ' + inner : '') + (tail ? ', ' + tail : ''))
        : ctb ? 'permanent concrete traffic barrier, ' + (/F SHAPE/.test(d) ? 'F-shape' : 'single-slope') : name === 'Metal rail repair' ? 'metal bridge rail' + (inner ? ', ' + inner : '') : maintThing(d.replace(/^(REPLACE|REPAIR|REMOVE|REPL|REPR OR REPLC)\s*/, '')).replace(/^\((.*)\)$/, '$1');
      s += noteW(14, 54, ['THIS PRICE', verb + (att || ctb || name === 'Metal rail repair' ? ' ' : ': ') + what + ',', cable && !/FENCE/.test(d) ? 'part of a cable barrier' + (tl ? ', crash test level ' + tl : '') : '', verb === 'removing' ? 'taken out and hauled off' : verb === 'installing' ? 'furnished and installed' : 'damaged parts removed, new parts installed'], 64);
      return frame(unit, name + ': ' + verb + ' ' + maintThing(d) + '.', name, s, measure(unit, unitLines(unit, 'repaired')));
    },
    'lane-closure': function (unit, sz) {
      const d = sz.text, ty = paren(sz, /\(TYP\s*(\d+)\)/);
      let s = '<rect x="12" y="110" width="358" height="90" fill="#6f7782"/>' + line('M12 155 H370', MARK.W, 2, '14 10');
      [60, 90, 120, 150, 180].forEach(function (x, i) { s += '<circle cx="' + x + '" cy="' + (192 - i * 9) + '" r="4.5" fill="#f08a24" stroke="#22282f"/>'; });
      [210, 240, 270, 300, 330].forEach(function (x) { s += '<circle cx="' + x + '" cy="156" r="4.5" fill="#f08a24" stroke="#22282f"/>'; });
      s += '<rect x="196" y="170" width="44" height="22" fill="#22282f" stroke="' + C.thisLine + '" stroke-width="2"/>' + line('M232 181 H206 M214 175 l-8 6 l8 6', MARK.Y, 3) + t(300, 184, 'closed lane', null, { anchor: 'middle', fill: MARK.W, size: 10 }) + arrow(30, 132, 90, 132, MARK.W);
      used.this = true;
      s += noteW(14, 54, ['THIS PRICE', 'closing a lane for maintenance work' + (ty ? ', layout type ' + ty + ' on the plans' : '') + ',', /SETUP/.test(d) ? 'setting up and taking down the closure, each time' : /HOURLY/.test(d) ? 'paid by the hour the closure is in place' : /MAINT/.test(d) ? 'keeping the closure in place and in good order' : ''], 64);
      return frame(unit, 'Lane closure for maintenance work.', 'Lane closure', s, measure(unit, unit === 'HR' ? ['Hours the closure', 'is in place.'] : ['Each closure.']));
    },
    'work-days': function (unit, sz) {
      const m = sz.text.match(/MILESTONE\s*(\d+)/);
      let s = rect(100, 104, 170, 104, 'this', 'rx="6"') + '<rect x="100" y="104" width="170" height="24" rx="6" fill="' + C.thisLine + '"/>';
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) s += rect(112 + c * 25, 136 + r * 22, 18, 16, 'ref', 'rx="2"');
      s += noteW(14, 54, ['THIS PRICE', 'contract time: the number of working days the bidder promises' + (m ? ' for milestone ' + m[1] : ' for the whole job') + ',', 'each day is given a dollar value when bids are compared'], 64);
      return frame(unit, 'Working days bid as part of the contract.', 'Working days', s, measure(unit, ['Dollars per day.']));
    }
  });

  /* ---------- special-specification items (four-digit item numbers) ---------- */
  function plainThing(d) {
    let s = d;
    [[/\(DEL\)|\(PICK ?UP\)|\(EXP\)|\((?:SITE|ST|S)\s*\d+\)|\bSITE\s*\d+\b/g, ' '], [/\bWTR\b/g, 'water'], [/\bSWR\b/g, 'sewer'], [/\bSAN\b/g, 'sanitary'], [/\bMH\b/g, 'manhole'], [/\bWL\b/g, 'water line'], [/\bWW\b/g, 'wastewater'], [/\bCOMPL\b/g, 'complete'], [/F&I|FURN&INST|FURN & INST/g, 'furnish and install'], [/EX&BF/g, 'excavation and backfill'], [/\bINSTL\b|\bINS\b/g, 'install'], [/REM\/REPL|REMV\/INSTL/g, 'remove and replace'], [/\bREPL\b|\bRPL\b/g, 'replace'], [/\bREM\b|\bRMV\b/g, 'remove'], [/\bABND\b/g, 'abandon'], [/\bDISP\b/g, 'dispose'], [/\bEXIST\b|\bEX\b/g, 'existing'], [/\bPROP\b/g, 'proposed'], [/\bSTL\b/g, 'steel'], [/\bCONC\b/g, 'concrete'], [/\bASSY\b|\bASM\b|\bASSM\b/g, 'assembly'], [/\bSYS\b/g, 'system'], [/\bFO\b/g, 'fiber optic'], [/\bCBL\b/g, 'cable'], [/\bSMF\b/g, 'single-mode fibers'], [/\bMNT\b/g, 'mounted'], [/\bCAB\b/g, 'cabinet'], [/\bTEMP\b/g, 'temporary'], [/\bAGGR\b/g, 'aggregate'], [/\bFL BS\b/g, 'flexible base'], [/\bLRA\b/g, 'limestone rock asphalt'], [/\bSOD CHLORIDE\b/g, 'sodium chloride'], [/\bHYD\b/g, 'hydrant'], [/\bDIA\b/g, 'diameter'], [/\bPNT\b/g, 'paint'], [/\bPREP\b/g, 'prepare'], [/\bSTRMWTR\b/g, 'stormwater'], [/\bTREAT\b/g, 'treatment'], [/\bPAV MRK\b/g, 'pavement marking'], [/\bW\/\s*/g, 'with ']].forEach(function (p) { s = s.replace(p[0], p[1]); });
    return s.replace(/([A-Za-z0-9"'])\(/g, '$1 (').replace(/\)([A-Za-z0-9])/g, ') $1').toLowerCase().replace(/\b[a-z]{1,4}-\d+[a-z]*\b/g, function (m) { return m.toUpperCase(); }).replace(/\b(pvc|hdpe|di|c900|sdr|cctv|vivds|its|dms|led|awwa|hma|acp|pg|ty|gr|frp|css|ngp|acsr|rvsd|sgt|ctb|lra)\b/g, function (m) { return m.toUpperCase(); }).replace(/\bTY\b/g, 'Type').replace(/\bGR\b/g, 'Grade').replace(/\s+/g, ' ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').replace(/\s+,/g, ',').trim();
  }
  function siteOf(d) { const m = d.match(/\((?:SITE|ST|S)\s*(\d+)\)|\bSITE\s*(\d+)\b|\(ST(\d+)\)/); return m ? (m[1] || m[2] || m[3]) : ''; }

  Object.assign(DRAW, {
    'material-supply': function (unit, sz) {
      const d = sz.text, u = String(unit).toUpperCase(), pick = /PICK ?UP/.test(d), site = siteOf(d), liquid = u === 'GAL' || /BRINE|EMULS|RC-|MC-|CSS|CMS|CRS|HFRS|AC-\d|SS-1|PAINT/.test(d) && u !== 'TON', loose = !liquid && (u === 'TON' || u === 'CY');
      const nm = /SALT|CHLORIDE/.test(d) && !/BRINE/.test(d) ? 'road salt for snow and ice' : /BRINE/.test(d) ? 'salt brine for snow and ice' : /^AGGR/.test(d) ? 'aggregate (crushed stone)' : /^FL BS/.test(d) ? 'flexible base material' : /^LRA/.test(d) ? 'limestone rock asphalt' : /RIPRAP/.test(d) ? 'stone riprap' : /HMA|ACP|SP MIX|PATCH/.test(d) ? 'asphalt mix' : /CEMENT/.test(d) ? 'cement' : /PAINT|BEADS/.test(d) ? 'traffic paint or beads' : /^(RC|MC|CSS|CMS|CRS|HFRS|AC|SS|AE)-/.test(d) ? 'liquid asphalt' : 'materials';
      let s = soil(196);
      if (loose) s += path('M60 196 L120 130 L180 196 Z', 'this') + path('M150 196 L190 152 L230 196 Z', 'this');
      else if (liquid) s += rect(70, 120, 90, 76, 'this', 'rx="12"') + line('M70 150 H160', C.thisLine, 1.2) + rect(106, 108, 18, 12, 'this');
      else s += rect(64, 150, 50, 40, 'this') + rect(118, 150, 50, 40, 'this') + rect(90, 110, 50, 40, 'this') + rect(56, 190, 120, 6, 'ref');
      s += truck(270, 194) + (pick ? arrow(250, 170, 200, 170, C.refLine) + t(300, 160, "State's truck", 'ref', { anchor: 'middle', size: 9.5 }) : arrow(250, 170, 210, 170, C.refLine) + t(300, 160, "supplier's truck", 'ref', { anchor: 'middle', size: 9.5 })) + t(120, 216, pick ? "supplier's plant or yard" : 'State maintenance yard' + (site ? ', site ' + site : ''), 'ref', { anchor: 'middle', size: 9.5 });
      s += noteW(14, 54, ['THIS PRICE', 'supplying ' + nm + ': ' + plainThing(d) + ',', pick ? 'the State picks it up from the supplier' : 'delivered by the supplier' + (site ? ' to site ' + site + ' on the plans' : ''), 'material only, State crews place it'], 64);
      return frame(unit, 'Material supply: ' + nm + ', ' + (pick ? 'picked up by the State' : 'delivered') + '.', 'Material supply', s, measure(unit, u === 'TON' ? ['Tons supplied.'] : u === 'GAL' ? ['Gallons supplied.'] : u === 'CY' ? ['Cubic yards supplied.'] : ['Quantity supplied.']));
    },
    'utility-line': function (unit, sz) {
      const d = sz.text, dm = d.match(/(\d+(?:\.\d+)?)\s*(?:"|''|-?\s*IN\b|-INCH)/), dia = dm ? Number(dm[1]) : null, gone = /REMOV|ABND|ABANDON|RMV|DECOMMISSION|CUT\/PLUG|SALVAGE/.test(d), mode = gone ? 'gone' : 'this';
      const line_ = /GAS|NGP/.test(d) ? 'gas line' : /SWR|SEWER|\bSAN\b|\bWW\b|WASTEWATER|\bSS\b|SSP/.test(d) ? 'sanitary sewer' : /STRM|STORM/.test(d) ? 'storm drainage' : /ACSR|POLE|GUY|CONDUCTOR|CROSSARM|DEADEND|TRANSFORMER|PRIMARY|SECONDARY/.test(d) ? 'electric line' : 'water line';
      const what = /HYDRANT/.test(d) ? 'hydrant' : /VALVE/.test(d) ? 'valve' : /MANHOLE|\bMH\b/.test(d) ? 'manhole' : /CASING/.test(d) ? 'casing' : /METER|SERVICE/.test(d) ? 'service' : /\bTEE\b|BEND|FITTING|SLEEVE|REDUCER|WET CONN|TIE/.test(d) ? 'fitting' : /TEST|INSPECTION|CCTV|TELEVISION/.test(d) ? 'test' : line_ === 'electric line' ? 'pole' : 'pipe';
      const r = Math.max(7, Math.min(26, (dia || 8) * 0.9));
      let s = soil(96, 12, 206) + rect(12, 86, 194, 10, 'ref');
      if (what === 'pole') s = soil(196, 12, 206) + rect(107, 70, 6, 126, mode) + rect(80, 80, 60, 5, mode) + line('M14 84 Q60 96 80 82 M140 82 Q170 96 204 84', C.refLine, 1.5);
      else if (what === 'manhole') s += manholeShape(110, 96, 204, mode);
      else {
        s += path('M84 96 L92 204 H128 L136 96 Z', 'ref', 'fill-opacity="0.5"') + (what === 'casing' ? circle(110, 176, r + 7, mode) : '') + circle(110, 176, r, what === 'pipe' || what === 'casing' || what === 'test' ? mode : 'ref');
        if (what === 'valve') s += rect(104, 96, 12, 80 - r, mode) + rect(98, 90, 24, 8, mode);
        if (what === 'hydrant') s += rect(104, 60, 12, 116 - r, mode) + rect(98, 60, 24, 10, mode, 'rx="4"') + rect(116, 78, 10, 8, mode);
        if (what === 'service') s += line('M110 ' + (176 - r) + ' V120 H170', C.thisLine, 3) + rect(164, 96, 24, 18, mode);
        if (what === 'fitting') s += rect(100, 168, 20, 16, mode);
        if (dia) s += t(110 + r + 12, 180, dia + ' in', null, { fill: C.ink, bold: true, size: 10 });
      }
      if (gone && what !== 'pole') s += cross(84, 150, 52, 52);
      used.this = true;
      const mat = /PVC/.test(d) ? 'PVC plastic' : /DUCTILE|\bDI\b|\bDIP\b/.test(d) ? 'ductile iron' : /HDPE/.test(d) ? 'HDPE plastic' : /\bFRP\b/.test(d) ? 'fiberglass' : /STEEL|STL/.test(d) ? 'steel' : /CONC|RCP/.test(d) ? 'concrete' : '';
      s += noteW(214, 56, ['THIS PRICE', line_ + ' work: ' + plainThing(d) + ',', mat && (what === 'pipe' || what === 'casing') ? mat + ' pipe' : '', /BORE|AUG|JACK|TUN/.test(d) ? 'installed by boring, no open trench' : /OPEN CUT/.test(d) ? 'laid in an open trench' : '', 'utility work built as part of the highway job'], 28);
      return frame(unit, 'Utility work (' + line_ + '): ' + plainThing(d) + '.', 'Utility work: ' + line_, s, measure(unit, unitLines(unit, gone ? 'removed' : 'installed')));
    },
    'vessel-work': function (unit, sz) {
      const d = sz.text, landing = /LDG|LANDING|DOLPHIN|RAMP|BULKHEAD|BREASTING|FENDER|SHEAV|BUS SHELTER/.test(d) && !/DRY DOCK/.test(d), dock = /DRY DOCK/.test(d);
      let s = '<rect x="12" y="184" width="358" height="46" fill="#cfe1f2"/>' + line('M12 184 H370', C.thisLine, 1.2, '8 5');
      if (landing) s += rect(12, 170, 90, 60, 'ref') + path('M102 172 L170 182 V188 L102 180 Z', 'this') + rect(190, 130, 12, 100, 'this') + rect(214, 140, 12, 90, 'this') + path('M250 170 H350 L338 196 H262 Z', 'ref') + rect(280, 150, 44, 20, 'ref');
      else s += path('M70 160 H310 L290 204 H90 Z', 'this') + rect(120, 136, 140, 24, 'this') + rect(170, 114, 44, 22, 'this') + (dock ? rect(60, 206, 260, 8, 'ref') + line('M100 204 V214 M190 204 V214 M280 204 V214', C.refLine, 4) + t(190, 226, 'lifted out of the water on a dry dock', 'ref', { anchor: 'middle', size: 9.5 }) : '');
      s += noteW(14, 54, ['THIS PRICE', (landing ? 'ferry landing work: ' : 'ferry boat work: ') + plainThing(d) + ',', landing ? 'repairs to the ramps, pilings and equipment where the ferry docks' : dock ? 'hauling the ferry out for inspection and repair' : 'shipyard maintenance on a State ferry'], 64);
      return frame(unit, (landing ? 'Ferry landing work: ' : 'Ferry boat work: ') + plainThing(d) + '.', landing ? 'Ferry landing' : 'Ferry boat', s, measure(unit, unitLines(unit)));
    },
    'its-device': function (unit, sz) {
      const d = sz.text, verb = elecVerb(sz), mode = verb === 'removing' ? 'gone' : 'this', dms = /DMS|MESSAGE SIGN|\bSIGNS?\b/.test(d), h = d.match(/\((\d+)\s*FT\)/);
      const hl = /POLE/.test(d) && !/CAB/.test(d) ? 'pole' : /CAB|SWITCH|SERVER|PROSR|PROCESSOR|MODEM|ETHERNET|PANEL|ENCLOSURE|UPS|CONTROLLER/.test(d) ? 'cab' : /CCTV|CAM|VIVDS|VIDEO/.test(d) ? 'cam' : /RADIO|RADAR|RVSD|BLUETOOTH|ANTENNA|SENSOR|READER|DETECT/.test(d) ? 'radio' : dms ? 'dms' : 'all';
      const m = function (p) { return hl === p || hl === 'all' ? mode : 'ref'; };
      let s = soil(196, 12, 206) + rect(107, 70, 6, 126, m('pole')) + rect(113, 130, 26, 36, m('cab')) + path('M113 74 h22 l8 6 v8 h-30 Z', m('cam')) + path('M107 92 l-22 -8 v20 Z', m('radio')) + (dms ? rect(60, 44, 100, 30, m('dms')) + t(110, 63, 'MESSAGE', m('dms'), { anchor: 'middle', bold: true, size: 9 }) : '') + (h ? vdim(60, 70, 196, h[1] + ' ft', C.ink, 'left') : '');
      if (mode === 'gone') s += cross(70, 60, 80, 136);
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', verb + ': ' + plainThing(elecThing(d).toUpperCase()) + ',', 'part of the traffic monitoring and communication system (ITS): cameras, sensors, message signs and their network'], 28);
      return frame(unit, 'ITS equipment: ' + verb + ' ' + elecThing(d) + '.', 'Traffic technology (ITS)', s, measure(unit, unitLines(unit)));
    },
    'special-item': function (unit, sz) {
      const d = sz.text;
      let s = rect(30, 110, 110, 112, 'this', 'rx="4"') + line('M44 132 H126 M44 148 H126 M44 164 H126 M44 180 H104', C.thisLine, 2) + path('M118 110 l22 22 h-22 Z', 'ref') + t(85, 208, 'special spec', 'this', { anchor: 'middle', bold: true, size: 9.5 });
      s += noteW(160, 124, ['THIS PRICE', plainThing(d)], 36) + noteW(14, 54, ['SPECIAL ITEM', 'written for particular projects, so there is no standard drawing. What the price covers is set out in that project\'s special specification.'], 64, 'ref');
      return frame(unit, 'Special specification item: ' + plainThing(d) + '.', 'Special-specification item', s, measure(unit, unitLines(unit)));
    }
  });

  /* ---------- special specifications that have no standard item to borrow a picture from ----------
     Rail track, overhead train power (catenary), tunnels, ground and structure monitoring,
     snow and ice control, building care. Each picture highlights the part the description names. */
  function gone(d) { return /^(REMOV|REMOVE|DEMO|DEMOLITION|TRACK DEMO|ABANDON)/.test(d) || /\(REMOVE\)|\bREMOVED\b/.test(d); }
  function pick(d, list, dflt) { for (let i = 0; i < list.length; i++) if (new RegExp(list[i][0]).test(d)) return list[i][1]; return dflt; }
  Object.assign(DRAW, {
    'rail-track': function (unit, sz) {
      const d = sz.text, off = gone(d);
      const part = pick(d, [['TURNOUT|POTO|HTTO|SWITCH|DERAIL|FROG', 'turnout'], ['SHUNT|RELAY|RECTIFIER|\\bRACKS?\\b|\\bBOND|PREDICTOR|INSULATED|FIELD WIRING|SOFTWARE|FACTORY|FIELD SUPPORT|SIGNAL', 'signal'],
        ['XING|CROSSING|HEADER', 'crossing'], ['SUB-BALLAST|SUBBALLAST', 'sub'], ['BALLAST', 'ballast'], ['TIE', 'tie'], ['\\bRAILS?\\b|136#|112#|CWR|PLATE|BLOCK|GUARDRAIL', 'rail'], ['DIRECT FIXATION', 'slab']], 'all');
      const m = function (k) { return part === 'all' || part === k || (part === 'slab' && k === 'ballast') ? (off ? 'gone' : 'this') : 'ref'; };
      let s = soil(186, 12, 206);
      if (part === 'turnout') {
        // plan view: straight track with a branch peeling off at the switch
        s = '<rect x="12" y="60" width="194" height="150" fill="' + C.soil + '"/>' +
          rect(20, 108, 180, 34, 'ref', 'fill-opacity="0.5"') + line('M20 116 H200 M20 134 H200', C.refLine, 3) +
          path('M70 116 Q130 112 200 72 L200 82 Q132 124 70 124 Z', m('turnout')) + line('M70 134 Q140 130 200 90', C.thisLine, 3) +
          t(76, 156, 'switch points', 'this', { size: 9.5 }) + t(150, 70, 'diverging track', 'ref', { anchor: 'middle', size: 9.5 }) + t(24, 102, 'main track (top view)', 'ref', { size: 9.5 });
      } else {
        const slab = part === 'slab';
        s += (slab ? rect(36, 152, 148, 34, m('ballast')) : path('M30 186 L52 150 H168 L190 186 Z', m('ballast'))) +
          rect(22, 186, 176, 10, m('sub')) + rect(50, 142, 120, 9, m('tie')) +
          path('M76 142 v-4 h4 v-10 h-3 v-3 h10 v3 h-3 v10 h4 v4 Z', m('rail')) + path('M136 142 v-4 h4 v-10 h-3 v-3 h10 v3 h-3 v10 h4 v4 Z', m('rail')) +
          t(110, 172, slab ? 'concrete slab' : 'ballast (crushed rock)', slab || part === 'ballast' ? 'this' : 'ref', { anchor: 'middle', size: 9.5 }) +
          t(110, 205, 'sub-ballast', part === 'sub' ? 'this' : 'ref', { anchor: 'middle', size: 9 }) + t(110, 120, 'rails on ties', part === 'rail' || part === 'tie' ? 'this' : 'ref', { anchor: 'middle', size: 9.5 });
        if (part === 'crossing') s += rect(52, 132, 116, 10, 'this') + rect(12, 132, 40, 10, 'ref') + rect(168, 132, 38, 10, 'ref') + t(24, 126, 'road', 'ref', { size: 9.5 });
        if (part === 'signal') s += rect(16, 96, 30, 54, 'this', 'rx="2"') + line('M46 140 Q62 136 80 132', C.thisLine, 1.8) + t(31, 90, 'signal case', 'this', { anchor: 'middle', size: 9.5 });
      }
      if (off) s += cross(40, 120, 140, 70);
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', plainThing(d) + ',', 'railroad work: rails, ties, ballast, switches or their signals, built as part of the project'], 28);
      return frame(unit, 'Railroad track work: ' + plainThing(d) + '.', part === 'turnout' ? 'Top view of a track switch' : 'Section across the track', s, measure(unit, unitLines(unit, off ? 'removed' : 'installed')));
    },
    catenary: function (unit, sz) {
      const d = sz.text, off = gone(d);
      const power = /X-ARM|CROSS ?ARM|PH TAKE|PH\(3\)|PH TRANSF|TRIPLEX|CUTOUT|POWER DISTRIBUTION|TRANSF/.test(d);
      const part = pick(d, [['POLE|FOUNDATION|STRUCT', 'pole'], ['CONTACT WIRE', 'contact'], ['HANGER', 'hanger'], ['INSULATOR', 'insulator'], ['COUNTERWEIGHT|ANCHOR|GUY|TERMINATION', 'anchor'], ['JUMPER', 'jumper'], ['MESSENGER', 'messenger']], 'all');
      const m = function (k) { return part === 'all' || part === k ? (off ? 'gone' : 'this') : 'ref'; };
      let s = soil(196, 12, 206) + rect(50, 46, 8, 150, m('pole'));
      if (power) {
        s += rect(26, 56, 56, 6, part === 'all' ? m('all') : 'this') + circle(30, 54, 3, 'this') + circle(54, 50, 3, 'this') + circle(78, 54, 3, 'this') +
          line('M30 54 Q120 74 206 58 M54 50 Q130 68 206 50 M78 54 Q140 74 206 66', C.thisLine, 1.6) + t(130, 104, 'power line on a crossarm', 'this', { anchor: 'middle', size: 9.5 });
      } else {
        s += rect(58, 62, 70, 5, m('pole')) + line('M58 56 L128 62', C.refLine, 1.5) +
          line('M20 70 Q74 92 128 70 Q168 92 206 70', part === 'messenger' || part === 'all' ? C.thisLine : C.refLine, 2) +
          line('M20 110 H206', part === 'contact' || part === 'all' ? C.thisLine : C.refLine, 2.5) +
          line('M40 80 V110 M64 86 V110 M94 84 V110 M150 80 V110 M176 84 V110', part === 'hanger' || part === 'all' ? C.thisLine : C.refLine, 1.2) +
          rect(122, 64, 12, 8, m('insulator'), 'rx="2"') +
          (part === 'anchor' ? line('M54 60 L22 196', C.thisLine, 2) + rect(14, 150, 14, 26, 'this') : '') +
          (part === 'jumper' ? line('M150 80 Q160 100 170 110', C.thisLine, 2) : '') +
          path('M150 112 l-14 18 h28 Z', 'ref', 'fill="none"') + rect(118, 130, 72, 30, 'ref', 'rx="4"') + t(154, 150, 'train', 'ref', { anchor: 'middle', size: 9.5 }) +
          t(66, 124, 'contact wire', part === 'contact' ? 'this' : 'ref', { size: 9 });
      }
      if (off) s += cross(30, 46, 100, 150);
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', plainThing(d) + ',', power ? 'overhead electric power line work' : 'overhead wires that power the trains (catenary) and the poles that hold them'], 28);
      return frame(unit, 'Overhead power for rail: ' + plainThing(d) + '.', power ? 'Overhead power line' : 'Overhead train wires (catenary)', s, measure(unit, unitLines(unit, off ? 'removed' : 'installed')));
    },
    tunnel: function (unit, sz) {
      const d = sz.text;
      const part = pick(d, [['GROUT', 'grout'], ['PROBE', 'probe'], ['ROCK DOWEL|SHOTCRETE', 'dowel'], ['\\(SHAFT\\)|SHAFT INV|SFT INV|\\(LAUNCH\\)|SHAFT', 'shaft'], ['ADIT', 'adit'], ['SUPP OF EXCAV', 'support'], ['GASSY|STOPPAGE', 'all']], 'ring');
      const m = function (k) { return part === k || part === 'all' ? 'this' : 'ref'; };
      let s = soil(56, 12, 206, 232) + t(16, 50, 'ground', 'ref', { size: 9.5 });
      s += rect(26, 56, 34, 150, part === 'shaft' || part === 'support' ? 'this' : 'ref') + t(43, 216, 'shaft', part === 'shaft' || part === 'support' ? 'this' : 'ref', { anchor: 'middle', size: 9 });
      s += circle(140, 150, 40, part === 'grout' ? 'this' : 'ref', part === 'grout' ? '' : 'fill="' + C.soil + '"') + circle(140, 150, 34, m('ring'), 'stroke-width="5" fill="' + C.white + '"');
      s += line('M106 150 h68 M140 116 v68 M116 126 l48 48 M164 126 l-48 48', part === 'ring' ? C.thisLine : C.refLine, 1);
      if (part === 'dowel') s += line('M140 110 v-20 M112 120 l-14 -14 M168 120 l14 -14 M104 150 h-20 M176 150 h20', C.thisLine, 2.5);
      if (part === 'probe') s += line('M174 150 H206 M172 138 L206 128 M172 162 L206 172', C.thisLine, 2, '4 3');
      if (part === 'adit') s += rect(60, 132, 46, 30, 'this') + t(83, 126, 'adit', 'this', { anchor: 'middle', size: 9 });
      if (part === 'support') s += line('M26 70 h34 M26 100 h34 M26 130 h34 M26 160 h34 M26 190 h34', C.thisLine, 2);
      s += t(140, 154, 'tunnel', part === 'ring' ? 'this' : 'ref', { anchor: 'middle', size: 9.5 });
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', plainThing(d) + ',', 'part of building a tunnel: the bored tunnel and its lining, shafts, grout, and rock or soil support'], 28);
      return frame(unit, 'Tunnel work: ' + plainThing(d) + '.', 'Section through the tunnel', s, measure(unit, unitLines(unit)));
    },
    monitor: function (unit, sz) {
      const d = sz.text;
      const part = pick(d, [['INCLINOMETER', 'incl'], ['EXTENSOMETER|STRAIN', 'ext'], ['TILTMETER|CRACK', 'tilt'], ['SETTLEMENT|MONITORING POINT|SURVEY POINT', 'point'], ['SEISMOGRAPH|VIBRATION', 'seis'], ['PIEZOMETER', 'ext']], 'all');
      const m = function (k) { return part === k || part === 'all' ? 'this' : 'ref'; };
      let s = soil(130, 12, 206) + rect(128, 62, 60, 68, 'ref') + t(158, 100, 'building', 'ref', { anchor: 'middle', size: 9.5 });
      s += rect(38, 126, 8, 90, m('incl')) + t(42, 120, 'inclinometer', m('incl'), { anchor: 'middle', size: 8.5 });
      s += rect(84, 130, 5, 70, m('ext')) + circle(86.5, 160, 4, m('ext')) + circle(86.5, 192, 4, m('ext'));
      s += rect(172, 80, 12, 12, m('tilt'), 'rx="2"') + path('M64 130 l6 -10 l6 10 Z', m('point')) + path('M108 130 l6 -10 l6 10 Z', m('point'));
      s += rect(150, 112, 16, 14, m('seis'), 'rx="2"');
      s += line('M196 74 l-8 6 M196 96 l-8 -4', C.refLine, 1);
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', plainThing(d) + ',', 'instruments that watch the ground and nearby buildings for movement while the work goes on, with their readings'], 28);
      return frame(unit, 'Monitoring: ' + plainThing(d) + '.', 'Watching the ground and nearby structures', s, measure(unit, unitLines(unit)));
    },
    'snow-ice': function (unit, sz) {
      const d = sz.text;
      const part = pick(d, [['LOADER', 'loader'], ['SHADOW', 'shadow'], ['SPRAY', 'spray']], 'truck');
      const veh = function (x, mode, label) { return rect(x, 136, 56, 26, mode, 'rx="3"') + path('M' + (x + 56) + ' 144 h14 l8 8 v10 h-22 Z', mode) + '<circle cx="' + (x + 14) + '" cy="164" r="6" fill="' + C.refLine + '"/><circle cx="' + (x + 62) + '" cy="164" r="6" fill="' + C.refLine + '"/>' + t(x + 28, 153, label, mode === 'ref' ? 'ref' : 'this', { anchor: 'middle', size: 9 }); };
      let s = soil(170, 12, 206) + pavement(12, 206, 170, 10);
      s += veh(20, part === 'shadow' ? 'this' : 'ref', 'shadow') + (part === 'shadow' ? rect(26, 112, 34, 20, 'this') + t(43, 126, '>>>', 'this', { anchor: 'middle', bold: true, size: 10 }) : '');
      if (part === 'loader') s += rect(110, 134, 50, 28, 'this', 'rx="3"') + path('M160 146 l22 -6 v22 h-22 Z', 'this') + '<circle cx="124" cy="164" r="7" fill="' + C.refLine + '"/><circle cx="150" cy="164" r="7" fill="' + C.refLine + '"/>' + path('M74 170 q14 -24 30 0 Z', 'ref') + t(134, 128, 'loader', 'this', { anchor: 'middle', size: 9 });
      else s += veh(110, 'this', part === 'spray' ? 'spray rig' : 'plow truck') + (part === 'spray' ? line('M108 160 l-10 8 M108 160 l-14 4 M108 160 l-6 10', C.thisLine, 1.5) : path('M188 148 l14 0 l4 18 h-18 Z', 'this') + line('M106 166 h-2 M100 168 h-2 M94 166 h-2', C.thisLine, 2));
      s += line('M30 60 l2 4 M70 74 l2 4 M120 56 l2 4 M160 80 l2 4 M196 62 l2 4 M50 96 l2 4 M140 98 l2 4', C.refLine, 1.5);
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', plainThing(d) + ',', 'keeping the road clear in winter weather: plowing, spreading, and the trucks and crews on call'], 28);
      return frame(unit, 'Snow and ice control: ' + plainThing(d) + '.', 'Snow and ice control on the road', s, measure(unit, unitLines(unit)));
    },
    'building-care': function (unit, sz) {
      const d = sz.text;
      const part = pick(d, [['CARPET|TILE|WAX|FLOOR|STRIPPING', 'floor'], ['WINDOW', 'window'], ['FURNITURE', 'furn'], ['BUILDING|BLDG|SHED', 'bldg']], 'all');
      const m = function (k) { return part === k || part === 'all' || (part === 'bldg' && k !== 'furn') ? 'this' : 'ref'; };
      let s = soil(196, 12, 206) + path('M30 196 V96 L104 58 L178 96 V196 Z', m('bldg') === 'this' && part === 'bldg' ? 'this' : 'ref', part === 'bldg' ? '' : 'fill="' + C.white + '"');
      s += rect(40, 186, 128, 10, m('floor')) + rect(48, 112, 32, 26, m('window')) + rect(128, 112, 32, 26, m('window')) + rect(92, 140, 24, 46, 'ref');
      s += rect(180, 178, 24, 5, m('furn')) + rect(183, 183, 3, 13, m('furn')) + rect(198, 183, 3, 13, m('furn'));
      s += t(104, 92, 'rest area', 'ref', { anchor: 'middle', size: 9.5 });
      used.this = true;
      s += noteW(214, 56, ['THIS PRICE', plainThing(d) + ',', 'care of a public building such as a rest area or travel center, done on the schedule in the special spec'], 28);
      return frame(unit, 'Building care: ' + plainThing(d) + '.', 'Rest area building', s, measure(unit, unitLines(unit)));
    }
  });

  /* The drawings are composed in a light palette above and shown on the dark chalkboard page.
     One table maps every light color to its chalk color, so both stay in step. */
  const CHALK = {
    '#f6f8fb': '#1c1e22', '#1d2733': '#ece6d8', '#5b6877': '#a8a294', '#c5d8ee': '#1d4854', '#1f4e79': '#58c4dd',
    '#fff4dc': '#3a3418', '#c47b12': '#f4d345', '#8a5a00': '#f4d345', '#e1e5ea': '#34383f', '#7b8794': '#8d929b',
    '#efe6d3': '#3a2e22', '#8b7a5c': '#c29a6c', '#9aa3ad': '#5c616a', '#a9d3f2': '#256073', '#ffffff': '#25282d',
    '#d5dce5': '#3a3e45', '#e6eaee': '#2c3036', '#3b82c4': '#58c4dd', '#c9b48a': '#6b553c', '#b9bfc7': '#4a4f57',
    '#cfe1f2': '#1d3a47', '#6f7782': '#3d4148', '#6f7780': '#3d4148', '#4f8a3d': '#83c167', '#5f8f4e': '#83c167',
    '#b3261e': '#fc6255', '#c0392b': '#fc6255', '#f2c230': '#f4d345', '#fffffe': '#f4f1ea'
  };
  /* Day mode: same drawing on paper, with the page's blue. */
  const PAPER = {
    '#f6f8fb': '#fbfaf6', '#1f4e79': '#1c758a', '#3b82c4': '#2a8fa8', '#c5d8ee': '#cfe8ee', '#a9d3f2': '#b5dfe9',
    '#cfe1f2': '#d9edf1', '#1d2733': '#24272c', '#5b6877': '#666257', '#fffffe': '#ffffff'
  };
  /* Each shape and label gets a role from its color, so chalk-motion.js can build the picture in
     the order a person would draw it: ground first, then what is there already, then the work paid
     elsewhere, then the work this price pays for, then the labels. */
  const ROLE = {};
  [['this', '#1f4e79 #c5d8ee #3b82c4 #cfe1f2'], ['other', '#c47b12 #fff4dc #8a5a00'],
    ['ground', '#efe6d3 #8b7a5c #9aa3ad #c9b48a #4f8a3d #5f8f4e #a9d3f2'],
    ['ref', '#e1e5ea #7b8794 #5b6877 #b9bfc7 #6f7782 #6f7780 #d5dce5 #e6eaee #22282f #3a4250'],
    ['mark', '#b3261e #c0392b #f2c230 #f08a24']].forEach(function (r) { r[1].split(' ').forEach(function (c) { ROLE[c] = r[0]; }); });
  function colorOf(attrs, name) { const m = attrs.match(new RegExp('\\s' + name + '="(#[0-9a-fA-F]{6})"')); return m ? m[1].toLowerCase() : null; }
  function tagRoles(svg) {
    return svg.replace(/<(rect|path|circle|ellipse|polygon|polyline|line|text)\b(?![^>]*\sdata-m=)([^>]*)>/g, function (all, tag, attrs) {
      let role;
      if (tag === 'text') {
        const f = colorOf(attrs, 'fill');
        role = f === '#1d2733' ? 'ink' : f === '#ffffff' ? 'ink' : (ROLE[f] || 'ink');
        if (role === 'ground') role = 'ref';
      } else {
        const s = colorOf(attrs, 'stroke'), f = colorOf(attrs, 'fill');
        role = (s && ROLE[s]) || (f && ROLE[f]) || 'misc';
        if (f === '#ffffff' && !s) role = 'misc';
      }
      return '<' + tag + ' data-m="' + role + '"' + attrs + '>';
    });
  }
  function recolor(svg, map) { return svg.replace(/#[0-9a-fA-F]{6}\b/g, function (m) { return map[m.toLowerCase()] || m; }); }

  /** scheme 'light' draws for the day page; anything else draws for the chalkboard. */
  function exampleSvg(kind, unit, desc, scheme) {
    const draw = DRAW[kind] || DRAW.unknown;
    used = {};
    try {
      return recolor(tagRoles(draw(unit || '—', sizeOf(desc))), scheme === 'light' ? PAPER : CHALK);
    } finally {
      used = null;
    }
  }

  const api = { exampleSvg: exampleSvg, sizeOf: sizeOf, kinds: Object.keys(DRAW) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BidCostExampleArt = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
