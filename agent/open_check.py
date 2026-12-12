"""Automated check of a claim about any current MP against the live UK Parliament record.

Used when no reviewed case matches. Searches the MP's Hansard speeches, Commons votes
and written questions (since the July 2024 election) for the claim's topic words, then
asks the Nebius composer to compare the claim with the numbered evidence. Results are
labelled as an automated check: absence from the record is never reported as "false".
Only public, numeric member ids and topic words are sent to the Parliament APIs; the
claim text goes to Nebius only together with the evidence, never to anyone else.
"""
from __future__ import annotations

import importlib
import json
import re
from concurrent.futures import ThreadPoolExecutor, wait
from urllib.parse import urlencode
from urllib.request import Request, urlopen

TIMEOUT_S = 8
SINCE = "2024-07-04"
MAX_EVIDENCE = 8
STOPWORDS = set("""
a about above after again against all also always am an and any are as at back be because been before being
below between both but by can could did do does doing done down during each ever every few for from further
get got had has have having he her here hers him his how i if in into is it its just like made make many me
more most much my never no nor not now of off on once only or other our out over own really said same say
says she should since single-handedly singlehandedly handedly so some still such than that the their them
then there these they this those through to too under until up very was we were what when where which while
who whom why will with would you your mp mps minister government parliament constituency people local
year years week weeks month months day days time new old lot lots thing things first last next
vote voted votes voting spoke speak spoken speech campaign campaigned campaigning backed back supported support
supports opposed oppose opposes against promised pledged raised asked called wanted helped fought saved secured
delivered brought claimed claims stood standing tried talked talk mentioned single handed
""".split())


def _module(name: str):
    try:
        return importlib.import_module(f"agent.{name}")
    except ModuleNotFoundError:
        return importlib.import_module(name)


def _get(url: str):
    req = Request(url, headers={"Accept": "application/json", "User-Agent": "ask-westminster-agent/1.0"})
    with urlopen(req, timeout=TIMEOUT_S) as resp:
        return json.loads(resp.read(1_500_000).decode("utf-8", "replace"), strict=False)


def topic_terms(claim: str, member: dict, limit: int = 4) -> list[str]:
    """Distinctive topic words from the claim, without the MP's name or seat."""
    skip = set(re.findall(r"[a-z]+", f"{member.get('name', '')} {member.get('seat', '')}".lower()))
    seen, terms = set(), []
    for word in re.findall(r"[A-Za-z][A-Za-z'-]{2,}", claim):
        w = word.lower().strip("'-")
        if w in STOPWORDS or w in skip or w in seen or len(w) < 3:
            continue
        seen.add(w)
        terms.append(w)  # claim order, so adjacent words can be searched as a phrase
    return terms[:limit]


def _mentions(text: str, terms: list[str]) -> int:
    return sum(bool(re.search(rf"\b{re.escape(t)}\w*\b", text, re.I)) for t in terms)


def _snippet(text: str, terms: list[str], width: int = 320) -> str:
    text = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text or "")).strip()
    match = next((m for t in terms if (m := re.search(rf"\b{re.escape(t)}", text, re.I))), None)
    start = max(0, (match.start() if match else 0) - width // 3)
    piece = text[start:start + width]
    return ("…" if start else "") + piece + ("…" if start + width < len(text) else "")


def hansard(member_id: int, term: str) -> list[dict]:
    q = urlencode({"queryParameters.memberId": member_id, "queryParameters.searchTerm": term,
                   "queryParameters.startDate": SINCE, "queryParameters.take": 10,
                   "queryParameters.orderBy": "SittingDateDesc"})
    rows = []
    for r in (_get(f"https://hansard-api.parliament.uk/search/contributions/Spoken.json?{q}").get("Results") or []):
        ext, date = str(r.get("DebateSectionExtId") or ""), str(r.get("SittingDate") or "")[:10]
        if r.get("MemberId") != member_id or not re.fullmatch(r"[0-9A-Fa-f-]{36}", ext) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
            continue
        title = re.sub(r"\s+", " ", str(r.get("DebateSection") or "Debate")).strip()[:120]
        body = str(r.get("ContributionTextFull") or r.get("ContributionText") or "")
        slug = re.sub(r"[^A-Za-z0-9-]", "", title.replace(" ", ""))[:80] or "debate"
        rows.append({"kind": "Hansard speech", "date": date, "label": f"Hansard: {title}",
                     "title": title, "body": body,
                     "url": f"https://hansard.parliament.uk/Commons/{date}/debates/{ext}/{slug}"})
    return rows


def votes(member_id: int, term: str) -> list[dict]:
    q = urlencode({"queryParameters.memberId": member_id, "queryParameters.searchTerm": term,
                   "queryParameters.startDate": SINCE, "queryParameters.take": 10})
    rows = []
    for r in _get(f"https://commonsvotes-api.parliament.uk/data/divisions.json/membervoting?{q}") or []:
        div = r.get("PublishedDivision") or {}
        div_id, date = div.get("DivisionId"), str(div.get("Date") or "")[:10]
        title = re.sub(r"\s+", " ", str(div.get("Title") or "")).strip()[:160]
        if not isinstance(div_id, int) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date) or not title:
            continue
        vote = "for (Aye)" if r.get("MemberVotedAye") else "against (No)"
        rows.append({"kind": "Commons vote", "date": date, "label": f"Commons vote: {title}", "title": title,
                     "body": f"Voted {vote} on '{title}'.",
                     "url": f"https://votes.parliament.uk/votes/commons/division/{div_id}"})
    return rows


