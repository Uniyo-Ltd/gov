# Project handoff · 11 December 2026

**Two products are live. The original hackathon idea is Westminster Unwrapped; Rate Study is a later, separate brief.** Both share a repository and Vercel deployment, not a data model or an audience. Recommendation: enter Westminster under **Open build**, keep Rate Study available as a separate demo, and spend the sprint proving people understand and use the civic cards. No challenge selection or submission is confirmed.

## What exists now

| Product | What someone can do | Where to work |
|---|---|---|
| [Westminster Unwrapped / The Winter Drop](https://commons-critter-christmas.vercel.app/) | Open Frostwing’s foil pack, unwrap 24 UK public-record stories, clap, inspect sources, browse five scored records, or search a 650-MP directory. The public site does not depend on the Mac or tunnel. | [Page](src/app/page.tsx), [civic components and cases](src/parliament/), [directory, art and interactions](public/mp-directory/), [Rust Advent generator](tools/advent/). |
| [Rate Study](https://commons-critter-christmas.vercel.app/rate-study/) | Compare hiring a freelancer directly versus through an agency. Region, seniority, hours and weekly capacity drive both the calculator and spreadsheet. | [Separate Next app](rate-app/), [UI and shader](src/rate-study/), [financial model](src/rate-study/model.ts). |

**Coverage is not merit.** The 650 is the size of a directory snapshot, not the number of assessed MPs. The 24 doors are stories, not 24 proven outcomes. At the last release five MPs each had **one documented case**; they are tied. An unreviewed MP is not a zero. A narrow election margin, an expense claim, a donation, a parliamentary question or an enacted bill alone does **not** establish corruption, virtue, or a change in someone’s life. Keep office spending separate from donations; distinguish missing from £0. An earlier finance import matched 644 MPs to 2024–25 spending records; that is historical coverage, not a current-year audit.

## How the prompts changed the work

Session of **11 December 2026**; times below are approximate, in London time (UTC that day). Earlier names are iterations, not extra projects to maintain.

| Time / turns | Request → decision |
|---|---|
| 18:58–19:14 · 1–10 | Found and cloned [Uniyo-Ltd/gov](https://github.com/Uniyo-Ltd/gov), originally a Lithuanian transparency project. Its colourful card UI lives in [Flutter](ui/). London invitation → Luma registration → host confirmation. The earlier session saw “You’re In” and “Thanks for confirming”; that was **attendance**, not project submission. Saved the original before-image at `~/StudioProjects/gov-hackathon-prep/before-f3148d3.png`. |
| 19:15–20:05 · 11–21 | Switched to UK data; separated the [procurement explorer](src/procurement/) behind a repository interface. Contract Critters evolved into cards with real MP portraits, election results, office spending, donations and MP lookup. Replaced the Mac-dependent demo tunnel with Vercel. Hexagonal architecture was requested for the UK explorer; do not assume the whole repository was rewritten. |
| 20:06–21:06 · 22–34 | The repeated criticism was **“I can’t tell what this means for people.”** The focus moved from rarity and “least corrupt” to concrete outcomes. Added Rust-built Advent doors, centred reveals and applause. Removed the repeated yak. Separated parliamentary activity from evidenced changes rather than declaring a “best MP.” |
| 21:29–21:50 · 35–38 | Unseen and Playbook supplied references for staging, parallax and a luminous vortex. Frostwing became an original illustrated Three.js packet with studio lighting, a tear-open reveal and a non-WebGL fallback. Collectible humour belongs in the wrapping; factual claims belong beside evidence. |
| 21:51 onward · 39–40 | An explicit new brief requested Contra’s hiring-calculator interaction with Unseen’s atmosphere. Built **Rate Study** on its own route, with an original copper shader, local fonts, Lenis/GSAP and Framer Motion. Nothing in that brief replaced the Westminster homepage or made the calculator a registered entry. |

## Rules that change what to do next

[Official builder rules](https://merryshipmas.com/rules) · [London listing](https://luma.com/287lbg3w) · [Builder app](https://app.merryshipmas.com/)

- **Sprint:** 12 Dec 03:00 UTC to submission close **20 Dec 07:59 UTC**. London hub: 12 Dec, 10:00–18:00 local. Both current products were online **before** the sprint. Disclose both as applicable; do not present the original screenshot as the full sprint starting point. Capture the current live state too.
- **Entry:** solo or one partner; no automatic assignment required. Up to three projects, each with its own working public URL, one main challenge, and its own feedback gate. Open build does not require inventing a sponsor integration. Consult the challenge brief before promising eligibility for a sponsor prize.
- **Unlock Submit:** test two other teams’ projects for at least two minutes each **via the in-app tester links** and leave concrete notes; receive two peer notes; ship and explain one change tied to a received note. A deployment alone does not clear the gate.
- **Judging:** progress **40** (also tie-breaker), functionality **20**, verified outside users **20**, memorability **20**. Peer testers, builders and voters do not count as outside users. People’s Choice is separate: 20 Dec 08:00–23 Dec 23:59 UTC. Do not count browser-local applause as verified usage or votes.

## Engineering and tool context

- **Source of truth:** `~/StudioProjects/gov`, branch `main`. At handoff, tracked files were modified and substantial work was untracked, including `src/parliament/`, `public/mp-directory/`, `src/rate-study/`, `rate-app/`, and the public build script. **A Vercel deployment is not a source backup.** Review ownership before staging; do not reset the worktree or blindly add everything.
- **Build from the repo:** `npm run dev:rate` for calculator development; `npm run build:public -- /path/to/dedicated-output` to build both public routes. The [publisher](scripts/build-public-site.mjs) runs the Rust generator, checks and renders the civic page, exports the isolated Next app, and copies public assets. Publish the generated output, not the repo. The previous Vercel-linked staging folder was under `/tmp`; do not rely on it surviving. `http://127.0.0.1:4197/` answered at handoff, but is only a local preview.
- **Tool state:** `o2ctl mcp list` returned **No MCP servers**. Browser inspection, screenshots, archive search, shell commands and subagents were session tools; deployment used the Vercel CLI. The earlier invitation was opened through Apple Mail, not evidence of a persistent mail MCP. No mail, new registration, account change or submission was performed for this handoff.
- **Skills and workflow:** the owner requested orchestrated implementation and review. Earlier work consulted [Obra Superpowers](https://github.com/obra/superpowers) verification guidance and [Enixes frontend design](https://github.com/Enixes/astra-frontend-design); consulting upstream instructions is not installing them. No global `save-my-astra` routing change was made. Split work by file ownership, then independently check the integrated build in a real browser. Keep original art, keyboard access, reduced motion, and the static fallback.
- **Verification boundary:** this handoff rechecked both public page titles, local dataset counts, the worktree, MCP list and official rules. The **prior** release checked all 24 doors and five scored cards. Rate Study passed 54 financial cases and live step/view checks at 320, 390 and 1365 px with zero measured switch-related layout shift. It measured 60 fps in isolated Chrome and about 25 fps in shared automation—not a universal 60 fps claim. Its example agency markup (25%), setup ($500) and lead times (2 vs 7 business days) are assumptions, not market evidence.

## Recommended next session

1. **Before the sprint:** save dated desktop/mobile screenshots of the *current* civic site, deployment URL and a reviewed source snapshot alongside the original before-image. Confirm which product and challenge are actually selected in the builder app. No evidence yet of a completed gate, verified outside users, or final submission.
2. **First sprint test:** give someone the Westminster link without coaching. Ask: “Find your MP. Open one card. What changed for a person, and what does the source actually prove?” Record where they hesitate, not just whether they like the foil. If they confuse a promise with delivery, fix that wording before adding another animation.
3. **Ship one traceable improvement:** keep a short record of peer note → change → published version → retest. For a new scored case require the before/after, who benefited, the MP’s documented role, date, source, and limits on attribution. If evidence is missing, publish an unscored story or leave it out.
4. **Before submission:** complete 2/2/1 in the app, gather legitimate outside-use evidence separately, and test the public URL on a phone without sign-in. Rehearse one demo path: **unwrap → explain the change → open the evidence → find your MP**. Only enter Rate Study separately if someone will own its distinct audience and feedback gate.
