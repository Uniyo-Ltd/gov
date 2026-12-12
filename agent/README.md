# Westminster Public Records Agent — Ask Westminster ACP adapter

![tag:innovationlab](https://img.shields.io/badge/innovationlab-3D8BD3) ![tag:hackathon](https://img.shields.io/badge/hackathon-5F43F1)

**Profile description:** Ask Westminster helps editors check public claims about local services against dated public evidence, clarify the place when needed, and draft cautious corrected wording. It is an evidence aid, not a live timetable or publishing service.

**Agentverse addresses:** chat `agent1q2ct2tzrjh36k9ytj8m0gnj3xqcnmej7twd3wf46zhvqge0gmh2gv2zhu7k`, evidence `agent1qgserfrjje0aevc7t5a0cq30a6702qdl65sleh8t5wa6srnslv4a6cjmt2l`, watch `agent1q2cyp9t8xvnwzkdj2w0lssk7wm6m6d50t8x5dslc3rlapnphh3fzg2jrnxx`. All three are registered with mailboxes and run on Fly.io. Discovery and a full conversation from an independent ASI:One account are still to be verified.

## Sprint onboarding and submission

- [Hackpack notes](../docs/sprint-proof/HACKPACK.md)
- [Luxor sponsor runbook](../docs/sprint-proof/SPONSOR_PROOF.md)
In an actual ACP chat, try `audit edition` for the local edition audit. It evaluates whether the result changes when either publisher is removed and cites dated public evidence. This local prompt does not prove a live Luxor run.
- [Submission write-up](https://github.com/Uniyo-Ltd/gov/blob/westminster-unwrapped/docs/sprint-proof/WRITEUP.md) ([working copy](../docs/sprint-proof/WRITEUP.md))
- [Public repository](https://github.com/Uniyo-Ltd/gov/tree/westminster-unwrapped)

Core checks are free and use dated public records by default. An opt-in fictional ad edition (`edition`, `plain edition`, or `sponsored edition`) is separate from the explicit `payment demo` chat command, which runs a simulated £1 newsroom batch without any charge. Run it locally with `python -m agent.payment_demo`. No live ads or payments are enabled.

The demo's latest web recheck verified 2/4 sources; both operator pages were blocked in Vercel. Defaults therefore use dated records; this is not live-source verification.

## Local setup and checks

Requires Python 3.12 and an isolated virtual environment. From the repository root:

```sh
python3 -m venv /tmp/ask-westminster-venv
. /tmp/ask-westminster-venv/bin/activate
python3 -m pip install -r agent/requirements.txt
python3 -c 'from uagents_core.contrib.protocols.chat import chat_protocol_spec as spec; print(spec.name, spec.version)'
node --test tests/*.test.mjs
node scripts/evaluate-claims.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
python -m agent.payment_demo
python -c "import asyncio; from agent.editor_desk import build_brief; print(asyncio.run(build_brief()))"
node scripts/check-hackpack.mjs --strict
```

The strict Hackpack check is expected to exit nonzero at present because proof requirements remain outstanding.

The stdin JSON interface is `agent/claim-cli.mjs`; it accepts a request such as `{"question":"Did the Pink 22 in Reading get cancelled?","memberId":4654}` and prints a JSON response. The web handler `agent/vercel/ask.mjs` serves `/api/ask`. Its offline path uses reviewed local source snapshots and does not need a provider key. Optional `verifySources: true` checks allowlisted public passages with a timeout; source disagreement or unavailable verification should not be presented as certainty. This is not unrestricted web search.

ACP is a separate chat transport. Features run locally in Python chat; public ACP operation awaits authorised Agentverse registration. The adapter may use local evidence selection or an optional approved `CIVIC_ASK_ENDPOINT`; neither local tests nor this documentation establish live ACP operation.

## Operator startup and profile

Starting `agent/uagents_chat.py` can publish agent details and contact Agentverse. Only the authorised operator should launch it after checking approval, intended identity and process ownership. First complete Agentverse mailbox registration, then retrieve `UAGENT_SEED` from the approved secret manager at runtime; never place it in shell history, commands, checkout files, logs or screenshots. Run only one process for that identity.

From the repository root, after registration and secret-manager setup:

```sh
. /path/to/approved/python-venv/bin/activate
python -m agent.uagents_chat
```

Use the project's Python 3.12 environment with the pinned requirements. Do not start the process before the authorised operator has completed mailbox registration. This local launch is not proof of public discovery or a completed conversation.

The direct judge URL is [Ask Westminster](https://commons-critter-christmas.vercel.app/?check=1). The agents are registered (addresses at the top of this file) and run on Fly.io. Independent verification is still pending: test discovery and a complete conversation from an independent account before claiming it. Do not simulate discovery or claim a successful test from a local run.

A configured `CIVIC_ASK_ENDPOINT` must be an approved `/api/ask` URL. `UAGENT_PORT` defaults to 8001. Server-only inference settings are `NEBIUS_API_KEY`, `NEBIUS_MODEL` and `NEBIUS_BASE_URL`. No paid inference is needed for offline development. Never share or expose credentials.

## Deployment (Fly.io)

All three agents run in one container on Fly.io (`Dockerfile`, `fly.toml`, `deploy/run_agents.py`). The launcher starts the evidence and watch agents first, then the chat agent, and restarts any that exit.

- **No public IP and no open ports.** Mailbox agents only make outbound connections to Agentverse, so nothing listens on the internet.
- **Secrets** (`UAGENT_SEED`, `EVIDENCE_AGENT_SEED`, `WATCH_AGENT_SEED`, `NEBIUS_API_KEY`, `TAVILY_API_KEY`) are set with `fly secrets` and never stored in the image or repository. Non-secret settings and the public agent addresses are in `fly.toml`.
- **Cost is capped by design:** one `shared-cpu-1x` 512 MB machine and a 1 GB volume (`/data`, watch subscriptions), roughly $3.50 a month. Delete the app after judging.
- **One copy per seed.** Never run an agent locally while the Fly copy is running: two processes with the same seed split one mailbox. Stop locally first, or `fly scale count 0` before local testing.
- Deploy: `fly deploy --remote-only --no-public-ips --ha=false`. Logs: `fly logs -a ask-westminster-agents`.

The mailboxes did not change when the agents moved from a laptop to Fly: a mailbox is tied to the agent address, which comes from the seed.

## Privacy and evidence limits

Do not submit personal or confidential information. A configured remote service may receive questions. Do not promise confidentiality or retention behaviour that has not been independently verified. Keep keys, raw chat transcripts and private team details out of source control and public recordings.

The records are dated snapshots. They do not prove live service, punctuality, sole credit or future continuation. Clarify ambiguous identity or location rather than transferring a story between places. An MCP connection cannot complete an official submission; an authorised human must follow current instructions and verify submission directly.

Set `CIVIC_VERIFY_SOURCES=1` to enable optional public source rechecks; by default, the agent uses its dated snapshot.

Set `CIVIC_LIVE_PARLIAMENT=1` to add each MP's latest written questions, fetched live from the [UK Parliament Written Questions API](https://questions-statements-api.parliament.uk/index.html) (4 s timeout, 15-minute cache, only the numeric member id is sent). It applies to general MP questions, not claim checks; if the API is unavailable the dated answer is returned unchanged. Asking a question shows parliamentary activity, not an outcome.

## Claims about any MP (automated check)

The two reviewed cases (East Thanet route 44, Reading Pink 22) still answer claims that are actually about them. Any other claim or yes/no question about a named MP gets an **automated check** of that MP's live parliamentary record (`agent/open_check.py`, run by the Evidence Agent):

1. Topic words are taken from the claim (the MP's name, seat and verbs such as "voted" are dropped).
2. The MP's **Hansard speeches**, **Commons votes** and **written questions** since 4 July 2024 are searched in parallel (8 s timeout per source).
3. Records mentioning all the topic words rank first; up to 8 become numbered evidence.
4. The Nebius composer gives a verdict (supported, partly supported, contradicted, not enough evidence), wording the evidence supports and citations. It may not say someone "did not" do something: only what the record does or does not show.

Replies are labelled "Automated check … not a reviewed case". Finding nothing is reported as "the record does not show it", never as "false". Without a Nebius key the agent lists the records it found without a verdict. A topic guard stops a reviewed bus case from answering an unrelated claim about the same MP. Typical time is 7-10 s. Known limit: Hansard search is sometimes slow, so the set of records can vary between runs. Tests: `python3 -m unittest tests.test_open_check`.

## Westminster Evidence Agent (second agent)

`agent/evidence_agent.py` is a separate agent, **Westminster Evidence Agent**, with its own seed and port (8002). The chat agent sends it each claim using the `WestminsterEvidence` protocol (`agent/evidence_protocol.py`). The evidence agent runs the same reviewed checker (`agent/claim-cli.mjs`) and, if asked, the member's live written questions, then returns the result. It never sees who the end user is: only the question text and an optional member id.

- Chat agent setting: `EVIDENCE_AGENT_ADDRESS=agent1…`. When it is set, verified replies end with "Checked by Westminster Evidence Agent". If the evidence agent is unset, slow (8 s) or replies to a different request, the chat agent checks locally, exactly as before.
- Evidence agent settings: `EVIDENCE_AGENT_SEED` (required, different from the chat agent's), `EVIDENCE_AGENT_PORT` (default 8002), `EVIDENCE_ALLOWED_SENDERS` (comma-separated chat agent address(es); recommended).
- Start it with `python -m agent.evidence_agent`, then connect its own mailbox through its Inspector link, the same way as the chat agent.
- Tests: `python3 -m unittest tests.test_evidence_agent`.

## Westminster Watch Agent (third agent)

`agent/watch_agent.py` lets people follow MPs and receive Westminster Unwrapped doors in ASI:One. The chat agent forwards watch commands to it over the `WestminsterWatch` protocol (`agent/watch_protocol.py`) and credits it ("Handled by Westminster Watch Agent"); people can also message it directly.

| Command | What happens |
|---|---|
| `watch Rachel Blake` | Follow an MP. A live baseline is taken; you are messaged when they table a new written question (UK Parliament API). |
| `advent` / `daily door` | One Westminster Unwrapped door per day, 1-24 December, from the same `advent.json` the website uses. `stop advent` to stop. |
| `what's new` | Check now for questions since you last looked. |
| `my watches`, `unwatch <MP>`, `unwatch all` | Manage the list (up to 5 MPs each). |

- Settings: `WATCH_AGENT_SEED` (required, distinct), `WATCH_AGENT_PORT` (8003), `WATCH_ALLOWED_SENDERS` (the chat agent address; forwarded requests from anyone else are refused), `WATCH_INTERVAL_S` (default 3600, minimum 300), `WATCH_STORAGE_DIR` (default `~/.ask-westminster`, outside the repo). On the chat agent: `WATCH_AGENT_ADDRESS`.
- Stored: agent addresses and member ids only. Sent out: only numeric member ids, to the UK Parliament API.
- Not yet verified: whether ASI:One shows messages an agent sends later (push notifications) in the user's chat. `what's new` works either way.
- Tests: `python3 -m unittest tests.test_watch_agent`.

## Nebius Token Factory and Tavily (optional)

- **Nebius Token Factory** (`NEBIUS_API_KEY`, optional `NEBIUS_MODEL`, default `Qwen/Qwen3-30B-A3B-Instruct-2507`, `NEBIUS_TIMEOUT_S`, default 8): general MP questions get a short answer written by an open model from numbered evidence (reviewed records plus live written questions when `CIVIC_LIVE_PARLIAMENT=1`). The model may cite only the evidence ids it was given; unknown ids, timeouts or malformed output fall back to the dated answer, and links always come from the evidence, never from the model. The reply says which model wrote it. **Claim verdicts never go to the model**: they stay with the reviewed checker. Note: the web handler's default model (`deepseek-ai/DeepSeek-R1-0528`) is not offered by Token Factory at the time of writing; set `NEBIUS_MODEL` wherever `NEBIUS_API_KEY` is set.
- **Tavily** (`TAVILY_API_KEY`, Evidence Agent only): rechecks the four reviewed source pages through Tavily Extract and attaches "Live source check via Tavily: n/m sources confirmed" to verified replies. Only those canonical URLs are sent, never user text; checks are cached for 30 minutes and warmed at startup so replies stay fast. In testing, 3 of 4 pages were reachable (Stagecoach's notice could not be fetched); unreachable pages fall back to the dated snapshot and are named in the reply.
