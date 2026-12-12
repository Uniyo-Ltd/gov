import { exploreAwards } from '../procurement/application/explore';
import { findTenderSnapshot } from '../procurement/adapters/findTenderSnapshot';
import { AwardExplorer } from '../procurement/adapters/AwardExplorer';

export const metadata = {
  title: 'open a window to celebrate a public servant of the year',
  description: 'open a window to celebrate a public servant of the year'
};

export default async function Home({ searchParams }: { searchParams?: Promise<{ check?: string }> }) {
  const params = searchParams ? await searchParams : {};
  if (params.check === '1') {
    return <>
      <link rel="stylesheet" href="./mp-directory/civic-agent.css" />
      <AwardExplorer buyers={exploreAwards(findTenderSnapshot)} />
      <script type="module" src="./mp-directory/civic-agent.js" />
    </>;
  }
  return <>
    <link rel="stylesheet" href="./mp-directory/christmas/scene.css" />
    <link rel="stylesheet" href="./mp-directory/christmas/card.css" />
    <link rel="stylesheet" href="./mp-directory/christmas/home.css" />
    <main id="advent">
      <div id="winter" aria-hidden="true"></div>
      <header className="advent-hero">
        <span className="hero-rule" aria-hidden="true">✦</span>
        <h1>open a window to celebrate a <i>public servant</i> of the year</h1>
      </header>
      <section id="doors" aria-label="Twenty-four Advent windows" aria-live="polite"></section>
      <dialog id="story"></dialog>
    </main>
    <script type="module" src="./mp-directory/christmas/scene.js" />
    <script type="module" src="./mp-directory/christmas/home.js" />
  </>;
}
