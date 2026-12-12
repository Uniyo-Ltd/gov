# Westminster Unwrapped · sponsor setup and proof

**Demo:** [Westminster Unwrapped](https://commons-critter-christmas.vercel.app/). No active Agentverse listing, paid model inference, event entry or sponsor submission is claimed. The Vercel web function and the Fetch.ai agent are separate entry points. Deploying the website does not start the Python agent.

## Try the civic question

Open **Ask Westminster Agent (ASI:One Ready)**. Ask `What changed for people in East Thanet?` Check the Stagecoach service 44 record and the limits of Polly Billington’s role. Compare an MP with no reviewed case: missing coverage is not a score of zero. Follow the source before sharing an answer. Do not enter private information in questions.

From the repository root, `npm run build:public -- /tmp/shipmas-deploy` builds the civic page, datasets, browser-side evidence reader and Vercel function. Serving this directory as a plain static site runs the browser fallback. To use the server adapter, deploy the generated directory to the linked Vercel project using `vercel --prod`. Do not publish the repository or a `.env` file.

## Fetch.ai / ASI:One · Chat Protocol

[`agent/uagents_chat.py`](../../agent/uagents_chat.py) implements the [Fetch.ai Chat Protocol](https://uagents.fetch.ai/docs/examples/asi-1): it acknowledges each incoming `ChatMessage` and returns a sourced public-record reply. Startup requires a private `UAGENT_SEED`; no ASI:One API key is required. Without `CIVIC_ASK_ENDPOINT`, it answers from local factual records. Set that optional variable to use the web answer selector; the agent posts only `{question, memberId}` and falls back to local facts if the endpoint fails or returns unusable data. Optional `UAGENT_PORT` defaults to `8001`.

From the repository root:

```sh
python3 -m venv /tmp/westminster-uagents
/tmp/westminster-uagents/bin/python -m pip install -r agent/requirements.txt
# Set UAGENT_SEED privately in your local secret manager; do not paste it into chat.
# Optional online selector; omit for the local factual fallback:
export CIVIC_ASK_ENDPOINT=https://commons-critter-christmas.vercel.app/api/ask
/tmp/westminster-uagents/bin/python agent/uagents_chat.py
```

The adapter has been checked with uAgents 0.24.2 protocol verification, fake message dispatch and fake endpoint responses, including online selection and fallback on HTTP 500 or missing endpoint. The local quota is per process, not a global cap. These are local tests, not an external ASI:One connection. To publish/test on Agentverse, follow Fetch.ai’s [mailbox setup](https://uagents.fetch.ai/docs/agentverse/mailbox) and [ASI:One compatibility guide](https://uagents.fetch.ai/docs/examples/asi-1); independently capture a registered agent address, acknowledged live message and reply before claiming discoverability or deployment. No Agentverse mailbox setup/registration, live credential, external call, publish/deploy, or active sponsor entry is verified.

## Nebius Token Factory · open-model client

[`agent/vercel/ask.mjs`](../../agent/vercel/ask.mjs) implements `POST /api/ask`; the browser sends `{question, memberId}` only. The server resolves that ID against bundled public records, then returns fact text and sources from those records. If `NEBIUS_API_KEY` is absent or the selector cannot be used, the endpoint still returns HTTP 200 with `mode: 'offline'` and a locally selected exact-fact answer; this is not model use. With the key configured, Nebius selects from bounded record facts, and the server constructs the answer from those selected facts (`mode: 'ai'`). `ai` indicates model-assisted fact selection, not free-form generated claims. Set the key only as a private server-side secret.

Nebius Token Factory defaults: base URL `https://api.tokenfactory.nebius.com/v1/` and model `deepseek-ai/DeepSeek-R1-0528`. `NEBIUS_BASE_URL` and `NEBIUS_MODEL` are optional overrides. Configure an account/provider budget as well as the deployment secret; in-process request limits are per instance and are not a global spend limit. The [official quickstart](https://docs.tokenfactory.nebius.com/quickstart) documents this OpenAI-compatible endpoint and model.

```sh
curl -i -sS https://commons-critter-christmas.vercel.app/api/ask \
  -H 'Content-Type: application/json' \
  --data '{"question":"What changed for people in East Thanet?","memberId":5123}'
```

Inspect the HTTP status, `mode`, answer and source links. A 200 with `mode: 'offline'` is a working factual fallback, not evidence of Nebius inference. A 200 with `mode: 'ai'` means the model contributed a fact selection; this does not by itself prove an active sponsor account or billable usage. No live key, account, external provider call, deployment proof, or Power-Up entry is verified. Do not claim actual sponsor use without observing a live call and retaining a redacted provider usage record.

The implementation owner reports stub checks for online fact selection, offline fallback and hourly-cap behavior; they do not verify a live key or provider. Do not place secrets in browser bundles, screenshots or chat, and do not send personal information.

## Shelled AI · private three-line feedback draft (not submitted)

- Worked: Not assessed; we did not build these features with Shelled AI.
- Broke: Not assessed; we have no observed Shelled AI failure to report.
- Next test: Ask Shelled AI to implement one evidence-card change, review its diff and test the result with a voter before submitting first-hand feedback.

The [event rules](https://merryshipmas.com/rules) require real build proof and private feedback; this draft does not satisfy those requirements by itself.
