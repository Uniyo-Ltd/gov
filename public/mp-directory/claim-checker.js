// Reviewed, dated snapshots. Decisions are grounded in these records, not generated prose.
const SOURCES = [
  { id: 'stagecoach-2026-08-24', caseId: 'thanet-44', label: 'Stagecoach: Thanet and Dover network changes', url: 'https://www.stagecoachbus.com/news/south-east/2026/august/thanet-and-dover-network-changes-from-20-september-2026', date: '2026-08-24', effectiveDate: '2026-09-20', supports: ['44 is generally hourly Monday–Saturday, excluding public holidays', '43 and 44 together provide a half-hourly interval only on shared stretches'] },
  { id: 'billington-2026-09-04', caseId: 'thanet-44', label: 'Polly Billington: launch of the Ramsgate–Canterbury link', url: 'https://pollybillington.org.uk/2026/09/04/polly-attends-launch-of-new-ramsgate-to-canterbury-bus-link-she-campaigned-for/', date: '2026-09-04', effectiveDate: '2026-09-20', supports: ['Billington reports campaigning for the link'] },
  { id: 'reading-buses-2026-07-15', caseId: 'reading-22', label: 'Reading Buses: Pink 22 saved', url: 'https://www.reading-buses.co.uk/pink-22-saved', date: '2026-07-15', effectiveDate: '2026-07-20', supports: ['Pink 22 continued on a revised timetable from 20 July 2026', '45 minute off-peak frequency and about 50 minute peak frequency'] },
  { id: 'reading-council-2026-07-15', caseId: 'reading-22', label: 'Reading Borough Council: council steps in to save Pink 22', url: 'https://media.reading.gov.uk/news/council-steps-in-to-save-pink-22', date: '2026-07-15', effectiveDate: '2026-07-20', supports: ['Pink 22 continued under an agreement with conditional funding', 'route 12 was withdrawn, not Pink 22'] },
];
const RESULT = (status, caseId, answer, findings = [], correctedCopy = '', limitations = [], sources = []) => ({ status, caseId, answer, mode: 'offline', findings, correctedCopy, limitations, sources, sourceStatus: 'snapshot' });
const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const has = (s, re) => re.test(s);
const make = (status, text) => RESULT(status, null, text);

