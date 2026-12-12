import test from 'node:test';
import assert from 'node:assert/strict';
import { verifySources } from '../agent/verify-sources.mjs';
import { SOURCES } from '../public/mp-directory/claim-checker.js';


function result(caseId = 'reading-22') {
  return { status: 'checked', caseId, answer: 'The route continued with a revised timetable.', mode: 'offline', findings: ['Supported finding'], correctedCopy: 'The route continued.', limitations: ['Historical sources only.'], sources: [], sourceStatus: 'snapshot' };
}
function html(body) {
  return { ok: true, status: 200, url: '', body: null, text: async () => `<html><nav>Pink 22 cancelled</nav><script>Pink 22 20 July timetable</script><main>${body}</main></html>` };
}
const councilGood = '<article><h1>Council Steps in to Save Pink 22</h1><p>The pink 22 bus service has been saved after the Council stepped in. From Monday 20 July an interim service ensures continuation of service for passengers, with a revised timetable.</p></article>';
const busesGood = '<article><h1>Pink 22 saved</h1><p>The service has been saved from the planned withdrawal and will run along the same route, but from Monday 20 July there will be a new timetable.</p></article>';
const readingGood = '<article><p>Pink 22 service will continue from Monday 20 July with a revised timetable.</p></article>';
const readingFetch = async url => ({ ...html(url.includes('reading-buses') ? busesGood : councilGood), url });

test('affirmative Reading passages retain contract, citation IDs and dated check', async () => {
  const out = await verifySources(result(), { fetch: readingFetch });
  assert.equal(out.sourceStatus, 'verified');
  assert.equal(out.status, 'checked');
  assert.equal(out.correctedCopy, result().correctedCopy);
  assert.deepEqual(out.sourceOutcomes.map(item => item.id), ['reading-buses-2026-07-15', 'reading-council-2026-07-15']);
  assert.deepEqual(out.sources, SOURCES.filter(source => source.caseId === 'reading-22').map(({ id, label, url, date }) => ({ id, label, url, date })));
  assert.ok(out.sourceOutcomes.every(item => item.outcome === 'verified' && item.checkedAt));
  assert.ok(out.sources.every(item => item.date === '2026-07-15'));
  assert.ok(out.answer.includes('does not establish current arrivals'));
});

test('Thanet notices verify against relevant passages, not route 34', async () => {
  const out = await verifySources(result('thanet-44'), { fetch: async url => ({
    ...html(url.includes('stagecoachbus')
      ? '<p>34 Ramsgate - Margate Rail Station hourly</p><p>43 / 43A / 44 Canterbury - Westwood Cross; service 44 runs hourly, while 43 and 44 provide a combined half-hourly frequency on shared sections.</p>'
      : '<article><p>New Route 44 reconnects Ramsgate with Canterbury after a campaign by Polly.</p></article>'), url,
  }) });
  assert.equal(out.sourceStatus, 'verified');
  assert.deepEqual(out.sourceOutcomes.map(item => item.id), ['stagecoach-2026-08-24', 'billington-2026-09-04']);
});

test('missing Reading affirmative signals are unavailable, not conflict or verification', async () => {
  const out = await verifySources(result(), { fetch: async url => ({ ...html('<article><p>Pink 22 planned withdrawal and timetable information.</p></article>'), url }) });
  assert.notEqual(out.sourceStatus, 'verified');
  assert.ok(out.sourceOutcomes.every(item => item.outcome === 'unavailable'));
  assert.equal(out.correctedCopy, '');
  assert.ok(out.answer.includes('dated snapshot'));
});

test('explicit contradiction is distinct and withholds findings and corrected copy', async () => {
  const out = await verifySources(result(), { fetch: async url => ({ ...html(url.includes('reading-buses') ? '<article><p>Pink 22 service cancelled from Monday 20 July.</p></article>' : councilGood), url }) });
  assert.equal(out.status, 'unsupported');
  assert.equal(out.correctedCopy, '');
  assert.deepEqual(out.findings, []);
  assert.ok(out.sourceOutcomes.some(item => item.outcome === 'conflict'));
  assert.ok(out.answer.includes('explicitly conflicts'));
});

test('consent wall, redirect and oversized body cannot count as source verification', async () => {
  const wall = await verifySources(result(), { fetch: async url => ({ ...html('<main>We use cookies. Accept all to continue.</main>'), url }) });
  assert.ok(wall.sourceOutcomes.every(item => item.outcome === 'unavailable'));
  let calls = 0;
  const redirected = await verifySources(result(), { fetch: async url => { calls++; return { ...html(readingGood), url: `${url}/redirect` }; } });
  assert.equal(calls, 2);
  assert.equal(redirected.sourceStatus, 'snapshot');
  const big = await verifySources(result(), { fetch: async url => ({ ok: true, status: 200, url, text: async () => 'x'.repeat(170_000) }) });
  assert.equal(big.sourceStatus, 'snapshot');
});

test('errors fail to explicit snapshot; request is bounded by total timeout', async () => {
  const failed = await verifySources(result(), { fetch: async () => { throw new Error('offline'); } });
  assert.equal(failed.sourceStatus, 'snapshot');
  assert.ok(failed.answer.includes('dated snapshot'));
  const start = Date.now();
  const timed = await verifySources(result(), { timeoutMs: 30, fetch: () => new Promise(() => {}) });
  assert.ok(Date.now() - start < 250);
  assert.equal(timed.sourceStatus, 'snapshot');
});

test('successful fixed-source outcomes are cached and coalesced', async () => {
  let calls = 0;
  const fetch = async url => { calls++; await new Promise(resolve => setTimeout(resolve, 5)); return { ...html(url.includes('reading-buses') ? busesGood : councilGood), url }; };
  const [a, b] = await Promise.all([verifySources(result(), { fetch }), verifySources(result(), { fetch })]);
  assert.equal(calls, 2);
  assert.equal(a.sourceStatus, 'verified'); assert.equal(b.sourceStatus, 'verified');
  await verifySources(result(), { fetch });
  assert.equal(calls, 2);
});

test('cache hits preserve original check timestamps and are not described as fresh rechecks', async () => {
  const fetch = async url => ({ ...html(url.includes('reading-buses') ? busesGood : councilGood), url });
  const first = await verifySources(result(), { fetch });
  const second = await verifySources(result(), { fetch });
  assert.deepEqual(second.sourceOutcomes.map(item => item.checkedAt), first.sourceOutcomes.map(item => item.checkedAt));
  assert.ok(second.sourceOutcomes.every(item => item.cacheHit));
  assert.ok(second.answer.includes('check remains cached from'));
  assert.ok(!second.answer.includes('recheck completed'));
});

test('only relevant checked cases trigger network access', async () => {
  let calls = 0;
  const input = { status: 'clarify', caseId: null, answer: 'Need a place.', sources: [] };
  const out = await verifySources(input, { fetch: async () => { calls++; } });
  assert.equal(calls, 0); assert.equal(out.status, 'clarify');
});
