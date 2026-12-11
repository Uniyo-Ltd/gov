import { readFile, writeFile, rename } from 'node:fs/promises';

// The current session (2026–27, API session 40) is still in progress. Session
// 2024–26 (API session 39) is the latest complete session in this Parliament.
const sessionId = 39;
const asOf = '2026-12-11';
const sessionLabel = '2024–26';
const nonGovernmentPublicBillTypes = [2, 5, 7, 8];
const api = 'https://bills-api.parliament.uk/api/v1';
const { members } = JSON.parse(await readFile(new URL('../public/mp-directory/members.json', import.meta.url), 'utf8'));
const sittingMembers = new Map(members.map(member => [member.id, member]));

async function get(path) {
  const response = await fetch(`${api}${path}`, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Parliament Bills API ${response.status}: ${path}`);
  return response.json();
}

const bills = [];
for (let skip = 0; ; skip += 100) {
  const query = new URLSearchParams({ Session: String(sessionId), Skip: String(skip), Take: '100' });
  for (const type of nonGovernmentPublicBillTypes) query.append('BillType', String(type));
  const page = await get(`/Bills?${query}`);
  bills.push(...page.items);
  if (bills.length >= page.totalResults || page.items.length === 0) break;
}

const acts = bills.filter(bill => bill.isAct && bill.currentStage?.description === 'Royal Assent');
const byMember = new Map();
for (const bill of acts) {
  const date = bill.currentStage.stageSittings
    ?.map(sitting => sitting.date?.slice(0, 10))
    .filter(Boolean)
    .sort()
    .at(-1);
  if (!date || date < '2024-07-04' || date > asOf) continue;

  const detail = await get(`/Bills/${bill.billId}`);
  const act = {
    title: bill.shortTitle,
    url: `https://bills.parliament.uk/bills/${bill.billId}`,
    date,
  };
  for (const sponsor of detail.sponsors ?? []) {
    const memberId = sponsor.member?.memberId;
    const member = sittingMembers.get(memberId);
    if (sponsor.member?.house !== 'Commons' || !member) continue;
    let row = byMember.get(memberId);
    if (!row) {
      row = { id: memberId, name: member.name, seat: member.seat, acts: [] };
      byMember.set(memberId, row);
    }
    if (!row.acts.some(existing => existing.url === act.url)) row.acts.push(act);
  }
}

const rows = [...byMember.values()]
  .map(row => ({ ...row, acts: row.acts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title)) }))
  .sort((a, b) => b.acts.length - a.acts.length || a.name.localeCompare(b.name));
const output = {
  scope: `Non-government public bills that received Royal Assent in session ${sessionLabel} (the latest complete session in the current Parliament); current sitting Commons MPs documented as bill sponsors; 2024-07-04 through ${asOf}.`,
  asOf,
  method: `UK Parliament Bills API, session ID ${sessionId}; requested bill types ${nonGovernmentPublicBillTypes.join(', ')} (Private Members' Bills) with Session and BillType filters; retained entries whose API bill record isAct=true and whose current stage is Royal Assent, using the Royal Assent stage sitting date (not lastUpdate). Sponsor membership and seat/name are matched to src/parliament/members.json; only sponsor records for the Commons are included. Distinct bills are counted once per MP.`,
  rows,
};
const destination = new URL('../src/parliament/enactedBills.json', import.meta.url);
const temporary = new URL('../src/parliament/enactedBills.json.new', import.meta.url);
await writeFile(temporary, `${JSON.stringify(output, null, 2)}\n`);
await rename(temporary, destination);
console.log(`Wrote ${rows.length} MPs and ${rows.reduce((n, row) => n + row.acts.length, 0)} documented MP–Act sponsorships from ${acts.length} session Acts.`);
