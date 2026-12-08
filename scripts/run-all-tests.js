#!/usr/bin/env node
// Runs every tool's tests: any file named test.js or test-*.js in a top-level folder,
// plus the home page check. New test files are picked up automatically.
// Run: node scripts/run-all-tests.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const files = [];
for (const dir of fs.readdirSync(root, { withFileTypes: true })) {
  if (!dir.isDirectory() || dir.name.startsWith('.') || dir.name === 'node_modules') continue;
  for (const f of fs.readdirSync(path.join(root, dir.name)).sort()) {
    if (/^test(-[\w-]+)?\.js$/.test(f)) files.push(path.join(dir.name, f));
  }
}
files.sort();
files.push(path.join('scripts', 'check-home.js'));

const failed = [];
for (const f of files) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [f], { cwd: root, encoding: 'utf8', timeout: 10 * 60 * 1000 });
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const ok = r.status === 0;
  const last = ((r.stdout || '') + (r.stderr || '')).trim().split('\n').pop() || '';
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${f}  (${secs}s)  ${last.slice(0, 100)}`);
  if (!ok) {
    failed.push(f);
    const label = process.env.GITHUB_ACTIONS ? `::group::Output of ${f}` : `--- output of ${f} ---`;
    console.log(label);
    console.log(r.stdout || '');
    console.log(r.stderr || '');
    if (r.error) console.log(String(r.error));
    if (process.env.GITHUB_ACTIONS) console.log('::endgroup::');
  }
}
console.log(`\n${files.length - failed.length} of ${files.length} test files passed.`);
if (failed.length) {
  console.log('Failed:\n  ' + failed.join('\n  '));
  process.exit(1);
}
