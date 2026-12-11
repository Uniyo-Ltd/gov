import type { BuyerAwards } from '../application/explore';
import { FoilArt } from './FoilArt';
import { PortraitDeck } from '../../parliament/PortraitDeck';
import { MemberFinder } from '../../parliament/MemberFinder';
import { CivicAdvent } from '../../parliament/CivicAdvent';
import { ResultsBoard } from '../../parliament/ResultsBoard';
import { winterStyles } from './winterStyles';

const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' });

export function AwardExplorer({ buyers }: { buyers: BuyerAwards[] }) {
  return <main id="award-explorer"><style dangerouslySetInnerHTML={{__html:winterStyles}}/>
    <header className="winter-mast"><h1 className="winter-mark">Westminster Unwrapped</h1><a className="winter-post" href="#find-mp">Find your MP ↘</a></header>
    <div>
      <CivicAdvent />
      <ResultsBoard />
      <MemberFinder />
      <aside className="archive-shelf" aria-label="Optional evidence collections"><details><summary>Behind the cards: follow the public money</summary><div className="archive-content"><PortraitDeck /></div></details>
      <details><summary>Bonus pack: three real UK contract notices</summary><div className="archive-content"><p>Published 3 February 2025. These notices are independent of the MPs above. Contract values are not payments.</p><div className="deck">{buyers.flatMap(({ buyer, groups }) => groups.flatMap(notices => notices.map(n => {
        const water = buyer.startsWith('NHS ');
        return <section className={'card' + (water ? ' water' : '')} key={n.id}><div className="serial"><span>№ {n.id}</span><b>{water ? 'TIDE FOIL' : 'GROVE FOIL'}</b></div><h2>{n.supplier}</h2><FoilArt water={water}/><p>{buyer}</p><p>Published contract value: <strong>{n.valueGBP === null ? 'Not supplied' : pounds.format(n.valueGBP)}</strong></p><details><summary>Inspect evidence</summary><p>{n.title} · {n.published}</p><a href={n.source}>Official notice {n.id} ↗</a></details></section>;
      })))}</div></div></details></aside></div>
    <footer className="winter-footer">Independent civic project, not endorsed by Parliament. Sources: <a href="https://members.parliament.uk/">UK Parliament</a>, <a href="https://www.theipsa.org.uk/mp-staffing-business-costs/annual-publications">IPSA</a> and <a href="https://www.find-tender.service.gov.uk/">Find a Tender</a>. Public sector information under the <a href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/">Open Government Licence</a>; parliamentary data under the <a href="https://www.parliament.uk/site-information/copyright-parliament/open-parliament-licence/">Open Parliament Licence</a>. <a href="https://www.parliament.uk/site-information/copyright-parliament/use-of-parliamentary-photographic-images/official-portraits-copyright-information/">Portrait credits</a>.</footer>
  </main>;
}
