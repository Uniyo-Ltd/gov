import { SOURCES } from '../public/mp-directory/claim-checker.js';

const CASES = Object.fromEntries(['thanet-44', 'reading-22'].map(caseId => [
  caseId,
  SOURCES.filter(source => source.caseId === caseId).map(source => ({
    ...source,
    section: source.id === 'stagecoach-2026-08-24'
      ? /(?:44|hourly|every hour|43|half.hour|30.minute)/i
      : source.caseId === 'thanet-44'
        ? /(?:44|Ramsgate|Canterbury|campaign|campaigned)/i
        : /(?:Pink 22|20 July|timetable|continue|long.term|viability)/i,
    signals: source.id === 'stagecoach-2026-08-24'
      ? [/44/i, /hourly|every hour|60 minutes/i, /43|half.hour|30.minute/i]
      : source.caseId === 'thanet-44'
        ? [/Ramsgate/i, /Canterbury/i, /campaign/i]
        : source.id === 'reading-buses-2026-07-15'
          ? [/Pink\s*22/i, /Monday 20 July/i, /timetable/i, /(?:saved from the planned withdrawal|continue to run)/i]
          : [/Pink\s*22/i, /Monday 20 July/i, /timetable/i, /continu(?:e|ation)/i],
  })),
]));
if (Object.values(CASES).some(sources => sources.length !== 2)) throw new Error('Expected two canonical sources per reviewed case.');

const MAX_BYTES = 160_000;
const TTL_MS = 5 * 60_000;
const TOTAL_TIMEOUT_MS = 2_800;
const cache = new Map();
const inFlight = new Map();
const fetchIds = new WeakMap();
let nextFetchId = 1;

function articleBlocks(html) {
  const content = html.replace(/<(script|style|noscript|svg|template|nav|header|footer|aside)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const blocks = [...content.matchAll(/<(tr|p|li|h[1-6])\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)]
    .map(match => ({ tag: match[1].toLowerCase(), text: plainHtml(match[2]) })).filter(block => block.text);
  blocks.push(...[...content.matchAll(/<(article|main)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)]
    .map(match => ({ tag: match[1].toLowerCase(), text: plainHtml(match[2]) })).filter(block => block.text));
  return blocks;
}
function passage(blocks, source) {
  if (source.id === 'stagecoach-2026-08-24') return blocks.filter(block => /^(?:43\s*\/\s*43A\s*\/\s*44|43\s*\/\s*44)\b/i.test(block.text)).map(block => block.text).join(' ');
  const relevant = source.id === 'billington-2026-09-04'
    ? blocks.filter(block => /Ramsgate/i.test(block.text) && /Canterbury/i.test(block.text))
    : blocks.filter(block => /pink\s*22/i.test(block.text));
  const root = relevant.filter(block => block.tag === 'article' || block.tag === 'main');
  return (root.length ? root : relevant).map(block => block.text).join(' ');
}
function explicitConflict(text, source) {
  return source.caseId === 'reading-22'
    && /(?:pink\s*22|service|route)[^.]{0,100}\b(?:cancelled|withdrawn|discontinued)\b/i.test(text)
    && !/\b(?:saved from (?:the )?planned withdrawal|will continue|continuation of service|continue to run)\b/i.test(text);
}

function plainHtml(html) {
  return html.replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, ' ').trim();
}
function snapshot(result) {
  return { ...result, answer: `${result.answer} Live source verification unavailable; this is a dated snapshot, not live service information.`, correctedCopy: '', sourceStatus: 'snapshot', sourceOutcomes: [] };
}
async function fetchSource(source, fetchImpl, signal) {
  let fetchId = fetchIds.get(fetchImpl);
  if (!fetchId) { fetchId = nextFetchId++; fetchIds.set(fetchImpl, fetchId); }
  const key = `${fetchId}:${source.url}`;
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return { ...cached.value, cacheHit: true };
  if (inFlight.has(key)) return inFlight.get(key);
  const request = (async () => {
    try {
      const response = await fetchImpl(source.url, { method: 'GET', redirect: 'error', signal, headers: { accept: 'text/html' } });
      if (!response.ok || response.url && response.url !== source.url || response.status >= 300 && response.status < 400) return { outcome: 'unavailable', reason: 'HTTP response unavailable or redirect blocked.' };
      const reader = response.body?.getReader?.();
      let html = '';
      if (reader) {
        const decoder = new TextDecoder(); let bytes = 0;
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            bytes += value.byteLength;
            if (bytes > MAX_BYTES) { await reader.cancel(); return { outcome: 'unavailable', reason: 'Source exceeded size limit.' }; }
            html += decoder.decode(value, { stream: true });
          }
          html += decoder.decode();
        } finally { reader.releaseLock?.(); }
      } else {
        const raw = await response.text();
        if (new TextEncoder().encode(raw).byteLength > MAX_BYTES) return { outcome: 'unavailable', reason: 'Source exceeded size limit.' };
        html = raw;
      }
      const blocks = articleBlocks(html);
      const section = passage(blocks, source);
      const passed = Boolean(section) && source.signals.every(signal => signal.test(section));
      const conflict = Boolean(section) && explicitConflict(section, source);
      const value = { outcome: conflict ? 'conflict' : passed ? 'verified' : 'unavailable',
        reason: conflict ? 'Explicit contradiction found in the relevant source passage.' : passed ? 'Relevant source passage and expected signals found.' : 'Relevant passage or affirmative signals unavailable.',
        checkedAt: new Date().toISOString() };
      cache.set(key, { value, expires: Date.now() + TTL_MS });
      return value;
    } catch { return { outcome: 'unavailable', reason: 'Source could not be safely retrieved.' }; }
  })();
  inFlight.set(key, request);
  try { return await request; } finally { inFlight.delete(key); }
}

