/* XS Ditch 3D corridor: each section is placed at its station along a straight baseline
   (x = station, z = offset, y = elevation × vertical exaggeration). Report files carry no alignment
   coordinates, so curves are shown straightened.
   Classic script with dynamic import so it also runs when the page is opened from disk (file://). */
(async function () {
'use strict';
let THREE, OrbitControls;
try {
  THREE = await import('three');
  ({ OrbitControls } = await import('./vendor/three/OrbitControls.js'));
} catch (e) {
  console.error(e);
  window.dispatchEvent(new Event('xs3d-failed'));
  return;
}

const host = document.getElementById('view3d');
let flowAnim = null;
let tween = null, view = null;
let renderer, scene, camera, controls, group, selLine, pickMesh, data = null, lastOpts = null, fitted = false;
const raycaster = new THREE.Raycaster();

function init() {
  host.innerHTML = '';
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.5, 50000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  // daylight: cool sky fill, warm low sun across the corridor so slopes and ditches read by shading
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x4a3f2c, 1.15));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.4); sun.position.set(-400, 520, 650); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9cc7ff, 0.5); rim.position.set(500, 200, -600); scene.add(rim);
  new ResizeObserver(resize).observe(host);
  resize();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || !pickMesh || !data) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hit = raycaster.intersectObject(pickMesh, false)[0];
    if (!hit) return;
    const sta = hit.point.x / lastOpts.lex + data.sta0;
    let best = 0;
    data.sections.forEach((s, i) => { if (Math.abs(s.station - sta) < Math.abs(data.sections[best].station - sta)) best = i; });
    if (lastOpts.onPick) lastOpts.onPick(best);
  });
  let last = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.1, ((now || performance.now()) - last) / 1000); last = now || performance.now();
    if (flowAnim) flowAnim(dt);
    if (tween) {
      tween.t = Math.min(1, tween.t + dt / tween.dur);
      const k = tween.t < 0.5 ? 4 * tween.t ** 3 : 1 - Math.pow(-2 * tween.t + 2, 3) / 2;
      camera.position.lerpVectors(tween.p0, tween.p1, k); controls.target.lerpVectors(tween.t0, tween.t1, k);
      if (tween.t >= 1) tween = null;
    } else if (follow) {
      // glide the orbit target (and camera with it) along the corridor to the selected station
      const dx = (follow.x - controls.target.x) * Math.min(1, dt * 6);
      controls.target.x += dx; camera.position.x += dx;
      if (Math.abs(follow.x - controls.target.x) < 0.05) follow = null;
    }
    controls.update(); renderer.render(scene, camera);
  })();
}
function resize() {
  const w = host.clientWidth || 600, h = host.clientHeight || 400;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}

function line(pts, color, width) {
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  return new THREE.Line(g, new THREE.LineBasicMaterial({ color, linewidth: width || 1 }));
}

