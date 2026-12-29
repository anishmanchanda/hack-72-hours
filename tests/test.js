// node --test tests/test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), R = require('../rules.js');
const now = +new Date('2026-12-29T16:00:00+05:30'), at = s => +new Date(s), flat = n => { const r = R.read(n, now); return [r.peril?.v ?? null, r.start?.v ?? null, ...r.plots.map(p => [p.survey?.v, p.crop?.v, p.area?.v].map(v => v ?? null))]; };
test('every deadline matches 50 timelines worked out separately in Python', () => {
  const L = JSON.parse(fs.readFileSync(path.join(__dirname, 'timelines.json'))); assert.equal(L.length, 50);
  for (const x of L) { const c = R.clocks({ start: at(x.start), reported: at(x.reported), assessor: x.assessor && at(x.assessor), surveyed: x.surveyed && at(x.surveyed) }), g = Object.fromEntries(c.map(k => [k.key, k.due])); g.survey_table = c.find(k => k.key === 'survey').alt.due; assert.deepEqual(g, Object.fromEntries(Object.entries(x.due).map(([k, v]) => [k, at(v)]))); }
});
test('a full Hindi note', () => assert.deepEqual(flat('कल रात ओले गिरे, मेरी गेहूं की फसल खसरा नंबर १४२/३ में ढाई एकड़ बर्बाद हो गई'), ['hail', at('2026-12-28T18:00+05:30'), ['142/3', 'wheat', '2.5 acre']]));
test('what is not said stays empty', () => assert.deepEqual(flat('meri fasal barbaad ho gayi'), [null, null, [null, null, null]]));
test('a denied cause is not a cause', () => { for (const n of ['no hail, only wind', 'ole nahi gire', 'न ओले, न बारिश, बस तेज़ हवा']) assert.equal(flat(n)[0], null, n); });
test('each plot keeps its own crop and area, in either word order', () => {
  const want = [['19', 'lentil', '1 bigha'], ['20', 'gram', '0.75 bigha']];
  assert.deepEqual(flat('lentil on survey 19 is 1 bigha, gram on survey 20, 0.75 bigha').slice(2), want); assert.deepEqual(flat('survey 19 lentil 1 bigha and survey 20 gram 0.75 bigha').slice(2), want);
});
test('one total for two plots is not given to either', () => assert.deepEqual(flat('wheat, survey 201/3 and 201/4, 1 and a half hectares together').slice(2), [['201/3', 'wheat', null], ['201/4', 'wheat', null]]));
test('two different days are not settled by guessing', () => assert.equal(flat('premium paid 5 July, hail yesterday')[1], null));
test('the day it was noticed is not the day it happened', () => assert.equal(flat('आज ही पता चला, ओले गिरे थे')[1], null));
test('advice', () => {
  const full = { peril: 'hail', start: now - 10 * R.H, plots: [{ survey: '1', crop: 'wheat', area: '1 acre' }], id: '9' };
  assert.equal(R.advice(full, now), 'ready'); assert.equal(R.advice({ ...full, id: '' }, now), 'fill'); assert.equal(R.advice({ ...full, start: now - 50 * R.H }, now), 'callnow'); assert.equal(R.advice({ ...full, start: now - 72 * R.H }, now), 'late');
  assert.equal(R.advice({ ...full, reported: now }, now), 'wait'); assert.equal(R.advice({ ...full, reported: now, formSent: now }, now + 49 * R.H), 'overdue');
  assert.equal(R.advice({ ...full, reported: now, assessor: now, surveyed: now, paid: now }, now + 8 * R.D), 'formlate', 'a late form is the farmer\'s step, not the insurer\'s');
});
test('disputed cover is flagged', () => { assert.equal(R.cover({ peril: 'inundation', plots: [{ crop: 'paddy' }] }), 'wetcrop'); assert.equal(R.cover({ peril: 'hail', plots: [{ crop: 'paddy' }] }), null); });