/** Verify only fixed, reviewed source URLs. Network data never supplies answer text or links. */
export async function verifySources(result, options = {}) {
  if (!result || result.status !== 'checked' || !CASES[result.caseId]) return { ...result };
  const fetchImpl = options.fetch ?? globalThis.fetch;
  if (typeof fetchImpl !== 'function') return snapshot(result);
  const started = Date.now();
  const controller = new AbortController();
  const timeout = Math.min(TOTAL_TIMEOUT_MS, options.timeoutMs ?? TOTAL_TIMEOUT_MS);
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => { controller.abort(); reject(new Error('verification deadline')); }, timeout);
  });
  let outcomes;
  try {
    outcomes = await Promise.race([Promise.all(CASES[result.caseId].map(async source => ({
      id: source.id, label: source.label, url: source.url, date: source.date,
      ...(await fetchSource(source, fetchImpl, controller.signal)),
    }))), deadline]);
  } catch { return snapshot(result); }
  finally { clearTimeout(timer); }
  const conflicts = outcomes.some(item => item.outcome === 'conflict');
  const successes = outcomes.filter(item => item.outcome === 'verified').length;
  const sourceStatus = conflicts ? 'partial' : successes === outcomes.length ? 'verified' : successes ? 'partial' : 'snapshot';
  const changed = { ...result, sources: result.sources?.length ? result.sources : CASES[result.caseId].map(({ id, label, url, date }) => ({ id, label, url, date })),
    sourceStatus, sourceOutcomes: outcomes, verifiedAt: new Date().toISOString() };
  if (conflicts) {
    changed.status = 'unsupported'; changed.correctedCopy = ''; changed.findings = [];
    changed.answer = 'Live source material explicitly conflicts with the dated evidence. No findings or corrected copy are offered; check the cited source passages before making a claim.';
  } else if (sourceStatus !== 'verified') {
    changed.correctedCopy = '';
    changed.answer = `${result.answer} Live source verification is incomplete; treat this as a dated snapshot, not live service information.`;
  } else {
    const cachedOnly = outcomes.every(item => item.cacheHit);
    const checkTime = outcomes.map(item => item.checkedAt).sort()[0];
    changed.answer = `${result.answer} Live public-source ${cachedOnly ? 'check remains cached from' : 'recheck completed'} ${checkTime}: ${successes} of ${outcomes.length} relevant passages matched the dated evidence. This does not establish current arrivals or service performance.`;
  }
  changed.verificationDurationMs = Date.now() - started;
  return changed;
}