function render(state, opts) {
  if (!renderer) init();
  lastOpts = opts;
  const secs = state.sections;
  if (!secs.length) return;
  const sta0 = secs[0].station;
  let zmin = Infinity, offMin = Infinity, offMax = -Infinity;
  for (const s of secs) for (const p of s.points) { zmin = Math.min(zmin, p.z); offMin = Math.min(offMin, p.off); offMax = Math.max(offMax, p.off); }
  data = { sections: secs, sta0, zmin };
  const X = sta => (sta - sta0) * opts.lex, Y = z => (z - zmin) * opts.vex, Z = off => off;
  if (group) { scene.remove(group); group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  group = new THREE.Group();

  // surface: resample every section on a shared offset grid, stitch neighbours
  const N = 160, step = (offMax - offMin) / N;
  const grid = secs.map(s => {
    const row = new Array(N + 1).fill(null);
    let k = 0;
    for (let j = 0; j <= N; j++) {
      const o = offMin + j * step;
      if (o < s.points[0].off - 1e-6 || o > s.points[s.points.length - 1].off + 1e-6) continue;
      while (k < s.points.length - 2 && s.points[k + 1].off < o) k++;
      const a = s.points[k], b = s.points[Math.min(k + 1, s.points.length - 1)];
      const t = b.off === a.off ? 0 : (o - a.off) / (b.off - a.off);
      row[j] = a.z + Math.max(0, Math.min(1, t)) * (b.z - a.z);
    }
    return row;
  });
  const pos = [], col = [], idx = [];
  const vid = secs.map(() => new Array(N + 1).fill(-1));
  // colour by what the ground is: pavement between the roadside hinges (flat parts, not the median ditch),
  // ditch bottoms darker, grass elsewhere with a little variation so slopes read as turf, not plastic
  const C = { road: new THREE.Color(0x585e66), shoulder: new THREE.Color(0x7b8088), grass: new THREE.Color(0x6f9a4a), grassHi: new THREE.Color(0x9bb46a), ditch: new THREE.Color(0x4f7a37), wet: new THREE.Color(0x3f6a5a), conc: new THREE.Color(0xb9b6ad) }, tmp = new THREE.Color();
  const hash = (a, b) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };
  let zmaxAll = -Infinity; grid.forEach(r => r.forEach(z => { if (z != null) zmaxAll = Math.max(zmaxAll, z); }));
  const byStation = new Map(state.results.map(r => [r.station.toFixed(3), r]));
  const concRuns = {};
  for (const side of ['L', 'M', 'R']) for (const r of (state.reaches[side] || [])) if (r.lining === 'concrete') (concRuns[side] = concRuns[side] || []).push(r);
  const inConc = (side, st) => (concRuns[side] || []).some(r => st >= r.staFrom - 1e-6 && st <= r.staTo + 1e-6);
  // roadway limits per station (inner slope tops of the roadside ditches), carried across stations where one is missing
  const lims = secs.map(s => { const r = byStation.get(s.station.toFixed(3)) || {}; return [r.L && !r.L.none ? Math.max(r.L.foreTop.off, r.L.backTop.off) : null, r.R && !r.R.none ? Math.min(r.R.foreTop.off, r.R.backTop.off) : null]; });
  for (const k of [0, 1]) { let last = null; lims.forEach(l => { if (l[k] == null) l[k] = last; else last = l[k]; }); last = null; for (let i = lims.length - 1; i >= 0; i--) { if (lims[i][k] == null) lims[i][k] = last; else last = lims[i][k]; } }
  secs.forEach((s, i) => {
    const res = byStation.get(s.station.toFixed(3)) || {};
    const L = res.L && !res.L.none ? res.L : null, R = res.R && !res.R.none ? res.R : null, Md = res.M && !res.M.none ? res.M : null;
    const ditches = [L, Md, R].filter(Boolean);
    const lo = lims[i][0], hi = lims[i][1];
    grid[i].forEach((z, j) => {
      if (z == null) return;
      const off = offMin + j * step;
      vid[i][j] = pos.length / 3;
      pos.push(X(s.station), Y(z), Z(off));
      const zl = grid[i][j - 1], zr = grid[i][j + 1];
      const cs = zl != null && zr != null ? Math.abs(zr - zl) / (2 * step) : 0;
      const dIn = ditches.find(d => off >= Math.min(d.foreTop.off, d.backTop.off) - 1e-6 && off <= Math.max(d.foreTop.off, d.backTop.off) + 1e-6);
      const n = hash(i, j) * 0.18 - 0.09;
      if (dIn) {
        const sideKey = dIn === L ? 'L' : dIn === R ? 'R' : 'M';
        const depth = z - dIn.fl;
        if (inConc(sideKey, s.station) && depth < dIn.Dd * 0.9) tmp.copy(C.conc);
        else tmp.copy(depth < 0.35 ? C.wet : C.ditch).lerp(C.grass, Math.min(1, depth / Math.max(0.5, dIn.Dd)));
      } else if (lo != null && hi != null && off > lo && off < hi && cs < 0.09) tmp.copy(cs < 0.045 ? C.road : C.shoulder);
      else tmp.copy(C.grass).lerp(C.grassHi, Math.max(0, Math.min(1, (z - zmin) / Math.max(1e-6, zmaxAll - zmin))) * 0.6);
      tmp.offsetHSL(0, 0, n * (tmp.equals(C.road) ? 0.25 : 1) * 0.35);
      col.push(tmp.r, tmp.g, tmp.b);
    });
  });
  for (let i = 0; i + 1 < secs.length; i++) for (let j = 0; j < N; j++) {
    const a = vid[i][j], b = vid[i + 1][j], c = vid[i + 1][j + 1], d = vid[i][j + 1];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    idx.push(a, b, c, a, c, d);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sg.setIndex(idx); sg.computeVertexNormals();
  pickMesh = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, transparent: !opts.surf, opacity: opts.surf ? 1 : 0, depthWrite: opts.surf, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  group.add(pickMesh);
  // earthen skirt under the corridor so the cut reads as a solid
  if (opts.surf) {
    const sk = [], ski = [], base = -Math.max(3, (zmaxAll - zmin) * 0.25) * opts.vex;
    const edge = (j) => secs.map((s, i) => grid[i][j] != null ? [X(s.station), Y(grid[i][j]), Z(offMin + j * step)] : null);
    for (const j of [0, N]) {
      let jj = j; while (jj >= 0 && jj <= N && secs.every((_, i) => grid[i][jj] == null)) jj += j ? -1 : 1;
      const e = edge(jj);
      for (let i = 0; i + 1 < e.length; i++) { if (!e[i] || !e[i + 1]) continue; const k = sk.length / 3; sk.push(...e[i], e[i][0], base, e[i][2], ...e[i + 1], e[i + 1][0], base, e[i + 1][2]); ski.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const skg = new THREE.BufferGeometry(); skg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3)); skg.setIndex(ski); skg.computeVertexNormals();
    group.add(new THREE.Mesh(skg, new THREE.MeshStandardMaterial({ color: 0x8a6e4b, roughness: 1, side: THREE.DoubleSide })));
  }

  // section lines, one draw call for all stations
  const segPos = [];
  for (const s of secs) for (let k = 0; k + 1 < s.points.length; k++) {
    const a = s.points[k], b = s.points[k + 1];
    if ((a.corridor || '') !== (b.corridor || '')) continue;
    segPos.push(X(s.station), Y(a.z) + 0.02, Z(a.off), X(s.station), Y(b.z) + 0.02, Z(b.off));
  }
  const segGeo = new THREE.BufferGeometry(); segGeo.setAttribute('position', new THREE.Float32BufferAttribute(segPos, 3));
  group.add(new THREE.LineSegments(segGeo, new THREE.LineBasicMaterial({ color: 0x2b3440, transparent: true, opacity: secs.length > 400 ? 0.12 : 0.28 })));
  // ditch flowlines and slope tops
  for (const side of ['L', 'M', 'R']) {
    const runs = { fl: [], ft: [], bt: [] };
    const flush = () => {
      if (runs.fl.length > 1) { group.add(line(runs.fl, 0x1565c0)); group.add(line(runs.ft, 0xc26a00)); group.add(line(runs.bt, 0xc26a00)); }
      runs.fl = []; runs.ft = []; runs.bt = [];
    };
    state.results.forEach(r => {
      const d = r[side];
      if (!d || d.none) { flush(); return; }
      runs.fl.push(new THREE.Vector3(X(r.station), Y(d.fl) + 0.3, Z(d.flOff)));
      runs.ft.push(new THREE.Vector3(X(r.station), Y(d.foreTop.z) + 0.3, Z(d.foreTop.off)));
      runs.bt.push(new THREE.Vector3(X(r.station), Y(d.backTop.z) + 0.3, Z(d.backTop.off)));
    });
    flush();
    // flowline markers (instanced) so single-station ditches still show
    const found = state.results.filter(r => r[side] && !r[side].none);
    if (found.length) {
      const im = new THREE.InstancedMesh(new THREE.SphereGeometry(Math.max(0.4, (offMax - offMin) / 260), 8, 6), new THREE.MeshBasicMaterial({ color: 0x1565c0 }), found.length);
      const mt = new THREE.Matrix4();
      found.forEach((r, k) => { const d = r[side]; mt.makeTranslation(X(r.station), Y(d.fl) + 0.3, Z(d.flOff)); im.setMatrixAt(k, mt); });
      if (found.some(r => r[side].edited)) found.forEach((r, k) => im.setColorAt(k, new THREE.Color(r[side].edited ? 0x7b1fa2 : 0x1565c0)));
      group.add(im);
    }
  }
  addWater(state, opts, X, Y, Z, offMax - offMin);
  addLabels(state, X, Y, Z, offMin, offMax, zmaxAll);
  scene.add(group);
  data.view = { X, Y, Z, offMin, offMax, zmin, zmax: zmaxAll, len: X(secs[secs.length - 1].station) };
  scene.fog = new THREE.Fog(document.documentElement.getAttribute('data-ht-scheme') === 'dark' ? 0x1b3042 : 0xe6eef2, Math.max(400, data.view.len * 0.9), Math.max(1500, data.view.len * 3));
  selLine = null;
  select(state.sel);

  if (!fitted || opts._refit) {
    const box = new THREE.Box3().setFromObject(group), sph = box.getBoundingSphere(new THREE.Sphere());
    const dist = sph.radius / Math.sin(camera.fov * Math.PI / 360) * 0.62;
    const dir = new THREE.Vector3(-0.45, 0.55, 0.7).normalize();
    camera.position.copy(sph.center).addScaledVector(dir, dist);
    controls.target.copy(sph.center); camera.near = dist / 1000; camera.far = dist * 20; camera.updateProjectionMatrix();
    fitted = true; view = 'overview';
  }
}

/* Text that always faces the camera: station ticks along the left edge, ditch names with their flow direction, sag pins. */
function label(text, o) {
  o = o || {};
  const fs = 44, pad = 14, cv = document.createElement('canvas'), cx = cv.getContext('2d');
  cx.font = '700 ' + fs + 'px Barlow, system-ui, sans-serif';
  const w = Math.ceil(cx.measureText(text).width) + pad * 2, h = fs + pad * 1.4;
  cv.width = w; cv.height = h;
  cx.font = '700 ' + fs + 'px Barlow, system-ui, sans-serif';
  cx.fillStyle = o.bg || 'rgba(15,42,61,.82)';
  const r = h / 2; cx.beginPath(); cx.moveTo(r, 0); cx.arcTo(w, 0, w, h, r); cx.arcTo(w, h, 0, h, r); cx.arcTo(0, h, 0, 0, r); cx.arcTo(0, 0, w, 0, r); cx.fill();
  cx.fillStyle = o.color || '#fff'; cx.textBaseline = 'middle'; cx.fillText(text, pad, h / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, fog: false, sizeAttenuation: false }));
  const scale = o.px || 0.022; sp.scale.set(scale * w / h, scale, 1); sp.renderOrder = 10;
  return sp;
}
function addLabels(state, X, Y, Z, offMin, offMax, zmax) {
  const secs = state.sections, width = offMax - offMin, size = Math.max(3, width / 28);
  const span = secs[secs.length - 1].station - secs[0].station;
  const step = [50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find(k => span / k <= 10) || 50000;
  const fmt = v => { const a = Math.floor(v / 100); return a + '+' + String(Math.round(v - a * 100)).padStart(2, '0'); };
  for (let st = Math.ceil(secs[0].station / step) * step; st <= secs[secs.length - 1].station + 1e-6; st += step) {
    const sp = label(fmt(st), { px: 0.017, bg: 'rgba(255,255,255,.9)', color: '#0f2a3d' });
    sp.position.set(X(st), Y(zmax) + size * 1.2, Z(offMin) - size * 1.5); group.add(sp);
  }
  const SN = { L: 'Left', M: 'Median', R: 'Right' };
  for (const side of ['L', 'M', 'R']) for (const run of (state.reaches[side] && state.reaches[side].runs) || []) {
    const mid = run.reaches[Math.floor(run.reaches.length / 2)]; if (!mid) continue;
    const bad = run.reaches.some(r => r.cap === 'OVER' || r.erodes), warn = run.reaches.some(r => r.fbOk === false);
    const sp = label((run.name || SN[side] + ' ditch ' + run.id) + '  ' + (run.dir > 0 ? '→' : '←'), { px: 0.022, bg: bad ? 'rgba(181,56,42,.9)' : warn ? 'rgba(185,120,0,.92)' : 'rgba(21,94,140,.9)' });
    sp.position.set(X((mid.staFrom + mid.staTo) / 2), Y(Math.max(mid.flFrom + mid.Dd, mid.flFrom)) + size * 1.6, Z(mid.offFrom)); group.add(sp);
    if (run.joins && run.id < run.joins) {
      const r0 = run.dir > 0 ? run.reaches[run.reaches.length - 1] : run.reaches[0];
      const fl = run.dir > 0 ? r0.flTo : r0.flFrom, off = run.dir > 0 ? r0.offTo : r0.offFrom;
      const pin = new THREE.Mesh(new THREE.ConeGeometry(size * 0.35, size * 1.1, 16), new THREE.MeshStandardMaterial({ color: 0xd32f2f, emissive: 0x5a0d0d, roughness: 0.4 }));
      pin.rotation.z = Math.PI; pin.position.set(X(run.outfall), Y(fl) + size * 1.1, Z(off)); group.add(pin);
      const t = label('Sag ' + fmt(run.outfall), { px: 0.019, bg: 'rgba(211,47,47,.92)' }); t.position.set(X(run.outfall), Y(fl) + size * 2.4, Z(off)); group.add(t);
    }
  }
}

/* Camera presets, eased: overview (3/4 from the left), along the corridor at the selected station, plan, and the section head-on. */
function setView(name) {
  if (!data || !data.view) return;
  const v = data.view, s = data.sections[lastSel] || data.sections[0];
  const x = v.X(s.station), w = v.offMax - v.offMin, zc = v.Z((v.offMin + v.offMax) / 2), yc = v.Y((v.zmin + v.zmax) / 2);
  let p1, t1;
  if (name === 'overview') {
    const box = new THREE.Box3().setFromObject(group), sph = box.getBoundingSphere(new THREE.Sphere());
    const dist = sph.radius / Math.sin(camera.fov * Math.PI / 360) * 0.62;
    t1 = sph.center.clone(); p1 = sph.center.clone().addScaledVector(new THREE.Vector3(-0.45, 0.55, 0.7).normalize(), dist);
  } else if (name === 'along') {
    t1 = new THREE.Vector3(x + w * 0.9, v.Y(v.zmin), zc); p1 = new THREE.Vector3(x - w * 0.75, v.Y(v.zmax) + w * 0.45, zc + w * 0.55);
  } else if (name === 'plan') {
    t1 = new THREE.Vector3(x, yc, zc); p1 = new THREE.Vector3(x, yc + Math.max(w * 1.6, v.len * 0.7), zc + 0.01);
  } else {
    t1 = new THREE.Vector3(x, yc, zc); p1 = new THREE.Vector3(x - w * 1.35, yc + w * 0.12, zc);
  }
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, t: 0, dur: 0.9 };
  follow = null; view = name;
}

