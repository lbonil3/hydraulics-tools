#!/usr/bin/env node
/* Writes guide/audio/README.md (how to record the narration, with the full script) and
   guide/audio/narration.csv (file name, text) from the beats in guide/essence.js.
   Run it again whenever the narration text changes:  node scripts/narration-script.js
   With --check it only reports whether the two files are up to date (used by guide/test.js). */
const fs = require('fs');
const path = require('path');
const E = require(path.join(__dirname, '..', 'guide', 'essence.js'));
const dir = path.join(__dirname, '..', 'guide', 'audio');

function rows() {
  const out = [];
  for (const ch of E.chapters) ch.beats.forEach((b, i) => {
    out.push({ chapter: ch, file: ch.id + '-' + String(i + 1).padStart(2, '0') + '.mp3', text: b.ask ? b.ask + ' [pause 2 seconds] ' + b.say : b.say });
  });
  return out;
}
function build() {
  const R = rows();
  const csv = ['file,text'].concat(R.map((r) => r.file + ',"' + r.text.replace(/"/g, '""') + '"')).join('\n') + '\n';
  let md = '# Recording the narration for "Essence of hydraulics"\n\n' +
    'The guide plays a recorded MP3 for each step when the file exists in `guide/audio/essence/`. ' +
    'When a file is missing it falls back to the browser\'s own voice, so you can add recordings a chapter at a time.\n\n' +
    '## What to ask the voice tool for\n\n' +
    '- **Voice:** one calm, warm, unhurried narrator for every file. Low to medium pitch, soft delivery, like a patient teacher explaining at a whiteboard. Not an announcer, not a salesperson.\n' +
    '- **Pace:** slow and even, about 135 to 145 words a minute, with a clear breath between sentences.\n' +
    '- **Where the script says `[pause 2 seconds]`:** leave two seconds of silence. Do not read the words in brackets.\n' +
    '- **No music, no sound effects,** and about a quarter second of silence at the start and end of each file.\n' +
    '- **Format:** MP3, mono, 44.1 kHz, 96 to 128 kbps. One file per row, named exactly as shown (lower case).\n' +
    '- **Same voice and settings for all ' + R.length + ' files,** so the chapters sound alike.\n\n' +
    '## How to say a few things\n\n' +
    '- Single letters are read as letters: "Q equals C times i times A", "S", "n", "R", "h", "K".\n' +
    '- "HY-8" is "H Y eight". "0.35" is "zero point three five". "0.9" is "zero point nine". "0.5" is "zero point five".\n' +
    '- "3,600" is "thirty-six hundred". "54,000" is "fifty-four thousand". "90,000" is "ninety thousand".\n\n' +
    '## Prompt you can paste into the voice tool\n\n' +
    '> Read each line below as a separate MP3 file with the file name given. Use one calm, warm, unhurried narrator voice for all of them, at about 140 words a minute, with a short breath between sentences. Where a line contains [pause 2 seconds], leave two seconds of silence and do not read the bracket. No music or effects. Export MP3, mono, 44.1 kHz, 128 kbps.\n\n' +
    'Then paste the lines for one chapter at a time from the script below, or upload `narration.csv` from this folder if the tool takes a spreadsheet.\n\n' +
    '## Where the files go\n\n' +
    'Put all the MP3s in `guide/audio/essence/`. On GitHub: open that folder, choose **Add file**, then **Upload files**, drag the MP3s in, and press **Commit changes**. ' +
    'A minute or two later the live guide uses them. Nothing else needs to change.\n\n' +
    '## The script (' + R.length + ' files)\n';
  let cur = null;
  for (const r of R) {
    if (r.chapter !== cur) { cur = r.chapter; md += '\n### Chapter ' + cur.n + ': ' + cur.title + '\n\n| File | What to say |\n| --- | --- |\n'; }
    md += '| `' + r.file + '` | ' + r.text.replace(/\|/g, '/') + ' |\n';
  }
  return { 'README.md': md, 'narration.csv': csv };
}
const files = build();
if (require.main === module) {
  let stale = 0;
  for (const name of Object.keys(files)) {
    const p = path.join(dir, name), have = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
    if (process.argv.includes('--check')) { if (have !== files[name]) { stale++; console.log('out of date: guide/audio/' + name); } }
    else { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(p, files[name]); console.log('wrote guide/audio/' + name); }
  }
  process.exit(stale ? 1 : 0);
}
module.exports = { build, rows };
