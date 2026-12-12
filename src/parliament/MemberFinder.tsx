import { createElement } from 'react';

export function MemberFinder() {
  return <section id="find-mp" aria-labelledby="find-mp-title"><style dangerouslySetInnerHTML={{__html:`
    #find-mp{margin:22px 0 34px;padding:clamp(16px,3vw,30px);color:#102a3a;background:linear-gradient(135deg,#f1fbff,#e3f3f8);border:1px solid #9acbd9;border-radius:20px;box-shadow:0 5px #c7e2e9}
    #find-mp h2{font:650 clamp(27px,4vw,42px)/1.1 Georgia,serif;margin:5px 0;color:#102d42}#find-mp>small{letter-spacing:.15em;font-weight:800;color:#087d9d}
    mp-directory{display:block;color:#102a3a}mp-directory .roster-info{margin:0 0 14px;color:#3d5868;font-size:14px}
    mp-directory form{display:flex;align-items:center;flex-wrap:wrap;gap:8px}mp-directory label{display:flex;align-items:center;gap:10px;flex:1 1 360px;font-size:13px;font-weight:700;color:#294453}mp-directory input,mp-directory button{font:inherit;border-radius:9px;padding:10px 13px;border:1px solid #7da8b9}mp-directory input{flex:1;min-width:0;color:#102a3a;background:#fff}mp-directory button{cursor:pointer;background:#075d78;color:#fff;font-weight:750}mp-directory button:hover{background:#06475f}mp-directory button[data-unwrap],mp-directory button[data-browse]{background:#123e58}mp-directory button[data-unwrap]:hover,mp-directory button[data-browse]:hover{background:#0a2f46}mp-directory button:disabled{opacity:.55;cursor:default}mp-directory :focus-visible{outline:3px solid #0784a8;outline-offset:3px}
    mp-directory [role=status]{font-size:13px;color:#385665}mp-directory a{color:#006783;text-decoration:underline}.mp-actions{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}.mp-actions button{padding:7px 11px;font-size:12px}
    .mp-results{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,285px),1fr));gap:18px;margin-top:20px}
    #find-mp article.mp-match{min-width:0;margin:0;padding:13px;color:#eefaff;font:14px/1.4 Georgia,serif;border:1px solid #24728d;border-radius:14px;background:linear-gradient(145deg,#0e2a40,#123e58);box-shadow:0 5px 14px #12354a24}
    .mp-match .card-serial{display:block;text-align:right;color:#83d9e8;font:700 10px/1.2 system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}
    .mp-match h3.card-name{margin:3px 0 9px;color:#fff;font:700 clamp(20px,2.4vw,27px)/1.08 Georgia,serif}
    .mp-match figure.portrait-stage{position:relative;display:grid;place-items:center;height:240px;margin:0 0 10px;overflow:hidden;border:3px solid transparent;border-radius:8px;background:linear-gradient(#0a2235,#0a2235) padding-box,linear-gradient(135deg,#f7fdff,#8397a9 18%,#fff 34%,#96dce8 51%,#d0b6eb 68%,#f8fdff 84%,#8195a8) border-box}
    .mp-match figure.portrait-stage:after{content:"";position:absolute;inset:0;z-index:2;pointer-events:none;background:radial-gradient(ellipse at left bottom,#ff7aa51c,transparent 34%),radial-gradient(ellipse at right bottom,#62e7ff20,transparent 36%)}
    .mp-match .mp-photo{position:absolute;inset:3px;width:calc(100% - 6px);height:calc(100% - 6px);object-fit:cover;object-position:center 23%}
    .mp-match figcaption.photo-credit{position:absolute;z-index:3;left:7px;bottom:5px;max-width:80%;color:#fff;font:10px/1.2 system-ui,sans-serif;text-shadow:0 1px 4px #001}
    .mp-match .party-strip{margin:0 -13px 9px;padding:6px 14px;color:#073047;background:#8de4ee;font:700 11px/1.25 system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase}
    .mp-match .civic-note{margin:9px 2px;color:#e1f2f7;font:14px/1.4 Georgia,serif}
    .mp-match details.card-back{margin:10px 0;padding:8px 0;border-block:1px solid #ffffff45}.mp-match details.card-back summary{cursor:pointer;color:#8de4ee;font-weight:700}.mp-match .card-share{display:inline-block;margin-top:4px;color:#8de4ee;font:700 12px system-ui,sans-serif}
    .mp-match .pound-note{padding:8px 10px;margin:8px 0 4px;background:#091e30;border-left:3px solid #29c3d5;border-radius:5px;font:600 13px/1.45 system-ui;color:#dff8fb}
    .mp-match .staff-share{margin:0 2px 10px}.mp-match .staff-share-track{display:block;height:12px;overflow:hidden;border:1px solid #61c9d7;border-radius:99px;background:#163a50}.mp-match .staff-share-fill{display:block;height:100%;background:#29c3d5}
    .mp-match .no-photo a{position:relative;z-index:3;align-self:end;margin:0 0 8px;padding:6px 9px;color:white;background:#123e58;border-radius:5px}.mp-match .card-back a{color:#8de4ee}
    .mp-links,mp-directory nav{display:flex;gap:8px 12px;flex-wrap:wrap;margin-top:10px}mp-directory nav{margin:14px 0}
    @media(max-width:520px){mp-directory form{align-items:stretch}mp-directory label{flex-basis:100%;align-items:stretch;flex-direction:column;gap:5px}mp-directory form button{flex:1}.mp-match figure.portrait-stage{height:220px}}
  `}}/><small>UK PARLIAMENT • MP FINDER</small><h2 id="find-mp-title">Who represents your area?</h2>
    {createElement('mp-directory',null,<><p className="roster-info">Find your MP by name, constituency or postcode. Browse election results by winning margin; cards show public voting and spending records.</p>
      <form data-name-search=""><label>Search by MP or constituency<input type="search" autoComplete="off" placeholder="Name or constituency" /></label><button type="submit">Search</button><button data-clear="" type="button">Reset</button></form>
      <form data-postcode-search=""><label>Enter UK Postcode<input type="search" autoComplete="postal-code" placeholder="e.g. SW1A 0AA" /></label><button type="submit">Find MP</button></form>
      <button type="button" id="open-civic-agent" aria-haspopup="dialog">Ask Westminster Agent <small>(ASI:One Ready)</small></button>
      <p role="status" aria-live="polite" aria-atomic="true">Loading members…</p><div className="mp-results"/><nav aria-label="MP result pages"/>
      <div className="mp-actions"><button data-unwrap="" type="button">Choose a member at random</button><button data-browse="" type="button">Browse closest results</button></div><p className="privacy">Postcodes are sent only to postcodes.io to identify a constituency; they are not saved or included in share links. Name and constituency searches stay on this device. <a href="https://www.postcodes.io/">Postcodes.io ↗</a></p></>)}
    <script type="module" src="./mp-directory/search.js"/>
  </section>;
}
