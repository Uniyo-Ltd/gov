import type { Notice } from '../domain/notice';

export interface NoticeRepository {
  list(): readonly Notice[];
}

export interface BuyerAwards {
  buyer: string;
  groups: Notice[][];
}

// Count distinct notices, not lots or payments. A repeat is not a risk score.
export function exploreAwards(repository: NoticeRepository): BuyerAwards[] {
  const buyers = new Map<string, Map<string, Notice[]>>();
  for (const notice of repository.list()) {
    let suppliers = buyers.get(notice.buyer);
    if (!suppliers) buyers.set(notice.buyer, suppliers = new Map());
    let notices = suppliers.get(notice.supplierId);
    if (!notices) suppliers.set(notice.supplierId, notices = []);
    if (!notices.some(row => row.id === notice.id)) notices.push(notice);
  }
  return Array.from(buyers, ([buyer, suppliers]) => ({ buyer, groups: Array.from(suppliers.values()).sort((a, b) => b.length - a.length) }));
}
