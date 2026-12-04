/* XS Ditch: read big report files off the main thread so the page stays responsive. */
/* global XSParse, XSProject */
importScripts('parse.js', 'project.js');
self.onmessage = function (e) {
  const t0 = performance.now();
  try {
    const text = XSParse.decodeBytes(new Uint8Array(e.data.buf));
    if (XSProject.isProjectText(text)) { self.postMessage({ ok: true, project: text }); return; }
    const res = XSParse.parseReport(text, e.data.name);
    self.postMessage({ ok: true, res, ms: performance.now() - t0 });
  } catch (err) {
    self.postMessage({ ok: false, error: err && err.message ? err.message : String(err) });
  }
};
