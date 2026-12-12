import { createElement } from 'react';

export function CivicAdvent() {
  return <section id="civic-advent" aria-labelledby="civic-advent-title">
    <link rel="stylesheet" href="./mp-directory/theatre.css"/>
    <link rel="stylesheet" href="./mp-directory/impact-deck.css"/>
    <link rel="stylesheet" href="./mp-directory/pack-studio.css"/>
    <link rel="stylesheet" href="./mp-directory/pack-reveal.css"/>
    {createElement('civic-advent',null,<>
      <header className="advent-scene">
        <div className="scene-copy">
          <small className="engraving">Westminster Christmas collection · 2026</small>
          <h2 id="civic-advent-title">The Winter<br/><em>Drop</em></h2>
          <p>Open 24 cards about everyday life in the UK. See what MPs asked for, what changed, and what’s still only a promise.</p>
          <div className="scene-actions"><button className="unwrap-next" type="button" disabled>Unwrap door 01 <span aria-hidden="true">✦</span></button><a className="results-jump" href="#results">Explore the scores →</a></div>
          <button className="claim-check-hero" type="button" data-open-civic-agent>Check a claim <span aria-hidden="true">↗</span></button>
        </div>
        <div className="pack-stage">
          <div className="tree-lights" aria-hidden="true"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div>
          <div className="foil-caption" aria-hidden="true"><span>FROSTWING</span><i>01 — 24</i><span>THE SOLSTICE COURIER</span></div>
          <button type="button" data-pull-pack aria-label="Unwrap a Winter Drop card"><img className="solstice-pack" src="./mp-directory/art/frostwing-print.svg" alt="Frostwing, a snowy owl carrying a satchel under the northern lights"/></button>
        </div>
        <div className="advent-controls" aria-label="Experience settings"><button type="button" data-motion="on" aria-pressed="true" aria-label="Motion">Motion</button><button type="button" data-sound="off" aria-pressed="false" aria-label="Sound">Sound</button></div>
      </header>
      <div className="advent-cabinet" id="advent-calendar"><div className="cabinet-label"><strong>Pick an everyday issue</strong><span className="advent-progress">0 / 24 unwrapped</span></div><div className="advent-grid" aria-label="Choose a topic to unwrap"/><p className="advent-status" role="status" aria-live="polite">Preparing the collection…</p></div>
      <dialog className="advent-dialog" aria-labelledby="story-topic"><div className="advent-display"/></dialog>
    </>)}<script type="module" src="./mp-directory/advent.js"/>
    <script type="module" src="./mp-directory/pack-motion.js"/>
    <script type="module" src="./mp-directory/solstice-well.js"/>
    <script type="module" src="./mp-directory/foil-object.js"/>
  </section>;
}
