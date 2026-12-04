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
let renderer, scene, camera, controls, group, selLine, pickMesh, data = null, lastOpts = null, fitted = false;
const raycaster = new THREE.Raycaster();

function init() {
  host.innerHTML = '';
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  host.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(40, 1, 0.5, 50000);
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 1.2); sun.position.set(-300, 600, 400); scene.add(sun);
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
    if (follow) {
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
  const cLow = new THREE.Color(0x6d8f5a), cHigh = new THREE.Color(0xc9c2a6), tmp = new THREE.Color();
  let zmaxAll = -Infinity; grid.forEach(r => r.forEach(z => { if (z != null) zmaxAll = Math.max(zmaxAll, z); }));
  secs.forEach((s, i) => grid[i].forEach((z, j) => {
    if (z == null) return;
    vid[i][j] = pos.length / 3;
    pos.push(X(s.station), Y(z), Z(offMin + j * step));
    tmp.copy(cLow).lerp(cHigh, (z - zmin) / Math.max(1e-6, zmaxAll - zmin));
    col.push(tmp.r, tmp.g, tmp.b);
  }));
  for (let i = 0; i + 1 < secs.length; i++) for (let j = 0; j < N; j++) {
    const a = vid[i][j], b = vid[i + 1][j], c = vid[i + 1][j + 1], d = vid[i][j + 1];
    if (a < 0 || b < 0 || c < 0 || d < 0) continue;
    idx.push(a, b, c, a, c, d);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  sg.setIndex(idx); sg.computeVertexNormals();
  pickMesh = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: !opts.surf, opacity: opts.surf ? 1 : 0, depthWrite: opts.surf, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  group.add(pickMesh);

  // section lines, one draw call for all stations
  const segPos = [];
  for (const s of secs) for (let k = 0; k + 1 < s.points.length; k++) {
    const a = s.points[k], b = s.points[k + 1];
    if ((a.corridor || '') !== (b.corridor || '')) continue;
    segPos.push(X(s.station), Y(a.z) + 0.02, Z(a.off), X(s.station), Y(b.z) + 0.02, Z(b.off));
  }
  const segGeo = new THREE.BufferGeometry(); segGeo.setAttribute('position', new THREE.Float32BufferAttribute(segPos, 3));
  group.add(new THREE.LineSegments(segGeo, new THREE.LineBasicMaterial({ color: 0x3a4652, transparent: true, opacity: secs.length > 400 ? 0.35 : 0.8 })));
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
  scene.add(group);
  selLine = null;
  select(state.sel);

  if (!fitted || opts._refit) {
    const box = new THREE.Box3().setFromObject(group), sph = box.getBoundingSphere(new THREE.Sphere());
    const dist = sph.radius / Math.sin(camera.fov * Math.PI / 360) * 0.62;
    const dir = new THREE.Vector3(-0.45, 0.55, 0.7).normalize();
    camera.position.copy(sph.center).addScaledVector(dir, dist);
    controls.target.copy(sph.center); camera.near = dist / 1000; camera.far = dist * 20; camera.updateProjectionMatrix();
    fitted = true;
  }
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
      group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false })));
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

let follow = null;
function select(i, opts) {
  if (!data || !group) return;
  if (opts) lastOpts = Object.assign({}, lastOpts, opts, { onPick: lastOpts.onPick });
  if (selLine) { group.remove(selLine); selLine.geometry.dispose(); }
  const s = data.sections[i]; if (!s) return;
  const X = sta => (sta - data.sta0) * lastOpts.lex, Y = z => (z - data.zmin) * lastOpts.vex;
  selLine = line(s.points.map(p => new THREE.Vector3(X(s.station), Y(p.z) + 0.15, p.off)), 0xd32f2f);
  group.add(selLine);
  if (lastOpts.follow && opts) follow = { x: X(s.station), t: 0 };
}

window.XS3D = { render, select };
window.dispatchEvent(new Event('xs3d-ready'));
})();
