import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { rankMembers } from '../../public/mp-directory/search-filter.js';

const roster = JSON.parse(await readFile(new URL('../../public/mp-directory/members.json', import.meta.url)));
const members = roster.members.map(m => ({ ...m, key: `${m.name} ${m.seat}`.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() }));
const cases = [
  ['exact name', 'Diane Abbott', 172],
  ['typo', 'Diane Abbot', 172],
  ['constituency', 'Hackney North and Stoke Newington', 172],
  ['accent normalization', 'Ábbott', 172],
];
for (const [label, query, id] of cases) assert.equal(rankMembers(members, query)[0]?.id, id, label);
assert.deepEqual(rankMembers(members, '   '), []);
assert.deepEqual(rankMembers(members, 'zzzxqv impossible'), []);
assert.equal(rankMembers(members, 'Diane Abbott', 1).length, 1);
const loops = 1000;
const start = performance.now();
for (let i = 0; i < loops; i++) rankMembers(members, 'Diane Abbot');
console.log(JSON.stringify({ parity: cases.map(([name]) => name).concat(['blank', 'miss', 'limit']), iterations: loops, elapsedMs: +(performance.now() - start).toFixed(2), members: members.length }));
