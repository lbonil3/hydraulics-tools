#!/usr/bin/env node
/* Writes essence/audio/README.md (how to record the narration, with the full script),
   essence/audio/narration.csv (every file) and essence/audio/narration-new.csv (only the chapters
   that were never recorded) from the beats in essence/ch-*.js.
   Run it again whenever the narration text changes:  node scripts/narration-script.js
   With --check it only reports whether the files are up to date (used by essence/test.js). */
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'essence');
const E = require(path.join(root, 'essence.js'));
for (const f of ['ch-basics.js', 'ch-hydro.js', 'ch-road.js', 'ch-cross.js', 'ch-flood.js']) require(path.join(root, f));
const dir = path.join(root, 'audio');
/* chapters whose MP3s are recorded (all 273 files, December 2026). If you change a beat's words in one
   of these, its MP3 must be recorded again. A new chapter stays out of this list until its MP3s arrive. */
const RECORDED = ['odds', 'ditch', 'energy', 'critical', 'rain', 'idf', 'tc', 'cn', 'unit', 'clark', 'regress', 'gutter', 'sag', 'pipe', 'riprap',
  'pond', 'route', 'pump', 'culvert', 'outlet', 'bridge', 'scour', 'step', 'split', 'floodway', 'settle'];

function rows() {
  const out = [];
  for (const ch of E.chapters) ch.beats.forEach((b, i) => {
    out.push({ chapter: ch, file: ch.id + '-' + String(i + 1).padStart(2, '0') + '.mp3', text: b.ask ? b.ask + ' [pause 2 seconds] ' + b.say : b.say, recorded: RECORDED.includes(ch.id) });
  });
  return out;
}
function csv(R) { return ['file,text'].concat(R.map((r) => r.file + ',"' + r.text.replace(/"/g, '""') + '"')).join('\n') + '\n'; }
function build() {
  const R = rows(), fresh = R.filter((r) => !r.recorded), freshCh = E.chapters.filter((c) => !RECORDED.includes(c.id));
  let md = '# Recording the narration for "Essence of Hydraulics"\n\n' +
    'The app plays a recorded MP3 for each step when the file exists in `essence/audio/`. ' +
    'When a file is missing it falls back to the browser\'s own voice, so recordings can be added a chapter at a time.\n\n' +
    '## What still needs recording\n\n' +
    (fresh.length ? 'The ' + (R.length - fresh.length) + ' files for the recorded chapters are done. ' +
      '**' + fresh.length + ' new files** are needed for ' + freshCh.length + ' new chapters. They are all in `narration-new.csv`, and in the script below under the chapters marked *new*.\n\n'
      : 'Nothing. All ' + R.length + ' files are recorded. If a chapter\'s words change, re-record just the files whose text changed, and add any new chapter to the RECORDED list in `scripts/narration-script.js` once its files arrive.\n\n') +
    '## Speed\n\n' +
    'Record at a normal, calm pace (about 135 to 145 words a minute), the same as the first recordings. ' +
    'The app plays everything at **1.5× by default** without changing the pitch, and the viewer can pick 1×, 1.25×, 1.5×, 1.75× or 2×. ' +
    'Recording fast instead would make 1× the only comfortable speed and 1.5× too fast.\n\n' +
    '## What to ask the voice tool for\n\n' +
    '- **Voice:** the same calm, warm male US voice as the first recordings, if the tool still has it. Otherwise one calm, warm, unhurried narrator for every file, like a patient teacher at a whiteboard.\n' +
    '- **Pace:** slow and even, about 135 to 145 words a minute, with a clear breath between sentences.\n' +
    '- **Where the script says `[pause 2 seconds]`:** leave two seconds of silence. Do not read the words in brackets.\n' +
    '- **No music, no sound effects,** and about a quarter second of silence at the start and end of each file.\n' +
    '- **Format:** MP3, mono, 44.1 kHz, 96 to 128 kbps. One file per row, named exactly as shown (lower case).\n\n' +
    '## How to say a few things\n\n' +
    '- Single letters are read as letters: "Q equals C times i times A", "S", "n", "R", "h", "K", "D 50".\n' +
    '- "HY-8" is "H Y eight". "HEC-RAS" is "heck rass". "HEC-HMS" is "heck H M S". "HEC-14" is "heck fourteen", "HEC-18" is "heck eighteen".\n' +
    '- "FEMA" is "fee-muh". "CLOMR" is "clo-mer". "2D" is "two D".\n' +
    '- "0.35" is "zero point three five". "0.0015" is "zero point zero zero one five".\n' +
    '- "3,600" is "thirty-six hundred". "12,000" is "twelve thousand".\n\n' +
    '## Prompt you can paste into the voice tool\n\n' +
    '> Read each line below as a separate MP3 file with the file name given. Use one calm, warm, unhurried narrator voice for all of them, at about 140 words a minute, with a short breath between sentences. Where a line contains [pause 2 seconds], leave two seconds of silence and do not read the bracket. No music or effects. Export MP3, mono, 44.1 kHz, 128 kbps.\n\n' +
    'Then paste the lines for one chapter at a time from the script below, or upload `narration-new.csv` if the tool takes a spreadsheet.\n\n' +
    '## Where the files go\n\n' +
    'Put the MP3s in `essence/audio/`. On GitHub: open that folder, choose **Add file**, then **Upload files**, drag the MP3s in, and press **Commit changes**. ' +
    'Or send them as a zip in the project chat. A minute or two after they are on GitHub the live app uses them. Nothing else needs to change.\n\n' +
    '## The script (' + R.length + ' files)\n';
  let cur = null;
  for (const r of R) {
    if (r.chapter !== cur) { cur = r.chapter; md += '\n### Chapter ' + cur.n + ': ' + cur.title + (r.recorded ? ' (recorded)' : ' (*new*)') + '\n\n| File | What to say |\n| --- | --- |\n'; }
    md += '| `' + r.file + '` | ' + r.text.replace(/\|/g, '/') + ' |\n';
  }
  return { 'README.md': md, 'narration.csv': csv(R), 'narration-new.csv': csv(fresh) };
}
const files = build();
if (require.main === module) {
  let stale = 0;
  for (const name of Object.keys(files)) {
    const p = path.join(dir, name), have = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
    if (process.argv.includes('--check')) { if (have !== files[name]) { stale++; console.log('out of date: essence/audio/' + name); } }
    else { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, files[name]); console.log('wrote essence/audio/' + name); }
  }
  process.exit(stale ? 1 : 0);
}
module.exports = { build, rows, RECORDED };
