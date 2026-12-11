export interface SearchMember { id: number; name: string; seat: string; key?: string }
type SearchIndex = { words: string[]; membersByWord: number[][]; prefix: Map<string, number[]>; bigrams: Map<string, number[]>; rows: SearchMember[] };
const indexes = new WeakMap<SearchMember[], SearchIndex>();
const previous = new Uint8Array(128);
const current = new Uint8Array(128);

export function normalizeSearchText(value: string): string {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function add(map: Map<string, number[]>, key: string, id: number): void {
  const found = map.get(key);
  if (found) found.push(id);
  else map.set(key, [id]);
}

function makeIndex(rows: SearchMember[]): SearchIndex {
  const words: string[] = [];
  const membersByWord: number[][] = [];
  const wordIds = new Map<string, number>();
  const prefix = new Map<string, number[]>();
  const bigrams = new Map<string, number[]>();
  for (let memberId = 0; memberId < rows.length; memberId++) {
    const row = rows[memberId];
    const key = row.key ?? normalizeSearchText(`${row.name} ${row.seat}`);
    row.key = key;
    for (const word of key.split(' ')) {
      if (!word) continue;
      let wordId = wordIds.get(word);
      if (wordId === undefined) {
        wordId = words.length; wordIds.set(word, wordId); words.push(word); membersByWord.push([]);
        for (let n = 1; n <= word.length; n++) add(prefix, word.slice(0, n), wordId);
        for (let n = 0; n + 1 < word.length; n++) add(bigrams, word.slice(n, n + 2), wordId);
      }
      const list = membersByWord[wordId];
      if (list[list.length - 1] !== memberId) list.push(memberId);
    }
  }
  return { words, membersByWord, prefix, bigrams, rows };
}

function distanceAtMostTwo(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2 || a.length >= previous.length || b.length >= previous.length) return 3;
  for (let j = 0; j <= b.length; j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      const value = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
      current[j] = value; if (value < min) min = value;
    }
    if (min > 2) return 3;
    for (let j = 0; j <= b.length; j++) previous[j] = current[j];
  }
  return previous[b.length];
}

function tokenMembers(index: SearchIndex, token: string): Map<number, number> {
  const wordIds = new Set<number>();
  const prefixWords = index.prefix.get(token);
  if (prefixWords) for (const id of prefixWords) wordIds.add(id);
  if (token.length < 6) {
    for (let id = 0; id < index.words.length; id++) wordIds.add(id);
  } else {
    for (let n = 0; n + 1 < token.length; n++) {
      const ids = index.bigrams.get(token.slice(n, n + 2));
      if (ids) for (const id of ids) wordIds.add(id);
    }
  }
  const result = new Map<number, number>();
  for (const id of wordIds) {
    const word = index.words[id];
    let score = word === token ? 0 : word.startsWith(token) ? 1 : distanceAtMostTwo(token, word);
    if (score > 2) continue;
    for (const memberId of index.membersByWord[id]) {
      const old = result.get(memberId);
      if (old === undefined || score < old) result.set(memberId, score);
    }
  }
  return result;
}

export function rankMembers<T extends SearchMember>(members: T[], query: string, limit = Infinity): T[] {
  const tokens = normalizeSearchText(query).split(' ').filter(Boolean);
  if (!tokens.length || limit <= 0) return [];
  let index = indexes.get(members);
  if (!index) { index = makeIndex(members); indexes.set(members, index); }
  let ranked: Array<{ memberId: number; score: number }> | undefined;
  for (const token of tokens) {
    const matches = tokenMembers(index, token);
    if (!ranked) ranked = Array.from(matches, ([memberId, score]) => ({ memberId, score }));
    else ranked = ranked.flatMap(item => { const score = matches.get(item.memberId); return score === undefined ? [] : [{ memberId: item.memberId, score: item.score + score }]; });
    if (!ranked.length) return [];
  }
  ranked!.sort((a, b) => a.score - b.score || a.memberId - b.memberId);
  return ranked!.slice(0, limit).map(item => members[item.memberId] as T);
}