function checkClaim({ question = '', memberId = null } = {}) {
  if (typeof question !== 'string' || !question.trim()) return null;
  const q = normalize(question);
  if (/\b(?:postcode|post code|[a-z]{1,2}\d[a-z\d]?\s*\d[a-z]{2})\b/i.test(question))
    return make('private', 'Please remove the postcode. This checker does not need or retain it.');

  const reading = has(q, /\b(?:reading|pink\s*22|matt rodda|reading central)\b/);
  const thanetPlace = has(q, /\b(?:east thanet|ramsgate|canterbury|thanet|polly billington|billington)\b/);
  const selectedReading = memberId != null && Number(memberId) === 4654;
  const selectedThanet = memberId != null && Number(memberId) === 5123;
  const routeNums = [...q.matchAll(/\b(?:route|bus|buses|service|number)\s*(\d{1,3})s?\b|\b(43|44|12|22|4\d{2})\b/g)]
    .map(m => Number(m[1] ?? m[2]));
  const malformed44 = has(q, /\b(?:route\s*)?44(?!s)[a-z]\w*\b/);
  const route44 = routeNums.includes(44) && !has(q, /\b44\s*(?:years?|year-old)\b/);
  const route12 = routeNums.includes(12);
  const pink = has(q, /\bpink\s*22\b/);
  const serviceContext = has(q, /\b(?:bus|buses|route|service|timetable|frequency|hourly|an hour|half[- ]hourly|cancel(?:led|ed|lation)?|withdrawn|run|runs|running|schedule|link|operator|peak|minutes?)\b/);
  const memberOrElection = has(q, /\b(?:who is my mp|who represents me|election|majority|vote|party|constituency|member of parliament)\b/);
  if (memberOrElection && !serviceContext && !has(q, /\bachiev(?:e|ed|ement|ements)\b/)) return null;
  const transitReading = reading && !has(q, /\breading about\b/) &&
    (pink || has(q, /\b(?:reading central|matt rodda|route\s*12)\b/) || (serviceContext && !has(q, /\b(?:book|article)\b/)));
  const thanetTransit = thanetPlace && (serviceContext || route44 || selectedThanet);
  if ((transitReading && (thanetPlace || selectedThanet)) || (thanetTransit && (transitReading || selectedReading)))
    return make('clarify', 'This mentions Reading and East Thanet/Ramsgate. Which location do you mean? I have not applied either case evidence.');

  const otherReadingRoute = routeNums.some(n => n !== 22 && n !== 12);
  const otherThanetRoute = routeNums.some(n => n !== 43 && n !== 44);
  if (routeNums.some(n => ![12, 22, 43, 44].includes(n)) || malformed44 || (transitReading && otherReadingRoute) || (thanetTransit && otherThanetRoute) ||
      ((reading || thanetPlace) && serviceContext && routeNums.length && !transitReading && !thanetTransit))
    return make('unsupported', 'I cannot match this exact route and place to reviewed evidence; no case evidence was applied.');
  let caseId = transitReading ? 'reading-22' : thanetTransit ? 'thanet-44' : (route44 && selectedThanet ? 'thanet-44' : (pink && selectedReading ? 'reading-22' : null));
  if (!caseId && memberId != null && has(q, /\b(?:my mp|this member|the member|member)\b/) &&
      has(q, /\b(?:achiev(?:e|ed|ement|ements)|accomplish(?:ed|ment)?|done)\b/))
    return make('unsupported', 'There is no reviewed case evidence for this member in this edition; that is a coverage gap, not a judgement of impact.');
  if (!caseId && route44 && !thanetPlace && !transitReading)
    return make('clarify', 'Which place, route section and time period do you mean by route 44?');
  if (!caseId) return null;
  if (caseId === 'reading-22' && route12 && !pink) return null;
  if (caseId === 'reading-22' && route12 && pink) {
    const f = [{ phrase: 'Route 12 versus Pink 22', verdict: 'supported', reason: 'Reading Borough Council identifies route 12, not Pink 22, as withdrawn.', evidenceIds: ['reading-council-2026-07-15'] }];
    return RESULT('checked', caseId, f[0].reason, f, '', [], SOURCES.filter(s => s.id === 'reading-council-2026-07-15').map(({id,label,url,date}) => ({id,label,url,date})));
  }
  if (caseId === 'thanet-44' && !thanetTransit && !selectedThanet)
    return make('clarify', 'Which place, route section and time period do you mean?');

  const beforeChange = has(q, /\b(?:2025|before (?:the )?(?:change|changes|revised timetable)|before 20 september 2026|before 20 july 2026)\b/);
  if (beforeChange) return make('unsupported', 'These reviewed records describe changes effective 20 September 2026 for route 44 and 20 July 2026 for Pink 22; they do not establish the earlier service.');
  const live = has(q, /\b(?:today|right now|on time|punctual|live|currently)\b/);
  if (live && !has(q, /\b(?:half[- ]hour(?:ly)?|30\s*minutes?|twice an hour|campaign(?:ed|ing)?|single[- ]handedly|sole(?:ly)?|saved it)\b/))
    return make('unsupported', 'These dated records cannot establish live operation or punctuality; no claim about current service is supported.');

  const relevant = [];
  const finding = (phrase, verdict, reason, evidenceIds) => relevant.push({ phrase, verdict, reason, evidenceIds });
  if (caseId === 'reading-22') {
    if (has(q, /\b(?:cancel(?:led|ed|lation)?|withdrawn|scrapped|stopped)\b/) && !has(q, /\bnot\s+(?:cancelled|canceled|withdrawn|scrapped)\b/))
      finding('Pink 22 continuation', 'contradicted', 'Pink 22 continued under a council–operator agreement on a revised timetable from 20 July 2026; the funding was conditional.', ['reading-buses-2026-07-15','reading-council-2026-07-15']);
    if (has(q, /\b(?:forever|permanent(?:ly)?|one mp saved|single[- ]handedly|sole credit)\b/))
      finding('permanent or sole credit', 'unsupported', 'The continuation agreement included conditional funding and does not establish permanent viability or sole personal credit.', ['reading-buses-2026-07-15','reading-council-2026-07-15']);
    if (has(q, /\b(?:45|forty[- ]five)\s*(?:minutes?|min)\b/))
      finding('45-minute off-peak service', /\b45\s*(?:minutes?|min)\b.{0,24}\bpeak\b/.test(q) && !/\b45\s*(?:minutes?|min)\b.{0,16}\boff[- ]peak\b/.test(q) ? 'contradicted' : 'supported', 'Reading Buses gives a 45-minute off-peak interval; the peak interval is about 50 minutes.', ['reading-buses-2026-07-15']);
    if (has(q, /\b(?:50|fifty)\s*(?:minutes?|min)\b/))
      finding('about 50-minute peak service', /\b50\s*(?:minutes?|min)\b.{0,24}\boff[- ]peak\b/.test(q) ? 'contradicted' : 'supported', 'Reading Buses reports about 50 minutes at peak and 45 minutes off peak.', ['reading-buses-2026-07-15']);
    if (!relevant.length) finding('Pink 22 continuation', 'supported', 'Pink 22 continued on a revised timetable from 20 July 2026 under an agreement involving Reading Borough Council and Reading Buses, with conditional funding.', ['reading-buses-2026-07-15','reading-council-2026-07-15']);
  } else {
    const freq = has(q, /\b(?:half[- ]hour(?:ly)?|every\s+30\s+minutes?|30\s*minutes?|twice an hour|two (?:buses|services|number\s+\d+s?) an hour|hourly|once an hour|every hour)\b/);
    const negative = has(q, /\b(?:not|isn't|isnt|aren't|arent|doesn't|doesnt|never)\s+(?:run\s+)?(?:half[- ]hourly|every\s+30\s+minutes?|30\s*minutes?|twice an hour)\b/) ||
      /\bhourly\b.{0,20}\bnot\b.{0,20}\bhalf[- ]hourly\b/.test(q);
    const deniedHourly = has(q, /\b(?:not|isn't|isnt|aren't|arent|doesn't|doesnt|never)\s+(?:run\s+)?(?:hourly|once an hour|every hour)\b/);
    const shared = has(q, /\b(?:43\s*(?:and|&)\s*44|44\s*(?:and|&)\s*43|shared stretch(?:es)?|shared section)\b/) &&
      !has(q, /\b(?:entire route|whole route|all the way|end to end|everywhere)\b/);
    if (deniedHourly) finding('44 frequency', 'contradicted', 'The reviewed timetable describes the 44 as generally hourly Monday–Saturday, excluding public holidays, from 20 September 2026.', ['stagecoach-2026-08-24']);
    else if (freq && !negative) {
      const allegesHalf = has(q, /\b(?:half[- ]hour(?:ly)?|every\s+30\s+minutes?|30\s*minutes?|twice an hour|two (?:buses|services|number\s+\d+s?) an hour)\b/);
      finding('44 frequency', allegesHalf ? (shared ? 'supported' : 'contradicted') : 'supported',
        allegesHalf ? (shared ? 'The combined 43/44 interval is half-hourly only on shared stretches.' : 'The 44 is generally hourly; half-hourly frequency applies only to shared 43/44 stretches.') :
          'The 44 is generally hourly Monday–Saturday, excluding public holidays, from 20 September 2026.',
        ['stagecoach-2026-08-24']);
    }
    if (has(q, /\b(?:single[- ]handedly|sole(?:ly)?|only (?:she|he|they)|saved it|got (?:the )?(?:bus|link))\b/))
      finding('sole credit for the link', 'unsupported', 'Billington’s account supports campaigning, but does not establish sole causation.', ['billington-2026-09-04','stagecoach-2026-08-24']);
    else if (has(q, /\b(?:campaign(?:ed|ing)?|petition)\b/))
      finding('campaigning role', 'supported', 'Billington’s dated account describes campaigning for the link.', ['billington-2026-09-04']);
    if (!relevant.length && !live) finding('Ramsgate–Canterbury service', 'supported', 'Stagecoach lists the route 44 link effective 20 September 2026, generally hourly Monday–Saturday excluding public holidays.', ['stagecoach-2026-08-24']);
    if (live) finding('live service performance', 'unsupported', 'These historical notices do not establish today’s operation or punctuality.', []);
  }
  if (live && caseId === 'reading-22') finding('live service status', 'unsupported', 'A dated snapshot cannot establish current operation or punctuality.', []);
  if (!relevant.length) return make('unsupported', 'The reviewed records do not establish this claim.');
  const ids = new Set(relevant.flatMap(f => f.evidenceIds));
  const sources = SOURCES.filter(s => s.caseId === caseId && ids.has(s.id)).map(({id,label,url,date}) => ({id,label,url,date}));
  const hasBusEvidence = ids.has('reading-buses-2026-07-15');
  const hasCouncilEvidence = ids.has('reading-council-2026-07-15');
  const hasStagecoach = ids.has('stagecoach-2026-08-24');
  const hasBillington = ids.has('billington-2026-09-04');
  const correction = caseId === 'reading-22'
    ? hasBusEvidence && hasCouncilEvidence
      ? 'Reading Buses and Reading Borough Council reported that Pink 22 would continue on a revised timetable from 20 July 2026; longer-term funding was conditional.'
      : hasBusEvidence
        ? 'Reading Buses reported that Pink 22 continued on a revised timetable from 20 July 2026; its snapshot gives 45 minutes off peak and about 50 minutes at peak.'
        : 'Reading Borough Council reported an agreement to continue Pink 22 with conditional funding.'
    : hasStagecoach && hasBillington
      ? 'Stagecoach’s notice says route 44 service was generally hourly Monday–Saturday, excluding public holidays, from 20 September 2026; the 43/44 combined half-hourly interval applies only on shared stretches. Billington’s account describes campaigning, not sole causation.'
      : hasBillington
        ? 'Polly Billington’s account describes campaigning for the Ramsgate–Canterbury link; it does not establish sole causation.'
        : 'Stagecoach’s notice says route 44 service was generally hourly Monday–Saturday, excluding public holidays, from 20 September 2026; the 43/44 combined half-hourly interval applies only on shared stretches.';
  const limitations = caseId === 'reading-22'
    ? [hasCouncilEvidence ? 'Evidence is a dated snapshot, not a guarantee of future service; longer-term funding was conditional.' : 'Evidence is a dated snapshot, not a guarantee of future service.']
    : ['Evidence describes a published historical timetable, not live punctuality; sole causation is not established.'];
  return RESULT('checked', caseId, relevant.map(f => `${f.phrase}: ${f.reason}`).join(' '), relevant, correction, limitations, sources);
}
export { checkClaim, SOURCES };
export default checkClaim;
