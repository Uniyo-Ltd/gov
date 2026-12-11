const indexes = /* @__PURE__ */ new WeakMap();
const previous = new Uint8Array(128);
const current = new Uint8Array(128);
function normalizeSearchText(value) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function add(map, key, id) {
  const found = map.get(key);
  if (found) found.push(id);
  else map.set(key, [id]);
}
function makeIndex(rows) {
  const words = [];
  const membersByWord = [];
  const wordIds = /* @__PURE__ */ new Map();
  const prefix = /* @__PURE__ */ new Map();
  const bigrams = /* @__PURE__ */ new Map();
  for (let memberId = 0; memberId < rows.length; memberId++) {
    const row = rows[memberId];
    const key = row.key ?? normalizeSearchText(`${row.name} ${row.seat}`);
    row.key = key;
    for (const word of key.split(" ")) {
      if (!word) continue;
      let wordId = wordIds.get(word);
      if (wordId === void 0) {
        wordId = words.length;
        wordIds.set(word, wordId);
        words.push(word);
        membersByWord.push([]);
        for (let n = 1; n <= word.length; n++) add(prefix, word.slice(0, n), wordId);
        for (let n = 0; n + 1 < word.length; n++) add(bigrams, word.slice(n, n + 2), wordId);
      }
      const list = membersByWord[wordId];
      if (list[list.length - 1] !== memberId) list.push(memberId);
    }
  }
  return { words, membersByWord, prefix, bigrams, rows };
}
function distanceAtMostTwo(a, b) {
  if (Math.abs(a.length - b.length) > 2 || a.length >= previous.length || b.length >= previous.length) return 3;
  for (let j = 0; j <= b.length; j++) previous[j] = j;
  for (let i = 1; i <= a.length; i++) {
    current[0] = i;
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
      const value = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
      current[j] = value;
      if (value < min) min = value;
    }
    if (min > 2) return 3;
    for (let j = 0; j <= b.length; j++) previous[j] = current[j];
  }
  return previous[b.length];
}
function tokenMembers(index, token) {
  const wordIds = /* @__PURE__ */ new Set();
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
  const result = /* @__PURE__ */ new Map();
  for (const id of wordIds) {
    const word = index.words[id];
    let score = word === token ? 0 : word.startsWith(token) ? 1 : distanceAtMostTwo(token, word);
    if (score > 2) continue;
    for (const memberId of index.membersByWord[id]) {
      const old = result.get(memberId);
      if (old === void 0 || score < old) result.set(memberId, score);
    }
  }
  return result;
}
function rankMembers(members, query, limit = Infinity) {
  const tokens = normalizeSearchText(query).split(" ").filter(Boolean);
  if (!tokens.length || limit <= 0) return [];
  let index = indexes.get(members);
  if (!index) {
    index = makeIndex(members);
    indexes.set(members, index);
  }
  let ranked;
  for (const token of tokens) {
    const matches = tokenMembers(index, token);
    if (!ranked) ranked = Array.from(matches, ([memberId, score]) => ({ memberId, score }));
    else ranked = ranked.flatMap((item) => {
      const score = matches.get(item.memberId);
      return score === void 0 ? [] : [{ memberId: item.memberId, score: item.score + score }];
    });
    if (!ranked.length) return [];
  }
  ranked.sort((a, b) => a.score - b.score || a.memberId - b.memberId);
  return ranked.slice(0, limit).map((item) => members[item.memberId]);
}
export {
  normalizeSearchText,
  rankMembers
};
