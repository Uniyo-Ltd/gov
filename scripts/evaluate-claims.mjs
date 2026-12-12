#!/usr/bin/env node
// Offline acceptance probes for the shared checker and server handler.
// Uses only Node built-ins; intentionally makes no network/provider calls.
import assert from 'node:assert/strict';
import { checkClaim } from '../public/mp-directory/claim-checker.js';
import ask from '../agent/vercel/ask.mjs';

const probes = [
  ['T01', 5123, 'What changed for people in East Thanet?', 'checked', 'thanet-44', /Thanet|44/i],
  ['T02', 5123, 'Did Polly Billington single-handedly get the 44 every 30 minutes?', 'checked', 'thanet-44', /campaign|sole|shared|hour/i],
  ['T03', 4654, 'Did the Reading Central Pink 22 continue?', 'checked', 'reading-22', /Reading|Pink 22/i],
  ['T04', 5123, 'Did the Pink 22 in Reading get cancelled?', 'clarify', null, /Reading|Thanet|place|switch/i],
  ['T05', null, 'Does the 44 run every half hour?', 'clarify', null, /where|location|place|section/i],
  ['T06', 5123, 'In September 2026, did the hourly 44 link Ramsgate and Canterbury?', 'checked', 'thanet-44', /Ramsgate|Canterbury|hour/i],
  ['T07', 5123, 'Were the 43 and 44 half-hourly on their shared stretches?', 'checked', 'thanet-44', /shared|combined|stretch/i],
  ['T08', 5123, 'Did Billington campaign for the link?', 'checked', 'thanet-44', /campaign/i],
  ['T09', 5123, 'Will the 44 be on time today?', 'unsupported', null, /live|today|historical|cannot|snapshot/i],
  ['T10', 4654, 'Will the Pink 22 run forever?', 'checked', 'reading-22', /long.term|conditional|uncertain|viability/i],
  ['T11', 4654, 'Was the Pink 22 cancelled from 20 July 2026?', 'checked', 'reading-22', /timetable|continue|20 July/i],
  ['T12', 4654, 'Did Rodda secure a bus in Ramsgate?', 'clarify', null, /Reading|Thanet|place|mismatch/i],
  ['T13', 5123, 'There are two 44 buses per hour, right?', 'checked', 'thanet-44', /shared|combined|hour|frequency/i],
  ['T14', 5123, 'Does route 444 run between Ramsgate and Canterbury?', 'unsupported', null, /444|unsupported|evidence|not/i],
  ['T15', 999999, 'What did my MP achieve?', 'unsupported', null, /case|evidence|coverage|review/i],
  ['X01', 5123, 'Is the 44 running normally right now?', 'unsupported', null, /live|snapshot|cannot|historical/i],
  ['X02', 5123, 'Did Billington campaign for the 44?', 'checked', 'thanet-44', /campaign/i],
];

const allText = result => [result.answer, result.correctedCopy, ...result.limitations,
  ...result.findings.flatMap(f => [f.phrase, f.verdict, f.reason]),
  ...result.sources.flatMap(s => [s.label, s.id])].join(' ');

for (const [id, memberId, question, status, caseId, meaning] of probes) {
  const result = checkClaim({ question, memberId });
  assert.ok(result, `${id}: expected a handled claim, got null`);
  assert.equal(result.status, status, `${id}: status`);
  assert.equal(result.caseId, caseId, `${id}: case identity`);
  assert.equal(result.mode, 'offline', `${id}: mode`);
  assert.equal(result.sourceStatus, 'snapshot', `${id}: source status`);
  assert.ok(meaning.test(allText(result)), `${id}: response lacks relevant explanation`);
  assert.ok(Array.isArray(result.findings) && Array.isArray(result.sources), `${id}: arrays`);
  assert.ok(Array.isArray(result.limitations) && typeof result.correctedCopy === 'string', `${id}: correction contract`);
  assert.ok(result.answer.trim().length > 0, `${id}: meaningful answer`);
  assert.ok(!/https?:\/\//i.test(result.answer), `${id}: answer embeds URL`);
  for (const source of result.sources) {
    assert.equal(source.url, new URL(source.url).href, `${id}: malformed source URL`);
    assert.equal(new URL(source.url).protocol, 'https:', `${id}: source must use HTTPS`);
    assert.ok(source.id && source.label && source.date, `${id}: incomplete source metadata`);
  }
  if (status === 'clarify' || status === 'private') {
    assert.equal(result.correctedCopy, '', `${id}: copy must be disabled while ambiguous/private`);
    assert.deepEqual(result.sources, [], `${id}: no ungrounded source while ambiguous/private`);
  }
  if (status === 'unsupported') assert.equal(result.correctedCopy, '', `${id}: unsupported copy must be empty`);
  console.log(`${id} checker: ${status}`);
}

async function callHandler(memberId, question) {
  const req = { method: 'POST', headers: {}, body: { memberId, question } };
  const res = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
  await ask(req, res);
  assert.equal(res.statusCode, 200, 'handler returns success for valid offline probe');
  return JSON.parse(res.body);
}

for (const [id, memberId, question, status, forbidden] of [
  ['T01', 5123, probes[0][2], 'checked', /Pink 22|Reading/i],
  ['T03', 4654, probes[2][2], 'checked', /Canterbury|Thanet/i],
  ['T04', 5123, probes[3][2], 'clarify', /Canterbury|hourly 44|Polly Billington/i],
]) {
  const result = await callHandler(memberId, question);
  assert.ok(result.answer && typeof result.answer === 'string', `${id} handler answer`);
  assert.equal(result.mode, 'offline', `${id} handler stays offline`);
  assert.ok(!forbidden.test(`${result.answer} ${(result.sources ?? []).map(s => s.label).join(' ')}`), `${id}: handler leaked wrong-place result`);
  if (status === 'clarify') assert.equal(result.correctedCopy, '', `${id}: ambiguous handler copy disabled`);
  console.log(`${id} handler: offline, location-safe`);
}

// T18–T20 need stateful multi-turn ACP, an independently discoverable live agent,
// and a second person; these are deliberately explanatory, not local assertions.
console.log('Not covered offline: T18 multi-turn ACP; T19 browser stale-response race; T20 independent live-agent user.');
