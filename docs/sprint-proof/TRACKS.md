# How Ask Westminster uses the Merry Shipmas tracks and sponsors

**As of 12 December 2026, 16:15 UTC.** Status labels are deliberate:

- **Verified**: observed working: live calls, registry lookups, deployed logs.
- **Built**: code and tests exist, but live use has not been observed.
- **Not used**: not part of the app.

Nothing here claims an official entry, judging outcome, real payment or verified outside users.

## Summary

| Track / sponsor | Status | What it does in the app |
|---|---|---|
| **Fetch.ai** (main track) | Verified; independent ASI:One test pending | Three registered agents with mailboxes, Agent Chat Protocol, agent-to-agent protocols, running 24/7 |
| **Nebius Token Factory** | Verified | Open model writes cited answers and automated claim verdicts from numbered evidence |
| **Tavily** (tool, not an event sponsor) | Verified | Rechecks the reviewed source pages live for the Evidence Agent |
| **Luxor** (Agent Cloud Power-Up) | Built | Source-loss audit of the fixed edition; live sandbox use not established |
| **People's Choice** (Fetch.ai, in ASI:One) | Eligible once discoverable | Voting runs 20–23 Dec inside ASI:One |
| **Best of the city: London** | Pending | Requires London check-in and submission |
| **Judge's prize, Community Cup** | Pending | Depend on submission and judging |
| **Linq, Shelled AI, Lovable, OpenAI, Alook, Founder Institute** | Not used | See below |

## Fetch.ai: main track

Three [uAgents](https://uagents.fetch.ai/) are registered on Agentverse with mailboxes. They speak the Agent Chat Protocol (`AgentChatProtocol` 0.3.0). They run on one small Fly.io machine (London, no public IP), so they do not depend on a laptop.

| Agent | Address | Job |
|---|---|---|
| Westminster Public Records Agent | `agent1q2ct2tzrjh36k9ytj8m0gnj3xqcnmej7twd3wf46zhvqge0gmh2gv2zhu7k` | Talks to people in ASI:One; routes work to the other two |
| Westminster Evidence Agent | `agent1qgserfrjje0aevc7t5a0cq30a6702qdl65sleh8t5wa6srnslv4a6cjmt2l` | Reviewed claim checks, automated checks of any MP's record, Tavily source rechecks |
| Westminster Watch Agent | `agent1q2cyp9t8xvnwzkdj2w0lssk7wm6m6d50t8x5dslc3rlapnphh3fzg2jrnxx` | `watch <MP>` alerts for new written questions; `advent` sends one Westminster Unwrapped door a day |

How each hackpack requirement is met:

1. **Agentverse registration**: verified. All three addresses return `status: active` from the Almanac API. Each logged a successful mailbox registration with Agentverse.
2. **Agent Chat Protocol**: implemented in `agent/uagents_chat.py` and in the Watch Agent. Each message is acknowledged before the reply.
3. **Discoverable and usable in ASI:One**: pending. On 12 Dec, Agentverse search did not yet list the agents, and the chat agent had no handle. An independent ASI:One conversation has not been recorded.
4. **Real-world problem**: checking public claims about UK MPs and local services, with corrected wording and dated sources.
5. **Meaningful tool use and multi-agent orchestration**: the chat agent hands claims to the Evidence Agent (`WestminsterEvidence` protocol) and watch commands to the Watch Agent (`WestminsterWatch` protocol). The Evidence Agent calls the reviewed checker, three UK Parliament APIs, Tavily and Nebius.
6. **Whole workflow in chat**: claim → verdict → corrected wording → cited evidence, all in one reply. No website is needed.
7. **Public repository**: run, test and deploy steps are in [agent/README.md](../../agent/README.md). Hackpack badges are in the agent README.

Bonus areas: multi-agent collaboration (yes); live data and APIs (yes: UK Parliament APIs, Tavily, Nebius); reliability (timeouts, local fallbacks, request-id matching, sender allowlists, 90+ offline tests); Payment Protocol (the lead's `payment demo` is a simulation only; no FET or money moves); Interactive Cards (not built).

## Nebius Token Factory

Used through Token Factory's OpenAI-compatible API, model `Qwen/Qwen3-30B-A3B-Instruct-2507`, from the agents on Fly. Real calls were observed on 12 Dec, for example a composed answer in 1.75 s.

- **General MP questions**: writes a short answer from numbered evidence (reviewed records plus live written questions).
- **Automated claim checks for any MP**: compares the claim with the MP's live Hansard speeches, Commons votes and written questions, and gives a verdict (supported, partly supported, contradicted, not enough evidence) with supported wording.
- **Guardrails**: the model may cite only evidence ids it was given. Links come from the evidence, never from the model. It may not say someone "did not" do something. Any failure falls back to a deterministic answer.
- **Reviewed claim verdicts never use the model.**
- Not configured on the website's `/api/ask`. That handler's default model (`deepseek-ai/DeepSeek-R1-0528`) is not offered by Token Factory, so `NEBIUS_MODEL` must be set wherever the key is.

## Tavily

Not an event sponsor; used as a tool. The Evidence Agent fetches the four reviewed source pages through Tavily Extract (allowlisted URLs only, never user text) and adds "Live source check via Tavily: n/m sources confirmed" to reviewed verdicts. On 12 Dec, 3 of 4 pages were reachable. Stagecoach's notice could not be fetched, so the reply falls back to the dated snapshot. Code: `agent/tavily_sources.py`.

## Luxor: Agent Cloud Power-Up

The lead's `agent/luxor_audit.py` (with `luxor-ai`) and the chat prompt `audit edition` stress-test the fixed edition by removing each publisher in turn. Live sandbox use needs `LUXOR_API_KEY` and an authorised sender. Event enrollment is unconfirmed, and offline runs do not establish Luxor use (see [SPONSOR_PROOF.md](SPONSOR_PROOF.md)).

## Not used

- **Linq** (messaging channels): not integrated. Alerts would be a natural fit (send Watch Agent alerts by text message), but nothing is built.
- **Shelled AI**: not used to build features. Only a placeholder feedback draft exists.
- **OpenAI**: not used. "OpenAI-compatible" refers only to the request format of Nebius Token Factory.
- **Lovable, Alook**: not used.
- **Founder Institute**: a prize partner, not a technology.

## How to verify

- Almanac records: `https://agentverse.ai/v1/almanac/agents/<address>` for each address above.
- Fly logs: `fly logs -a ask-westminster-agents` shows `chat message received`, `chat reply sent` (hashed sender tag, no message text), `evidence request …` and `nebius composed reply` lines.
- Offline tests: `python3 -m unittest discover -s tests -p 'test_*.py'` and `node --test tests/*.test.mjs`.
