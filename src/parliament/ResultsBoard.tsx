import impactCases from './impactCases.json';

interface ImpactCase {
  title: string;
  before: string;
  after: string;
  role: string;
  date: string;
  source: string;
  sourceLabel: string;
  proof?: string;
  proofLabel?: string;
}
interface MemberImpact {
  id: number;
  name: string;
  seat: string;
  cases: ImpactCase[];
}

const examples = (impactCases as MemberImpact[]).map(member => {
  const seen = new Set<string>();
  const cases = member.cases.filter(item => {
    const key = `${item.title.trim().toLocaleLowerCase('en-GB')}\u0000${item.before.trim().toLocaleLowerCase('en-GB')}\u0000${item.after.trim().toLocaleLowerCase('en-GB')}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { ...member, cases };
}).sort((a, b) => b.cases.length - a.cases.length || a.name.localeCompare(b.name, 'en-GB'));
const sharedTotals = new Map<number, number>();
for (const member of examples) sharedTotals.set(member.cases.length, (sharedTotals.get(member.cases.length) ?? 0) + 1);
const ranks = new Map<number, number>();
examples.forEach(member => {
  if (!ranks.has(member.cases.length)) ranks.set(member.cases.length, examples.filter(other => other.cases.length > member.cases.length).length + 1);
});

function PointTokens({ count, name }: { count: number; name: string }) {
  return <svg className="results-tokens" viewBox={`0 0 ${Math.max(count, 1) * 28} 28`} role="img" aria-label={`${count} point${count === 1 ? '' : 's'}: one token per documented change`}>
    {Array.from({ length: count }, (_, index) => <g key={index} transform={`translate(${index * 28 + 2} 2)`}>
      <path d="M12 0 24 12 12 24 0 12Z" fill="#d9c8a0" stroke="#705b35" strokeWidth="1.5"/>
      <path d="M12 4 20 12 12 20 4 12Z" fill="#fff8e5" stroke="#ad8d4d"/>
      <text x="12" y="16" textAnchor="middle" fontSize="11" fontWeight="800" fill="#4f4329">1</text>
    </g>)}
    <title>{`${name}: ${count} documented everyday ${count === 1 ? 'change' : 'changes'}`}</title>
  </svg>;
}

export function ResultsBoard() {
  return <section id="results" className="results-board" aria-labelledby="results-title">
    <link rel="stylesheet" href="./mp-directory/results.css"/>
    <header className="results-heading">
      <p className="results-kicker">Documented everyday outcomes · selected examples</p>
      <h2 id="results-title">Changes people can feel</h2>
      <p className="results-deck">Each point represents one distinct, sourced change to everyday life, with the evidence showing what changed and the MP’s documented role.</p>
    </header>
    <ul className="results-list" aria-label="Selected examples of documented everyday changes">
      {examples.map(member => <li className="results-entry" key={member.id}>
        <article className="results-card">
          <header className="results-person">
            <div><p className="results-kicker">Everyday impact · {member.seat}</p><h3>{member.name}</h3></div>
            <div className="results-total"><PointTokens count={member.cases.length} name={member.name}/><small>{sharedTotals.get(member.cases.length)! > 1 ? 'Joint ' : ''}#{ranks.get(member.cases.length)} · {member.cases.length} {member.cases.length === 1 ? 'point' : 'points'}</small></div>
            <button className="results-unwrap" type="button" data-impact-id={member.id} aria-haspopup="dialog">Unwrap impact card</button>
          </header>
          <div className="results-art" aria-hidden="true">
            <img src={member.cases.some(item => /bus|route|sb7/i.test(item.title)) ? './mp-directory/art/impact-journey.svg' : './mp-directory/art/impact-community.svg'} alt=""/>
          </div>
          <ul className="results-cases">
            {member.cases.map((item, index) => <li className="results-case" key={`${item.title}-${item.date}-${index}`}>
              <h4>{item.title}</h4>
              <p className="results-after">{item.after}</p>
              <details className="results-details">
                <summary>Before, MP role &amp; evidence</summary>
                <dl className="results-facts"><div><dt>Before</dt><dd>{item.before}</dd></div></dl>
                <p className="results-role"><strong>MP’s documented role</strong> {item.role}</p>
                {item.proof && item.proofLabel && <p className="results-proof"><strong>Outcome evidence:</strong> <a href={item.proof} target="_blank" rel="noreferrer">{item.proofLabel}<span className="sr-only"> (opens in a new tab)</span></a></p>}
              </details>
              <footer className="results-evidence"><time dateTime={item.date}>{item.date}</time><a href={item.source} target="_blank" rel="noreferrer">{item.sourceLabel}<span className="sr-only"> (opens in a new tab)</span></a></footer>
            </li>)}
          </ul>
        </article>
      </li>)}
    </ul>
    <footer className="results-notes">
      <p><strong>How scoring and ranks work:</strong> one point for each distinct documented change in this curated sample. Equal totals share a competition rank; multiple sources for one change do not add points.</p>
      <p><strong>How to read absence:</strong> this is not an exhaustive national comparison. An MP or outcome not shown has no score here; that does not mean they made no difference. Inclusion records evidence, not a complete measure of contribution.</p>
      <p>This is not a voter endorsement or guide. A documented change—and an MP’s recorded role in it—does not by itself establish sole credit or prove every person experienced the outcome in the same way.</p>
    </footer>
  </section>;
}
