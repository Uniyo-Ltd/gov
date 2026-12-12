
# Two-person plan · Fetch main

**Plan:** Fetch main with Luxor Agent Cloud Power-Up; event enrollment is unconfirmed. The official [Hackpack](https://www.fetch.ai/events/hackathons/merry-shipmas-2026-a-christmas-hackathon-by-nerdconf-x-fetch-ai/hackpack), [event rules](https://merryshipmas.com/rules) and [terms](https://merryshipmas.com/terms) govern. Public web access and local protocols are available; agent registration and ASI:One evidence remain pending. Prioritize Fetch; skip Luxor if unfunded.

| Status · 12 Dec 2026 | Evidence and next step |
|---|---|
| Public access | [Web checker](https://commons-critter-christmas.vercel.app/?check=1) and [GitHub](https://github.com/Uniyo-Ltd/gov/tree/westminster-unwrapped) are available. Dated records are the default. Only two of four Vercel rechecks succeeded. |
| Local work | Local signed research and editorial protocols are available. Python adapter chat commands: `edition`, `plain edition`, `sponsored edition` (optional fictional ad after unchanged sources), and `payment demo` (£1 simulation only; no revenue). These are not registered agents or proof of bonus credit. |
| Agent and London | Lead: register **Westminster Public Records Agent** with Agentverse, then add its verified public address/profile to both READMEs and the badges to Agentverse. Teammate: check ASI:One independently and join London using the private Team ID before **Submitted**. |
| Links | [Write-up](WRITEUP.md) · [Recording plan](DEMO.md) |
| Event scoring | Progress 40 (tie-break), working product 20, verified outsiders 20, memorable craft 20. |


## One checklist

1. **Confirm project and team.** Lead confirms eligibility, signed-in brief, project and Fetch track in [Merry Shipmas](https://app.merryshipmas.com/); record what the interface shows. Teammate joins the same team. Split tasks, not identities or claims.
2. **Complete the 2/2/1 feedback gate.** Test two other teams through their tester links for at least 45 seconds each; give concrete notes; receive notes from two builders; ship and explain one change tied to feedback actually received. Feedback is per project, not per tester. Check counters and enabled Submit. Do not count own-team activity, page views, peer testers as outside users, or invented feedback.
3. **Meet all seven mandatory Fetch conditions and retain evidence:**
   1. **Agentverse registration:** authorised registration; record the actual public profile and address. Never invent or expose seeds.
   2. **ACP:** demonstrate actual ACP operation, not a simulated trace.
   3. **ASI:One discovery:** discover the actual agent from an independent account and retain accessible evidence.
   4. **Real-world problem:** show the newsletter-editor task of checking and correcting a public claim.
   5. **Meaningful tool use or orchestration:** show actual tool lookups and a source-backed decision, not a frontend-only response.
   6. **Whole workflow inside chat, without web dependency:** complete the task and correction in ASI:One chat; the task must not require opening the website.
   7. **Public runnable GitHub project:** publish source with fresh-clone setup, dependencies, run/test steps and truthful limitations.
4. **Prepare other Fetch deliverables.** Add the Hackpack's `innovationlab` and `hackathon` badges to each agent README and verify links. Disclose AI/tools, prior work, dependencies and licences; credit original sources/assets. Make a 3–5 minute video showing the disputed claim, discovery, in-chat correction, evidence/tool work, a changed fact and recovery. Include accessible shared-chat evidence and explain real feedback and observed outcomes. Do not claim unmeasured users.
5. **Submit to the London dashboard.** Prepare project, name, email, team size (**2**), write-up URL, 3–5 minute video showing the ASI:One task, repository URL, actual agent profile(s) and shared chat(s). Follow the [Google form guide](https://docs.google.com/document/d/1FVEkc9NBQde2-4w55zIlTqDg0-zdnoH046MsSNyUeIc/edit?usp=sharing) and use the [London dashboard](https://asi1.ai/festival/merry-shipmas-ldn/dashboard). Share the Team ID privately. Reopen the dashboard and verify **Submitted**, not **Incomplete**.
6. **Submit to the event app separately.** Lead checks project title, public URL, evidence, team and feedback state; submits and retains the email receipt. Target: before **20 Dec 2026, 07:59 UTC**. If no receipt, check inbox and official help. London and event-app submissions do not substitute for each other.
7. **Keep claims distinct.** Fetch judging weights: usefulness 30%, implementation 25%, Fetch technology 20%, experience 15%, creativity 10%. Judging scores and live evidence are separate from local tests, snapshots and simulations. Do not present these as live registration, discovery, real payment/revenue, paid model use, outside-user proof or submission. Outside-user counts require eligible users, not peer testers, builders or voters.

**Thanet demonstration:** “Polly Billington single-handedly got a bus every 30 minutes on the 44 from Ramsgate to Canterbury.” Correct sole-credit and frequency: dated records support campaigning, an hourly 44, and a combined half-hour interval only on shared 43/44 stretches. Suggested wording: “Stagecoach’s September 2026 changes restored a direct Ramsgate–Canterbury link on the hourly 44 after a campaign involving Polly Billington.” Cite sources and distinguish historical schedule from live punctuality.

**Optional local protocol preview:** use the ASI:One commands edition and payment demo only as a local protocol preview. It is not a claim of real payment, revenue or live sponsor activity.

**Luxor Power-Up:** Local `python -m agent.luxor_audit` and chat prompt `audit edition` are offline checks, not paid use or proof. See the [Luxor runbook](SPONSOR_PROOF.md). Event enrollment is unconfirmed; confirm it in the app before claiming it.

## Offline evidence commands

Run the template command once, then strict validation. Mark an item true only when it is genuinely completed; a template does not establish evidence.

```sh
node scripts/check-hackpack.mjs --template > "$HOME/ask-west-evidence.json"
node scripts/check-hackpack.mjs --evidence "$HOME/ask-west-evidence.json" --strict
node scripts/check-hackpack.mjs --luxor --strict
```
