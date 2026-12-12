const assets = new URL('./', import.meta.url);
const sources = { members: 'https://members-api.parliament.uk/api/Members/Search?House=1&IsCurrentMember=true' };
const postcode = /\b(?:[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}|GIR\s*0AA)\b/i;
const catalogue = Promise.all([
  fetch(new URL('members.json', assets)).then(r => { if (!r.ok) throw Error('roster unavailable'); return r.json(); }),
  fetch(new URL('elections.json', assets)).then(r => { if (!r.ok) throw Error('election data unavailable'); return r.json(); }),
  fetch(new URL('scored-cases.json', assets)).then(r => { if (!r.ok) throw Error('case catalogue unavailable'); return r.json(); }),
  fetch(new URL('everyday.json', assets)).then(r => { if (!r.ok) throw Error('everyday catalogue unavailable'); return r.json(); }),
  fetch(new URL('advent.json', assets)).then(r => { if (!r.ok) throw Error('advent catalogue unavailable'); return r.json(); }),
]).then(([roster, elections, scoredCases, everyday, advent]) => ({ members: roster.members, elections, scoredCases, everyday, advent })).catch(() => null);
function normalize(text) { return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
function memberName(value) { return normalize(value).replace(/^(?:the )?(?:rt hon|right honourable|hon|mr|mrs|ms|miss|dr|sir|dame|lord|lady)\s+/, ''); }
function sourceLink(label, href) {
  if (typeof href !== 'string' || !/^https:\/\//i.test(href)) return null;
  const link = document.createElement('a'); link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = label; return link;
}
function mount() {
  const trigger = document.getElementById('open-civic-agent');
  if (!trigger || trigger.dataset.civicAgentReady) return;
  trigger.dataset.civicAgentReady = 'true'; trigger.setAttribute('aria-haspopup', 'dialog');
  const dialog = document.createElement('dialog'); dialog.className = 'civic-agent-dialog'; dialog.setAttribute('aria-labelledby', 'civic-agent-title');
  dialog.innerHTML = `<section class="civic-agent-panel"><header><div><p class="civic-agent-eyebrow">PUBLIC RECORDS · NOT A POLITICAL ENDORSEMENT</p><h2 id="civic-agent-title">Ask Westminster Agent</h2></div><button type="button" class="civic-agent-close" aria-label="Close dialog">×</button></header><p class="civic-agent-intro">Ask about a current MP, recorded case studies or election results. A recorded result is not evidence of an MP’s impact; an unreviewed MP is not evidence of no public impact.</p><form class="civic-agent-form"><label for="civic-agent-question">Your question</label><textarea id="civic-agent-question" maxlength="600" required placeholder="For example: What public record is there about Polly Billington?"></textarea><button type="submit">Ask the agent</button></form><p class="civic-agent-status" role="status" aria-live="polite"></p><section class="civic-agent-answer" aria-label="Answer" hidden></section><footer>Offline answers use the local public catalogue. No postcode is needed or sent.</footer></section>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form'), input = dialog.querySelector('textarea');
  const status = dialog.querySelector('[role=status]'), answer = dialog.querySelector('.civic-agent-answer'), close = dialog.querySelector('.civic-agent-close');
  trigger.addEventListener('click', () => { dialog.showModal(); input.focus(); });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => trigger.focus());
  form.addEventListener('submit', async event => {
    event.preventDefault(); const question = input.value.trim().slice(0, 600); if (!question) return;
    const submit = form.querySelector('button[type=submit]'); submit.disabled = true; status.textContent = 'Checking the published record…'; answer.hidden = true; answer.replaceChildren();
    try {
      if (postcode.test(question)) { status.textContent = 'This agent does not need or use postcodes. Ask by MP name or constituency instead.'; return; }
      const data = await catalogue;
      if (!data) throw Error('The offline catalogue could not be loaded. Please reload while connected.');
      const query = normalize(question);
      const matches = data.members.filter(m => {
        const name = memberName(m.name), seat = normalize(m.seat);
        return (name && query.includes(name)) || (seat && query.includes(seat));
      });
      const preferredId = new URL(location.href).searchParams.get('mp');
      const preferred = data.members.find(m => String(m.id) === preferredId);
      const member = matches.find(m => preferred && m.id === preferred.id) || matches.sort((a, b) => Math.max(memberName(b.name).length, normalize(b.seat).length) - Math.max(memberName(a.name).length, normalize(a.seat).length))[0] || preferred;
      if (!member) { status.textContent = 'I can answer about a named current MP or constituency in this public catalogue. Try including a name or constituency; I do not infer impact or policy positions.'; return; }
      const election = data.elections[String(member.id)];
      const reviewed = data.scoredCases.find(row => row.id === member.id);
      const story = data.everyday[String(member.id)];
      const written = data.advent.filter(row => row.id === member.id).slice(0, 3);
      let result = offlineAnswer(member, election, reviewed, story, written, question);
      const endpoint = typeof window.CIVIC_AGENT_ENDPOINT === 'string' ? window.CIVIC_AGENT_ENDPOINT.trim() : '';
      if (endpoint) {
        try {
          const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, memberId: member.id }), signal: AbortSignal.timeout(9_000) });
          const payload = await response.json();
          if (!response.ok || typeof payload.answer !== 'string' || !payload.answer.trim() || !['ai', 'offline'].includes(payload.mode)) throw Error('invalid agent response');
          result = payload;
        } catch { /* Keep the already-computed grounded local answer. */ }
      }
      answer.append(document.createTextNode(result.answer));
      const validSources = Array.isArray(result.sources) ? result.sources : [];
      if (validSources.length) {
        const links = document.createElement('p'); links.className = 'civic-agent-sources';
        for (const source of validSources) {
          const link = sourceLink(String(source.label || 'Public record'), source.url);
          if (!link) continue;
          if (links.childNodes.length) links.append(document.createTextNode(' · '));
          links.append(link);
        }
        if (links.childNodes.length) answer.append(links);
      }
      answer.hidden = false; status.textContent = result.mode === 'ai' ? 'Record-based answer.' : 'Offline answer · based on the public record.';
    } catch (error) { status.textContent = error.message || 'The public catalogue is unavailable.'; }
    finally { submit.disabled = false; }
  });
}
function offlineAnswer(member, election, reviewed, story, written, question) {
  const result = [`${member.name} is listed in the current Parliament directory for ${member.seat}; party: ${member.party || 'not listed'}.`];
  if (!reviewed?.cases?.length) result.push('No reviewed case in this edition for this MP. This does not mean the MP has had zero public impact.');
  const links = [{ label: 'Parliament members directory', url: sources.members }];
  const electionQuestion = /\b(election|vote|result|turnout|majority|margin|runner-up)\b/i.test(question);
  const impactQuestion = /\b(impact|work|role|campaign|contribut|success|achievement|what did|case)\b/i.test(question);
  if (electionQuestion && election) {
    result.push(`${election.title} (${election.date}): ${election.winnerVotes.toLocaleString('en-GB')} votes for the winning candidate; ${election.runnerName} received ${election.runnerVotes.toLocaleString('en-GB')} votes; recorded majority ${election.majority.toLocaleString('en-GB')} votes; turnout ${(election.turnout * 100).toFixed(1)}%. These are election results, not evidence of the MP’s personal impact.`);
    links.push({ label: 'Official election result', url: `https://members.parliament.uk/member/${member.id}/electionresult` });
  } else if (reviewed?.cases?.length) {
    for (const item of reviewed.cases.slice(0, 2)) {
      result.push(`Reviewed case: ${item.title}. ${item.after} Reported role and attribution limits: ${item.role}`);
      if (item.source) links.push({ label: item.sourceLabel || 'Case-study reporting', url: item.source });
    }
    if (story && !impactQuestion) result.push(`Public-record item: ${story.headline}. ${story.change} Limitation: ${story.limit}`);
    if (written[0] && impactQuestion) result.push(`Written parliamentary record: ${written[0].name} asked: ${written[0].question} The recorded answer says: ${written[0].answer}`);
  } else if (story) {
    result.push(`Public-record item: ${story.headline}. ${story.change} Limitation: ${story.limit}`);
    if (written[0]?.source) links.push({ label: 'Related written parliamentary question', url: written[0].source });
  } else if (written.length) {
    result.push(`Written parliamentary record: ${written[0].name} asked: ${written[0].question} The recorded answer says: ${written[0].answer}`);
    if (written[0].source) links.push({ label: 'Written parliamentary question', url: written[0].source });
  } else if (election && !electionQuestion) {
    result.push(`${election.title} (${election.date}): ${election.winnerVotes.toLocaleString('en-GB')} votes for the winning candidate; ${election.runnerName} received ${election.runnerVotes.toLocaleString('en-GB')} votes; recorded majority ${election.majority.toLocaleString('en-GB')} votes. These are election results, not evidence of the MP’s personal impact.`);
  }
  if (election && !electionQuestion) links.push({ label: 'Official election result', url: `https://members.parliament.uk/member/${member.id}/electionresult` });
  return { answer: result.join('\n\n').slice(0, 3200), mode: 'offline', sources: [...new Map(links.map(link => [link.url, link])).values()] };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
else mount();