def written(member_id: int, term: str) -> list[dict]:
    q = urlencode({"askingMemberId": member_id, "searchTerm": term, "tabledWhenFrom": SINCE, "take": 10})
    rows = []
    for item in _get(f"https://questions-statements-api.parliament.uk/api/writtenquestions/questions?{q}").get("results") or []:
        v = item.get("value") or {}
        date, uin = str(v.get("dateTabled") or "")[:10], str(v.get("uin") or "")
        if v.get("askingMemberId") != member_id or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date) or not re.fullmatch(r"[0-9A-Za-z]{1,12}", uin):
            continue
        heading = str(v.get("heading") or "Written question")[:120]
        answer = re.sub(r"<[^>]+>", " ", str(v.get("answerText") or ""))
        rows.append({"kind": "Written question", "date": date, "label": f"Written question: {heading}", "title": heading,
                     "body": f"Asked: {v.get('questionText') or ''} Answer: {answer or 'not yet answered'}",
                     "url": f"https://questions-statements.parliament.uk/written-questions/detail/{date}/{uin}"})
    return rows


def gather(member: dict, terms: list[str]) -> list[dict]:
    """Search all three sources for each term in parallel; rank by topic relevance. Never raises."""
    jobs = []
    if len(terms) > 1:  # all topic words together: the most precise match, in every source
        jobs += [(fn, " ".join(terms[:3])) for fn in (hansard, votes, written)]
    for term in sorted(terms, key=len, reverse=True)[:2]:  # single words: speeches and votes only
        jobs += [(hansard, term), (votes, term)] if len(terms) > 1 else [(hansard, term), (votes, term), (written, term)]
    pool = ThreadPoolExecutor(max_workers=len(jobs) or 1)
    futures = [pool.submit(fn, member["id"], term) for fn, term in jobs]
    wait(futures, timeout=TIMEOUT_S + 1)
    pool.shutdown(wait=False, cancel_futures=True)
    found: dict[str, dict] = {}
    for f in futures:
        try:
            for row in (f.result(timeout=0) if f.done() else []):
                found.setdefault(row["url"], row)
        except Exception:
            continue
    ranked = []
    for row in found.values():
        covered = _mentions(f"{row['title']} {row['body']}", terms)  # distinct topic words present
        if covered:
            score = 10 * covered + 2 * _mentions(row["title"], terms)  # all words beat one word; title hits break ties
            ranked.append((score, row["date"], row))
    ranked.sort(key=lambda x: (x[0], x[1]), reverse=True)  # most relevant first, newest breaks ties
    return [r for _, _, r in ranked[:MAX_EVIDENCE]]


def check(claim: str, member: dict) -> dict:
    """Automated check result: {"mode": "open", "member": …, "terms": …, "evidence": […], "body": … or None}."""
    terms = topic_terms(claim, member)
    rows = gather(member, terms) if terms else []
    clean = _module("uagents_chat").clean
    evidence = [{"id": f"E{i + 1}", "kind": r["kind"], "date": r["date"], "label": clean(r["label"], 140),
                 "url": r["url"], "text": clean(f"{r['date']} · {r['kind']}: {_snippet(r['body'], terms)}", 600)}
                for i, r in enumerate(rows)]
    result = {"mode": "open", "member": {"id": member["id"], "name": member["name"], "seat": member["seat"],
                                          "party": member.get("party")},
              "terms": terms, "evidence": evidence, "body": None}
    nebius = _module("nebius_compose")
    if evidence and nebius.enabled():
        try:
            result["body"] = nebius.compose(f"Check this claim: {claim}", member, evidence)
        except Exception:
            result["body"] = None
    return result


def render(result: dict, max_chars: int = 3200) -> str:
    """Chat text for an automated check. Links come only from the evidence list."""
    clean = _module("uagents_chat").clean
    m, evidence, body = result["member"], result.get("evidence") or [], result.get("body")
    head = f"Automated check · {m['name']}, MP for {m['seat']} ({m.get('party') or 'party not listed'})"
    topic = ", ".join(result.get("terms") or []) or "this topic"
    note = ("This is an automated check of the live UK Parliament record (Hansard speeches, Commons votes and "
            "written questions since July 2024), not a reviewed case. Parliamentary activity alone does not prove an outcome.")
    if not evidence:
        return (f"{head}\n\nI found nothing in {m['name']}'s Hansard speeches, Commons votes or written questions "
                f"about {topic} since July 2024. That does not make the claim false: it means the parliamentary "
                f"record does not show it. Try naming the policy, bill or place more specifically.\n\n{note}")[:max_chars]
    by_id = {e["id"]: e for e in evidence}
    if body:
        lines = [head, "", f"Verdict: {body.get('verdict') or 'not enough evidence'}"]
        if body.get("corrected"):
            lines.append(f"Wording the evidence supports: {clean(body['corrected'], 400)}")
        lines += ["", clean(body["answer"], 900), "", "Evidence"]
        cited = [by_id[i] for i in body["evidence_ids"] if i in by_id]
        lines += [f"[{e['id']}] {e['label']} ({e['date']}): {e['url']}" for e in cited]
        if body.get("limits"):
            lines += ["", f"Limits: {clean(body['limits'], 300)}"]
        lines += ["", note, f"Compared by an open model ({body['model'].split('/')[-1]}) on Nebius Token Factory; it cannot add sources."]
    else:
        lines = [head, "", f"Verdict: not verified automatically. Here is what the record shows about {topic}:", ""]
        lines += [f"[{e['id']}] {e['label']} ({e['date']}): {e['url']}" for e in evidence[:6]]
        lines += ["", note]
    return "\n".join(lines)[:max_chars]
