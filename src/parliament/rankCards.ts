export function rarity(majority: number) {
  if (majority < 1000) return 'Ultra rare';
  if (majority < 5000) return 'Rare';
  if (majority < 10000) return 'Uncommon';
  return 'Common';
}

export function byClosestWin(a: { election: { majority: number }; id: number }, b: typeof a) {
  return a.election.majority - b.election.majority || a.id - b.id;
}
