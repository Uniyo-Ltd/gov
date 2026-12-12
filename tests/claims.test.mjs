import test from 'node:test';
import assert from 'node:assert/strict';
import checkClaim, { checkClaim as namedCheckClaim } from '../public/mp-directory/claim-checker.js';
import ask from '../agent/vercel/ask.mjs';

function request(memberId, question) {
  let result;
  const res = { setHeader() {}, end(raw) { result = { httpStatus: this.statusCode, ...JSON.parse(raw) }; } };
  return ask({ method: 'POST', headers: {}, body: { memberId, question } }, res).then(() => result);
}

test('named and default exports agree; T04 response preserves HTTP and claim status', async () => {
  assert.equal(namedCheckClaim, checkClaim);
  const result = await request(5123, 'Did the Pink 22 in Reading get cancelled?');
  assert.equal(result.httpStatus, 200);
  assert.equal(result.status, 'clarify');
  assert.equal(result.caseId, null);
  assert.deepEqual(result.sources, []);
  assert.equal(result.correctedCopy, '');
  for (const [selected, question] of [
    [4654, 'Does the 44 run every half hour in Ramsgate?'],
    [5123, 'Does the Pink 22 run in Reading?'],
  ]) assert.equal(checkClaim({ question, memberId: selected }).status, 'clarify');
});

test('claim checker compares both dated Reading records for continuation and avoids personal credit', () => {
  const result = checkClaim({ question: 'Did the Pink 22 get cancelled in July, with 45 off peak and 50 at peak?', memberId: 4654 });
  assert.equal(result.caseId, 'reading-22');
  assert.equal(result.status, 'checked');
  assert.equal(result.sources.length, 2);
  assert.ok(result.findings.some(item => item.verdict === 'contradicted'));
  assert.ok(result.sources.every(source => source.id && source.date));
  const credit = checkClaim({ question: 'Did Matt Rodda save the Pink 22 forever?', memberId: 4654 });
  assert.ok(credit.findings.some(item => item.verdict === 'unsupported'));
  assert.match(credit.correctedCopy, /Reading Buses and Reading Borough Council/);
  assert.equal(credit.sources.length, 2);
});

test('route identity, town, and selected-ID scoping are conservative', () => {
  for (const question of ['Does 44A run between Ramsgate and Canterbury?', 'Does route 444 run in Ramsgate?']) {
    assert.equal(checkClaim({ question, memberId: 5123 }).status, 'unsupported');
  }
  assert.equal(checkClaim({ question: 'Was route 12 withdrawn?', memberId: 4654 }), null);
  assert.equal(checkClaim({ question: 'Was the Pink 22 withdrawn, not route 12?', memberId: 4654 }).sources[0].id, 'reading-council-2026-07-15');
  assert.equal(checkClaim({ question: 'Did the Pink 22 continue?', memberId: 4654 }).caseId, 'reading-22');
  assert.equal(checkClaim({ question: 'Does the 44 run hourly?', memberId: 5123 }).caseId, 'thanet-44');
  assert.equal(checkClaim({ question: 'What happened in Reading?', memberId: 5123 }), null);
  assert.equal(checkClaim({ question: 'What is the weather in Ramsgate?', memberId: null }), null);
  assert.equal(checkClaim({ question: 'Who is my MP?', memberId: 5123 }), null);
});

test('plural service-number frequency means half-hourly; unknown routes abstain without context', () => {
  const frequency = checkClaim({ question: 'Are two number 44s an hour from Ramsgate to Canterbury?' });
  assert.equal(frequency.status, 'checked');
  assert.equal(frequency.findings.find(f => /frequency/i.test(f.phrase)).verdict, 'contradicted');
  const unknownRoute = checkClaim({ question: 'Does route 444 run?' });
  assert.equal(unknownRoute.status, 'unsupported');
  assert.deepEqual(unknownRoute.sources, []);
});

