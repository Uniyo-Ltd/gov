# Ask Westminster · sponsor proof and operator notes

**Demo:** [Open Ask Westminster](https://commons-critter-christmas.vercel.app/?check=1). The Python agent's actual name is **Westminster Public Records Agent**. This link is the website checker, not agent discovery. The web function and Python chat agent are separate. No registration, live chat, independent discovery, sponsor submission, feedback, recording, real users or paid provider use is claimed.

## What the local proof means

[`agent/uagents_chat.py`](../../agent/uagents_chat.py) implements the Fetch.ai Chat Protocol for sourced public-record replies. Local tests with `uagents==0.26.1` and `uagents-core==0.4.12` verify protocol handling and simulated endpoint/fallback behavior. They are not live ACP, Agentverse registration, or ASI:One evidence. Find the actual agent by its exact name in a fresh ASI:One session only after the authorised operator has registered it and independently confirmed discovery. Do not substitute the website for that step.

The web page and its optional API are separate from the Python agent. The static website can use its browser fallback. The no-key API path selects reviewed local snapshots; optional model selection requires an authorised server-side key and approved budget. A response or HTTP 200 alone does not prove live source verification or provider use.

## Operator runbook

Activate the isolated Python environment described in [agent setup](../../agent/README.md) and run the offline checks there. Starting the actual agent requires owner approval. To run the agent interactively, the authorised operator must first confirm approval, identity, process ownership and private `UAGENT_SEED`. Never expose the seed. Optional `CIVIC_ASK_ENDPOINT` selects the web API. Omitting it uses local records. Startup can register/contact Agentverse. Do not start it without that operator checkpoint. Port defaults to `8001`. Follow the [mailbox setup](https://uagents.fetch.ai/docs/agentverse/mailbox) and [ASI:One compatibility guide](https://uagents.fetch.ai/docs/examples/asi-1). Prioritize Fetch; skip Luxor if unfunded.

No live operator work is established here. Vercel rechecked two of four public sources successfully. Both bus operator pages were blocked, so use the dated records. Do not infer completion from local checks, a public website, a profile link, or a prepared script.

The protocol also has optional `edition`, `plain edition`, `sponsored edition` and `payment demo` paths. They are local simulations only. Sponsored edition is fictional, and payment demo does not transfer money or create revenue. No ads, paid placement, real payment, or commercial launch are claimed.

Keep personal data out of questions, URLs, logs, screenshots and recordings. Use synthetic public claims. Keep team IDs, private feedback, credentials and raw identifiable conversations private.

## Luxor Agent Cloud Power-Up

Plan: Fetch main with Luxor Agent Cloud Power-Up; event enrollment is unconfirmed. Prioritize Fetch and skip Luxor if unfunded.

Offline `python -m agent.luxor_audit` and the chat prompt `audit edition` assess the fixed edition with dated public citations and test the effect of losing each publisher. Offline results do not establish Luxor use. See the [official event rules](https://merryshipmas.com/rules) and [Luxor SDK quickstart](https://luxor.ai/docs/sandbox/quickstart).

Check [billing](https://app.luxor.ai/billing) first. Adding a card enables [auto-reload](https://luxor.ai/docs/account/free-credits). Require verified credits, no possible card charge and one approval. Resolve private `LUXOR_API_KEY` and set `LUXOR_AUDIT_SENDER` to the approved signed sender address. Start only one process with `python -m agent.uagents_chat --luxor-once`. From that sender, send exactly `audit edition live` once in Fetch chat. No retry, restart or second CLI audit. Match the returned reference to `westminster-audit-<reference>` on Luxor. Publish redacted result, UTC, matching dashboard evidence and termination. Never expose credentials. Without proof skip this Power-Up.

## Links and boundaries

- [Fetch hackpack](https://www.fetch.ai/events/hackathons/merry-shipmas-2026-a-christmas-hackathon-by-nerdconf-x-fetch-ai/hackpack) and [ASI-1 guide](https://uagents.fetch.ai/docs/examples/asi-1)
- [Merry Shipmas rules](https://merryshipmas.com/rules) and [terms](https://merryshipmas.com/terms)
- [Nebius quickstart](https://docs.tokenfactory.nebius.com/quickstart)

An authorised human must verify current requirements, any actual profile and live exchange, and complete any official submission. Nothing here claims eligibility, registration, live usage, external users, feedback, recording, or submission.
