import expenseRows from './expenses.json';
import donationRows from './donations.json';

interface Expense { id: number; amount: number; period: string; url: string }
interface Donation { donor: string; amount: number | null; description: string }
interface Disclosure { id: number; asOf: string; entries: Donation[]; url: string }
const expenses = new Map<number, Expense>(expenseRows.map(row => [row.id, row]));
const disclosures = new Map<number, Disclosure>(donationRows.map(row => [row.id, row]));
const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 2, minimumFractionDigits: 0 });

export function MemberFinance({ id }: { id: number }) {
  const cost = expenses.get(id), register = disclosures.get(id);
  if (!cost || !register) throw new Error(`Missing finance snapshot for MP ${id}`);
  const quantified = register.entries.filter((e): e is Donation & { amount: number } => e.amount !== null);
  const known = quantified.reduce((pence, e) => pence + Math.round(e.amount * 100), 0) / 100;
  return <><div className="finance-panel">
    <div className="finance-row"><span className="finance-label">Declared support · gross</span><strong className="finance-value">{quantified.length ? pounds.format(known) : register.entries.length ? 'Unvalued' : 'None listed'}</strong><small>{register.entries.length ? `${register.entries.length} donation/support ${register.entries.length === 1 ? 'entry' : 'entries'} before returns${quantified.length < register.entries.length ? ' · stated values only' : ''}` : 'No donation/support entry in this edition'} · {register.asOf}</small></div></div>
    <details><summary>Finance sources & breakdown</summary><p>IPSA’s financial-year total includes staffing, office, accommodation, travel and subsistence, winding-up and other reported costs. Some MPs served only part of the year.</p><p>The register figure sums stated values in Category 2 (donations and other support, including loans). It can include support in kind or received by a party organisation. It is not necessarily cash paid to the MP, or a total for the IPSA financial year.</p>
    {register.entries.length > 0 && <ul>{register.entries.map((e,i) => <li key={i}><strong>{e.donor}</strong> · {e.amount === null ? 'Value not stated' : pounds.format(e.amount)}{e.description && <> — {e.description}</>}</li>)}</ul>}
    <div className="source-links"><a href={cost.url}>IPSA spending data ↗</a><a href={register.url}>Donation register edition ↗</a></div></details></>;
}
