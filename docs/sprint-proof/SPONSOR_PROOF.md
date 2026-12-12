# Ask Westminster · sponsor proof and operator notes

**Demo:** [Open Ask Westminster](https://commons-critter-christmas.vercel.app/?check=1). The Python agent's actual name is **Westminster Public Records Agent**. This link is the website checker, not agent discovery. The web function and Python chat agent are separate. No registration, live chat, independent discovery, sponsor submission, feedback, recording, real users or paid provider use is claimed.

## What the local proof means

[`agent/uagents_chat.py`](../../agent/uagents_chat.py) implements the Fetch.ai Chat Protocol for sourced public-record replies. Local tests with the pinned uAgents 0.24.2 verify protocol handling and simulated endpoint/fallback behavior. They are not live ACP, Agentverse registration, or ASI:One evidence. Find the actual agent by its exact name in a fresh ASI:One session only after the authorised operator has registered it and independently confirmed discovery. Do not substitute the website for that step.

The web page and its optional API are separate from the Python agent. The static website can use its browser fallback. The no-key API path selects reviewed local snapshots; optional model selection requires an authorised server-side key and approved budget. A response or HTTP 200 alone does not prove live source verification or provider use.

## Operator runbook

Activate the isolated Python environment described in [agent setup](../../agent/README.md) and run the offline checks there. Starting the actual agent requires owner approval. To run the agent interactively, the authorised operator must first confirm approval, identity, process ownership and private `UAGENT_SEED`. Never expose the seed. Optional `CIVIC_ASK_ENDPOINT` selects the web API. Omitting it uses local records. Startup can register/contact Agentverse. Do not start it without that operator checkpoint. Port defaults to `8001`. Follow the [mailbox setup](https://uagents.fetch.ai/docs/agentverse/mailbox) and [ASI:One compatibility guide](https://uagents.fetch.ai/docs/examples/asi-1).

No live operator work is established here. Rechecks with two of four operators remain blocked pending their authorised participation. Do not infer completion from local checks, a public website, a profile link, or a prepared script.

The protocol also has optional `edition`, `plain edition`, `sponsored edition` and `payment demo` paths. They are local simulations only. Sponsored edition is fictional, and payment demo does not transfer money or create revenue. No ads, paid placement, real payment, or commercial launch are claimed.

Keep personal data out of questions, URLs, logs, screenshots and recordings. Use synthetic public claims. Keep team IDs, private feedback, credentials and raw identifiable conversations private.

## Links and boundaries

- [Fetch hackpack](https://www.fetch.ai/events/hackathons/merry-shipmas-2026-a-christmas-hackathon-by-nerdconf-x-fetch-ai/hackpack) and [ASI-1 guide](https://uagents.fetch.ai/docs/examples/asi-1)
- [Merry Shipmas rules](https://merryshipmas.com/rules) and [terms](https://merryshipmas.com/terms)
- [Nebius quickstart](https://docs.tokenfactory.nebius.com/quickstart)

An authorised human must verify current requirements, any actual profile and live exchange, and complete any official submission. Nothing here claims eligibility, registration, live usage, external users, feedback, recording, or submission.
