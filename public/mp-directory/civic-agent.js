const assets = new URL('./', import.meta.url);
const sources = {
  members: 'https://members-api.parliament.uk/api/Members/Search?House=1&IsCurrentMember=true',
  elections: 'https://commonslibrary.parliament.uk/research-briefings/cbp-10009/',
};
const catalogue = Promise.all([
  fetch(new URL('members.json', assets)).then(r => { if (!r.ok) throw Error('roster unavailable'); return r.json(); }),
  fetch(new URL('elections.json', assets)).then(r => { if (!r.ok) throw Error('election data unavailable'); return r.json(); }),
  fetch(new URL('scored-cases.json', assets)).then(r => { if (!r.ok) throw Error('case catalogue unavailable'); return r.json(); }),
  fetch(new URL('everyday.json', assets)).then(r => { if (!r.ok) throw Error('everyday catalogue unavailable'); return r.json(); }),
  fetch(new URL('advent.json', assets)).then(r => { if (!r.ok) throw Error('advent catalogue unavailable'); return r.json(); }),
]).then(([roster, elections, scoredCases, everyday, advent]) => ({ members: roster.members, elections, scoredCases, everyday, advent })).catch(() => null);

function normalize(text) {
  return text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}
function sourceLink(label, href) {
  const link = document.createElement('a');
  link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
  link.textContent = label;
  return link;
}
function mount() {
  const trigger = document.getElementById('open-civic-agent');
  if (!trigger || trigger.dataset.civicAgentReady) return;
  trigger.dataset.civicAgentReady = 'true';
  trigger.setAttribute('aria-haspopup', 'dialog');

  const dialog = document.createElement('dialog');
  dialog.className = 'civic-agent-dialog';
  dialog.setAttribute('aria-labelledby', 'civic-agent-title');
  dialog.innerHTML = `<section class="civic-agent-panel"><header><div><p class="civic-agent-eyebrow">PUBLIC RECORDS · NOT A POLITICAL ENDORSEMENT</p><h2 id="civic-agent-title">Ask Westminster Agent</h2></div><button type="button" class="civic-agent-close" aria-label="Close dialog">×</button></header><p class="civic-agent-intro">Ask about a current MP, recorded case studies or election results. A recorded result is not evidence of an MP’s impact; an unreviewed MP is not evidence of no public impact.</p><form class="civic-agent-form"><label for="civic-agent-question">Your question</label><textarea id="civic-agent-question" maxlength="600" required placeholder="For example: What public record is there about Polly Billington?"></textarea><button type="submit">Ask the agent</button></form><p class="civic-agent-status" role="status" aria-live="polite"></p><section class="civic-agent-answer" aria-label="Answer" hidden></section><footer>Offline answers use the local public catalogue. No postcode is needed or sent.</footer></section>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form');
  const input = dialog.querySelector('textarea');
  const status = dialog.querySelector('[role=status]');
  const answer = dialog.querySelector('.civic-agent-answer');
  const close = dialog.querySelector('.civic-agent-close');
  trigger.addEventListener('click', () => { dialog.showModal(); input.focus(); });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => trigger.focus());

  form.addEventListener('submit', async event => {
    event.preventDefault();
    const question = input.value.trim().slice(0, 600);
    if (!question) return;
    const submit = form.querySelector('button[type=submit]');
    submit.disabled = true; status.textContent = 'Checking the published record…';
    answer.hidden = true; answer.replaceChildren();
    try {
      const data = await catalogue;
      if (!data) throw Error('The offline catalogue could not be loaded. Please reload while connected.');
      const query = normalize(question);
      const matches = data.members.filter(m => {
        const haystack = normalize(`${m.name} ${m.seat}`);
        return haystack && query.includes(haystack);
      });
      const member = matches.sort((a, b) => normalize(b.name + ' ' + b.seat).length - normalize(a.name + ' ' + a.seat).length)[0];
      if (!member) {
        status.textContent = 'I can answer questions tied to a named current MP or constituency in this public catalogue. Try including their name or constituency; the offline agent does not infer impact or policy positions.';
        return;
      }
      const election = data.elections[String(member.id)];
      const reviewed = data.scoredCases.find(row => row.id === member.id);
      const story = data.everyday[String(member.id)];
      const adventStories = data.advent.filter(row => row.id === member.id).slice(0, 3);
      const evidence = [`Current directory record: ${member.name}; constituency ${member.seat}; party ${member.party || 'not listed'}.`];
      if (election) evidence.push(`Election record: ${election.title}, ${election.date}; winner ${election.winnerVotes} votes; runner-up ${election.runnerName} ${election.runnerVotes} votes; majority ${election.majority}; turnout ${(election.turnout * 100).toFixed(1)}%. This records the result, not personal impact.`);
      if (reviewed) for (const item of reviewed.cases.slice(0, 5)) evidence.push(`Reviewed case: ${item.title}. Before: ${item.before} After: ${item.after} Role and limits: ${item.role}. Source date: ${item.date}.`);
      else evidence.push('No reviewed case in this edition for this MP. This is not evidence of zero public impact.');
      if (story) evidence.push(`Everyday story: ${story.headline}. ${story.change} Limit: ${story.limit}`);
      for (const item of adventStories) evidence.push(`Parliamentary record: ${item.topic}; question: ${item.question}; answer: ${item.answer}; date: ${item.date}.`);
      const endpoint = typeof window.CIVIC_AGENT_ENDPOINT === 'string' ? window.CIVIC_AGENT_ENDPOINT.trim() : '';
      let text;
      if (endpoint) {
        try {
          const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, memberId: member.id }), signal: AbortSignal.timeout(13_000) });
          if (!response.ok) throw Error('AI endpoint unavailable');
          const result = await response.json();
          if (typeof result.answer !== 'string' || !result.answer.trim()) throw Error('invalid answer');
          text = result.answer.trim().slice(0, 1600);
        } catch { text = offlineAnswer(member, election, reviewed, story, adventStories); }
      } else text = offlineAnswer(member, election, reviewed, story, adventStories);
      answer.append(document.createTextNode(text));
      const links = document.createElement('p'); links.className = 'civic-agent-sources';
      links.append(sourceLink('Parliament members directory', sources.members));
      if (election) links.append(document.createTextNode(' · '), sourceLink('Election results reference', sources.elections));
      if (reviewed?.cases?.[0]?.source) links.append(document.createTextNode(' · '), sourceLink('Case-study source', reviewed.cases[0].source));
      if (adventStories[0]?.source) links.append(document.createTextNode(' · '), sourceLink('Written parliamentary question', adventStories[0].source));
      answer.append(links); answer.hidden = false; status.textContent = endpoint ? 'Answer based on the public record.' : 'Offline answer · based on the public record.';
    } catch (error) { status.textContent = error.message || 'The public catalogue is unavailable.'; }
    finally { submit.disabled = false; }
  });
}
function offlineAnswer(member, election, reviewed, story, adventStories) {
  let text = `${member.name} is listed as the MP for ${member.seat} (${member.party || 'party not listed'}).`;
  if (election) text += ` The ${election.title} record gives ${election.winnerVotes.toLocaleString('en-GB')} votes to the winner and a majority of ${election.majority.toLocaleString('en-GB')} over ${election.runnerName} (${election.runnerVotes.toLocaleString('en-GB')} votes); turnout was ${(election.turnout * 100).toFixed(1)}%. This describes the result, not the MP’s impact.`;
  if (reviewed?.cases?.length) {
    for (const item of reviewed.cases.slice(0, 2)) text += ` Reviewed case: ${item.title}. ${item.after} Attribution and limits: ${item.role}`;
  } else text += ' No reviewed case in this edition for this MP; that is not evidence of zero public impact.';
  if (story) text += ` Additional record: ${story.headline}. ${story.change} Limit: ${story.limit}`;
  for (const item of adventStories) text += ` Parliamentary record: ${item.topic}. ${item.answer}`;
  return text.slice(0, 1600);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
else mount();
