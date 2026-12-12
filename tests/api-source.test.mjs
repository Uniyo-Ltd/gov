import test from 'node:test';
import assert from 'node:assert/strict';
import ask from '../agent/vercel/ask.mjs';

async function request(body) {
  let result;
  const res = { setHeader() {}, end(raw) { result = { httpStatus: this.statusCode, ...JSON.parse(raw) }; } };
  await ask({ method: 'POST', headers: {}, body }, res);
  return result;
}

test('T16: opted-in unavailable source pages fail closed to a dated snapshot', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('simulated offline'); };
  try {
    const result = await request({ memberId: 5123, question: 'Did Billington campaign for the 44?', verifySources: true });
    assert.equal(result.httpStatus, 200);
    assert.equal(result.status, 'checked');
    assert.equal(result.sourceStatus, 'snapshot');
    assert.deepEqual(result.sources.map(source => source.id), ['billington-2026-09-04']);
    assert.equal(result.correctedCopy, '');
    assert.match(result.answer, /verification unavailable|dated snapshot/i);
  } finally { globalThis.fetch = originalFetch; }
});

test('T17: unknown model fact IDs fail closed to offline supported facts', async () => {
  const oldFetch = globalThis.fetch;
  const oldKey = process.env.NEBIUS_API_KEY;
  const oldModel = process.env.NEBIUS_MODEL;
  const oldUrl = process.env.NEBIUS_BASE_URL;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '{"facts":["unknown-fact-id"]}' } }] }) });
  process.env.NEBIUS_API_KEY = 'test-only-dummy-key';
  process.env.NEBIUS_BASE_URL = 'https://example.invalid/v1/';
  try {
    const result = await request({ memberId: 5123, question: 'Who is my MP?' });
    assert.equal(result.httpStatus, 200);
    assert.equal(result.mode, 'offline');
    assert.match(result.answer, /Polly Billington/);
    assert.doesNotMatch(result.answer, /unknown-fact-id|generated/i);
    assert.ok(result.sources.every(source => !/unknown-fact-id|example\.invalid/.test(source.url)));
  } finally {
    globalThis.fetch = oldFetch;
    if (oldKey === undefined) delete process.env.NEBIUS_API_KEY; else process.env.NEBIUS_API_KEY = oldKey;
    if (oldModel === undefined) delete process.env.NEBIUS_MODEL; else process.env.NEBIUS_MODEL = oldModel;
    if (oldUrl === undefined) delete process.env.NEBIUS_BASE_URL; else process.env.NEBIUS_BASE_URL = oldUrl;
  }
});