/* Water at normal depth in each reach: a surface between the two end stations at FL + y, cut to the ditch
   section, colored by status (blue OK, amber freeboard < 0.5 ft, red over capacity), plus particles that
   move toward the run's outfall at a speed scaled to the velocity. */
function waterEdges(pts, wl) {
  // pts: [[off, z]] across the ditch, low point inside; returns [leftOff, rightOff] where the water meets the slopes
  let iMin = 0; pts.forEach((p, i) => { if (p[1] < pts[iMin][1]) iMin = i; });
  let l = pts[0][0], r = pts[pts.length - 1][0];
  for (let i = iMin; i > 0; i--) { const a = pts[i - 1], b = pts[i]; if (a[1] >= wl) { l = b[0] + (a[0] - b[0]) * (wl - b[1]) / ((a[1] - b[1]) || 1e-9); break; } }
  for (let i = iMin; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1]; if (b[1] >= wl) { r = a[0] + (b[0] - a[0]) * (wl - a[1]) / ((b[1] - a[1]) || 1e-9); break; } }
  return [l, r];
}
function addWater(state, opts, X, Y, Z, width) {
  const parts = [];
  const byStation = new Map(state.results.map(r => [r.station.toFixed(3), r]));
  const pGeo = new THREE.SphereGeometry(Math.max(0.35, width / 320), 6, 4);
  const mats = { ok: 0x1e88e5, fb: 0xf59e0b, over: 0xe53935, er: 0x8e24aa };
  for (const side of ['L', 'M', 'R']) {
    for (const r of state.reaches[side] || []) {
      if (r.y == null || !(r.Q > 0)) continue;
      const a = byStation.get(r.staFrom.toFixed(3)), b = byStation.get(r.staTo.toFixed(3));
      const da = a && a[side], db = b && b[side];
      if (!da || !db || da.none || db.none) continue;
      const over = r.cap ? r.cap === 'OVER' : r.trap && r.Q > r.trap.Q, fbLow = r.fbOk != null ? !r.fbOk : r.Dd - r.y < 0.5;
      const color = over ? mats.over : r.erodes ? mats.er : fbLow ? mats.fb : mats.ok;
      const y = Math.min(r.y, r.Dd);
      const wa = da.fl + y, wb = db.fl + y;
      const [la, ra] = waterEdges(da.pts, wa), [lb, rb] = waterEdges(db.pts, wb);
      const v = [X(r.staFrom), Y(wa) + 0.05, Z(la), X(r.staFrom), Y(wa) + 0.05, Z(ra), X(r.staTo), Y(wb) + 0.05, Z(rb), X(r.staTo), Y(wb) + 0.05, Z(lb)];
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
      group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.25, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })));
      // particles along the flowline, moving toward the outfall
      const V = r.Q / (r.B * y + 0.5 * (r.Z1 + r.Z2) * y * y);
      const count = Math.max(2, Math.round(r.length / 25));
      const start = r.grade >= 0 ? { s: r.staFrom, z: wa, o: da.flOff } : { s: r.staTo, z: wb, o: db.flOff };
      const end = r.grade >= 0 ? { s: r.staTo, z: wb, o: db.flOff } : { s: r.staFrom, z: wa, o: da.flOff };
      for (let k = 0; k < count; k++) parts.push({ t: k / count, rate: V / r.length, start, end });
    }
  }
  if (!parts.length) { flowAnim = null; return; }
  const im = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), parts.length);
  const mt = new THREE.Matrix4();
  const place = (p, k) => {
    const { t, start, end } = p;
    mt.makeTranslation(X(start.s + (end.s - start.s) * t), Y(start.z + (end.z - start.z) * t) + 0.12, Z(start.o + (end.o - start.o) * t));
    im.setMatrixAt(k, mt);
  };
  parts.forEach(place); im.instanceMatrix.needsUpdate = true;
  group.add(im);
  // 1 s on screen = 4 s of flow, so a 3 ft/s ditch crosses a 50 ft reach in about 4 s
  flowAnim = dt => { parts.forEach((p, k) => { p.t = (p.t + dt * 4 * p.rate) % 1; place(p, k); }); im.instanceMatrix.needsUpdate = true; };
}

let follow = null, lastSel = 0;
function select(i, opts) {
  if (!data || !group) return;
  if (opts) lastOpts = Object.assign({}, lastOpts, opts, { onPick: lastOpts.onPick });
  if (selLine) { group.remove(selLine); selLine.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const s = data.sections[i]; if (!s) return;
  const X = sta => (sta - data.sta0) * lastOpts.lex, Y = z => (z - data.zmin) * lastOpts.vex;
  selLine = new THREE.Group();
  selLine.add(line(s.points.map(p => new THREE.Vector3(X(s.station), Y(p.z) + 0.15, p.off)), 0xd32f2f));
  group.add(selLine); lastSel = i;
  if (view === 'along' || view === 'section') { if (opts) setView(view); }
  if (lastOpts.follow && opts && view !== 'along' && view !== 'section') follow = { x: X(s.station), t: 0 };
}

window.XS3D = { render, select, view: setView };
window.dispatchEvent(new Event('xs3d-ready'));
})();
