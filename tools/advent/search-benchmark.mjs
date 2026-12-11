import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { initSync, rank as wasmRank, set_index } from '../../public/mp-directory/search-wasm/mp_search_wasm.js';
import { rankMembers } from '../../public/mp-directory/search-filter.js';

const roster = JSON.parse(await readFile(new URL('../../public/mp-directory/members.json', import.meta.url)));
const members = roster.members.map(m => ({ ...m, key: `${m.name} ${m.seat}`.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() }));
const searchIndex = await readFile(new URL('../../public/mp-directory/search-index.tsv', import.meta.url), 'utf8');
initSync({ module: new WebAssembly.Module(await readFile(new URL('../../public/mp-directory/search-wasm/mp_search_wasm_bg.wasm', import.meta.url))) });
set_index(searchIndex);

const cases = [
  ['exact name', 'Diane Abbott', 172],
  ['typo', 'Diane Abbot', 172],
  ['constituency', 'Hackney North and Stoke Newington', 172],
  ['accent normalization', 'Ábbott', 172],
];
for (const [label, query, id] of cases) {
  assert.equal(rankMembers(members, query)[0]?.id, id, label);
  assert.deepEqual(JSON.parse(wasmRank(query, members.length)), rankMembers(members, query).map(m => m.id), `WASM parity: ${label}`);
}
assert.deepEqual(rankMembers(members, '   '), []);
assert.deepEqual(JSON.parse(wasmRank('   ', members.length)), []);
assert.deepEqual(rankMembers(members, 'zzzxqv impossible'), []);
assert.deepEqual(JSON.parse(wasmRank('zzzxqv impossible', members.length)), []);
assert.equal(rankMembers(members, 'Diane Abbott', 1).length, 1);
assert.deepEqual(JSON.parse(wasmRank('Diane Abbott', 1)), rankMembers(members, 'Diane Abbott', 1).map(m => m.id));

const loops = 1000;
const jsStart = performance.now();
for (let i = 0; i < loops; i++) rankMembers(members, 'Diane Abbot');
const jsMs = performance.now() - jsStart;
const wasmStart = performance.now();
for (let i = 0; i < loops; i++) wasmRank('Diane Abbot', members.length);
const wasmMs = performance.now() - wasmStart;
console.log(JSON.stringify({ parity: cases.map(([name]) => name).concat(['blank', 'miss', 'limit']), iterations: loops, members: members.length, fallbackMs: +jsMs.toFixed(2), wasmMs: +wasmMs.toFixed(2) }));
