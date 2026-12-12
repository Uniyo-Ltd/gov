export function normalizeSearchText(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function distance(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      min = Math.min(min, row[j]);
    }
    if (min > 2) return 3;
    prev = row;
  }
  return prev[b.length];
}

function tokenScore(token, words) {
  let best = 3;
  for (const word of words) {
    if (word === token) return 0;
    if (word.startsWith(token)) best = Math.min(best, 1);
    else if (token.length >= 4) best = Math.min(best, distance(token, word));
  }
  return best;
}

export function rankMembers(members, query, limit = Infinity) {
  const tokens = normalizeSearchText(query).split(' ').filter(Boolean);
  if (!tokens.length) return [];
  const ranked = [];
  for (let i = 0; i < members.length; i++) {
    const member = members[i];
    const key = member.key ?? normalizeSearchText(`${member.name} ${member.seat}`);
    const words = key.split(' ');
    let score = 0;
    for (const token of tokens) {
      const part = tokenScore(token, words);
      if (part > 2) { score = Infinity; break; }
      score += part;
    }
    if (Number.isFinite(score)) ranked.push({ member, score, order: i });
  }
  ranked.sort((a, b) => a.score - b.score || a.order - b.order);
  return ranked.slice(0, limit).map(item => item.member);
}