test('frequency negation, age, verb, live-versus-timetable and identities do not overclaim', () => {
  assert.equal(checkClaim({ question: 'I am 44 years old', memberId: null }), null);
  assert.equal(checkClaim({ question: 'I was reading about Ramsgate', memberId: null }), null);
  const negated = checkClaim({ question: 'The 44 is hourly, not half-hourly, in Ramsgate.', memberId: 5123 });
  assert.ok(!negated.findings.some(f => /frequency/i.test(f.phrase)));
  const frequency = checkClaim({ question: 'Does the 44 run every 30 minutes in Ramsgate?', memberId: 5123 });
  assert.equal(frequency.findings.find(f => /frequency/i.test(f.phrase)).verdict, 'contradicted');
  assert.equal(checkClaim({ question: 'Will the 44 be on time today in Ramsgate?', memberId: 5123 }).status, 'unsupported');
  assert.equal(checkClaim({ question: 'Did Polly Billington campaign for the link?', memberId: 5123 }).sources[0].id, 'billington-2026-09-04');
  assert.equal(checkClaim({ question: 'Did Matt Rodda get the Ramsgate bus?', memberId: 4654 }).status, 'clarify');
});


test('unseen route, date, achievement, frequency and service-period claims abstain safely', () => {
  for (const [question, memberId] of [
    ['Reading route 77 timetable', 4654],
    ['Ramsgate bus 9 timetable', 5123],
    ['Did route 444 run in Ramsgate?', null],
    ['Was route 44 hourly in Ramsgate in 2025?', 5123],
    ['Did the 44 change before the changes?', 5123],
  ]) {
    const result = checkClaim({ question, memberId });
    assert.equal(result.status, 'unsupported', question);
    assert.deepEqual(result.sources, []);
    assert.equal(result.correctedCopy, '');
  }
  assert.equal(checkClaim({ question: 'Has this member achieved nothing?', memberId: 321 }).status, 'unsupported');
  assert.equal(checkClaim({ question: 'What did my MP achieve?', memberId: 7301 }).status, 'unsupported');
  const hourly = checkClaim({ question: 'Does route 44 run hourly in Ramsgate?', memberId: 5123 });
  assert.match(hourly.findings[0].reason, /20 September 2026/);
  assert.match(hourly.findings[0].reason, /Monday–Saturday, excluding public holidays/);
  const reversePeak = checkClaim({ question: 'Is Pink 22 every 45 minutes at peak and 50 minutes off peak?', memberId: 4654 });
  assert.ok(reversePeak.findings.some(f => f.phrase.includes('45-minute') && f.verdict === 'contradicted'));
  assert.ok(reversePeak.findings.some(f => f.phrase.includes('50-minute') && f.verdict === 'contradicted'));
  const both = checkClaim({ question: 'Did Polly campaign and is the 44 every 30 minutes?', memberId: 5123 });
  assert.ok(both.findings.some(f => /campaign/i.test(f.phrase)));
  assert.ok(both.findings.some(f => /frequency/i.test(f.phrase)));
  const negative = checkClaim({ question: 'The 44 is not half-hourly in Ramsgate', memberId: 5123 });
  assert.ok(!negative.findings.some(f => /frequency/i.test(f.phrase)));
  const deniedHourly = checkClaim({ question: 'The 44 is not hourly in Ramsgate', memberId: 5123 });
  assert.equal(deniedHourly.findings.find(f => /frequency/i.test(f.phrase)).verdict, 'contradicted');
  const wholeRoute = checkClaim({ question: 'Are the 43 and 44 half-hourly along the whole route in Ramsgate?', memberId: 5123 });
  assert.equal(wholeRoute.findings.find(f => /frequency/i.test(f.phrase)).verdict, 'contradicted');
  const mixedRoute = checkClaim({ question: 'Are the 43 and 44 half-hourly on shared stretches in Ramsgate?', memberId: 5123 });
  assert.equal(mixedRoute.findings.find(f => /frequency/i.test(f.phrase)).verdict, 'supported');
});
test('handler keeps general MP/election requests on the existing path', async () => {
  const result = await request(5123, 'Who is my MP?');
  assert.equal(result.httpStatus, 200);
  assert.equal(result.mode, 'offline');
  assert.match(result.answer, /listed in the current Parliament members directory/);
});
