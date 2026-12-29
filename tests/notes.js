// node tests/notes.js : reads 118 notes written by another AI model that never saw rules.js, and compares with its answer key.
const R = require('../rules.js'), fs = require('fs'), path = require('path'), now = +new Date('2026-12-29T16:00:00+05:30'), n = x => (x == null ? null : String(x).toLowerCase().trim()), day = t => (t ? new Date(t + 19800e3).toISOString().slice(0, 10) : null);
for (const k of [1, 2, 3]) {
  const set = JSON.parse(fs.readFileSync(path.join(__dirname, `notes${k}.json`))); let right = 0, clean = 0; const bad = [];
  for (const x of set) {
    const r = R.read(x.note, now), got = [r.peril?.v, day(r.start?.v), ...r.plots.flatMap(p => [p.survey?.v, p.crop?.v, p.area?.v])].map(n), want = [x.peril, x.day, ...(x.plots?.length ? x.plots : [{}]).flatMap(p => [p.survey, p.crop, p.area])].map(n);
    const diff = [...Array(Math.max(got.length, want.length)).keys()].filter(i => (got[i] ?? null) !== (want[i] ?? null)), wrong = diff.filter(i => got[i] != null);
    if (!diff.length) right++; if (!wrong.length) clean++; else bad.push(x.note + '\n   filled ' + wrong.map(i => `${got[i]} (key: ${want[i] ?? null})`).join(', '));
  }
  console.log(`set ${k}: ${right} of ${set.length} fully right, ${clean} of ${set.length} with nothing filled in wrongly`); if (bad.length) console.log('  ' + bad.join('\n  '));
}
