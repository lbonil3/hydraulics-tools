/* XS Ditch: parse an OpenRoads Designer cross-section report into sections.
   Output: [{station (ft), label, points:[{off, z, name}]}] sorted by station, points sorted by offset.
   Offsets: left negative, right positive (ORD convention). "12.00 L"/"12.00 LT" is read as -12.
   Accepted inputs (draft until a real export is checked):
     - OpenRoads/InRoads report XML (CrossSectionStation / CrossSectionSurface / CrossSectionPoint, Bentley EvaluationRpt.xsd)
     - LandXML <CrossSects><CrossSect sta=".."><CrossSectSurf><PntList2D>off elev off elev ...
     - XML with station-bearing elements whose descendants carry offset + elevation (attributes or child elements)
     - HTML saved from the Civil Report Browser (tables become tab-separated lines)
     - CSV / TXT, either one point per row with Station, Offset, Elevation[, Name] columns,
       or blocks that start with a "Station 10+00.00" line followed by offset/elevation rows. */
(function (root) {
  'use strict';

  const STA_KEYS = /^(station|sta|stationing|crosssectionstation|xsstation)$/i;
  const OFF_KEYS = /^(offset|off|distance|dist|x|horizontaloffset|offsetdistance)$/i;
  const ELV_KEYS = /^(elevation|elev|el|z|y|vertical|elevationvalue)$/i;
  const NAME_KEYS = /^(name|feature|featurename|featuredefinition|pointname|point|description|desc|code|featurecode|label|component|pointfeature)$/i;

  /** "10+50.25" -> 1050.25; "1050.25" -> 1050.25; "10+50.25 (Reg 1)" -> 1050.25 */
  function parseStation(v) {
    if (v == null) return null;
    const s = String(v).trim().replace(/,/g, '');
    let m = s.match(/(-?\d+)\+(\d+(?:\.\d*)?)/);
    if (m) {
      const major = parseInt(m[1], 10), minor = parseFloat(m[2]);
      return major < 0 || m[1].startsWith('-') ? major * 100 - minor : major * 100 + minor;
    }
    m = s.match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }
  function formatStation(ft, dp) {
    if (ft == null || !Number.isFinite(ft)) return '';
    const d = dp == null ? 2 : dp;
    const neg = ft < 0, a = Math.abs(ft);
    let major = Math.floor(a / 100), minor = +(a - major * 100).toFixed(d);
    if (minor >= 100) { major += 1; minor -= 100; }
    return (neg ? '-' : '') + major + '+' + minor.toFixed(d).padStart(d ? d + 3 : 2, '0');
  }
  /** "12.00 L", "LT 12.00", "-12.0", "12.00R" -> signed number (left negative) */
  function parseOffset(v) {
    if (v == null) return null;
    const s = String(v).trim().replace(/,/g, '');
    const m = s.match(/-?\d+(?:\.\d+)?/);
    if (!m) return null;
    let n = parseFloat(m[0]);
    const rest = s.replace(m[0], '').trim().toUpperCase();
    if (/^(L|LT|LEFT)\b/.test(rest)) n = -Math.abs(n);
    else if (/^(R|RT|RIGHT)\b/.test(rest)) n = Math.abs(n);
    return n;
  }
  function num(v) {
    if (v == null) return null;
    const m = String(v).replace(/,/g, '').match(/^\s*(-?\d+(?:\.\d+)?)/);
    return m ? parseFloat(m[1]) : null;
  }

  // ---------------- XML ----------------
  /* Tiny XML reader: enough for report exports (elements, attributes, text). */
  function parseXml(text) {
    const rootEl = { tag: '#root', attrs: {}, children: [], text: '' };
    const stack = [rootEl];
    const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(text))) {
      const top = stack[stack.length - 1];
      if (m[1] != null) top.text += m[1];
      else if (m[2]) { if (stack.length > 1) stack.pop(); }
      else if (m[3]) {
        const el = { tag: m[3].replace(/^.*:/, ''), attrs: {}, children: [], text: '' };
        const ar = /([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
        let a;
        while ((a = ar.exec(m[4] || ''))) el.attrs[a[1].replace(/^.*:/, '')] = decode(a[2] != null ? a[2] : a[3]);
        top.children.push(el);
        if (!m[5]) stack.push(el);
      } else if (m[6]) top.text += decode(m[6]);
    }
    return rootEl;
  }
  function decode(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d)).replace(/&amp;/g, '&');
  }
  function walk(el, fn) { fn(el); for (const c of el.children) walk(c, fn); }
  /** value of a field on an element: attribute, or direct child element text */
  function field(el, re) {
    for (const k in el.attrs) if (re.test(k)) return el.attrs[k];
    for (const c of el.children) if (re.test(c.tag) && !c.children.length) return c.text.trim();
    return null;
  }

  function fromLandXml(doc) {
    const out = [];
    walk(doc, function (el) {
      if (el.tag !== 'CrossSect') return;
      const sta = num(el.attrs.sta);
      if (sta == null) return;
      const surfs = el.children.filter(c => c.tag === 'CrossSectSurf');
      for (const s of surfs.length ? surfs : [el]) {
        const pts = [];
        walk(s, function (p) {
          if (p.tag === 'PntList2D') {
            const v = p.text.trim().split(/[\s,]+/).map(Number);
            for (let i = 0; i + 1 < v.length; i += 2) pts.push({ off: v[i], z: v[i + 1], name: '' });
          }
        });
        if (pts.length) out.push({ station: sta, label: el.attrs.name || '', surface: s.attrs ? s.attrs.name || '' : '', points: pts });
      }
    });
    // several surfaces per station: prefer a proposed/design one
    return pickSurface(out);
  }
  function pickSurface(list) {
    const byKey = new Map();
    for (const s of list) {
      const k = s.station.toFixed(3);
      if (!byKey.has(k)) byKey.set(k, []);
      byKey.get(k).push(s);
    }
    const out = [];
    for (const arr of byKey.values()) {
      const pref = arr.find(s => /prop|design|final|corridor|fg|finish/i.test(s.surface || '')) || arr[arr.length - 1];
      out.push(pref);
    }
    return out;
  }

  /* Bentley InRoads/OpenRoads report XML (schema EvaluationRpt.xsd, namespace "InRoads"):
     CrossSectionSet > CrossSectionStations > CrossSectionStation > Station@internalStation|externalStation
       > CrossSectionSurfaces > CrossSectionSurface@name@type (0 existing, 1 design, 2 substratum, 3 ignore)
         > CrossSectionPoints > CrossSectionPoint@offset@elevation > CrossSectionFeatures > CrossSectionFeature@name */
  function fromInRoadsXml(doc) {
    const out = [], stationsSeen = new Set();
    walk(doc, function (st) {
      if (st.tag !== 'CrossSectionStation') return;
      const sEl = st.children.find(c => c.tag === 'Station');
      if (!sEl) return;
      const sta = num(sEl.attrs.externalStation != null ? sEl.attrs.externalStation : sEl.attrs.internalStation);
      if (sta == null) return;
      const surfs = [];
      walk(st, function (c) { if (c.tag === 'CrossSectionSurface') surfs.push(c); });
      for (const sf of surfs) {
        const pts = [];
        const ptsEl = sf.children.find(c => c.tag === 'CrossSectionPoints');
        for (const p of ptsEl ? ptsEl.children : []) {
          if (p.tag !== 'CrossSectionPoint') continue;
          const off = num(p.attrs.offset), z = num(p.attrs.elevation);
          if (off == null || z == null) continue;
          const names = [];
          if (p.attrs.name) names.push(p.attrs.name);
          walk(p, function (f) { if (f.tag === 'CrossSectionFeature' && f.attrs.name) names.push(f.attrs.name); });
          const eg = num(p.attrs.existingGroundElevation);
          pts.push({ off, z, name: names.join(' / '), style: p.attrs.style || '', corridor: p.attrs.corridorName || '', eg });
        }
        if (pts.length) out.push({ station: sta, label: '', surface: sf.attrs.name || '', surfType: sf.attrs.type, points: pts });
      }
      stationsSeen.add(sta.toFixed(3));
    });
    // ORD Cross Section Report (2022+): points carry name/style/corridorName; one unnamed surface holds the
    // alignment and right-of-way points, and each corridor gets its own surface with only its key points.
    // Merge the corridor surfaces per station, add the baseline point, keep ROW points out of the section.
    const ordStyle = out.some(s => s.points.some(p => p.style || p.corridor));
    if (ordStyle) {
      const byKey = new Map();
      for (const s of out) { const k = s.station.toFixed(3); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(s); }
      const res = [];
      for (const arr of byKey.values()) {
        const pts = [], eg = [];
        for (const s of arr) {
          const isCorr = s.surface || s.points.some(p => p.corridor);
          for (const p of s.points) {
            if (p.eg != null) eg.push({ off: p.off, z: p.eg });
            const row = /right[\s_-]*of[\s_-]*way|(^|[^a-z])row([^a-z]|$)/i.test(p.style + ' ' + p.name);
            const base = /alignment|baseline/i.test(p.style);
            if (isCorr || base) { if (!row) pts.push(p); }
          }
        }
        eg.sort((a, b) => a.off - b.off);
        const hasCorr = pts.some(p => !/alignment|baseline/i.test(p.style));
        res.push({ station: arr[0].station, label: '', points: hasCorr ? pts : [], eg, surfaces: arr.map(s => s.surface).filter(Boolean) });
      }
      return res;
    }
    // per station prefer a design surface (type 1), then a name that looks proposed
    const byKey = new Map();
    for (const s of out) { const k = s.station.toFixed(3); if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(s); }
    const res = [];
    for (const arr of byKey.values()) {
      res.push(arr.find(s => String(s.surfType) === '1') || arr.find(s => /prop|design|final|corridor|fg|finish/i.test(s.surface)) || arr.find(s => String(s.surfType) !== '0') || arr[0]);
    }
    return res;
  }

  function fromGenericXml(doc) {
    const out = [];
    const claimed = new Set();
    function pointOf(el) {
      const o = field(el, OFF_KEYS), z = field(el, ELV_KEYS);
      if (o == null || z == null) return null;
      const off = parseOffset(o), elev = num(z);
      if (off == null || elev == null) return null;
      return { off, z: elev, name: field(el, NAME_KEYS) || '' };
    }
    walk(doc, function (el) {
      if (claimed.has(el)) return;
      const staRaw = field(el, STA_KEYS);
      if (staRaw == null) return;
      const pts = [];
      walk(el, function (d) {
        if (d === el) return;
        const p = pointOf(d);
        if (p) { pts.push(p); claimed.add(d); }
      });
      if (pts.length >= 3) {
        out.push({ station: parseStation(staRaw), label: String(staRaw), points: pts });
        walk(el, d => claimed.add(d));
      }
    });
    if (out.length) return out;
    // flat list of point elements, each with its own station
    const pts = [];
    walk(doc, function (el) {
      const st = field(el, STA_KEYS), p = st != null ? pointOf(el) : null;
      if (p) pts.push(Object.assign(p, { station: parseStation(st) }));
    });
    return groupPoints(pts);
  }

  // ---------------- text / CSV ----------------
  function htmlToText(html) {
    return html
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<\/(td|th)>\s*/gi, '\t')
      .replace(/<\/tr>|<br\s*\/?>|<\/p>|<\/h\d>|<\/div>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
  function splitLine(line) {
    if (line.indexOf('\t') >= 0) return line.split('\t').map(s => s.trim());
    if (line.indexOf(',') >= 0) {
      const out = []; let cur = '', q = false;
      for (const ch of line) {
        if (ch === '"') q = !q;
        else if (ch === ',' && !q) { out.push(cur.trim()); cur = ''; }
        else cur += ch;
      }
      out.push(cur.trim());
      return out;
    }
    if (line.indexOf(';') >= 0) return line.split(';').map(s => s.trim());
    const toks = line.trim().split(/\s{2,}|\s+(?=-?\d)|(?<=\d)\s+(?=[A-Za-z])/).map(s => s.trim());
    const merged = [];
    for (const t of toks) {
      if (/^(L|LT|R|RT|LEFT|RIGHT)$/i.test(t) && merged.length && /\d$/.test(merged[merged.length - 1])) merged[merged.length - 1] += ' ' + t;
      else merged.push(t);
    }
    return merged;
  }
  const norm = h => String(h).toLowerCase().replace(/[^a-z]/g, '');
  function headerMap(cells) {
    const map = {};
    cells.forEach(function (c, i) {
      const h = norm(c);
      if (!h) return;
      if (map.sta == null && (STA_KEYS.test(h) || /^station/.test(h))) map.sta = i;
      else if (map.off == null && (OFF_KEYS.test(h) || /^offset/.test(h))) map.off = i;
      else if (map.z == null && (ELV_KEYS.test(h) || /^elev/.test(h))) map.z = i;
      else if (map.name == null && (NAME_KEYS.test(h) || /^(feature|point|name|desc)/.test(h))) map.name = i;
    });
    return map;
  }
  const STA_LINE = /station[^0-9+\-]*(-?\d+\+\d+(?:\.\d+)?|-?\d+(?:\.\d+)?)/i;

  function fromText(text) {
    const lines = text.split(/\r?\n/);
    const pts = [];
    let hm = null, curSta = null;
    for (const raw of lines) {
      const line = raw.replace(/ /g, ' ');
      if (!line.trim()) continue;
      const cells = splitLine(line).filter((c, i, a) => c !== '' || i < a.length - 1);
      const h = headerMap(cells);
      if (h.off != null && h.z != null) { hm = h; continue; }
      // block header: "Station: 10+00.00" (only when this row isn't itself a data row with a station column)
      const sm = line.match(STA_LINE);
      const numericCells = cells.filter(c => num(c) != null || /^-?\d+\+\d/.test(c)).length;
      if (sm && (!hm || hm.sta == null) && numericCells <= 2) { curSta = parseStation(sm[1]); continue; }
      let st = null, off = null, z = null, name = '';
      if (hm) {
        st = hm.sta != null ? parseStation(cells[hm.sta]) : curSta;
        off = parseOffset(cells[hm.off]);
        z = num(cells[hm.z]);
        if (hm.name != null) name = cells[hm.name] || '';
        else name = cells.filter((c, i) => i !== hm.sta && i !== hm.off && i !== hm.z && c && num(c) == null).join(' ');
      } else {
        // no header: [station,] offset, elevation, [name]
        const nums = []; const words = [];
        for (const c of cells) {
          if (/^-?\d+\+\d/.test(c)) st = parseStation(c);
          else if (parseOffset(c) != null && /^\s*-?\d|^\s*(L|LT|R|RT)\b/i.test(c)) nums.push(c);
          else if (c) words.push(c);
        }
        if (st == null) st = curSta;
        if (nums.length >= 3 && st == null) { st = parseStation(nums[0]); nums.shift(); }
        if (nums.length < 2) continue;
        off = parseOffset(nums[0]); z = num(nums[1]); name = words.join(' ');
      }
      if (st == null || off == null || z == null) continue;
      pts.push({ station: st, off, z, name: String(name).trim() });
    }
    return groupPoints(pts);
  }

  function groupPoints(pts) {
    const map = new Map();
    for (const p of pts) {
      if (p.station == null || !Number.isFinite(p.station)) continue;
      const k = p.station.toFixed(3);
      if (!map.has(k)) map.set(k, { station: p.station, label: '', points: [] });
      map.get(k).points.push({ off: p.off, z: p.z, name: p.name || '' });
    }
    return Array.from(map.values());
  }

  function finish(sections) {
    const out = sections
      .filter(s => s.station != null && Number.isFinite(s.station) && s.points.length >= 3)
      .map(function (s) {
        const pts = s.points.filter(p => Number.isFinite(p.off) && Number.isFinite(p.z)).slice().sort((a, b) => a.off - b.off);
        // drop exact duplicate offsets (keep first named one)
        const clean = [];
        for (const p of pts) {
          const last = clean[clean.length - 1];
          if (last && Math.abs(last.off - p.off) < 1e-6) { if (!last.name && p.name) last.name = p.name; continue; }
          clean.push(Object.assign({}, p));
        }
        const eg = (s.eg || []).filter((p, i, a) => !i || Math.abs(p.off - a[i - 1].off) > 1e-6);
        return { station: s.station, label: s.label || formatStation(s.station), points: clean, eg: eg.length >= 2 ? eg : null };
      })
      .sort((a, b) => a.station - b.station);
    return out;
  }

  /** Bytes -> text: UTF-8, or UTF-16 LE/BE (the ORD report browser can save XML as UTF-16), with or without a BOM. */
  function decodeBytes(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    let enc = 'utf-8';
    if (b[0] === 0xFF && b[1] === 0xFE) enc = 'utf-16le';
    else if (b[0] === 0xFE && b[1] === 0xFF) enc = 'utf-16be';
    else if (b.length > 3 && b[1] === 0 && b[3] === 0 && b[0] !== 0) enc = 'utf-16le';
    else if (b.length > 3 && b[0] === 0 && b[2] === 0 && b[1] !== 0) enc = 'utf-16be';
    let t;
    try { t = new TextDecoder(enc).decode(b); } catch (_) { t = new TextDecoder('utf-8').decode(b); }
    if (enc === 'utf-8' && t.indexOf('\uFFFD') >= 0) { try { t = new TextDecoder('windows-1252').decode(b); } catch (_) { /* keep utf-8 */ } }
    return t.replace(/^\uFEFF/, '');
  }

  /** Detect the format and parse. Returns {format, sections, warnings}. */
  function parseReport(text, filename) {
    const t = String(text || '').replace(/^﻿/, '');
    const warnings = [];
    let format, sections, diag = '';
    const head = t.slice(0, 2000).trim();
    if (/^<(\?xml|[A-Za-z])/.test(head) && !/<html|<table/i.test(head)) {
      const doc = parseXml(t);
      let isLand = false;
      walk(doc, el => { if (el.tag === 'CrossSect') isLand = true; });
      let isInr = false;
      walk(doc, el => { if (el.tag === 'CrossSectionStation') isInr = true; });
      if (isInr) {
        format = 'OpenRoads/InRoads cross-section XML'; sections = fromInRoadsXml(doc);
        let nSta = 0, nSurf = 0, nPt = 0;
        walk(doc, el => { if (el.tag === 'CrossSectionStation') nSta++; else if (el.tag === 'CrossSectionSurface') nSurf++; else if (el.tag === 'CrossSectionPoint') nPt++; });
        diag = nSta + ' stations, ' + nSurf + ' surfaces, ' + nPt + ' points in the file';
      }
      else if (isLand) { format = 'LandXML cross sections'; sections = fromLandXml(doc); }
      else { format = 'XML report'; sections = fromGenericXml(doc); }
    } else if (/<html|<table/i.test(head) || /\.html?$/i.test(filename || '')) {
      format = 'HTML report'; sections = fromText(htmlToText(t));
    } else {
      format = /,/.test(head.split('\n')[0] || '') ? 'CSV' : 'Text';
      sections = fromText(t);
    }
    const before = (sections || []).filter(s => s.station != null).length;
    sections = finish(sections || []);
    const skipped = before - sections.length;
    if (sections.length && skipped > 0) warnings.push(skipped + (skipped > 1 ? ' stations' : ' station') + ' had no corridor points (only right of way / baseline, or fewer than 3 points) and ' + (skipped > 1 ? 'were' : 'was') + ' skipped.');
    if (!sections.length) {
      if (diag) warnings.push('Read the OpenRoads report (' + diag + ') but no station had at least 3 corridor points. In ORD, run the Cross Section Report with the ditch corridor(s) included, so each station lists the HINGE, ditch bottom and BACKSLOPE points, then save the XML again.');
      else warnings.push('No stations with offset/elevation points were found. This tool reads the OpenRoads Cross Section Report XML (or LandXML / CSV with station, offset, elevation). Open the file in a text editor to check it holds those values.');
    }
    const named = sections.some(s => s.points.some(p => p.name));
    if (sections.length && !named) warnings.push('No point/feature names found; ditch parts are found from geometry only.');
    return { format, sections, warnings };
  }

  const API = { parseReport, decodeBytes, parseStation, formatStation, parseOffset, parseXml, splitLine };
  if (typeof module !== 'undefined') module.exports = API; else root.XSParse = API;
})(typeof window !== 'undefined' ? window : globalThis);
