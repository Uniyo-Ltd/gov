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
  const triggers = [...document.querySelectorAll('#open-civic-agent, [data-open-civic-agent]')];
  const trigger = triggers[0];
  if (!trigger || trigger.dataset.civicAgentReady) return;
  for (const button of triggers) { button.dataset.civicAgentReady = 'true'; button.setAttribute('aria-haspopup', 'dialog'); }
  let activeTrigger = trigger;
  const dialog = document.createElement('dialog'); dialog.className = 'civic-agent-dialog'; dialog.setAttribute('aria-labelledby', 'civic-agent-title');
  dialog.innerHTML = `<section class="civic-agent-panel"><header><div><p class="civic-agent-eyebrow">PUBLIC RECORDS · NOT A POLITICAL ENDORSEMENT</p><h2 id="civic-agent-title">Check a claim</h2></div><button type="button" class="civic-agent-close" aria-label="Close dialog">×</button></header><p class="civic-agent-intro">Check a public claim against dated evidence. Start with an example or describe the claim in your own words.</p><div class="civic-agent-examples" aria-label="Example claims"><button type="button" data-example="Did the 44 run every 30 minutes from Ramsgate to Canterbury in September 2026?">Ramsgate 44 · 30 minutes · Sept 2026</button><button type="button" data-example="Was Reading’s Pink 22 cancelled?">Pink 22 cancelled?</button></div><form class="civic-agent-form"><label for="civic-agent-question">Claim to check</label><textarea id="civic-agent-question" maxlength="600" required placeholder="For example: The Pink 22 was cancelled in July."></textarea><button type="submit">Check this claim</button></form><p class="civic-agent-status" role="status" aria-live="polite"></p><section class="civic-agent-answer" aria-label="Claim check" aria-live="polite" hidden></section><footer>Checks use a reviewed local evidence snapshot. A historical record cannot establish live service or long-term outcomes.</footer></section>`;
  document.body.append(dialog);
  const form = dialog.querySelector('form'), input = dialog.querySelector('textarea');
  const status = dialog.querySelector('[role=status]'), answer = dialog.querySelector('.civic-agent-answer'), close = dialog.querySelector('.civic-agent-close');
  const selection = document.createElement('p'); selection.className = 'civic-agent-selection'; selection.setAttribute('aria-live', 'polite');
  form.before(selection);
  const updateSelection = () => { const id = new URL(location.href).searchParams.get('mp'); selection.textContent = id === '5123' ? 'Selected MP: Polly Billington · East Thanet.' : id === '4654' ? 'Selected MP: Matt Rodda · Reading Central.' : ''; selection.hidden = !selection.textContent; };
  updateSelection();
  let requestId = 0;
  const clearResult = () => { requestId++; answer.hidden = true; answer.replaceChildren(); status.textContent = ''; form.querySelector('button[type=submit]').disabled = false; };
  triggers.forEach(button => button.addEventListener('click', () => { activeTrigger = button; dialog.showModal(); input.focus(); }));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target === dialog) dialog.close();
    const example = e.target.closest('[data-example]');
    if (example) { input.value = example.dataset.example; clearResult(); form.requestSubmit(); }
  });
  dialog.addEventListener('close', () => { clearResult(); activeTrigger.focus(); });
  if (new URL(location.href).searchParams.get('check') === '1') trigger.click();
  input.addEventListener('input', clearResult);
  window.addEventListener('popstate', clearResult);
  window.addEventListener('hashchange', () => { clearResult(); updateSelection(); });
  window.addEventListener('popstate', updateSelection);
  form.addEventListener('submit', async event => {
    event.preventDefault(); const question = input.value.trim().slice(0, 600); if (!question) return;
    const id = ++requestId, submit = form.querySelector('button[type=submit]');
    submit.disabled = true; status.textContent = 'Checking the published record…'; answer.hidden = true; answer.replaceChildren();
    const requestUrl = location.href;
    const current = () => id === requestId && dialog.open && location.href === requestUrl && input.value.trim().slice(0, 600) === question;
    try {
      const selected = new URL(location.href).searchParams.get('mp');
      const memberId = selected && /^\d{1,8}$/.test(selected) && Number(selected) > 0 ? Number(selected) : null;
      const { checkClaim } = await import('./claim-checker.js');
      const checked = checkClaim({ question, memberId });
      if (!current()) return;
      if (checked !== null) { renderClaimResult(checked, answer, { input, form, status }); status.textContent = checked.status === 'checked' ? 'Checked against the dated public record.' : 'This claim needs clarification or cannot be checked from this record.'; answer.hidden = false; answer.scrollIntoView({ block: 'nearest' }); return; }
      if (postcode.test(question)) { status.textContent = 'This agent does not need or use postcodes. Ask by MP name or constituency instead.'; return; }
      const data = await catalogue;
      if (!current()) return;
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
      if (!current()) return;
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
      answer.hidden = false; answer.scrollIntoView({ block: 'nearest' }); status.textContent = result.mode === 'ai' ? 'Record-based answer.' : 'Offline answer · based on the public record.';
    } catch (error) { if (current()) status.textContent = error.message || 'The public catalogue is unavailable.'; }
    finally { if (id === requestId) submit.disabled = false; }
  });
}
function renderClaimResult(result, answer, { input, form, status }) {
  const title = document.createElement('h3'); title.textContent = result.status === 'clarify' ? 'First, let’s pin down the place' : result.status === 'private' ? 'Keep personal details private' : result.status === 'unsupported' ? 'Not established by this snapshot' : 'What the record says'; answer.append(title);
  const repeatsFindings = result.status === 'checked' && result.findings?.length && result.findings.every(finding => result.answer.includes(finding.phrase) && result.answer.includes(finding.reason));
  if (!repeatsFindings) { const summary = document.createElement('p'); summary.textContent = result.answer; answer.append(summary); }
  if (result.findings?.length) {
    const list = document.createElement('ul'); list.className = 'civic-agent-findings';
    for (const finding of result.findings) { const item = document.createElement('li'); const phrase = document.createElement('strong'); phrase.textContent = `${finding.phrase} — ${finding.verdict}`; const reason = document.createElement('p'); reason.textContent = finding.reason; item.append(phrase, reason); list.append(item); }
    answer.append(list);
  }
  if (result.sources?.length) {
    const sources = document.createElement('ul'); sources.className = 'civic-agent-sources';
    for (const source of result.sources) { const item = document.createElement('li'), link = sourceLink(source.label, source.url); if (link) { item.append(link, document.createTextNode(` · ${source.date}`)); sources.append(item); } }
    if (sources.childNodes.length) answer.append(sources);
  }
  if (result.status === 'checked' && window.CIVIC_AGENT_ENDPOINT === '/api/ask') {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'civic-agent-copy'; button.textContent = 'Recheck sources';
    const notice = document.createElement('span'); notice.setAttribute('role', 'status');
    button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        const response = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ verifySources: true, question: result.caseId === 'reading-22' ? 'Was the Pink 22 cancelled in Reading?' : 'Did Billington campaign for the hourly 44 from Ramsgate to Canterbury?' }) });
        const verified = await response.json();
        if (!button.isConnected || verified.caseId !== result.caseId) return;
        notice.textContent = `Sources ${verified.sourceStatus === 'verified' ? 'verified' : verified.sourceStatus === 'partial' ? 'partially verified' : 'snapshot only'} · dated evidence only.`;
        if (verified.sourceOutcomes?.some(source => source.outcome === 'conflict')) answer.textContent = 'Source conflict detected. The dated evidence does not agree; treat this answer as unverified.';
      } catch { if (button.isConnected) notice.textContent = 'Recheck unavailable; keeping the dated snapshot.'; }
      finally { if (button.isConnected) button.disabled = false; }
    });
    answer.append(button, notice);
  }
  if (result.limitations?.length) { const note = document.createElement('p'); note.className = 'civic-agent-caveat'; note.textContent = `Dated snapshot · ${result.limitations.join(' ')}`; answer.append(note); }
  if (result.status === 'clarify') {
    const actions = document.createElement('div'); actions.className = 'civic-agent-clarify-actions';
    const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Reset MP selection';
    const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = 'Retry without selected MP';
    const retryWithoutMp = () => { const url = new URL(location.href); url.searchParams.delete('mp'); history.replaceState(null, '', url); document.querySelector('#find-mp')?.scrollIntoView({ block: 'nearest' }); input.value && input.dispatchEvent(new Event('input')); };
    reset.addEventListener('click', () => { retryWithoutMp(); answer.replaceChildren(); status.textContent = 'Selection cleared. Check the claim again.'; input.focus(); });
    retry.addEventListener('click', () => { retryWithoutMp(); answer.replaceChildren(); form.requestSubmit(); });
    actions.append(reset, retry); answer.append(actions);
  }
  if (result.status === 'checked' && result.correctedCopy) {
    const label = document.createElement('label'); label.className = 'civic-agent-copy-label'; label.textContent = 'Suggested corrected copy';
    const copy = document.createElement('textarea'); copy.readOnly = true; copy.value = [result.correctedCopy, ...(result.sources || []).map(source => `${source.label || 'Source'} · ${source.date || 'Undated'}\n${source.url}`).filter(source => /https:\/\//i.test(source))].join('\n\n'); copy.setAttribute('aria-label', 'Suggested corrected copy');
    const button = document.createElement('button'); button.type = 'button'; button.className = 'civic-agent-copy'; button.textContent = 'Copy corrected copy';
    const notice = document.createElement('span'); notice.className = 'civic-agent-copy-status'; notice.setAttribute('role', 'status');
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copy.value); notice.textContent = 'Copied.'; }
      catch { copy.focus(); copy.select(); notice.textContent = 'Clipboard unavailable. Text selected — copy it with your keyboard.'; }
    });
    answer.append(label, copy, button, notice);
  }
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
