/* XS Ditch: synthetic example corridor written in the layout of a station-by-station cross-section report
   (made up, for trying the tool; not real project data). */
(function (root) {
  'use strict';
  function profile(sta) {
    // road grade with a sag vertical curve near 10+00
    const g1 = -0.012, g2 = 0.009, pvi = 1000, L = 400, e0 = 520;
    const bvc = pvi - L / 2, evc = pvi + L / 2;
    if (sta <= bvc) return e0 + g1 * sta;
    const eB = e0 + g1 * bvc;
    if (sta >= evc) return e0 + g1 * pvi + g2 * (sta - pvi);
    const x = sta - bvc;
    return eB + g1 * x + (g2 - g1) / (2 * L) * x * x;
  }
  function ground(sta, off) {
    return profile(sta) + 1.2 + 0.004 * Math.abs(off) + 1.5 * Math.sin(sta / 260) * (off > 0 ? 1 : 0.6);
  }
  function side(sta, sgn) {
    const cl = profile(sta);
    const pts = [];
    const add = (off, z, name) => pts.push({ off: sgn * off, z, name: name + (sgn < 0 ? '_LT' : '_RT') });
    let z = cl - 0.02 * 12; add(12, z, 'EOP');
    z -= 0.04 * 10; add(22, z, 'EOS');
    const depth = 3.0 + 0.6 * Math.sin(sta / 300) + (sgn > 0 && sta > 1500 ? -2.6 : 0);
    const B = sta < 800 ? 4 : sta < 1400 ? 0 : 2;
    const Zf = 6, Zb = sgn < 0 ? 4 : 3;
    let u = 22 + Zf * depth; const fl = z - depth; add(u, fl, B ? 'DITCH_BOT_IN' : 'FL');
    if (B) { add(u + B / 2, fl, 'FL'); u += B; add(u, fl, 'DITCH_BOT_OUT'); }
    // backslope up to existing ground
    let ub = u, zb = fl;
    while (zb < ground(sta, sgn * ub) && ub - u < 60) { ub += 0.5; zb = fl + (ub - u) / Zb; }
    add(ub, zb, 'CATCH');
    add(ub + 15, ground(sta, sgn * (ub + 15)) + 0.2, 'EG');
    return pts;
  }
  /* Divided highway: each roadway shifted 24 ft out, with a median ditch between them (6:1 slopes,
     4 ft bottom, its own grade so it has a low point of its own). */
  function median(sta) {
    const cl = profile(sta), fl = cl - 3.2 - 0.5 * Math.sin(sta / 330);
    const zIn = cl - 0.02 * 12 - 0.04 * 10; // inside shoulder edge
    const u = 2 + (zIn - fl) * 6;
    return [{ off: -u, z: zIn, name: 'EOS_MED_LT' }, { off: -2, z: fl, name: 'DITCH_BOT_MED_L' }, { off: 0, z: fl, name: 'FL_MED' },
      { off: 2, z: fl, name: 'DITCH_BOT_MED_R' }, { off: u, z: zIn, name: 'EOS_MED_RT' }];
  }
  function sections(from, to, step, opt) {
    const out = [], med = opt && opt.median;
    for (let s = from == null ? 0 : from; s <= (to == null ? 2000 : to) + 1e-9; s += step || 50) {
      let pts;
      if (med) {
        const m = median(s), w = m[m.length - 1].off + 22; // roadway crown 22 ft outside the median edge
        const shift = (arr, sg) => arr.map(p => Object.assign({}, p, { off: p.off + sg * w }));
        pts = shift(side(s, -1).reverse(), -1).concat([{ off: -w, z: profile(s), name: 'CROWN_LT' }], m, [{ off: w, z: profile(s), name: 'CROWN_RT' }], shift(side(s, 1), 1));
      } else pts = side(s, -1).reverse().concat([{ off: 0, z: profile(s), name: 'CL' }], side(s, 1));
      out.push({ station: s, points: pts });
    }
    return out;
  }
  function fmtSta(ft) { const a = Math.floor(ft / 100); return a + '+' + (ft - a * 100).toFixed(2).padStart(5, '0'); }
  /** Report-style text: one block per station */
  function reportText() {
    const lines = ['Cross Section Report', 'Corridor: Example Rd   Alignment: CL_EXAMPLE   Units: US Survey Feet', ''];
    for (const s of sections()) {
      lines.push('Station: ' + fmtSta(s.station));
      lines.push('Point Name,Offset,Elevation');
      for (const p of s.points) lines.push([p.name, p.off.toFixed(2), p.z.toFixed(3)].join(','));
      lines.push('');
    }
    return lines.join('\n');
  }
  /** Same corridor as XML in Bentley's InRoads/OpenRoads report schema (EvaluationRpt.xsd):
      design surface (type 1) with feature names, existing ground (type 0) without. */
  function inroadsXml(opt) {
    const x = v => v.toFixed(4);
    const out = ['<?xml version="1.0" encoding="utf-8"?>',
      '<!-- Synthetic sample built from the published Bentley schema; not a real project export. -->',
      '<InRoads productName="OpenRoads Designer" outputGridScaleFactor="1.000000" xmlns="InRoads">',
      '  <CrossSectionSet setName="Example Rd" alignmentOID="1" alignmentName="CL_EXAMPLE">',
      '    <CrossSectionStations>'];
    for (const s of sections(null, null, null, opt)) {
      out.push('      <CrossSectionStation leftOffset="' + x(s.points[0].off) + '" rightOffset="' + x(s.points[s.points.length - 1].off) + '" elevation="' + x(profile(s.station)) + '">');
      out.push('        <Station internalStation="' + x(s.station) + '" externalStation="' + x(s.station) + '"/>');
      out.push('        <CrossSectionSurfaces>');
      out.push('          <CrossSectionSurface name="Existing Ground" type="0">', '            <CrossSectionPoints>');
      for (let o = -150; o <= 150; o += 25) out.push('              <CrossSectionPoint type="0" offset="' + x(o) + '" elevation="' + x(ground(s.station, o)) + '"/>');
      out.push('            </CrossSectionPoints>', '          </CrossSectionSurface>');
      out.push('          <CrossSectionSurface name="Proposed Corridor" type="1">', '            <CrossSectionPoints>');
      s.points.forEach(function (p, i) {
        const nx = s.points[i + 1];
        out.push('              <CrossSectionPoint type="0" offset="' + x(p.off) + '" elevation="' + x(p.z) + '"' + (i === 0 ? ' flag="Begin"' : !nx ? ' flag="End"' : '') + '>');
        out.push('                <CrossSectionFeatures><CrossSectionFeature name="' + p.name + '" style="' + p.name.replace(/_(LT|RT)$/, '') + '"/></CrossSectionFeatures>');
        if (nx) {
          const w = nx.off - p.off, h = nx.z - p.z;
          out.push('                <CrossSectionSegment width="' + x(w) + '" height="' + x(h) + '" length="' + x(Math.hypot(w, h)) + '" slope="' + x(w ? h / w : 0) + '"/>');
        }
        out.push('              </CrossSectionPoint>');
      });
      out.push('            </CrossSectionPoints>', '          </CrossSectionSurface>', '        </CrossSectionSurfaces>', '      </CrossSectionStation>');
    }
    out.push('    </CrossSectionStations>', '  </CrossSectionSet>', '</InRoads>');
    return out.join('\n');
  }
  const API = { sections, reportText, inroadsXml, profile };
  if (typeof module !== 'undefined') module.exports = API; else root.XSExample = API;
})(typeof window !== 'undefined' ? window : globalThis);
