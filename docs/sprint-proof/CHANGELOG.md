# Pre-sprint proof · Westminster Unwrapped and Rate Study

## Sprint proof: inherited work and changes

 The progression is documented with direct GitHub comparisons: [09ea0b7 → 8a50fb3](https://github.com/Uniyo-Ltd/gov/compare/09ea0b7...8a50fb3) · [8a50fb3 → b502dc5](https://github.com/Uniyo-Ltd/gov/compare/8a50fb3...b502dc5). At `b502dc5`, **52 offline tests passed** and a **fresh anonymous build** completed. Two of four Vercel source rechecks succeeded. This historical result is distinct from the latest local proof: **53 offline tests (22 Node + 31 Python)**, including chat readability and a clarification rehearsal. The rehearsal is local only; it is not real user feedback or live registration. The public website currently uses dated records; source rechecks do not establish live service accuracy or verify every source.

This proof does not establish live ASI:One discovery/execution, agent registration, outside users or revenue. See [WRITEUP](WRITEUP.md) for the user-facing demo, example correction, limits and links.

**11 December 2026, UTC.** This is pre-event work, not progress earned during the sprint that starts 12 December at 03:00 UTC. The candidate was built and tested locally; this pass did **not** replace the Vercel deployment.

**Recovery point:** local branch `pre-sprint-baseline`, commit `25828b626eb879472bb53218f0f0232a0421a603`, subject `chore: pre-sprint baseline snapshot`. The snapshot used a separate Git worktree to include the existing tracked changes and nonignored untracked files without clearing the working copy on `main`. The after-state and proof are working-tree changes, not another commit.

## Side-by-side evidence

Matched viewport PNGs, not design mockups. The detail pair uses the same first door and calculator section in both builds. Times in filenames are UTC.

| Surface | Before | After |
|---|---|---|
| Westminster, 1440×900 | [Before](before/2026-12-11T22-31-09-393Z-westminster-1440x900.png) | [After](after/2026-12-11T22-54-29-796Z-westminster-1440x900.png) |
| Westminster, 390×844 | [Before](before/2026-12-11T22-31-09-393Z-westminster-390x844.png) | [After](after/2026-12-11T22-54-29-796Z-westminster-390x844.png) |
| **First civic card, 390×844** | [Before](before/2026-12-11T22-32-17-293Z-open-card-390x844.png) | [After](after/2026-12-11T22-54-33-499Z-open-card-390x844.png) |
| Rate Study, 1440×900 | [Before](before/2026-12-11T22-31-09-393Z-rate-study-1440x900.png) | [After](after/2026-12-11T22-54-29-796Z-rate-study-1440x900.png) |
| Rate Study, 390×844 | [Before](before/2026-12-11T22-31-09-393Z-rate-study-390x844.png) | [After](after/2026-12-11T22-54-29-796Z-rate-study-390x844.png) |
| Calculator detail, 1440×900 | [Before](before/2026-12-11T22-32-17-293Z-calculator-1440x900.png) | [After](after/2026-12-11T22-54-33-499Z-calculator-1440x900.png) |

## What changed and why

| Baseline gap | Change | How it was checked |
|---|---|---|
| A door topic, name or portrait did not immediately say what happened to people. | All 24 doors preview an existing impact headline. Open cards put the outcome and its limits on alabaster paper, then identify the MP, constituency and documented role, then offer **Verify evidence & source**. Door 01 explicitly distinguishes planned firefighter health monitoring from an available service. | Opened all 24 stories and checked each drawer’s source against its own dated parliamentary record. Opened all five scored cases and checked headline, date and source. No new merits, causal claims or financial classifications were assigned. |
| Evidence was difficult to inspect without losing one’s place. | The source panel overlays the card without removing the trigger from its normal position. It provides a close action, focus management and keyboard navigation. | For all 29 records: opening the drawer did not change dialog scroll height; first Escape closed the evidence, second closed the card and returned focus. Applause survived reload. |
| The pack did not reliably distinguish inspecting it from opening it on touch. | Frostwing uses directional anisotropic iridescence, rim light, depth particles and damped tilt. A tap opens it immediately; a horizontal drag inspects it without opening. The illustrated fallback and reduced-motion path remain. | Chrome touch input at 390×844: drag stayed closed, tap opened, Escape returned focus to the pack. Also opened a card with WebGL disabled. |
| The two products had separate styling and motion conventions. | Shared obsidian, alabaster, glass, specular borders, fluid type and tabular-number tokens; shared Lenis/GSAP motion hook. Artwork keeps its own palette. | Measured rendered civic headline, body and limitation text contrast at **16.27:1, 13.36:1 and 9.61:1**. These are AAA-level text pairs, not certification of every element or state. |
| MP name matching lacked a published fuzzy index. | Rust now emits a normalized TSV for all 650 members. The browser automatically uses the shipped Rust/WASM ranker; a dependency-free TypeScript implementation compiled to JS handles unavailable WASM. Directory rows use `content-visibility: auto`. | Exact name, typo, constituency, accent normalization, blank, miss and result limit covered in the parity benchmark. Actual browser typo search succeeded with WASM enabled and disabled. No changes to postcode destination, spending vs donations, missing amounts or election-margin meaning. |
| The copper sculpture rendered on the UI thread even where worker graphics were available. | OffscreenCanvas worker shares a Three.js renderer with the main-thread fallback. At most one render request is outstanding; rendering respects visibility and reduced motion. Project inputs modulate the shader. A self-contained worker bundle avoids relying on Next’s page chunk bootstrap inside a worker. | Confirmed real `worker` backend in the static export; disabling transfer selected `main`, and disabling WebGL selected `svg`. Calculator controls continued working. |
| Cost assumptions were easy to miss; adjusting views could hide part of the comparison. | Both views display the same assumptions: 25% agency markup, $500 setup, two vs seven business days of lead time. Spring telemetry and shared-layout switch remain. Overlapping grid panels reserve the larger intrinsic height without a clipped inner scroll box. | Four steps, range keys, both view switches and results focus checked at both target sizes, normal and reduced motion. The test scenario produced **$3,465.00 direct vs $4,831.25 agency**. |

## Build and performance evidence

- `npm run build:public -- /tmp/verify-public-build` passed, including Rust generation, TypeScript and Next production export. No `wasm-pack` on the normal build PATH: the shipped WASM remained usable. `tools/advent/build-search.sh` can regenerate it with the toolchain installed. The existing Browserslist freshness advisory is nonfatal.
- `node tools/advent/search-benchmark.mjs`: last run, 1,000 typo rankings across 650 records: **0.328 ms mean WASM**, **0.277 ms mean fallback** on the development Mac. In Chromium at a 390×844 touch viewport, a 600-query mixed sample measured **0.159 ms mean / 0.400 ms p95** for WASM ranking plus result decoding. Neither includes DOM rendering or proves physical-phone latency.
- Both routes at 1440×900 and 390×844: **zero observed console/page errors and zero horizontal overflow**. Measured calculator switch CLS was **0** in both motion modes at both sizes; result-stage height and footer position were unchanged. The financial model also passed 54 boundary/combination cases.
- A foreground Chrome sample measured **60.0 UI fps** and approximately **60.0 worker renders/s** on the Rate Study hero; directory scrolling measured **60.0 fps** on this setup. A locked 120 fps on a physical 120 Hz phone is **not verified**. No whole-site AAA or universal zero-regression claim is made.

**Local preview:** [Westminster](http://127.0.0.1:4217/) · [Rate Study](http://127.0.0.1:4217/rate-study/). The preview serves `/tmp/verify-public-build`, not the source tree. To continue: archive these proofs before the sprint, put the first card in front of an outside tester, and record whether they can distinguish the public outcome from the promise without coaching.
