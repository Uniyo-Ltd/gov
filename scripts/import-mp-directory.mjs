import { mkdir, readFile, writeFile } from 'node:fs/promises';

const api = 'https://members-api.parliament.uk/api/Members/Search';
const source = 'https://members-api.parliament.uk/api/Members/Search?House=1&IsCurrentMember=true';
const creditUrl = 'https://www.parliament.uk/site-information/copyright-parliament/use-of-parliamentary-photographic-images/official-portraits-copyright-information/';
const officialCredits = JSON.parse(await readFile(new URL('./commons-portrait-credits.json', import.meta.url), 'utf8'));
const normalize = name => name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const creditKeys = new Map();
for (const [name, credit] of Object.entries(officialCredits)) {
  const key = normalize(name);
  creditKeys.set(key, creditKeys.has(key) ? null : credit);
}
const featured = JSON.parse(await readFile(new URL('../src/parliament/members.json', import.meta.url), 'utf8'));
const knownCredits = new Map(featured.map(m => [m.id, m.credit]));
const members = [];
let expected;
for (let skip = 0;; skip += 20) {
  const response = await fetch(`${api}?House=1&IsCurrentMember=true&skip=${skip}&take=20`);
  if (!response.ok) throw new Error(`Members API returned ${response.status}`);
  const page = await response.json();
  expected ??= page.totalResults;
  if (page.totalResults !== expected) throw new Error('Members API count changed during import');
  members.push(...page.items.map(({ value: m }) => ({
    id: m.id, name: m.nameDisplayAs, seat: m.latestHouseMembership?.membershipFrom ?? null,
    seatId: m.latestHouseMembership?.membershipFromId ?? null,
    party: m.latestParty?.name ?? 'Independent', credit: null,
  })));
  if (skip + page.items.length >= page.totalResults) break;
  if (!page.items.length) throw new Error('Unexpected empty Members API page');
}
if (members.length !== expected || new Set(members.map(m => m.id)).size !== expected || new Set(members.map(m => m.seatId)).size !== expected || members.some(m => !m.seat || !m.seatId)) throw new Error(`Roster validation failed: ${members.length} members`);
for (const member of members) {
  const candidate = member.name.replace(/^(?:Rt Hon |The Rt Hon |Dame |Sir |Dr |Ms |Mr |Mrs |Miss )+/, '');
  const direct = creditKeys.get(normalize(candidate)) ?? creditKeys.get(normalize(member.name));
  member.credit = knownCredits.get(member.id) ?? direct ?? null;
}
const output = { date: new Date().toISOString().slice(0, 10), source, portraitCreditSource: creditUrl, members };
await mkdir(new URL('../public/mp-directory/', import.meta.url), { recursive: true });
await writeFile(new URL('../public/mp-directory/members.json', import.meta.url), `${JSON.stringify(output, null, 2)}\n`);
console.log(`Wrote ${members.length} members; unique IDs ${new Set(members.map(m => m.id)).size}; constituencies ${new Set(members.map(m => m.seatId)).size}; credited ${members.filter(m => m.credit).length}; unmatched ${members.filter(m => !m.credit).length}`);
