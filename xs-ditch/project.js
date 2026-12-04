/* XS Ditch projects: undo/redo history, project files, and saved projects on this device (IndexedDB).
   The "doc" is everything you decide: settings, station edits, per-reach C/A, Q per ditch, lining / n per ditch. */
(function (root) {
  'use strict';
  const VERSION = 1;

  /** Undo/redo over JSON snapshots of the doc. push() after each change you make. */
  function History(limit) {
    this.limit = limit || 200; this.stack = []; this.at = -1;
  }
  History.prototype.reset = function (doc) { this.stack = [JSON.stringify(doc)]; this.at = 0; };
  History.prototype.push = function (doc, label) {
    const s = JSON.stringify(doc);
    if (this.stack[this.at] === s) return false;
    this.stack.length = this.at + 1;
    this.stack.push(s); this.labels = this.labels || []; this.labels[this.stack.length - 1] = label || '';
    if (this.stack.length > this.limit) { this.stack.shift(); this.labels.shift(); }
    this.at = this.stack.length - 1;
    return true;
  };
  History.prototype.canUndo = function () { return this.at > 0; };
  History.prototype.canRedo = function () { return this.at < this.stack.length - 1; };
  History.prototype.undo = function () { if (!this.canUndo()) return null; const label = (this.labels || [])[this.at]; this.at--; return { doc: JSON.parse(this.stack[this.at]), label }; };
  History.prototype.redo = function () { if (!this.canRedo()) return null; this.at++; return { doc: JSON.parse(this.stack[this.at]), label: (this.labels || [])[this.at] }; };

  /* ---------- sections, compact ---------- */
  function packSections(sections) {
    return sections.map(s => {
      const o = { s: s.station, p: s.points.map(p => { const a = [+p.off.toFixed(4), +p.z.toFixed(4)]; if (p.name || p.style || p.corridor) a.push(p.name || ''); if (p.style || p.corridor) a.push(p.style || ''); if (p.corridor) a.push(p.corridor); return a; }) };
      if (s.label && s.label !== '') o.l = s.label;
      if (s.eg) o.eg = s.eg.map(p => [+p.off.toFixed(4), +p.z.toFixed(4)]);
      return o;
    });
  }
  function unpackSections(list) {
    return (list || []).map(o => ({
      station: o.s, label: o.l || '',
      points: o.p.map(a => ({ off: a[0], z: a[1], name: a[2] || '', style: a[3] || '', corridor: a[4] || '' })),
      eg: o.eg ? o.eg.map(a => ({ off: a[0], z: a[1] })) : null
    }));
  }

  /** Project file contents (JSON). */
  function toFile(p) {
    return JSON.stringify({ xsDitchProject: VERSION, name: p.name || '', file: p.file || '', format: p.format || '', savedAt: p.savedAt || new Date().toISOString(),
      warnings: p.warnings || [], doc: p.doc, sections: packSections(p.sections) });
  }
  function isProjectText(text) { return /^\s*\{\s*"xsDitchProject"\s*:/.test(String(text).slice(0, 200)); }
  function fromFile(text) {
    const o = JSON.parse(text);
    if (!o || !o.xsDitchProject) throw new Error('not an XS Ditch project file');
    if (o.xsDitchProject > VERSION) throw new Error('this project was saved by a newer version of XS Ditch');
    return { name: o.name, file: o.file, format: o.format, savedAt: o.savedAt, warnings: o.warnings || [], doc: o.doc || {}, sections: unpackSections(o.sections) };
  }

  /* ---------- saved on this device ---------- */
  const DB = 'xs-ditch', STORE = 'projects';
  function open() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('no IndexedDB'));
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => { const db = rq.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' }); };
      rq.onsuccess = () => resolve(rq.result);
      rq.onerror = () => reject(rq.error);
    });
  }
  function tx(mode, fn) {
    return open().then(db => new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode), st = t.objectStore(STORE);
      const rq = fn(st);
      t.oncomplete = () => resolve(rq && rq.result);
      t.onerror = () => reject(t.error);
    }));
  }
  const store = {
    save(p) { return tx('readwrite', st => st.put({ id: p.id, name: p.name, file: p.file, savedAt: new Date().toISOString(), summary: p.summary || '', body: toFile(p) })); },
    list() { return tx('readonly', st => st.getAll()).then(all => (all || []).map(x => ({ id: x.id, name: x.name, file: x.file, savedAt: x.savedAt, summary: x.summary, size: x.body ? x.body.length : 0 })).sort((a, b) => b.savedAt.localeCompare(a.savedAt))); },
    load(id) { return tx('readonly', st => st.get(id)).then(x => { if (!x) throw new Error('project not found'); return Object.assign(fromFile(x.body), { id: x.id }); }); },
    remove(id) { return tx('readwrite', st => st.delete(id)); }
  };
  const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const API = { VERSION, History, packSections, unpackSections, toFile, fromFile, isProjectText, store, newId };
  if (typeof module !== 'undefined') module.exports = API; else root.XSProject = API;
})(typeof window !== 'undefined' ? window : globalThis);
