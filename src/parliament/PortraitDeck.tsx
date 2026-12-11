import members from './members.json';
import { byClosestWin, rarity } from './rankCards';
import { portraitStyles } from './portraitStyles';
import { MemberFinance } from './MemberFinance';
import { SpendingOverview, SpendingTree } from './SpendingTree';

const deck = [...members].sort(byClosestWin);
const number = new Intl.NumberFormat('en-GB');
const percent = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 });

export function PortraitDeck() {
  return <section aria-labelledby="portrait-title"><style>{portraitStyles}</style>
    <h2 className="commons-heading" id="portrait-title">The Commons Collection</h2>
    <p className="deck-note">Explore the money behind {deck.length} parliamentary offices. Each card separates what was spent, what the accounts can verify, and what requires independent investigation.</p>
    <SpendingOverview />
    <details className="deck-note"><summary>Collector’s guide · what rarity means</summary>Majority is the winner’s lead over the runner-up. Ultra rare: under 1,000 votes; Rare: 1,000–4,999; Uncommon: 5,000–9,999; Common: 10,000 or more. These are card tiers, not national percentiles or integrity scores. Spending and donations do not determine rarity.</details>
    <div className="portrait-deck">{deck.map(m => {
      const e = m.election, tier = rarity(e.majority);
      return <section key={m.id} id={`featured-${m.id}`} data-tier={tier} aria-label={`${m.name} portrait card`} className="portrait-card">
        <div className="portrait-meta"><span>COMMONS / № {m.id}</span><span className="rarity">{tier}</span></div>
        <figure><div className="portrait-window"><img src={`./commons-portraits/${m.id}.jpg`} alt={`Official portrait of ${m.name}`} /></div><figcaption className="portrait-credit">© {m.credit}</figcaption></figure>
        <span className="plate">Parliamentary field notes</span><h3>{m.name}</h3><p className="seat"><strong>{m.seat}</strong> · {m.party}</p>
        <SpendingTree id={m.id}/>
        <MemberFinance id={m.id}/>
        <span className="vote-caption">{e.title} · vote share {percent.format(e.share)}</span><div className="stat-meter" aria-hidden="true"><i style={{width: `${100*e.share}%`}} /></div>
        <dl className="mp-stats"><div><dt>Margin</dt><dd>{number.format(e.majority)}</dd></div><div><dt>Votes won</dt><dd>{number.format(e.votes)}</dd></div><div><dt>Turnout</dt><dd>{percent.format(e.turnout/e.electorate)}</dd></div></dl>
        <details><summary>Election & member record</summary><p>{e.date} · Runner-up: {number.format(e.runnerUp)} votes. Parliament reports turnout of {number.format(e.turnout)} in an electorate of {number.format(e.electorate)}.</p><div className="source-links"><a href={`https://members.parliament.uk/member/${m.id}/electionresult`}>Election result ↗</a><a href={`https://members.parliament.uk/member/${m.id}/registeredinterests`}>Registered interests ↗</a><a href={`https://members.parliament.uk/member/${m.id}/career`}>Parliament profile ↗</a></div></details>
      </section>;
    })}</div><p className="portrait-source">Member details and election results: UK Parliament, <a href="https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/">Open Parliament Licence</a>. <a href="https://www.parliament.uk/site-information/copyright-parliament/use-of-parliamentary-photographic-images/official-portraits-copyright-information/">Portrait credits</a>. Independent of the contract notices below. Not endorsed by Parliament.</p></section>;
}
