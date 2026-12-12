# Ask Westminster

**[Open the public demo](https://commons-critter-christmas.vercel.app/?check=1)**

Help a newsletter editor check a public claim before publishing. Ask Westminster compares a question with dated public evidence, clarifies when place or identity is unclear, and can draft cautious wording for you to review. It does not publish anything.

![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3) ![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1)

Ask Westminster is a civic evidence prototype built for Merry Shipmas London, December 2026. Reviewed example cases cover East Thanet's 44 bus link and Reading Central's Pink 22. The records are dated snapshots, not live timetables.

Fetch is planned as the main track, with Luxor Agent Cloud as a Power-Up; event enrollment is unconfirmed. Prioritize Fetch, and skip Luxor if unfunded. See the [sponsor proof runbook](docs/sprint-proof/SPONSOR_PROOF.md). Run `python -m agent.luxor_audit` or ask the local chat `audit edition` for offline evidence only; neither is sponsor proof.

## Sprint onboarding and submission

**[Remaining tasks by owner](todo.md)**

**[Two-person live submission checklist (12 Dec)](docs/sprint-proof/SUBMIT.md)** · [Hackpack notes](docs/sprint-proof/HACKPACK.md)

- [Submission write-up](https://github.com/Uniyo-Ltd/gov/blob/westminster-unwrapped/docs/sprint-proof/WRITEUP.md) ([working copy](docs/sprint-proof/WRITEUP.md))
- [Public repository](https://github.com/Uniyo-Ltd/gov/tree/westminster-unwrapped)
- Project name: Ask Westminster. Agent name in code: **Westminster Public Records Agent**. Public Agentverse address: **pending** owner connection and independent verification.


The core checks are free and use dated public records by default. An opt-in fictional ad edition (`edition`, `plain edition`, or `sponsored edition`) is separate from the explicit `payment demo` chat command: that command runs a simulated £1 newsroom batch without charging anyone. Run the same local simulation with `python -m agent.payment_demo`. There are no live ads or payments.

The demo's latest web recheck verified 2/4 sources; both operator pages were blocked in Vercel. Defaults therefore use dated records. This is a limited check, not live-source verification.

## Try the demo

Open the demo link with `?check=1` to open **Check a claim** automatically. The landing page CTA is also **Check a claim**. Enter a complete question, including the place and service. For example:

- “In September 2026, did Stagecoach's hourly 44 link Ramsgate and Canterbury, and what did Polly Billington's campaign contribute?”
- “Did Reading Buses cancel the Reading Pink 22 in July 2026, and what did Reading Borough Council and the operator say about its continuation?”

To see ambiguity handled safely, select East Thanet (MP 5123) and ask: “Did the Pink 22 in Reading get cancelled?” The expected response is a clarification about whether to switch to Reading or stay with East Thanet. It should not return an East Thanet answer as if it were about Reading.

Review the answer, limitations and linked sources before using any suggested copy. The historical records cannot establish live punctuality, sole causation or long-term viability. A clarification or abstention is appropriate when the identity is unclear or evidence is insufficient. The demo is not evidence of independent live-agent discovery or real-user activity.

## Clone and run locally

Requirements: Node.js 22 or newer, npm, Rust/Cargo for Rust search development, and Python 3.12 for the separate ACP adapter. The static build uses the checked-in search package and does not require Rust. Offline claim checks use reviewed local source snapshots and need no provider key. The versions tested for this checkout are Node.js 25.2.1, npm 11.6.2, rustc 1.100.1 and Python 3.12.5.

```sh
git clone --branch westminster-unwrapped --single-branch https://github.com/Uniyo-Ltd/gov.git gov-westminster
cd gov-westminster
npm ci --no-fund --no-audit --ignore-scripts --prefer-offline
node --test tests/*.test.mjs
node scripts/evaluate-claims.mjs
python3 -m venv /tmp/ask-westminster-venv
. /tmp/ask-westminster-venv/bin/activate
python3 -m pip install -r agent/requirements.txt
python3 -m unittest discover -s tests -p 'test_*.py'
python -m agent.payment_demo
python -c "import asyncio; from agent.editor_desk import build_brief; print(asyncio.run(build_brief()))"
node scripts/check-hackpack.mjs --strict
```

The strict Hackpack check is expected to exit nonzero at present; it reports outstanding proof requirements, not a broken local offline check.

`agent/claim-cli.mjs` accepts one JSON object on stdin (for example `{"question":"Did the Pink 22 in Reading get cancelled?","memberId":4654}`) and writes a JSON result to stdout. The web handler is `agent/vercel/ask.mjs`; it serves `/api/ask` and supports allowlisted public-passage checks when `verifySources: true` is requested. Passage checks are bounded by a timeout and disagreements are treated cautiously. Without provider credentials the handler uses reviewed local source snapshots; no-key mode is not live-source verification.

Open `http://127.0.0.1:4173/`. Add `?mp=5123` to select East Thanet. Add `?check=1` to open the claim checker automatically for a local preview. The static server only serves built files; it does not run the API or Python ACP process. Stop it with Ctrl+C. `node scripts/evaluate-claims.mjs` exercises offline acceptance cases using local records and Node built-ins; it does not prove live inference, deployment, ACP interoperability or independent discovery.

## Chat and agent

The Python ACP adapter is `agent/uagents_chat.py`; local setup and operator boundaries are in [agent/README.md](agent/README.md). Its features run locally in Python chat; public ACP use awaits authorised Agentverse registration. The public address remains pending owner connection and independent verification. A local Python test does not establish live ACP operation.

## Privacy and limits

Use synthetic public-claim examples. Do not enter personal, sensitive or confidential information. Questions may be sent to a configured server when that integration is enabled. Do not assume a chat is private or that deleting a local draft removes a server copy. Never put keys in the browser, repository, URLs, screenshots or chat.

No official submissions, verified real users or viewer count are asserted here. Live inference, registration and measured outcomes are also not asserted.

## Project history and attribution

The Winter Drop interface, directory, search, civic receipts, question drawer, source data and several reviewed case records pre-date the December 2026 sprint. Later claim-checking work adds place-aware clarification, dated case evidence, cautious corrected wording and offline acceptance probes. Represent only changes present in the checkout as shipped. See [the sprint handoff](AGENTS.md) for the baseline, source notes and remaining proof requirements.

AI coding assistance: OpenAI Codex and omp/Astra were used during development. Preserve the original MIT licence in [LICENSE](LICENSE). Directory portraits, public records and case sources have their own credits and terms. Consult credits and citations alongside the relevant data.

## Development

The public site is generated by `scripts/build-public-site.mjs`. Reviewed parliamentary case inputs and public directory data live under `src/parliament/` and `public/mp-directory/`. The application uses Next.js 14, React 18, TypeScript, esbuild, browser JavaScript and a separate Python ACP adapter. Rust/WASM supports search generation. See `package.json` for available scripts. There is no general `npm test` script at this revision.

Contributions should keep citations traceable, preserve accessible keyboard behaviour and the static fallback, and avoid unsupported claims. A local build does not imply deployment, agent registration or sponsor submission.
