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
  function sections(from, to, step) {
    const out = [];
    for (let s = from == null ? 0 : from; s <= (to == null ? 2000 : to) + 1e-9; s += step || 50) {
      const pts = side(s, -1).reverse().concat([{ off: 0, z: profile(s), name: 'CL' }], side(s, 1));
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
  const API = { sections, reportText, profile };
  if (typeof module !== 'undefined') module.exports = API; else root.XSExample = API;
})(typeof window !== 'undefined' ? window : globalThis);
